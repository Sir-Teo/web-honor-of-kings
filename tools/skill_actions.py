"""Read combat event timelines from unpacked 12.1.1.10 AGE actions.

Run python3 tools/skill_actions.py --check --apk HonorOfKings-12.1.1.10-EN.apk
or omit --apk to read the cache from tools/unpack.py.
Only read event layouts used below. Alternate skin and conditional tracks
can contain additional selectors before the event list.
"""
import argparse
import hashlib
import json
from pathlib import Path
from combat_tables import KEYS as COMBAT_TABLES, combat_tables
from struct import unpack_from

ROOT = Path('.work/raw/0')
ASSETS = Path('web/assets')
LAUNCH = 0x6da996a2
WINDUP = 0x273e4a99
SHAPE = 0x991b51c6
CONTACT = 0x0e8c0442
MOTION = 0x3d7f12f6
ATTACH = 0x11e40d76
EFFECT = 0x66a7cf0d


def integer(data, offset):
    return unpack_from('<I', data, offset)[0]


def text(data):
    assert integer(data, 0) == len(data)-4
    return data[4:].decode('utf-8')


def apk_actions(path, include=()):
    # Keep only AGE records and any explicitly requested assets. Reading the package directly
    # also verifies that a previous unpack didn't leave stale files behind.
    from zipfile import ZipFile
    from unpack import unpack
    with ZipFile(path) as archive:
        return {key: raw for key, raw in unpack(archive, 'assets/bin/Data/Package/builtin/0/0')
                if key in include or len(raw) >= 20 and unpack_from('<II', raw) == (1001, len(raw))}


class Action:
    archive = None

    def __init__(self, key, raw=None):
        if raw is None:
            raw = (ROOT/key).read_bytes() if self.archive is None else self.archive[key]
        assert unpack_from('<II', raw) == (1001, len(raw))
        self.source = dict(key=key, sha256=hashlib.sha256(raw).hexdigest())
        self.slots = []
        offset = 20
        for index in range(integer(raw, 16)):
            end = offset+4+integer(raw, offset)
            self.slots.append(text(raw[offset:end]))
            assert integer(raw, end) == index
            offset = end+4
        # Arguments have a name, value type and default value.
        args = integer(raw, offset)
        offset += 4
        for _ in range(args):
            offset += 4+integer(raw, offset)
            size = {0x72f31961: 12, 0x7a7225b8: 4, 0x798c7be8: 16, 0xedf2fc57: 4,
                    0xd58a0ae8: 4}[integer(raw, offset)]
            offset += 4+size
        self.duration = integer(raw, offset)
        count = integer(raw, offset+5)
        offset += 9
        self.tracks = []
        for _ in range(count):
            kind, size = unpack_from('<II', raw, offset)
            offset += 8
            self.tracks.append((kind, raw[offset:offset+size]))
            offset += size
        assert raw[offset:] == b'\x34\x12\x00\x00'

    def events(self, kind, bindings=None, *, selectors=False, exclude=None, include=None):
        assert not (include and exclude)
        mode = 11 if exclude else 9 if include else 0
        skins = include or exclude
        for tag, track in self.tracks:
            if tag != kind or track[0] != mode or integer(track, 1) == 0:
                continue
            assert integer(track, 1) == 1 or selectors and integer(track, 1) in (0x10001, 0x1000001)
            # Some effects have separate copies for each side.
            offset = 14+5*integer(track, 10)
            if skins:
                n = integer(track, offset)
                if n != len(skins) or unpack_from(f'<{n}I', track, offset+4) != skins:
                    continue
                offset += 4+n*4
            count = integer(track, offset)
            offset += 4
            for _ in range(count):
                at, duration, fields = unpack_from('<III', track, offset)
                offset += 12
                values = {}
                for _ in range(fields):
                    key, size = unpack_from('<BI', track, offset)
                    offset += 5
                    assert key not in values
                    if bindings and key in bindings:
                        assert track[offset] == 1 and text(track[offset+1:offset+size]) == bindings[key]
                    else:
                        assert track[offset] == 0
                    values[key] = track[offset+1:offset+size]
                    offset += size
                yield at, duration, values
            assert offset == len(track)


def attack_lock(cast):
    # The first control span, the end of its last segment and a separate
    # point event all coincide. Interpret that point as basic attack recovery.
    (start, duration, state), (tail, length, _) = cast.events(0x83c28ced)
    assert start == 0 and integer(state[0], 0) == 0 and tail+length == duration
    intervals = [(at, d) for at, d, _ in cast.events(0x6c29c8ce)]
    assert intervals[0][0] == 0 and sum(intervals[-1]) == duration
    assert all(at+d == next_at for (at, d), (next_at, _) in zip(intervals, intervals[1:]))
    (at, span, _), = cast.events(0x0d544a85)
    assert at == duration and span == 0
    return duration


def release(cast, suffix):
    (at, _, launch), = cast.events(LAUNCH)
    assert text(launch[3]).lower() == 'prefab_characters/prefab_hero/169_houyi/skill/'+suffix
    (start, length, _), = cast.events(WINDUP)
    assert start == 0 and length == at
    return at


COMBAT_EFFECTS = 'd87f9dff4a929959'


def burning_sun(action):
    assert action.slots[:4] == ['self', 'target', 'bullet', 'bullet1']
    (at, duration, path), = action.events(MOTION)
    assert at == 0 and integer(path[0], 0) == 2 and integer(path[16], 0) == 400000
    effects = {(integer(p[0], 0), text(p[8]).split('/')[-1].lower())
               for _, _, p in action.events(ATTACH)}
    assert (2, 'houyi_attack_spell03_001') in effects and (3, 'houyi_hurt_spell03b') in effects
    shapes = {integer(p[0], 0): p for _, _, p in action.events(SHAPE)}
    box, blast = shapes[2], shapes[3]
    assert integer(box[1], 0) == 0 and integer(blast[1], 0) == 2 and integer(blast[24], 0) == 360
    # The projectile spawns 500 ahead and the box is offset 500 back.
    spawn, impact = action.events(0xb0bf3fe9)
    assert integer(spawn[2][0], 0) == 2 and integer(impact[2][0], 0) == 3
    assert unpack_from('<iii', spawn[2][26]) == (0, 0, 500)
    assert unpack_from('<iii', box[2]) == (0, 0, -500)
    width, _, depth = unpack_from('<iii', box[3])
    contacts = [(at, length, integer(p[0], 0), integer(p[88], 0))
                for at, length, p in action.events(CONTACT)]
    assert contacts[-1][2:] == (3, 169300)
    bands = contacts[:-1]
    assert [row[2:] for row in bands] == [(2, 169390+i) for i in range(7)]
    assert bands[0][0] == 0 and bands[-1][0]+bands[-1][1] >= duration
    assert all(a[0]+a[1] == b[0] for a, b in zip(bands, bands[1:]))
    return dict(speed=integer(path[22], 0), width=width, depth=depth,
                blast=integer(blast[21], 0), bands=[row[0] for row in bands],
                contacts=[row[3] for row in bands])


def instant_buff(action, cue, child=None):
    # These short parent actions apply a buff or launch a child at time
    # zero. There is no windup, basic attack control span or release lock.
    assert action.duration == 30
    assert all(not list(action.events(tag, selectors=True))
               for tag in (WINDUP, 0x83c28ced, 0x6c29c8ce, 0x0d544a85, 0x9ff39e9b))
    assert (0, cue) in [(at, text(p[1])) for at, _, p in action.events(0x6f3713b9)]
    if child:
        (at, _, launch), = action.events(LAUNCH)
        assert at == integer(launch[0], 0) == 0 and text(launch[3]).lower() == child
    return dict(duration=action.duration, slot='ABC'.index(cue.split('_')[3]))


def cast_clip(action, name):
    # Some actions have several pose selectors or a separate split clip.
    # Read only the full pose used by the exported actor.
    ((start, span),) = {(t, d) for t, d, p in action.events(0x9ff39e9b, selectors=True)
                        if text(p[1]) == name}
    assert start == 0 and span > 0
    return span


def hero_effects(hero, folder='skill'):
    from combat_tables import Table, number
    raw = (ROOT/COMBAT_EFFECTS).read_bytes() if Action.archive is None else Action.archive[COMBAT_EFFECTS]
    table = Table(raw, 1048)
    effects = table.index()

    def effect(key, path, kind, model=hero):
        row = effects[key]
        assert table.path(row, 156).endswith(f'/{model}/{folder}/'+path)
        assert number(row, 184) == kind
        return row

    def power(key, path, kind):
        row = effect(key, path, kind)
        return dict(base=number(row, 196), growth=number(row, 272), bonus=number(row, 224))

    def slow(key, path):
        row = effect(key, path, 7)
        assert number(row, 192) == 1 and number(row, 232) == 11002
        return dict(base=number(row, 196), growth=number(row, 272), duration=number(row, 160))

    return effect, power, slow, dict(key=COMBAT_EFFECTS, sha256=hashlib.sha256(raw).hexdigest())


def hou_yi_effects(flight):
    from combat_tables import number
    effect, power, slow, source = hero_effects('169_HouYi')
    # The projectile's seven successive contact tracks all reference
    # U1E9. Join on their individual IDs to keep their different lifetimes.
    flight['stuns'] = [number(effect(key, 'U1E9', 65535), 160) for key in flight['contacts']]
    assert all(0 < a < b for a, b in zip(flight['stuns'], flight['stuns'][1:]))
    rim = power(169200, 'S2E1', 1)
    assert power(169210, 'S2E2', 1) == rim
    chill = slow(169290, 'S2E9')
    assert slow(169291, 'S2E91') == chill
    volley = effect(169100, 'S1E1', 55)
    assert number(volley, 196) == 16903
    passive = effect(169920, 'P2E1', 4)
    assert number(passive, 160) == number(effect(169900, 'P1E1', 113), 160)
    data = dict(rim=rim, rimSlow=chill, blast=power(169300, 'U1E1', 0), blastSlow=slow(169310, 'U1E2'),
                volley=number(volley, 160), passive=number(passive, 160))
    return data, source


def hou_yi():
    basic = Action('980e5a3d4aa1fe88')
    triple = Action('9f8ceed32d647461')
    volley = Action('9e47788b8cff92f7')
    activate = Action('492bc9a83b49dab5')
    buff = instant_buff(activate, 'Play_HouYi_Skill_A_buff')
    (at, _, apply), = activate.events(0x353f4812)
    assert at == integer(apply[0], 0) == 0 and integer(apply[7], 0) == 169100
    paths = 'prefab_characters/prefab_hero/169_houyi/skill/'
    shots = {}
    for action in (basic, triple, volley):
        for at, _, row in action.events(LAUNCH):
            path = text(row[3]).lower()
            assert path.startswith(paths) and path not in shots
            shots[path] = at
    assert set(shots) == {paths+name for name in ('a1b1', 'a4b0', 'a4b1', 'a4b2', 'a4b3')}
    attack_release, = set(shots.values())
    # The a4b11 search is a separate sector on the release frame.
    (spawn, life, place), = volley.events(0xb0bf3fe9, {33: 'targetdir'})
    (shape_at, _, sector), = volley.events(SHAPE)
    (search, window, copies), = volley.events(CONTACT)
    assert spawn == shape_at == search == attack_release and life == window
    assert integer(place[0], 0) == integer(sector[0], 0) == integer(copies[0], 0) == 2
    assert integer(sector[1], 0) == 2 and text(copies[109]).lower() == paths+'a4b11'
    assert integer(copies[4], 0) >= window and integer(copies[75], 0) == 1
    side, height, forward = unpack_from('<iii', place[26])
    assert side == height == 0
    fan = dict(forward=forward, radius=integer(sector[21], 0), degrees=integer(sector[24], 0),
               targets=integer(copies[64], 0))
    spell = Action('4aad28cfd883b183')
    field = Action('59820797ab9fa604')
    sun = Action('0f72e931bd67af13')
    arrow = Action('1fd05db22dbe7b62')
    alternate = Action('956c6a13670f684c')
    flight = burning_sun(arrow)
    assert burning_sun(alternate) == flight
    stats, source = hou_yi_effects(flight)
    assert spell.slots == ['self', 'target']
    assert field.slots == ['self', 'target', 'b1', 'b2', 'b3']
    # Two concentric sectors centered at the target. Match each shape
    # to its own damage event by slot, excluding the opening vision event.
    radii = {}
    for _, _, shape in field.events(SHAPE):
        assert integer(shape[1], 0) == 2 and integer(shape[24], 0) == 360
        radii[integer(shape[0], 0)] = integer(shape[21], 0)
    hits = {integer(row[88], 0): (at, integer(row[0], 0)) for at, _, row in field.events(CONTACT)}
    vision, outer, inner = (hits[k] for k in [169220, 169200, 169210])
    assert vision == (0, outer[1]) and outer[0] == inner[0]
    (wait, duration, _), = field.events(WINDUP)
    assert wait == 0 and duration == outer[0]
    effects = [(at, text(row[6]).split('/')[-1].lower()) for at, _, row in field.events(EFFECT)]
    assert (0, 'houyi_attack02_spell02_e') in effects
    assert (duration, 'houyi_attack_spell02') in effects
    return dict(attackRelease=attack_release, volley=fan, buff=buff, stats=stats,
                afterglow=dict(release=release(spell, 's2b1'), clip=cast_clip(spell, 'Spell2'), warning=duration,
                               outer=radii[outer[1]], inner=radii[inner[1]]),
                attackLock=[None, attack_lock(spell), attack_lock(sun)],
                sunRelease=release(sun, 'u1b1'), sunClip=cast_clip(sun, 'Spell3'), flight=flight,
                sources=dict(basic=basic.source, triple=triple.source, volley=volley.source, activate=activate.source,
                             spell=spell.source, field=field.source, sun=sun.source,
                             arrow=arrow.source, alternate=alternate.source, effects=source))


def shark_cannon(action):
    assert action.slots[:5] == ['self', 'target', 'bullet', 'bullet1', 'bullet2']
    (start, duration, motion), = action.events(MOTION)
    assert start == 0 and integer(motion[0], 0) == 2 and integer(motion[16], 0) == 400000
    shapes = {integer(p[0], 0): p for _, _, p in action.events(SHAPE)}
    hit = {integer(p[88], 0): (integer(p[0], 0), t, d)
           for t, d, p in action.events(CONTACT)}
    # A separate box resolves the initial push. The rocket's own box
    # travels until contact, at which point a circular blast takes over.
    assert hit[112190] == (4, 0, 200) and hit[112320] == (2, 0, duration)
    assert hit[112300] == (3, 0, 500)
    assert any(integer(p[88], 0) == 112300 and integer(p[89], 0) == 112301
               for _, _, p in action.events(CONTACT))
    def box(slot):
        shape = shapes[slot]
        assert integer(shape[1], 0) == 0
        width, _, depth = unpack_from('<iii', shape[3])
        return dict(width=width, depth=depth, offset=integer(shape[2], 8))
    return dict(speed=integer(motion[22], 0), acceleration=unpack_from('<i', motion[23])[0],
                body=box(2), push=box(4), radius=integer(shapes[3][11], 0),
                offset=integer(shapes[3][2], 8))


def blowfish_grenade(cast, field):
    # The single s1b1 cast has a windup matching its launch, like u1b1.
    # The alternate Spell1 also creates s1b2 and has no windup track.
    (start, draw, _), = cast.events(WINDUP)
    (at, _, shot), = cast.events(LAUNCH)
    assert start == 0 and draw == at
    assert text(shot[3]).lower() == 'prefab_characters/prefab_hero/112_gongshuban/skill/s1b1'
    (_, _, clip), = cast.events(0x9ff39e9b)
    assert text(clip[1]) == 'Spell1'
    (start, flight, _), = field.events(WINDUP)
    assert start == 0
    sectors = {integer(p[0], 0): p for _, _, p in field.events(SHAPE)}
    strikes = {integer(p[88], 0): (t, integer(p[0], 0)) for t, _, p in field.events(CONTACT)}
    assert strikes[112100] == strikes[112991] == (flight, 2)
    assert any(integer(p[88], 0) == 112100 and integer(p[90], 0) == 112990
               for _, _, p in field.events(CONTACT))
    shape = sectors[2]
    assert integer(shape[24], 0) == 360 and integer(shape[11], 0) == integer(shape[21], 0)
    effects = [(t, d, text(p[8]).split('/')[-1].lower()) for t, d, p in field.events(ATTACH)]
    assert (0, flight, 'gongshuban_attack01_spell01') in effects
    return dict(release=draw, flight=flight, radius=integer(shape[21], 0))


def suppressive_fire(cast, shot):
    path = 'Prefab_Characters/Prefab_Hero/112_GongShuBan/skill/A5B1.xml'
    releases = []
    for at, _, p in cast.events(LAUNCH):
        assert text(p[3]) == text(p[10]) == path
        releases.append(at)
    (recovery, span, _), = cast.events(0x0d544a85)
    assert len(releases) == 3 and releases[-1] < recovery and span == 0

    def rectangle(action, start):
        # The first shape is the default. Subsequent conditional tracks
        # on the parent can extend the lane for special modes.
        at, _, spawn = next(action.events(0xb0bf3fe9))
        t, _, shape = next(action.events(SHAPE))
        assert at == t == start and integer(spawn[0], 0) == integer(shape[0], 0) == 2
        assert integer(shape[1], 0) == 0
        width, _, depth = unpack_from('<iii', shape[3])
        return width, depth, integer(spawn[26], 8)

    (start, duration, motion), = shot.events(MOTION, {4: '_BulletDir'})
    assert start == 0 and integer(motion[0], 0) == 2 and 4 in motion
    contacts = list(shot.events(CONTACT))
    assert all((at, d, integer(p[0], 0)) == (0, duration, 2) for at, d, p in contacts)
    assert [integer(p[k], 0) for _, _, p in contacts for k in (88, 89) if k in p] == [
        112042, 112041, 112041]
    width, depth, offset = rectangle(shot, 0)
    travel = integer(motion[16], 0)
    # Sweeping the child through its full path must cover the parent's lane.
    assert depth == 2*offset
    assert rectangle(cast, releases[0]) == (width, depth+travel, offset+travel//2)
    return dict(releases=releases, recovery=recovery, width=width, depth=depth,
                offset=offset, travel=travel, speed=integer(motion[22], 0))


def luban_effects():
    from combat_tables import number
    effect, power, slow, source = hero_effects('112_GongShuBan')
    # Skill slots differ from the effect names. The aircraft fires S2B2,
    # while the second button launches the two U1B1 missile variants.
    missing = effect(112300, 'U1E1', 1)
    assert number(missing, 192) == 2
    hero = effect(112042, 'A5E1', 0)
    other = effect(112041, 'A5E1', 0)
    assert number(other, 192) == 10 and number(other, 200) == number(other, 228)
    data = dict(grenade=power(112100, 'S1E1', 0), grenadeSlow=slow(112990, 'P1E9'),
                air=power(112200, 'S2E1', 0), airSlow=slow(112201, 'S2E3'),
                cannon=power(112301, 'U1E2', 0),
                missing=dict(base=number(missing, 196), growth=number(missing, 272)),
                hero=dict(base=number(hero, 196), growth=number(hero, 272)),
                other=dict(base=number(other, 196), growth=number(other, 272), attack=number(other, 200)))
    return data, source


def luban():
    def replacement(action, following):
        (at, duration, swap), = action.events(0xb693893c)
        assert at == duration == 0
        assert integer(swap[19], 0) == 11200 and integer(swap[4], 0) == following
        return integer(swap[3], 0)

    attacks = {}
    releases = set()
    windows = []
    for index, key in enumerate(('370daa500536d9a7', 'b4d3fac346e6857c',
                                 '35054ce1878bd2b8', 'b2280c54c0a027b7'), 1):
        action = Action(key)
        (time, _, shot), = action.events(LAUNCH)
        assert text(shot[3]).lower() == f'prefab_characters/prefab_hero/112_gongshuban/skill/a{index}b1'
        attacks[f'a{index}'] = action.source
        (at, _, pose), = action.events(0x9ff39e9b)
        assert at == 0 and text(pose[1]) == ('Atk1' if index % 2 else 'Atk2')
        windows.append(replacement(action, 11200+index))
        releases.add(time)
    attack_release, = releases
    suppress = Action('33dce97101a5eb6a')
    shot = Action('20e8a9ddd23d6953')
    throw = Action('e51d49045730470e')
    grenade = Action('f6f13337844eb66c')
    launcher = Action('a38221ca91525c07')
    missile = Action('a2d52c6eb0314911')
    alternate = Action('b0e290cb42ef47ed')
    (start, draw, _), = launcher.events(WINDUP)
    paths = 'prefab_characters/prefab_hero/112_gongshuban/skill/'
    assert start == 0 and [(at, text(p[3]).lower()) for at, _, p in launcher.events(LAUNCH)] == [
        (draw, paths+'u1b1'), (draw, paths+'u1b12')]
    rocket = shark_cannon(missile)
    assert shark_cannon(alternate) == rocket
    cast = Action('6631c5551462775b')
    assert windows[0] == windows[1] == windows[2] < windows[3]
    assert all(replacement(skill, 11204) == windows[3] for skill in (throw, launcher, cast))
    assert replacement(suppress, 11200) < attack_release
    ship = Action('f542c94bc71c861f')
    bomb = Action('7656459d04eac0ed')
    (at, _, launch), = cast.events(LAUNCH)
    assert at == 0 and text(launch[3]).lower() == 'prefab_characters/prefab_hero/112_gongshuban/skill/s2b1'
    assert ship.slots[2] == bomb.slots[2] == 'bullet'
    (start, lifetime, path), = ship.events(MOTION)
    # Read the ship itself. Its child effect has a separate conditional track.
    _, _, spawn = next(ship.events(0xb0bf3fe9))
    _, _, radius = next(ship.events(SHAPE))
    assert start == 0 and all(integer(p[0], 0) == 2 for p in (path, spawn, radius))
    offset = integer(spawn[26], 8)
    speed = integer(path[22], 0)
    assert speed*lifetime == integer(path[16], 0)*1000
    search, vision = ship.events(CONTACT)
    assert text(search[2][109]).lower() == paths+'s2b2'
    assert integer(search[2][64], 0) == 1
    scan, repeat = (integer(search[2][key], 0) for key in (4, 6))
    sight = integer(vision[2][4], 0)
    assert 0 < sight < scan < repeat and scan % sight == repeat % scan == 0
    assert integer(vision[2][88], 0) == 112210
    assert search[:2] == vision[:2] and search[0] == 0 and search[1] <= lifetime
    assert all(integer(p[0], 0) == 2 for _, _, p in (search, vision))
    (delay, _, hit), = bomb.events(CONTACT)
    (_, _, area), = bomb.events(SHAPE)
    assert integer(hit[0], 0) == integer(area[0], 0) == 2
    assert (integer(hit[88], 0), integer(hit[89], 0)) == (112200, 112201)
    stats, source = luban_effects()
    _, shell = bomb.events(0xb0bf3fe9)
    assert shell[0]+shell[1] == delay
    return dict(attackRelease=attack_release, chainWindow=windows[0], barrageWindow=windows[3],
                attackLock=[attack_lock(throw), attack_lock(launcher), attack_lock(cast)],
                stats=stats, strafe=suppressive_fire(suppress, shot),
                grenade=blowfish_grenade(throw, grenade),
                cannon=dict(release=draw, **rocket),
                air=dict(offset=offset, speed=speed, radius=integer(radius[11], 0),
                         duration=search[1], scan=scan, repeat=repeat, sight=sight,
                         release=shell[0], delay=delay, blast=integer(area[11], 0)),
                sources=dict(**attacks, suppress=suppress.source, shot=shot.source,
                             throw=throw.source, grenade=grenade.source,
                             launcher=launcher.source, missile=missile.source,
                             alternate=alternate.source, cast=cast.source, ship=ship.source, bomb=bomb.source,
                             effects=source))


def oak_bolt(cast, flight):
    (time, _, shot), = cast.events(LAUNCH)
    assert text(shot[3]).lower() == 'prefab_characters/prefab_hero/174_yuji/skill/s1b1'
    (start, length, _), = cast.events(WINDUP)
    assert start == 0 and length == time
    (lock, span, _), = cast.events(0x0d544a85)
    # The attack point and the end of the control span are distinct.
    (start, duration, _), = cast.events(0x6c29c8ce)
    assert start == span == 0 and time < lock < duration
    # The S1B1 child starts the box, movement and the visible shaft
    # together, after the caster has released the bow. The similarly
    # named summon uses a different skill ID.
    (delay, span, spawn), = flight.events(0xb0bf3fe9)
    (box_at, _, box), = flight.events(SHAPE)
    (launch, active, path), = flight.events(0x65e132b6)
    (visible, _, effect), = flight.events(ATTACH, {19: 'EulerAngle_0'}, exclude=(17408,))
    assert text(effect[8]).endswith('/174_yuji/yuji_attack01_spell02')
    assert integer(effect[5], 0) == 2 and visible == launch
    assert integer(path[24], 0) == 174100
    assert integer(spawn[0], 0) == integer(box[0], 0) == integer(path[0], 0) == 2
    assert integer(box[1], 0) == 0 and 2 not in box
    assert box_at == launch == delay and 0 < active <= span
    side, height, forward = unpack_from('<iii', spawn[26])
    width, _, depth = unpack_from('<iii', box[3])
    distance, speed = integer(path[36], 0), integer(path[41], 0)
    assert side == 0 and distance*1000 <= speed*active
    return dict(release=time, recovery=lock, duration=cast.duration, delay=delay,
                height=height, forward=forward, width=width, depth=depth, distance=distance, speed=speed)


def vault_bolt(action, damage):
    # Each contact references the index of its own movement track. The
    # projectile can use straight pursuit or the alternate curved path.
    (trigger,) = [data for tag, data in action.tracks if tag == 0x353f4812]
    assert integer(trigger, 10) == 1 and trigger[18] == 1
    kind, _ = action.tracks[integer(trigger, 14)]
    assert kind in (MOTION, 0xe28751be)
    (_, _, hit), = action.events(0x353f4812)
    assert integer(hit[14], 0) == damage
    (delay, active, move), = action.events(kind)
    (created, span, spawn), = action.events(0xb0bf3fe9)
    (ready, _, shape), = action.events(SHAPE)
    assert created == ready == delay and span == active
    assert integer(spawn[0], 0) == integer(move[0], 0) == integer(shape[0], 0) == 2
    assert integer(shape[1], 0) == 0 and 2 not in shape
    width, _, depth = unpack_from('<iii', shape[3])
    side, _, forward = unpack_from('<iii', spawn[26])
    assert width == depth and forward > 0
    if kind == MOTION:
        assert integer(move[1], 0) == 1
        speed, bend, rise = integer(move[22], 0), 0, 0
    else:
        assert integer(move[11], 0) == 1
        speed = integer(move[18], 0)
        bend, rise = (unpack_from('<i', move[k])[0] for k in (23, 26))
    return dict(delay=delay, active=active, speed=speed, side=side, forward=forward,
                depth=depth, bend=bend, rise=rise)


def vaulting_shot(cast, volleys, flights):
    path = 'prefab_characters/prefab_hero/174_yuji/skill/'
    (start, windup, _), = cast.events(WINDUP)
    (launch, forward, dash), (retreat, backward, flip) = cast.events(0xd7ed222f)
    assert start == 0 and windup == launch
    assert integer(dash[0], 0) == integer(flip[0], 0) == 0
    assert unpack_from('<i', dash[20])[0] > 0 > unpack_from('<i', flip[20])[0]
    landing = attack_lock(cast)
    assert retreat+backward == landing
    (contact, pair), = [(t, (integer(p[14], 0), integer(p[15], 0)))
                        for t, _, p in cast.events(0x353f4812) if 14 in p]
    assert pair == (174391, 174390) and launch+forward <= contact <= retreat
    (haste,) = [t for t, _, p in cast.events(0x353f4812) if 7 in p and integer(p[7], 0) == 174360]
    assert retreat < haste < landing
    conditions = [integer(p[35], 0) for _, _, p in cast.events(0x75032941)]
    assert conditions == list(range(174001, 174006))
    children = [(t, text(p[3]).lower()) for t, _, p in cast.events(LAUNCH)]
    assert children == [(0, path+'u1b1'+str(n)) for n in range(1, 7)]
    # The named children fix the launch order, including simultaneous
    # bolts with different motions. All three hits have distinct IDs.
    bolts, tiers = {}, []
    for n, action in enumerate(volleys, 1):
        tier = []
        for time, _, p in action.events(LAUNCH):
            name = text(p[3]).lower().removeprefix(path)
            assert name in flights and retreat <= time <= landing
            damage = 174300 if not tier else 174310 if len(tier) == 1 else 174311
            bolts[name] = vault_bolt(flights[name], damage)
            assert time + bolts[name]['delay'] <= landing
            tier.append(dict(at=time, bolt=name))
        assert len(tier) == n and tier == sorted(tier, key=lambda s: s['at'])
        tiers.append(tier)
    assert len(tiers) == len(children) and set(bolts) == set(flights)
    return dict(takeoff=launch, arrival=launch+forward, contact=contact,
                retreat=retreat, landing=landing, haste=haste, volleys=tiers, bolts=bolts)


def yu_arrows(single, double):
    def read(action, hits):
        # Trigger tracks refer directly to the motion track for each
        # impact. This excludes the conditional alternate flight on slot 3.
        slots = []
        for tag, data in action.tracks:
            if tag == 0x353f4812 and integer(data, 10):
                assert integer(data, 10) == 1 and data[18] == 1
                slots.append(integer(data, 14))
        strikes = [integer(p[14], 0) for _, _, p in action.events(0x353f4812) if 14 in p]
        assert strikes == hits and len(slots) == len(hits)
        spawns = {integer(p[0], 0): (t, p) for t, _, p in action.events(0xb0bf3fe9)}
        shapes = {integer(p[0], 0): p for _, _, p in action.events(SHAPE)}
        moves = dict(zip((i for i, (tag, _) in enumerate(action.tracks) if tag == MOTION),
                         action.events(MOTION)))
        result = []
        for index in slots:
            at, _, motion = moves[index]
            slot = integer(motion[0], 0)
            spawn, obj = spawns[slot]
            shape = shapes[slot]
            assert integer(motion[1], 0) == 1 and spawn <= at
            assert integer(shape[1], 0) == 0
            width, _, depth = unpack_from('<iii', shape[3])
            side, _, forward = unpack_from('<iii', obj[26])
            assert width == depth
            result.append(dict(spawn=spawn, launch=at, speed=integer(motion[22], 0),
                               forward=forward, side=side, depth=depth))
        return result
    basic, = read(single, [174000])
    left, right = read(double, [174000, 174010])
    return dict(basic=basic, left=left, right=right)


def target_ranges():
    from combat_tables import number, TABLES, Table
    key, width = TABLES['skill']
    raw = (ROOT/key).read_bytes() if Action.archive is None else Action.archive[key]
    skills = Table(raw, width)
    rows = skills.index()

    def reach(skill, path):
        row = rows[skill]
        assert skills.path(row, 204).endswith('/'+path)
        assert row[288:291] == bytes((1, 1, 2))
        value = number(row, 244)
        assert number(row, 236) == number(row, 240) == value <= number(row, 248)
        return value

    return reach, dict(key=key, sha256=hashlib.sha256(raw).hexdigest())


def yu_effects(sources):
    from combat_tables import number
    effect, power, slow, sources['effects'] = hero_effects('174_YuJi')
    target, sources['skills'] = target_ranges()
    reach = target(17430, '174_YuJi/skill/U1')

    def speed(key, path):
        row = effect(key, path, 4)
        return dict(base=number(row, 196), growth=number(row, 272), duration=number(row, 160))

    winds = effect(174260, 'S2E6', 30)
    assert number(winds, 360) == 6 and number(winds, 408) == 11001
    walk = dict(base=number(winds, 372), growth=number(winds, 448), duration=number(winds, 160))
    passive = speed(174921, 'P1E3')
    assert passive['duration'] == walk['duration']
    assert number(effect(174920, 'P1E3', 4), 196) == passive['base']
    bolt = effect(174010, 'A1E2', 0)
    # A1E2 scales with total physical attack, not bonus attack like Oak Bolt.
    assert number(bolt, 224) == 0 and number(bolt, 272) == 0
    first = power(174300, 'U1E1', 0)
    for key, path, multiplier in ((174310, 'U1E2', 3), (174311, 'U1E21', 1)):
        later = power(key, path, 0)
        assert all(later[k]*5 == multiplier*first[k] for k in first)
    return dict(reach=reach, vault=first, vaultSpeed=speed(174360, 'U1E6'),
                vaultSlow=slow(174391, 'U1E91'), oak=power(174100, 'S1E1', 0),
                winds=walk, windSpeed=passive, nextBolt=number(effect(174250, 'S2E5', 34), 160),
                dryadBolt=dict(base=number(bolt, 196), attack=number(bolt, 200)),
                dryadSlow=slow(174090, 'A1E9'))


def consort_yu():
    # The 610174 summon reuses Yu's sound and animation names but has
    # different launch times. Check the hero action IDs and both paths.
    sources = {}
    releases = set()
    for index, key in enumerate(('3a2d2563c89d9964', 'b9d8a4118b0275d5',
                                 '38a753f4ca9eae91', 'bf11c35f8d08dc9a')):
        action = Action(key)
        (_, _, chain), = action.events(0xb693893c)
        assert [integer(chain[k], 0) for k in range(4, 8)] == list(range(17400, 17404))
        assert integer(chain[19], 0) == 17400+index
        (time, _, shot), = action.events(LAUNCH)
        path = 'prefab_characters/prefab_hero/174_yuji/skill/'
        prefix = 'a4b' if index == 3 else 'a1b'
        assert [text(shot[k]).lower() for k in (3, 10)] == [path+prefix+n for n in '12']
        sources[f'a{index+1}'] = action.source
        if index == 3:
            # This creates the passive child action. It does not identify
            # either hand's release within that action.
            passive_start = time
        else:
            releases.add(time)
    release, = releases
    single = Action('295cf5c41bd33170')
    double = Action('ac8e4ed15eae3bdf')
    oak = Action('e8fcbf169a46edd0')
    flight = Action('fb46ccdd49e4fe04')
    winds = Action('6b7773a3d99fa700')
    buff = instant_buff(winds, 'Play_YuJi_Skill_B', path+'s2b1')
    # Match the child by the effect ID also checked by Yu's attack paths.
    shield = Action('f8573b470a8b44d5')
    (at, _, apply), = shield.events(0x353f4812)
    assert at == integer(apply[0], 0) == 0
    assert (integer(apply[7], 0), integer(apply[8], 0)) == (174260, 174250)
    assert not any(tag in (WINDUP, 0x83c28ced, 0x6c29c8ce, 0x0d544a85) for tag, _ in shield.tracks)
    vault = Action('ae43e09f5cb29603')
    volleys = [Action(key) for key in (
        '4c41073b9e011e59', '4fcb4af2fdacaf64', '4ec7d8a9dc3e1da5',
        '4914b9a43bc35044', '4810475c1ad5271d', '4b9a8a137980b928')]
    # Package records have opaque keys. Match the two primary paths by
    # the tier conditions on u1b2 and the follow-ups by their sibling keys
    # and damage tracks. The volley actions never request u1b34.
    flights = {name: Action(key) for name, key in {
        'u1b2': '3e0aa3c84cf209ca', 'u1b3': 'bfbd80e60d3be4bf',
        'u1b30': '8fbbf7aa3da8acb6', 'u1b31': '8e7681621c1dad3a',
        'u1b32': '8db3993b7f539f22', 'u1b33': '8c6e23f35e48360e',
        'u1b35': '8a45c18398f0b6fe'}.items()}
    # The two selected condition tracks bind tiers three and five.
    conditions = flights['u1b2'].events(0x75032941, include=(17410,))
    assert [integer(p[35], 0) for _, _, p in conditions] == [174002, 174004]
    sources.update(single=single.source, double=double.source, oak=oak.source, oakFlight=flight.source,
                   winds=winds.source, shield=shield.source, vault=vault.source,
                   volleys=[v.source for v in volleys], flights={k: a.source for k, a in flights.items()})
    assert any(14 in p and integer(p[14], 0) == 174010 and integer(p[15], 0) == 174090
               for _, _, p in double.events(0x353f4812))
    return dict(attackRelease=release, passiveStart=passive_start, buff=buff, stats=yu_effects(sources),
                arrows=yu_arrows(single, double), oak=oak_bolt(oak, flight), vault=vaulting_shot(vault, volleys, flights), sources=sources)


def devara():
    sources = {}
    def read(name, key):
        action = Action(key)
        sources[name] = action.source
        return action

    def box(action, slot):
        (_, _, shape), = action.events(SHAPE)
        (_, _, origin), = action.events(0xb0bf3fe9)
        assert integer(shape[0], 0) == integer(origin[0], 0) == slot and integer(shape[1], 0) == 0
        side, _, forward = unpack_from('<iii', origin[26])
        assert side == 0
        width, _, depth = unpack_from('<iii', shape[3])
        return dict(forward=forward, width=width, depth=depth)

    from combat_tables import number
    effect, _, _, sources['effects'] = hero_effects('537_DaSiKong')

    def magic(key, path):
        # The repeated strike alone uses the lower-case model folder.
        row = effect(key, path, 1, '537_dasikong' if key == 537039 else '537_DaSiKong')
        return dict(base=number(row, 196), growth=number(row, 272), magic=number(row, 204))

    scaling = read('level', '05a5e1ba77d494c9')
    formulas = {text(p[18]):text(p[15]) for _, _, p in scaling.events(0xf2f2edd2)}
    bindings = {integer(p[1], 0):text(p[7][4:]) for _, _, p in scaling.events(0xa4387dd5)}
    assert [(text(p[0]), text(p[3]), text(p[5])) for _, _, p in scaling.events(0x11e9a1f8)] == [
        (name, 'AttackCD', 'jinzhanCD') for name in ('A1', 'A2', 'A3', 'A11')]
    assert formulas['jinzhanCD'] == '9250-(X-1)*750/14'
    heal = health_recovery(effect(537900, 'A1E11', 3))
    primary = magic(537035, 'A1E5')
    splash = magic(537036, 'A1E5')
    assert primary == magic(537037, 'A1E5')
    for key, row in [(537900, heal), (537035, primary), (537037, primary), (537036, splash)]:
        assert formulas[bindings[key]] == '(X-1)*%d/14' % row['base'] and not row['growth']
        row['levelGain'] = row['base']
    wave_hit = read('waveHit', '85bfc4ad77596850')
    assert [(integer(p[14], 0), integer(p[15], 0)) for _, _, p in wave_hit.events(0x353f4812)] == [
        (537035, 537045), (537036, 537046)]
    for key, row in [(537045, primary), (537046, splash), (537047, primary)]:
        physical = effect(key, 'A1E55', 0)
        assert number(physical, 200) == number(physical, 228)
        row['physical'] = number(physical, 200)
    assert primary['physical'] == 10000
    lightning = read('lightning', 'd6a2739ea405c2c3')
    (_, _, arc), = lightning.events(0xe5c464c4)
    chain_rate = number(effect(integer(arc[2], 0), 'A1E17', 0), 200)
    chain_radius = integer(arc[4], 0)
    # Field 5 follows the count override and search radius. The four
    # Reign hop actions use the same value. Interpret it as milliseconds
    # between selections, independently of each link's visual duration.
    chain_interval = integer(arc[5], 0)
    assert chain_interval == 66
    actors = [(at, text(p[3]), integer(p[4], 0)) for at, _, p in lightning.events(0x6ab9e978)]
    assert actors == [(0, 'BounceBuffAActor', 6), (0, 'BounceBuffBActor', 7)]

    def link(action, pair):
        (at, duration, line), = action.events(0x97a84c8a)
        assert at == 0 and tuple(integer(line[i], 0) for i in (0, 1)) == pair
        assert text(line[4]).endswith('/537_DaSiKong/DaSiKong_attack01C_02')
        x, height, forward = unpack_from('<iii', line[6])
        side, end, depth = unpack_from('<iii', line[7])
        assert x == side == depth == 0
        return dict(duration=duration, height=height, forward=forward, endHeight=end)

    chain_link = link(lightning, (6, 7))
    skills = [magic(537100, 'S1E1'), magic(537200, 'S2E1')]
    shield = health_shield(effect(537821, 'S2E6', 27))

    windows = set()
    attacks = []
    for i, key in enumerate(('640f28bf169e761f', 'e789db4b55563465', '6617862e14c26c9a', '758a147987e1779b')):
        action = read('attack'+str(i+1), key)
        # A range test selects either the punch or the projectile branch.
        # Both share a recovery clock. The fourth also tests the form buff.
        (branch,) = [n for n, (tag, _) in enumerate(action.tracks) if tag == 0xc4cb4eb9]
        (_, _, condition), = action.events(0xc4cb4eb9)
        assert integer(condition[2], 0) == 1 and integer(condition[5], 0) == 2
        selectors = []
        for tag, data in action.tracks:
            if tag in (0x9ff39e9b, LAUNCH, SHAPE) and not data[0] and integer(data, 1):
                tests = dict(unpack_from('<IB', data, 14+5*n) for n in range(integer(data, 10)))
                selectors.append((tag, tests[branch]))
        assert selectors == [(0x9ff39e9b, 1), (SHAPE, 1), (0x9ff39e9b, 0)]+[(LAUNCH, 0)]*(2 if i == 3 else 1)
        assert [unpack_from('<IB', d, 14) for tag, d in action.tracks if tag == 0xf16f957a] == [(branch, 0), (branch, 1)]
        (_, _, ranged), (_, _, melee) = action.events(0xf16f957a, {4:'AttackCD'} if i else None)
        assert 4 not in ranged
        if not i:
            first_rate = integer(melee[4], 0)
        if i == 3:
            assert any([integer(p[j], 0) for j in (88, 89, 90)] == [537037, 537008, 537047]
                       for _, _, p in action.events(CONTACT) if 90 in p)
        clips = [text(p[1]) for _, _, p in action.events(0x9ff39e9b)]
        assert clips == ['Atk'+str(i+1), 'Atk'+str(i+5)]
        punch, = {t for t, _, _ in action.events(CONTACT)}
        assert any(integer(p[89], 0) == (537008 if i == 3 else 537001)
                   for _, _, p in action.events(CONTACT) if 89 in p)
        launches = [(t, text(p[3]).split('/')[-1]) for t, _, p in action.events(LAUNCH)]
        assert [name for _, name in launches] == (['A1B5.xml', 'A1B6.xml'] if i == 3 else ['A1B12.xml'])
        release, = {t for t, _ in launches}
        recovery = max(t+d for t, d, _ in action.events(0x6c29c8ce))
        assert recovery == max(t for t, _, _ in action.events(0x0d544a85))
        assert max(release, punch) < recovery
        if i < 3:
            (_, _, chain), = action.events(0xb693893c)
            assert integer(chain[4], 0) == 53700+(i+1)%3
            assert integer(chain[19], 0) == 53700
            windows.add(integer(chain[3], 0))
        attacks.append(dict(close=integer(condition[4], 0), punch=punch, release=release,
                            recovery=recovery, box=box(action, 4 if i == 3 else 2)))

    bolt = read('bolt', '77c62878c562d29e')
    (start, _, motion), = bolt.events(MOTION)
    assert start == 0 and integer(motion[1], 0) == 1 and integer(motion[0], 0) == 2
    # Base form waits for the motion selector. Legacy tests the form
    # buff alone for both the actor link and the direct hit at time zero.
    direct_link = link(bolt, (0, 1))
    assert bolt.tracks[0][0] == 0x75032941 and bolt.tracks[5][0] == MOTION
    assert integer(next(bolt.events(0x75032941))[2][35], 0) == 537700
    assert number(effect(537700, 'P0E1', 65535), 160) == 8000
    def tests_for(index):
        tag, data = bolt.tracks[index]
        return tag, [unpack_from('<IB', data, 14+5*j) for j in range(integer(data, 10))]
    assert tests_for(6) == (0x353f4812, [(5, 1), (0, 0)])
    assert tests_for(10) == (0x97a84c8a, [(0, 1)])
    assert tests_for(15) == (0x353f4812, [(0, 1)])
    assert [(t, integer(p[15], 0)) for t, _, p in bolt.events(0x353f4812)
            if 14 in p and integer(p[14], 0) == 537000] == [(0, 537002), (0, 537007)]
    impact_sound = read('attackImpact', 'd271b3bfa0940f72')
    (at, _, mark), = impact_sound.events(0x75032941)
    assert at == 0 and integer(mark[0], 0) == 0 and integer(mark[35], 0) == 537700
    assert [unpack_from('<IB', track, 14) for tag, track in impact_sound.tracks
            if tag == 0x6f3713b9] == [(0, 0), (0, 1)]
    assert [(t, integer(p[0], 0), text(p[1])) for t, _, p in impact_sound.events(0x6f3713b9)] == [
        (0, 1, 'Play_DiFanLuo_Attack_Hit'), (0, 1, 'Play_DiFanLuo_Attack_Hit_S')]
    (_, _, shape), = bolt.events(SHAPE)
    assert integer(shape[0], 0) == 2
    # The center is half a depth behind the motion point.
    assert unpack_from('<iii', shape[3])[2] == -2*unpack_from('<iii', shape[5])[2]
    waves = []
    for name, key in [('wave', '73956899c192d016'), ('legacyWave', 'f01ab50c0296c0ef')]:
        action = read(name, key)
        (launch, span, move), = action.events(MOTION)
        assert integer(move[0], 0) == 2
        # Both scans stay on slot 2 after its motion ends. The last
        # Legacy shape starts exactly when the forward travel finishes.
        (heal_at, active, recovery), (hit_at, window, damage) = action.events(CONTACT)
        assert heal_at == hit_at == launch and active == window > span
        assert integer(recovery[82], 0) == 537900 and integer(damage[88], 0) == 537005
        for contact, limit in [(recovery, 1), (damage, 32)]:
            assert [integer(contact[i], 0) for i in (0, 4, 64, 75)] == [2, 30, limit, 1]
        forward, = {unpack_from('<iii', p[26])[2] for _, _, p in action.events(0xb0bf3fe9, {33:'_TargetDir'})}
        shapes = [(t, *unpack_from('<iii', p[3])) for t, _, p in action.events(SHAPE)]
        depth, = {s[3] for s in shapes}
        if name == 'legacyWave':
            assert shapes[-1][0] == launch+span
        # The default skin chooses one of three prefabs at each strike.
        # They share the same local position and attach to a stationary
        # anchor instead of following the damage box on slot 2.
        groups = {}
        visual_end = 0
        for t, life, layer in action.events(ATTACH, exclude=(53703,)):
            visual_end = max(visual_end, t + life)
            slot = 3 if name == 'legacyWave' else 4
            assert life == 1000 and integer(layer[4], 0) == integer(layer[5], 0) == slot
            x, y, z = [round(v*1000) for v in unpack_from('<fff', layer[18])]
            assert y == 100
            groups.setdefault((t, x, z+forward), []).append(text(layer[8]).split('/')[-1])
        assert len(groups) == (6 if name == 'legacyWave' else 3)
        for variants in groups.values():
            assert variants == ['DaSiKong_attack02A_01'+s for s in ['', 'a', 'b']]
        waves.append(dict(launch=launch, span=span, end=launch+active, strikes=list(groups), visualEnd=visual_end,
                          speed=integer(move[22], 0), forward=forward,
                          travel=integer(move[16], 0), depth=depth, widths=[[t,w] for t,w,_,_ in shapes]))

    def enhancement(action):
        (t, _, follow), = action.events(0xb693893c)
        assert t == 0 and integer(follow[4], 0) == 53709 and integer(follow[19], 0) == 53700
        return integer(follow[3], 0)

    enhanced = set()
    dashes = []
    for n, key in enumerate(('b63f8d0bc4cd6893', 'a5b70dbed71c0bad')):
        action = read('dash'+str(n+1), key)
        enhanced.add(enhancement(action))
        (start, duration, dash), = action.events(0xd7ed222f)
        (t, span, hit), = action.events(CONTACT)
        (end, _, _), = action.events(0x0d544a85)
        assert start == t == 0 and span == duration == end and integer(hit[88], 0) == 537100
        assert all(text(p[1]) == 'Spell1' for _, _, p in action.events(0x9ff39e9b))
        dashes.append(dict(duration=duration, distance=integer(dash[9], 0),
                           speed=integer(dash[20], 0), box=box(action, 2)))
    assert dashes[0] == dashes[1]
    # Both second-skill casts select the moving S2B3 action. The other
    # Spell2 records have stationary boxes and no projectile motion.
    casts = set()
    for n, key in enumerate(('35eb0cba873391a5', '260c8e0f34fe5509')):
        action = read('judgmentCast'+str(n+1), key)
        enhanced.add(enhancement(action))
        (t, _, launch), = action.events(LAUNCH)
        assert t == 0 and text(launch[3]).endswith('S2B3.xml')
        (start, lock, _), = action.events(0x6c29c8ce)
        assert start == 0
        casts.add(lock)

    orb = read('judgment', 'a445efdb5603225d')
    (end, _, _), = orb.events(0x0d544a85)
    assert casts == {end}
    (start, span, fast), (slow_at, slow_span, slow) = orb.events(MOTION, selectors=True)
    assert start == slow_at == 0 and slow_span == end
    for duration, track in [(span, fast), (slow_span, slow)]:
        assert duration*integer(track[22], 0) == 1000*integer(track[16], 0)
    origins = list(orb.events(0xb0bf3fe9))
    (spawn, forward), = {(t, unpack_from('<iii', p[26])[2]) for t, _, p in origins if integer(p[0], 0) == 2}
    shapes = [(t, integer(p[0], 0), integer(p[11], 0)) for t, _, p in orb.events(SHAPE)]
    assert [slot for _, slot, _ in shapes] == [2, 2, 3, 3] and shapes[0][0] == spawn
    hits = list(orb.events(CONTACT))
    assert [integer(p[88], 0) for _, _, p in hits] == [537208, 537210, 537207, 537209]
    assert all(integer(p[89], 0) == 537200 for _, _, p in hits[2:])
    assert [t for t, _, _ in hits[2:]] == [t for t, _, _ in shapes[2:]]
    # The slow track listens to both collision tests. The early blast
    # only runs on the first. This also cancels the later blast.
    def selectors(index):
        tr = orb.tracks[index][1]
        return [unpack_from('<IB', tr, 14+5*j) for j in range(integer(tr, 10))]
    assert [i for i, (tag, _) in enumerate(orb.tracks) if tag == CONTACT] == [14, 15, 29, 37]
    assert orb.tracks[20][0] == MOTION and selectors(20) == [(14, 1), (15, 1)]
    assert selectors(29) == selectors(34) == [(14, 1)] and not selectors(37)
    assert orb.tracks[34][0] == 0xba0a43d0 and 37 in unpack_from('<12i', orb.tracks[34][1], 45)
    (radius,) = {r for _, _, r in shapes[1:]}
    clips = [(t, d, text(p[1])) for t, d, p in orb.events(0x9ff39e9b)]
    assert clips[0] == (0, hits[2][0], 'Spell2')
    assert [t for t, _, name in clips if name == 'Spell2_1'] == [hits[2][0], hits[0][1]]
    judgment = dict(spawn=spawn, forward=forward, speed=integer(fast[22], 0),
                    travel=integer(fast[16], 0), span=span, slow=integer(slow[22], 0),
                    initialRadius=shapes[0][2], expand=shapes[1][0], radius=radius, recovery=end,
                    contacts=[dict(start=t, end=t+d, blast=hits[i+2][0]) for i, (t, d, _) in enumerate(hits[:2])])

    ascent = read('echo', 'e07d6a2f1257cd90')
    (t, rise, clip), = ascent.events(0x9ff39e9b)
    assert t == 0 and text(clip[1]) == 'Spell3'
    assert [text(p[3]).split('/')[-1] for t, _, p in ascent.events(LAUNCH) if t == rise] == ['P0B1', 'P0B2']
    (end, _, _), = ascent.events(0x0d544a85)
    assert max(t+d for t, d, _ in ascent.events(0x6c29c8ce)) == end
    (_, _, search), = ascent.events(0xc4cb4eb9)
    landing = read('echoLanding', '474cb89bb5390f29')
    (_, _, area), = landing.events(SHAPE)
    (at, _, impact), = landing.events(CONTACT)
    assert at == 0 and integer(impact[88], 0) == 537302 and integer(impact[0], 0) == integer(area[0], 0)
    form = read('legacy', '20d28ff15295bfad')
    (at, duration, skin), = form.events(0x839277b7)
    assert at == 0 and '53700_DaSiKong_BianShen' in text(skin[1])
    bolts = read('echoBolts', 'e4ae2a0e16aa34ab')
    (start, span, strike), = bolts.events(CONTACT)
    (_, _, zone), = bolts.events(SHAPE)
    assert integer(zone[11], 0) == integer(search[4], 0)
    interval = integer(strike[4], 0)
    assert not start and not span % interval and span <= rise
    assert [integer(strike[j], 0) for j in (64, 75, 82, 83, 88)] == [1, 32, 537912, 537040, 537039]
    speed = effect(537804, 'U2E1', 6)
    assert number(speed, 160) == rise
    echo = dict(rise=rise, recovery=end, search=integer(search[4], 0), radius=integer(area[11], 0), legacy=duration,
                count=span//interval, interval=interval, speed=number(speed, 196), chainRate=chain_rate,
                chainRadius=chain_radius, chainInterval=chain_interval, directLink=direct_link, chainLink=chain_link,
                bolt=magic(537039, 'U2E6'), shield=health_shield(effect(537040, 'S2E6', 27)),
                landing=magic(537302, 'U1E1'))
    comboWindow, = windows
    enhancedWindow, = enhanced
    return dict(attacks=attacks, comboWindow=comboWindow, enhancedWindow=enhancedWindow,
                boltSpeed=integer(motion[22], 0), waves=waves, dash=dashes[0],
                judgment=judgment, echo=echo, sources=sources, skills=skills, shield=shield,
                primary=primary, splash=splash, heal=heal, punchRate=dict(first=first_rate, base=9250, loss=750))


def basic_window(a, hero):
    windows = set()
    for at, span, p in a.events(0xb693893c, selectors=True):
        assert at == span == 0 and integer(p[19], 0)//100 == hero
        windows.add(integer(p[3], 0))
    (window,) = windows
    return window


def ranged_actions():
    # The same skill family can have non-homing and conditional variants.
    # Choose homing child actions by damage family and motion trigger.
    casts = {
        106: ('d99ba105ab6b3344', 'da1d012c28f94522', 'db217374295f8171'),
        109: ('5993f431ab2ed0eb', '5a15545828f5e7c1', '5b19c6a02971c9b3'),
        110: ('10faeec942dce2db', '1347c3812193662f', '157025f167f61d91'),
        112: ('370daa500536d9a7', 'b4d3fac346e6857c', '35054ce1878bd2b8', 'b2280c54c0a027b7'),
        118: ('52381a04a00d2749', '51b6badda3c193ed', '50b248952214505b', '576d4c2b25ecc3a5'),
        142: ('64ac7ba7961928ee', 'e7262f3455fb7be3', '66b4d916148e4104'),
        152: ('63f95cbb51a29479', 'e07ea92eb2331af3', '61738b4c93fc5dab'),
        169: ('9b5b2ef5a9c4f41a', '980e5a3d4aa1fe88'),
        174: ('3a2d2563c89d9964', 'b9d8a4118b0275d5', '38a753f4ca9eae91'),
        184: ('eec1f8359c9a262e', '6dae7ce45fee5cbb', 'ecb99ac61e9c1668'),
    }
    missiles = {
        106: ('4a5db5e4b88df03e', 'c95e92e23b00de60', 'c85e13833a9e519a'),
        109: ('ca34a471b8c1aa21', '4936816f3bfb924b', '483602103a012638'),
        112: ('2448611ed6ce5690', '27f6edb4951eaabb', 'a6652e3e541ae607', 'a115081213e3b58f'),
        118: ('41f7daab336edb9a',),
        142: ('77a3d7c3c50ba5fe',),
        152: ('f0370c8622b6bc67', '6a2f738bf86a4a8b', 'eb9dd5bfd9f939a2'),
        169: ('08965380daffc8bb', 'ab374bec19f5c3b2'),
        184: ('7d15a480cffe85d6', '7ec40e6c0cab4f49', 'ff3271a04d3fda27'),
    }
    timings, flights, sources = {}, {}, {}
    icicles = None
    for hero, keys in casts.items():
        sources[hero] = []
        for key in keys:
            a = Action(key)
            sources[hero].append(a.source)
            window = basic_window(a, hero)
            recovery = max(at+d for at, d, _ in a.events(0x6c29c8ce, selectors=True))
            assert max(at for at, _, _ in a.events(0x0d544a85, selectors=True)) == recovery
            shots = sorted((t, text(p[3]).lower()) for t, _, p in a.events(LAUNCH, selectors=True))
            assert all('/prefab_hero/'+str(hero)+'_' in path for _, path in shots)
            if len(shots) > 1:
                assert hero == 152 and [text(p[1]) for _, _, p in a.events(0x9ff39e9b, selectors=True)] == ['Atk3']
                assert [path.split('/')[-1] for _, path in shots] == ['a3b21', 'a3b11', 'a3b31']
                icicles = [t for t, _ in shots]
            assert 0 < shots[-1][0] < recovery <= a.duration
            timing = dict(release=shots[-1][0], recovery=recovery)
            # Luban has separate ordinary and barrage windows.
            if hero != 112:
                timing['window'] = window
            if hero == 152:
                (swap,) = a.events(0xb693893c)
                assert integer(swap[2][4], 0) == 15200+(keys.index(key)+1)%3
            assert timings.setdefault(hero, timing) == timing
        for child in missiles.get(hero, ()):
            a = Action(child)
            sources[hero].append(a.source)
            (start, _, motion), = a.events(MOTION, selectors=True)
            assert start == 0 and integer(motion[1], 0) == 1
            (hit,) = [integer(p[14], 0) for _, _, p in a.events(0x353f4812, selectors=True) if 14 in p]
            assert hit//1000 == hero and hit%1000 <= 30
            (_, _, origin), = a.events(0xb0bf3fe9, selectors=True)
            (_, _, shape), = a.events(SHAPE, selectors=True)
            assert integer(shape[1], 0) == 0
            assert origin[0] == shape[0] == motion[0]
            width, _, depth = unpack_from('<iii', shape[3])
            side, _, forward = unpack_from('<iii', origin[26])
            assert width == depth and side == 0
            flight = dict(speed=integer(motion[22], 0), forward=forward, depth=depth)
            assert flights.setdefault(hero, flight) == flight
    assert icicles is not None
    feathers = []
    for key in ('057c7946774441fb', '803f500cd2fea051', '00d358d4522a0646'):
        a = Action(key)
        sources[110].append(a.source)
        (_, _, motion), = a.events(MOTION)
        (_, _, origin), = a.events(0xb0bf3fe9)
        (_, _, shape), = a.events(SHAPE)
        assert {integer(p[88], 0) for _, _, p in a.events(CONTACT)} == {110000, 110002}
        side, _, forward = unpack_from('<iii', origin[26])
        width, _, depth = unpack_from('<iii', shape[3])
        feathers.append(dict(speed=integer(motion[22], 0), distance=integer(motion[16], 0),
                             side=side, forward=forward, width=width, depth=depth))
    return dict(timings=timings, flights=flights, feathers=feathers, icicles=icicles, sources=sources)


def melee_actions():
    # Group by basic skill family, including alternate critical and suit
    # tracks. The action duration includes an animation tail. Contact and
    # the last control boundary each have their own event.
    groups = {
        105: ('c6aefc84b4d5dba8', 'c52c9d5e37ec7cf4', 'c4282b16366dab35'),
        114: ('078c0189b5c6719c', '043f2dd1d6b5d26a', '0584a31977a43603'),
        117: ('7020fb41024e270b', 'f39aaece4131fe84', '722859b100f958fa'),
        123: ('ba340640482e2c17', 'b8ae34d1ca7f44be', '39e085ee8b4cb340',
              '3f19a43c0d424aca', '3d1146cd8fcbb631', 'be65c61e4cad2f08'),
        129: ('8ca83e09de49f5da', '67379e00d5735d8f', 'e6c448e3f42cce5d'),
        153: ('c0dcbe2192494160', 'c36602d971e42e22', 'c262909050278f30'),
        166: ('0700422cf501f8d6', '04b36d74f6c1d041'),
        167: ('b80683d0ca0b6f4d', '3b40325d09721146', 'ba8c543fc8661cd8'),
        193: ('ecd3d97fbe7a078e', '6f4e8d0cddc14011', 'eedb37effc83eca1'),
        538: ('42478465d079fc29', '41c5243fb3e2d4dd', '40c1b2f6126e1139'),
        'hammer': ('3f5c53f40daf7312', 'f5459d3e4740ba2c'),
    }
    sources, timings, boxes = {}, {}, {}
    for group, keys in groups.items():
        hero = 117 if group == 'hammer' else group
        sources[group] = []
        records = set()
        windows = set()
        for key in keys:
            a = Action(key)
            sources[group].append(a.source)
            window = basic_window(a, hero)
            if group == 123 and key == '3d1146cd8fcbb631':
                # The enchanted action with only Atk3 animation branches.
                clips = [track for tag, track in a.tracks if tag == 0x9ff39e9b and track[0] == 11]
                assert clips and all(b'Atk3' in track for track in clips)
                enchant_window = window
            else:
                windows.add(window)
            def events(tag):
                return list(a.events(tag, selectors=True))
            hits = events(CONTACT)
            assert any(integer(p[k], 0)//1000 == hero for _, _, p in hits for k in (88, 89) if k in p), key
            assert any(integer(p[19], 0) == hero*100 for _, _, p in events(0xb693893c)), key
            contact, = {at for at, _, _ in hits}
            recovery = max(at+d for at, d, _ in events(0x6c29c8ce))
            assert max(at for at, _, _ in events(0x0d544a85)) == recovery
            assert 0 < contact < recovery <= a.duration
            if hero == 153:
                assert all(integer(p[89], 0) == 153210 for _, _, p in hits)
                (clip,) = {text(p[1]) for _, _, p in events(0x9ff39e9b)}
                suffix = {'Atk1':'01','Atk2':'02','Atk3':'04'}[clip]
                assert [(at,text(p[6]).split('/')[-1]) for at,_,p in events(EFFECT)] == [
                    (0,'lanlingwang_attack_'+suffix)]
            if hero == 117:
                (clip,) = {text(p[1]) for _, _, p in events(0x9ff39e9b)}
                assert (clip == 'Atk3') == (group == 'hammer')
                assert (117030 if group == 'hammer' else 117000) in {integer(p[88], 0) for _, _, p in hits}
            # Use the horizontal footprint of the box on the contact actor.
            # The direction binding, when present, points at the target.
            bindings = {33: 'targetdir'} if hero in (105, 114, 129) else None
            origins = a.events(0xb0bf3fe9, bindings, selectors=True)
            (x, _, forward), = {unpack_from('<iii', p[26]) for _, _, p in origins if integer(p[0], 0) == 2}
            assert x == 0
            sizes = set()
            for at, _, p in events(SHAPE):
                assert at == contact and integer(p[0], 0) == 2 and integer(p[1], 0) == 0
                width, _, depth = unpack_from('<iii', p[3])
                sizes.add((width, depth))
            (width, depth), = sizes
            variant = group
            if group == 105 and integer(hits[0][2][88], 0) == 105020:
                variant = 'punch'
            if group == 167 and any(text(p[1]) == 'Atk3' for _, _, p in events(0x9ff39e9b)):
                variant = 'thrust'
            box = dict(forward=forward, width=width, depth=depth)
            assert boxes.setdefault(variant, box) == box, key
            records.add((contact, recovery))
        (contact, recovery), = records
        (window,) = windows
        timings[group] = dict(contact=contact, recovery=recovery, window=window)
        if group == 123:
            timings[group]['enchantedThird'] = enchant_window
    return dict(timings=timings, boxes=boxes, sources=sources)


def battlefield():
    # These tower variants reference the same charge and three projectile
    # emitters as the field renderer. Both attack-count branches must agree.
    tower = set()
    sources = {}
    for key, side in [('2b836c0019f2241f', 'A'), ('1dfe9350af6f5f5b', 'A'),
                      ('c7384745f504afb3', 'B'), ('71bd3f24031ebe39', 'B')]:
        a = Action(key)
        sources.setdefault('tower', []).append(a.source)
        def tracks(tag):
            return a.events(tag, selectors=True)
        attachments = list(tracks(ATTACH))
        effects = [text(p[8]).split('/')[-1] for _, _, p in attachments]
        assert effects == ['jianta_xvli_'+side+'_01']+[f'jianta_fly_{side}_0{i}' for i in range(1, 4)]

        # Follow the conditions on each projectile emitter back to the
        # towerAttackCount comparisons. One variant pads with an empty link.
        def dependencies(kind):
            for tag, raw in a.tracks:
                if tag == kind:
                    links = [integer(raw, 14+5*j) for j in range(integer(raw, 10))]
                    yield tuple(i for i in links if i != 0xffffffff)

        compare = 0xb7ceef06
        counts = {}
        indices = [i for i, (tag, _) in enumerate(a.tracks) if tag == compare]
        for i, (at, _, p) in zip(indices, tracks(compare), strict=True):
            assert at == 0 and text(p[0]) == 'towerAttackCount'
            counts[i] = integer(p[5], 0)
            if i == indices[-1]:
                assert integer(p[4], 0) == 5
            else:
                assert 4 not in p
        charge_link, first, second, last = dependencies(ATTACH)
        assert not charge_link and first+second+last == tuple(indices)
        assert list(dependencies(MOTION)) == [first+second, last]
        assert list(counts.values()) == list(range(1, len(indices)+1))
        stages = tuple(counts[group[0]] for group in (first, second, last))
        cues = [(at, text(p[1])) for at, _, p in tracks(0xc10a035c)]
        assert cues == [(0, 'Play_FangYuta_Attack')]*2
        hits = list(tracks(0x353f4812))
        assert [integer(p[14], 0) for _, _, p in hits] == [500009 if side == 'A' else 50000, 50001]
        assert [integer(b, 14) for tag, b in a.tracks if tag == 0x353f4812] == [
            i for i, (tag, _) in enumerate(a.tracks) if tag == MOTION]
        paths = list(tracks(MOTION))
        assert len(paths) == 2
        for at, duration, p in paths:
            assert integer(p[0], 0) == 2 and integer(p[1], 0) == 1
            assert all(span == duration and 0 <= at-start <= 4 for start, span, _ in attachments[1:])
            tower.add((at, integer(p[22], 0), duration, stages))
    (charge, speed, flight, stages), = tower
    result = dict(tower=dict(charge=charge, speed=speed, flight=flight, stages=stages))

    # Base crystals and spring guns launch their own bullets immediately,
    # using the same attack cue. The detached flights are checked below.
    for skill, pair in [('skill2_bullet_base', ('eb8443a959dcc1e7', '07357b837575385d')),
                        ('skill1_spring_bullet', ('a6e2aafbb4eab3b5', '0a2dc697d814b8cc'))]:
        for suffix, key in zip(('', '_red'), pair):
            a = Action(key)
            sources.setdefault('defense', []).append(a.source)
            assert launch_time('prefab_characters/prefab_organ/tower/', a, skill+suffix) == 0
            (at, _, cue), = a.events(0xc10a035c)
            assert at == 0 and text(cue[1]) == 'Play_FangYuta_Attack'

    # The four immediate jianta flights have the same impact IDs as
    # ordinary tower bolts, linked to movement completion without charge.
    # The launch paths above do not name the detached projectile records.
    # Export the common motion separately from the two visual families.
    direct = set()
    heights = {}
    for group, pair in [
            ('large', [('l_01', 'd8f48a132adf10d6'), ('l_02', '74307d2e4635ac1d')]),
            ('small', [('s_01', 'ff7958e54df04d10'), ('m_02', '13444e4b611354eb')])]:
        for (variant, key), effect_id in zip(pair, (50000, 500009)):
            a = Action(key)
            sources.setdefault('defenseBolt', []).append(a.source)
            (spawn, life, body), = a.events(0xb0bf3fe9)
            (at, duration, move), = a.events(MOTION)
            (hit, _, effect), = a.events(0x353f4812)
            assert spawn == at == hit == 0 and life == a.duration >= duration
            assert text(body[18]).endswith('/jianta_fly_'+variant)
            assert integer(body[0], 0) == integer(move[0], 0) == integer(effect[2], 0) == 2
            assert integer(move[1], 0) == 1 and effect[5] == bytes([1])
            assert integer(effect[14], 0) == effect_id
            (parent,) = (integer(b, 14) for tag, b in a.tracks if tag == 0x353f4812)
            assert a.tracks[parent][0] == MOTION
            x, height, z = unpack_from('<iii', body[26])
            assert x == z == 0 and heights.setdefault(group, height) == height
            direct.add((integer(move[22], 0), duration))
    (speed, duration), = direct
    result['defenseBolt'] = dict(speed=speed, flight=duration, heights=heights)

    def combo_window(a, combo):
        at, _, p = combo
        (start, lock, _), = a.events(0x6c29c8ce)
        assert start == 0 and at == lock
        return lock, integer(p[3], 0)

    # 10010 has two animation branches. Both share one damage track.
    windows, durations, hits = set(), set(), set()
    for key, base, clips, following in [
            ('aafae56038a07e66', 10010, ['Atk1', 'Atk4'], [10011, 10010]),
            ('49ed2571fb606b2c', 10011, ['Atk2'], [10010])]:
        a = Action(key)
        sources.setdefault('warrior', []).append(a.source)
        durations.add(a.duration)
        assert [text(p[1]) for _, _, p in a.events(0x9ff39e9b, selectors=True)] == clips
        (at, _, damage), = a.events(0x353f4812)
        assert integer(damage[14], 0) == 10000
        hits.add(at)
        links = list(a.events(0xb693893c, selectors=True))
        assert [(integer(p[19], 0), integer(p[4], 0)) for _, _, p in links] == [(base, n) for n in following]
        windows.update(combo_window(a, link) for link in links)
    duration, = durations
    hit, = hits
    (link, timeout), = windows
    result['warrior'] = dict(duration=duration, release=[hit], link=link, timeout=timeout)
    windows.clear()
    # Match the three-animation wizard combo by its next-action IDs.
    times = []
    durations = set()
    for index, key in enumerate(['5b83c9ff69642fd2', '58f98548eaa90499', '59fdf790ebf29499']):
        a = Action(key)
        sources.setdefault('wizard', []).append(a.source)
        (at, _, launch), = a.events(LAUNCH)
        (_, _, anim), = a.events(0x9ff39e9b)
        (event,) = a.events(0xb693893c)
        windows.add(combo_window(a, event))
        _, _, combo = event
        assert text(anim[1]) == 'Atk'+str(index+1)
        assert integer(combo[19], 0) == 10012 and integer(combo[4], 0) == [10022, 10023, 10012][index]
        suffix = '_'+str(index) if index else ''
        assert text(launch[3]).lower() == 'prefab_characters/prefab_soldier/mst_bingxianwizard01/skill/monster_atk_bullet'+suffix
        durations.add(a.duration)
        times.append(at)
    duration, = durations
    (link, timeout), = windows
    result['wizard'] = dict(duration=duration, release=times, link=link, timeout=timeout)

    # Unit skill 10016 maps to Mst_SuperSoldier1/M1A1_01. Both
    # copies of the follow-up strike at the same time, even though a
    # shorter variant trims the recovery after contact.
    super_times = {}
    for index, keys in enumerate([('5173633b2345e6cc', '4fe1577bbd1a659a'),
                                  ('52f5c261e00a740d', '2c3345ed7ed1c738')]):
        for key in keys:
            a = Action(key)
            sources.setdefault('super', []).append(a.source)
            (start, duration, anim), = a.events(0x9ff39e9b)
            (begin, lock, _), = a.events(0x6c29c8ce)
            (at, _, hit), = a.events(0x353f4812)
            (link, _, swap), = a.events(0xb693893c)
            assert start == begin == 0 and duration == lock <= a.duration
            assert text(anim[1]) == 'Atk' + str(index + 1) and integer(hit[14], 0) == 10016
            assert integer(swap[19], 0) == 10016 and integer(swap[4], 0) == 10017 - index
            assert at == link and duration in (1200, 1500)
            super_times.setdefault(duration, set()).add((index, at, integer(swap[3], 0)))
    (duration,) = [d for d, times in super_times.items() if len(times) == 2]
    (_, first, timeout), (_, second, again) = sorted(super_times[duration])
    assert first == second and timeout == again
    result['super'] = dict(duration=duration, release=[first, second], link=first, timeout=timeout)

    # Use the animation and its lock. One crossbow action has a longer
    # tail after both have ended. Check paired records independently.
    for name, clip, path, keys in [
        ('archer', 'Atk1', 'soldier/mst_crossbow1/skill/monster_atk_bullet',
         ['fe1b324acc5bdf43', '40a6c063d2f5887e']),
        ('ballista', 'Atk1', 'soldier/mst_truck3/skill/monster_atk_bullet',
         ['0384db2331a4cff0']),
        ('cannon', 'Atk1', 'soldier/soldier_gongchengche/skill/monster_atk_bullet_new.xml',
         ['1e52b294ec861676']),
        ('vanguard', 'Atk1', 'monster/pvpmonster_dragonsoldier_blue/skill/monster_atk_bullet',
         ['87666038b59a7e37', 'd21fe98660305767']),
        ('tempest', 'Atk1', 'monster/pvpmonster_dragonstormsoldier/skill/a3b1_new.xml',
         ['2d0d58981f7bcf61', '389ebf43ca61ce2e']),
        ('tempestHeavy', 'Atk2', 'monster/pvpmonster_dragonstormsoldier/skill/monster_atk_bullet.xml',
         ['24f3c18796b2be14', '315865e98336e4b3'])]:
        timings = set()
        for key in keys:
            a = Action(key)
            sources.setdefault(name, []).append(a.source)
            (start, duration, anim), = a.events(0x9ff39e9b)
            (at, _, launch), = a.events(LAUNCH)
            (begin, lock, _), = a.events(0x6c29c8ce)
            assert start == begin == 0 and lock == duration <= a.duration
            assert text(anim[1]) == clip
            assert text(launch[3]).lower() == 'prefab_characters/prefab_'+path
            if name == 'ballista':
                # The two Tank attacks also use the truck burst. Check
                # the sound cue to distinguish the single ballista row.
                (zero, _, cue), = a.events(0xc10a035c)
                assert zero == 0 and text(cue[1]) == 'Play_V72_SFX_Ballista_Attack'
            if name == 'tempestHeavy':
                (cue_at, _, cue), = a.events(0xc10a035c)
                (badge_at, span, badge), = a.events(0xdd79496b)
                (grant, _, buff), = a.events(0x353f4812)
                assert text(cue[1]) == 'Play_xianfeng_lightning' and cue_at < at
                assert badge_at == 0 and span == duration and integer(badge[0], 0) == 0
                assert text(badge[2]) == 'UI3D/Battle/Battle_ControlledImmunity.prefab'
                assert grant == 4 and integer(buff[7], 0) == 602310
            timings.add((duration, at))
        (duration, at), = timings
        result[name] = dict(duration=duration, release=[at])

    # The two lightning hit actions connect the attacker to the target
    # immediately. Neither carries a moving fireball or a collision scan.
    bolts = set()
    for key in ('6c52a3a65e558091', '79849e004b1b78f2'):
        a = Action(key)
        sources['tempestHeavy'].append(a.source)
        (start, span, line), = a.events(0x97a84c8a)
        (sound, _, cue), = a.events(0xc10a035c)
        (at, _, hit), = a.events(0xb3b63503)
        (spawn, _, origin), = a.events(0xb0bf3fe9)
        assert start == at == sound == spawn == 0 and not list(a.events(MOTION))
        assert text(cue[1]) == 'Play_xianfeng_lightning_hit'
        assert text(line[4]).endswith('/PVPMonster_Darkoppressor_TD/Darkoppressor_Lightning_loop_01')
        assert [integer(line[i], 0) for i in (0, 1)] == [0, 2]
        assert integer(origin[0], 0) == 2 and integer(origin[5], 0) == 1
        assert integer(hit[1], 0) == 1 and unpack_from('<II', hit[12]) == (1, 20676)
        x, height, z = unpack_from('<iii', line[6])
        dx, end, dz = unpack_from('<iii', line[7])
        ox, lift, oz = unpack_from('<iii', origin[26])
        assert x == z == dx == dz == ox == oz == 0
        bolts.add((span, height, lift, end))
    (arc, height, lift, offset), = bolts
    result['tempestHeavy'].update(arc=arc, height=height, lift=lift, endOffset=offset)
    # The ordinary 20674 dragon soldier fires at the target itself.
    # The similar 20174 projectile has a two-unit collision box. Neither
    # the normal nor winter variant of 20674 has that collision track.
    flights = set()
    for key in ('9ae49c1f28f35499', '4f5bccff7ddcaf16'):
        a = Action(key)
        sources.setdefault('fireball', []).append(a.source)
        assert a.slots[:3] == ['self', 'target', 'bullet'] and not list(a.events(SHAPE))
        assert [integer(p[14], 0) for _, _, p in a.events(0x353f4812)] == [20674]*4
        checks = [integer(p[1], 0) for _, _, p in a.events(0xf15d4a68)]
        assert checks == [20690001, 20670000, 20670001, 20670001, 20670000, 20690001]
        # Skip the special curved path and the two enhanced origins.
        origins = list(a.events(0xb0bf3fe9))
        motions = list(a.events(MOTION))
        assert len(origins) == 4 and len(motions) == 3
        for (_, span, origin), (start, duration, motion) in zip(origins[1:], motions, strict=True):
            assert start == 0 and duration == span and integer(origin[0], 0) == 2
            assert [integer(motion[i], 0) for i in (0, 1)] == [2, 1]
            assert integer(motion[22], 0) == integer(motions[-1][2][22], 0)
        side, height, forward = unpack_from('<iii', origins[-1][2][26])
        assert side == forward == 0
        flights.add((integer(motion[22], 0), height, duration))
    (speed, height, duration), = flights
    result['fireball'] = dict(speed=speed, height=height, duration=duration, depth=0)
    for name, hit, effect, keys in [
        # The 20160 shot family includes shells. Only this variant
        # attaches the same arrow mesh used by the lane crossbow.
        ('ballistaBolt', 20160, 'xiaobing_jian_fly', ['cbe7f463f95134c3']),
        ('arrow', 10010, 'xiaobing_jian_fly', ['3627d243043ade9a']),
        ('bolt', 10010, 'xiaobing_fly', ['03b9c58371847af7', '006cf1cb5229c1de', 'c3bb6384313685a4',
                                       '8d20f9047f4971ac', 'd5bea0fb27bfd1ee', 'a0bc46e972efe0e4']),
        ('shell', 100145, 'mst_11_truck_bullet', ['88895ea35ab16db0'])]:
        flight = set()
        for key in keys:
            a = Action(key)
            sources.setdefault(name, []).append(a.source)
            (at, _, motion), = a.events(MOTION)
            (_, _, attach), = a.events(ATTACH)
            (_, _, impact), = a.events(0x353f4812)
            (_, _, shape), = a.events(SHAPE)
            assert text(attach[8]).split('/')[-1] == effect and integer(impact[14], 0) == hit
            assert at == 0 and integer(motion[0], 0) == 2 and integer(motion[1], 0) == 1
            flight.add((integer(motion[22], 0), integer(shape[3], 8)))
        speed, depth = flight.pop()
        assert not flight
        result[name] = dict(speed=speed, depth=depth)
        if name == 'shell':
            (_, _, spawn), = a.events(0xb0bf3fe9)
            side, height, forward = unpack_from('<iii', spawn[26])
            assert side == 0 and integer(spawn[0], 0) == 2
            result[name].update(height=height, forward=forward)
        if name == 'ballistaBolt':
            (_, _, spawn), = a.events(0xb0bf3fe9)
            x, height, z = unpack_from('<iii', spawn[26])
            assert x == z == 0 and integer(spawn[0], 0) == 2
            result[name]['height'] = height
    return dict(**result, sources=sources)


def action_reader(sources):
    """Record source keys in the same order as the actions in this export."""
    def read(key):
        action = Action(key)
        sources.append(action.source)
        return action
    return read


def launch_time(root, action, name):
    (at, _, params), = action.events(LAUNCH)
    assert text(params[3]).lower() == root+name
    return at


def angela():
    sources = []
    root = 'prefab_characters/prefab_hero/142_caiwenji/skill/'

    read = action_reader(sources)

    def lock(a):
        (end, _, _), = a.events(0x0d544a85)
        assert any(t == 0 and d == end for t, d, _ in a.events(0x83c28ced))
        assert any(t == 0 and d == end for t, d, _ in a.events(0x6c29c8ce))
        return end

    def box(shape):
        assert integer(shape[1], 0) == 0
        width, _, depth = unpack_from('<iii', shape[3])
        offset = unpack_from('<iii', shape[2])[2] if 2 in shape else 0
        return dict(width=width, depth=depth, offset=offset)

    def book_clip(a, name):
        (at, length, pose), = a.events(0x9ff39e9b, exclude=(14207, 14208, 14211))
        assert at == integer(pose[0], 0) == 0 and text(pose[1]) == name and length == a.duration
        return length

    def fireball(a):
        (start, _, spawn), = a.events(0xb0bf3fe9)
        (at, _, shape), = a.events(SHAPE)
        assert start == at == 0 and integer(spawn[0], 0) == integer(shape[0], 0) == 2
        side, height, forward = unpack_from('<iii', spawn[26])
        hits = list(a.events(CONTACT))
        assert len(hits) == 2 and all(integer(p[88], 0) == 142100 for _, _, p in hits)
        (delay, duration, path), (alt, length, other) = a.events(MOTION, {3: '_TargetPos'}, selectors=True)
        assert delay == alt and duration == length and integer(path[0], 0) == 2
        assert path[23] == other[23] and integer(other[22], 0) == 17000
        # The first track has all three special-mode conditions off.
        tracks = [b for tag, b in a.tracks if tag == MOTION and not b[0] and integer(b, 1)]
        assert [[b[18+5*i] for i in range(integer(b, 10))] for b in tracks] == [[0]*3, [1]*3]
        return side, dict(**box(shape), height=height, forward=forward, release=delay,
                          duration=duration, speed=integer(path[22], 0), acceleration=integer(path[23], 0))

    launch = read('b6dce0f3c45d047d')
    assert not list(launch.events(WINDUP, selectors=True))
    assert [(t, text(p[3]).lower()) for t, _, p in launch.events(LAUNCH)] == [
        (0, root+'s1b'+str(i)) for i in range(1, 6)]
    shots = [fireball(read(k)) for k in ('a5b800ab978faeec', '260d81fcd49d9f05', 'a7c05e1a15f0a5a0',
                                         '2056efae521b5b0a', 'a18740cc93c05468')]
    offsets = sorted(side for side, _ in shots)
    assert offsets == [-2000, -1000, 0, 1000, 2000] and all(p == shots[0][1] for _, p in shots)
    barrage = dict(**shots[0][1], offsets=offsets, recovery=lock(launch), clip=book_clip(launch, 'Spell1'))

    def vortex(a):
        (_, _, orb), (_, _, area) = a.events(SHAPE)
        (_, _, spawn), (_, _, field) = a.events(0xb0bf3fe9)
        (_, _, path), = a.events(0x65e132b6)
        (at, duration, drift), = a.events(MOTION)
        assert integer(orb[0], 0) == integer(path[0], 0) == integer(spawn[0], 0) == 2
        assert integer(area[0], 0) == integer(drift[0], 0) == integer(field[0], 0) == 3
        assert 1 not in area and at == 0 and integer(path[24], 0) == 142291
        hits = [(t, d, integer(p[4], 0), integer(p[88], 0)) for t, d, p in a.events(CONTACT)]
        assert hits == [(0, duration, 500, skill) for skill in (142200, 142101)]
        assert integer(next(a.events(CONTACT))[2][89], 0) == 142290
        assert integer(drift[22], 0)*duration == integer(drift[16], 0)*1000
        side, height, forward = unpack_from('<iii', spawn[26])
        assert side == forward == 0
        return dict(**box(orb), height=height,
                    speed=integer(path[41], 0), distance=integer(path[36], 0),
                    radius=integer(area[11], 0), drift=integer(drift[22], 0),
                    duration=duration, interval=hits[0][2])

    cast = read('358860a2070bc182')
    (release, _, child), = cast.events(LAUNCH)
    assert text(child[3]).lower() == root+'s2b1'
    assert [(t, d) for t, d, _ in cast.events(WINDUP)] == [(0, release)]
    cinders = vortex(read('a6a86f9654e2f1e6'))
    assert cinders == vortex(read('4e11a9d91c8d9fe6'))
    cinders.update(release=release, recovery=lock(cast), clip=book_clip(cast, 'Spell2'))

    beam = read('f095c06a024f39f9')
    (start, duration, hit), (burn, length, passive) = beam.events(CONTACT)
    assert integer(hit[88], 0) == 142300 and integer(passive[88], 0) == 142101
    assert start == burn and duration == length and hit[4] == passive[4]
    assert start+duration == lock(beam)
    # The base shape is selected when all three optional modifiers are absent.
    shapes = [b for tag, b in beam.tracks if tag == SHAPE]
    assert [unpack_from('<IB', shapes[0], 14+i*5) for i in range(3)] == [(21, 0), (22, 0), (23, 0)]
    assert all(beam.tracks[i][0] == 0x75032941 for i in range(21, 24))
    assert [integer(p[35], 0) for _, _, p in beam.events(0x75032941)] == [585510, 585511, 585512]
    at, _, shape = next(beam.events(SHAPE))
    assert at == start and integer(shape[0], 0) == 2
    (_, _, _), (zero, cancel, _), (split, tail, _) = beam.events(0x6c29c8ce)
    assert zero == 0 and split == cancel and split+tail == lock(beam)
    # Read the default animation rows, excluding the three alternate outfits.
    clips = [(t, d, text(p[1])) for t, d, p in beam.events(0x9ff39e9b, exclude=(14207, 14208, 14211))]
    assert [name for _, _, name in clips] == ['Spell3_1']+['Spell3_2']*6+['Spell3_3']
    assert clips[0][0] == 0 and clips[-1][0] == start+duration
    assert all(t+d == n for (t,d,_), (n,_,_) in zip(clips, clips[1:]))
    brilliance = dict(**box(shape), start=start, duration=duration, interval=integer(hit[4], 0),
                      cancel=cancel, clips=[d for _, d, _ in clips])
    from combat_tables import number
    effect, _, slow, source = hero_effects('142_CaiWenJi')
    sources.append(source)

    def magic(key, path, kind=1):
        row = effect(key, path, kind)
        if key in (142100, 142200, 142300):
            assert number(row, 368) == number(row, 544) == 14200
        return dict(base=number(row, 196), growth=number(row, 272), magic=number(row, 204))

    barrage['damage'] = magic(142100, 'S1E1')
    cinders.update(damage=magic(142200, 'S2E1'), slow=slow(142290, 'S2E9'),
                   stun=number(effect(142291, 'S2E91', 65535), 160))
    (at, _, grant), = beam.events(0x353f4812)
    assert at == 0 and integer(grant[7], 0) == 142310
    shield = effect(142310, 'U1E2', 27)
    assert number(shield, 160) == start+duration and number(shield, 192) == 3
    brilliance.update(damage=magic(142300, 'U1E1'),
                      shield=dict(**magic(142310, 'U1E2', 27), duration=number(shield, 160)))
    speed = effect(142901, 'P1E11', 6)
    assert number(speed, 192) == 1 and number(speed, 272) == 0
    burning = dict(damage=magic(142900, 'P1E1'), speed=number(speed, 196),
                   duration=number(speed, 160), limit=number(speed, 112))
    scaling = read('05c2bbadf7374683')
    (_, _, formula), = scaling.events(0xf2f2edd2)
    (_, _, bind), = scaling.events(0xa4387dd5)
    assert number(bind[1], 0) == 142900 and text(bind[7][4:]) == text(formula[18])
    assert text(formula[15]) == '(X-1)*10/14' and number(formula[13], 0) == 10
    burning['damage'].update(increase=number(formula[13], 0), levels=14)
    return dict(barrage=barrage, cinders=cinders, beam=brilliance, burning=burning, sources=sources)


def sun_bin():
    # Match the hero paths, not the similarly named CooperationMode actions.
    root = 'prefab_characters/prefab_hero/118_sunbin/skill/'
    sources = []

    read = action_reader(sources)

    def cast(key, child, name):
        a = read(key)
        (release, _, launch), = a.events(LAUNCH)
        assert text(launch[3]).lower() == root+child
        (time, delay, _), = a.events(WINDUP)
        assert time == 0 and delay == release
        (start, clip, pose), = a.events(0x9ff39e9b, exclude=(11807,))
        assert integer(pose[0], 0) == 0 and text(pose[1]) == name
        assert start < release < start+clip == a.duration
        (boost,) = [t for t, _, p in a.events(0x353f4812) if 7 in p and integer(p[7], 0) == 118900]
        assert boost == start
        # The only track continuing past launch sets flag 39 alone.
        # Neither cast has the post-launch attack_lock sequence.
        for tag in (0x83c28ced, 0x0d544a85):
            assert all(at+d <= release for at, d, _ in a.events(tag, selectors=True))
        (at, span, flags), = a.events(0x6c29c8ce, selectors=True)
        assert at == 0 and span > release and {k for k, v in flags.items() if any(v)} == {39}
        return dict(release=release, start=start, clip=clip)

    def projectile(a, slot):
        spawns = {integer(p[0], 0): p for _, _, p in a.events(0xb0bf3fe9)}
        x, height, forward = unpack_from('<iii', spawns[slot][26])
        (at, _, box), = a.events(SHAPE)
        assert x == at == integer(box[1], 0) == 0 and integer(box[0], 0) == slot
        width, _, depth = unpack_from('<iii', box[3])
        offset = unpack_from('<iii', box[2])[2] if 2 in box else 0
        return dict(spawn=forward, height=height, width=width, depth=depth, offset=offset)

    def area(a, expected):
        radii = {integer(p[0], 0): integer(p[11], 0) for _, _, p in a.events(SHAPE)}
        hits = [(at, integer(p[88], 0), radii[integer(p[0], 0)]) for at, _, p in a.events(CONTACT)]
        assert [(time, skill) for time, skill, _ in hits] == expected
        radius, = {r for _, _, r in hits}
        return radius

    bomb = cast('121b236a60740402', 's1b1', 'Spell1')
    flight = read('136099b2e1e226a3')
    (start, span, motion), = flight.events(MOTION, {3: '_TargetPos'})
    (hit, length, contact), = flight.events(CONTACT)
    assert start == hit == 0 and length == span and integer(contact[88], 0) == 118100
    assert integer(motion[0], 0) == integer(contact[0], 0) == 3
    bomb.update(projectile(flight, 3), distance=integer(motion[16], 0), speed=integer(motion[22], 0))
    (at, delay, _), = flight.events(WINDUP)
    assert at == 0 and delay*bomb['speed'] == bomb['distance']*1000
    explosion = read('77c0ef69c5e0e760')
    bomb['radius'] = area(explosion, [(0, 118140)])
    (start, fuse, timer), = read('f4453cdd863783e7').events(0x71cec924)
    assert start == 0 and integer(timer[1], 0) == 118110
    bomb['delay'] = fuse
    buff = instant_buff(read('03d3705d713a019c'), 'Play_SunBin_Skill_B', root+'s2b0')
    song = read('91c4327be35ec467')
    flux = area(song, [(0, 118200)])
    lapse = cast('d44c96152640d0fe', 'u1b1', 'Spell3')
    orb = read('d550085ea7e9e28a')
    (start, span, motion), = orb.events(0x65e132b6, {34: '_TargetDir'})
    (_, _, launch), = orb.events(LAUNCH)
    assert text(launch[3]).lower() == root+'u1b2'
    assert integer(motion[0], 0) == integer(launch[37], 0) == 2 and start == 0
    lapse.update(projectile(orb, 2), distance=integer(motion[36], 0), speed=integer(motion[41], 0))
    (at, delay, _), = orb.events(WINDUP)
    assert at == 0 and delay <= lapse['distance']*1000/lapse['speed'] <= span
    field = read('d6d2678424117f9f')
    lapse['radius'] = area(field, [(0, 118300), (0, 118320), (5000, 118310)])
    from combat_tables import number
    effect, _, slow, source = hero_effects('118_SunBin')
    sources.append(source)

    def damage(key, path):
        row = effect(key, path, 1)
        return dict(base=number(row, 196), growth=number(row, 272), magic=number(row, 204))

    def value(key, path, kind, offset=196):
        row = effect(key, path, kind)
        return dict(base=number(row, offset), growth=number(row, offset+76), duration=number(row, 160))

    bomb.update(hit=damage(118100, 'S1E1'), blast=damage(118140, 'S1E5'), slow=slow(118191, 'S1E91'))
    (_, _, burst), = explosion.events(CONTACT)
    assert number(burst[89], 0) == 118191
    # A single contact grants both Time Flux effects. The cooldown
    # reduction is a separate passive on the same skill.
    (_, _, area_hit), = song.events(CONTACT)
    assert number(area_hit[89], 0) == 118210
    assert any(t == 0 and number(p[7], 0) == 118900 for t, _, p in song.events(0x353f4812) if 7 in p)
    (_, _, skill), = read('924c60a0009c255d').events(0x353f4812)
    assert number(skill[7], 0) == 118951
    buff.update(speed=value(118210, 'S2E2', 6), recovery=value(118200, 'S2E1', 100, 192),
                reduction=value(118951, 'P1E3', 42))
    assert buff['speed']['duration'] == buff['recovery']['duration']
    assert buff['reduction'].pop('duration') == 0xffffffff

    (opening, _, hit), _, (close, _, _) = field.events(CONTACT)
    assert opening == 0 and [number(hit[i], 0) for i in (89, 90)] == [118390, 118391]
    lapse.update(hit=damage(118300, 'U1E1'), blast=damage(118310, 'U1E2'), delay=close,
                 slow=slow(118390, 'U1E9'), silence=number(effect(118391, 'U1E91', 65535), 160))
    assert lapse['slow']['duration'] == lapse['silence']
    passive = value(118900, 'P1E1', 6)
    scaling = read('f35a947e41f38a17')
    (_, _, formula), = scaling.events(0xf2f2edd2)
    (_, _, bind), = scaling.events(0xa4387dd5)
    assert number(bind[1], 0) == 118900 and text(formula[18]) == text(bind[7][4:])
    assert text(formula[15]) == '650*(X-1)/14' and number(formula[13], 0) == passive['base'] == 650
    passive.update(increase=number(formula[13], 0), levels=14)
    return dict(bomb=bomb, fluxRadius=flux, buff=buff, lapse=lapse, passive=passive, sources=sources)


def xiao_qiao():
    root = 'prefab_characters/prefab_hero/106_xiaoqiao/skill/'
    sources = []

    read = action_reader(sources)

    def launches(a, *names):
        rows = list(a.events(LAUNCH))
        assert [text(p[3]).lower() for _, _, p in rows] == [root+n for n in names]
        return [t for t, _, _ in rows]

    def cast(a, name, release):
        (at, delay, _), = a.events(WINDUP)
        (start, duration, clip), = a.events(0x9ff39e9b, exclude=(10612,))
        assert at == start == 0 and delay == release and text(clip[1]) == name
        return dict(release=release, recovery=attack_lock(a), clip=duration)

    def circle(a):
        (at, _, p), = a.events(SHAPE)
        assert at == 0 and integer(p[0], 0) == integer(p[1], 0) == 2 and integer(p[24], 0) == 360
        return integer(p[11], 0)

    throw = read('0b583908f952180f')
    release, = launches(throw, 's1b1')
    blade = read('98663b2b6a6bb1a8')
    (_, _, spawn), = blade.events(0xb0bf3fe9, {33: '_TargetDir'})
    side, height, forward = unpack_from('<iii', spawn[26])
    (_, _, box), = blade.events(SHAPE)
    assert side == forward == integer(box[1], 0) == 0 and 2 not in box
    width, _, depth = unpack_from('<iii', box[3])
    # The second movement and contact tracks are triggered by completion
    # of the outward movement. Slot zero is the moving caster.
    (_, _, out), (_, _, back) = blade.events(MOTION)
    assert integer(out[0], 0) == integer(back[0], 0) == integer(box[0], 0) == integer(spawn[0], 0) == 2
    assert integer(back[1], 0) == 0 and out[22] == back[22]
    assert [(integer(p[88], 0), integer(p[75], 0)) for _, _, p in blade.events(CONTACT)] == [(106100, 1)]*2
    fan = dict(**cast(throw, 'Spell1', release), height=height, width=width, depth=depth,
               distance=integer(out[16], 0), speed=integer(out[22], 0))

    gust = read('080b6550fa6a4540')
    release, warning = launches(gust, 's2b1', 's2b2')
    field = read('1b4718ab69538477')
    (_, delay, _), = field.events(WINDUP)
    contacts = [(t, d, integer(p[88], 0), integer(p[75], 0)) for t, d, p in field.events(CONTACT) if 88 in p]
    active = contacts[0][1]
    assert contacts == [(delay, active, k, 1) for k in (106290, 106200)]
    # S2B2 has separate friendly and hostile tell prefabs. S2B1 puts the
    # flower on the ground before the funnel itself reaches the target.
    tell = read('18fa43f3ea265fc7')
    path = 'prefab_skill_effects/hero_skill_effects/106_xiaoqiao/xiaoqiao_skill02_bullet'
    cues = [(at, span, text(p[8])) for at, span, p in tell.events(ATTACH, exclude=(10609,), selectors=True)]
    (bloom, lifetime, attach), = field.events(ATTACH, exclude=(10609,), selectors=True)
    assert text(attach[8]) == path and 0 < bloom < delay
    assert cues == [(0, lifetime, path+suffix) for suffix in ('02', '02_E')]
    wind = dict(**cast(gust, 'Spell2', release), warning=warning, radius=circle(field), delay=delay, active=active,
                bloom=bloom, lifetime=lifetime)

    call = read('dfba54df2d1c4b51')
    release, = launches(call, 'u1b1')
    (end, _, _), = call.events(0x0d544a85)
    assert end == release
    # The first branch is selected when the alternate skin test is false.
    (at, clip, anim), _ = call.events(0x9ff39e9b)
    assert at == release and text(anim[1]) == 'Spell3'
    aura = read('deb6e2962cb28dab')
    (start, duration, p), = aura.events(CONTACT)
    assert start == 0 and duration == aura.duration and integer(p[88], 0) == 106300
    strike = read('f944619acba38d8a')
    (hit, _, target), = strike.events(0xcf985ff0)
    assert integer(target[0], 0) == 1
    assert (hit, 'Play_XiaoQiao_Skill_C_hit') in [(t, text(s[1])) for t, _, s in strike.events(0x6f3713b9)]
    storm = dict(release=release, clip=clip, radius=circle(aura), duration=duration, interval=integer(p[4], 0),
                 limit=integer(p[75], 0), hit=hit)
    from combat_tables import number
    effect, _, _, source = hero_effects('106_XiaoQiao')
    sources.append(source)
    for action, spell, key, path in [(blade, fan, 106100, 'S1E1'), (field, wind, 106200, 'S2E1'),
                                     (aura, storm, 106300, 'U1E1')]:
        assert {integer(p[82], 0) for _, _, p in action.events(CONTACT) if 82 in p} == {106900}
        row = effect(key, path, 1)
        spell['damage'] = dict(base=number(row, 196), growth=number(row, 272), magic=number(row, 204))
    storm['repeatReduction'] = number(effect(106300, 'U1E1', 1), 92)
    passive = effect(106900, 'P1E1', 6)
    assert number(passive, 192) == 1 and number(passive, 232) == 11001
    assert number(passive, 272) == 0
    haste = dict(rate=number(passive, 196), duration=number(passive, 160))
    return dict(fan=fan, wind=wind, storm=storm, haste=haste, sources=sources)


def daji():
    root = 'prefab_characters/prefab_hero/109_daji/skill/'
    sources = []

    read = action_reader(sources)

    def cast(a, slot):
        release = launch_time(root, a, f's{slot}b1')
        (at, duration, p), = a.events(0x9ff39e9b, exclude=(10909, 10912) if slot == 1 else (10912, 10909))
        assert at == 0 and text(p[1]) == f'Spell{slot}'
        # Spell1 launches before the end of the windup track.
        return dict(release=release, recovery=attack_lock(a), clip=duration)

    def projectile(a, homing):
        (start, _, box), = a.events(SHAPE)
        (at, active, move), = a.events(MOTION)
        assert integer(box[0], 0) == integer(move[0], 0) == 2
        assert start == at == integer(box[1], 0) == 0 and 2 not in box
        width, _, depth = unpack_from('<iii', box[3])
        data = dict(width=width, depth=depth, active=active, speed=integer(move[22], 0))
        if homing:
            assert integer(move[1], 0) == 1
            (_, _, spawn), = a.events(0xb0bf3fe9)
            side, height, forward = unpack_from('<iii', spawn[26])
            assert side == forward == 0
            data.update(height=height)
        else:
            data.update(distance=integer(move[16], 0))
        return data

    wave = read('e6cc7a0b3482364f')
    soul = dict(**cast(read('8b4f8c34f9dccb3a'), 1), **projectile(wave, False))
    (at, duration, contact), = wave.events(CONTACT)
    assert at == 0 and duration == soul['active']
    assert [integer(contact[k], 0) for k in (88, 89, 75)] == [109900, 109100, 1]

    pose = cast(read('8802b87cfa4caa0b'), 2)
    charm_bolt = read('9b1e073869251d7a')
    charm = dict(**pose, **projectile(charm_bolt, True))
    assert launch_time(root, read('cda9af6e3fe1f72c'), 'u1b0') == 0
    volley = read('5f92436c2d706232')
    (start, clip, anim), = volley.events(0x9ff39e9b, exclude=(10912,))
    assert start == 0 and text(anim[1]) == 'Spell3'
    (recovery, _, _), = volley.events(0x0d544a85)
    (at, _, area), = volley.events(SHAPE)
    assert integer(area[0], 0) == 2
    # Both skin branches launch the same primary projectile on each pulse.
    pulses = [(t, d, integer(p[4], 0), integer(p[75], 0), text(p[109]).lower())
              for t, d, p in volley.events(CONTACT)]
    _, duration, interval, count, _ = pulses[0]
    assert pulses == [(at, duration, interval, count, root+'u1b1')]*2 and duration == count*interval
    heart_bolt = read('5e8ed1232cf06042')
    hearts = dict(release=at, interval=interval, count=count, radius=integer(area[11], 0),
                  recovery=recovery, clip=clip, **projectile(heart_bolt, True))
    # Selecting an enemy to begin the cast and sampling a new target
    # for each pulse are separate checks, with different radii.
    from combat_tables import number
    target, skills = target_ranges()
    effect, _, _, effects = hero_effects('109_DaJi')
    sources.extend((skills, effects))
    charm['reach'] = target(10920, '109_DaJi/skill/S2')
    hearts['reach'] = target(10930, '109_DaJi/skill/U1')
    assert charm['reach'] < hearts['reach'] < hearts['radius']
    for action, ids in [(charm_bolt, [109290, 109900, 109200]),
                        (heart_bolt, [109900, 109300, 109301])]:
        assert [integer(p[i], 0) for _, _, p in action.events(0x353f4812)
                for i in (14, 15) if i in p] == ids
    charm['stun'] = number(effect(109290, 'S2E9', 65535), 160)
    for spell, key, path in [(soul, 109100, 'S1E1'), (charm, 109200, 'S2E1'), (hearts, 109300, 'U1E1')]:
        row = effect(key, path, 1)
        spell['damage'] = dict(base=number(row, 196), growth=number(row, 272), magic=number(row, 204))
    hearts['repeatReduction'] = number(effect(109300, 'U1E1', 1), 92)
    passive = effect(109900, 'P1E1', 14)
    return dict(soul=soul, charm=charm, hearts=hearts,
                captivate=dict(base=number(passive, 196), stacks=number(passive, 112)), sources=sources)


def arthur():
    root = 'prefab_characters/prefab_hero/166_yasewang/skill/'
    sources = []

    read = action_reader(sources)

    def timing(a, spell):
        (start, duration, clip), = a.events(0x9ff39e9b)
        (at, lock, _), (tail, length, _) = a.events(0x83c28ced)
        (first, _, _), (end, _, _) = a.events(0x0d544a85)
        assert start == at == 0 and text(clip[1]) == spell
        assert end == lock == tail+length and first < end
        return dict(clip=duration, recovery=end)

    def field(a, slot, effect):
        (at, _, area), = a.events(SHAPE)
        assert at == 0 and integer(area[0], 0) == slot
        if 1 in area:
            assert integer(area[1], 0) == 2 and integer(area[24], 0) == 360
        (begin, duration, hit), = [(t, d, p) for t, d, p in a.events(CONTACT) if integer(p[88], 0) == effect]
        assert begin == 0 and duration == a.duration and integer(hit[0], 0) == slot
        assert integer(hit[89], 0) == 166130
        return dict(radius=integer(area[11], 0), duration=duration, scan=integer(hit[4], 0),
                    repeat=integer(hit[6], 0))

    prime = read('d543aa2927487ae5')
    (_, _, buff), = prime.events(0xb693893c)
    assert integer(buff[4], 0) == 16603
    strike = read('028a0b0570c683ff')
    (start, duration, free), (at, length, aimed) = strike.events(0xd7ed222f)
    assert start == at == 0 and length == duration and aimed[8] == bytes([1])
    (hit, _, p), = strike.events(CONTACT)
    assert integer(p[88], 0) == 166100 and hit >= length
    def target_offset(motion):
        assert motion[9] == motion[10]
        stop, = unpack_from('<i', motion[9])
        assert stop < 0
        return -stop

    charge = dict(**timing(strike, 'Spell1'), prime=prime.duration, window=integer(buff[3], 0),
                  dash=duration, distance=integer(free[9], 0), offset=target_offset(aimed), contact=hit)

    shields = read('d6c50950a43e303e')
    assert launch_time(root, shields, 's2b0') == 0
    for trigger in (prime, shields):
        assert not list(trigger.events(0x83c28ced))
    whirl = dict(**field(read('263627f8d4de5a1d'), 2, 166200), trigger=shields.duration)
    leap = read('93e986ef6115390c')
    contact = launch_time(root, leap, 'u1b1')
    (delay, duration, motion), = leap.events(0xd7ed222f)
    assert delay+duration == contact and motion[8] == bytes([1])
    excalibur = dict(**timing(leap, 'Spell3'), start=delay, dash=duration,
                     offset=target_offset(motion), contact=contact)
    # All three variants agree on the circle and both contact tracks.
    # The forward-offset variant also spells out the per-target hit cap.
    seals = [read(k) for k in ('6e4a2686fc1e4552', '6b73b1f3598a4ce4', '008286f9f25d48a3')]
    seal = field(seals[0], 3, 166310)
    limits = set()
    for a in seals:
        assert field(a, 3, 166310) == seal
        (at, active, entry), (_, _, burn) = a.events(CONTACT)
        assert at == 0 and integer(entry[88], 0) == 166390 and integer(entry[75], 0) == 1
        assert active == 500
        if 75 in burn:
            limits.add(integer(burn[75], 0))
    limit, = limits
    from combat_tables import number
    target, skills = target_ranges()
    effect, power, _, effects = hero_effects('166_YaSeWang')
    sources.extend((skills, effects))
    charge['damage'] = power(166101, 'S1E11', 0)
    charge['damage']['bonus'] = number(effect(166100, 'S1E1', 0), 224)
    charge['silence'] = number(effect(166190, 'S1E9', 65535), 160)
    whirl['damage'] = power(166200, 'S2E1', 0)
    whirl['damage']['attack'] = number(effect(166200, 'S2E1', 0), 200)
    excalibur['reach'] = target(16630, '166_YaSeWang/skill/U1')
    assert number(effect(166300, 'U1E1', 1), 192) == 1
    excalibur['maxHpPercent'] = power(166300, 'U1E1', 1)
    seal.update(limit=limit, launchWindow=active, launch=number(effect(166390, 'U1E9', 65535), 160),
                burn=power(166310, 'U1E2', 1))
    return dict(charge=charge, whirl=whirl, excalibur=excalibur, seal=seal, sources=sources)


def kaizer():
    sources = []

    read = action_reader(sources)

    def launch(a, name):
        (at, _, p), = a.events(LAUNCH, selectors=True)
        assert text(p[3]).lower() == 'prefab_characters/prefab_hero/193_lafeier/skill/'+name
        return at

    def blade(keys, suit):
        cast, flight, bounce, home = map(read, keys)
        prefix = 's11' if suit else 's1'
        release = launch(cast, prefix+'b1')
        assert launch(flight, prefix+'b2') == launch(bounce, prefix+'b3') == 0
        (start, duration, motion), = flight.events(MOTION)
        (at, span, strike), = flight.events(CONTACT)
        assert start == at == 0 and duration == span
        assert [integer(strike[i], 0) for i in (88, 89)] == [193191, 193190]
        assert {integer(p[26], 0) for _, _, p in bounce.events(0x1ecc5944, selectors=True)} == {193191}
        (_, _, origin), = flight.events(0xb0bf3fe9)
        (_, _, area), = flight.events(SHAPE)
        width, _, depth = unpack_from('<iii', area[3])
        forward = unpack_from('<iii', origin[26])[2]+unpack_from('<iii', area[2])[2]
        (chain,) = {(integer(p[7], 0), integer(p[11], 0), integer(p[12], 0))
                    for _, _, p in bounce.events(0x1ecc5944, selectors=True)}
        (_, lifetime, back), = home.events(MOTION)
        (_, _, reward), = home.events(0x353f4812)
        assert (integer(reward[7], 0), integer(reward[8], 0)) == (193150, 193160)
        return dict(recovery=attack_lock(cast), release=release, clip=cast_clip(cast, 'Spell1_Suit' if suit else 'Spell1'),
                    speed=integer(motion[22], 0),
                    distance=integer(motion[16], 0), width=width, front=forward+depth//2,
                    bounceSpeed=chain[0], hits=chain[1], radius=chain[2],
                    returnSpeed=integer(back[22], 0), lifetime=lifetime)

    def tempest(key, pose):
        cast = read(key)
        steps = [dict(start=t, duration=d, distance=integer(p[9], 0))
                 for t, d, p in cast.events(0xd7ed222f)]
        assert len(steps) == 2 and steps[-1]['start']+steps[-1]['duration'] == attack_lock(cast)
        (at, _, buff), = cast.events(0xb693893c)
        assert at == 0 and integer(buff[4], 0) == 19303
        cuts = []
        for (t, _, box), (at, duration, hit) in zip(cast.events(SHAPE), cast.events(CONTACT), strict=True):
            assert t == at and integer(hit[88], 0) == 193200 and integer(hit[75], 0) == 1
            width, _, depth = unpack_from('<iii', box[3])
            offset = unpack_from('<iii', box[2])[2] if 2 in box else 0
            cuts.append(dict(at=t, duration=duration, width=width, depth=depth, offset=offset))
        assert len(cuts) == 2 and integer(hit[89], 0) == 193290
        return dict(steps=steps, window=integer(buff[3], 0), recovery=attack_lock(cast), cuts=cuts,
                    clip=cast_clip(cast, pose))

    def follow():
        a = read('6997fbbe1b2dc74e')
        moves = list(a.events(0xd7ed222f))
        assert len(moves) == 4 and len({(t, d) for t, d, _ in moves}) == 1
        (start, dash, free), (_, _, alt), (_, _, plain), (_, _, armor) = moves
        assert start == 0 and free[9] == alt[9] and free[10] == plain[9] and alt[10] == armor[9]
        (contact,) = {t for t, _, p in a.events(CONTACT) if integer(p[89], 0) == 193210}
        # Both forms spawn the same box ahead of the landing position.
        origins = [unpack_from('<iii', p[26]) for t, _, p in a.events(0xb0bf3fe9) if t == contact]
        boxes = [unpack_from('<iii', p[3]) for t, _, p in a.events(SHAPE) if t == contact]
        assert len(origins) == len(boxes) == 2 and origins[0] == origins[1] and boxes[0] == boxes[1]
        (width, _, depth), (side, _, forward) = boxes[0], origins[0]
        assert side == 0
        (end,) = {t for t, _, _ in a.events(0x0d544a85)}
        assert dash < contact < end
        return dict(distance=integer(free[9], 0), dash=dash, contact=contact, recovery=end,
                    box=dict(forward=forward, width=width, depth=depth),
                    offset=[-unpack_from('<i', p[9])[0] for p in (plain, armor)])

    base = blade(('3e043fcc2cbaadaa', '2de2078ddfd898c0', 'ae3688de3cac764a', '2fea65fc1dceae48'), False)
    armor = blade(('6f85c777ddaf096e', 'fcd4f1318e371445', '7f4fa5becd879127', 'fedc4fa10cf06acc'), True)
    base['width'] = [base['width'], armor['width']]
    base['front'] = [base['front'], armor['front']]
    base['clip'] = [base['clip'], armor.pop('clip')]
    assert all(base[k] == v for k, v in armor.items() if k not in ('width', 'front'))
    swing, suit = tempest('bdafbe7a4f32f4fa', 'Spell2'), tempest('4c7b22b23e89962b', 'Spell2_Suit')
    clips = [swing.pop('clip'), suit.pop('clip')]
    cuts = [swing.pop('cuts'), suit.pop('cuts')]
    assert swing == suit

    def warrior():
        cast = read('ea005cd678d04941')
        (start, recovery, _), = cast.events(0x83c28ced)
        (end, _, _), = cast.events(0x0d544a85)
        (at, _, blast), = cast.events(SHAPE)
        (hit, _, strike), = cast.events(CONTACT)
        assert start == 0 and recovery == end and hit == at and integer(strike[88], 0) == 193300
        aura = read('c808eeb01ae5fc10')
        (at, _, zone), = aura.events(SHAPE)
        (first, span, pulse), = aura.events(CONTACT)
        assert first == at == 0 and span == aura.duration and integer(pulse[88], 0) == 193310
        return dict(recovery=recovery, clip=cast_clip(cast, 'Spell3'), transform=hit, radius=integer(blast[11], 0),
                    burnRadius=integer(zone[11], 0), interval=integer(pulse[4], 0))

    from combat_tables import number
    effect, power, slow, source = hero_effects('193_LaFeiEr')
    sources.append(source)

    # Each effect record can have four consecutive 176-byte components.
    def component(row, slot, kind):
        offset = 184+176*slot
        assert number(row, offset) == kind
        return dict(base=number(row, offset+12), growth=number(row, offset+88))

    def slow_clock(key):
        action = read(key)
        (at, duration, state), = action.events(0xf671a164)
        assert at == 0 and duration == action.duration and integer(state[0], 0) == 7
        assert any(raw.lower().endswith(b'/193_lafeier/mokai_buff_05') for _, raw in action.tracks)
        return duration

    # The first hit references both slow effects. They exclude each
    # other in the table. Only the first hit installs the stronger one.
    first = slow(193190, 'S1E9')
    repeat = slow(193191, 'S1E91')
    initial = effect(193190, 'S1E9', 7)
    assert number(initial, 60) == 193191 and number(effect(193191, 'S1E91', 7), 20) == 193190
    assert component(initial, 1, 7) == {k: repeat[k] for k in ('base', 'growth')}
    assert first['duration'] == 0 and repeat['duration'] == slow_clock('93b22359e18d201f')
    first['duration'] = slow_clock('02134a8410872f40')
    heal = effect(193150, 'S1E5', 3)
    haste = effect(193160, 'S1E6', 6)
    assert number(heal, 216) == 17 and number(heal, 368) == 3 and number(heal, 372) == 2
    assert number(heal, 360) == 16 and number(heal, 160) == number(haste, 160)
    assert component(heal, 2, 4) == component(haste, 0, 6)
    assert number(haste, 192) == 1 and number(haste, 232) == 11001
    assert power(193100, 'S1E1', 0) == power(193101, 'S1E11', 0)
    base.update(damage=power(193100, 'S1E1', 0), first=first, repeat=repeat,
                heal=dict(**component(heal, 0, 3), health=number(heal, 220)),
                haste=dict(**component(haste, 0, 6), duration=number(haste, 160)), refund=number(heal, 376))

    # The basic attack and both Skill 2 contacts use the isolated
    # damage scale. S2E2 stores its coefficients in fixed point.
    basic = effect(193000, 'A1E1', 0)
    isolated = number(basic, 200)
    assert number(basic, 228) == 10000 and isolated > 10000
    assert number(effect(193210, 'S2E2', 0), 192) == 10
    assert number(effect(193230, 'S1E51', 65535), 160) == swing['window']

    def group_damage(row, scale):
        normalized = {}
        for key, value in row.items():
            normalized[key], remainder = divmod(value*10000, isolated*scale)
            assert remainder == 0
        return normalized

    swing.update(isolated=isolated, damage=group_damage(power(193200, 'S2E1', 0), 1),
                 dashBonus=group_damage(power(193210, 'S2E2', 0), 10000))
    passive = effect(193950, 'P1E5', 6)
    assert number(passive, 364) == number(passive, 540) == 1000
    assert number(passive, 368) == number(passive, 544) == 1
    assert component(passive, 1, 3)['base']*100 == component(passive, 2, 58)['base']
    swing.update(rested=component(passive, 0, 6), interval=number(passive, 364),
                 recoveryRate=number(passive, 548), launch=number(effect(193290, 'S2E9', 65535), 160))
    armor = warrior()
    suit = effect(193350, 'U1E5', 8)
    assert number(suit, 160) == number(effect(193351, 'U1E51', 65535), 160)
    armor.update(duration=number(suit, 160), attack=component(suit, 0, 8), block=component(suit, 1, 80),
                 move=component(suit, 2, 6)['base'], health=component(suit, 3, 21),
                 blast=power(193300, 'U1E1', 1), burn=power(193310, 'U1E2', 1))
    return dict(brand=base, tempest=dict(**swing, clip=clips, cuts=cuts), follow=follow(), warrior=armor, sources=sources)


def zhaojun():
    root = 'prefab_characters/prefab_hero/152_wangzhaojun/skill/'
    sources = []

    read = action_reader(sources)

    def cast(key, child, name):
        a = read(key)
        (release, _, launch), = a.events(LAUNCH)
        (start, length, _), = a.events(WINDUP)
        assert text(launch[3]).lower() == root+child and start == 0 and length == release
        clips = {text(p[1]): d for t, d, p in a.events(0x9ff39e9b) if t == 0}
        assert clips[name] == a.duration
        timing = dict(release=release, recovery=attack_lock(a), clip=clips[name])
        if name == 'Spell3':
            # Buff event on the caster, separate from the child field.
            (refresh,) = [t for t, _, p in a.events(0x353f4812, selectors=True) if 7 in p and integer(p[7], 0) == 152950]
            assert refresh == release
            timing['alternateClip'] = clips['Spell3_1']
        return timing

    def circle(a, slot, effects):
        # Match by actor slot, since S1 has two concentric fields.
        (radius,) = [integer(p[11], 0) for t, _, p in a.events(SHAPE)
                     if t == 0 and integer(p[0], 0) == slot]
        (delay, duration, hit), = [(t, d, p) for t, d, p in a.events(CONTACT)
                                   if integer(p[0], 0) == slot]
        assert tuple(integer(hit[k], 0) for k in (88, 89, 90) if k in hit) == effects
        interval = integer(hit[6], 0)
        assert duration % interval == 0
        return dict(radius=radius, delay=delay, active=duration, interval=interval)

    ice = cast('31bbaca6c3055101', 's1b1', 'Spell1')
    first = read('a2ac6d2db0d86225')
    ice.update(circle(first, 2, (152100, 152990)))
    sight = circle(first, 3, (152110,))
    assert sight['delay'] == ice['delay'] == 0
    ice['outerRadius'] = sight['radius']

    prison = cast('b20f2df820e6fad2', 's2b1', 'Spell2')
    second = read('a1bcfe4153f8b853')
    prison.update(circle(second, 2, (152990, 152290, 152200)))
    assert list(second.events(WINDUP)) == [(0, prison['delay'], {})]

    winter = cast('f783e54145567cad', 'u1b0', 'Spell3')
    field = read('e591bef617272113')
    winter.update(circle(field, 2, (152300, 152990)))
    (scan,) = {integer(p[4], 0) for _, _, p in field.events(CONTACT) if integer(p[0], 0) == 2}
    assert scan > 0 and winter['interval'] % scan == 0
    winter.update(scan=scan)
    assert list(field.events(WINDUP)) == [(0, winter['delay']+winter['active'], {})]
    burst = circle(read('e5fecc1197832fcf'), 2, (152900, 152990))
    assert all(f['interval'] == f['active'] for f in (ice, prison, burst))
    from combat_tables import number
    effect, _, slow, source = hero_effects('152_WangZhaoJun')
    sources.append(source)

    def magic(key, path, kind=1):
        row = effect(key, path, kind)
        return dict(base=number(row, 196), growth=number(row, 272), magic=number(row, 204))

    ice['damage'] = magic(152100, 'S1E1')
    prison['damage'] = magic(152200, 'S2E1')
    prison['bonus'] = magic(152280, 'S2E8')
    winter['damage'] = magic(152300, 'U1E1')
    burst['damage'] = magic(152900, 'P1E1')
    icicle = magic(152040, 'A3E1')
    shield = magic(152950, 'P1E5', 27)
    assert not any(row['growth'] for row in (burst['damage'], icicle, shield))
    # Both halves of P1E9 fade on the same clock but have separate growth fields.
    movement = slow(152991, 'P1E91')
    attack = effect(152992, 'P1E92', 5)
    for row in (effect(152991, 'P1E91', 7), attack):
        assert number(row, 208) == 2 and number(row, 920) == 1 << 24
        assert number(row, 160) == number(row, 212) == movement['duration'] > 0
    chill = dict(duration=movement.pop('duration'), movement=movement,
                 attack=dict(base=number(attack, 196), growth=number(attack, 272)))
    return dict(ice=ice, prison=prison, winter=winter, burst=burst, icicle=icicle,
                shield=shield, chill=chill, sources=sources)


# The 5v5 alert prefab binds a warning and a travelling ring to one controller.
FALCON_FX = ('9cbac5140e709a03', '59ae9984ebcfd21a', 'eb6d4c0ed91f31a6')


def frost_shock(action):
    # The target-position motion (track 9) triggers a separate impact
    # object. Only that object, slot 4, owns a damage contact.
    (start, flight, move), = action.events(MOTION, {3: '_TargetPos'})
    assert start == 0 and flight == action.duration
    assert [integer(move[i], 0) for i in (0, 1)] == [3, 2]
    assert action.tracks[9][0] == MOTION
    for tag, track in action.tracks[10:16]:
        assert integer(track, 10) == 1 and unpack_from('<IB', track, 14) == (9, 1)
    (at, active, hit), = action.events(CONTACT)
    assert at == 0 and [integer(hit[i], 0) for i in (0, 75, 88, 89)] == [4, 1, 913360, 913361]
    (shape,) = [p for _, _, p in action.events(SHAPE) if integer(p[0], 0) == 4]
    (origin,) = [p for _, _, p in action.events(0xb0bf3fe9, {9: '_TargetPos'}) if integer(p[0], 0) == 3]
    assert any(integer(p[0], 0) == 3 and text(p[8]).endswith('/ZhuangBei_JiHanFangBao_001')
               for _, _, p in action.events(ATTACH))
    (at, _, burst), = action.events(EFFECT)
    assert at == 0 and integer(burst[0], 0) == 4 and text(burst[6]).endswith('/bingmai_zhuangbei_01')
    return dict(speed=integer(move[22], 0), acceleration=unpack_from('<i', move[23])[0],
                flight=flight, origin=unpack_from('<iii', origin[26]), radius=integer(shape[11], 0),
                active=active, scan=integer(hit[4], 0))


def roaming_actions():
    sources = []
    read = action_reader(sources)

    def field(key, effect):
        a = read(key)
        (start, life, place), = a.events(0xb0bf3fe9)
        (shown, _, shape), = a.events(SHAPE)
        contacts = list(a.events(CONTACT))
        assert start == shown == 0 and life == a.duration and integer(place[1], 0) == 0
        slot = integer(place[0], 0)
        assert integer(shape[0], 0) == slot and set(shape) == {0, 11}
        assert all(t == 0 and d == life and p[0] == place[0] for t, d, p in contacts)
        assert integer(contacts[0][2][88], 0) == effect
        return a, integer(shape[11], 0), [p for _, _, p in contacts]

    # Both tiers of each branch use separate primary and secondary passes.
    timings = set()
    for key, main, secondary, name in [
        ('76ee6fda2475f583', 917140, 917142, 'GuWuZhiDun'),
        ('d5cf08e1279817ef', 917240, 917142, 'GuWuZhiDun'),
        ('33cbee4481dda9ca', 917110, 917215, 'JiYing'),
        ('901c383482ee0d7e', 917210, 917215, 'JiYing')
    ]:
        a, radius, (grant, entry) = field(key, main)
        assert any(text(p[6]).endswith('/ZhuangBei_'+name+'_01') for _, _, p in a.events(EFFECT))
        (_, span, own), = a.events(0xe7fef135)
        assert span == a.duration and integer(own[1], 0) == main
        assert integer(entry[88], 0) == secondary
        timings.add((radius, integer(grant[4], 0), integer(entry[4], 0)))
    (radius, scan, secondary), = timings

    # The shield contacts only run once. The moving speed field can
    # acquire new recipients for its whole lifetime, once per target.
    for key, effect in [('90aac540a2f42dd5', 917120), ('138ba2c0210dfae1', 917220)]:
        a, size, (hit,) = field(key, effect)
        assert size == radius and integer(hit[75], 0) == 1 and integer(hit[4], 0) > a.duration
    durations = set()
    for key, effect in [('296cade5dba45f95', 917231), ('aef1ed15fca83780', 917331)]:
        a, size, (hit,) = field(key, effect)
        assert size == radius and integer(hit[75], 0) == 1 and 4 not in hit
        durations.add(a.duration)
    (rally,) = durations
    # Radiance binds the range, contact and expanding ring to the same slot.
    pulse = read('1b55c30229b37a88')
    (start, life, place), = pulse.events(0xb0bf3fe9)
    (shown, _, shape), = pulse.events(SHAPE)
    (first, active, hit), = pulse.events(CONTACT)
    (flash, _, art), = pulse.events(EFFECT)
    assert start == shown == first == flash == 0 and life == active == pulse.duration
    assert place[0] == shape[0] == hit[0] == art[1] and integer(place[0], 0) == 2
    assert [integer(hit[i], 0) for i in (88, 89, 90)] == [917170, 917171, 917172]
    assert 4 not in hit and integer(hit[75], 0) == 1
    assert text(art[6]).endswith('/chuyingjingshi_zhuangbei_01')
    mirror = dict(radius=integer(shape[11], 0), interval=life, scale=unpack_from('<f', art[15])[0])
    return dict(radius=radius, scan=scan, secondary=secondary, rally=rally, mirror=mirror, sources=sources)


def spark_action():
    sources = []
    read = action_reader(sources)
    cast = read('f61d73b0c455280e')
    assert cast.slots == ['self', 'target', 'bullet']
    (start, _, spawn), = cast.events(0xb0bf3fe9, {9: '_TargetPos'})
    (at, life, chain), = cast.events(0x1ecc5944)
    (sound, _, cue), = cast.events(0xc10a035c)
    assert start == at == sound == 0 and text(cue[1]) == 'Play_item_electric_knife_attack'
    assert integer(spawn[0], 0) == 2 and [integer(chain[k], 0) for k in (0, 1, 2, 25)] == [2, 0, 1, 911352]
    # The bounce count is omitted. Do not borrow an explicit count from
    # a hero action that happens to share this item's launch sound.
    assert 11 not in chain
    hit = read('7790c8cdc504625d')
    (sound, _, cue), = hit.events(0xc10a035c)
    (flash, _, effect), = hit.events(EFFECT)
    (arc, duration, line), = hit.events(0x97a84c8a)
    assert sound == flash == arc == 0 and text(cue[1]) == 'Play_item_electric_knife_hurt'
    assert text(effect[6]).endswith('/zhuangbei_shandian_02') and integer(effect[0], 0) == 1
    assert text(line[4]).endswith('/zhuangbei_shandian_01') and [integer(line[k], 0) for k in (0, 1)] == [0, 1]
    assert line[6] == line[7]
    assert unpack_from('<fff', effect[12]) == (0, 1, 0)
    x, height, z = unpack_from('<iii', line[6])
    assert x == z == 0
    return dict(speed=integer(chain[7], 0), radius=integer(chain[12], 0), lifetime=life,
                arc=duration, height=height, sources=sources)


def firstlight_action(read):
    # Both target searches point at the same 9135302 follow-up.
    radii = set()
    for key in ('ee9a7ffa5ccf792d', 'e22faffa501068ce'):
        search = read(key)
        (at, _, shape), = search.events(SHAPE)
        (scan, _, hit), = search.events(CONTACT)
        assert at == scan == 0 and search.slots[integer(shape[0], 0)] == 'bullet1'
        assert integer(hit[0], 0) == integer(shape[0], 0) and integer(hit[75], 0) == 1
        assert text(hit[109]).endswith('/9135302')
        radii.add(integer(shape[11], 0))
    radius, = radii
    trigger = read('715d017e035b8dc3')
    cooldown = [integer(p[15], 0) for _, _, p in trigger.events(0xb3b63503)
                if unpack_from('<ii', p[12]) == (1, 913533)]
    assert len(cooldown) == 2
    params = read('e03fd969d24f2256')
    values = {text(p[19]): integer(p[14], 0) for _, _, p in params.events(0x8000f185)}
    base = [values['equip_1353_param'+n] for n in ('1', '2')]
    variants = set()
    for key in ('594312afabe9215b', '338220e001807c26', 'ec7a99acdedea776'):
        action = read(key)
        (start, life, state), = action.events(0xf671a164)
        assert start == 0 and integer(state[0], 0) == 27
        layers = {}
        for at, span, p in action.events(ATTACH):
            assert at == 0 and action.slots[integer(p[0], 0)] == 'target'
            assert integer(p[4], 0) == 1
            assert [round(x, 2) for x in unpack_from('<fff', p[20])] == [1.1, 1, 1]
            layers[text(p[8]).split('/')[-1]] = span
            if text(p[8]).endswith('_002'):
                assert unpack_from('<fff', p[18]) == (0, 1, 0)
        assert life == layers['ZhuangBei_ZhiYuZhiPao_002']
        variants.add((life, layers['ZhuangBei_ZhiYuZhiPao_003']))
    (duration, burst), = variants
    return dict(radius=radius, duration=duration, burst=burst, cooldown=cooldown, base=base)


def armor_actions():
    sources = []
    read = action_reader(sources)
    # Only the upgraded Blood Fury opener launches the secondary field.
    for key, upgraded in [('ef05ab605dc52531', False), ('9f3879b7ad3ac0ab', True)]:
        cast = read(key)
        assert any(text(p[6]).endswith('/Xueshou_kaiqi') for _, _, p in cast.events(EFFECT))
        grants = [integer(p[7], 0) for at, _, p in cast.events(0x353f4812) if not at and 7 in p]
        assert 9135000 in grants
        if upgraded:
            assert launch_time('prefab_characters/prefab_hero/keyspell/', cast, '22005/s1b1') == 0
        else:
            assert not list(cast.events(LAUNCH))
            assert any(text(p[1]) == 'Play_item_blood_fury' for _, _, p in cast.events(0xc10a035c))
    shield = read('bbc8b1b9091a5ac3')
    (at, duration, aura), = shield.events(ATTACH)
    assert at == 0 and duration == shield.duration and text(aura[8]).endswith('/Xueshou')
    field = read('9fc0d495edd68bcd')
    (start, life, place), = field.events(0xb0bf3fe9)
    (shown, _, shape), = field.events(SHAPE)
    (first, active, hit), = field.events(CONTACT)
    assert field.slots == ['self', 'target', 'bullet']
    assert all(integer(p[0], 0) == 2 for p in (place, shape, hit))
    assert start == shown == first == integer(place[1], 0) == 0
    assert life == active == field.duration and 4 not in hit and 75 not in hit
    assert integer(hit[88], 0) == 9135009 and set(shape) == {0, 11}
    phantom = dict(radius=integer(shape[11], 0), active=active, interval=integer(hit[6], 0))

    def impact(key, effect):
        action = read(key)
        (sound, _, cue), = action.events(0xc10a035c)
        assert sound == 0 and text(cue[1]) == 'Play_item_Bingshuangchongji_Hit'
        shapes = {integer(p[0], 0): (at, integer(p[11], 0)) for at, _, p in action.events(SHAPE)}
        (start, delay, slow), *burst = action.events(CONTACT)
        assert start == shapes[3][0] == 0 and shapes[2][0] == delay
        assert [integer(slow[i], 0) for i in (0, 88)] == [3, effect+5]
        assert min(integer(slow[i], 0) for i in (4, 6)) >= delay
        assert {integer(p[0], 0) for _, _, p in burst} == {2, 3}
        for at, span, p in burst:
            assert at == delay and at+span == action.duration and integer(p[4], 0) >= span
            assert integer(p[75], 0) == 1 and integer(p[88], 0) == effect
        assert {integer(p[0], 0) for at, _, p in action.events(EFFECT) if at == delay} == {2, 3}
        return dict(radius=shapes[3][1], inner=shapes[2][1], delay=delay)

    charge = impact('37cf784985e0fc10', 913481)
    winter = impact('df5f0a542df54b00', 913511)
    assert charge['delay'] == winter['delay']
    return dict(shield=duration, phantom=phantom, charge=charge, winter=winter,
                shock=frost_shock(read('32df9d87609cd69e')), firstlight=firstlight_action(read), sources=sources)


def common_actions():
    sources = []
    read = action_reader(sources)
    root = 'prefab_characters/prefab_hero/keyspell/'
    spells = {}
    for name, cue, slot, opener, bullet in (
        ('heal', 'heal', 2, '66af37e614e56917', 'f540d3c2c72f8d8e'),
        ('stun', 'stun', 3, 'e7218d0355a203c8', '746f0f4c86b20043'),
        ('execute', 'blow', 8, '6cc961b91e26783d', '7f223a61cd5ef661'),
        ('intimidate', 'exhaust', 21, 'b757734e85b55207', 'a432a7b3b60f12b2'),
    ):
        cast, area = read(opener), read(bullet)
        assert launch_time(root, cast, f's{slot}b1') == 0
        (sound, _, audio), = cast.events(0xc10a035c)
        assert sound == 0 and text(audio[1]) == 'Play_summoner_spells_'+cue
        (spawn, life, place), = area.events(0xb0bf3fe9)
        (shape_at, _, shape), = area.events(SHAPE)
        (hit, active, contact), = area.events(CONTACT)
        assert spawn == shape_at == hit == 0 and life == active == area.duration
        assert area.slots[:3] == ['self', 'target', 'bullet']
        assert all(integer(p[0], 0) == 2 for p in (place, shape, contact))
        assert integer(place[1], 0) == 0 and set(shape) == {0, 11}
        assert integer(contact[88], 0) == 801000+slot*10
        spells[name] = dict(radius=integer(shape[11], 0))
        if name == 'intimidate':
            assert place[88] == bytes([1]) and integer(contact[75], 0) == 60
            assert 4 not in contact and 6 not in contact
            layers = {text(p[8]).split('/')[-1]: (at, span) for at, span, p in area.events(ATTACH)}
            assert layers['ruohua2'] == (0, active)
            close, fade = layers['ruohua3']
            assert 0 < close < close+fade <= active
            spells[name].update(active=active, close=close, fade=fade)
        else:
            assert integer(contact[75], 0) == 1 and integer(contact[4], 0) >= active

    flash = read('909a81a9c2b2056b')
    (sound, _, audio), = flash.events(0xc10a035c)
    assert sound == 0 and text(audio[1]) == 'Play_summoner_spells_flash'
    (reach,) = {integer(p[9], 0) for at, _, p in flash.events(0xd7ed222f) if at == 0}
    (origin, arrival) = [at for at, _, p in flash.events(EFFECT)
                         if '/shanxian_attack_' in text(p[6])]
    assert origin == 0 and origin < arrival < flash.duration
    spells['flash'] = dict(reach=reach, arrival=arrival)
    return dict(**spells, sources=sources)


def falcon_actions():
    from motion import decode, actor_stop_frame
    from struct import pack
    from zlib import crc32
    sources = []
    read = action_reader(sources)
    gust = read('f39107ab41924eb8')
    assert gust.slots == ['self', 'target', 'bullet']
    (start, lock, _), = gust.events(0x6c29c8ce)
    (spawn, life, place), = gust.events(0xb0bf3fe9)
    (shape_at, _, shape), = gust.events(SHAPE)
    (hit, active, damage), = gust.events(CONTACT)
    (shown, _, effect), = gust.events(EFFECT)
    (sound, _, cue), = gust.events(0xc10a035c)
    assert start == spawn == shape_at == shown == sound == 0
    assert life == cast_clip(gust, 'Spell1') == gust.duration and hit+active == lock
    assert all(integer(p[0], 0) == 2 for p in (place, shape, damage, effect))
    assert set(shape) == {0, 11} and [integer(damage[i], 0) for i in (75, 88)] == [1, 1641010]
    assert text(cue[1]) == 'Play_V102_Bird_Alert_Wind'
    name = text(effect[6]).split('/')[-1].split('.')[0]
    assert name == '5V5_xiagu_VFX_Monsterairflow'

    def asset(key):
        data = (ROOT/key).read_bytes() if Action.archive is None else Action.archive[key]
        sources.append(dict(key=key, sha256=hashlib.sha256(data).hexdigest()))
        return data

    prefab, controller, motion = map(asset, FALCON_FX)
    assert (name+'_LOD3').encode() in prefab and pack('<q', 4622035325237559179) in prefab
    assert pack('<q', -334237327835359206) in controller
    clip = decode(motion, {}, ui=True)
    columns = {}
    offset = 0
    for key, prop in clip['tracks']:
        columns[key] = offset
        offset += 1 if prop == 'scalar' else 3
    end = actor_stop_frame(motion)
    def layer(child):
        assert child in prefab
        path = crc32(child)
        size = columns[path, 3]
        rgba = [columns[path, (crc32(b'_Color') & 0xfffffff) | n << 28] for n in range(4, 8)]
        rows = clip['rows'][:end+1]
        # The warning is slightly elliptical at the beginning. Average the
        # axes to fit the circular gameplay boundary in both renderers.
        assert all(abs(row[size]-row[size+1]) < .05 for row in rows)
        return [round((row[size]+row[size+1])/2, 5) for row in rows], [[round(row[i]*255) for i in rgba] for row in rows]

    warn, pale = layer(b'yujing_01')
    wave, gold = layer(b'kuosanbo_01')
    assert all(r == g == b == 255 for r, g, b, _ in pale)
    impact = read('c4f12094b6f7205a')
    (move, shove, displacement), = impact.events(0xd7ed222f)
    (stop, hold, control), = impact.events(0x6c29c8ce)
    (pose, duration, reaction), = impact.events(0x9ff39e9b)
    (sound, _, cue), = impact.events(0xc10a035c)
    assert move == stop == pose == sound == 0 and shove == hold == duration
    assert integer(displacement[0], 0) == integer(control[0], 0) == 1
    assert text(reaction[1]) == 'Stun' and text(cue[1]) == 'Play_V102_Bird_Wind_Hit'
    return dict(contact=hit, lock=lock, clip=life, shove=shove, radius=integer(shape[11], 0), rate=int(clip['rate']),
                warning=warn, opacity=[a for *_, a in pale], wave=wave, tint=gold, sources=sources)


def reign_action(read):
    # Both pairs point to the two actors selected by the buff. This is
    # a contact effect, not a projectile velocity or a per-hop delay.
    timings = set()
    for key, damage in [('c3aac517718857d7', 2069035), ('f6ce9dc0841f9538', 2069035),
                        ('a0a02052d2c95967', 2069135), ('95a9e018e776d572', 2069135)]:
        a = read(key)
        actors = [(at, text(p[3]), integer(p[4], 0)) for at, _, p in a.events(0x6ab9e978)]
        assert actors == [(0, 'BounceBuffAActor', 6), (0, 'BounceBuffBActor', 7)]
        (at, duration, line), = a.events(0x97a84c8a)
        (hit, _, impact), = a.events(0x353f4812)
        (flash, _, glow), = a.events(EFFECT)
        (sound, _, cue), = a.events(0xc10a035c)
        assert at == hit == flash == sound == 0 and integer(impact[14], 0) == damage
        assert text(cue[1]) == 'Play_V72_SFX_Monster_Baojun_Buff'
        assert text(line[4]).endswith('/baojun_buff_shandian_02')
        assert text(glow[6]).endswith('/baojun_buff_shandian_shouji') and integer(glow[0], 0) == 1
        assert [integer(line[j], 0) for j in (0, 1)] == [6, 7] and line[6] == line[7]
        x, height, z = unpack_from('<iii', line[6])
        assert x == z == 0
        timings.add((duration, height))
    (duration, height), = timings
    return dict(duration=duration, height=height)


def awakening_action(read):
    # Each cast binds the visual to the victim. Field 82 is a follow-up
    # trigger, so the sensor's scan rate is not a damage interval.
    variants = []
    for key, trigger in [('6676a43674f7a3e5', 600145), ('b3fdbfad81cf2aad', 600145),
                         ('663e1ab6f42fd1b9', 101000145), ('330899d2018848d5', 101000145)]:
        action = read(key)
        (start, span, fx), = action.events(ATTACH)
        (_, _, audio), = action.events(0xc10a035c)
        assert text(audio[1]) == 'Play_fengbaobaojun_Buff'
        assert text(fx[8]).endswith('/xiaolong_buff_002')
        assert action.slots[integer(fx[0], 0)] == 'target'
        x, height, z = unpack_from('<fff', fx[18])
        assert x == z == start == 0 and action.duration == span
        (_, _, shape), = action.events(SHAPE)
        (at, duration, event), = action.events(CONTACT)
        assert shape[0] == event[0] and action.slots[integer(shape[0], 0)] == 'bullet'
        assert integer(event[82], 0) == trigger and at == start and duration == span
        variants.append(dict(radius=integer(shape[11], 0), height=round(1000*height),
                             span=span, scan=integer(event[4], 0)))
    assert all(v == variants[0] for v in variants)
    return variants[0]


def swipe_scan(p, active, damage):
    # Camp swipes and Tyrant use identical collision settings. The
    # next scan would fall outside the contact window.
    assert [integer(p[i], 0) for i in (0, 1, 64, 75, 88)] == [2, 0, 32, 1, damage]
    scan = integer(p[4], 0)
    assert active < scan == integer(p[6], 0)
    return scan


def monster_link(action, base, following):
    # A skill replacement has its own event time and lifetime. A golem
    # can already move before the second attack becomes available.
    (at, span, swap), = action.events(0xb693893c)
    assert action.slots[integer(swap[0], 0)] == 'self'
    assert span == 0 and 0 <= at <= action.duration
    assert integer(swap[19], 0) == base and integer(swap[4], 0) == following
    return dict(link=at, timeout=integer(swap[3], 0))


RIVER_PASSIVES = 'cc02015efe411ace'


RIVER_CONSTANTS = 'd35a73e1a13e5716'
RIVER_AI = ('34b660da46297c22', '769a7088a46f1c98', '0e8dcb347c16a166', 'c9850fac7bfa37ad')


def reign_reward(read, effects):
    # The buff holds the cooldown and the contact limit. The lightning
    # effect clip has a different duration from either gameplay timer.
    rows = [effects[k] for k in (206903, 206913)]
    assert all(integer(x, 184) == 33 and integer(x, 192) == 206904 for x in rows)
    (lifetime, targets, interval), = {tuple(integer(x, j) for j in (160, 204, 212)) for x in rows}
    radius = set()
    for key, effect in [('7741f3ddc581efda', 2069033), ('c2a653cf708e812e', 2069033),
                        ('21d2716f1329c76e', 2069133), ('94646ad066ee65d7', 2069133)]:
        (at, _, hop), = read(key).events(0xe5c464c4)
        assert at == 0 and integer(hop[2], 0) == effect
        assert integer(hop[5], 0) == 66
        radius.add(integer(hop[4], 0))
    reach, = radius

    def damage(key):
        row = effects[key]
        assert integer(row, 184) == 1 and integer(row, 192) == 0
        return [integer(row, 196), integer(row, 272)]

    (_, _, dark), = read('1fd1cb112d9adecb').events(CONTACT)
    assert [integer(dark[i], 0) for i in (88, 89, 90)] == [20710041, 206913, 20710042]
    assert all(integer(effects[i], 160) == lifetime for i in (20710041, 20710042))
    (_, _, outside), = read('1dc57ab92f53f1cf').events(0x353f4812)
    assert integer(outside[7], 0) == 207100420
    boost = [effects[i] for i in (20710041, 207100420)]
    assert all(unpack_from('<3I', x, 184) == (6, 0, 1) for x in boost)
    return dict(**reign_action(read), lifetime=lifetime, targets=targets, interval=interval, radius=reach,
                hero=[damage(2069033), damage(2069133)], other=[damage(2069035), damage(2069135)],
                speed=[integer(x, 196) for x in boost])


def awakening_reward(read, effects, passive, constants):
    visual = awakening_action(read)
    # Use the regular 5v5 damage action. Quick mode uses 101000142
    # and the winter variant 900600142 adds a separate slow effect.
    action = read('34f5d0ffa6402db8')
    (_, _, shape), = action.events(SHAPE)
    assert integer(shape[11], 0) == visual['radius']
    contacts = list(action.events(CONTACT, selectors=True))
    assert [integer(p[88], 0) for _, _, p in contacts] == [600144, 600144, 600142]
    assert all(integer(p[4], 0) == visual['scan'] and integer(p[0], 0) == 3 for _, _, p in contacts)
    hero, other = effects[600142], effects[600144]
    # The two percentage formats match Dian Wei's Fury and Arthur's
    # maximum-HP strike. Only the former uses basis points.
    assert hero[184:200] == effects[129302][184:200] and integer(hero, 192) == 6
    assert integer(other, 192) == integer(effects[166300], 192) == 1
    for row in (hero, other):
        assert integer(row, 184) == 2 and integer(row, 360) == 65535
    assert integer(effects[900600142], 360) == 7

    # Slots 944–946 select the live shield family. Older effects with
    # similar names use different time steps and base amounts.
    marker, shield, cap = [effects[integer(constants[i], 4)] for i in (944, 945, 946)]
    assert [integer(row, 0) for row in (marker, shield, cap)] == [600141, 600656, 6006560]
    (_, _, apply), = read('96ef5f4d64aab4b0').events(0x353f4812)
    assert integer(apply[7], 0) == integer(shield, 0)
    (_, _, refresh), = read('d0e353b202d0ed6e').events(0xd61a2f38)
    assert unpack_from('<2I', refresh[3]) == (1, 50092)
    assert integer(passive[50092], 76) == 6
    assert integer(marker, 160) == integer(cap, 160)
    assert all(integer(x, 184) == 27 and integer(x, 192) == 3 for x in (shield, cap))
    start, stop, step = [integer(shield, j) for j in (900, 928, 932)]
    base, growth, maximum = integer(shield, 208), integer(shield, 268), integer(cap, 208)
    assert base + (stop-start)//step * growth == maximum
    return dict(**visual, lifetime=integer(marker, 160), hero=integer(hero, 196)/10000,
                other=integer(other, 196)/100, refill=integer(passive[50092], 44),
                shield=dict(start=start, step=step, base=base, growth=growth, maximum=maximum))


def river_behavior(load):
    from xml.etree import ElementTree as ET
    tree = ET.fromstring(load(RIVER_AI[0]))
    assert tree.get('name') == 'WrapperAI/Monster/BTMonsterBossPassive'
    for key in RIVER_AI[1:]:
        assert ET.fromstring(load(key)).findtext('BtResourcePath') == tree.get('name')

    def props(node):
        entry = tree.find(f".//node[@id='{node}']")
        return {k: v.split('Self.behaviac::ObjAgent::', 1)[-1]
                for prop in entry.findall('property') for k, v in prop.attrib.items()}

    # Keep the target while attackOneTime is below the limit. Otherwise
    # find the nearest eligible enemy and restart the counter.
    check = props(35)
    assert check['Opl'] == 'p_attackOneTime' and check['Operator'] == 'Less'
    assert props(315)['Opr'].startswith('GetNearestEnemyWithFilterByIncludeDying(')
    assert props(33)['Opr'] == 'const int 0' and props(6)['Opr2'] == 'const int 1'
    # At low health the ordinary slot 2 branch selects slot 1 instead.
    assert [props(i)['Opl'] for i in (292, 296)] == ['IsDarkBaoJun()', 'IsDarkZhuZai()']
    hp = props(297)
    assert hp['Opl'] == 'GetHPPercent()' and hp['Operator'] == 'Less'
    for slot, node in ((1, 301), (2, 162), (1, 168)):
        assert props(node)['Opr'] == f'GetSkillAttackRange(SLOT_SKILL_{slot})'
    for node in (379, 206, 38, 76):
        assert props(node)['Opl'].startswith('IsDistanceToActorLessThanRange(')
    # A failed weighted branch falls through to slot 0. The spell branch
    # shuffles the slot checks, including the empty third slot.
    def children(node, kind):
        entry = tree.find(f".//node[@id='{node}']")
        assert entry.get('class') == kind
        return [int(n.get('id')) for n in entry.findall('node')]

    # An idle boss waits for an attacker or a camp help request.
    # There is no proximity branch for an incoming jungler.
    assert children(67, 'Selector') == [68, 235]
    assert children(68, 'Sequence') == [69, 232, 233, 234, 32, 13, 217]
    assert props(69) == dict(Operator='Equal', Opl='IsAttackByEnemy()', Opr='const bool true')
    assert props(232)['Method'] == 'ChangeTargetToAtker()'
    assert props(13)['Method'] == 'ShowHeadExclamationMark()'
    assert props(236)['Opl'] == 'IsNeedToHelpOther()'
    # A first failed search only increments the counter. Exhaustion
    # starts on a later failure. Any valid target clears the count.
    assert children(107, 'IfElse') == [241, 163, 158]
    assert props(157)['Opl'] == 'p_targetID' and props(165)['Opr'] == 'const int 0'
    assert children(158, 'IfElse') == [176, 173, 175]
    missing = props(176)
    assert missing['Opl'] == props(175)['Opr1'] == props(165)['Opl'] == 'p_noTargetTime'
    assert missing['Operator'] == 'GreaterEqual' and props(175)['Opr2'] == 'const int 1'
    assert props(169)['Method'] == 'SetMonsterEnduranceDown(true)'
    assert children(245, 'IfElse') == [246, 27, 255]
    home = props(246)['Opl']
    assert home.startswith('IsDistanceToPosLessThanRange(') and 'p_orignalPos,' in home
    assert children(255, 'Sequence') == [19, 257, 114]
    assert props(257)['Method'].startswith('RealMovePosition(')
    assert props(114)['Method'] == 'SetIsAttackByEnemy(false)'
    assert props(21)['Method'].startswith('LookAtDirection(')
    assert props(287)['Opr'].endswith('SLOT_SKILL_EX3')
    assert children(138, 'Selector') == [139, 469, 194, 58]
    spell, basic = children(469, 'SelectorProbability')
    assert children(spell, 'DecoratorWeight') == [381]
    assert children(381, 'SelectorStochastic') == [153, 161, 167]
    assert children(basic, 'DecoratorWeight') == [474] and not children(474, 'False')
    assert children(194, 'Sequence')[0] == 50
    for node, slot in ((156, 3), (312, 2), (343, 1), (50, 0)):
        assert props(node)['Method'] == f'CanUseSkill(SLOT_SKILL_{slot})'
    weights = [int(props(node)['Weight'].split()[-1]) for node in (spell, basic)]
    assert min(weights) > 0
    return dict(retarget=int(check['Opr'].split()[-1]), darkSlotOneBelow=int(hp['Opr'].split()[-1])/10000,
                retryScans=int(missing['Opr'].split()[-1]), homeRadius=int(home.rsplit(',', 1)[1][:-1]),
                spellWeight=weights[0], basicWeight=weights[1])


def river_rules(read, effects, load, moves):
    from combat_tables import RIVER_ACTORS, TABLES, number, Table
    units = Table(load(TABLES['unit'][0]), 624).index()
    buffs = Table(load(RIVER_PASSIVES), 184)
    passive = buffs.index()
    # Slot 1 is Sweep for Overlord but Slam for the other two bosses.
    # Read cooldowns from the skill, independently of the action lock.
    skills = Table(load(TABLES['skill'][0]), 1088)
    abilities = skills.index()
    slots = dict(overlord=[('sweep', 'bash')]*2, tyrant=[('jump', 'roar'), ('jump', 'darkRoar')],
                 storm=[('stomp', 'thunder')])
    intervals = {}
    for name, keys in RIVER_ACTORS.items():
        for key, pair in zip(keys, slots[name], strict=True):
            actor = units[key]
            # Neither the third ordinary spell nor the extra Show1 skill
            # on variants 2003122/2003123 is equipped on these actors.
            assert not number(actor, 80) and not number(actor, 84)
            for slot, move in enumerate(pair, 1):
                skill = abilities[number(actor, 68+4*slot)]
                path = skills.path(skill, 204).removesuffix('_new')
                assert path.endswith(f'/skill/M1S{slot}')
                cooldown = number(skill, 192)
                assert cooldown > moves[move]['lock']
                assert moves[move].get('cooldown', cooldown) == cooldown
                reach = number(skill, 244)
                assert number(skill, 236) == number(skill, 240) == reach > 0
                assert moves[move].get('reach', reach) == reach
                moves[move].update(cooldown=cooldown, reach=reach)
            assert (500881 if name == 'storm' else 50101) in unpack_from('<6I', actor, 108)
        interval, = {number(units[key], 236) for key in keys}
        intervals[name] = interval

    # The dragon's on-hit passive installs a permanent listener on itself.
    # Effect 21555 is applied to the attacker, independent of the claw boxes.
    listener = passive[500881]
    assert '受击' in buffs.path(listener, 20) and number(listener, 40) == 7
    trigger = number(listener, 44)
    for key in ('d0b3d2fc82813b1d', '45eb940037dbcd7c'):
        (at, _, install), = read(key).events(0x353f4812)
        assert at == 0 and integer(install[7], 0) == trigger == 21556
    assert number(effects[trigger], 184) == 84
    wound = effects[number(effects[trigger], 192)]
    assert number(wound, 0) == 21555 and number(wound, 184) == 64
    reduction = -unpack_from('<i', wound, 196)[0]
    assert 0 < reduction < 10000 and wound[196:200] == wound[208:212]

    # R87 is an independent passive. The refPos binding marks the
    # attacker's position once, even while the boss casts another spell.
    retaliation = passive[50101]
    assert buffs.path(retaliation, 36).endswith('/R87')
    action = read('bf061e1f0d158454')
    assert action.slots == ['self', 'atker', 'bullet']
    (start, _, spawn), = action.events(0xb0bf3fe9, {9: 'refPos'})
    assert start == 0 and integer(spawn[0], 0) == 2
    bonds = [integer(p[1], 0) for _, _, p in action.events(0xf15d4a68)]
    assert bonds == [600123, 600124]
    duration, = {number(effects[k], 160) for k in bonds}
    penalty = [-unpack_from('<i', effects[k], 204)[0]/10000 for k in bonds]
    radii = []
    for _, _, p in action.events(SHAPE):
        assert [integer(p[i], 0) for i in (0, 1, 24)] == [2, 2, 360]
        radii.append(integer(p[21], 0))
    contacts = []
    for at, _, p in action.events(CONTACT):
        assert integer(p[0], 0) == 2 and integer(p[75], 0) == 1
        row = effects[integer(p[88], 0)]
        assert number(row, 0) in (600154, 600157) and number(row, 184) == 0
        contacts.append(dict(contact=at, radius=radii[len(contacts)], power=number(row, 200)/10000))
    bonded, normal = contacts
    constants = Table(load(RIVER_CONSTANTS), 8).index()
    # The Tempest formation uses the regular Vanguard's base attack range.
    # Its spawn passive adds reach to the actor, independent of the clip.
    assert number(units[60231], 112) == 501030
    assert '加射程' in buffs.path(passive[501030], 20)
    for key in ('4bb8803bf9572557', 'bec0b68daca297a7'):
        (at, _, install), = read(key).events(0x353f4812)
        assert at == 0 and integer(install[7], 0) == 20691111
    reach, immunity, disrupt = (effects[k] for k in (20691111, 602310, 20676))
    assert integer(reach, 160) == 0xffffffff and integer(reach, 184) == 99
    assert integer(immunity, 184) == 31 and integer(disrupt, 184) == 5
    vanguard = dict(reach=integer(reach, 196), immunity=integer(immunity, 160), disrupt=integer(disrupt, 160))
    # Shadow Sweep and Dark Roar apply both defense reductions. The
    # enhanced slams instead reduce the target's outgoing damage.
    sunder, weakness = effects[2145603], effects[21457]
    assert unpack_from('<3I', sunder, 184) == (14, 0, 1)
    assert unpack_from('<3I', sunder, 360) == (12, 0, 1)
    assert number(sunder, 196) == number(sunder, 372)
    assert number(weakness, 184) == 40
    return dict(reign=reign_reward(read, effects), vanguard=vanguard,
                sunder=dict(duration=number(sunder, 160), reduction=number(sunder, 196)/10000),
                weakness=dict(duration=number(weakness, 160), reduction=-unpack_from('<i', weakness, 196)[0]/10000),
                awakening=awakening_reward(read, effects, passive, constants),
                behavior=river_behavior(load), intervals=intervals, wound=dict(duration=number(wound, 160), healing=(10000-reduction)/10000),
                bond=dict(duration=duration, penalty=penalty),
                counter=dict(cooldown=number(retaliation, 4), normal=normal, bonded=bonded))


BATTLE_LANGUAGE = '2000000000'
BATTLE_TEXT = '3cd364534e742e9d'


def battle_language(sources):
    raw = (ROOT.parent/BATTLE_LANGUAGE/BATTLE_TEXT).read_bytes() if Action.archive is None else Action.archive[BATTLE_TEXT]
    sources.append(dict(package=BATTLE_LANGUAGE, key=BATTLE_TEXT, sha256=hashlib.sha256(raw).hexdigest()))
    return raw


def shadow_path(sources):
    import re
    # The Shadow Overlord guide identifies the beneficiaries and sweep.
    # The companion Shadow Path entry specifies the freeze duration.
    lines = [re.sub('<[^>]+>', '', line.decode()).replace('\n', ' ')
             for line in battle_language(sources).split(b'\0') if b'Shadow Path' in line]
    guide, = (line for line in lines if '{900013}' in line and 'fixed damage' in line)
    assert 'freeze enemy heroes' in guide and 'Basic Attacks inflict slow' in guide
    assert '150% of the usual Gold' in guide and 'divided equally' in guide
    sweep, = re.findall(r'fixed damage of ([\d,]+) to enemy minions', guide)
    duration, = re.findall(r'Shadow Path that lasts for (\d+)s', guide)
    assert f'only available for {duration}s' in guide
    reduction, bonus = re.findall(r'gain (\d+)% damage reduction and deal (\d+)% more damage to structures', guide)[0]
    freeze, = re.findall(r'freeze enemy heroes along the chosen lane for ([\d.]+)s', ' '.join(lines))
    return dict(sweep=int(sweep.replace(',', '')), duration=int(duration)*1000, freeze=round(float(freeze)*1000),
                reduction=int(reduction), bonus=int(bonus))


def river_actions():
    from combat_tables import Table, number
    sources = []

    def load(key):
        raw = (ROOT/key).read_bytes() if Action.archive is None else Action.archive[key]
        sources.append(dict(key=key, sha256=hashlib.sha256(raw).hexdigest()))
        return raw

    table = Table(load(COMBAT_EFFECTS), 1048)
    effects = table.index()

    def power(effect):
        row = effects[effect]
        assert number(row, 116) == 1 and '/Prefab_Monster/' in table.path(row, 156)
        value = number(row, 200)
        assert 0 < value <= 30000
        damage_type = number(row, 184)
        assert damage_type in (0, 2)
        return dict(power=value / 10000, pure=damage_type == 2)

    read = action_reader(sources)

    def move(key, pose, effects):
        action = read(key)
        assert action.slots == ['self', 'target', 'bullet']
        (start, lock, _), = action.events(0x6c29c8ce)
        (shape_at, _, shape), = action.events(SHAPE)
        (created, life, spawn), = action.events(0xb0bf3fe9)
        assert start == 0 and integer(shape[0], 0) == integer(spawn[0], 0) == 2
        # Field 1 is omitted for the circular collider. The optional
        # box dimensions are also present in both of the Roar actions.
        assert 1 not in shape and 2 not in shape and 21 not in shape and 24 not in shape
        hits = list(action.events(CONTACT))
        assert [[integer(p[i], 0) for i in range(88, 91) if i in p] for _, _, p in hits] == effects
        ((at, span, scan, limit),) = {(t, d, integer(p[4], 0), integer(p[75], 0)) for t, d, p in hits}
        assert all(integer(p[0], 0) == 2 and integer(p[64], 0) == 32 for _, _, p in hits)
        assert created <= at and at+span <= created+life and shape_at <= at+4
        assert all(integer(p[6], 0) <= scan for _, _, p in hits if 6 in p)
        result = dict(clip=cast_clip(action, pose), lock=lock, radius=integer(shape[11], 0),
                      contact=at, span=span, scan=scan, limit=limit, **power(effects[0][0]))
        if 26 in spawn:
            side, height, forward = unpack_from('<iii', spawn[26])
            assert side == height == 0
            result['forward'] = forward
        return result

    sweep = move('97227c5c25477455', 'Spell1', [[21461]])
    assert sweep == move('b4dfe634461d1b80', 'Spell1', [[21451, 2145603]])
    bash = move('54a03200e671d6f1', 'Spell2', [[21462, 21463]])
    assert bash == move('371996c10586aece', 'Spell2', [[21452, 21453, 21457]])
    # Match the V72 Jumpattack with the 1.5 s landing and pit weakness.
    jump = move('e9aef71b1bb241b7', 'Spell1', [[21352], [21353]])
    assert jump == move('35822c3b47d91e52', 'Spell1', [[21352], [21353, 21457]])
    roar = move('092bafd8bb567b28', 'Spell2', [[21351]])
    dark = move('b6d6ac8c2454a2e1', 'Spell2', [[21351, 2145603]])
    assert all(roar[k] == dark[k] for k in roar if k not in ('span', 'limit'))

    stomp = move('772b8678c59bd1a9', 'Spell1', [[21652], [21653]])
    thunder = move('f4b0d2eb86cf00c3', 'Spell2', [[21651]])

    def basic(key, pose, next_skill):
        action = read(key)
        (start, lock, _), = action.events(0x6c29c8ce)
        base = next(i for i in (21450, 20680, 20685, 21005) if next_skill in (i, i+1))
        link = monster_link(action, base, next_skill)
        assert start == 0
        clip = cast_clip(action, pose)
        assert lock <= clip <= action.duration
        if base == 21450:
            (hit, _, damage), = action.events(0x353f4812)
            assert integer(damage[14], 0) == 21450
            return dict(hit=hit, clip=clip, lock=lock, **power(21450), **link)
        (spawn, life, place), = action.events(0xb0bf3fe9, {33: 'targetdir'})
        (start, _, shape), = action.events(SHAPE)
        (hit, active, contact), = action.events(CONTACT)
        assert all(integer(p[0], 0) == 2 for p in (place, shape, contact))
        assert integer(shape[1], 0) == 0
        effect = {20680:21350, 20685:21550, 21005:21650}[base]
        swipe_scan(contact, active, effect)
        if base == 21005:
            # Tempest spawns its box and checks it on the same simulation
            # tick. Its collider carries a second, asymmetric local offset.
            from math import ceil
            assert len({ceil(t*30/1000) for t in (start, spawn, hit)}) == 1
            side, up, advance = unpack_from('<iii', shape[2])
            assert up == 0
        else:
            assert spawn == 0 and start <= hit < life and 2 not in shape
            side = advance = 0
        width, _, depth = unpack_from('<iii', shape[3])
        x, y, forward = unpack_from('<iii', place[26])
        assert x == y == 0
        return dict(hit=hit, clip=clip, lock=lock, width=width, depth=depth,
                    forward=forward+advance, side=side, **power(effect), **link)

    def pair(keys, poses, links):
        return [basic(key, pose, link) for key, pose, link in zip(keys, poses, links, strict=True)]

    duke = pair(['33405741016d6cff', '65c916f8d7a7c570'], ['Atk1', 'Atk3'], [21451, 21450])
    tyrant = pair(['38c5c758ea1cf8b3', 'eea2c4f53cdd9008'], ['Atk1', 'Atk2'], [20681, 20680])
    enhanced = pair(['64a6474036bf15b0', '320f33d9e0926a0d'], ['Atk1', 'Atk2'], [20686, 20685])
    dragon = pair(['266d6aee544da6e0', 'a518ea9c17d58943'], ['Atk1', 'Atk2'], [21006, 21005])
    moves = dict(sweep=sweep, bash=bash, jump=jump, roar=roar, darkRoar=dark, stomp=stomp, thunder=thunder)
    return dict(**river_rules(read, effects, load, moves), **moves, shadowPath=shadow_path(sources),
                basic=dict(overlord=duke, tyrant=tyrant, darkTyrant=enhanced, storm=dragon), sources=sources)


CAMP_PROFILES = {
    'BTMonsterPassiveBuffMonster': ('78f56d494ab41c65', '15a902e4e7482463'),
    'BTMonsterPassive': ('6ace7d9e989e8d71', '110e37b7a336e169', 'baf8461de85e4115',
                         '7a5971c4a8665ac3', '3aa8b5e7280e2eeb', '7d82f363cf6a999a',
                         'fa6b621f28803314', '16fb3afdc4334d0b'),
    'BTMonsterPassive_zhanzhuang_movable': ('b379692c011819d4',)
}
CAMP_TREES = ('12decc4a00da9e79', 'b9fd40f08b8ec0ff', '0b1f4e1ff9478734', '7527b3fb07ae5408')
CAMP_AI = CAMP_TREES + tuple(key for group in CAMP_PROFILES.values() for key in group)


def monster_passives(sources):
    from combat_tables import CAMP_SPECIES, RIVER_ACTORS, TABLES, Table

    def table(key, width):
        raw = (ROOT/key).read_bytes() if Action.archive is None else Action.archive[key]
        sources.append(dict(key=key, sha256=hashlib.sha256(raw).hexdigest()))
        return Table(raw, width)

    units = table(*TABLES['unit']).index()
    passive = table(RIVER_PASSIVES, 184)
    actors = {**CAMP_SPECIES, 164101:'falcon', 16411:'sprite'}
    for name, keys in RIVER_ACTORS.items():
        actors.update(dict.fromkeys(keys, name))

    def attached(skill):
        enabled = {}
        for key, name in actors.items():
            present = skill in unpack_from('<6I', units[key], 108)
            assert enabled.setdefault(name, present) == present
        return [name for name, present in enabled.items() if present]

    return passive, attached


def golem_buffs(sources, read, effects, passive, attached, healing):
    import re
    language = battle_language(sources)
    # Each grant has an ordinary and a second-killer branch. Ignore the
    # separate alternate-mode grants and the 80-second SceneBUFF35.
    grants = [
        ('azure', 50017, 'R11', '83543a87f1ef02ec', (902120, 902130)),
        ('crimson', 50015, 'R10', '820fc43e90332e10', (902100,)),
        ('crimson', 50035, 'R21', 'e0693b5072189cbf', (902110, 902114))]
    durations = set()
    listeners = passive.index()
    for name, key, path, action, ids in grants:
        assert attached(key) == [name] and integer(listeners[key], 76) == 3
        assert passive.path(listeners[key], 36).endswith('/commonresource/'+path)
        casts = [tuple(integer(p[i], 0) for i in (7, 8) if i in p and integer(p[i], 0))
                 for _, _, p in read(action).events(0x353f4812, selectors=True)]
        assert casts.count(ids) == 2
        durations.update(integer(effects[i], 160) for i in ids)
    duration, = durations
    for key in (902110, 902120):
        marker = ('{'+str(key)+'}').encode()
        guide, = (line for line in language.split(b'\0') if marker in line and b'Buff transfer' in line)
        guide = re.sub('<[^>]+>', '', guide.decode())
        assert f'for {duration//1000}s' in guide and f"Kills restore {healing['amount']} Health" in guide

    def effect(key, kind):
        row = effects[key]
        assert integer(row, 184) == kind
        return row

    def on_hit(key, kind):
        grant = effect(key, 33)
        assert integer(grant, 196) == 1
        return effect(integer(grant, 192), kind), integer(grant, 212)

    def damage(key):
        row, interval = on_hit(key, 2)
        return dict(base=integer(row, 196), growth=integer(row, 272), cooldown=interval,
                    duration=integer(row, 160), period=integer(row, 188))

    slow, _ = on_hit(902100, 7)
    assert integer(slow, 232) == 11002 and integer(slow, 192) == 1
    mana = effect(902130, 58)
    assert integer(mana, 192) == 1
    hero, monster = damage(902110), damage(902114)
    assert hero['duration'] == 0xffffffff and not hero['period']
    del hero['duration'], hero['period']
    assert monster['period'] and monster['duration'] % monster['period'] == 0
    # The live effect's description key points into the 12-byte English
    # index. The older overview and several special modes use other values.
    tag = effects[902110][136:144]
    at = language.index(tag)
    assert (at-20) % 12 == 0 and at < 20+12*integer(language, 8)
    pos = integer(language, at+8)
    label = language[pos:language.index(0, pos)].decode()
    for stats in (hero, monster):
        assert f"{stats['base']}–{stats['base']+14*stats['growth']}" in label
    return dict(duration=duration,
                azure=dict(reduction=integer(effect(902120, 42), 196), mana=integer(mana, 196), period=integer(mana, 188)),
                crimson=dict(slow=integer(slow, 196), stacks=integer(slow, 112), duration=integer(slow, 160),
                             hero=hero, monster=monster))


def camp_passives(sources, passive, attached):
    from combat_tables import Table
    listener = passive.index()[50013]
    assert passive.path(listener, 20) == '5V5野怪死亡回血' and integer(listener, 76) == 3
    root = passive.path(listener, 36).lower()
    read = action_reader(sources)
    assert root.endswith('/commonresource/r14')
    assert launch_time(root, read('8640841d1435c505'), 'b1') == 0
    # The package keys don't name their projectile. Both flat 225 HP
    # orbs have the same motion. Use the instant heal on contact.
    raw = (ROOT/COMBAT_EFFECTS).read_bytes() if Action.archive is None else Action.archive[COMBAT_EFFECTS]
    sources.append(dict(key=COMBAT_EFFECTS, sha256=hashlib.sha256(raw).hexdigest()))
    effects = Table(raw, 1048).index()
    stats, instant = set(), set()
    for key in ('06a42a1f345eb2c1', '15022795a7b72591'):
        orb = read(key)
        (start, flight, move), = orb.events(MOTION)
        assert start == 0 and [orb.slots[integer(move[j], 0)] for j in (0, 1)] == ['bullet', 'target']
        (delay, duration, fx), = orb.events(ATTACH)
        assert text(fx[8]).lower().endswith('/tongyong_hurt/xueqiu_hp') and duration >= flight
        (_, _, event), = orb.events(0x353f4812)
        row = effects[integer(event[14], 0)]
        assert integer(row, 184) == 3 and not integer(row, 192) and not integer(row, 272)
        stats.add((integer(row, 196), integer(move[22], 0), delay))
        if not integer(row, 160):
            instant.add(flight)
    (amount, speed, delay), = stats
    timeout, = instant
    healing = dict(actors=attached(50013), amount=amount, speed=speed, delay=delay, flight=timeout)
    protection = {}
    for key, name in [(50000, 'R4'), (50028, 'R0'), (50128, 'R0_cj')]:
        row = passive.index()[key]
        assert passive.path(row, 36).endswith('/commonresource/'+name)
        assert passive.path(row, 28) == '用于野怪出生动画' and integer(row, 48) == 1
        label = passive.path(row, 20)
        assert label.startswith('PVP ') and label.endswith('秒免疫控制')
        duration = int(label.removeprefix('PVP ').removesuffix('秒免疫控制'))*1000
        protection.update(dict.fromkeys(attached(key), duration))
    return dict(healing=healing, spawnResist=protection,
                buffs=golem_buffs(sources, read, effects, passive, attached, healing))


def camp_behavior(sources):
    from xml.etree import ElementTree as ET

    def xml(key):
        raw = (ROOT/key).read_bytes() if Action.archive is None else Action.archive[key]
        sources.append(dict(key=key, sha256=hashlib.sha256(raw).hexdigest()))
        return ET.fromstring(raw.decode('utf-8-sig').strip())

    # Both passive variants have a nearest-target override after the
    # attack counter. The native candidate filters differ between them.
    for name, actors in CAMP_PROFILES.items():
        for actor in actors:
            info = xml(actor)
            assert info.findtext('BtResourcePath') == 'WrapperAI/Monster/'+name
            if actor == 'b379692c011819d4':
                assert 'Lizard_5P_Stop' in info.findtext('.//ArtPrefabLOD/Item')
    retries, home_radii = set(), set()
    for key in CAMP_TREES:
        tree = xml(key)
        name = tree.get('name').split('/')[-1]
        assert name in CAMP_PROFILES

        def node(i):
            return tree.find(f".//node[@id='{i}']")

        def prop(i, attr):
            value = node(i).find(f"property[@{attr}]").get(attr)
            return value.split('Self.behaviac::ObjAgent::', 1)[-1]

        assert [n.get('id') for n in node(75).findall('node')][:2] == ['77', '102']
        assert prop(103, 'Opl').startswith('GetNearestEnemyWithFilter')
        assert prop(104, 'Opl') == 'p_targetID' and prop(104, 'Opr').startswith('GetNearestEnemyWithFilter')
        assert prop(195, 'Opr') == 'GetSkillAttackRange(SLOT_SKILL_0)'
        assert prop(100, 'Opl') == 'IsTargetCanBeAttacked(uint Self.behaviac::ObjAgent::p_targetID)'
        assert [n.get('id') for n in node(158).findall('node')] == ['168', '173', '175']
        assert prop(168, 'Opl') == prop(175, 'Opr1') == prop(4, 'Opl') == 'p_noTargetTime'
        assert prop(168, 'Operator') == 'GreaterEqual' and prop(175, 'Opr2') == 'const int 1'
        assert prop(4, 'Opr') == 'const int 0' and prop(169, 'Method') == 'SetMonsterEnduranceDown(true)'
        retries.add(int(prop(168, 'Opr').split()[-1]))
        if name == 'BTMonsterPassive_zhanzhuang_movable':
            assert prop(78, 'Opl').startswith('IsDistanceToActorLessThanRange(')
            assert prop(149, 'Method') == 'PlayDoubtAgeAction()'
            assert prop(197, 'Opr') == 'GetOwnPreReturnToBornPos()'
            assert 'ReturnToBornPos.xml' in prop(203, 'Method')
            assert prop(57, 'Opl').startswith('IsDistanceToActorMoreThanRange(')
            assert [n.get('id') for n in node(58).findall('node')] == ['57', '7', '12']
            assert node(7).get('class') == 'Noop'
            assert prop(162, 'Method') == 'ShowHeadExclamationMark()'
        else:
            home = prop(246, 'Opl')
            assert home.startswith('IsDistanceToPosLessThanRange(') and 'p_orignalPos,' in home
            home_radii.add(int(home.rsplit(',', 1)[1][:-1]))
            assert prop(201, 'Method').startswith('RealMoveToActor(')
            assert prop(13, 'Method') == prop(15, 'Method') == 'ShowHeadExclamationMark()'
    read = action_reader(sources)
    born = read('35783e08c7b33656')
    (start, duration, clip), = born.events(0x9ff39e9b)
    assert start == 0 and duration == 3000 and text(clip[1]) == 'Born'
    warning = read('358c112b8720ce9f')
    (start, _, clip), = warning.events(0x4553c7b1)
    assert start == 0 and text(clip[1]) == 'Look'
    (start, _, effect), = warning.events(EFFECT)
    assert start == 0 and text(effect[6]).endswith('UX_xiyiwenhao_planeA.prefab') and text(effect[11]) == 'Bone001'
    home = read('d50542c9a77aa99e')
    (start, run, move), = home.events(0xd7ed222f, {25:'HolePos'})
    assert start == 0 and integer(move[20], 0) == 4000
    (start, dive, _), = home.events(0x3de056b0)
    (turn, _, _), = home.events(0x761e903d, {1:'BornDir'})
    (sink, span, _), = home.events(0x8155c9e)
    assert start == 0 and sink < turn < sink+span == dive
    (start, length, clip), (_, reset, second) = home.events(0x9ff39e9b)
    assert start == 0 and length == run and [text(clip[1]),text(second[1])] == ['Run','Reset']
    # Track 9 reaching HolePos starts the second animation and exit timer.
    (end, _, _), (cancel, _, _) = home.events(0x506a0a49, selectors=True)
    assert 0 < reset < end and cancel == 0
    retry, = retries
    radius, = home_radii
    passive, attached = monster_passives(sources)
    indicator = passive.index()[2660130]
    assert '追击范围' in passive.path(indicator, 20) and passive.path(indicator, 28) == '被攻击显示'
    assert attached(2660130) == ['lizard']
    return dict(stationary=['lizard'], look=warning.duration, retryScans=retry, homeRadius=radius,
                pursuitDisplay=attached(2660130), **camp_passives(sources, passive, attached),
                burrow=dict(sink=sink, turn=turn, dive=dive, reset=reset, end=dive+end))


def camp_actions():
    sources = []

    read = action_reader(sources)

    def animation(a, name):
        (t, duration, p), = a.events(0x9ff39e9b)
        assert text(p[1]).lower() == name.lower() and t == 0 and 0 < duration <= a.duration
        return duration

    def lock(a, hit):
        (start, duration, _), = a.events(0x6c29c8ce)
        assert start == 0 and hit <= duration <= a.duration
        return duration

    def golem(color, keys, damage):
        attacks = []
        for i, key in enumerate(keys):
            a = read(key)
            length = animation(a, 'Spell1' if color == 'blue' and i == 2 else f'Atk{i+1}')
            assert length == a.duration
            (hit, _, damage_event), = a.events(0x353f4812)
            assert integer(damage_event[14], 0) == (20730 if i == 2 else damage)
            fx = [(t, text(p[6]).split('/')[-1]) for t, _, p in a.events(EFFECT)]
            prefix = f'5v5_xiagu_Buff_{color}_atk'
            assert (0, prefix+'01') in fx
            if i == 2:
                assert (hit, prefix+'03') in fx
                assert hit in [t for t, _, p in a.events(0xc10a035c) if text(p[1]).endswith('_Hit')]
            following = (damage+1, 20664 if color == 'blue' else 20665, damage)[i]
            attacks.append(dict(duration=a.duration, hit=hit, lock=lock(a, hit),
                                **monster_link(a, damage, following)))
        return attacks

    def swipe(key, name, damage, paired=True):
        a = read(key)
        length = animation(a, name)
        (spawn, lifetime, place), = a.events(0xb0bf3fe9, {33: 'targetdir'})
        (start, _, shape), = a.events(SHAPE)
        (hit, active, contact), = a.events(CONTACT)
        assert start == spawn < hit and hit+active == spawn+lifetime
        assert all(integer(p[0], 0) == 2 for p in (place, shape, contact))
        scan = swipe_scan(contact, active, damage)
        assert integer(shape[1], 0) == 0
        width, _, depth = unpack_from('<iii', shape[3])
        offset = 0
        for p, i in ((place, 26), (shape, 2)):
            if i in p:
                x, y, z = unpack_from('<iii', p[i])
                assert x == y == 0
                offset += z
        if not paired:
            assert not list(a.events(0xb693893c))
            link = {}
        else:
            link = monster_link(a, damage, damage + (name == 'Atk1'))
        return dict(duration=a.duration, clip=length, aim=spawn, hit=hit, lock=lock(a, hit), active=active, scan=scan,
                    width=width, depth=depth, forward=offset, **link)

    def shot(cast_key, shot_key, path, prefab, damage):
        a, b = read(cast_key), read(shot_key)
        length = animation(a, 'Atk1')
        (hit, _, launch), = a.events(LAUNCH)
        assert text(launch[3]).endswith(path)
        (t, life, place), = b.events(0xb0bf3fe9)
        (move, duration, flight), = b.events(MOTION)
        (attach, _, effect), = b.events(ATTACH)
        assert text(effect[8]).endswith('/'+prefab)
        assert move == t == attach == 0 and duration == life
        assert integer(flight[0], 0) == 2 and integer(flight[1], 0) == 1
        (at, _, impact), = b.events(0x353f4812)
        assert at == 0 and integer(impact[14], 0) == damage
        x, y, z = unpack_from('<iii', place[26])
        assert x == 0
        return [dict(duration=a.duration, clip=length, hit=hit, lock=lock(a, hit), speed=integer(flight[22], 0),
                     lifetime=life, height=y, forward=z)]

    azure = golem('blue', ('63a902d3d1bebe33', 'e02e4f46920c06e4', '316b52be03436a42'), 20660)
    crimson = golem('red', ('4e65239b5c628950', '4de3c374bf802ab4', '1c2773864eaead47'), 20662)
    # The two slams hit together, but only Crimson stays locked for the entire clip.
    assert azure[:2] == crimson[:2] and azure[2]['lock'] < crimson[2]['lock'] == crimson[2]['duration']
    assert all(azure[2][k] == crimson[2][k] for k in ('duration', 'hit'))
    bear = [swipe('19d9379a6bfc8d03', 'Atk1', 20610), swipe('ea1faf3a98522bbb', 'Atk2', 20610)]
    cheetah = [swipe('2bddeaa219408bf8', 'Atk1', 20630), swipe('3367d39c013cc9f4', 'Atk3', 20630)]
    spiketail = [swipe('690c33e9db2d9e1d', 'Atk1', 20610, paired=False)]
    firebeak = [swipe('f59c3bf2c74f5d96', 'Atk1', 20632, paired=False)]
    lizard = shot('55370bf027b3a0f2', '1dafa39fef9cbbc9', 'lizard/skill/monster_atk_bullet',
                  'poisonlizard_attack_01', 20600)
    # Both ShanHao casts have the same release. The large one retains
    # the bluebird path. Identify the projectiles by their boar FX and
    # damage records, excluding the separate 533 hero summons.
    boar = shot('cb85d4d179f20f18', '03c57f2731c7a0da', 'bluebird/skill/monster_atk_bullet_4.0.xml',
                'PVPMonster_VFX_Boar_Big_Actack_01', 20621)
    piglet = shot('3362582f81617110', 'fbecbb08c96058fc', 'YeZhu_Small/skill/monster_atk_bullet_4.0.xml',
                  'PVPMonster_VFX_Boar_Small_Actack_01', 20622)
    return dict(azure=azure, crimson=crimson, bear=bear, cheetah=cheetah, spiketail=spiketail,
                firebeak=firebeak, lizard=lizard, boar=boar, piglet=piglet,
                behavior=camp_behavior(sources), sources=sources)


def ying_effects(peace, thrust, wildfire, wave):
    from combat_tables import number
    effect, power, _, source = hero_effects('538_YunYing', 'Skill')
    scaling = Action('e01e002912960389')
    guard = Action('477cb68cf5de51e4')
    flight = Action('45f6e41d37516cea')
    formulas = {text(p[18]): text(p[15]) for _, _, p in scaling.events(0xf2f2edd2)}
    bindings = {integer(p[1], 0): text(p[7][4:]) for _, _, p in scaling.events(0xa4387dd5)}

    def growth(key, base):
        assert formulas[bindings[key]] == f'(X-1)*{base}/14'
        return dict(base=base, increase=base, levels=14)

    def applies(a, key):
        assert any(t == 0 and 7 in p and integer(p[7], 0) == key
                   for t, _, p in a.events(0x353f4812, selectors=True))

    def pairs(a):
        return [tuple(integer(p[i], 0) for i in (88, 89, 90) if i in p)
                for _, _, p in a.events(CONTACT) if 88 in p]

    assert pairs(peace) == [(538010, 538011)]*4
    assert pairs(thrust) == [(538027, 538028)]*2 + [(538020, 538022, 538029)]
    assert pairs(wave)[0] == (538030, 538034, 538039)

    def attack(key, name, scale):
        value = effect(key, name+'.xml', 0)
        rate = effect(scale, 'A1E11.xml', 0)
        return dict(**growth(key, number(value, 196)), attack=number(rate, 200))

    spin = attack(538010, 'A4E1', 538011)
    first = attack(538027, 'A5E1', 538028)
    last = attack(538020, 'A5E5', 538029)
    fire = attack(538030, 'A6E1', 538039)
    for key in [538017, 538950]:
        applies(guard, key)
    shield = effect(538017, 'A4E7.xml', 27)
    speed = effect(538950, 'P5E1.xml', 6)
    assert number(shield, 192) == 3
    rate, attribute = unpack_from('<HH', shield, 260)
    assert attribute == 1376
    spin.update(shield=dict(**growth(538017, number(shield, 196)), health=rate, duration=number(shield, 160)),
                speed=dict(**growth(538950, number(speed, 196)), duration=number(speed, 160)))

    # Each pass has two recovery selectors. The last pass uses the
    # stronger A5E3 on the first branch and A5E4 on the second.
    assert [integer(p[82], 0) for _, _, p in thrust.events(CONTACT) if 82 in p] == [
        538021, 538025, 538021, 538025, 538023, 538024]
    def heal(key, path, increase):
        row = effect(key, path+'.xml', 3)
        assert number(row, 192) == 4 and number(row, 216) == 17
        assert number(row, 212) == number(row, 256) == 10000 and not number(row, 260)
        values = growth(key, increase)
        values.update(base=number(row, 196), health=number(row, 220), missing=number(row, 212))
        return values

    first['heal'] = heal(538021, 'A5E2', 90)
    assert first['heal'] == heal(538025, 'A5E2', 90)
    last['heal'] = heal(538023, 'A5E3', 180)
    last['alternate'] = heal(538024, 'A5E4', 90)
    penalty = effect(538022, 'A4E12.xml', 7)
    assert number(penalty, 192) == 1
    last['slow'] = dict(rate=number(penalty, 196), duration=number(penalty, 160))

    applies(wildfire, 538037)
    applies(flight, 538032)
    applies(flight, 538035)
    armor = effect(538037, 'A6E7.xml', 37)
    move = effect(538035, 'A6E6.xml', 6)
    air = effect(538032, 'A6E3.xml', 126)
    assert number(move, 160) == number(armor, 160) == number(air, 160)
    for row in [effect(538030, 'A6E1.xml', 0), effect(538039, 'A1E11.xml', 0)]:
        assert number(row, 192) == 4 and number(row, 212) == number(row, 256) == 10000
        assert number(row, 260) == 5000
    fire.update(missing=number(row, 212), threshold=number(row, 260), speed=number(move, 196),
                guard=dict(base=number(armor, 196), growth=number(armor, 272)), duration=number(air, 160))

    moon = power(538100, 'S1E1.xml', 0)
    assert moon == power(538101, 'S1E11.xml', 0) == power(538200, 'S2E1.xml', 0)
    slow = effect(538212, 'S2E22.xml', 7)
    charge = effect(538220, 'S2E2.xml', 6)
    star = power(538300, 'U1E1.xml', 0)
    assert star == power(538302, 'U1E13.xml', 0)
    stab, circle = power(538301, 'U1E11.xml', 0), power(538304, 'U1E14.xml', 0)
    assert all(star[k] == 2*stab[k] and 2*star[k] == 3*circle[k] for k in star)
    reduction = effect(538360, 'U1E6.xml', 37)

    def buff(row):
        return dict(base=number(row, 196), growth=number(row, 272), duration=number(row, 160))

    stats = dict(peace=spin, thrust=first, final=last, wildfire=fire, basic=moon,
                 slow=buff(slow), charge=dict(**buff(charge), ramp=number(charge, 212), interval=number(charge, 188)),
                 star=star, burn=power(538303, 'U1E12.xml', 1), guard=buff(reduction))
    return stats, [scaling.source, guard.source, flight.source, source]


def ying():
    moon, hold, cloud, star, sweep, spin, fan, ring, peace, thrust, wildfire, wave = records = [
        Action(k) for k in (
            '1009d45042967e61', 'a431d97bf674a7e4', 'a1b50f4e9385e033', 'd6d10cecc40b1797',
            'c78516e835c848a9', 'c4fbd230b6242b53', 'd443f14d2631e7b3', '5742120fa5d4040a',
            '54da689a061bfe87', '55dae7f9a78fc12c', 'd452398d866371ab', 'd6d80afcc426e978')]
    for a, names in zip((moon, hold, cloud, star, sweep, spin, peace, thrust, wildfire), (
            ['Spell1'], ['Spell2', 'Spell2_1'], ['Spell2_2'], ['Spell3', 'Spell3_1'],
            ['Spell3_2'], ['Spell3_3'], ['Spell4'], ['Spell5'], ['Spell6', 'Spell6_1'])):
        assert [text(p[1]) for _, _, p in a.events(0x9ff39e9b)] == names

    def contacts(a, *ids):
        return [(t, d, p) for t, d, p in a.events(CONTACT) if 88 in p and integer(p[88], 0) in ids]

    def shape(a, slot, at=0):
        (p,) = [p for t, _, p in a.events(SHAPE) if t == at and integer(p[0], 0) == slot]
        return p

    def box(a, slot, at=0):
        p = shape(a, slot, at)
        assert integer(p[1], 0) == 0
        width, height, length = unpack_from('<iii', p[3])
        assert height == 10000
        # Fixed boxes can be offset on the emitter or on its collision shape.
        offset = unpack_from('<iii', p[2])[2] if 2 in p else 0
        for t, _, emitter in a.events(0xb0bf3fe9):
            if t == at and integer(emitter[0], 0) == slot and 26 in emitter:
                offset += unpack_from('<iii', emitter[26])[2]
        return dict(width=width, length=length, offset=offset)

    def recovery(a):
        at = max(t for t, _, _ in a.events(0x0d544a85))
        assert at == max(t+d for t, d, _ in a.events(0x6c29c8ce))
        return at

    hits = contacts(moon, 538100, 538101)
    assert len(hits) == 2 and all(integer(p[0], 0) == 2 for _, _, p in hits)
    moonslash = dict(box=box(moon, 2, hits[0][0]), hits=[t for t, _, _ in hits],
                     active=[d for _, d, _ in hits], recovery=attack_lock(moon))
    (start, duration, full), (at, travel, tap) = cloud.events(0xd7ed222f)
    assert start == at == 0 and duration == travel and full[20] == tap[20] and full[22] == tap[22]
    assert integer(tap[9], 0)+integer(tap[11], 0) == integer(full[9], 0)
    (at, active, p), = contacts(cloud, 538200)
    assert at == 0 and integer(p[0], 0) == 2
    (finish,) = [t for t, _, p in cloud.events(SHAPE) if t and integer(p[0], 0) == 2]
    (at, opening, _), (closing, length, _) = hold.events(0x9ff39e9b)
    assert at == 0 and opening == closing and closing+length == hold.duration
    chase = dict(hold=hold.duration, closing=closing, travel=travel, distance=integer(tap[9], 0), full=integer(full[9], 0),
                 speed=integer(tap[20], 0), acceleration=unpack_from('<i', tap[22])[0],
                 trail=box(cloud, 2), finish=finish, slash=box(cloud, 2, finish),
                 active=active, recovery=attack_lock(cloud))

    (out, dash, first), (back, returning, last) = star.events(0xd7ed222f)
    assert first[9] == last[9] and integer(last[28], 0) == 180
    assert [(t, d) for t, d, _ in star.events(WINDUP)] == [(0, out)]
    assert [t for t, _, _ in star.events(0x9ff39e9b)] == [0, out]
    passes = contacts(star, 538300)
    assert [t for t, _, _ in passes] == [out, back] and passes[0][1] == passes[1][1]
    assert box(star, 2, out) == box(star, 4, back)
    (at, active, hit), = contacts(star, 538301)
    assert at+active == back and integer(hit[0], 0) == 3
    (effect,) = [t for t, _, p in star.events(ATTACH) if 'spell03D' in text(p[8])]
    assert [(t, integer(p[4], 0)) for t, _, p in star.events(0xb693893c)] == [(0, 53832), (back, 53831)]
    starburn = dict(windup=out, travel=dash, distance=integer(first[9], 0), back=back, returning=returning,
                    passBox=box(star, 2, out), active=passes[0][1], flurry=effect, stab=at,
                    stabBox=box(star, 3, at), interval=integer(hit[4], 0), hits=integer(hit[75], 0),
                    recovery=recovery(star))

    def recast(a, field, slot, skill, suffix):
        (at, active, p), = contacts(a, skill)
        assert integer(p[0], 0) == slot
        (launch,) = [t for t, _, p in a.events(LAUNCH) if text(p[3]).endswith('/'+suffix+'.xml')]
        (delay, duration, burn), = contacts(field, 538303)
        assert delay+duration == field.duration and integer(burn[0], 0) == slot
        result = dict(hit=at, active=active, recovery=recovery(a), launch=launch,
                      duration=field.duration, delay=delay, interval=integer(burn[4], 0))
        direct, ground = shape(a, slot, at if a is sweep else 0), shape(field, slot)
        if a is sweep:
            assert all(direct[k] == ground[k] for k in [1, 21, 24]) and integer(direct[1], 0) == 2
            result.update(radius=integer(direct[21], 0), angle=integer(direct[24], 0))
        else:
            assert direct[11] == ground[11]
            result.update(radius=integer(direct[11], 0))
        return result

    def finish(a, skill):
        (at,) = [t for t, _, p in a.events(0x5695275a, selectors=True)
                 if t and text(p[0]) == 'CallActorUseSkillFinish' and integer(p[2], 0) == skill]
        assert at == max(t+d for t, d, _ in a.events(0x6c29c8ce))
        return at

    spins = contacts(peace, 538010)
    cuts = contacts(thrust, 538027, 538020)
    assert len(spins) == 4 and len(cuts) == 3
    assert all(integer(p[75], 0) == 1 for _, _, p in spins+cuts)
    assert box(thrust, 2) == box(thrust, 3, cuts[-1][0])
    (launch,) = [t for t, _, p in wildfire.events(LAUNCH, selectors=True) if text(p[3]).endswith('/A6B1.xml')]
    (start, _, motion), = wave.events(MOTION)
    assert start == 0 and integer(motion[0], 0) == 2 and len(contacts(wave, 538030)) == 1
    stats, sources = ying_effects(peace, thrust, wildfire, wave)
    return dict(moon=moonslash, cloud=chase, star=starburn, stats=stats,
                sweep=recast(sweep, fan, 3, 538302, 'U11B1'), spin=recast(spin, ring, 2, 538304, 'U12B1'),
                peace=dict(hits=[t for t, _, _ in spins], active=[d for _, d, _ in spins],
                           box=box(peace, 2), recovery=finish(peace, 53803)),
                thrust=dict(hits=[t for t, _, _ in cuts], active=[d for _, d, _ in cuts],
                            box=box(thrust, 2), recovery=finish(thrust, 53804)),
                wildfire=dict(launch=launch, box=box(wave, 2), speed=integer(motion[22], 0),
                              recovery=finish(wildfire, 53805)), sources=[a.source for a in records]+sources)


def cai_yan():
    sources = []

    read = action_reader(sources)

    def song(a, name, effects):
        (start, duration, pose), = a.events(0x9ff39e9b)
        assert start == 0 and text(pose[1]) == name
        hits = [(t, d, integer(p[0], 0), integer(p[4], 0), integer(p[88], 0))
                for t, d, p in a.events(CONTACT) if 88 in p]
        _, _, slot, interval, _ = hits[0]
        assert hits == [(0, duration, slot, interval, effect) for effect in effects]
        (radius,) = [integer(p[11], 0) for _, _, p in a.events(SHAPE) if integer(p[0], 0) == slot]
        assert duration % interval == 0
        return dict(duration=duration, interval=interval, radius=radius)

    opening = read('88ec2d007ac9557f')
    hymn = song(opening, 'Spell1', [184111, 184116])
    tune = song(read('cafc37ecb80481d3'), 'Spell3', [184008, 184310, 184300])
    cast = read('3ffefbad0d504b28')
    path = 'prefab_characters/prefab_hero/184_caiwenji/skill/'
    (release, _, spawn), = cast.events(LAUNCH)
    assert text(spawn[3]).lower() == path+'s2b1'
    assert [(t, d) for t, d, _ in cast.events(WINDUP)] == [(0, release)]
    assert {text(p[1]) for _, _, p in cast.events(0x9ff39e9b)} == {'Spell2'}

    flight = read('2c9b74915e114759')
    (start, duration, motion), = flight.events(MOTION)
    (at, span, hit), = flight.events(CONTACT)
    (_, _, origin), = flight.events(0xb0bf3fe9)
    (_, _, box), = flight.events(SHAPE)
    assert start == at == 0 and duration == span
    assert motion[0] == hit[0] == box[0] == origin[0] and integer(box[1], 0) == 0
    width, _, depth = unpack_from('<iii', box[3])
    forward = unpack_from('<iii', origin[26])[2]+unpack_from('<iii', box[2])[2]
    speed, distance = integer(motion[22], 0), integer(motion[16], 0)
    assert [(t, d) for t, d, _ in flight.events(WINDUP)] == [(0, distance*1000//speed)]
    (_, _, next_cast), = flight.events(LAUNCH)
    assert text(next_cast[3]).lower() == path+'s2b2'
    bounce = read('afd4231e1d90e6b0')
    (start, lifetime, chain), = bounce.events(0x1ecc5944)
    assert start == 0 and text(chain[5]) == 'zidan' and integer(chain[25], 0) == 184205
    note = dict(release=release, clip=cast_clip(cast, 'Spell2'), recovery=attack_lock(cast), speed=speed,
                distance=distance, width=width, front=forward+depth//2,
                bounceSpeed=integer(chain[7], 0), repeatLimit=integer(chain[10], 0),
                hits=integer(chain[11], 0), radius=integer(chain[12], 0), lifetime=lifetime)
    from combat_tables import number
    effect, _, _, source = hero_effects('184_CaiWenJi')
    sources.append(source)

    def magic(row, offset=184):
        return dict(base=number(row, offset+12), growth=number(row, offset+88), magic=number(row, offset+20))

    def speed(row):
        assert number(row, 192) == 1 and number(row, 232) == 11001
        return dict(base=number(row, 196), growth=number(row, 272), duration=number(row, 160))

    # The speed row has no rank growth. The passive computes the level
    # term separately and supplies it to the same speed effect.
    (_, _, trigger), = read('68792fda9ae5085e').events(0x353f4812)
    assert [number(trigger[i], 0) for i in (7, 8, 9)] == [184920, 184930, 184940]
    heal = effect(184920, 'P1E3', 3)
    boost = effect(184930, 'P1E4', 6)
    haste = speed(boost)
    assert number(boost, 208) == 2 and number(boost, 212) == haste['duration'] == number(heal, 160)
    scaling = read('8f254126fd9756c0')
    (_, _, formula), = scaling.events(0xf2f2edd2)
    (_, _, bind), = scaling.events(0xa4387dd5)
    assert number(bind[1], 0) == 184930 and text(formula[18]) == text(bind[7][4:])
    assert text(formula[15]) == '3500*(X-1)/14' and number(formula[13], 0) == haste['base'] == 3500
    assert not haste['growth']
    haste['growth'] = haste['base']//14
    passive = dict(speed=haste, heal=magic(heal), interval=number(heal, 188),
                   cooldown=number(effect(184940, 'P1E5', 65535), 160))
    assert haste['duration'] == 2*passive['interval']

    # Separate hero and troop masks on the same six pulse frames.
    heroes, troops = [p for _, _, p in opening.events(CONTACT) if 88 in p]
    assert 18 in heroes and 12 not in heroes and 12 in troops and 18 not in troops
    hymn.update(speed=speed(effect(184110, 'S1E11', 6)), heal=magic(effect(184111, 'S1E14', 3)),
                troops=magic(effect(184116, 'S1E14', 3)))
    assert hymn['speed']['duration'] == hymn['duration']
    defense = effect(184310, 'U1E2', 11)
    assert number(defense, 360) == 13 and magic(defense) == magic(defense, 360)
    tune.update(heal=magic(effect(184300, 'U1E1', 3)), defense=magic(defense), ward=number(defense, 160))
    assert tune['ward'] == tune['interval']

    (_, _, first), = read('4352d13531028740').events(0x353f4812)
    assert number(first[14], 0) == 184291 and number(chain[27], 0) == 184292
    hit = effect(184201, 'S2E2', 1)
    repeat = effect(184202, 'S2E3', 1)
    assert magic(hit) == magic(repeat) and number(hit, 92) == number(repeat, 92) == 7500
    note.update(damage=magic(hit), repeat=10000-number(repeat, 92),
                stun=number(effect(184291, 'S2E91', 65535), 160),
                repeatStun=number(effect(184292, 'S2E92', 65535), 160))
    assert note['repeatStun'] == note['stun']*note['repeat']//10000
    return dict(hymn=hymn, tune=tune, note=note, passive=passive, sources=sources)


def garuda():
    sources = []
    path = 'prefab_characters/prefab_hero/110_yingzheng/skill/'

    read = action_reader(sources)

    def launches(key, child):
        a = read(key)
        (t, _, p), = a.events(LAUNCH)
        assert t == 0 and text(p[3]).lower() == path+child
        return a

    def radius(a, slot):
        (size,) = [integer(p[11], 0) for _, _, p in a.events(SHAPE) if integer(p[0], 0) == slot]
        return size

    def pose(a, name):
        (start, duration, p), = a.events(0x9ff39e9b)
        assert text(p[1]) == name
        return start, duration

    cast = launches('50a7599c82fb4946', 's1b1')
    launches('42389fded0663d1e', 's1b0')
    (recovery, _, _), = cast.events(0x0d544a85)
    assert pose(cast, 'Spell1') == (0, cast.duration)
    field = read('51abcbe423ad9d97')
    (begin, contact, _), = field.events(WINDUP)
    assert begin == 0
    hits = [(t, d, integer(p[0], 0), integer(p[88], 0)) for t, d, p in field.events(CONTACT)]
    _, duration, slot, _ = hits[0]
    assert hits == [(contact, duration, slot, i) for i in (110100, 110101)]
    attached = [(t, text(p[8]).split('/')[-1]) for t, _, p in field.events(ATTACH, selectors=True)]
    warning = attached[0][0]
    assert attached == [(warning, 'jialouluo_skill02_bullet'+s) for s in ('', '_e')]
    assert (warning, 'Play_Garuda_Skill_A_Area') in [
        (t, text(p[1])) for t, _, p in field.events(0x6f3713b9)]
    # Both contact tracks use the same sampling period and per-target delay.
    ((scan, repeat),) = {(integer(p[4], 0), integer(p[6], 0)) for _, _, p in field.events(CONTACT)}
    assert scan > 0 and repeat > 0 and duration % scan == 0
    gold = dict(warning=warning, contact=contact, duration=duration, scan=scan, repeat=repeat, radius=radius(field, slot),
                recovery=recovery, clip=cast.duration)

    cast = launches('41b63fb8b39a72e5', 's2b0')
    (begin, _, fx), = cast.events(EFFECT)
    assert begin == 0 and text(fx[6]).lower().endswith('jialouluo_skill01_buff02.prefab')
    shield = read('d3ad602fe13768a0')
    (begin, duration, hit), = shield.events(CONTACT)
    assert begin == 0 and integer(hit[89], 0) == 110201
    assert pose(shield, 'Spell2') == (0, shield.duration)
    blessing = dict(radius=radius(shield, integer(hit[0], 0)), active=duration, clip=shield.duration)

    ready = launches('8410aa06560119d9', 'u1b0')
    (at, _, replacement), = ready.events(0xb693893c)
    assert at == 0 and integer(replacement[4], 0) == 11031 and integer(replacement[19], 0) == 11030
    (recovery, _, _), = ready.events(0x0d544a85)
    assert pose(ready, 'Spell3_ready') == (0, recovery)
    loop = read('9634e4f50417b3a7')
    start, duration = pose(loop, 'Spell3_loop')
    assert start+duration == integer(replacement[3], 0)
    (end, _, close), = loop.events(LAUNCH)
    assert end == start+duration and text(close[3]).lower() == path+'u1b6'
    lanes = list(loop.events(0x58e2f3cb))
    for t, d, p in lanes:
        assert (t, d) == (start, duration) and text(p[4]).lower() == path+'u1b1'
    (spread,) = [t for t, _, p in loop.events(0x3a014a9c) if text(p[2]) == 'Wing01' and t < start]
    volley = dict(start=start, duration=duration, recovery=recovery, spread=spread,
                  intervals=[integer(p[14], 0) for _, _, p in lanes])

    def arrow(a, effect):
        (t, life, motion), = a.events(MOTION)
        (at, span, hit), = a.events(CONTACT)
        (_, _, box), = a.events(SHAPE)
        assert t == 0 and integer(hit[88], 0) == effect
        assert motion[0] == hit[0] == box[0] and integer(box[1], 0) == 0
        width, _, depth = unpack_from('<iii', box[3])
        return dict(speed=integer(motion[22], 0), distance=integer(motion[16], 0), life=life,
                    start=at, active=span, width=width, depth=depth)

    shot = read('97795a3ea5cac7de')
    (_, _, origin), = shot.events(0xb0bf3fe9)
    forward = unpack_from('<iii', origin[26])[2]
    volley['arrow'] = dict(**arrow(shot, 110300), forward=forward)
    launches('5571ff05a71dd2d1', 'u1b4')
    radial = read('92032417806bd1fb')
    # The animation track is disabled. Read the action length and live cast events.
    assert not list(radial.events(0x9ff39e9b))
    casts = list(radial.events(0x58e2f3cb))
    onset, active, first = casts[0]
    for i, (t, d, p) in enumerate(casts):
        assert (t, d) == (onset, active) and p[14] == first[14]
        assert text(p[4]).lower() == path+'u1b'+str(40+i)
    assert [(t, integer(p[89], 0)) for t, _, p in radial.events(CONTACT)] == [(onset, 110202)]*2
    scatter = dict(start=onset, active=active, interval=integer(first[14], 0),
                   dread=radius(radial, 3), clip=radial.duration)
    darts = []
    for key in ('00746c2cf2f2ca12', '03c140e4710ce68b', '04a52c0bf60edb3a', '06ad8a7a74eddcbb',
                '0a9e52de7809239f', '23009ef211069d59', '07f200c37528f6b3', 'a24cc0d4d094a609',
                '027cca9b70d1cc93', '05eaa253f7475aff', '0be3c82679443c97', '01b9e274f32b4ad7'):
        a = read(key)
        (_, _, p), = a.events(MOTION)
        darts.append((unpack_from('<iii', p[4])[1] if 4 in p else 0, arrow(a, 110301)))
    assert len(darts) == len(casts) and all(v == darts[0][1] for _, v in darts)
    scatter.update(arrow=darts[0][1], angles=sorted(yaw for yaw, _ in darts))
    from combat_tables import number
    effect, _, slow, source = hero_effects('110_YingZheng')
    sources.append(source)

    def power(row, offset=0):
        return dict(base=number(row, 196+offset), growth=number(row, 272+offset), magic=number(row, 204+offset))

    def speed(row):
        return dict(base=number(row, 196), growth=number(row, 272))

    gold.update(damage=power(effect(110101, 'S1E2', 1)), slow=slow(110100, 'S1E1'))
    (_, _, applied), = cast.events(0x353f4812)
    assert [integer(applied[i], 0) for i in (7, 8)] == [110203, 110200]
    # The active speed effect fades after three seconds. The shield
    # occupies the third effect slot of a separate, untimed buff.
    barrier = effect(110200, 'S2E1', 65535)
    assert number(barrier, 160) == 0xffffffff and number(barrier, 536) == 27
    haste = effect(110203, 'S2E2', 6)
    assert number(haste, 208) == 2 and number(haste, 160) == number(haste, 212)
    blessing.update(damage=power(effect(110201, 'S2E11', 1)), shield=power(barrier, 352),
                    speed=speed(haste), duration=number(haste, 160), passive=speed(effect(110250, 'S2E5', 6)))
    (_, _, applied), = ready.events(0x353f4812)
    assert integer(applied[7], 0) == 110350
    volley.update(damage=power(effect(110300, 'U1E1', 1)), speed=number(effect(110350, 'U1E5', 6), 196))
    assert power(effect(110301, 'U1E11', 1)) == volley['damage']
    # Both areas reference the same effect. Its first slot removes gear
    # attack and its second deals magic damage, separate from the arrows.
    dread = effect(110202, 'S2E12', 168)
    assert unpack_from('<i', dread, 196)[0] == -10000 and number(dread, 360) == 1
    scatter.update(damage=power(dread, 176), suppression=number(dread, 160))
    return dict(gold=gold, blessing=blessing, volley=volley, scatter=scatter, sources=sources)


def health_shield(row):
    # Effect 27 stores the bonus HP coefficient in the low halfword.
    # The adjacent field is shared by Magma Slam and Souleater.
    from combat_tables import number
    rate, attribute = unpack_from('<HH', row, 260)
    assert attribute == 1312 and number(row, 184) == 27
    return dict(base=number(row, 196), growth=number(row, 272), health=rate,
                duration=number(row, 160))


def health_recovery(row):
    from combat_tables import number
    assert number(row, 184) == 3 and number(row, 216) == 17
    return dict(base=number(row, 196), growth=number(row, 272), health=number(row, 220))


def lian_po():
    sources = []

    read = action_reader(sources)

    def recovery(a):
        (start, lock, _), (tail, length, _) = a.events(0x83c28ced)
        assert start == 0 and tail+length == lock
        assert any(t == 0 and d == lock for t, d, _ in a.events(0x6c29c8ce))
        assert any(t == lock for t, _, _ in a.events(0x0d544a85, selectors=True))
        return lock

    def clip(a, name):
        (at, span, pose), = a.events(0x9ff39e9b)
        assert at == 0 and span == a.duration and text(pose[1]) == name
        return span

    def ram(key):
        a = read(key)
        (at, duration, motion), = a.events(0xd7ed222f)
        (t, _, box), = a.events(SHAPE)
        (hit, active, contact), *_ = a.events(CONTACT)
        assert at == t == hit == 0 and active == duration
        assert integer(contact[88], 0) == 105100 and box[0] == contact[0]
        assert integer(box[1], 0) == 0
        width, _, depth = unpack_from('<iii', box[3])
        return dict(duration=duration, distance=integer(motion[9], 0), speed=integer(motion[20], 0),
                    width=width, depth=depth, recovery=recovery(a), clip=clip(a, 'Spell1'))

    burst = ram('94704c70e60194de')
    assert burst == ram('e7be0d1155b77157')

    cast = read('97bd2028e59e54dd')
    (launch, _, field), = cast.events(LAUNCH)
    assert launch == 0 and text(field[3]).lower().endswith('/105_lianpo/skill/s2b0')
    field = read('058a82b97748a383')
    zones = {integer(p[0], 0): integer(p[11], 0) for t, _, p in field.events(SHAPE) if t == 0}
    hits = {integer(p[88], 0): (t, d, integer(p[0], 0)) for t, d, p in field.events(CONTACT)}
    damage = [hits[i] for i in (105200, 105201, 105202)]
    (contact, duration, slot), *_ = damage
    assert all((t, d) == (contact, duration) for t, d, _ in damage)
    pull, span, target = hits[105280]
    assert pull+span == contact and target == slot
    magma = dict(contact=contact, pull=pull, recovery=recovery(cast), clip=clip(cast, 'Spell2_Suit'),
                 radii=[zones[s] for _, _, s in damage])

    # The three additional center hits distinguish this version from the
    # older action with only 105300-105302 and no center bonus.
    a = read('4053e84e327b08ef')
    (start, travel, leap), = a.events(0xd7ed222f, {25: '_TargetPos'})
    assert [(t, d) for t, d, _ in a.events(WINDUP)] == [(0, start)]
    shapes = {integer(p[0], 0): (t, integer(p[11], 0)) for t, _, p in a.events(SHAPE)}
    hits = {integer(p[88], 0): (t, integer(p[0], 0)) for t, _, p in a.events(CONTACT)}
    contacts = []
    for i in range(3):
        t, outer = hits[105300+i]
        at, inner = hits[105310+i]
        assert t == at == shapes[outer][0] == shapes[inner][0]
        assert (shapes[outer][1], shapes[inner][1]) == (shapes[2][1], shapes[5][1])
        contacts.append(t)
    assert hits[105306] == hits[105302]
    spans = [(t, t+d, 1 in p) for t, d, p in a.events(0x6c29c8ce, selectors=True) if 7 in p and 40 in p]
    assert spans[0][0] == 0 and all(x[1] == y[0] for x, y in zip(spans, spans[1:]))
    tremor = dict(start=start, travel=travel, speed=integer(leap[20], 0), contacts=contacts,
                  radius=shapes[2][1], center=shapes[5][1], clip=clip(a, 'Spell3_Suit'),
                  steer=[[t, end] for t, end, locked in spans if not locked], recovery=spans[-1][1])
    from combat_tables import number
    effect, power, slow, effects = hero_effects('105_LianPo')
    sources.append(effects)
    # Hero and non-hero collision tracks agree on the damage terms
    # but use different maximum HP sources.
    def collision(hero, other, name):
        damage = power(hero, name, 0)
        assert damage == power(other, name, 0)
        rate, source, attr = unpack_from('<HBB', effect(hero, name, 0), 220)
        assert (source, attr) == (1, 5) and rate == number(effect(other, name, 0), 208)
        return dict(**damage, maxHp=rate)

    burst.update(damage=collision(105100, 105102, 'S1E1'), heavy=power(105021, 'A3E2', 0),
                 launch=number(effect(105190, 'S1E9', 65535), 160))
    # All three rings fire on the same tick. The two smaller rings
    # add integer damage and growth independently of the outer hit.
    assert magma['radii'][0] > magma['radii'][1] > magma['radii'][2]
    magma.update(damage=[power(k, 'S2E1' if k == 105200 else 'S2E3', 0)
                         for k in (105200, 105201, 105202)],
                 shield=health_shield(effect(105250, 'S2E5', 27)), slow=slow(105290, 'S2E9'))
    assert magma['slow']['duration'] == contact
    tremor.update(damage=[power(105300, 'U1E1', 0), power(105301, 'U1E2', 0),
                          collision(105302, 105306, 'U1E3')],
                  centerDamage=[power(105310+i, f'U1E{i+1}{i+1}', 0) for i in range(3)],
                  slows=[slow(105390+i, f'U1E9{i+1}') for i in range(2)],
                  launch=number(effect(105392, 'U1E93', 65535), 160))
    recovery = health_recovery(effect(105900, 'P1E1', 3))
    return dict(ram=burst, magma=magma, tremor=tremor, spiritHeal=recovery, sources=sources)


def liu_shan():
    sources = []

    read = action_reader(sources)

    def clip(a, name):
        (start, length, animation), = a.events(0x9ff39e9b, exclude=(11403,))
        assert start == 0 and text(animation[1]) == name
        return length

    charge = read('d5cf6986a7632487')
    (start, _, swap), = charge.events(0xb693893c)
    assert (start, integer(swap[4], 0), integer(swap[19], 0)) == (0, 11403, 11400)
    assert [(t, d) for t, d, _ in charge.events(0x0d544a85)] == [(0, 0)]

    def impact(a, code, binding=None):
        (at, _, shape), = a.events(SHAPE)
        (slot, forward), = [(integer(p[0], 0), unpack_from('<iii', p[26]))
                            for t, _, p in a.events(0xb0bf3fe9, binding) if t == at]
        assert integer(shape[0], 0) == slot and forward[:2] == (0, 0)
        # Both the normal and structure tracks deal damage at the same time.
        hits = [(t, d) for t, d, p in a.events(CONTACT)
                if 88 in p and integer(p[88], 0) == code and integer(p[75], 0) == 1]
        assert len(hits) == 2 and hits[0] == hits[1] and hits[0][0] == at
        (until, _, _), = a.events(0x0d544a85)
        assert {(t, d) for t, d, _ in a.events(0x6c29c8ce)} == {(0, until)}
        return dict(contact=at, recovery=until, forward=forward[2]), shape

    jump = read('0216cb61906c244e')
    slam, circle = impact(jump, 114030)
    slam.update(clip=clip(jump, 'Spell1_atk'), radius=integer(circle[11], 0))
    assert {t for t, _, p in jump.events(EFFECT) if text(p[6]).endswith('liuchan_attack01_spell02')} == {slam['contact']}

    smash = read('d651c9acc42243b1')
    claw, box = impact(smash, 114200, {33: 'targetdir'})
    assert integer(box[1], 0) == 0 and list(smash.events(WINDUP)) == [(0, claw['contact'], {})]
    width, _, depth = unpack_from('<iii', box[3])
    (trail, _, fx), = smash.events(EFFECT)
    assert text(fx[6]).endswith('liuchan_attack02_spell01')
    claw.update(clip=clip(smash, 'Spell2'), width=width, depth=depth, trail=trail)

    # The four-second Spell3 variant contains the once-per-second slow
    # on the same area as both six-hit damage tracks. The shorter variants
    # have no slow track and use a different animation start.
    rotor = read('c45f5e8e96ce6906')
    (start, duration, attach), = rotor.events(ATTACH)
    assert text(attach[8]).endswith('liuchan_attack03_spell01')
    (at, _, field), = rotor.events(SHAPE)
    assert start == at and (start, duration) in [(t, d) for t, d, _ in rotor.events(0x6c29c8ce)]
    pulses = [(integer(p[88], 0), integer(p[4], 0), integer(p[75], 0))
              for t, d, p in rotor.events(CONTACT)
              if (t, d) == (start, duration) and integer(p[0], 0) == integer(field[0], 0)]
    assert len(pulses) == 3 and pulses[0] == pulses[2]
    damage, interval, count = pulses[0]
    slow, period, _ = pulses[1]
    assert damage == 114300 and slow == 114050 and duration == count*interval and period % interval == 0
    spin = dict(clip=clip(rotor, 'Spell3'), start=start, duration=duration, interval=interval,
                hits=count, slowInterval=period, radius=integer(field[11], 0))
    from combat_tables import Table, number
    effect, power, slow_row, source = hero_effects('114_LiuChan')
    sources.append(source)
    (_, _, buff), = charge.events(0x353f4812)
    haste = effect(integer(buff[7], 0), 'S1E1', 6)
    barrier = health_shield(effect(integer(buff[8], 0), 'S1E2', 27))
    empower = number(effect(integer(buff[9], 0), 'P1E3', 65535), 160)
    assert empower == integer(swap[3], 0)
    assert number(haste, 160) == number(haste, 212) == barrier['duration']
    assert number(haste, 232) == 11001
    speed = dict(base=number(haste, 196), growth=number(haste, 272))
    # The fourth attack carries the ordinary attack and A4E11 on both
    # unit and structure contacts. Add the total-attack ratios only once.
    ordinary = effect(114030, 'A4E1', 0)
    extra = effect(114031, 'A4E11', 0)
    assert number(ordinary, 196) == number(ordinary, 272) == 0
    assert sum(114031 in [integer(p[i], 0) for i in (89, 90) if i in p]
               for _, _, p in jump.events(CONTACT) if 88 in p and integer(p[88], 0) == 114030) == 2
    def physical(row, basic=0):
        return dict(base=number(row, 196), growth=number(row, 272), attack=basic+number(row, 200))
    slam.update(damage=physical(extra, number(ordinary, 200)), launch=number(effect(114039, 'A4E9', 0), 160))
    claw.update(damage=physical(effect(114200, 'S2E1', 0)), stun=number(effect(114290, 'S2E9', 0), 160))
    spin.update(damage=power(damage, 'S3E1', 0), slow=slow_row(slow, 'S0E1'))
    # Repair is attached to the structure track of all three attacks.
    # The spin never sends the separate structure disruption effect.
    for action in (jump, smash, rotor):
        contacts = [p for _, _, p in action.events(CONTACT)]
        assert [integer(p[82], 0) for p in contacts if 82 in p] == [114900]
        assert any(integer(p[i], 0) == 114911 for p in contacts for i in (89, 90) if i in p) == (action != rotor)
    repair = effect(114900, 'P1E1', 3)
    raw = (ROOT/COMBAT_EFFECTS).read_bytes() if Action.archive is None else Action.archive[COMBAT_EFFECTS]
    table = Table(raw, 1048)
    disable = table.index()[114911]
    assert table.path(disable, 156).endswith('/KeySpell/S5E14') and number(disable, 360) == 70
    passive = dict(repair=dict(base=number(repair, 196), growth=number(repair, 272)), disrupt=number(disable, 160))
    return dict(empower=empower, shield=barrier, speed=speed, passive=passive,
                slam=slam, claw=claw, spin=spin, sources=sources)


def wuyan():
    sources = []
    root = 'prefab_characters/prefab_hero/117_zhongwuyan/skill/'

    read = action_reader(sources)

    def launch(key, name):
        a = read(key)
        (at, _, event), = a.events(LAUNCH)
        assert text(event[3]).lower() == root+name
        return a, at

    # The two 550 ms launchers grant the same replacement basic attack.
    # Match the unnamed travel actions by Spell1 length, inactive control
    # spans and the two pairs of identical displacements.
    def dash(key, name, takes):
        a, at = launch(key, name)
        (start, _, swap), = a.events(0xb693893c)
        assert (start, at, integer(swap[4], 0), integer(swap[19], 0)) == (0, 0, 11703, 11700)
        (lock,) = [d for t, d, _ in a.events(0x6c29c8ce) if not t]
        variants = set()
        for take in takes:
            b = read(take)
            (t, clip, animation), = b.events(0x9ff39e9b)
            assert t == 0 and clip == a.duration and text(animation[1]) == 'Spell1'
            (t, travel, step), = b.events(0xd7ed222f)
            assert t == 0 and integer(step[0], 0) == 0
            assert not list(b.events(0x6c29c8ce))
            variants.add((travel, integer(step[9], 0)))
        (travel, distance), = variants
        return dict(distance=distance, travel=travel, lock=lock, empower=integer(swap[3], 0))

    normal = dash('a2dc9244d08fc401', 's1e0', ('ddfb07bcafa0888a', '97b6bb2d6535ad9c'))
    spinning = dash('735f7d09415f488f', 's11e0', ('8c5dc89d7ed38a26', '06e0dc8414e5b2a2'))
    assert normal['distance'] == spinning['distance'] and normal['empower'] == spinning['empower']
    assert normal['lock'] < spinning['lock'] and normal['travel'] < spinning['travel']

    cast, release = launch('218812f393916e61', 's2b1')
    assert list(cast.events(WINDUP)) == [(0, release, {})]
    (recovery, _, _), = cast.events(0x0d544a85)
    assert [(t, d) for t, d, _ in cast.events(0x6c29c8ce)] == [(0, recovery)]
    # Only the double-zone action carries the center bonus, 117210.
    quake = read('b26da6d340ecc7cd')
    offsets = {integer(p[0], 0): unpack_from('<iii', p[26])
               for _, _, p in quake.events(0xb0bf3fe9, {33: '_TargetDir'})}
    assert offsets[2] == offsets[3] and offsets[2][:2] == (0, 0)
    radii = {integer(p[0], 0): integer(p[11], 0) for _, _, p in quake.events(SHAPE)}
    (start, delay, _), = quake.events(WINDUP)
    assert start == 0 and release+delay < recovery and radii[2] > radii[3]
    hits = [(integer(p[0], 0), integer(p[88], 0)) for t, d, p in quake.events(CONTACT)
            if t == delay and d <= integer(p[6], 0) and integer(p[75], 0) == 1]
    assert (2, 117200) in hits and (3, 117210) in hits
    slam = dict(release=release, impact=delay, recovery=recovery,
                forward=offsets[2][2], radius=radii[2], center=radii[3])

    spin = read('f7cdde53451aac59')
    (begin, duration, pulse), = [(t, d, p) for t, d, p in spin.events(CONTACT)
                                 if 88 in p and integer(p[88], 0) == 117300]
    (at, _, circle), = spin.events(SHAPE)
    (spawn, life, anchor), = spin.events(0xb0bf3fe9)
    assert at == begin == spawn == 0 and life == duration
    assert integer(circle[0], 0) == integer(pulse[0], 0) == integer(anchor[0], 0)
    assert integer(circle[11], 0) > 0
    (start, span, stacks), = [(t, d, p) for t, d, p in spin.events(CONTACT) if 82 in p]
    interval = integer(pulse[4], 0)
    count = integer(stacks[75], 0)
    assert start == 0 and interval == integer(stacks[4], 0) and span == interval*count
    assert duration % interval == 0 and (0, duration) in [(t, d) for t, d, _ in spin.events(ATTACH)]
    # Basic attacks, the empowered attack, Shock and Awe and Hurricane
    # share a separate hero contact for Petrifying Strike. The wider
    # damage track has no hero filter and can still hit soldiers.
    for action in (read('722859b100f958fa'), read('3f5c53f40daf7312'), quake, spin):
        (stone,) = [p for _, _, p in action.events(CONTACT)
                    if any(integer(p[i], 0) == 117900 for i in (88, 89) if i in p)]
        assert stone[18] == stone[35] == b'\x01'
        assert any(18 not in p and 35 not in p and p[0] == stone[0] for _, _, p in action.events(CONTACT))
    (_, _, proc), = read('3f1d030a8dc5b112').events(0x353f4812)
    assert integer(proc[15], 0) == 117991
    effect, power, slow, source = hero_effects('117_ZhongWuYan')
    sources.append(source)
    lockout = integer(effect(117900, 'P1E1', 65535), 160)
    assert integer(effect(117901, 'P0E1.xml', 65535), 160) == lockout
    petrify = integer(effect(117991, 'P1E91', 65535), 160)
    normal.update(damage=power(117100, 'S1E1', 0), slow=slow(117190, 'S1E9'))
    slam.update(damage=power(117200, 'S2E1', 0), bonus=power(117210, 'S2E1', 0))
    rim = power(117310, 'U1E2', 0)
    base = power(117300, 'U1E1', 0)
    assert any(integer(p[88], 0) == 117310 and p[0] == pulse[0] and p[4] == pulse[4]
               for _, _, p in spin.events(CONTACT) if 88 in p)
    for full, extra in ((slam['damage'], slam['bonus']), (base, rim)):
        assert all(full[k] == 2*v for k, v in extra.items())
    (at, _, grant), = spin.events(0x353f4812)
    assert at == 0 and integer(grant[7], 0) == 117321
    initial = effect(117321, 'U1E3', 6)
    assert integer(initial, 160) == duration
    speed = effect(integer(stacks[82], 0), 'U1E3', 6)
    shield = effect(integer(stacks[83], 0), 'U1E4', 27)
    assert integer(speed, 112) == integer(shield, 112) == count
    assert integer(speed, 160) == integer(shield, 160) == duration-span
    hurricane = dict(duration=duration, interval=interval, stacks=count, radius=integer(circle[11], 0),
                     damage=base, bonus=rim, shield=health_shield(shield), boost=integer(speed, 196),
                     speed=dict(base=integer(initial, 196), growth=integer(initial, 272)))
    # The repeating passive determines the refresh interval, independent
    # of the lifetime stored on the applied shield.
    from combat_tables import Table
    raw = (ROOT/RIVER_PASSIVES).read_bytes() if Action.archive is None else Action.archive[RIVER_PASSIVES]
    sources.append(dict(key=RIVER_PASSIVES, sha256=hashlib.sha256(raw).hexdigest()))
    table = Table(raw, 184)
    passive = table.index()
    for key, name in ((11730, 's3p1'), (11731, 's0p1')):
        assert table.path(passive[key], 36).lower() == root+name
    period = integer(passive[11731], 4)
    assert period == integer(passive[11730], 4) and period > 0
    (_, _, apply), = read('2b8f5fba199b2ce9').events(0x353f4812)
    earth = health_shield(effect(integer(apply[7], 0), 'U1E6', 27))
    return dict(dash=normal, spinDash=spinning, slam=slam, spin=hurricane,
                passive=dict(shield=earth, interval=period, petrify=petrify, lockout=lockout), sources=sources)


def wukong():
    sources = []
    read = action_reader(sources)

    def footprint(a, slot, binding=None):
        (at, _, spawn), = a.events(0xb0bf3fe9, binding)
        (t, _, shape), = a.events(SHAPE)
        assert at == t and integer(spawn[0], 0) == integer(shape[0], 0) == slot
        x, y, forward = unpack_from('<iii', spawn[26])
        width, _, depth = unpack_from('<iii', shape[3])
        assert x == y == 0 and width > 0 and depth > 0
        return dict(forward=forward, width=width, depth=depth)

    def staff_take(key):
        a = read(key)
        (start, travel, step), = a.events(0xd7ed222f)
        (at, active, strike), = a.events(CONTACT)
        assert [integer(strike[i], 0) for i in (0, 75, 88)] == [2, 1, 167030]
        (move, _, _), (ready, _, _) = a.events(0x0d544a85)
        assert [(t, t+d) for t, d, _ in a.events(0x6c29c8ce)] == [(0, move), (move, ready)]
        assert start == 0 and travel <= at < move < ready
        assert step[8] == bytes([1]) and step[9] == step[10]
        offset = -unpack_from('<i', step[9])[0]
        assert 0 < offset < 1000
        return dict(travel=travel, offset=offset, contact=at, active=active, move=move, recovery=ready,
                    box=footprint(a, 2, {33: 'targetdir'}))

    takes = [staff_take(k) for k in ('3f71f23b0da0f2df', '3d6994cc0fa6ed61', 'bc3743afce3950e7')]
    assert takes[0] == takes[1] == takes[2]
    dash = read('69f0b2935b5399d7')
    (start, travel, step), = dash.events(0xd7ed222f)
    (at, span, check), = [(t, d, p) for t, d, p in dash.events(CONTACT) if 109 in p]
    assert at == start and span == travel and text(check[109]).endswith('/167_WuKong/skill/S2BCheck.xml')
    assert [(t, d) for t, d, _ in dash.events(WINDUP)] == [(0, start)]
    (idle, _, _), = dash.events(0x0d544a85)
    # Conditional tracks 31 and 33 play the vault after a successful contact.
    def branch(index, kind):
        tag, data = dash.tracks[index]
        assert tag == kind and unpack_from('<II', data, 10) == (1, 13)
        assert unpack_from('<BIII', data, 18)[:3] == (1, 1, 0)
        return integer(data, 27)
    jump = branch(33, 0x9ff39e9b)
    assert b'Spell2_2' in dash.tracks[33][1] and branch(31, 0x286aa54f) == jump
    advance = dict(start=start, travel=travel, distance=integer(step[9], 0), recovery=idle,
                   box=footprint(dash, 3), vault=jump)

    cast = read('2c1d3e0d5e2b1d02')
    (release, _, child), = cast.events(LAUNCH)
    assert text(child[3]).lower().endswith('/167_wukong/skill/u1b0')
    field = read('3ec2f860cc32219a')
    (delay, _, circle), = field.events(SHAPE)
    assert integer(circle[11], 0) == integer(circle[21], 0) and integer(circle[24], 0) == 360
    hits = list(field.events(CONTACT))
    assert [integer(p[88], 0) for _, _, p in hits] == [167390, 167301, 167302]
    assert all(t == delay and d == hits[0][1] and integer(p[75], 0) == 1 for t, d, p in hits)
    slam = dict(release=release, delay=delay, active=hits[0][1], interval=integer(hits[0][2][6], 0),
                radius=integer(circle[11], 0), recovery=attack_lock(cast))

    # The three casts install the same empowered basic choices. The 5000 ms
    # replacement on the *strikes* switches back to 16700, not to 16703–05.
    guard = read('ea032fe5986b36ea')
    windows = set()
    for action in (guard, dash, cast):
        (at, span, swap), = action.events(0xb693893c)
        assert at == span == 0 and integer(swap[19], 0) == 16700
        assert [integer(swap[i], 0) for i in (4, 5, 6)] == [16703, 16704, 16705]
        windows.add(integer(swap[3], 0))
    (window,) = windows
    ready = read('beb6f7c54cbf2388')
    assert window == ready.duration and any(b'Wukong_attack_04' in raw for _, raw in ready.tracks)
    # Shroud applies the buff immediately. Its short sound action has no
    # windup, basic attack lock or recovery event, unlike the dash and slam.
    (at, span, buffs), = [(t, d, p) for t, d, p in guard.events(0x353f4812) if 8 in p]
    assert at == span == 0 and [integer(buffs[i], 0) for i in (7, 8, 9)] == [167150, 167140, 167920]
    assert not any(tag in (WINDUP, 0x83c28ced, 0x6c29c8ce, 0x0d544a85) for tag, _ in guard.tracks)

    def effect_span(key, prefab, mode):
        effect = read(key)
        assert any(prefab in raw.lower() for _, raw in effect.tracks)
        (start, duration, state), = effect.events(0xf671a164)
        assert start == 0 and integer(state[0], 0) == mode and 0 < duration <= effect.duration
        return duration

    shroud = dict(block=effect_span('58a33bd42aa3d656', b'wukong_buff01_spell01', 27),
                  haste=effect_span('59a7ad1c2bdc2977', b'wukong_buff_self_05', 6),
                  shield=effect_span('573cb727a556a0c6', b'wukong_buff05_spell01', 27))
    # Nimbus moves from the start of the action. The change of state and
    # loop sound belong to the cloud, not to the start of displacement.
    ride = read('e2e1a6a290d58ff2')
    (start, span, motion), = ride.events(0xd7ed222f, {25: '167_JinDouyun_BackPos'})
    assert start == 0 and span == ride.duration and integer(motion[2], 0) == 1
    assert motion[37] == motion[39] == bytes([1])
    (begin, _, board), (loop, _, cruise) = ride.events(0x4c0048d2)
    assert begin == 0 and board[4] == cruise[4] and board[4].endswith(b'state')
    assert [integer(p[5], 4) for p in (board, cruise)] == [1, 2]
    assert [(at, text(p[1])) for at, _, p in ride.events(0x6f3713b9, selectors=True)
            if text(p[1]).startswith('Play_WuKong_Special_Recall_')] == [
                (0, 'Play_WuKong_Special_Recall_Start'), (loop, 'Play_WuKong_Special_Recall_Loop')]
    for mode in ('include', 'exclude'):
        (at, length, cloud), = ride.events(ATTACH, **{mode: (16710,)})
        assert at == 0 and length == span and text(cloud[15]) == 'Pt_Cloud'
        assert text(cloud[8]).endswith('/SunWuKong_Huicheng_tongyong_Loop.prefab')
    jump = read('c7422a9ff5cac244')
    assert [(at, length, text(p[1])) for at, length, p in jump.events(0x9ff39e9b)] == [
        (0, jump.duration, f'Run{i}') for i in (2, 3, 4)]
    stop = read('7124b2a6c36518e7')
    (at, pose, clip), = stop.events(0x9ff39e9b)
    (spawn, fade, puff), = stop.events(ATTACH)
    assert at == spawn == 0 and text(clip[1]) == 'HomeStop'
    assert text(puff[8]).endswith('/SunWuKong_Huicheng_tongyong_end.prefab')
    assert 0 < fade < pose <= stop.duration
    nimbus = dict(speed=integer(motion[20], 0), acceleration=unpack_from('<i', motion[22])[0],
                  loop=loop, jump=jump.duration, landing=pose, fade=fade, timeout=span)
    from combat_tables import number
    effect, power, _, source = hero_effects('167_Wukong')
    sources.append(source)
    basic = effect(167030, 'A4E1', 0)
    assert number(basic, 200) == 10000
    staff = dict(**takes[0], window=window, base=number(basic, 196))

    block = effect(167150, 'S1E7', 27)
    speed = effect(167140, 'S1E6', 6)
    assert number(block, 160) == shroud['block'] and number(block, 212) == 167160
    assert number(speed, 160) == shroud['haste'] and number(speed, 192) == 1
    shield = effect(167160, 'S1E8', 27)
    scaling = read('d9f63827ab6c6590')
    (_, _, formula), = scaling.events(0xf2f2edd2)
    bindings = {number(p[1], 0): text(p[7][4:]) for _, _, p in scaling.events(0xa4387dd5)}
    assert text(formula[18]) == bindings[167160] and text(formula[15]) == 'X*15/100'
    shroud.update(rate=number(speed, 196), guard=number(block, 220),
                  barrier=dict(base=number(shield, 196), growth=number(shield, 272),
                               attack=number(shield, 200), health=1500))

    # The boss effect already includes the first 25%. A bound expression
    # adds 1/20 of the regular double's damage per rank above one.
    (_, _, expression), = scaling.events(0xb3d59704)
    assert text(expression[5]) == bindings[167998]
    regular = power(167202, '167202', 0)
    boss = power(167998, '167998', 0)
    assert text(expression[3]) == '(320+X1*100/100+(X2-1)*64)*(X2-1)/20'
    assert regular == dict(base=320, bonus=10000, growth=64)
    assert all(4*boss[k] == 5*regular[k] for k in regular)
    boost = effect(167270, '167270', 6)
    assert number(boost, 192) == 1 and number(boost, 208) == 2
    assert number(boost, 160) == number(boost, 212)
    advance.update(damage=regular, bossRate=10000*boss['base']//regular['base'], bossGrowth=10000//20,
                   rate=number(boost, 196), haste=number(boost, 160))

    assert integer(hits[0][2][89], 0) == 167300
    slam.update(damage=power(167300, 'U1E1', 0), mark=power(167320, 'U1E2', 0),
                launch=number(effect(167390, 'S3E9', 65535), 160))
    # The health-line passive is separate from the damage branch.
    # Neither Mountain Bear nor any river boss carries this UI listener.
    passive, attached = monster_passives(sources)
    marker = passive.index()[92701]
    assert '野怪斩杀血线' in passive.path(marker, 20) and '猴哥' in passive.path(marker, 20)
    assert number(marker, 76) == 34 and unpack_from('<II', marker, 88) == (167602, 167600)
    advance.update(execute=number(marker, 80), executeBars=attached(92701))
    return dict(staff=staff, shroud=shroud,
                advance=advance, slam=slam, nimbus=nimbus, sources=sources)


def shadow_meter(sources):
    from shadow_graph import shadow_graph

    read = action_reader(sources)
    start = read('36b58316c4edce42')
    fade = read('b56003c587ddb5d9')
    hide = read('27ca6a4d15683e0f')
    exit_buff = read('c5c889c0b7ecf792')
    drain = read('b841d5824a804c92')
    restore = read('397326a00b5628ee')
    def signals(a):
        return [(at,text(p[0])) for at,_,p in a.events(0x5695275a,selectors=True)]
    assert signals(start)==[(0,'153_ChargeStart')]
    assert signals(drain)==[(0,'153_FeatureCountDown')]
    (at,freeze),(pause,grow) = signals(restore)
    assert (at,freeze,grow)==(0,'153_FeatureFreeze','153_FeatureGrowUp')
    (_,_,back), = start.events(0x9a24c6da)
    (_,_,bar), = start.events(0x8733c822)
    assert bar[33]==bar[35]
    charge = integer(bar[38],0)
    assert any(at==charge and integer(p[7],0)==153360 for at,_,p in fade.events(0x353f4812))
    (at,duration,buff), = hide.events(0x7658b820)
    assert at==0 and integer(buff[3],0)==153360 and (0,'153_ChargeComplete') in signals(hide)
    # The next effect clears 153361 and attaches the post-Shadow
    # weapon buff to the right forearm for its entire active time.
    (at,_,clear), = exit_buff.events(0x312e8e9b)
    assert at==0 and unpack_from('<II',clear[3])==(1,153361)
    (at,boost,weapon), = exit_buff.events(ATTACH)
    assert at==0 and boost==exit_buff.duration
    assert text(weapon[8]).endswith('/LanLingWang_buff_05') and text(weapon[15])=='Bip001 R Forearm'
    (at,span,run), = hide.events(0xf176a973)
    assert (at,span,text(run[1]),text(run[2]))==(0,duration,'Run','Run2')
    radii = {integer(p[0],0):integer(p[11],0) for _,_,p in hide.events(SHAPE)}
    assert radii[2]>radii[3]>0
    # The outer actor pulses 153310. The other actor has separate entry
    # and exit events, both using the radius of the smaller circle.
    assert {(at,d,integer(p[0],0),integer(p[88],0)) for at,d,p in hide.events(CONTACT,selectors=True)}=={
        (0,duration,2,153310)}
    assert {(at,d,integer(p[2],0),integer(p[25],4)) for at,d,p in hide.events(0x228bf2ac,selectors=True)}=={
        (0,duration,radii[3],153390),(0,duration,radii[3],153391)}
    key = 'ccf24a439e2597aa'
    raw = (ROOT/key).read_bytes() if Action.archive is None else Action.archive[key]
    sources.append(dict(key=key,sha256=hashlib.sha256(raw).hexdigest()))
    return dict(fade=charge,duration=duration,exitBoost=boost,warning=radii[2],detection=radii[3],pause=pause,
                backdrop=text(back[2]),fill=text(bar[33]),run=text(run[2]),**shadow_graph(raw))


def gao_changgong():
    split = Action('12cc1f6e80f5a2f8')
    follow = Action('81ca8020f3465c86')
    sling = Action('1109384763dcd391')
    blade = Action('022957e110602bed')
    strike = Action('061dfb61740797e9')
    root = 'prefab_characters/prefab_hero/153_lanlingwang/skill/'
    for cast, name in ((split, 'Spell1'), (sling, 'Spell2')):
        assert [text(p[1]) for _, _, p in cast.events(0x9ff39e9b)] == [name]

    (at, active, first), *choices = split.events(CONTACT)
    assert [integer(first[k], 0) for k in (0, 89, 90)] == [3, 153210, 153100]
    assert len(choices) == 2 and {integer(p[66], 0) for _, _, p in choices} == {5, 7}
    assert all(text(p[109]) == root+'s1b1' for _, _, p in split.events(CONTACT))
    (select, window), = {(t, d) for t, d, _ in choices}
    (shape_at, radius), = {(t, integer(p[11], 0)) for t, _, p in split.events(SHAPE)}
    assert shape_at == at < select < at+active
    burst = dict(contact=at, active=active, select=select, window=window, radius=radius,
                 recovery=attack_lock(split), clip=split.duration)

    # S1B1 repeats the opening pair of effect IDs when one of two
    # mutually exclusive homing tracks reaches the selected unit.
    (spawn, lifetime, source), = follow.events(0xb0bf3fe9)
    assert spawn == 0 and follow.slots[:3] == ['self', 'target', 'bullet']
    assert (integer(source[0], 0), integer(source[5], 0)) == (2, 0)
    side, height, forward = unpack_from('<iii', source[26])
    (_, _, skin), = follow.events(0x75032941)
    assert unpack_from('<II', skin[46]) == (1, 15304)
    assert [tag for tag, _ in follow.tracks[1:7]] == [
        0x75032941, ATTACH, ATTACH, MOTION, MOTION, 0x353f4812]
    def gates(track):
        return [unpack_from('<IB', track, 14+i*5) for i in range(integer(track, 10))]
    paths = []
    for i, ((delay, _, effect), (at, span, path)) in enumerate(zip(
            follow.events(ATTACH), follow.events(MOTION), strict=True)):
        assert gates(follow.tracks[2+i][1]) == gates(follow.tracks[4+i][1]) == [(1, i)]
        assert text(effect[8]).endswith('/153_lanlingwang/lanlingwang_attack_spell01')
        assert at == 0 and span == lifetime and integer(effect[0], 0) == 2
        assert (integer(path[0], 0), integer(path[1], 0)) == (2, 1)
        paths.append(dict(speed=integer(path[22], 0), delay=delay))
    (at, _, hit), = follow.events(0x353f4812, selectors=True)
    assert at == 0 and gates(follow.tracks[6][1]) == [(4, 1), (5, 1)]
    assert (hit[14], hit[15]) == (first[89], first[90])
    burst['shadow'] = dict(side=side, height=height, forward=forward, lifetime=lifetime,
                           **paths[0], skin15304=paths[1])

    (release, _, launch), = sling.events(LAUNCH)
    assert text(launch[3]) == root+'s2b1'
    # The two hit paths and visual blade agree on speed, distance and box.
    paths = list(blade.events(0x65e132b6))
    assert [integer(p[0], 0) for _, _, p in paths] == [2, 3, 4]
    for _, _, p in paths[:2]:
        assert [integer(p[k], 0) for k in (24, 25, 26)] == [153290, 153200, 153230]
    (distance, speed), = {(integer(p[36], 0), integer(p[41], 0)) for _, _, p in paths}
    (width, _, depth), = {unpack_from('<iii', p[3]) for _, _, p in blade.events(SHAPE)}
    assert all(integer(p[1], 0) == 0 for _, _, p in blade.events(SHAPE))
    assert [d for t, d, _ in blade.events(WINDUP)] == [round(distance*1000/speed)]
    dagger = dict(release=release, distance=distance, speed=speed, width=width, depth=depth,
                  recovery=attack_lock(sling), clip=sling.duration)

    (start, span, lift), (dash, travel, step) = strike.events(0xd7ed222f)
    retreat, = unpack_from('<i', lift[9])
    advance, = unpack_from('<i', step[9])
    assert retreat < 0 < advance and start+span <= dash
    assert [(t, d, text(p[1])) for t, d, p in strike.events(0x9ff39e9b)] == [
        (0, dash, 'Spell3_1'), (dash, strike.duration-dash, 'Spell3_2')]
    (spawn, life, place), = strike.events(0xb0bf3fe9, {33: 'targetdir'})
    (shape_at, _, box), = strike.events(SHAPE)
    (contact, active, hit), = strike.events(CONTACT)
    assert [integer(hit[k], 0) for k in (89, 90)] == [153210, 153300]
    assert spawn == shape_at == contact == dash and active == life >= travel
    width, _, depth = unpack_from('<iii', box[3])
    assert unpack_from('<iii', place[26]) == (0, 0, depth//2)
    rush = dict(start=start, lift=span, retreat=-retreat, dash=dash, travel=travel, advance=advance,
                width=width, depth=depth, active=active, recovery=attack_lock(strike), clip=strike.duration)
    sources = [a.source for a in (split, sling, blade, strike, follow)]
    from combat_tables import number
    read = action_reader(sources)
    stealth = shadow_meter(sources)
    effect, power, slow, source = hero_effects('153_LanLingWang')
    sources.append(source)
    burst['damage'] = power(153100, 'S1E1', 0)
    rush['damage'] = power(153300, 'U12E1', 0)

    # Sling sets 15300. Each basic, both Split contacts and Strike
    # explicitly fire the matching effect before dealing their damage.
    assert number(effect(153200, 'S2E1', 28), 192) == number(effect(153210, 'S2E2', 29), 192) == 15300
    mark = read('25d68ca7d7d978c1')
    (end, _, detonate), = [(t, d, p) for t, d, p in mark.events(0x353f4812) if 14 in p]
    assert [integer(detonate[k], 0) for k in (14, 15)] == [153222, 153220]
    assert any(at == 0 and span == end for at, span, _ in mark.events(ATTACH, selectors=True))
    followup = read('dcc53c6faecce7f1')
    (at, _, trigger), = followup.events(0x353f4812)
    assert at == 0 and [integer(trigger[k], 0) for k in (7, 14)] == [153292, 153293]
    # The stun row has no separate timeout. Use the duration of
    # the follow-up action that applies it alongside the heal.
    assert not number(effect(153293, 'S2E93', 65535), 160)
    heal = effect(153292, 'S2E92', 3)
    assert number(heal, 216) == 17
    penalty = slow(153290, 'S2E9')
    falloff = effect(153290, 'S2E9', 7)
    assert not penalty['duration'] and number(falloff, 208) == 2
    penalty.update(duration=number(falloff, 212), interval=number(falloff, 188))
    assert penalty['duration'] == end and end % penalty['interval'] == 0
    loss = effect(153220, 'S2E3', 0)
    assert number(loss, 192) == 8

    scaling = read('61145f75931b1626')
    formulas = {text(p[18]): p for _, _, p in scaling.events(0xf2f2edd2)}
    bindings = {number(p[1], 0): formulas[text(p[7][4:])] for _, _, p in scaling.events(0xa4387dd5)}
    # X is bonus physical attack. X*2 contributes basis points, with
    # no whole-percent threshold between adjacent multiples of 50.
    bonus = bindings[153220]
    assert text(bonus[15]) == 'X*2' and number(bonus[4], 0) == 2
    dagger.update(damage=power(153230, 'S2E4', 0), duration=end, slow=penalty, stun=followup.duration,
                  heal=dict(base=number(heal, 196), growth=number(heal, 272), health=number(heal, 220)),
                  burst=dict(**power(153222, 'S2E31', 0), missing=number(loss, 196), perAttack=2))

    def speed(key, path, kind, increase):
        row = effect(key, path, kind)
        formula = bindings[key]
        assert text(formula[15]) == f'(X-1)*{increase}/14'
        assert number(formula[13], 0) == increase
        assert number(row, 196) == increase and not number(row, 272)
        return dict(base=number(row, 196), increase=increase, levels=14)

    stealth['move'] = speed(153951, 'U1E12', 6, 1500)
    assert speed(153950, 'P1E5', 6, 1500) == stealth['move']
    stealth['attack'] = speed(153900, 'P1E1', 4, 3000)
    stealth['entryBoost'] = number(effect(153951, 'U1E12', 6), 160)
    assert number(effect(153900, 'P1E1', 4), 160) == stealth['exitBoost']
    return dict(split=burst, sling=dagger, strike=rush, stealth=stealth, sources=sources)


def dian_wei():
    stomp = Action('b598cf6e47dc0d3f')
    leap = Action('70a62f37a23d5d17')
    assert stomp.slots == leap.slots[:3] == ['self', 'target', 'bullet']
    for cast, name in ((stomp, 'Spell2'), (leap, 'Spell3')):
        assert {text(p[1]) for _, _, p in cast.events(0x9ff39e9b)} == {name}

    (at, active, hit), = stomp.events(CONTACT)
    (shape_at, _, shape), = stomp.events(SHAPE)
    (spawn_at, life, place), = stomp.events(0xb0bf3fe9)
    assert shape_at == spawn_at == at and life >= active
    assert all(integer(p[0], 0) == 2 for p in (hit, shape, place))
    assert [integer(hit[k], 0) for k in (75, 82, 88, 89)] == [1, 129211, 129200, 129290]
    def cue(action, suffix):
        t, = [t for t, _, p in action.events(EFFECT, selectors=True) if text(p[6]).lower().endswith(suffix)]
        return t

    outburst = dict(contact=at, active=active, radius=integer(shape[11], 0),
                    shock=cue(stomp, 'dianwei_attack02_spell01_02'),
                    fracture=cue(stomp, 'dianwei_attack02_spell01'),
                    recovery=attack_lock(stomp), clip=stomp.duration)

    # The first step uses a signed displacement. Only the second step
    # targets slot 1 with matching near and far stop offsets.
    (start, span, lift), (dash, travel, drop) = leap.events(0xd7ed222f)
    assert start+span < dash and 8 not in lift and drop[8] == bytes([1])
    assert all(integer(p[0], 0) == 0 and integer(p[7], 0) == 1 for p in (lift, drop))
    assert drop[9] == drop[10]
    offset, = unpack_from('<i', drop[9])
    retreat, = unpack_from('<i', lift[9])
    assert offset < 0 and retreat < 0
    # The shape and both contact events have the same dependency on
    # completion of the targeted movement, unlike the absolute FX clock.
    assert leap.tracks[23][0] == 0xd7ed222f
    for index, kind in enumerate((0xb0bf3fe9, SHAPE, CONTACT, CONTACT), 29):
        tag, track = leap.tracks[index]
        assert tag == kind and unpack_from('<IIB', track, 10) == (1, 23, 1)
    (delay, _, box), = leap.events(SHAPE)
    (spawn_at, life, place), _ = leap.events(0xb0bf3fe9)
    contacts = list(leap.events(CONTACT))
    assert len(contacts) == 2 and spawn_at == delay
    assert all(t == delay and d == life and integer(p[75], 0) == 1 for t, d, p in contacts)
    assert all(integer(p[0], 0) == 2 for p in (box, place, contacts[0][2], contacts[1][2]))
    assert [integer(contacts[1][2][k], 0) for k in (88, 89, 90)] == [129300, 129309, 129330]
    lateral, height, forward = unpack_from('<iii', box[2])
    width, _, depth = unpack_from('<iii', box[3])
    assert lateral == height == integer(box[1], 0) == 0
    fury = dict(start=start, lift=span, retreat=-retreat, dash=dash, travel=travel,
                offset=-offset, delay=delay, active=life, width=width, depth=depth,
                forward=forward, impact=cue(leap, 'dianwei_attack03_spell01_02'),
                recovery=attack_lock(leap), clip=leap.duration)
    # The speed buff is a separate, instantaneous action. The two
    # empowered attacks share their damage records and forward offset.
    rush = Action('36ed4fc0247bd24d')
    close = Action('720533f3e001276d')
    charge = Action('f1f1b6a103efa27e')
    assert 129100 in {integer(p[7], 0) for t, _, p in rush.events(0x353f4812, selectors=True) if t == 0}
    assert not any(tag in (0x6c29c8ce, 0x9ff39e9b, CONTACT) for tag, _ in rush.tracks)
    fields = set()
    for swing in (close, charge):
        assert {text(p[1]) for _, _, p in swing.events(0x9ff39e9b)} == {'Spell1'}
        (at, active, hit), = swing.events(CONTACT)
        assert [integer(hit[k], 0) for k in (75, 88, 89)] == [1, 129030, 129031]
        (shape_at, _, shape), = swing.events(SHAPE)
        (spawn_at, life, place), = [event for event in swing.events(0xb0bf3fe9, {33:'targetdir'})
                                    if integer(event[2][0], 0) == 2]
        assert shape_at == spawn_at == at and active == life
        assert integer(shape[0], 0) == integer(hit[0], 0) == 2
        assert cue(swing, 'dianwei_attack01_spell02.prefab') == at
        x, y, forward = unpack_from('<iii', place[26])
        assert x == y == 0
        fields.add((at, active, forward, integer(shape[11], 0)))
    (at, active, forward, radius), = fields
    assert not list(close.events(0xd7ed222f))
    (start, travel, step), = charge.events(0xd7ed222f)
    assert start == 0 and integer(step[7], 0) == 1 and step[8] == bytes([1])
    assert step[9] == step[10]
    offset, = unpack_from('<i', step[9])
    assert offset < 0 and at < travel <= attack_lock(charge)
    cleave = dict(contact=at, active=active, forward=forward, radius=radius,
                  recovery=attack_lock(close), chargeRecovery=attack_lock(charge),
                  travel=travel, offset=-offset, clip=charge.duration)
    from combat_tables import number
    target, skills = target_ranges()
    effect, power, slow, effects = hero_effects('129_DianWei')
    cleave['damage'] = power(129031, 'A4E11', 0)
    outburst.update(damage=power(129200, 'S2E1', 0), slow=slow(129290, 'S2E9'))
    buff = effect(129301, 'U1E2', 33)
    proc = effect(number(buff, 192), 'U1E3', 2)
    assert number(proc, 192) == 6
    fury.update(reach=target(12930, '129_DianWei/skill/U1'), damage=power(129300, 'U1E1', 2),
                slow=slow(129309, 'U1E9'), buff=number(buff, 160), maxHpRate=number(proc, 196))
    return dict(rush=rush.duration, cleave=cleave, outburst=outburst, fury=fury,
                sources=[a.source for a in (rush, close, charge, stomp, leap)]+[skills, effects])


def lu_bu():
    root = 'prefab_characters/prefab_hero/123_lvbu/skill/'
    sources = []

    read = action_reader(sources)

    def launch(key, child):
        a = read(key)
        (at, _, event), = a.events(LAUNCH)
        assert at == 0 and text(event[3]).lower() == root+child
        return a

    def contact(a, effects, slot=2):
        (at, active, hit), = [(t, d, p) for t, d, p in a.events(CONTACT)
                              if 88 in p and integer(p[88], 0) == effects[0]]
        assert integer(hit[0], 0) == slot and integer(hit[75], 0) == 1
        assert tuple(integer(hit[k], 0) for k in (88, 89, 90) if k in hit) == effects
        interval = integer(hit[6], 0)
        assert active <= interval
        return dict(contact=at, active=active, interval=interval)

    def slash(key, effect):
        a = read(key)
        hit = contact(a, (effect,))
        (at, _, p), = a.events(SHAPE)
        assert at == hit['contact'] and list(a.events(WINDUP)) == [(0, at, {})]
        assert tuple(integer(p[k], 0) for k in (0, 1, 25)) == (2, 2, 0)
        (start, lock, _), = a.events(0x83c28ced)
        (unlock, _, _), = a.events(0x0d544a85)
        assert start == 0 and lock == unlock == at+hit['active']
        return dict(**hit, clip=a.duration, recovery=lock, radius=integer(p[21], 0),
                    degrees=integer(p[24], 0))

    launch('6804a1f39a2c0dcd', 's1b0')
    first = slash('fabbb7590894c620', 123100)
    launch('f920093b8bfa7222', 's11b0')
    assert first == slash('6ba6845a59e0a6ea', 123120)

    cast = launch('eb7e5480591dae32', 's2b1')
    a = read('783f7ce00aed9890')
    soul = contact(a, (123290, 123200))
    # Both damage variants grant the same shield to the caster.
    shield_id, = {integer(p[82], 0) for _, _, p in a.events(CONTACT, selectors=True)
                  if 82 in p and integer(p[88], 0) in (123203, 123204)}
    assert shield_id == 123220
    (at, _, p), = a.events(SHAPE)
    (start, length, place), = a.events(0xb0bf3fe9)
    assert at == start == soul['contact'] == 0 and length == soul['active']
    assert all((integer(row[0], 0), integer(row[1], 0)) == (2, 0) for row in (p, place))
    x, y, forward = unpack_from('<iii', place[26])
    width, _, depth = unpack_from('<iii', p[3])
    assert x == y == 0
    soul.update(clip=cast.duration, recovery=attack_lock(cast), forward=forward, width=width, depth=depth)
    def leap(key, follow):
        a = read(key)
        launches = {text(p[3]).lower(): t for t, _, p in a.events(LAUNCH)}
        begin = launches[root+'u1b1']
        assert begin == launches[root+'u1b2']
        swing = launches[root+follow]
        (move, span, motion), = a.events(0xd7ed222f, {25: '_TargetPos'})
        assert {(t, d) for t, d, _ in a.events(WINDUP)} == {(0, move)}
        (start, land, warning), = a.events(0xb0bf3fe9, {9: '_TargetPos'})
        (at, duration, clip), = a.events(0x9ff39e9b, exclude=(12311,))
        assert start == at == 0 and text(clip[1]) == 'Spell3_1' and duration == swing
        (end, _, _), = a.events(0x0d544a85)
        assert end == swing and move+span <= land < swing
        assert [(t, t+d) for t, d, _ in a.events(0x83c28ced)][0] == (land, end)
        return dict(windup=move, travel=span, speed=integer(motion[20], 0), launch=begin,
                    radius=integer(warning[44], 0), landing=land, follow=swing)

    jump = leap('2e4bc17cdc062835', 'u1b0')
    alternate = leap('7f9e8d9bcd0f6d1a', 'u11b0')
    assert jump == alternate

    def circle(a, slot, when):
        (at, _, shape), = a.events(SHAPE)
        assert at == when and integer(shape[0], 0) == slot
        assert integer(shape[11], 0) == jump['radius']

    def field(key, effect):
        a = read(key)
        circle(a, 2, 0)
        (start, length, position), = a.events(0xb0bf3fe9, {9: '_TargetPos'})
        assert start == 0 and integer(position[0], 0) == 2
        (delay, active, hit), = [(t, d, p) for t, d, p in a.events(CONTACT)
                                 if 88 in p and integer(p[88], 0) == effect]
        assert delay+jump['launch'] == jump['landing'] and integer(hit[0], 0) == 2
        assert delay+active <= length
        return active, integer(hit[6], 0)

    launch_active, launch_interval = field('bef1e361ccc2cfba', 123390)
    assert launch_active < launch_interval
    active, interval = field('3d9d63108fe53a22', 123310)
    assert active % interval == 0
    jump.update(active=active, interval=interval)

    def sweep(key, effect):
        a = read(key)
        hit = contact(a, (effect,), slot=4)
        circle(a, 4, hit['contact'])
        # The second clip places the hit volume on the caster, without
        # the target-position binding used by both stationary fields.
        (t, d, position), = a.events(0xb0bf3fe9)
        assert (t, d) == (hit['contact'], hit['active']) and integer(position[0], 0) == 4
        assert integer(position[1], 0) == 0 and unpack_from('<iii', position[26]) == (0, 500, 0)
        (start, length, clip), = a.events(0x9ff39e9b, exclude=(12311,))
        assert start == 0 and text(clip[1]) == 'Spell3_2' and length == a.duration
        # Both casts play an opposite-facing copy just after the first.
        turns = [(t, p) for exclude in ((12311,), (12309, 12311))
                 for t, _, p in a.events(EFFECT, selectors=True, exclude=exclude)
                 if text(p[6]).lower().endswith('/lvbu_attack06_spell03')]
        (first, initial), (second, opposite) = sorted(turns)
        assert first == hit['contact'] and 13 not in initial
        assert tuple(round(x, 6) for x in unpack_from('<ffff', opposite[13])) == (0, 1, 0, 0)
        return dict(**hit, clip=length, echo=second-first)

    spin = sweep('bc6b12f3ce1cec9d', 123300)
    enchanted = sweep('6d6e58d41fe8a716', 123320)
    assert spin == enchanted
    from combat_tables import number
    effect, power, slow, effects = hero_effects('123_LvBu')
    sources.append(effects)
    first.update(damage=power(123100, 'S1E1', 0), enchant=number(effect(123110, 'S1E5', 65535), 160),
                 heal=health_recovery(effect(123150, 'S1E6', 3)))
    shield = effect(shield_id, 'S2E6', 27)
    assert number(shield, 192) == 7 and number(shield, 236) == 1
    soul.update(damage=power(123203, 'S2E2', 0), slow=slow(123290, 'S2E9'),
                shield=dict(**health_shield(shield), limit=number(shield, 112),
                            spend=number(shield, 228), healing=number(shield, 232)))
    defense = effect(123560, 'U1E6', 11)
    jump.update(defense=dict(base=number(defense, 196), growth=number(defense, 272)),
                rim=power(123321, 'U2E1', 0), slow=slow(123391, 'U1E91'))
    spin.update(damage=power(123300, 'U1E1', 0), heal=health_recovery(effect(123160, 'S1E61', 3)))
    assert first['damage'] == power(123120, 'S1E2', 2)
    assert soul['damage'] == power(123204, 'S2E3', 2)
    assert spin['damage'] == power(123320, 'U1E3', 2)
    assert jump['rim'] == power(123322, 'U2E2', 0) == power(123323, 'U2E3', 2) == power(123324, 'U2E4', 2)
    return dict(slash=first, soul=soul, leap=jump, sweep=spin, sources=sources)


def write_asset(output, name, data, check):
    body = ('// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.\n'
            f'export const {name}='+json.dumps(data, indent=2)+'\n')
    if check:
        assert output.read_text() == body, f'Stale {output}'
    else:
        output.write_text(body)


HERO_TABLE = '02cdbf7c50706834'
HERO_EFFECTS = 'cdd4c006bfc378ae'


def hero_skill_stats():
    from combat_tables import TABLES, Table, number
    sources = {}

    def load(key, width):
        raw = (ROOT/key).read_bytes() if Action.archive is None else Action.archive[key]
        sources[key] = hashlib.sha256(raw).hexdigest()
        return Table(raw, width)

    heroes = load(HERO_TABLE, 960).index()
    table = load(*TABLES['skill'])
    skills = table.index()

    # These skill slots place a center on the ground. Do not apply their
    # distances to fixed offsets, skillshots or unit-targeted attacks.
    placements = {
        10530: '105_LianPo/skill/U1', 10620: '106_XiaoQiao/skill/S2',
        11010: '110_YingZheng/skill/S1', 11210: '112_GongShuBan/skill/S1',
        12330: '123_LvBu/skill/U1', 15210: '152_WangZhaoJun/skill/S1',
        15220: '152_WangZhaoJun/skill/S2', 15230: '152_WangZhaoJun/skill/U1',
        16920: '169_HouYi/skill/S2',
    }

    def placement(skill, path):
        row = skills[skill]
        assert table.path(row, 204).endswith('/'+path) and row[288] == 0
        radius, = {number(row, offset) for offset in (236, 240, 244, 248)}
        assert radius > 0
        return radius

    def stats(skill):
        row = skills[skill]
        base = number(row, 192)
        cost, increase, unused, change = unpack_from('<4i', row, 328)
        assert unused == 0 and cost >= 0 and increase >= 0 and change <= 0 < base
        stat = dict(skill=skill, cooldown=base, change=change, cost=cost, increase=increase)
        if skill in placements:
            stat['placement'] = placement(skill, placements[skill])
        return stat

    def ranged_reach(key):
        row = skills[key]
        reach = number(row, 236)
        assert reach == number(row, 244) and reach > 4000
        return reach

    def attributes(row):
        # Ordinary mana has resource type zero. Lian Po's fighting spirit
        # and Devara's Resolve also have capacity fields but no MP bar.
        mana = number(row, 500) == 0
        assert mana == (number(row, 516) > 0)
        base = dict(hp=number(row, 92), regen=number(row, 96), atk=number(row, 104),
                    armor=number(row, 112), resist=number(row, 116),
                    move=number(row, 124)/10, speed=number(row, 132)/100,
                    crit=number(row, 136)/100, critBonus=number(row, 140)/100,
                    mana=number(row, 512) if mana else 0,
                    manaRegen=number(row, 524)/10000 if mana else 0)
        # Keep the fixed-point increments intact through level scaling.
        growth = dict(hp=number(row, 144), regen=number(row, 100), atk=number(row, 148),
                      armor=number(row, 156), resist=number(row, 160), speed=number(row, 128),
                      mana=number(row, 516) if mana else 0,
                      manaRegen=number(row, 528) if mana else 0)
        return dict(base=base, growth=growth)

    # Chance and bonus in basis points. The two exceptional actors
    # corroborate the additive bonus (125% and 150% total damage).
    assert unpack_from('<2I', heroes[116], 136) == (0, 2500)
    assert unpack_from('<2I', heroes[167], 136) == (2000, 5000)
    result, curves, attacks = {}, {}, {}
    for hero in (105, 106, 109, 110, 112, 114, 117, 118, 123, 129, 142, 152, 153,
                 166, 167, 169, 174, 184, 193, 537, 538):
        row = heroes[hero]
        # Slot order comes from the actor. Luban's Shark Cannon is
        # before Air Support. Gao auto-learns Shadow and upgrades Strike.
        ids = [number(row, i) for i in (220, 240, 260)]
        if hero == 153:
            assert ids[2] == 15330 and number(row, 280) == 15331
            ids = ids[:2] + [number(row, 280), ids[2]]
        assert all(key//100 == hero for key in ids)
        result[hero] = [stats(key) for key in ids]
        curves[hero] = attributes(row)
        basic = number(row, 200)
        assert basic == hero*100
        # Actor type is independent of weapon length. The second distance
        # pair also distinguishes melee skill variants with identical 236.
        assert row[81] in (1, 2)
        ranged = row[81] == 2
        reach = ranged_reach(basic) if ranged else number(skills[basic], 244)
        assert 0 < reach <= number(skills[basic], 248)
        attacks[hero] = dict(skill=basic, interval=number(skills[basic], 192), reach=reach, ranged=ranged)
        assert attacks[hero]['interval'] > 0
    # Devara's dash and orb replace 53700 with 53709. The passive and
    # ultimate effects name the normal and Legacy follow-ups separately.
    effects = load(HERO_EFFECTS, 1048)
    rows = effects.index()
    for name, effect, path, skill in (('enhanced', 537703, 'P0E4', 53709),
                                     ('legacy', 537360, 'U1E60', 53705)):
        row = rows[effect]
        assert effects.path(row, 156).endswith('/537_DaSiKong/skill/'+path)
        assert number(row, 184) == 55 and number(row, 196) == skill
        attacks[537][name] = dict(skill=skill, reach=ranged_reach(skill))
    # Wuyan's dash launchers swap 11700 for 11703 (see wuyan).
    # Kaizer's ultimate switches between two three-swing chains.
    for effect, skill in ((193360, 19304), (193370, 19300)):
        assert number(rows[effect], 184) == 55 and number(rows[effect], 196) == skill
        assert len({number(skills[skill+i], 244) for i in range(3)}) == 1
    for hero, name, key in ((117, 'hammer', 11703), (193, 'armored', 19304)):
        reach = number(skills[key], 244)
        assert attacks[hero]['reach'] < reach <= number(skills[key], 248)
        attacks[hero][name] = dict(skill=key, reach=reach)
    # arthur(), wukong() and kaizer() verify the swap events. Read the
    # targeted reach from each replacement attack, not the spell that
    # installs it or the displacement used for an untargeted dash.
    for hero, chain in ((166, (16603,)), (167, (16703, 16704, 16705)), (193, (19303, 19307))):
        reach, = {number(skills[key], 244) for key in chain}
        assert attacks[hero]['reach'] < reach
        for key in chain:
            assert number(skills[key], 236) == reach < number(skills[key], 248)
            assert number(skills[key], 192) == attacks[hero]['interval']
        attacks[hero]['empowered'] = dict(skills=list(chain), reach=reach)
    # A4, A5 and A6 match the three CallActorUseSkillFinish events
    # in ying(). They share a cast mode distinct from the A1–A3 locks.
    forms = []
    for i in range(4, 7):
        key = 53800 + i - 1
        row = skills[key]
        assert table.path(row, 204).endswith(f'/538_YunYing/Skill/A{i}.xml')
        assert row[288:291] == bytes((0, 3, 2))
        aim = number(row, 244)
        assert aim == number(row, 236) == number(row, 240) == number(row, 268)
        forms.append(dict(skill=key, aim=aim))
    attacks[538]['forms'] = forms
    # The second radius follows the first by the same amount through
    # every ordinary melee chain, including the hammer and armor swaps.
    # Check targeted dash attacks as well. Area attacks such as the
    # Rage cleave and Spear Will resolve their own collision shapes.
    melee_keys = [row['skill']+i for row in attacks.values() if not row['ranged'] for i in range(3)]
    melee_keys.extend((10503, 10504, 11403, 11703, 12303, 12304, 12305, 19304, 19305, 19306))
    for row in attacks.values():
        melee_keys.extend(row.get('empowered', {}).get('skills', []))
    lock_extra, = {number(skills[k], 248) - number(skills[k], 244) for k in melee_keys}
    assert 0 < lock_extra < min(number(skills[k], 244) for k in melee_keys)
    # The two ordinary poses before Icicles and the three before Dian
    # Wei's empowered cleave use their own hero's standard period.
    for hero, stage in ((152, 2), (129, 3), (112, 4)):
        basic = attacks[hero]['skill']
        assert all(number(skills[basic+i], 192) == attacks[hero]['interval'] for i in range(stage))
        if hero != 112:  # Luban's three-round channel has a separate action lock.
            attacks[hero].update(replacement=basic+stage, replacementInterval=number(skills[basic+stage], 192))
    # Dian Wei's charged cleave is exactly six 350-unit Rage steps.
    cleave = number(skills[attacks[129]['replacement']], 244)
    assert cleave == attacks[129]['reach'] + 6 * 350
    attacks[129]['replacementReach'] = cleave
    attacks[152]['replacementReach'] = ranged_reach(attacks[152]['replacement'])
    assert [x['skill'] for x in result[112]] == [11210, 11230, 11220]
    assert {v['skill'] for slots in result.values() for v in slots if 'placement' in v} == placements.keys()
    assert result[105][2]['placement'] == placement(10539, '105_LianPo/skill/U1_HOK')
    assert result[123][2]['placement'] == placement(12331, '123_LvBu/skill/U11')
    for key in (12330, 12331):
        assert number(skills[key], 192) == result[123][2]['cooldown'] and not number(skills[key], 340)
    return dict(heroes=result, attributes=curves, attacks=attacks, meleeLockExtra=lock_extra, sources=sources)


def export_combat_tables(check=False):
    def load(key):
        return (ROOT/key).read_bytes() if Action.archive is None else Action.archive[key]
    data = combat_tables(load)
    body = ('// Extracted by tools/skill_actions.py from 12.1.1.10. Growth in basis points.\n'
            'export const combatTables=' + json.dumps(data, separators=(',', ':')) + '\n')
    output = ASSETS/'combat-tables.js'
    if check:
        assert output.read_text() == body, f'Stale {output}'
    else:
        output.write_text(body)


def export_actions(check=False):
    export_combat_tables(check)
    write_asset(ASSETS/'hero-skill-stats.js', 'heroSkillStats', hero_skill_stats(), check)
    write_asset(ASSETS/'ying-actions.js', 'yingActions', ying(), check)
    write_asset(ASSETS/'cai-yan-actions.js', 'caiYanActions', cai_yan(), check)
    write_asset(ASSETS/'garuda-actions.js', 'garudaActions', garuda(), check)
    write_asset(ASSETS/'lian-po-actions.js', 'lianPoActions', lian_po(), check)
    write_asset(ASSETS/'liu-shan-actions.js', 'liuShanActions', liu_shan(), check)
    write_asset(ASSETS/'wuyan-actions.js', 'wuyanActions', wuyan(), check)
    write_asset(ASSETS/'wukong-actions.js', 'wukongActions', wukong(), check)
    write_asset(ASSETS/'spark-action.js', 'sparkAction', spark_action(), check)
    write_asset(ASSETS/'armor-actions.js', 'armorActions', armor_actions(), check)
    write_asset(ASSETS/'roaming-actions.js', 'roamingActions', roaming_actions(), check)
    write_asset(ASSETS/'common-actions.js', 'commonActions', common_actions(), check)
    write_asset(ASSETS/'falcon-actions.js', 'falconGust', falcon_actions(), check)
    write_asset(ASSETS/'river-actions.js', 'riverActions', river_actions(), check)
    write_asset(ASSETS/'camp-actions.js', 'campActions', camp_actions(), check)
    write_asset(ASSETS/'gao-actions.js', 'gaoActions', gao_changgong(), check)
    write_asset(ASSETS/'dian-wei-actions.js', 'dianWeiActions', dian_wei(), check)
    write_asset(ASSETS/'lu-bu-actions.js', 'luBuActions', lu_bu(), check)
    write_asset(ASSETS/'zhaojun-actions.js', 'zhaojunActions', zhaojun(), check)
    write_asset(ASSETS/'kaizer-actions.js', 'kaizerActions', kaizer(), check)
    write_asset(ASSETS/'arthur-actions.js', 'arthurActions', arthur(), check)
    write_asset(ASSETS/'daji-actions.js', 'dajiActions', daji(), check)
    write_asset(ASSETS/'qiao-actions.js', 'qiaoActions', xiao_qiao(), check)
    write_asset(ASSETS/'angela-actions.js', 'angelaActions', angela(), check)
    write_asset(ASSETS/'sun-bin-actions.js', 'sunBinActions', sun_bin(), check)
    write_asset(ASSETS/'devara-actions.js', 'devaraActions', devara(), check)
    write_asset(ASSETS/'ranged-actions.js', 'rangedActions', ranged_actions(), check)
    write_asset(ASSETS/'melee-actions.js', 'meleeActions', melee_actions(), check)
    write_asset(ASSETS/'battlefield-actions.js', 'battlefieldActions', battlefield(), check)
    write_asset(ASSETS/'hou-yi-actions.js', 'houYiActions', hou_yi(), check)
    write_asset(ASSETS/'luban-actions.js', 'lubanActions', luban(), check)
    write_asset(ASSETS/'consort-yu-actions.js', 'consortYuActions', consort_yu(), check)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    if not __debug__:
        parser.error('APK tools require assertions. Disable Python -O and PYTHONOPTIMIZE.')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--apk', type=Path, help='read directly from the supplied Android package')
    args = parser.parse_args()
    if args.apk:
        from zipfile import ZipFile
        from unpack import selected_records
        Action.archive = apk_actions(args.apk, FALCON_FX + COMBAT_TABLES + RIVER_AI + CAMP_AI + (COMBAT_EFFECTS, RIVER_PASSIVES, RIVER_CONSTANTS, HERO_TABLE, HERO_EFFECTS))
        with ZipFile(args.apk) as archive:
            Action.archive.update(selected_records(archive, BATTLE_LANGUAGE, [BATTLE_TEXT]))
    export_actions(args.check)
