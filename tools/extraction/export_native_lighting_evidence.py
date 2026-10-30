#!/usr/bin/env python3
"""Export retained project color space, exact artist DOM lighting and code evidence."""
import hashlib,json,sqlite3,struct
from pathlib import Path
import UnityPy
from UnityPy.helpers import TypeTreeHelper as H
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from elftools.elf.elffile import ELFFile
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');recovered=ref/'recovered';folder=root/'public/reference/native-lighting';folder.mkdir(exist_ok=True,parents=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def f32(n):return struct.unpack('<f',struct.pack('<f',n))[0]
metadata=recovered/'global-metadata-o0.dat';b=metadata.read_bytes();so,sl=struct.unpack_from('<II',b,24);to,tl=struct.unpack_from('<II',b,160);fo,fl=struct.unpack_from('<II',b,96);fd,fs=struct.unpack_from('<II',b,64);do,ds=struct.unpack_from('<II',b,72)
def st(i):p=so+i;return b[p:b.index(0,p)].decode()
def uint(p):
 n=b[p];p+=1
 if n<128:return n,p
 if n<192:return ((n&63)<<8)|b[p],p+1
 if n<224:return((n&31)<<24)|(b[p]<<16)|(b[p+1]<<8)|b[p+2],p+3
 if n==240:return struct.unpack_from('<I',b,p)[0],p+4
 if n==254:return 0xfffffffe,p
 if n==255:return 0xffffffff,p
 raise ValueError(n)
defaults={fi:di for fi,ti,di in(struct.unpack_from('<iii',b,p)for p in range(fd,fd+fs,12))if di>=0};enums=[]
for i in range(tl//88):
 r=struct.unpack_from('<8I8i8H2I',b,to+i*88)
 if st(r[0])not in ['ColorSpace','TextureColorSpace']:continue
 fields=[]
 for fi in range(r[8],r[8]+r[18]):
  if fi not in defaults:continue
  ni,ti,tok=struct.unpack_from('<IiI',b,fo+fi*12);p=do+defaults[fi];n,end=uint(p);fields.append({'name':st(ni),'value':-(n>>1)-1 if n&1 else n>>1,'metadataOffset':p,'encodedHex':b[p:end].hex()})
 enums.append({'typeDefinitionIndex':i,'name':st(r[0]),'namespace':st(r[1]),'fields':fields})
manager=ref/'package/globalgamemanagers';e=UnityPy.load(str(manager));player=[];graphics={}
for o in e.objects:
 if o.type.name=='PlayerSettings':
  o.reset();start=o.reader.Position;config=H.TypeTreeConfig(as_dict=True,assetsfile=o.assets_file)
  for n in o._get_typetree_node(None).m_Children:
   pos=o.reader.Position;value=H.read_value(n,o.reader,config);end=o.reader.Position;player.append({'name':n.m_Name,'value':value,'fileOffset':pos,'objectOffset':pos-start,'byteLength':end-pos,'rawHex':manager.read_bytes()[pos:end].hex()})
   if n.m_Name=='m_ActiveColorSpace':break
  assert next(r['value']for r in player if r['name']=='productName')=='Honor of Kings';assert player[-1]['value']==0
 if o.type.name=='GraphicsSettings':
  d=o.read_typetree();graphics={k:d[k]for k in ['m_LightsUseLinearIntensity','m_LightsUseColorTemperature','m_CustomRenderPipeline']}
dompath=recovered/'artist-dom-decoded.json';dom=json.loads(dompath.read_text());payload=Path(dom['input']).read_bytes();assert hashlib.sha256(payload).hexdigest()==dom['sha256'];components=[]
def decode(n):
 attrs=n['attributes'];a=attrs.get('V');typ=attrs.get('Type',{}).get('utf8');record={'name':n['nodeName'],'type':typ,'nodeOffset':n['offset'],'nodeSize':n['size']}
 if a:
  raw=bytes.fromhex(a['rawHex']);assert payload[a['byteOffset']:a['byteOffset']+a['length']]==raw;record['valueSource']={k:a[k]for k in ['rawHex','byteOffset','length']}
  if typ=='UnityEngine.Color':
   nums=list(struct.unpack('<'+'i'*(len(raw)//4),raw));record['rawInt32']=nums;record['value']=[f32(f32(n)*struct.unpack('<f',bytes.fromhex('6f12833a'))[0])for n in nums];record['decode']='signed int32 components multiplied by float32 bits0x3a83126f (.001), source ColorSerializer chain verified for Color'
  elif'utf8'in a:
   text=a['utf8'];record['sourceText']=text;record['value']=True if text=='True'else False if text=='False'else float(text)if typ in ['System.Single','System.Double']else int(text)if typ in ['System.Int32','System.UInt32']else text
  else:record['value']=None
 elif'NULL'in attrs:record['value']=None;record['isNull']=True
 if n['children']:record['children']=[decode(c)for c in n['children']]
 return record
lightTransform=None

def walk(n,path=()):
 global lightTransform
 name=n['attributes'].get('ON',{}).get('utf8');path=path+((name,)if name else())
 if name=='Directional Light':lightTransform=next(c for c in n['children']if c['nodeName']=='T')
 if n['attributes'].get('Type',{}).get('utf8')in ['CustomLighting','LightmapApplierHigh']:
  components.append({'path':'/'.join(path),'type':n['attributes']['Type']['utf8'],'nodeOffset':n['offset'],'nodeSize':n['size'],'fields':[decode(c)for c in n['children']]})
 for c in n['children']:walk(c,path)
walk(dom['root']);lighting=next(c for c in components if c['type']=='CustomLighting');values={f['name']:f.get('value')for f in lighting['fields']}
rawFields=struct.unpack('<118i',(recovered/'custom-lighting-field-offsets.bin').read_bytes());r=struct.unpack_from('<8I8i8H2I',b,to+51181*88);offsets=[{'metadataFieldIndex':r[8]+i,'name':st(struct.unpack_from('<I',b,fo+(r[8]+i)*12)[0]),'offset':v}for i,v in enumerate(rawFields)]
texts=[];lo,ll=struct.unpack_from('<II',b,8);ld,lds=struct.unpack_from('<II',b,16)
for index,x in enumerate(struct.unpack('<QQQQ',(recovered/'custom-lighting-global-literal-slots.bin').read_bytes())):
 assert x>>29==5;li=(x&0x1fffffff)>>1;length,pos=struct.unpack_from('<II',b,lo+li*8);texts.append({'slotRva':hex(0xf2f3fe8+index*8),'encodedUsage':hex(x),'literalIndex':li,'value':b[ld+pos:ld+pos+length].decode()})
ilpath=recovered/'libil2cpp-valid.so';il=ilpath.read_bytes()
with ilpath.open('rb')as f:segs=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);code=[]
for name,addr,size in [('ColorSerializer.Deserialize',0xc40f9fc,0xe4),('ColorFromBytesWrapper',0xc43cc70,0x3c),('ColorFromBytes',0xc43cba8,0x8c),('ScaledInt32ToFloat',0xc43ade8,0x34),('QuaternionScalarFromBytes',0xc43d258,0x34),('ColorScalarMultiply',0x4602bd0,20),('CustomLighting.SetHeroLighting',0xc28e6a4,0x10c),('CustomLighting.SetLighting.direction',0xc28bce0,0x50)]:
 s=next(s for s in segs if s['p_vaddr']<=addr<addr+size<=s['p_vaddr']+s['p_filesz']);off=s['p_offset']+addr-s['p_vaddr'];raw=il[off:off+size];code.append({'name':name,'rva':hex(addr),'size':size,'sha256':hashlib.sha256(raw).hexdigest(),'instructions':[{'rva':hex(i.address),'op':i.mnemonic+' '+i.op_str}for i in md.disasm(raw,addr)]})
textures=[]
for h in json.loads((root/'public/assets/native/heroes/native-materials.json').read_text())['heroes']:
 for m in h['materials']:
  for t in m['textures']:
   tx=t['texture'];textures.append({'hero':h['hero'],'slot':t['slot'],'source':{k:tx[k]for k in ['file_key','file_sha256','path_id']},'name':tx['data']['m_Name'],'m_ColorSpace':tx['data']['m_ColorSpace'],'m_TextureFormat':tx['data']['m_TextureFormat']})
maptextures=[]
for variant in ['map-full','map-high']:
 source=root/f'public/assets/native/{variant}/native-map.json'
 for mat in json.loads(source.read_text())['materials'].values():
  for t in mat['textures']:maptextures.append({'variant':variant,'slot':t['slot'],'file':t['file'],'source':t['source'],'m_ColorSpace':t['data']['m_ColorSpace']})
result={'schemaVersion':1,'apkVersion':'12.1.1.6','apkSha256':'1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f','playerSettings':{'source':str(manager),'sha256':sha(manager),'prefixFields':player,'activeColorSpace':0,'activeColorSpaceName':'Gamma','limits':['Generic PlayerSettings parser fails on later customized arrays; bounded prefix through activeColorSpace is decoded and byte-offset proven.']},'graphicsSettings':graphics,'metadataEnums':enums,'metadataSha256':sha(metadata),'heroTextures':textures,'mapTextures':maptextures,'artistDom':{'fileKey':'ff179b6c4dcd50e6','payloadSha256':dom['sha256'],'decodedSourceSha256':sha(dompath),'components':components,'directionalLightTransformRaw':lightTransform},'customLightingNative':{'typeDefinitionIndex':51181,'fieldOffsetProof':{'path':str(recovered/'custom-lighting-field-offsets.bin.json'),'sha256':sha(recovered/'custom-lighting-field-offsets.bin')},'registeredFieldOffsets':offsets,'literalBindings':texts,'sourceLibrarySha256':sha(ilpath),'code':code,'derivedHeroGlobals':{'_HeroEnvColor':values['heroEnvColor'],'_HeroEvnIntensity':values['heroEnvIntensity'],'_HeroMainLightColor':[f32(f32(f32(c*values['mainLightIntensity'])*values['heroMainLightMultiply']))for c in values['mainLightColor']],'_HeroMatCup_resourceName':values['heroEnvMapName']},'mainLightDirection':'SetLighting uses negative transform.forward; raw exact artist Transform retained, no unproved world transform scaling applied.'},'shaderTransfer':{'file':'public/assets/native/heroes/shaders/6da128789fa09866-9.glsl.txt','sha256':sha(root/'public/assets/native/heroes/shaders/6da128789fa09866-9.glsl.txt'),'manualDecode':'c*(c*(c*0.305306017+0.682171106)+0.0125228781)','defaultOutputCurve':'(c*(c*0.532999992+0.150999993))/(c*(c*0.526000023+0.200000003)+0.0270000007)','alternateOutputBranch':'g_ColorMatrix[3].w>0 selects c or c*0.5 by g_ExposureScale.w<=1','limits':['This is captured program behavior, not proof of active runtime keyword/material/global state.','Automatic sRGB decode in a shader port would duplicate the captured explicit decode unless adjusted deliberately.']},'limits':['Named HIGH artist configuration is source-bound; LOW artist alias and active runtime selection remain unresolved.','Serialized defaults and setter formulas are not observed battle shader globals.','No Texture3D objects found in retained Unity catalog; _VLM_Texture assignment, generated contents and transforms remain unresolved.','m_ColorSpace1 is internal TextureColorSpace.sRGB1, distinct from project ColorSpace.Gamma0.','No app source or rendering settings were changed.'],'primaryReference':'https://github.com/Unity-Technologies/UnityCsReference/blob/master/Runtime/Export/Graphics/GraphicsEnums.cs'}
(folder/'config.json').write_text(json.dumps(result,indent=2)+'\n');print('heroTextures',len(textures),'mapTextureRefs',len(maptextures),'DOM components',len(components),'derivedHeroGlobals',result['customLightingNative']['derivedHeroGlobals'])
