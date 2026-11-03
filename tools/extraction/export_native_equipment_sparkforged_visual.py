#!/usr/bin/env python3
"""Export the exact Sparkforged beam texture and selected shared shader.

Inspector groundwork only. No impact simulation, game integration, current LOD
selection or native GPU claim. Identical outputs are left untouched.
"""
from pathlib import Path
import argparse
import hashlib
import io
import json
import sys

ROOT = Path(__file__).resolve().parents[2]
sha = lambda value: hashlib.sha256(value).hexdigest()


def export(reference: Path) -> dict:
    sys.path.insert(0, str(ROOT / 'tools/extraction'))
    import UnityPy
    from UnityPy.export.Texture2DConverter import parse_image_data
    from inventory_unity_volume import enable_volume_variant, load_packaged_type_trees, attach_packaged_type_trees
    from export_native_heroes import hash_bytes

    volume = reference / 'volume-0'
    proof_path = ROOT / 'public/reference/native-equipment/sparkforged-visual.json'
    shader_proof_path = ROOT / 'public/reference/native-projectiles/angela-s3-material.json'
    proof_raw, shader_proof_raw = proof_path.read_bytes(), shader_proof_path.read_bytes()
    proof, shader_proof = json.loads(proof_raw), json.loads(shader_proof_raw)
    assets = proof['assets']
    assert proof['sourceVersion'] == assets['sourceVersion'] == shader_proof['sourceVersion'] == '12.1.1.6'
    material_identity = '455ab97777f336af:9091000639536932322'
    texture_identity = 'd796fac7e57c413d:8703212771753656162'
    material = assets['materials'][material_identity]
    texture = assets['textures'][texture_identity]
    source_shader = assets['sourceShaderIdentity']
    assert source_shader == shader_proof['shaderSource']
    assert source_shader == dict(key='7f734b51cd46c2a5',pathId='8043390017854118909',
                                 sha256='df8c18c57eb741e6e368a76d2b75b7c91971509544adf3cac0ebe4d23393459a',
                                 name='S_Game_Effects/Additive')
    assert sha((volume / (source_shader['key'] + '.bin')).read_bytes()) == source_shader['sha256']
    assert material['shader'] == dict(fileKey=source_shader['key'], pathId=source_shader['pathId'])
    assert material['data']['m_ValidKeywords'] == [] and material['data']['m_InvalidKeywords'] == []
    assert any(e['source']==material_identity and e['property']=='m_Shader' and e['target']==source_shader['key']+':'+source_shader['pathId'] for e in assets['edges'])
    assert any(e['source']==material_identity and e['property']=='m_TexEnvs._MainTex' and e['target']==texture_identity for e in assets['edges'])
    for file_key in [material['fileKey'],texture['fileKey']]:
        assert sha((volume / (file_key+'.bin')).read_bytes()) == assets['sourceFiles'][file_key]['sha256']

    # Only shader-pass/program identity is shared with the existing S3 decode.
    # Its material properties and textures are never used for Sparkforged.
    original_pass = next(p for p in shader_proof['passes'] if p['subshaderIndex']==0 and p['passIndex']==0)
    selected = [p for p in original_pass['programs'] if p['blobIndex']==8]
    assert {p['stage']for p in selected} == {'progVertex'}  # GLES combined VERTEX/FRAGMENT record
    assert all(p['keywords']==['_DUMMY'] and p['parameterBlobIndex']==0 for p in selected)
    code_sha = '41338573af0c13d0550d85086bbb3802cbe336cd3038a7956a30b0f300417e24'
    assert all(p['codeSha256']==code_sha for p in selected)
    record = shader_proof['records'][8]
    assert record['blobIndex']==8 and record['keywords']==['_DUMMY'] and record['codeSha256']==code_sha
    program_source = ROOT / 'public' / selected[0]['codeUrl'].lstrip('/')
    program_bytes = program_source.read_bytes()
    assert sha(program_bytes)==code_sha and b'#ifdef VERTEX' in program_bytes and b'#ifdef FRAGMENT' in program_bytes

    # Decode the own texture from its original object and authenticated stream.
    enable_volume_variant()
    trees = load_packaged_type_trees(volume / '7e9a5d098c1ae3fa.bin')
    texture_file = UnityPy.load(str(volume / (texture['fileKey']+'.bin')))
    attach_packaged_type_trees(texture_file,trees)
    texture_object = next(iter(texture_file.files.values())).objects[int(texture['pathId'])]
    td = texture_object.read_typetree()
    for field in ['m_Name','m_Width','m_Height','m_TextureFormat','m_MipCount','m_ColorSpace','m_TextureSettings','m_StreamData']:
        assert td[field] == texture['data'][field]
    assert [td[k]for k in ['m_Width','m_Height','m_TextureFormat','m_MipCount','m_ColorSpace']] == [256,256,47,1,1]
    stream = texture['stream']; stream_key = hash_bytes(('/'+td['m_StreamData']['path'].replace('\\','/').lower()).encode())
    assert stream_key == stream['fileKey'] == 'e978839d9b6b3bf5'
    stream_bytes = (volume / (stream_key+'.bin')).read_bytes()
    assert sha(stream_bytes)==stream['sha256']
    offset, size = int(stream['offset']), int(stream['size'])
    assert 0<=offset<offset+size<=len(stream_bytes)
    payload=stream_bytes[offset:offset+size]
    assert sha(payload)==stream['extentSha256'] and size==65536
    image=parse_image_data(payload,256,256,47,(2022,3,0,0),13,None,True)
    png=io.BytesIO();image.save(png,format='PNG');png_bytes=png.getvalue()

    output=ROOT / 'public/assets/native/effects/sparkforged'
    prefix='/assets/native/effects/sparkforged/'
    program_name='programs/7f734b51cd46c2a5-9-blob8.glsl'
    png_name='d796fac7e57c413d-8703212771753656162.png'
    saved=material['data']['m_SavedProperties']
    uniforms={**dict(saved['m_Floats']),**{k:[v[c]for c in 'rgba']for k,v in saved['m_Colors']}}
    main_env=next(v for k,v in saved['m_TexEnvs']if k=='_MainTex')
    uniforms['_MainTex_ST']=[main_env['m_Scale']['x'],main_env['m_Scale']['y'],main_env['m_Offset']['x'],main_env['m_Offset']['y']]
    assert uniforms['_ZTestMode']==4 and uniforms['_TintColor']==[.5,.5,.5,1.] and uniforms['_CullMode']==0
    state=original_pass['state'];rt=state['rtBlend0']
    def state_value(value):
        return uniforms[value['name']] if value['name'] in uniforms else value['val']
    render_state=dict(sourceRenderQueue=3000,blendRGB=[state_value(rt[k])for k in ['srcBlend','destBlend']],
                      blendAlpha=[state_value(rt[k])for k in ['srcBlendAlpha','destBlendAlpha']],
                      blendOp=state_value(rt['blendOp']),blendOpAlpha=state_value(rt['blendOpAlpha']),
                      cull=state_value(state['culling']),zWrite=state_value(state['zWrite']),zTest=state_value(state['zTest']),
                      colorMask=state_value(rt['colMask']),stencil=dict(comparison=state_value(state['stencilOp']['comp']),
                      reference=state_value(state['stencilRef']),readMask=state_value(state['stencilReadMask']),
                      writeMask=state_value(state['stencilWriteMask']),operations=[state_value(state['stencilOp'][k])for k in ['pass','fail','zFail']]))
    assert render_state['blendRGB']==render_state['blendAlpha']==[5,1] and render_state['colorMask']==14
    assert material['data']['m_CustomRenderQueue']==-1
    assert dict(original_pass['tags']['tags'])['QUEUE']=='Transparent'
    beam_prefabs=[p for p in assets['prefabs']if p['join']['kind']=='beam']
    renderers=[]
    for prefab in beam_prefabs:
        renderer=next(o for o in prefab['objects']if o['type']=='LineRenderer')
        assert any(e['source']==renderer['identity']and e['target']==material_identity for e in assets['edges'])
        renderers.append(dict(identity=renderer['identity'],prefab=prefab['join'],data=renderer['data']))
    source_material=dict(identity=material_identity,fileKey=material['fileKey'],pathId=material['pathId'],
                         name=material['data']['m_Name'],fileSha256=assets['sourceFiles'][material['fileKey']]['sha256'])
    manifest=dict(schemaVersion=1,sourceVersion='12.1.1.6',authority='Original E3 beam full64 registry/PPtr/material/texture graph and identical authenticated Additive shader program; inspection-only conditional variant.',
                  dependencies=[dict(url='/reference/native-equipment/sparkforged-visual.json',sha256=sha(proof_raw)),
                                dict(url='/reference/native-projectiles/angela-s3-material.json',sha256=sha(shader_proof_raw))],
                  scope=dict(beamOnly=True,impactSimulation=False,gameIntegration=False,currentRuntimeLod=None,retainedLods=['_LOD3','_LOD4'],
                             excludedGlobalKeywords=['_CUTOFF_ON','_SGAME_VFX_LINEAR_COLOR_SPACE'],excludedMaterialKeywords=['_TINTCOLOR_ON']),
                  materialSource=source_material,sourceShaderIdentity=source_shader,
                  variant=dict(subshaderIndex=0,passIndex=0,blobIndex=8,parameterBlobIndex=0,keywords=['_DUMMY'],
                               programUrl=prefix+program_name,programSha256=code_sha,reusedDecodedSource=dict(url=selected[0]['codeUrl'],sha256=code_sha),recordSha256=record['sha256'],originalStageReferences=selected),
                  texture=dict(identity=texture_identity,sourceFileKey=texture['fileKey'],sourcePathId=texture['pathId'],
                               sourceSha256=assets['sourceFiles'][texture['fileKey']]['sha256'],sourceFormatRaw=47,stream=stream,
                               url=prefix+png_name,sha256=sha(png_bytes),width=256,height=256,
                               flip='UnityPy native decode vertical flip; same parse_image_data(..., True) convention as export_angela_s1_visual.py',
                               sampler=td['m_TextureSettings'],mipCount=td['m_MipCount'],sourceColorSpaceRaw=td['m_ColorSpace'],
                               colorContract='Explicit native-encoded-rgb input; decoded PNG alone is not native GPU color-space observation.'),
                  savedUniforms=uniforms,renderState=render_state,shaderPassTags=original_pass['tags'],
                  requiredCallerGlobals=['_Time','_UVTime'],vertexInputs=dict(position='Explicit native line prepared xyz',nativeParticleUV='Native TEXCOORD0 xyzw',nativeParticleColor='Native packed line COLOR0 RGBA'),
                  renderers=renderers,nativeReferences=dict(proofUrl='/reference/native-equipment/sparkforged-visual.json',proofSha256=sha(proof_raw),
                  geometrySection='line',atlasSection='sprite',atlas=dict(tiling=[2,3],frameCount=6,fps=16,delaySeconds=proof['sprite']['asset']['selectedFields']['m_fDelayTime'],uvFixtures=proof['sprite']['uvFixtures'])),
                  presentationContract=shader_proof['presentationContract'],
                  files=[dict(url=prefix+png_name,bytes=len(png_bytes),sha256=sha(png_bytes)),dict(url=prefix+program_name,bytes=len(program_bytes),sha256=code_sha)],
                  limits=['Inspector assets only; no current native LOD, global keyword selection, active renderer or GPU parity claimed.',
                          'Own Sparkforged material/texture identities and saved uniforms are used. Only identical source shader/program and pass state are reused.',
                          'Native beam endpoint transport, geometry and atlas controls are separate source-proof sections; no scene binding or game beam created.',
                          'Impact particles/materials and disabled E2 particle are excluded from delivery.',
                          'Source RGB-only color mask requires explicit opaque-default/no-alpha-storage contract; RGBA/offscreen presentation needs a separate mask implementation.'])
    manifest['material']={key:manifest[key]for key in['materialSource','variant','texture','savedUniforms','renderState','requiredCallerGlobals','vertexInputs']}
    manifest['material']['proof']=dict(url='/reference/native-equipment/sparkforged-visual.json',sha256=sha(proof_raw))
    manifest['material']['scope']='Explicit Sparkforged beam source material and selected noTint/noCutoff/noLinear Additive program; inspector only.'
    outputs={png_name:png_bytes,program_name:program_bytes,'manifest.json':(json.dumps(manifest,indent=2)+'\n').encode()}
    written=[]
    for name,content in outputs.items():
        target=output/name
        if target.exists()and target.read_bytes()==content:continue
        target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(content);written.append(name)
    return dict(manifest=str(output/'manifest.json'),manifestSha256=sha(outputs['manifest.json']),written=written,files=len(outputs),pngBytes=len(png_bytes),programBytes=len(program_bytes))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--reference',type=Path,default=ROOT.parent/'hok-reference')
    print(json.dumps(export(parser.parse_args().reference)))
