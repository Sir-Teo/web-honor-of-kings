"""Join PVP_16's placed structures to the Organ and skill tables."""
from hashlib import sha256
from struct import unpack_from

from apk_fields import fields
from combat_tables import TABLES, Table, number
from export import UnityPy, export_args, json, out, package_records
from match_progression import MODES, INCOME
from unpack import values


SCENE = '1cd66375ce632345'
SCHEMA = '7e9a5d098c1ae3fa'
ORGAN = '19449db6ab285176'
SKILL, WIDTH = TABLES['skill']
GROWTH, GROWTH_WIDTH = TABLES['growth']


def tower_share(raw):
    modes = Table(raw[MODES], 1048)
    index = modes.index()
    for mode in (20011, 20111, 20211):
        row = index[mode]
        assert modes.path(row, 20) == 'PVP_16_Design' and number(row, 748) == 4
    income = Table(raw[INCOME], 392)
    rows = income.index()

    def read(key, resource):
        r = rows[key]
        assert unpack_from('<IHH', r, 4) == (number(row, 748), 1, resource)
        assert income.path(r, 380) == '阵营平分，助攻额外经验'
        assert unpack_from('<5I', r, 20) == (10000,)*5
        assert number(r, 40) == 1
        assert unpack_from('<HHIII', r, 44) == (1, 2, 0, 10000, 1)
        target, split, radius, bonus, flags = unpack_from('<HHIII', r, 60)
        assert (target, split, flags) == (2, 1, 1) and 0 < bonus < 10000
        return radius, bonus

    radius, xp = read(401, 1)
    reach, gold = read(418, 2)
    assert radius == reach > 0
    return dict(radius=radius, gold=gold, xp=xp)


def attack_growth(raw, groups):
    curves = {group: [] for group in sorted(groups)}
    for r in Table(raw[GROWTH], GROWTH_WIDTH).rows:
        group, kind, at = unpack_from('<3I', r)
        if group not in groups or kind != 1:
            continue
        rates = curves[group]
        assert at == 30000*(1+len(rates))
        assert number(r, 20) == number(r, 24) >= (rates[-1] if rates else 10000)
        assert all(number(r, offset) == 10000 for offset in (16, 28, 32, 40, 60))
        rates.append(number(r, 20))
    assert all(len(rates) == 20 for rates in curves.values())
    return curves


def defense_stats(apk=None, check=False):
    raw = package_records({'0': {SCENE, SCHEMA, ORGAN, SKILL, GROWTH, MODES, INCOME}}, apk)
    schema = {key: bytes(blob) for key, blob in values(raw[SCHEMA])}
    objects = {o.path_id: o for o in UnityPy.load(raw[SCENE]).objects}
    sites = {}
    for o in objects.values():
        if o.type.name != 'GameObject':
            continue
        go = o.read()
        if not go.m_Name.startswith(('Tower_', 'Crystal_')):
            continue
        for c in go.m_Component:
            record = objects[c.component.path_id]
            if record.type.name != 'MonoBehaviour':
                continue
            data = fields(record, schema)
            if 'ConfigID' in data:
                assert go.m_Name not in sites and data['ActorType'] == 2
                sites[go.m_Name] = data

    table = Table(raw[ORGAN], 280)
    rows = {number(r, 0): r for r in table.rows if number(r, 4) == 1}
    skills = Table(raw[SKILL], WIDTH)
    attacks = skills.index()
    stats = {}
    for side, color in enumerate(('Blue', 'Red')):
        def read(name, kind, skill, pos, order, lane=0):
            site = sites.pop(name)
            assert (site['CmpType'], site['theOrganPos'], site['theOrganBranch']) == (side+1, pos, lane)
            assert site['BattleOrder'] == order
            row = rows[site['ConfigID']]
            if kind != 'spring':
                model = 'Crystal' if kind == 'crystal' else 'Tower'
                assert table.path(row, 20).endswith(f'/{model}_newstyle_{color}_Actorinfo')
            attack = attacks[number(row, 112)]
            assert skills.path(attack, 204).endswith('/Tower/'+skill+('_red' if side else ''))
            reach, = set(unpack_from('<4I', attack, 236))
            # Distances in thousandths. The crystal and spring have a
            # longer skill reach than the radius on the placed actor.
            data = dict(radius=number(row, 36), reach=reach, attack=number(row, 60))
            if kind != 'spring':
                data.update(hp=number(row, 44), armor=number(row, 76), resist=number(row, 84),
                            growth=number(row, 136))
                assert number(row, 80) == number(row, 88) == 0
                if kind == 'crystal':
                    data.update(repair=number(row, 32), delay=number(row, 188))
                else:
                    assert reach == data['radius'] < number(row, 40)
                    gold, flag, xp = unpack_from('<HII', row, 126)
                    assert gold and xp and flag == 1
                    data.update(gold=gold, xp=xp)
                    data.update(sight=number(row, 40), protection=number(row, 176))
            assert stats.setdefault(kind, data) == data
            return [i for i in site['BattleOrderDepend'] if i]

        for lane, branch in enumerate(('Up', 'Mid', 'Down'), 1):
            for n, kind in enumerate(('outer', 'inner', 'high')):
                order = side*10 + 3*(lane-1) + n+1
                deps = read(f'Tower_{color}_{branch}_newstyle_0{n+1}', kind,
                            'skill1_highland' if n == 2 else 'skill1', n, order, lane)
                assert deps == ([order-1] if n else [])
        deps = read(f'Crystal_{color}_newstyle', 'crystal', 'skill2', 3, side*10+10)
        assert deps == [side*10+i for i in (3, 6, 9)]
        assert read(f'Tower_Spring_{color}', 'spring', 'skill1_spring', 3, 21+side) == [side*10+10]
    assert not sites
    sources = {k: sha256(raw[k]).hexdigest() for k in sorted(raw)}
    text = '// PVP_16 from tools/defense_stats.py. Milliseconds and thousandths of a map unit.\n'
    text += 'export const defenseStats=' + json.dumps(stats, indent=2) + '\n'
    curves = attack_growth(raw, {s['growth'] for s in stats.values() if 'growth' in s})
    text += 'export const defenseGrowth=' + json.dumps(curves, separators=(',', ':')) + '\n'
    text += 'export const towerShare=' + json.dumps(tower_share(raw), separators=(',', ':')) + '\n'
    text += 'export const defenseSources=' + json.dumps(sources, separators=(',', ':')) + '\n'
    module = out/'defense-stats.js'
    if check:
        assert module.read_text() == text, str(module)
    else:
        module.write_text(text)


if __name__ == '__main__':
    args = export_args(__doc__)
    defense_stats(args.apk, args.check)
