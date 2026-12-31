"""Trace the 12.1.1.10 hero prefabs and compare their clips with browser assets."""
import argparse
import hashlib
import json
from pathlib import Path

from motion import actor_stop_frame
from export import UnityPy, clip_data, decode, heroes, out, prefabs, rig, root

# The high-detail Wukong model comes from a double. His ordinary Animator
# belongs to the LOD4 battle prefab. Devara's two poses use dash prefabs.
motion_prefabs = {
    167: ['61acb3941367e7d1',prefabs[167],'1b1441aa294c1754'],
    537: [prefabs[537], '44ce37c7561418e5', '7c55d3e5ae071164'],
}


def catalog():
    clips, controllers = {}, {}
    with open('.work/index') as f:
        for kind, name, path, ident, *_ in map(json.loads, f):
            if kind not in (74, 91) or not path.startswith('0/'):
                continue
            mapping = clips if kind == 74 else controllers
            pid = int(ident)
            if pid in mapping:
                raise ValueError(f'Ambiguous object {pid} in {path}')
            mapping[pid] = dict(name=name, key=path[2:])
    if not controllers:
        raise ValueError('Rebuild .work/index with tools/catalog.py to include AnimatorController records')
    return clips, controllers


def states(anim):
    """Preserve state speeds and distinguish timed exits from conditional triggers."""
    names = dict(anim.m_TOS)
    for machine in anim.m_Controller.m_StateMachineArray:
        states = [s.data for s in machine.data.m_StateConstantArray]
        def label(i):
            return names.get(states[i].m_NameID, str(i)) if i < len(states) else str(i)
        for i, state in enumerate(states):
            exits = []
            for link in state.m_TransitionConstantArray:
                tr = link.data
                trigger = [dict(parameter=names.get(p.data.m_EventID, str(p.data.m_EventID)),
                                mode=p.data.m_ConditionMode, threshold=p.data.m_EventThreshold)
                           for p in tr.m_ConditionConstantArray]
                exits.append(dict(to=label(tr.m_DestinationState), conditions=trigger,
                                  exitTime=tr.m_ExitTime if tr.m_HasExitTime else None,
                                  blend=tr.m_TransitionDuration, seconds=tr.m_HasFixedDuration,
                                  offset=tr.m_TransitionOffset))
            indices = {n.data.m_ClipID for tree in state.m_BlendTreeConstantArray
                       for n in tree.data.m_NodeArray if n.data.m_ClipID != 0xffffffff}
            for index in sorted(indices):
                yield anim.m_AnimationClips[index].path_id, dict(
                    state=label(i), speed=state.m_Speed, loop=state.m_Loop, exits=exits)


def linked_clips(hero, clips, controllers):
    links = {}
    for key in motion_prefabs.get(hero, [prefabs[hero]]):
        objects = {o.path_id: o for o in UnityPy.load((root/key).read_bytes()).objects}
        for obj in objects.values():
            if obj.type.name not in ('Animation', 'Animator'):
                continue
            # The double's Animation plays its bones. The parent Animator
            # drives the two materials and particle systems separately.
            if hero==167 and key!='61acb3941367e7d1' and obj.type.name=='Animator':
                continue
            component = obj.read(check_read=False)
            # The other Animator on each dash prefab drives the particle
            # emitter "ani". Only the Mid child carries a hero skeleton.
            if hero == 537 and key != prefabs[hero]:
                owner = objects[component.m_GameObject.path_id].read(check_read=False)
                if owner.m_Name != '53700_Difanluo_Mid':
                    continue
            controller = None
            if obj.type.name == 'Animation':
                refs = [component.m_Animation, *component.m_Animations]
            else:
                pid = component.m_Controller.path_id
                if not pid:
                    continue
                controller = controllers[pid]
                blob = (root/controller['key']).read_bytes()
                record, = [o for o in UnityPy.load(blob).objects
                           if o.type.name == 'AnimatorController' and o.path_id == pid]
                anim = record.read(check_read=False)
                refs = anim.m_AnimationClips
            for ref in refs:
                if not ref.path_id:
                    continue
                clip = clips[ref.path_id]
                links[clip['key']] = dict(clip, pathID=str(ref.path_id), prefab=key,
                                          controller=controller, states=[])
            if controller:
                for ident, state in states(anim):
                    if ident:
                        links[clips[ident]['key']]['states'].append(state)
    return links


def record(key, data):
    return dict(key=key, sha256=hashlib.sha256(data).hexdigest())


def movement_pairs(anim, clips, include_loops=False):
    """Read the stationary and moving leaves of simple MoveState trees."""
    names = dict(anim.m_TOS)
    for machine in anim.m_Controller.m_StateMachineArray:
        for ref in machine.data.m_StateConstantArray:
            state = ref.data
            if not include_loops and (state.m_Loop or state.m_Speed != 1):
                continue
            for tree in state.m_BlendTreeConstantArray:
                nodes = [n.data for n in tree.data.m_NodeArray]
                if not nodes or names.get(nodes[0].m_BlendEventID) != 'MoveState':
                    continue
                parent = nodes[0]
                if parent.m_Blend1dData.data.m_ChildThresholdArray != [0, 1]:
                    continue
                leaves = [nodes[i] for i in parent.m_ChildIndices]
                if len(leaves) != 2 or any(n.m_ChildIndices or n.m_ClipID == 0xffffffff for n in leaves):
                    continue
                pair = [clips[anim.m_AnimationClips[n.m_ClipID].path_id]['name'] for n in leaves]
                if pair[0] != pair[1]:
                    yield names[state.m_NameID], pair


def spear_directions(anim, clips):
    """Resolve Ying's nested SpellX/SpellY tree, preserving the controller's axes."""
    names = dict(anim.m_TOS)
    directions = {}
    for machine in anim.m_Controller.m_StateMachineArray:
        for ref in machine.data.m_StateConstantArray:
            for tree in ref.data.m_BlendTreeConstantArray:
                nodes = [n.data for n in tree.data.m_NodeArray]
                for node in nodes:
                    if names.get(node.m_BlendEventID) != 'SpellX' or names.get(node.m_BlendEventYID) != 'SpellY':
                        continue
                    assert node.m_BlendType == 1 and node.m_ClipID == 0xffffffff
                    positions = node.m_Blend2dData.data.m_ChildPositionArray
                    for pos, i in zip(positions, node.m_ChildIndices, strict=True):
                        assert abs(pos.x) + abs(pos.y) == 1 and pos.x * pos.y == 0
                        axis = ('x' if pos.x else 'y') + ('+' if pos.x + pos.y > 0 else '-')
                        clip = anim.m_AnimationClips[nodes[i].m_ClipID]
                        directions[axis] = clips[clip.path_id]['name']
    assert set(directions) == {'x+', 'x-', 'y+', 'y-'} and len(set(directions.values())) == 4
    return directions


def cloud_stride(anim, clips, entries):
    pairs = dict(movement_pairs(anim, clips, include_loops=True))
    assert pairs['Spell2_Run01'] == ['Idle01', 'Spell2_Run01']
    assert pairs['Blend Tree'] == ['Idle01', 'Spell2']
    assert pairs['Spell2_1'] == ['Idle01', 'Spell2_1']
    def moving(state):
        leaf, = [entry for pid, entry in entries
                 if entry['state'] == state and clips[pid]['name'] == pairs[state][1]]
        return leaf
    intro, loop, finish = map(moving, ('Spell2_Run01', 'Blend Tree', 'Spell2_1'))
    assert not intro['loop'] and loop['loop'] and not finish['loop']
    assert intro['speed'] == finish['speed'] == 1
    exit_to_loop, = [t for t in intro['exits'] if t['to'] == 'Blend Tree' and not t['conditions']]
    assert exit_to_loop['offset'] == exit_to_loop['blend'] == 0
    blend, = {round(t['blend'], 6) for _, state in entries if state['state'] in ('Run', 'Run01')
              for t in state['exits'] if t['to'] == 'Spell2_Run01' and t['seconds']}
    return dict(idle=pairs['Blend Tree'][0], intro=pairs['Spell2_Run01'][1], loop=pairs['Blend Tree'][1],
                finish=pairs['Spell2_1'][1], exit=exit_to_loop['exitTime'], blend=blend, rate=round(loop['speed'], 6))


def spear_run_offsets(entries, clips):
    """Entry points when Run interrupts an already-playing standing strike."""
    offsets = {}
    for name in ('Atk1', 'Atk2', 'Atk3'):
        running = name + '_Run'
        states_by_name = {}
        for key in (name, running):
            (pid, state), = [(pid, state) for pid, state in entries if state['state'] == key]
            assert clips[pid]['name'] == key and not state['loop'] and state['speed'] == 1
            states_by_name[key] = state
        link, = [t for t in states_by_name[name]['exits'] if t['to'] == running]
        assert link['conditions'] == [dict(parameter='Run', mode=1, threshold=0)]
        assert link['exitTime'] is None and link['blend'] == 0 and 0 < link['offset'] < 1
        offsets[name] = round(link['offset'], 6)
    return offsets


def controller_timing(source, clips, controllers):
    """Read locomotion exits and the two-clip movement branches used during casts."""
    values, pairs, thunder = {}, {}, []
    for hero, transitions in [(110, [('Run', 'Run_Rest')]),
                              (166, []),
                              (537, [('Idle', 'Idle_Rest'), ('Idle_Rest', 'Idle')]), ('legacy', []),
                              (538, [('Run_Idle','Idle01'), ('Idle01_Up','Idle'), ('Run_Rest','Run')])]:
        blob = (root/prefabs[hero]).read_bytes()
        animator, = [o.read(check_read=False) for o in UnityPy.load(blob).objects if o.type.name == 'Animator']
        ident = animator.m_Controller.path_id
        data = source(f'{hero}-controller', controllers[ident]['key'])
        obj, = [o for o in UnityPy.load(data).objects if o.path_id == ident]
        anim = obj.read(check_read=False)
        entries = list(states(anim))
        if hero == 538:
            directions = spear_directions(anim, clips)
            stride = cloud_stride(anim, clips, entries)
            offsets = spear_run_offsets(entries, clips)
            release, = [entry for pid,entry in entries
                        if entry['state']=='Spell2_2' and pid==4415555739285236243]
            assert not release['loop'] and release['speed']>0
            cloud_speed=round(release['speed'],6)
            runs = {}
            for name in ('Run', 'Run01'):
                (pid, state), = [(pid, state) for pid, state in entries if state['state'] == name]
                assert clips[pid]['name'] == name and state['loop'] and state['speed'] > 0
                runs[name] = round(state['speed'], 6)
        if hero in (537, 'legacy'):
            rates = []
            for i in range(1, 9):
                name = f'Atk{i}'
                (pid, state), = [(pid, state) for pid, state in entries if state['state'] == name]
                assert clips[pid]['name'] == name and not state['loop'] and state['speed'] > 0
                rates.append(round(state['speed'], 6))
            thunder.append(rates)
            if hero == 'legacy':
                continue
        # Ying uses directional blends and a timed charge loop.
        branches = {} if hero == 538 else dict(movement_pairs(anim, clips))
        if branches:
            pairs[hero] = branches
        for origin, dest in transitions:
            link, = [t for _, state in entries if state['state'] == origin and state['speed'] == 1
                     for t in state['exits'] if t['to'] == dest and not t['conditions']
                     and t['exitTime'] is not None and t['seconds']]
            assert link['offset'] == 0
            values[f'{hero}-{origin}'] = dict(cycles=link['exitTime'], blend=link['blend'])
    return ''.join(f'export const {key}=' + json.dumps(value, separators=(',', ':'))+'\n'
                   for key, value in [('restTiming', values), ('movingCasts', pairs), ('spearDirections', directions), ('spearRunRates', runs),
                                      ('spearRunOffsets', offsets), ('cloudSpeed',cloud_speed), ('cloudStride',stride), ('thunderRates', thunder)])


def actor_frames():
    """Read Unity stop times separately from the compressed sample count."""
    ends = {}
    for actor, actions in json.loads(Path('tools/clips.json').read_bytes()).items():
        hero = int(actor) if actor.isdigit() else actor
        ends[actor] = {}
        for action, key in actions.items():
            data = clip_data(hero, action, (root/key).read_bytes())
            ends[actor][action.lower()] = actor_stop_frame(data)
    lines = ['// Last playable frame from tools/hero_motion.py, inclusive.','export const actorFrames={']
    for actor, actions in ends.items():
        lines.append('  '+json.dumps(actor)+':'+json.dumps(actions,separators=(',',':'))+',')
    return '\n'.join(lines+['}', ''])


def export_timing(source):
    (out/'actor-frames.js').write_text(actor_frames())
    clips, controllers = catalog()
    (out/'hero-transitions.js').write_text(controller_timing(source, clips, controllers))


def compare(hero, actions, refs, sources, sync):
    source = prefabs[hero]
    blob = (root/source).read_bytes()
    nodes, _ = rig(blob)
    model = json.loads((out/f'{hero}.json').read_bytes())
    if sources.get(f'{hero}-rig') != record(source, blob) or model['nodes'] != nodes:
        raise ValueError(f'{hero} rig differs from the source. Re-export the model first.')
    skin = {key for part in model['parts'] for key in part['bones']}
    unused = [ref for key, ref in refs.items() if key not in actions.values()]
    problems, changed, result = [], [], {}
    for name, key in actions.items():
        file = f'{hero}-{name.lower()}.json'
        if key not in refs:
            problems.append(f'{file} is not referenced by the hero prefabs')
            continue
        ref = refs[key]
        raw = (root/key).read_bytes()
        meta = record(key, raw)
        binding = {}
        data = clip_data(hero,name,raw)
        last = actor_stop_frame(data)
        clip = decode(data, nodes, audit=binding)
        target = out/file
        frames, rate = len(clip['rows']), clip['rate']
        inherited = sorted(nodes[k]['name'] for k in skin - {k for k, _ in clip['tracks']})
        result[name] = dict(ref, **binding, rate=rate, frames=frames, lastFrame=last, duration=last/rate,
                            tracks=len(clip['tracks']), skinWithoutTracks=inherited, sha256=meta['sha256'])
        try:
            previous = json.loads(target.read_bytes())
        except (FileNotFoundError, json.JSONDecodeError):
            previous = None
        if previous == clip and sources.get(file) == meta:
            continue
        if not sync:
            mismatch = 'missing or unreadable' if not previous else ', '.join(
                k for k in ('rate', 'tracks', 'rows') if previous.get(k) != clip[k]) or 'source metadata'
            problems.append(f'{file} differs in {mismatch}')
            continue
        if previous != clip:
            target.write_text(json.dumps(clip, separators=(',', ':'), allow_nan=False))
        sources[file] = meta
        changed.append(file)
    if hero == 110:
        # The browser's volley clock depends on these states and frame counts.
        # Conditional event times come from gameplay, not the controller.
        for action, state, frames, loop in [
            ('Spell3_1', 'Spell3_ready', 27, False),
            ('Spell3_2', 'Spell3_loop', 38, True),
            ('Spell3_3', 'Spell3_end', 42, False),
            ('Spell3_4', 'Spell3_4_1', 64, False)
        ]:
            variants = [action, action+'_Run'] if action in ('Spell3_3', 'Spell3_4') else [action]
            for name in variants:
                clip = result.get(name, {})
                matches = [s for s in clip.get('states', []) if s['state'] == state]
                if (clip.get('rate') != 30 or clip.get('frames') != frames or len(matches) != 1
                        or matches[0]['loop'] != loop or matches[0]['speed'] != 1):
                    problems.append(f'Garuda {name} differs from the Wings of Judgment playback clock')
    return dict(rig=source, actions=result, unassigned=unused, issues=problems, updated=changed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hero', type=int, choices=sorted(heroes), help='Only compare this hero and its forms')
    parser.add_argument('--sync', action='store_true', help='Refresh changed linked clips and source hashes')
    args = parser.parse_args()
    selected = [args.hero] if args.hero else sorted(heroes)
    if 537 in selected:
        selected.append('legacy')
    clips, controllers = catalog()
    actions = json.loads(Path('tools/clips.json').read_bytes())
    source_file = out/'sources.json'
    sources = json.loads(source_file.read_bytes())
    report = {}
    for hero in selected:
        refs = linked_clips(hero, clips, controllers)
        report[hero] = compare(hero, actions[str(hero)], refs, sources, args.sync)
    timing_issues = []
    if args.hero is None:
        target = out/'actor-frames.js'
        ends = actor_frames()
        if args.sync:
            target.write_text(ends)
        elif not target.exists() or target.read_text() != ends:
            timing_issues.append('Actor playback limits differ from APK stop times')
    if args.hero in (None, 110, 166, 537, 538):
        def controller_source(name, key):
            data = (root/key).read_bytes()
            if args.sync:
                sources[name] = record(key, data)
            elif sources.get(name) != record(key, data):
                timing_issues.append(f'{name} source mismatch')
            return data
        timing = controller_timing(controller_source, clips, controllers)
        target = out/'hero-transitions.js'
        if not target.exists() or target.read_text() != timing:
            if args.sync:
                target.write_text(timing)
            else:
                timing_issues.append('Animation exits or movement branches differ from the controller')
    if args.sync and sources != json.loads(source_file.read_bytes()):
        source_file.write_text(json.dumps(sources, indent=2)+'\n')
    path = Path('.work/hero-motion'+(f'-{args.hero}' if args.hero else '')+'.json')
    path.write_text(json.dumps(report, indent=2, allow_nan=False)+'\n')
    actions = [a for r in report.values() for a in r['actions'].values()]
    issues = timing_issues + [problem for r in report.values() for problem in r['issues']]
    unused = [ref for r in report.values() for ref in r['unassigned']]
    updates = [file for r in report.values() for file in r['updated']]
    print(f'{len(report)} rigs, {len(actions)} clips, {sum(a["frames"] for a in actions)} samples, '
          f'{sum(a["unbound"] for a in actions)} unbound tracks, {len(unused)} unassigned clips')
    print(f'{len(updates)} updated, {len(issues)} discrepancies. Report at {path}')
    for ref in unused:
        print(f'Unassigned {ref["name"]} ({ref["key"]}) from {ref["prefab"]}')
    for issue in issues:
        print(issue)
    if issues or unused:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
