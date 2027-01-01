"""Extract PVP_16 level costs, farm and hero rewards and timed growth from 12.1.1.10."""
from hashlib import sha256
from struct import unpack_from

from combat_tables import TABLES, Table, number
from export import export_args, json, out, package_records


MODES = '2bacdc9d1922ec69'
LEVELS = '74e5d6e686a377f4'
STREAKS = '73f85da641606be3'
INCOME = '697ba4fe1b1d5a25'
GROWTH, WIDTH = TABLES['growth']


def boss_rules(raw, group):
    rows = Table(raw, 392).index()

    def read(key, resource):
        r = rows[key]
        assert unpack_from('<IHH', r, 4) == (group, 5, resource)
        assert unpack_from('<5I', r, 20) == (10000,)*5
        assert number(r, 40) == 1
        assert unpack_from('<HHIII', r, 44) == (1, 2, 0, 10000, 1)
        target, split, radius, bonus, flags = unpack_from('<HHIII', r, 60)
        assert (target, split, radius, flags) == (3, 2, 0, 1)
        assert 0 < bonus < 10000 and not any(r[76:376])
        return bonus

    return dict(lastXP=read(405, 1), lastGold=read(422, 2))


def defeat_rules(raw, group):
    table = Table(raw, 392)
    index = table.index()

    def read(key, resource, targets):
        r = index[key]
        assert unpack_from('<IHH', r, 4) == (group, 3, resource)
        assert table.path(r, 380) == '范围平分'
        assert unpack_from('<5I', r, 20) == (10000,)*5
        assert number(r, 40) == 1
        rates = []
        for i, pair in enumerate(targets):
            target, split, radius, rate, flags = unpack_from('<HHIII', r, 44+16*i)
            assert (target, split) == pair and radius == 0 and flags == 1
            assert 0 < rate <= 10000
            rates.append(rate)
        assert not any(r[44+16*len(targets):376])
        return rates

    shared, extra = read(403, 1, [(5, 1), (3, 2)])
    assists, kill, bonus = read(420, 2, [(4, 1), (3, 2), (14, 2)])
    assert shared == kill == 10000
    return dict(killerXP=extra, assistGold=assists, contributionGold=bonus)


def farm_rules(raw, group):
    table = Table(raw, 392)
    rows = {unpack_from('<HH', r, 8): r for r in table.rows if number(r, 4) == group}

    def rules(kind, block):
        xp, gold = rows[kind, 1], rows[kind, 2]
        assert table.path(xp, 380) == table.path(gold, 380)
        assert '平分，击杀额外经验' in table.path(xp, 380)
        assert unpack_from('<5I', xp, 20) == (10000,)*5
        rates = unpack_from('<5I', gold, 20)
        assert rates[0] == 10000 and all(a > b > 0 for a, b in zip(rates, rates[1:]))

        def read(r, opening):
            start = 40+block*84
            assert number(r, start) == block+1
            target, split, radius, rate, flags = unpack_from('<HHIII', r, start+4)
            assert (target, split, rate, flags) == (2, opening, 10000, 0)
            target, split, reach, bonus, flags = unpack_from('<HHIII', r, start+20)
            assert (target, split, reach, flags) == (3, 2, 0, 0)
            assert 0 < bonus < rate and radius
            return radius, bonus

        radius, last_xp = read(xp, 1)
        reach, last_gold = read(gold, 2)
        assert radius == reach
        return dict(radius=radius, gold=rates, lastXP=last_xp, lastGold=last_gold)

    # The two full-range monster blocks have the same ordinary payout
    # as the minion pair. Do not use the block with a zero XP budget.
    farm = rules(2, 0)
    assert farm == rules(4, 2) == rules(4, 3)
    return farm


def progression(apk=None, check=False):
    raw = package_records({'0': {MODES, LEVELS, STREAKS, GROWTH, INCOME}}, apk)
    modes = Table(raw[MODES], 1048)
    index = modes.index()
    starting = set()
    for mode in (20011, 20111, 20211):
        row = index[mode]
        assert modes.path(row, 20) == 'PVP_16_Design'
        starting.add(unpack_from('<H', row, 688)[0])
        assert number(row, 748) == 4
        assert number(row, 884) == 4 and number(row, 908) == 1
    farm = farm_rules(raw[INCOME], number(row, 748))
    defeat = defeat_rules(raw[INCOME], number(row, 748))
    bosses = boss_rules(raw[INCOME], number(row, 748))
    group, growth = number(row, 884), number(row, 908)

    levels = []
    for r in Table(raw[LEVELS], 48).rows:
        if number(r, 0) != group:
            continue
        level, cost, xp = unpack_from('<3I', r, 4)
        gold, first = unpack_from('<HH', r, 32)
        assert level == len(levels)+1 and cost and xp and gold and first
        levels.append(dict(cost=cost, xp=xp, gold=gold, first=first))
    assert len(levels) == 25

    streaks = {}
    for r in Table(raw[STREAKS], 32).rows:
        if number(r, 0) != group:
            continue
        step, gold, xp, _, kill, assist, death = unpack_from('<7i', r, 4)
        assert step not in streaks and gold and xp
        streaks[step] = dict(gold=gold, xp=xp, kill=kill, assist=assist, death=death)
    assert sorted(streaks) == list(range(-7, 8))
    assert all(s[key] in streaks for s in streaks.values() for key in ('kill', 'assist', 'death'))

    table = Table(raw[GROWTH], WIDTH)
    # In the additive block the time is the upper bound of the band.
    # Keep only changes, anchored at the end of the preceding row.
    opening, = starting
    bands = []
    end = 0
    deadlines = []
    for r in table.rows:
        if unpack_from('<2I', r) != (growth, 2):
            continue
        at, interval = unpack_from('<II', r, 8)
        xp = number(r, 40)
        low, gold = unpack_from('<HH', r, 60)
        assert interval == 1000 and at > end and not low
        if not bands or (xp, gold) != (bands[-1]['xp'], bands[-1]['gold']):
            bands.append(dict(at=end, xp=xp, gold=gold))
        deadlines.append(at)
        end = at
    assert deadlines == [30000, 40000, *range(60000, 900001, 30000)]
    assert opening and bands[0] == dict(at=0, xp=0, gold=0)
    assert all(b['at'] % interval == 0 and b['xp'] and b['gold'] for b in bands[1:])
    passive = dict(startGold=opening, interval=interval, bands=bands[1:])

    scales = []
    for r in table.rows:
        if unpack_from('<2I', r) != (growth, 1):
            continue
        at, scale = number(r, 8), number(r, 44)
        assert at == 30000*(1+len(scales)) and 0 < scale <= number(r, 48)
        scales.append(scale)
    assert len(scales) == 70

    sources = {k: sha256(raw[k]).hexdigest() for k in sorted(raw)}
    text = '// Extracted by tools/match_progression.py. Rates in ten-thousandths, times in ms.\n'
    for key, data in [('heroLevels', levels[:15]), ('streaks', streaks), ('farmRules', farm),
                      ('defeatRules', defeat), ('bossRules', bosses),
                      ('heroGrowth', dict(interval=30000, scales=scales)),
                      ('passiveIncome', passive),
                      ('progressionSources', sources)]:
        text += 'export const ' + key + '=' + json.dumps(data, separators=(',', ':')) + '\n'
    module = out/'match-progression.js'
    if check:
        assert module.read_text() == text, str(module)
    else:
        module.write_text(text)


if __name__ == '__main__':
    args = export_args(__doc__)
    progression(args.apk, args.check)
