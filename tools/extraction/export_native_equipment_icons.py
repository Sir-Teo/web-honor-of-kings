#!/usr/bin/env python3
"""Export full64 equipment prefab -> SpriteRenderer -> Sprite -> Texture chains."""
import argparse,gc,hashlib,json,struct
from pathlib import Path
import UnityPy
from UnityPy.export.Texture2DConverter import parse_image_data
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,hash_bytes,browser_safe
from qtsk_db import Database
p=argparse.ArgumentParser();p.add_argument('reference',type=Path);p.add_argument('profile',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
v=a.reference/'volume-0';current=a.reference/'volume-0-current';a.output.mkdir(parents=True,exist_ok=True)
profile=json.loads(a.profile.read_text());enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={};textures={}
def sha(raw):return hashlib.sha256(raw).hexdigest()
def file(key):
    primary=v/(key+'.bin');return primary if primary.exists()else current/(key+'.bin')
def load(key):
    if key not in cache:
        if len(cache)>64:cache.clear();gc.collect()
        env=UnityPy.load(str(file(key)));attach_packaged_type_trees(env,trees);cache[key]=next(iter(env.files.values()))
    return cache[key]
def source(key,obj):return {'fileKey':key,'pathId':str(obj.path_id),'sha256':sha(file(key).read_bytes()),'type':obj.type.name}
def resolve(key,ref):
    assert ref['m_PathID'];asset=load(key);target=guid_key(asset.externals[ref['m_FileID']-1].guid)if ref['m_FileID']else key
    return target,load(target).objects[int(ref['m_PathID'])]
registry={r.key:bytes(r.value)for r in Database(v/'d9a717596b9b9855.bin').records()}
icons=[];errors=[]
names={r['sourceIconName']for r in profile['rows']if r['sourceIconName']}
for name in sorted(names):
    logical=profile['iconPrefix']+name;canonical='HOK/Common/'+logical;hashed=hash_bytes(canonical.lower().encode())
    try:
        value=registry[bytes.fromhex(hashed)];assert len(value)==16
        key=value[:8].hex();pid=struct.unpack_from('<q',value,8)[0];go=load(key).objects[pid];assert go.type.name=='GameObject';gd=go.read_typetree();assert gd['m_Name']==name
        renderers=[]
        for comp in gd['m_Component']:
            ck,co=resolve(key,comp['component'])
            if co.type.name=='SpriteRenderer':renderers.append((ck,co))
        assert len(renderers)==1;rk,ro=renderers[0];rd=ro.read_typetree();sk,so=resolve(rk,rd['m_Sprite']);assert so.type.name=='Sprite';sd=so.read_typetree();tk,to=resolve(sk,sd['m_RD']['texture']);assert to.type.name=='Texture2D';td=to.read_typetree()
        texture_id=tk+':'+str(to.path_id)
        if texture_id not in textures:
            stream=td['m_StreamData'];streamkey=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode())if stream['path']else None
            raw=file(streamkey).read_bytes()if streamkey else td['image data'];start=stream['offset']if streamkey else 0;size=stream['size']if streamkey else len(raw);assert 0<=start<start+size<=len(raw)
            image=parse_image_data(raw[start:start+size],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True)
            filename=tk+'-'+str(to.path_id)+'.png';image.save(a.output/filename)
            textures[texture_id]={'source':source(tk,to),'name':td['m_Name'],'width':image.width,'height':image.height,
                'url':'/assets/native/equipment-icons/'+filename,'pngSha256':sha((a.output/filename).read_bytes()),
                'stream':{'fileKey':streamkey,'fileSha256':sha(raw),'offset':start,'size':size,'payloadSha256':sha(raw[start:start+size]),'format':td['m_TextureFormat']}}
        rect=sd['m_RD']['textureRect'];tex=textures[texture_id]
        icons.append({'name':name,'equipmentIds':[r['id']for r in profile['rows']if r['sourceIconName']==name],
            'logicalPath':logical,'canonicalPath':canonical,'fullRegistryKey':hashed,'registryValueHex':value.hex(),
            'gameObject':source(key,go),'renderer':source(rk,ro),'spritePPtr':rd['m_Sprite'],'sprite':source(sk,so),
            'spriteName':sd['m_Name'],'textureId':texture_id,'textureRect':rect,
            'pngRect':{'x':rect['x'],'y':tex['height']-rect['y']-rect['height'],'width':rect['width'],'height':rect['height']},
            'settingsRaw':sd['m_RD']['settingsRaw'],'rendererColor':rd['m_Color'],'rendererFlipX':rd['m_FlipX'],'rendererFlipY':rd['m_FlipY'],
            'alphaTexturePPtr':sd['m_RD']['alphaTexture'],'pivot':sd['m_Pivot'],'border':sd['m_Border']})
    except Exception as error:
        errors.append({'name':name,'canonicalPath':canonical,'fullRegistryKey':hashed,'error':str(error),'errorType':type(error).__name__})
report={'schemaVersion':1,'authority':'Native equipment path getter + HOK/Common resource scope + exact full64 registry GO/SpriteRenderer/Sprite/Texture links',
    'apkVersion':'12.1.1.6','profilePath':str(a.profile),'profileSha256':sha(a.profile.read_bytes()),
    'registrySha256':sha((v/'d9a717596b9b9855.bin').read_bytes()),'normalIconNames':len(names),'icons':icons,'textures':textures,'unresolved':errors,
    'limits':['Normal base icon resources only; bag-special/dynamic/runtime overrides remain separately selected.',
              'PNG exports the exact complete linked Texture2D; source sprite rectangle/packing/color/flip metadata is retained. No arbitrary crop or replacement artwork.',
              'Packed rotation, sprite mesh clipping, material/shader and separate alpha texture behavior must be honored before claiming exact rendering.',
              'Missing linked resources fail closed and remain in unresolved; no named-texture fallback.']}
(a.output/'manifest.json').write_text(json.dumps(browser_safe(report),indent=2,ensure_ascii=False)+'\n')
print(json.dumps({'names':len(names),'icons':len(icons),'textures':len(textures),'unresolved':len(errors)}))
