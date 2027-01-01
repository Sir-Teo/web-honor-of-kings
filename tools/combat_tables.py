"""Follow the 12.1.1.10 waves and jungle camps to their unit, skill and growth rows."""
from hashlib import sha256
from struct import unpack_from

# CommonSpawnGroup.TheActorMeta.ConfigId. Each side can have its own actor.
CAMP_SPECIES = {
    266010:'azure', 266011:'crimson', 266008:'cheetah', 2660081:'cub',
    266023:'lizard', 2660142:'lizard', 266050:'spiketail', 266051:'spiketail',
    266052:'boar', 266053:'boar', 2660521:'piglet', 2660531:'piglet',
    266054:'firebeak', 2660541:'firebeak', 266060:'bear', 266061:'bear',
}

# PVP_16 spawners, in stage order. Both Tempest pits use the same unit.
RIVER_ACTORS = {
    'overlord': (166018, 166009),
    'tyrant': (166012, 166022),
    'storm': (1660221,),
}

TABLES = {
    'formation': ('c39d02f131c34d4f', 156),
    'unit': ('03ce4d2871099f4d', 624),
    'skill': ('d98d347e2b0c0ac5', 1088),
    'growth': ('49b9dd387b5b765b', 76),
}
KEYS = tuple(key for key, _ in TABLES.values())


def number(row, offset):
    return unpack_from('<I', row, offset)[0]


class Table:
    def __init__(self, raw, width):
        self.raw = raw
        assert raw[:4] == b'stdr' and raw[12:16] == b'MSES'
        size, count = unpack_from('<II', raw, 20)
        self.strings = number(raw, 144)
        assert size == width and self.strings == 152 + count * size <= len(raw)
        self.rows = [raw[i:i+size] for i in range(152, self.strings, size)]

    def index(self):
        # Monster templates can have one row per level. Waves use level one.
        rows = [x for x in self.rows if len(x) != 624 or number(x, 4) == 1]
        entries = {number(x, 0): x for x in rows}
        assert len(entries) == len(rows)
        return entries

    def path(self, row, offset):
        # References use four-byte words. Each string has an eight-byte prefix.
        ref = number(row, offset)
        assert ref & 255 == 0
        at = (ref >> 8) * 4
        assert self.strings <= at < len(self.raw) - 8
        return self.raw[at+8:self.raw.index(0, at+8)].decode()


def combat_tables(load):
    sources, tables = {}, {}
    for name, (key, width) in TABLES.items():
        data = load(key)
        tables[name] = Table(data, width)
        sources[name] = dict(key=key, sha256=sha256(data).hexdigest())
    waves, units, skills = [tables[name].index() for name in ('formation', 'unit', 'skill')]
    groups = set()
    types = {10010: 'warrior', 10012: 'wizard', 100121: 'wizard', 10020: 'ballista',
             100145: 'cannon', 1001451: 'cannon', 10016: 'super', 20674: 'vanguard'}

    def template(row, reach):
        hp, attack, other, armor, resist, speed = unpack_from('<I4x5I', row, 36)
        assert attack == other
        group = number(row, 244)
        groups.add(group)
        gold, = unpack_from('<H', row, 66)
        return dict(hp=hp, attack=attack, armor=armor, resist=resist, speed=speed,
                    reach=reach, gold=gold, xp=number(row, 228), group=group)

    camps = {}
    for key, name in CAMP_SPECIES.items():
        row = units[key]
        skill = number(row, 68)
        move = skills[skill]
        # The first pair is 3500 even on quill attacks. Use the second
        # pair, which distinguishes the two boars and the melee packs.
        reach = number(move, 244)
        assert reach > 0 and reach == number(move, 248)
        assert tables['skill'].path(move, 204).lower().endswith(('/m1a1', '/m1a1_4.0.xml'))
        data = dict(skill=skill, **template(row, reach))
        existing = camps.setdefault(name, data)
        assert data['group'] == 17 and existing == data

    objectives = {}
    for name, key, model in [('falcon',164101,'PVPMonster_BlueBird'), ('sprite',16411,'DaJingLing')]:
        row = units[key]
        assert model.lower() in tables['unit'].path(row, 20).lower()
        objectives[name] = dict(actor=key, **template(row, 0))

    river = {}
    for name, keys in RIVER_ACTORS.items():
        river[name] = []
        for key in keys:
            row = units[key]
            skill = number(row, 68)
            basic = skills[skill]
            assert tables['skill'].path(basic, 204).lower().endswith('/skill/m1a1')
            river[name].append(dict(actor=key, skill=skill, **template(row, number(basic, 244))))
    river_groups = {row['group'] for variants in river.values() for row in variants}

    def soldier(unit):
        row = units[unit]
        skill = number(row, 68)
        move = skills[skill]
        reach, = set(unpack_from('<4I', move, 236))
        model = tables['unit'].path(row, 20).lower()
        action = tables['skill'].path(move, 204).lower()
        if skill == 10016:
            assert 'mst_supersoldier' in model
            for i in (1, 2):
                entry = skills[10015+i]
                assert tables['skill'].path(entry, 204).endswith(f'/Mst_SuperSoldier1/skill/M1A{i}_01')
                assert number(entry, 236) == reach
        if skill in (100145, 1001451):
            assert 'mst_truck' in model and action.endswith('/soldier_gongchengche/skill/m1a1_01_new.xml')
        if skill == 20674:
            assert 'drgaon' in model and action.endswith('/pvpmonster_dragonsoldier_blue/skill/m1a1')
            if number(row, 76):
                heavy = skills[number(row, 76)]
                assert tables['skill'].path(heavy, 204).endswith('/PVPMonster_DragonStormSoldier/skill/M1A1')
                assert number(heavy, 236) == reach
        return dict(type=types[skill], **template(row, reach))

    def formation(key, team, lane):
        row = waves[key]
        assert number(row, 4) == (team+1)*256+lane+1 and number(row, 64) == period
        assert [number(row, i) for i in (80, 96, 112, 128, 144)] == [1, 1, 1, 0, 0]
        return [soldier(number(row, i)) for i in (76, 92, 108)]

    first, period = unpack_from('<II', waves[2320], 60)
    counts = [number(waves[i], 52) for i in (2320, 2321)]
    stages = {}
    for team in range(2):
        for lane in range(3):
            opening = 2320 + 6*team + 2*lane
            second = number(waves[opening], 48)
            third = number(waves[second], 48)
            assert number(waves[opening], 60) == first and number(waves[third], 48) == 0
            assert [number(waves[i], 52) for i in (opening, second)] == counts
            for stage, key in [('opening', opening), ('ballista', second), ('cannon', third),
                               ('breach', 2340 + 3*team + lane)]:
                group = formation(key, team, lane)
                # Compare the two team records before sharing their stats.
                by_lane = stages.setdefault(stage, [])
                if not team:
                    by_lane.append(group)
                assert by_lane[lane] == group
    dragons = {}
    for name, key in [('vanguard', 2346), ('shadow', 2348), ('tempest', 2350)]:
        for side in range(2):
            row = waves[key+side]
            assert number(row, 64) == period and number(row, 80) == 1 and number(row, 92) == 0
            dragon = dict(count=number(row, 52), unit=soldier(number(row, 76)))
            existing = dragons.setdefault(name, dragon)
            assert existing == dragon
    growth = {}
    for group in sorted(groups):
        # Skip only breakpoints with no change to any exported multiplier.
        rows = [x for x in tables['growth'].rows if number(x, 0) == group]
        steps = []
        for row in rows:
            assert number(row, 4) == 1
            # The second attack multiplier can diverge on river actors.
            # Their physical hits use the first column, as do lane units.
            if group not in river_groups:
                assert number(row, 20) == number(row, 24)
            step = [number(row, i) for i in (8, 16, 20, 28, 32, 36, 40, 60)]
            assert not steps or step[0] > steps[-1][0]
            if not steps or steps[-1][1:] != step[1:]:
                steps.append(step)
        assert steps and steps[0][0] == 30000
        growth[group] = steps
    return dict(first=first, period=period, counts=counts, stages=stages, dragons=dragons,
                camps=camps, objectives=objectives, river=river, growth=growth, sources=sources)
