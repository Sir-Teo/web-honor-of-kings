#!/usr/bin/env python3
"""Retain source particle path/quality/suffix bindings without claiming selected fly LOD."""
from pathlib import Path
import hashlib,json,struct
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference/recovered');receipts=ref/'angela-passive-mark';sha=lambda b:hashlib.sha256(b).hexdigest()
class Image:
 def __init__(self,p):
  self.p=p
  with p.open('rb')as f:self.seg=[(s['p_vaddr'],s.data())for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
 def data(self,a,n):return next(b[a-v:a-v+n]for v,b in self.seg if v<=a and a+n<=v+len(b))
 def code(self,name,a,n):
  b=self.data(a,n);return dict(name=name,image=self.p.name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=[f'{i.address:x} {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,a)])
il=Image(ref/'libil2cpp-valid.so');core=Image(ref/'gamecore-live-executable/libGameCore-live-code.so');code=[]
for name,a,n in [('AGE Create resource path request',0x5c26d0c,0x48),('BuildResPath typed delegate dispatch',0x6948d08,0x98),('LOD path builder flags and explicit override',0x694b2a0,0x1a0),('particle versus model quality branch',0x562b7e8,0xf0),('dynamic LOD final handoff',0x562bb98,0x44),('ParticleLOD forwards BattleParticleQuality',0x59009a4,0x24),('BattleParticleQuality cache and provider',0x590047c,0x274),('typed particle quality provider',0x497fe68,0x20c),('suffix array index and alternate availability fallback',0x5628b58,0x178),('path accepted and quality5 fallback4',0x56296e0,0xd0),('AGE Init path to loader',0x5c277f4,0x98),('LivingLoader resolved load path getter',0x5dc0d54,0x10)]:code.append(il.code(name,a,n))
for name,a,n in [('native particle reference zero initialization',0x2c88b70,0x54),('native event3 receives Info reference',0x2c8a7f0,0x50),('generic explicit LOD reference constructor',0x2364060,0x2c)]:code.append(core.code(name,a,n))
records=[]
for p in sorted(receipts.glob('s1-particle-lod-*.bin.json')):
 r=json.loads(p.read_text());b=p.with_suffix('').read_bytes();assert sha(b)==r['sha256'];records.append({'path':str(p),'receiptSha256':sha(p.read_bytes()),'address':r['address'],'length':len(b),'sha256':sha(b),'bytesHex':b.hex(),'timeUtc':r['timeUtc']})
def raw(name):return(receipts/(name+'.bin')).read_bytes()
suffixes=[]
for j in[0,8]:
 row=[]
 for i in range(6):
  b=raw(f's1-particle-lod-suffix-string-{j}-{i}');n=struct.unpack_from('<I',b,8)[0];row.append(b[12:12+2*n].decode('utf-16le'))
 suffixes.append(row)
assert suffixes==[['_hdd','_hd','_high','_mid','_low','_low'],['_hdd','_LOD0','_LOD1','_LOD2','_LOD3','_LOD4']]
s=raw('s1-particle-lod-settings-statics');cache={'validByte':s[0x1e8],'value':struct.unpack_from('<i',s,0x1ec)[0]};assert cache=={'validByte':1,'value':4}
delegates=[]
for i in range(6):
 b=raw('s1-particle-lod-respath-delegate'+str(i));delegates.append(hex((struct.unpack_from('<Q',b,8)[0]&0xffffffffffffff)-0x714e820000))
assert delegates==['0x69498d4','0x6949948','0x694a0c0','0x694ad50','0x694b2a0','0x694b4ac']
p={'schemaVersion':1,'authority':'Exact shipped/recovered source code and small passive process receipts; no native calls, mutations, hook or UI. Conditional path bindings, not selected S1 particle observation.','dependencies':{'public/reference/native-projectiles/angela-s1-particle-stage.json':sha((root/'public/reference/native-projectiles/angela-s1-particle-stage.json').read_bytes())},'dispatch':{'idcKindOffset':'0x30','targets':delegates,'kind4':'GetLodResPath','kind2':'GetSkinedResPath; selected fly kind is not established'},'quality':{'particleGetter':'GameSettings.ParticleLOD59009a4→BattleParticleQuality590047c','particleBranch':'LODManager.GetLod562b654: particle=true calls59009a4; particle=false callsGetModelLod562bc34','cache':cache,'cacheAdmission':'590047c additionally validates extension interface0 before using cache. Flag1e8 alone is insufficient.','uncachedRoute':'GameSettings.RenderSettings→GetPlayerGraphicSetting4984288→CPlayerGraphicSettings.GetParticleQuality497fe68(w1=false)→provider38 virtual268. Captured provider is PlayerParitcleSetting, virtual268=497c3f8.','providerBounds':[3,7],'providerRawInnerValue':0,'providerLimit':'Inner0 is a quality configuration key passed to GetGraphicQualityDefultRenderSettingValue497b13c; raw0 is not final ParticleLOD0. Typed default/table/conversion and cache validity are not newly evaluated here.'},'suffixes':{'primary':suffixes[1],'alternate':suffixes[0],'binding':'5628ba0 sign-extends requested enum and indexes static array8;5628bc8 concatenates base+primary;5628c10 checks resource availability. If missing,5628c30..ca4 uses static array0 with same index and checks it. Both missing returns null. GetLodPathInfo can then apply additional quality fallbacks.','example':{'sourceEnum':4,'primarySuffix':'_LOD3','alternateSuffix':'_low','nativeActiveRequestEstablished':False}},'requestFlags':{'explicitByte32':'Nonzero maps to source enum5−byte at694b370..388.','mask2':'idc2c mask0x2 is passed as particle/model selector.','mask800':'Only when explicitByte32 is zero and idc2c mask800 set does GetLodResPath request GetLod with particle selector. Otherwise source enum5 is requested.','qualification':'These apply to kind4. They are not asserted as the selected S1 fly reference flags.'},'loader':'AGE Create passes resolved path struct to Init; Init retains firststring atwrapper108 andpassesstruct toLivingLoader.LoadUnityObject. Pool/item key derives from already resolved path. This does not observe an existing S1 pool item.','conclusion':{'particleQualityIsDistinctFromModelLod':True,'cachedParticleQuality':4,'sourceEnum4PrimarySuffix':'_LOD3','cached4ProvesLod4':False,'selectedS1IdcEstablished':False,'activeFlyLodEstablished':False,'browserLodShouldChangeAutomatically':False},'remaining':['Bind selected S1 resource ref through native context38 event dispatcher to actual resource producer, including kind2/4 and flags. Native2c88bb4 initializes empty kind0, event3at2c8a83c receives Info pointer.','Bind current cache-validity callback, dynamicLOD/quality interfaces and selected request override admission.','Bind final availability/fallback outcome and actual retained pool item for that selected request.'],'code':code,'passiveReceipts':records}
f=root/'public/reference/native-projectiles/angela-s1-particle-lod.json';f.write_text(json.dumps(p,indent=2)+'\n');h=sha(f.read_bytes());profile={'proofSha256':h,'primarySuffixes':suffixes[1],'alternateSuffixes':suffixes[0],'cachedParticleQuality':4,'selectedS1IdcEstablished':False,'activeFlyLodEstablished':False};(root/'src/native-angela-s1-particle-lod-profile.ts').write_text('// Generated conditional source enum→suffix map; not selected native fly LOD.\nexport const NATIVE_ANGELA_S1_PARTICLE_LOD = '+json.dumps(profile,separators=(',',':'))+' as const;\n');print(h)
