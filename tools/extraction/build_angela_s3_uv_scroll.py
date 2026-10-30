#!/usr/bin/env python3
"""Bounded metadata/layout match and conditional NcUvAnimation scalar branch; no target calls."""
from pathlib import Path
import struct,json,hashlib
from elftools.elf.elffile import ELFFile
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';cap=rec/'body-render-route';sha=lambda b:hashlib.sha256(b).hexdigest();meta=(rec/'global-metadata-o0.dat').read_bytes()
def section(h):o,n=struct.unpack_from('<II',meta,h);return o,n
so,sn=section(24);strings=meta[so:so+sn];to,tn=section(160);fo,fn=section(96)
def st(i):return strings[i:strings.index(0,i)].decode()
def typ(i):return struct.unpack_from('<8I8i8H2I',meta,to+i*88)
def fields(i):
 r=typ(i);return[dict(index=j,name=st((v:=struct.unpack_from('<IiI',meta,fo+12*j))[0]),typeIndex=v[1])for j in range(r[8],r[8]+r[18])]
wanted=['m_fScrollSpeedX','m_fScrollSpeedY','m_fTilingX','m_fTilingY','m_fOffsetX','m_fOffsetY','m_bUseSmoothDeltaTime','m_bFixedTileSize','m_bRepeat','m_bAutoDestruct'];matches=[];partial=[]
for i in range(tn//88):
 fs=fields(i);names=[f['name']for f in fs];common=[x for x in wanted if x in names]
 if common:partial.append({'typeIndex':i,'name':st(typ(i)[0]),'matchedFields':common})
 if any(names[j:j+10]==wanted for j in range(max(0,len(names)-9))):matches.append(i)
assert matches==[12519];assert [x['typeIndex']for x in fields(12519)[1:11]]==[88615]*6+[39353]*4;byval={typ(i)[2]:i for i in range(tn//88)};hierarchy=[];i=12519
while True:
 r=typ(i);hierarchy.append({'typeIndex':i,'namespace':st(r[1]),'name':st(r[0]),'parentTypeIndex':r[4],'fields':fields(i)})
 if i==49570:break
 i=byval[r[4]]
assert [x['name']for x in hierarchy]==['NcUvAnimation','NcEffectAniBehaviour','NcEffectBehaviour','MonoBehaviour']
mp=root/'public/assets/native/effects/angela-s3/manifest.json';manifest=json.loads(mp.read_text());ident='3b588b958961f619:-2528505673978110860';obj=manifest['objects'][ident];d=obj['data'];assert list(d)[-12:]==['m_fUserTag','m_OnEndAniFunction']+wanted
assert[d[x]for x in wanted]==[1,0,2,1,.2220458984375,0,0,0,1,0]
edge=next(e for e in manifest['edges']if e['from']==ident and e['sourcePPtr']==d['m_Script']);assert edge['to']=='d4365a58860092e5:-4742906455831237235';assert not(ref/'volume-0/d4365a58860092e5.bin').exists()
with(rec/'libil2cpp-valid.so').open('rb')as f:
 elf=ELFFile(f);segments=[(x['p_vaddr'],x['p_offset'],x['p_filesz'])for x in elf.iter_segments()if x['p_type']=='PT_LOAD'];relocs=[]
 for sec in elf.iter_sections():
  if sec['sh_type']in['SHT_RELA','SHT_REL']:
   for x in sec.iter_relocations():
    if x['r_offset']==0xe862bf0:relocs.append(elf.get_section(sec['sh_link']).get_symbol(x['r_info_sym']).name)
assert relocs==['fmodf'];raw=(rec/'libil2cpp-valid.so').read_bytes();ranges=[]
for name,rva,n in [('uv-update',0x7eb4c78,0x480),('uv-on-get',0x7eb48b0,0xc0),('uv-custom-start',0x7eb4a84,0x13c),('uv-constructor',0x7eb5164,0x28),('uv-recycle',0x7eb4a7c,8),('uv-create-material',0x7eb452c,0x384),('uv-timer-delta',0x7d780c4,0x68)]:
 va,off,size=next(s for s in segments if s[0]<=rva and rva+n<=s[0]+s[2]);b=raw[off+rva-va:off+rva-va+n];p=cap/(name+'-live.bin');receipt=json.loads(p.with_suffix('.bin.json').read_text());assert p.read_bytes()==b;ranges.append({'name':name,'rva':hex(rva),'length':n,'sha256':sha(b),'capturePath':str(p),'receiptPath':str(p.with_suffix('.bin.json')),'sourceEqualsCaptured':True})
# Positive registered-field proof: the class cell names StaticShaderIDVars, its field +3e4 is _MainTex.
head=(cap/'uvshader-class-head.bin').read_bytes();assert(cap/'uvshader-class-name.bin').read_bytes().split(b'\0')[0]==b'StaticShaderIDVars';offsets=struct.unpack('<454i',(cap/'uvshader-offsets.bin').read_bytes());sf=fields(12445);assert sf[251]['name']=='_MainTex'and offsets[251]==0x3e4
registered=[]
for ti in[12519,12489,12491]:
 fs=fields(ti);ofs=struct.unpack('<'+'i'*len(fs),(cap/f'uvscript-fieldoffs-{ti}.bin').read_bytes());registered.extend(dict(x,offset=off,ownerTypeIndex=ti)for x,off in zip(fs,ofs))
proof={'schemaVersion':1,'authority':'Unique bounded metadata/serialized-layout match and source/live-equal code; conditional scalar consumer, not direct MonoScript or live component identity.','source':{'manifestUrl':'/assets/native/effects/angela-s3/manifest.json','manifestSha256':sha(mp.read_bytes()),'componentIdentity':ident,'missingMonoScriptIdentity':edge['to'],'missingMonoScriptFileRetained':False,'componentData':d,'metadataSha256':sha(meta),'il2cppSha256':sha(raw)},'structuralMatch':{'scannedTypeCount':tn//88,'orderedOwnFieldNames':wanted,'orderedMatchTypeIndices':matches,'partialMatches':partial,'inheritance':hierarchy,'registeredFields':registered,'directAssetTypeIdentityProved':False,'liveInstanceIdentityProved':False},'code':{'ranges':ranges,'repeatImport':{'pltRva':'0xe7a9450','relocationRva':'0xe862bf0','symbol':'fmodf'},'textureProperty':{'className':'StaticShaderIDVars','typeIndex':12445,'fieldIndex':62058,'fieldName':'_MainTex','staticOffset':'0x3e4','materialHasPropertySlot':'0xec2e570','setTextureOffsetSlot':'0xec2eba8','setTextureOffsetRva':'0xbe91308'}},'conditionalScalarBranch':{'requiredClass':'NcUvAnimation','smoothDelta':False,'fixedTileSize':False,'repeat':True,'speed':[1,0],'authoredTiling':[2,1],'authoredOffset':[.2220458984375,0],'formula':'fmodf(float32(float32(delta*speed)+offset),1), each channel; separate float32 multiplication/addition','timerDelta':'NcTimerTool.GetDeltaTime, supplied explicitly; not browser wall-clock','materialRequirement':'Live non-null material with _MainTex; offset commit is guarded by HasProperty.','initialization':'CustomStart→OnCreate/CreateMaterial→OnGet; OnGet computes end/repeat offsets and starts timer, but does not assign current offset fields. CreateMaterial sets mainTextureScale to authored tiling. OnRecycle clears gotten byte+b1 only.','lifecycleComplete':False},'limits':['The referenced MonoScript file is absent. Unique metadata field/type-order and inheritance establish a conditional structural class match, not a GUID→class or runtime component proof.','No native effect instance/queue execution, reset timing, reuse lifetime, exact timer progression or material-instance admission was observed.','The helper implements only the selected non-smooth/non-fixed/repeating scalar branch after explicit caller admission; it does not run a timer or create/modify a material.','No particle placement/simulation, scene wiring, Game integration or native calls. Existing immutable prepared-mesh profile keeps its missing-script qualification.']}
q=root/'public/reference/native-projectiles/angela-s3-uv-scroll.json';q.write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n');digest=sha(q.read_bytes())
module='''/** Conditional NcUvAnimation scalar consumer; no asset/runtime identity or lifecycle admission. */
export const NATIVE_ANGELA_S3_UV_PROOF={url:'/reference/native-projectiles/angela-s3-uv-scroll.json',sha256:'DIGEST'} as const;
export const NATIVE_ANGELA_S3_UV_SOURCE={className:'NcUvAnimation',directScriptIdentityProved:false,speed:[1,0],tiling:[2,1],authoredOffset:[.2220458984375,0],repeat:true,smoothDelta:false,fixedTileSize:false} as const;
/** Caller supplies current offsets and resolved native timer delta, after conditional class/material admission. No reset/time-origin policy is supplied. */
export function stepNativeAngelaS3UvOffset(offset:readonly[number,number],nativeTimerDelta:number):[number,number]{
 if(!Array.isArray(offset)||offset.length!==2||![...offset,nativeTimerDelta].every(Number.isFinite))throw new Error('Explicit finite offsets and native timer delta required');
 const dt=Math.fround(nativeTimerDelta);
 return offset.map((value,i)=>{const v=Math.fround(Math.fround(dt*NATIVE_ANGELA_S3_UV_SOURCE.speed[i])+Math.fround(value));if(!Number.isFinite(v))throw new Error('Finite float32 scalar branch required');return Math.fround(v%1);}) as [number,number];
}
'''.replace('DIGEST',digest)
(root/'src/native-angela-s3-uv-scroll.ts').write_text(module);print(q,digest)
