#!/usr/bin/env python3
"""Export the selected impact's own recovered Additive material/texture."""
from pathlib import Path
import argparse
import hashlib
import io
import json

ROOT = Path(__file__).resolve().parents[2]
sha = lambda raw: hashlib.sha256(raw).hexdigest()


def export(reference):
    import UnityPy
    from UnityPy.export.Texture2DConverter import parse_image_data
    from inventory_unity_volume import enable_volume_variant, load_packaged_type_trees, attach_packaged_type_trees
    from export_native_heroes import hash_bytes
    volume = reference / 'volume-0'
    proof_path = ROOT / 'public/reference/native-equipment/sparkforged-impact.json'
    proof_raw = proof_path.read_bytes()
    proof = json.loads(proof_raw)
    visual_path = ROOT / proof['assets']['proof']['path']
    assert sha(visual_path.read_bytes()) == proof['assets']['proof']['sha256']
    assets = json.loads(visual_path.read_bytes())['assets']
    material_id = '09b7ea23fb5bd229:4579119006663583952'
    texture_id = '183a693b0a5d5e1d:812159291947694009'
    material, texture = assets['materials'][material_id], assets['textures'][texture_id]
    shader_proof_path = ROOT / 'public/reference/native-projectiles/angela-s3-material.json'
    shader_proof = json.loads(shader_proof_path.read_bytes())
    assert assets['sourceShaderIdentity'] == shader_proof['shaderSource']
    assert material['shader'] == dict(fileKey=assets['sourceShaderIdentity']['key'], pathId=assets['sourceShaderIdentity']['pathId'])
    assert material['data']['m_ValidKeywords'] == material['data']['m_InvalidKeywords'] == []
    assert any(e['source'] == material_id and e['property'] == 'm_TexEnvs._MainTex' and e['target'] == texture_id for e in assets['edges'])
    for key in [material['fileKey'], texture['fileKey'], assets['sourceShaderIdentity']['key']]:
        expected = assets['sourceFiles'].get(key, assets['sourceShaderIdentity'])['sha256']
        assert sha((volume / (key + '.bin')).read_bytes()) == expected
    shader_pass = next(p for p in shader_proof['passes'] if p['subshaderIndex'] == 0 and p['passIndex'] == 0)
    program = next(p for p in shader_pass['programs'] if p['blobIndex'] == 8)
    assert program['keywords'] == ['_DUMMY'] and program['parameterBlobIndex'] == 0
    program_bytes = (ROOT / 'public' / program['codeUrl'].lstrip('/')).read_bytes()
    assert sha(program_bytes) == program['codeSha256'] == '41338573af0c13d0550d85086bbb3802cbe336cd3038a7956a30b0f300417e24'
    enable_volume_variant()
    trees = load_packaged_type_trees(volume / '7e9a5d098c1ae3fa.bin')
    env = UnityPy.load(str(volume / (texture['fileKey'] + '.bin')))
    attach_packaged_type_trees(env, trees)
    td = next(iter(env.files.values())).objects[int(texture['pathId'])].read_typetree()
    for field in ['m_Name', 'm_Width', 'm_Height', 'm_TextureFormat', 'm_MipCount', 'm_ColorSpace', 'm_TextureSettings', 'm_StreamData']:
        assert td[field] == texture['data'][field]
    assert [td[k] for k in ['m_Width', 'm_Height', 'm_TextureFormat', 'm_MipCount', 'm_ColorSpace']] == [128, 128, 47, 1, 1]
    stream = texture['stream']
    stream_key = hash_bytes(('/' + td['m_StreamData']['path'].replace('\\', '/').lower()).encode())
    assert stream_key == stream['fileKey'] == '1a64ad9e88c1056e'
    stream_raw = (volume / (stream_key + '.bin')).read_bytes()
    assert sha(stream_raw) == stream['sha256']
    offset, size = int(stream['offset']), int(stream['size'])
    assert 0 <= offset < offset + size <= len(stream_raw) and size == 16384
    payload = stream_raw[offset:offset + size]
    assert sha(payload) == stream['extentSha256']
    image = parse_image_data(payload, 128, 128, 47, (2022, 3, 0, 0), 13, None, True)
    buffer = io.BytesIO(); image.save(buffer, format='PNG'); png = buffer.getvalue()
    saved = material['data']['m_SavedProperties']
    uniforms = {**dict(saved['m_Floats']), **{key: [value[c] for c in 'rgba'] for key, value in saved['m_Colors']}}
    main = next(value for key, value in saved['m_TexEnvs'] if key == '_MainTex')
    uniforms['_MainTex_ST'] = [main['m_Scale']['x'], main['m_Scale']['y'], main['m_Offset']['x'], main['m_Offset']['y']]
    assert uniforms['_ZTestMode'] == 8 and uniforms['_TintColor'] == [.501960813999176] * 4
    state = shader_pass['state']; blend = state['rtBlend0']
    value = lambda row: uniforms[row['name']] if row['name'] in uniforms else row['val']
    render_state = dict(sourceRenderQueue=3000, blendRGB=[value(blend[k]) for k in ['srcBlend', 'destBlend']],
                        blendAlpha=[value(blend[k]) for k in ['srcBlendAlpha', 'destBlendAlpha']],
                        blendOp=value(blend['blendOp']), blendOpAlpha=value(blend['blendOpAlpha']),
                        cull=value(state['culling']), zWrite=value(state['zWrite']), zTest=value(state['zTest']), colorMask=value(blend['colMask']))
    assert render_state['blendRGB'] == render_state['blendAlpha'] == [5, 1] and render_state['colorMask'] == 14
    prefix = '/assets/native/effects/sparkforged-impact/'
    png_name = '183a693b0a5d5e1d-812159291947694009.png'
    # The immutable program already ships for the beam. Reuse that exact file.
    program_url = '/assets/native/effects/sparkforged/programs/7f734b51cd46c2a5-9-blob8.glsl'
    assert sha((ROOT / 'public' / program_url.lstrip('/')).read_bytes()) == sha(program_bytes)
    profile = dict(materialSource=dict(name=material['data']['m_Name'], identity=material_id),
                   variant=dict(blobIndex=8, keywords=['_DUMMY'], programUrl=program_url, programSha256=sha(program_bytes)),
                   texture=dict(identity=texture_id, url=prefix + png_name, sha256=sha(png), width=128, height=128,
                                stream=stream, sampler=td['m_TextureSettings'], sourceColorSpaceRaw=td['m_ColorSpace']),
                   savedUniforms=uniforms, renderState=render_state,
                   proof=dict(url='/reference/native-equipment/sparkforged-impact.json', sha256=sha(proof_raw)))
    manifest = dict(schemaVersion=1, sourceVersion='12.1.1.6', material=profile,
                    dependencies=dict(shaderProof=dict(path=str(shader_proof_path.relative_to(ROOT)), sha256=sha(shader_proof_path.read_bytes()))),
                    files=[dict(url=prefix + png_name, bytes=len(png), sha256=sha(png))],
                    limits=['Own impact texture/material with the same authenticated Additive program as the beam.',
                            'Fixed noTint/noCutoff/noLinear program choice; no current native LOD/keyword/renderer/GPU observation.',
                            'Source encoded-RGB and opaque-default/no-alpha-storage presentation contract; source RGB mask14 remains explicit.'])
    outputs = {png_name: png, 'manifest.json': (json.dumps(manifest, indent=2) + '\n').encode()}
    output = ROOT / 'public/assets/native/effects/sparkforged-impact'
    written = []
    for name, raw in outputs.items():
        target = output / name
        if target.exists() and target.read_bytes() == raw:
            continue
        target.parent.mkdir(parents=True, exist_ok=True); target.write_bytes(raw); written.append(name)
    return dict(manifest=str(output / 'manifest.json'), manifestSha256=sha(outputs['manifest.json']), pngBytes=len(png), written=written)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--reference', type=Path, default=ROOT.parent / 'hok-reference')
    print(json.dumps(export(parser.parse_args().reference)))
