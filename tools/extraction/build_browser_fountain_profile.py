"""Small runtime projection of independently bound fountain source proofs."""
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
if __name__ == '__main__':
    folder = ROOT / 'public/reference/native-combat'
    names = ['fountain-source', 'fountain-amount', 'fountain-timing', 'fountain-range']
    proofs = {name: json.loads((folder / (name + '.json')).read_bytes()) for name in names}
    scene = next(s for s in proofs['fountain-source']['scenes'] if s['sceneKey'] == '1cd66375ce632345')
    areas = []
    for entry in sorted(scene['areas'], key=lambda e: e['component']['data']['TargetActorCamps'][0]):
        data = entry['component']['data']
        center = entry['spatial']['worldPosition']
        assert data['UpdateInterval'] == 250 and data['Radius'] == 6000
        areas.append(dict(camp=data['TargetActorCamps'][0], sourceCfgId=entry['sourceActor']['data']['ConfigID'],
            centerRaw={axis: round(center[axis] * 1000) for axis in ['x', 'y', 'z']}))
    profile = dict(sceneKey=scene['sceneKey'], combineId=90015, intervalMs=250, radiusRaw=6000, queryLimit=40,
        hpPercent=5, magicBasisPoints=500, areas=areas,
        policy='prepared-unshaped-XZ-point;configured-camp-role-filters;Game-unit-order;neutral-heal-energy-setters;no-native-manager-order-claim')
    bindings = [dict(url='/reference/native-combat/' + name + '.json', sha256=sha((folder / (name + '.json')).read_bytes())) for name in names]
    text = '// Generated compact source projection; regenerate with build_browser_fountain_profile.py.\n'
    text += 'export const NATIVE_FOUNTAIN_SOURCE = ' + json.dumps(bindings, indent=2) + ' as const;\n'
    text += 'export const NATIVE_FOUNTAIN_PROFILE = ' + json.dumps(profile, indent=2) + ' as const;\n'
    (ROOT / 'src/native-fountain-profile.ts').write_text(text)
