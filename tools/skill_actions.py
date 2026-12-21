"""Read combat event timelines from unpacked 12.1.1.10 AGE actions.

Run python3 tools/skill_actions.py --check after unpacking the APK.
Only read event layouts used below. Alternate skin and conditional tracks
can contain additional selectors before the event list.
"""
import argparse
import hashlib
import json
from pathlib import Path
from struct import unpack_from

ROOT = Path('.work/raw/0')
OUTPUT = Path('web/assets/hou-yi-actions.js')
LAUNCH = 0x6da996a2
WINDUP = 0x273e4a99
SHAPE = 0x991b51c6
CONTACT = 0x0e8c0442
EFFECT = 0x66a7cf0d


def integer(data, offset):
    return unpack_from('<I', data, offset)[0]


def text(data):
    assert integer(data, 0) == len(data)-4
    return data[4:].decode('utf-8')


class Action:
    def __init__(self, key):
        raw = (ROOT/key).read_bytes()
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
            size = {0x72f31961: 12, 0x7a7225b8: 4}[integer(raw, offset)]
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

    def events(self, kind):
        for tag, track in self.tracks:
            if tag != kind or track[0] != 0:
                continue
            assert integer(track, 1) == 1
            # Some effects have separate copies for each side.
            offset = 14+5*integer(track, 10)
            count = integer(track, offset)
            offset += 4
            for _ in range(count):
                at, duration, fields = unpack_from('<III', track, offset)
                offset += 12
                values = {}
                for _ in range(fields):
                    key, size = unpack_from('<BI', track, offset)
                    offset += 5
                    assert track[offset] == 0 and key not in values
                    values[key] = track[offset+1:offset+size]
                    offset += size
                yield at, duration, values
            assert offset == len(track)


def release(cast, suffix):
    (at, _, launch), = cast.events(LAUNCH)
    assert text(launch[3]).lower() == 'prefab_characters/prefab_hero/169_houyi/skill/'+suffix
    (start, length, _), = cast.events(WINDUP)
    assert start == 0 and length == at
    return at


def hou_yi():
    spell = Action('4aad28cfd883b183')
    field = Action('59820797ab9fa604')
    sun = Action('0f72e931bd67af13')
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
    return dict(afterglow=dict(release=release(spell, 's2b1'), warning=duration,
                               outer=radii[outer[1]], inner=radii[inner[1]]),
                sunRelease=release(sun, 'u1b1'),
                sources=dict(spell=spell.source, field=field.source, sun=sun.source))


def export_actions(check=False):
    data = hou_yi()
    body = ('// Extracted by tools/skill_actions.py from 12.1.1.10. Milliseconds and thousandths of a map unit.\n'
            'export const houYiActions='+json.dumps(data, indent=2)+'\n')
    if check:
        assert OUTPUT.read_text() == body, f'Stale {OUTPUT}'
    else:
        OUTPUT.write_text(body)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    export_actions(parser.parse_args().check)
