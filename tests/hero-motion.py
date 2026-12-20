"""Exercise the targeted APK motion audit against an isolated copy of two clips."""
import json
import sys
import tempfile
from pathlib import Path
from shutil import copyfile

sys.path.insert(0, 'tools')
import hero_motion as motion


def check():
    assets = motion.out
    clips, controllers = motion.catalog()
    refs = motion.linked_clips(537, clips, controllers)
    assigned = json.loads(Path('tools/clips.json').read_bytes())['537']
    assert set(assigned.values()) == set(refs)
    assert all(refs[assigned[name]]['states'] for name in ('Spell1_Rest', 'Spell3_1'))
    actions = {k: assigned[k] for k in ['Idle', 'Rest']}
    refs = {key: refs[key] for key in actions.values()}
    sources = json.loads((assets/'sources.json').read_bytes())
    with tempfile.TemporaryDirectory() as folder:
        dest = Path(folder)
        motion.out = dest
        for name in ('537.json', '537-idle.json', '537-rest.json'):
            copyfile(assets/name, dest/name)
        idle = dest/'537-idle.json'
        rest = dest/'537-rest.json'
        original = idle.stat().st_mtime_ns
        altered = json.loads(rest.read_bytes())
        altered['rate'] = 15
        rest.write_text(json.dumps(altered))
        before = motion.compare(537, actions, refs, sources, False)
        assert before['issues'] == ['537-rest.json differs in rate']
        assert json.loads(rest.read_bytes())['rate'] == 15
        synced = motion.compare(537, actions, refs, sources, True)
        assert synced['updated'] == ['537-rest.json']
        assert idle.stat().st_mtime_ns == original
        assert json.loads(rest.read_bytes()) == json.loads((assets/rest.name).read_bytes())
        after = motion.compare(537, actions, refs, sources, False)
        assert not after['issues'] and not after['unassigned']
        unknown = motion.compare(537, {'Rest': assigned['Spell1']}, refs, sources, True)
        assert unknown['issues'] and not unknown['updated']
        assert json.loads(rest.read_bytes()) == json.loads((assets/rest.name).read_bytes())
    print('Controller links, drift detection, selective repair and rejection of unlinked clips passed')


if __name__ == '__main__':
    check()
