"""Immediate defense shot prefabs and mobile detail levels from 12.1.1.10."""
from hashlib import sha256

from export import UnityPy, export_args, json, out, package_records
from level_up import gradient_keys
from meteor_storm import read_trail


BOLTS = {
    'S_01': ('84c8028c16068dd0', '4c8657f89eddb9c3'),
    'M_02': ('dd10ac2eef6ccf51', 'd5c1e228e7d3af26'),
    'L_01': ('d43c93b0c626f3ce', '36c01aa964503211'),
    'L_02': ('e3d0cc26d1885138', '999e54e3eb12f053'),
}


def particle(p):
    init = p.InitialModule
    assert p.looping and not p.SizeModule.enabled and not init.startColor.minMaxState
    layer = dict(life=init.startLifetime.scalar, width=[[0, init.startSize.scalar]])
    if p.ColorModule.enabled:
        layer.update(gradient_keys(p))
        emission = p.EmissionModule
        bursts = [(round(b.time, 5), b.countCurve.scalar) for b in emission.m_Bursts]
        assert bursts == [(0, 1), (.1, 1)]
        assert init.maxNumParticles == 2
        layer.update(rate=emission.rateOverTime.scalar, period=round(p.lengthInSec, 5),
                     bursts=[round(b.time, 5) for b in emission.m_Bursts])
    else:
        c = init.startColor.maxColor
        layer.update(color=[[0, c.r, c.g, c.b]], opacity=[[0, c.a]])
    return layer


def layers(data, variant, lod):
    objects = list(UnityPy.load(data).objects)
    nodes = {o.path_id: o.read().m_Name for o in objects if o.type.name == 'GameObject'}
    assert f'jianta_fly_{variant}_LOD{lod}' in nodes.values()
    result = {}
    for obj in objects:
        if obj.type.name == 'TrailRenderer':
            raw = obj.get_raw_data()
            short = len(raw) == 439
            keys = (3, 3) if short or variant.startswith('L') else (3, 4) if variant == 'S_01' else (5, 5)
            result['tip' if short else 'trail'] = read_trail(raw, keys)
        if obj.type.name == 'ParticleSystem':
            p = obj.read()
            name = nodes[p.m_GameObject.m_PathID]
            result['core' if name.startswith('zidan') else 'glow'] = particle(p)
    return result


def station_bolts(apk=None, check=False):
    raw = package_records({'0': {key for pair in BOLTS.values() for key in pair}}, apk)
    art = {}
    for variant, (high, low) in BOLTS.items():
        fx = layers(raw[high], variant, 3)
        eco = layers(raw[low], variant, 4)
        assert len(eco) == 1 and all(fx[k] == v for k, v in eco.items())
        art[variant] = dict(name='jianta_fly_'+variant, eco=next(iter(eco)), **fx)
    sources = {k: sha256(raw[k]).hexdigest() for k in sorted(raw)}
    text = '// Extracted by tools/station_bolts.py from 12.1.1.10. Seconds and map units.\n'
    text += 'export const stationArt=' + json.dumps(art, indent=2, allow_nan=False) + '\n'
    text += 'export const stationSources=' + json.dumps(sources, separators=(',', ':')) + '\n'
    module = out/'station-bolts.js'
    if check:
        assert module.read_text() == text, str(module)
    else:
        module.write_text(text)


if __name__ == '__main__':
    args = export_args(__doc__)
    station_bolts(args.apk, args.check)
