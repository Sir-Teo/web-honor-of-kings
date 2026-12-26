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
                blast=integer(blast[21], 0), bands=[row[0] for row in bands])


def hou_yi():
    basic = Action('980e5a3d4aa1fe88')
    triple = Action('9f8ceed32d647461')
    volley = Action('9e47788b8cff92f7')
    paths = 'prefab_characters/prefab_hero/169_houyi/skill/'
    shots = {}
    for action in (basic, triple, volley):
        for at, _, row in action.events(LAUNCH):
            path = text(row[3]).lower()
            assert path.startswith(paths) and path not in shots
            shots[path] = at
    assert set(shots) == {paths+name for name in ('a1b1', 'a4b0', 'a4b1', 'a4b2', 'a4b3')}
    attack_release, = set(shots.values())
    spell = Action('4aad28cfd883b183')
    field = Action('59820797ab9fa604')
    sun = Action('0f72e931bd67af13')
    arrow = Action('1fd05db22dbe7b62')
    alternate = Action('956c6a13670f684c')
    flight = burning_sun(arrow)
    assert burning_sun(alternate) == flight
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
    return dict(attackRelease=attack_release,
                afterglow=dict(release=release(spell, 's2b1'), warning=duration,
                               outer=radii[outer[1]], inner=radii[inner[1]]),
                attackLock=[None, attack_lock(spell), attack_lock(sun)],
                sunRelease=release(sun, 'u1b1'), flight=flight,
                sources=dict(basic=basic.source, triple=triple.source, volley=volley.source,
                             spell=spell.source, field=field.source, sun=sun.source,
                             arrow=arrow.source, alternate=alternate.source))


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
    assert integer(vision[2][88], 0) == 112210
    assert search[:2] == vision[:2] and search[0] == 0 and search[1] <= lifetime
    assert all(integer(p[0], 0) == 2 for _, _, p in (search, vision))
    (delay, _, hit), = bomb.events(CONTACT)
    (_, _, area), = bomb.events(SHAPE)
    assert integer(hit[88], 0) == 112200 and integer(hit[0], 0) == integer(area[0], 0) == 2
    _, shell = bomb.events(0xb0bf3fe9)
    assert shell[0]+shell[1] == delay
    return dict(attackRelease=attack_release, chainWindow=windows[0], barrageWindow=windows[3],
                attackLock=[attack_lock(throw), attack_lock(launcher), attack_lock(cast)],
                strafe=suppressive_fire(suppress, shot),
                grenade=blowfish_grenade(throw, grenade),
                cannon=dict(release=draw, **rocket),
                air=dict(offset=offset, speed=speed, radius=integer(radius[11], 0),
                         duration=search[1], release=shell[0], delay=delay, blast=integer(area[11], 0)),
                sources=dict(**attacks, suppress=suppress.source, shot=shot.source,
                             throw=throw.source, grenade=grenade.source,
                             launcher=launcher.source, missile=missile.source,
                             alternate=alternate.source, cast=cast.source, ship=ship.source, bomb=bomb.source))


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
                retreat=retreat, landing=landing, volleys=tiers, bolts=bolts)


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
    sources.update(single=single.source, double=double.source, oak=oak.source, oakFlight=flight.source, vault=vault.source,
                   volleys=[v.source for v in volleys], flights={k: a.source for k, a in flights.items()})
    return dict(attackRelease=release, passiveStart=passive_start,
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
    assert any(14 in p and integer(p[14], 0) == 537000 for _, _, p in bolt.events(0x353f4812))
    (_, _, shape), = bolt.events(SHAPE)
    assert integer(shape[0], 0) == 2
    # The center is half a depth behind the motion point.
    assert unpack_from('<iii', shape[3])[2] == -2*unpack_from('<iii', shape[5])[2]
    waves = []
    for name, key in [('wave', '73956899c192d016'), ('legacyWave', 'f01ab50c0296c0ef')]:
        action = read(name, key)
        (launch, span, move), = action.events(MOTION)
        assert integer(move[0], 0) == 2
        assert any(t == launch and 88 in p and integer(p[88], 0) == 537005
                   for t, _, p in action.events(CONTACT))
        forward, = {unpack_from('<iii', p[26])[2] for _, _, p in action.events(0xb0bf3fe9, {33:'_TargetDir'})}
        shapes = [(t, *unpack_from('<iii', p[3])) for t, _, p in action.events(SHAPE)]
        depth, = {s[3] for s in shapes}
        waves.append(dict(launch=launch, span=span, speed=integer(move[22], 0), forward=forward,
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
    echo = dict(rise=rise, recovery=end, search=integer(search[4], 0), radius=integer(area[11], 0), legacy=duration)
    comboWindow, = windows
    enhancedWindow, = enhanced
    return dict(attacks=attacks, comboWindow=comboWindow, enhancedWindow=enhancedWindow,
                boltSpeed=integer(motion[22], 0), waves=waves, dash=dashes[0],
                judgment=judgment, echo=echo, sources=sources)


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
            assert any(integer(p[19], 0)//100 == hero for _, _, p in a.events(0xb693893c, selectors=True))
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
        for key in keys:
            a = Action(key)
            sources[group].append(a.source)
            def events(tag):
                return list(a.events(tag, selectors=True))
            hits = events(CONTACT)
            assert any(integer(p[k], 0)//1000 == hero for _, _, p in hits for k in (88, 89) if k in p), key
            assert any(integer(p[19], 0) == hero*100 for _, _, p in events(0xb693893c)), key
            contact, = {at for at, _, _ in hits}
            recovery = max(at+d for at, d, _ in events(0x6c29c8ce))
            assert max(at for at, _, _ in events(0x0d544a85)) == recovery
            assert 0 < contact < recovery <= a.duration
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
        timings[group] = dict(contact=contact, recovery=recovery)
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
        effects = [text(p[8]).split('/')[-1] for _, _, p in tracks(ATTACH)]
        assert effects == ['jianta_xvli_'+side+'_01']+[f'jianta_fly_{side}_0{i}' for i in range(1, 4)]
        hits = list(tracks(0x353f4812))
        assert [integer(p[14], 0) for _, _, p in hits] == [500009 if side == 'A' else 50000, 50001]
        assert [integer(b, 14) for tag, b in a.tracks if tag == 0x353f4812] == [
            i for i, (tag, _) in enumerate(a.tracks) if tag == MOTION]
        paths = list(tracks(MOTION))
        assert len(paths) == 2
        for at, _, p in paths:
            assert integer(p[0], 0) == 2 and integer(p[1], 0) == 1
            tower.add((at, integer(p[22], 0)))
    (charge, speed), = tower
    result = dict(tower=dict(charge=charge, speed=speed))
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

    # Use the animation and its lock. One crossbow action has a longer
    # tail after both have ended. Check paired records independently.
    for name, clip, path, keys in [
        ('archer', 'Atk1', 'soldier/mst_crossbow1/skill/monster_atk_bullet',
         ['fe1b324acc5bdf43', '40a6c063d2f5887e']),
        ('ballista', 'Atk1', 'soldier/mst_truck3/skill/monster_atk_bullet',
         ['0384db2331a4cff0']),
        ('cannon', 'Atk', 'soldier/soldier_truck_red/skilleffect/mst_11_truck_bullet',
         ['a2244417f0749b3a', 'dcac7e2c6e00d215']),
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
            timings.add((duration, at))
        (duration, at), = timings
        result[name] = dict(duration=duration, release=[at])
    for name, hit, effect, keys in [
        ('fireball', 20174, 'huoqiu_red_01', ['7946583ecb1f9063']),
        # The 20160 shot family includes shells. Only this variant
        # attaches the same arrow mesh used by the lane crossbow.
        ('ballistaBolt', 20160, 'xiaobing_jian_fly', ['cbe7f463f95134c3']),
        ('arrow', 10010, 'xiaobing_jian_fly', ['3627d243043ade9a']),
        ('bolt', 10010, 'xiaobing_fly', ['03b9c58371847af7', '006cf1cb5229c1de', 'c3bb6384313685a4',
                                       '8d20f9047f4971ac', 'd5bea0fb27bfd1ee', 'a0bc46e972efe0e4']),
        ('shell', 10014, 'mst_11_truck_bullet', ['2c9804e1befeb24f', '892102b0fb52d110'])]:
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
    assert [(t, text(p[3]).lower()) for t, _, p in launch.events(LAUNCH)] == [
        (0, root+'s1b'+str(i)) for i in range(1, 6)]
    shots = [fireball(read(k)) for k in ('a5b800ab978faeec', '260d81fcd49d9f05', 'a7c05e1a15f0a5a0',
                                         '2056efae521b5b0a', 'a18740cc93c05468')]
    offsets = sorted(side for side, _ in shots)
    assert offsets == [-2000, -1000, 0, 1000, 2000] and all(p == shots[0][1] for _, p in shots)
    barrage = dict(**shots[0][1], offsets=offsets, recovery=lock(launch))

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
        assert integer(drift[22], 0)*duration == integer(drift[16], 0)*1000
        return dict(**box(orb), height=unpack_from('<iii', spawn[26])[1],
                    speed=integer(path[41], 0), distance=integer(path[36], 0),
                    radius=integer(area[11], 0), drift=integer(drift[22], 0),
                    duration=duration, interval=hits[0][2])

    cast = read('358860a2070bc182')
    (release, _, child), = cast.events(LAUNCH)
    assert text(child[3]).lower() == root+'s2b1'
    assert [(t, d) for t, d, _ in cast.events(WINDUP)] == [(0, release)]
    cinders = vortex(read('a6a86f9654e2f1e6'))
    assert cinders == vortex(read('4e11a9d91c8d9fe6'))
    cinders.update(release=release, recovery=lock(cast))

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
    return dict(barrage=barrage, cinders=cinders, beam=brilliance, sources=sources)


def sun_bin():
    # Match the hero paths, not the similarly named CooperationMode actions.
    root = 'prefab_characters/prefab_hero/118_sunbin/skill/'
    sources = []

    read = action_reader(sources)

    def cast(key, child):
        a = read(key)
        (release, _, launch), = a.events(LAUNCH)
        assert text(launch[3]).lower() == root+child
        (time, delay, _), = a.events(WINDUP)
        assert time == 0 and delay == release
        return release

    def projectile(a, slot):
        spawns = {integer(p[0], 0): p for _, _, p in a.events(0xb0bf3fe9)}
        x, height, forward = unpack_from('<iii', spawns[slot][26])
        (at, _, box), = a.events(SHAPE)
        assert x == at == integer(box[1], 0) == 0 and integer(box[0], 0) == slot
        width, _, depth = unpack_from('<iii', box[3])
        offset = unpack_from('<iii', box[2])[2] if 2 in box else 0
        return dict(spawn=forward, height=height, width=width, depth=depth, offset=offset)

    def area(key, expected):
        a = read(key)
        radii = {integer(p[0], 0): integer(p[11], 0) for _, _, p in a.events(SHAPE)}
        hits = [(at, integer(p[88], 0), radii[integer(p[0], 0)]) for at, _, p in a.events(CONTACT)]
        assert [(time, skill) for time, skill, _ in hits] == expected
        radius, = {r for _, _, r in hits}
        return radius

    bomb = dict(release=cast('121b236a60740402', 's1b1'))
    flight = read('136099b2e1e226a3')
    (start, span, motion), = flight.events(MOTION, {3: '_TargetPos'})
    (hit, length, contact), = flight.events(CONTACT)
    assert start == hit == 0 and length == span and integer(contact[88], 0) == 118100
    assert integer(motion[0], 0) == integer(contact[0], 0) == 3
    bomb.update(projectile(flight, 3), distance=integer(motion[16], 0), speed=integer(motion[22], 0))
    (at, delay, _), = flight.events(WINDUP)
    assert at == 0 and delay*bomb['speed'] == bomb['distance']*1000
    bomb['radius'] = area('77c0ef69c5e0e760', [(0, 118140)])
    flux = area('91c4327be35ec467', [(0, 118200)])
    lapse = dict(release=cast('d44c96152640d0fe', 'u1b1'))
    orb = read('d550085ea7e9e28a')
    (start, span, motion), = orb.events(0x65e132b6, {34: '_TargetDir'})
    (_, _, launch), = orb.events(LAUNCH)
    assert text(launch[3]).lower() == root+'u1b2'
    assert integer(motion[0], 0) == integer(launch[37], 0) == 2 and start == 0
    lapse.update(projectile(orb, 2), distance=integer(motion[36], 0), speed=integer(motion[41], 0))
    (at, delay, _), = orb.events(WINDUP)
    assert at == 0 and delay <= lapse['distance']*1000/lapse['speed'] <= span
    lapse['radius'] = area('d6d2678424117f9f', [(0, 118300), (0, 118320), (5000, 118310)])
    return dict(bomb=bomb, fluxRadius=flux, lapse=lapse, sources=sources)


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
    return dict(fan=fan, wind=wind, storm=storm, sources=sources)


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

    charm = dict(**cast(read('8802b87cfa4caa0b'), 2), **projectile(read('9b1e073869251d7a'), True))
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
    hearts = dict(release=at, interval=interval, count=count, radius=integer(area[11], 0),
                  recovery=recovery, clip=clip, **projectile(read('5e8ed1232cf06042'), True))
    return dict(soul=soul, charm=charm, hearts=hearts, sources=sources)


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
    seal.update(limit=limit, launchWindow=active)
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
        assert start == at == 0 and duration == span and integer(strike[88], 0) == 193191
        (_, _, origin), = flight.events(0xb0bf3fe9)
        (_, _, area), = flight.events(SHAPE)
        width, _, depth = unpack_from('<iii', area[3])
        forward = unpack_from('<iii', origin[26])[2]+unpack_from('<iii', area[2])[2]
        (chain,) = {(integer(p[7], 0), integer(p[11], 0), integer(p[12], 0))
                    for _, _, p in bounce.events(0x1ecc5944, selectors=True)}
        (_, lifetime, back), = home.events(MOTION)
        (_, _, reward), = home.events(0x353f4812)
        assert (integer(reward[7], 0), integer(reward[8], 0)) == (193150, 193160)
        return dict(recovery=attack_lock(cast), release=release, speed=integer(motion[22], 0),
                    distance=integer(motion[16], 0), width=width, front=forward+depth//2,
                    bounceSpeed=chain[0], hits=chain[1], radius=chain[2],
                    returnSpeed=integer(back[22], 0), lifetime=lifetime)

    def tempest(key):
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
        return dict(steps=steps, window=integer(buff[3], 0), recovery=attack_lock(cast), cuts=cuts)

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
    assert all(base[k] == v for k, v in armor.items() if k not in ('width', 'front'))
    swing, suit = tempest('bdafbe7a4f32f4fa'), tempest('4c7b22b23e89962b')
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
        return dict(recovery=recovery, transform=hit, radius=integer(blast[11], 0),
                    burnRadius=integer(zone[11], 0), interval=integer(pulse[4], 0))

    return dict(brand=base, tempest=dict(**swing, cuts=cuts), follow=follow(), warrior=warrior(), sources=sources)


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
    return dict(ice=ice, prison=prison, winter=winter, burst=burst, sources=sources)


def camp_actions():
    sources = []

    read = action_reader(sources)

    def animation(a, name):
        (t, duration, p), = a.events(0x9ff39e9b)
        assert text(p[1]).lower() == name.lower() and t == 0 and 0 < duration <= a.duration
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
            attacks.append(dict(duration=a.duration, hit=hit))
        return attacks

    def swipe(key, name, damage):
        a = read(key)
        length = animation(a, name)
        (spawn, lifetime, place), = a.events(0xb0bf3fe9, {33: 'targetdir'})
        (start, _, shape), = a.events(SHAPE)
        (hit, active, contact), = a.events(CONTACT)
        assert start == spawn < hit and hit+active == spawn+lifetime
        assert all(integer(p[0], 0) == 2 for p in (place, shape, contact))
        assert [integer(contact[k], 0) for k in (75, 88)] == [1, damage]
        assert integer(shape[1], 0) == 0
        width, _, depth = unpack_from('<iii', shape[3])
        offset = 0
        for p, i in ((place, 26), (shape, 2)):
            if i in p:
                x, y, z = unpack_from('<iii', p[i])
                assert x == y == 0
                offset += z
        return dict(duration=a.duration, clip=length, aim=spawn, hit=hit, active=active,
                    width=width, depth=depth, forward=offset)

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
        return [dict(duration=a.duration, clip=length, hit=hit, speed=integer(flight[22], 0),
                     lifetime=life, height=y, forward=z)]

    azure = golem('blue', ('63a902d3d1bebe33', 'e02e4f46920c06e4', '316b52be03436a42'), 20660)
    crimson = golem('red', ('4e65239b5c628950', '4de3c374bf802ab4', '1c2773864eaead47'), 20662)
    assert azure == crimson
    bear = [swipe('19d9379a6bfc8d03', 'Atk1', 20610), swipe('ea1faf3a98522bbb', 'Atk2', 20610)]
    cheetah = [swipe('2bddeaa219408bf8', 'Atk1', 20630), swipe('3367d39c013cc9f4', 'Atk3', 20630)]
    spiketail = [swipe('690c33e9db2d9e1d', 'Atk1', 20610)]
    firebeak = [swipe('f59c3bf2c74f5d96', 'Atk1', 20632)]
    lizard = shot('55370bf027b3a0f2', '1dafa39fef9cbbc9', 'lizard/skill/monster_atk_bullet',
                  'poisonlizard_attack_01', 20600)
    # Both ShanHao casts have the same release. The large one retains
    # the bluebird path. Identify the projectiles by their boar FX and
    # damage records, excluding the separate 533 hero summons.
    boar = shot('cb85d4d179f20f18', '03c57f2731c7a0da', 'bluebird/skill/monster_atk_bullet_4.0.xml',
                'PVPMonster_VFX_Boar_Big_Actack_01', 20621)
    piglet = shot('3362582f81617110', 'fbecbb08c96058fc', 'YeZhu_Small/skill/monster_atk_bullet_4.0.xml',
                  'PVPMonster_VFX_Boar_Small_Actack_01', 20622)
    return dict(golem=azure, bear=bear, cheetah=cheetah, spiketail=spiketail,
                firebeak=firebeak, lizard=lizard, boar=boar, piglet=piglet, sources=sources)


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
    return dict(moon=moonslash, cloud=chase, star=starburn,
                sweep=recast(sweep, fan, 3, 538302, 'U11B1'), spin=recast(spin, ring, 2, 538304, 'U12B1'),
                peace=dict(hits=[t for t, _, _ in spins], active=[d for _, d, _ in spins],
                           box=box(peace, 2), recovery=finish(peace, 53803)),
                thrust=dict(hits=[t for t, _, _ in cuts], active=[d for _, d, _ in cuts],
                            box=box(thrust, 2), recovery=finish(thrust, 53804)),
                wildfire=dict(launch=launch, box=box(wave, 2), speed=integer(motion[22], 0),
                              recovery=finish(wildfire, 53805)), sources=[a.source for a in records])


def cai_yan():
    sources = []

    read = action_reader(sources)

    def song(key, name, effects):
        a = read(key)
        (start, duration, pose), = a.events(0x9ff39e9b)
        assert start == 0 and text(pose[1]) == name
        hits = [(t, d, integer(p[0], 0), integer(p[4], 0), integer(p[88], 0))
                for t, d, p in a.events(CONTACT) if 88 in p]
        _, _, slot, interval, _ = hits[0]
        assert hits == [(0, duration, slot, interval, effect) for effect in effects]
        (radius,) = [integer(p[11], 0) for _, _, p in a.events(SHAPE) if integer(p[0], 0) == slot]
        assert duration % interval == 0
        return dict(duration=duration, interval=interval, radius=radius)

    hymn = song('88ec2d007ac9557f', 'Spell1', [184111, 184116])
    tune = song('cafc37ecb80481d3', 'Spell3', [184008, 184310, 184300])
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
    note = dict(release=release, recovery=attack_lock(cast), speed=speed,
                distance=distance, width=width, front=forward+depth//2,
                bounceSpeed=integer(chain[7], 0), repeatLimit=integer(chain[10], 0),
                hits=integer(chain[11], 0), radius=integer(chain[12], 0), lifetime=lifetime)
    return dict(hymn=hymn, tune=tune, note=note, sources=sources)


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
    return dict(gold=gold, blessing=blessing, volley=volley, scatter=scatter, sources=sources)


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
    return dict(ram=burst, magma=magma, tremor=tremor, sources=sources)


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
    return dict(empower=integer(swap[3], 0), slam=slam, claw=claw, spin=spin, sources=sources)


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
    return dict(dash=normal, spinDash=spinning, slam=slam,
                spin=dict(duration=duration, interval=interval, stacks=count, radius=integer(circle[11], 0)), sources=sources)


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
        assert unpack_from('<i', step[9]) == unpack_from('<i', step[10]) == (-600,)
        return dict(travel=travel, contact=at, active=active, move=move, recovery=ready,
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
    return dict(staff=dict(**takes[0], window=window), shroud=shroud,
                advance=advance, slam=slam, sources=sources)


def gao_changgong():
    split = Action('12cc1f6e80f5a2f8')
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
    return dict(split=burst, sling=dagger, strike=rush,
                sources=[a.source for a in (split, sling, blade, strike)])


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
    return dict(rush=rush.duration, cleave=cleave, outburst=outburst, fury=fury,
                sources=[a.source for a in (rush, close, charge, stomp, leap)])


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
    return dict(slash=first, soul=soul, leap=jump, sweep=spin, sources=sources)


def write_asset(output, name, data, check):
    body = ('// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.\n'
            f'export const {name}='+json.dumps(data, indent=2)+'\n')
    if check:
        assert output.read_text() == body, f'Stale {output}'
    else:
        output.write_text(body)


def export_actions(check=False):
    write_asset(ASSETS/'ying-actions.js', 'yingActions', ying(), check)
    write_asset(ASSETS/'cai-yan-actions.js', 'caiYanActions', cai_yan(), check)
    write_asset(ASSETS/'garuda-actions.js', 'garudaActions', garuda(), check)
    write_asset(ASSETS/'lian-po-actions.js', 'lianPoActions', lian_po(), check)
    write_asset(ASSETS/'liu-shan-actions.js', 'liuShanActions', liu_shan(), check)
    write_asset(ASSETS/'wuyan-actions.js', 'wuyanActions', wuyan(), check)
    write_asset(ASSETS/'wukong-actions.js', 'wukongActions', wukong(), check)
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
        Action.archive = apk_actions(args.apk)
    export_actions(args.check)
