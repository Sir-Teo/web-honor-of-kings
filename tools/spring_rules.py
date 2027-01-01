"""Read PVP_16 fountain recovery and Home Guard from the 12.1.1.10 APK."""
from hashlib import sha256
from struct import unpack_from

from apk_fields import fields
from combat_tables import Table, number
from defense_stats import SCENE, SCHEMA
from export import UnityPy, export_args, json, out, package_records
from skill_actions import Action, COMBAT_EFFECTS
from unpack import values


FILTER = 'dea83f190c41194b'
CONDITION, GRANT = 0x3f71199a, 0xb3b63503


def triggers(raw):
    schema = {key: bytes(blob) for key, blob in values(raw[SCHEMA])}
    objects = {o.path_id: o for o in UnityPy.load(raw[SCENE]).objects}
    rules = {}
    for obj in objects.values():
        if obj.type.name != 'GameObject':
            continue
        go = obj.read()
        if not go.m_Name.startswith(('Trigger_HPbuff_', 'Trigger_Speedbuff_')):
            continue
        _, kind, side = go.m_Name.split('_')
        camp = ['Blue', 'Red'].index(side)+1
        component, = (objects[c.component.path_id] for c in go.m_Component
                      if objects[c.component.path_id].type.name == 'MonoBehaviour')
        rule = fields(component, schema)
        assert rule['TargetActorCamps'] == [camp] and rule['IgnoreDeathActor']
        assert rule['TargetActorTypes'] == ([0, 1] if kind == 'HPbuff' else [0])
        assert rule['Radius'] == 6000 and rule['UpdateInterval'] == 250
        action, = rule['TriggerActions']
        assert action['TriggerType'] == 2 and action['bEnable'] and action['bTakeOnSrc']
        rules[kind, side] = action['UpdateUniqueId']
    assert len(rules) == 4
    for kind in ('HPbuff', 'Speedbuff'):
        assert rules[kind, 'Blue'] == rules[kind, 'Red']
    return rules['HPbuff', 'Blue'], rules['Speedbuff', 'Blue']


def spring_rules(apk=None, check=False):
    raw = package_records({'0': {SCENE, SCHEMA, COMBAT_EFFECTS, FILTER}}, apk)
    table = Table(raw[COMBAT_EFFECTS], 1048)
    effects = table.index()
    heal_id, filter_id = triggers(raw)
    heal = effects[heal_id]
    assert table.path(heal, 156).endswith('/Spring/HealInstant') and not number(heal, 160)
    percent = number(heal, 196)
    for start, kind, scale in [(184, 3, 1), (360, 58, 100), (536, 77, 100)]:
        assert unpack_from('<4I', heal, start) == (kind, 0, 1, percent*scale)

    gate = effects[filter_id]
    action = Action(FILTER, raw[FILTER])
    assert table.path(gate, 156).endswith('/HasteE1_5%_Filter')
    assert action.duration == number(gate, 160)
    conditions = {}
    tests = action.events(CONDITION)
    grants = action.events(GRANT)
    stages, rates = [], set()
    end = 0
    for i, (tag, track) in enumerate(action.tracks):
        if tag == CONDITION:
            at, _, test = next(tests)
            assert not at and test[11] == bytes([1])
            conditions[i] = number(test[13], 0), number(test[12], 0)
            continue
        assert tag == GRANT
        at, _, grant = next(grants)
        assert not at and number(grant[1], 0) == 1
        count, effect = unpack_from('<II', grant[12])
        assert count == 1
        limits = {}
        for j in range(number(track, 10)):
            parent, enabled = unpack_from('<IB', track, 14+5*j)
            assert enabled == 1
            op, value = conditions[parent]
            assert op in (2, 4) and op not in limits
            limits[op] = value
        start = limits.get(4, 0)
        assert start == end
        end = limits.get(2)
        suffix = ('_'+str(start//60000) if start else '') + ('_'+str(end//60000) if start and end else '')
        row = effects[effect]
        assert table.path(row, 156).endswith('/commonresource/HasteE1_5%'+suffix)
        assert unpack_from('<3I', row, 184) == (6, 500, 1)
        duration = number(row, 160)
        assert unpack_from('<2I', row, 208) == (2, duration)
        rates.add(number(row, 196))
        stages.append(dict(start=start, duration=duration))
    assert len(stages) == 4 and end is None
    rate, = rates
    data = dict(recovery=percent, speed=rate, stages=stages)
    sources = {k: sha256(raw[k]).hexdigest() for k in sorted(raw)}
    text = '// Extracted by tools/spring_rules.py. Percent recovery, speed in ten-thousandths and times in ms.\n'
    text += 'export const springRules=' + json.dumps(data, indent=2) + '\n'
    text += 'export const springSources=' + json.dumps(sources, separators=(',', ':')) + '\n'
    module = out/'spring-rules.js'
    if check:
        assert module.read_text() == text, str(module)
    else:
        module.write_text(text)


if __name__ == '__main__':
    args = export_args(__doc__)
    spring_rules(args.apk, args.check)
