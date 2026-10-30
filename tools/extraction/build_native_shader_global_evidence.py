#!/usr/bin/env python3
"""Retain source and passive initializer evidence for the two ordinary body globals.
No target invocation, global getter calls, or battle/EULA interaction.
Run with the task-local Python runtime (Capstone + pyelftools).
"""
import argparse,hashlib,json,sqlite3,struct,subprocess,sys
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));p.add_argument('--capture-missing',action='store_true');a=p.parse_args()
root=Path(__file__).resolve().parents[2];r=a.reference/'recovered';cache=r/'shader-global-methods';source=r/'libil2cpp-valid.so';lib=source.read_bytes();meta=(r/'global-metadata-o0.dat').read_bytes();bias=0x714e820000
sha=lambda b:hashlib.sha256(b).hexdigest()
with source.open('rb')as f:segs=[dict(x.header)for x in ELFFile(f).iter_segments()if x['p_type']=='PT_LOAD']
def rawcode(address,length):
 s=next(s for s in segs if s['p_vaddr']<=address<address+length<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+address-s['p_vaddr'];return lib[o:o+length]
def read(address,length,name):
 path=cache/(name+'.bin')
 if not path.exists():
  assert a.capture_missing,'Missing retained capture '+str(path)
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(a.reference/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(address),'--length',str(length),'--output',str(path)],check=True,stdout=subprocess.DEVNULL)
 data=path.read_bytes();receipt=json.loads(path.with_suffix('.bin.json').read_text());assert len(data)==length and receipt['address']==hex(address) and receipt['sha256']==sha(data)
 return data,{'path':str(path),'sha256':sha(data),'receipt':str(path.with_suffix('.bin.json')),'timeUtc':receipt['timeUtc'],'address':receipt['address'],'length':length}
md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);code=[]
for name,address,length in [('WorldData.get_renderSetting',0xc5fa554,0x34),('WorldData.get_renderSettingsVolume',0xc5fa8c8,0x140),('YARenderSettings.get_Common',0xc55a298,0x5c),('YARenderSettings.get_exposureSetting',0xc55a9e4,0x5c),('YARenderSettings.GetSettingGeneric',0x6e3f868,0x114),('YARenderSettings.GetSettingType',0xc55b018,0x310),('YARenderSettings.get_DefaultSettingsVolume',0xc55ae60,0x174),('YARenderSettings.get_Default',0xc55afd4,0x44),('YARenderSettings.Reset',0xc55b3b4,0x2c8),('RenderSettingsVolume.GetTemp',0xc55d4f0,0x1fc),('RenderSettingsVolume.InitVolume',0xc55d8d0,0x58),('RenderSettingsVolume.Awake',0xc55de64,0x40),('RenderSettingsVolume.constructor',0xc55e264,0xd8),('MaterialSystem.ResetGlobalConstants.direct',0xc600cac,0x2b8),('MaterialSystem.ResetGlobalConstants.commandBuffer',0xc600f64,0x614),('MaterialSystem.SetupPerFrame',0xc601578,0x984),('MaterialSystem.SetupExposure',0xc601efc,0x358),('MaterialSystem.HDRLinearColorEncode',0xc602254,0xe8),('ExposureSetting.GetExposureScale',0xc563040,0x3c),('CommonSetting.constructor',0xc56278c,0x18),('ExposureSetting.constructor',0xc5633d0,0xa8),('ColorMatrix.BrightnessColor',0xc573908,0xd4),('YARenderPipeline.RenderInternal.resetCall',0xc550e40,0x50),('JuNeiRenderer.OnRender.perFrameCall',0xc62f0dc,0x50),('MaterialSystem.cctor.exposureName',0xc603e28,0x1c),('ShaderIDVars.cctor.matrixName',0xc4f528c,0x1c),('GetExposureScale.exp2fPLT',0xe7ab500,0x10)]:
 raw=rawcode(address,length);observed,receipt=read(bias+address,length,'verified-'+name.replace('.','-'));assert observed==raw,(name,'runtime/source differ')
 code.append({'name':name,'rva':hex(address),'length':length,'sha256':sha(raw),'liveCodeMatchesSource':True,'passiveRead':receipt,'assembly':[{'rva':hex(i.address),'instruction':i.mnemonic+' '+i.op_str}for i in md.disasm(raw,address)]})
fields=json.loads((cache/'fields.json').read_text());selected=[t for t in fields if t['typeDefinitionIndex']in [45602,45853,45911,46228,46236,46205]]
for t in selected:
 ti=t['typeDefinitionIndex'];ptr,pr=read(0x71726c3908+ti*8,8,f'fieldptr-{ti}');fp=struct.unpack('<Q',ptr)[0]&0xffffffffffffff;_,fr=read(fp,len(t['fields'])*4,f'fields-{ti}');t['registeredOffsetReads']=[pr,fr]
so,sl=struct.unpack_from('<II',meta,24);to,tl=struct.unpack_from('<II',meta,160);fo,fl=struct.unpack_from('<II',meta,96);fd,fs=struct.unpack_from('<II',meta,64);do,dl=struct.unpack_from('<II',meta,72)
def st(i):return meta[so+i:meta.index(0,so+i)].decode()
def uint(at):
 n=meta[at];at+=1
 if n<128:return n,at
 if n<192:return((n&63)<<8)|meta[at],at+1
 if n<224:return((n&31)<<24)|(meta[at]<<16)|(meta[at+1]<<8)|meta[at+2],at+3
 if n==240:return struct.unpack_from('<I',meta,at)[0],at+4
 raise ValueError(n)
defs={fi:di for fi,ty,di in (struct.unpack_from('<iii',meta,o)for o in range(fd,fd+fs,12))if di>=0};enums=[]
for ti in [46229,45851,46235]:
 t=struct.unpack_from('<8I8i8H2I',meta,to+ti*88);vals=[]
 for fi in range(t[8],t[8]+t[18]):
  if fi not in defs:continue
  n,end=uint(do+defs[fi]);vals.append({'fieldIndex':fi,'name':st(struct.unpack_from('<I',meta,fo+fi*12)[0]),'value':-(n>>1)-1 if n&1 else n>>1,'encodedDefaultHex':meta[do+defs[fi]:end].hex()})
 enums.append({'typeDefinitionIndex':ti,'name':st(t[0]),'namespace':st(t[1]),'values':vals})
genericBindings=[]
for rv in [0xf2613b8,0xf2613e0]:
 raw,cr=read(bias+rv,8,f'method-cell-{rv:x}');v=struct.unpack('<Q',raw)[0];assert v>>29==6;idx=(v&0x1fffffff)>>1
 raw,sr=read(0x7172ebfe68+idx*12,12,f'method-spec-{rv:x}');mi,ci,gi=struct.unpack('<iii',raw);assert ci==-1 and gi>=0
 raw,ir=read(0x71729f0770+gi*8,8,f'method-instptr-{rv:x}-method');ip=struct.unpack('<Q',raw)[0]&0xffffffffffffff
 raw,dr=read(ip,16,f'method-inst-{rv:x}-method');count=struct.unpack_from('<I',raw)[0];args=struct.unpack_from('<Q',raw,8)[0]&0xffffffffffffff;assert count==1
 raw,ar=read(args,8,f'method-insttypes-{rv:x}-method');tp=struct.unpack('<Q',raw)[0]&0xffffffffffffff
 raw,tr=read(tp,16,f'method-insttype-{rv:x}-method-0');data,bits=struct.unpack_from('<QI',raw);ti=(data-0x714b400000-to)//88;td=struct.unpack_from('<8I8i8H2I',meta,to+ti*88)
 mo,ml=struct.unpack_from('<II',meta,48);method=struct.unpack_from('<6I4H',meta,mo+mi*32)
 genericBindings.append({'slotRva':hex(rv),'encodedUsage':hex(v),'methodSpecificationIndex':idx,'metadataMethodIndex':mi,'metadataMethodName':st(method[0]),'genericArgumentTypeDefinition':ti,'genericArgumentName':st(td[0]),'reads':[cr,sr,ir,dr,ar,tr]})
classes=[]
for rv in [0xf1a9828,0xf1b1e08,0xed5b8e8]:
 raw,pr=read(bias+rv,8,f'classcell-{rv:x}');v=struct.unpack('<Q',raw)[0]&0xffffffffffffff;h,hr=read(v,64,f'classhead-{rv:x}');np,nsp=struct.unpack_from('<QQ',h,16)
 def mappedtext(p):o=p-0x714b400000;return meta[o:meta.index(0,o)].decode()
 classes.append({'slotRva':hex(rv),'className':mappedtext(np),'namespace':mappedtext(nsp),'reads':[pr,hr]})
strings=[]
for rv,expected in [(0xf300580,'g_ExposureScale'),(0xf300518,'g_ColorMatrix')]:
 raw,pr=read(bias+rv,8,f'literal-{rv:x}');v=struct.unpack('<Q',raw)[0]&0xffffffffffffff;h,hr=read(v,24,f'literal-header-{rv:x}');n=struct.unpack_from('<I',h,8)[0];raw,tr=read(v+12,n*2,f'literal-text-{rv:x}');text=raw.decode('utf-16-le');assert text==expected;strings.append({'slotRva':hex(rv),'text':text,'reads':[pr,hr,tr]})
v=struct.unpack('<Q',(cache/'classcell-ed5b8e8.bin').read_bytes())[0]&0xffffffffffffff;raw,pr=read(v+0xb8,8,'matrix-staticptr');sp=struct.unpack('<Q',raw)[0]&0xffffffffffffff;raw,mr=read(sp+0x40,64,'matrix-identity-values');identity=list(struct.unpack('<16f',raw));assert identity==[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
with source.open('rb')as f:
 elf=ELFFile(f);exp2=[]
 for section in elf.iter_sections():
  if section.header.sh_type not in ['SHT_RELA','SHT_REL']:continue
  for relocation in section.iter_relocations():
   if relocation.entry.r_offset==0xe863c48:
    symbol=elf.get_section(section.header.sh_link).get_symbol(relocation.entry.r_info_sym);assert symbol.name=='exp2f';exp2.append({'slotRva':'0xe863c48','symbol':symbol.name,'relocationType':relocation.entry.r_info_type})
 assert len(exp2)==1
slots=sqlite3.connect(r/'runtime-pointer-slots.sqlite');bindings=[]
for rv in [0xec75130,0xec75138,0xec75140,0xec75148,0xec2e170,0xec2e190,0xec361c0,0xec361d0]:
 row=slots.execute('select runtime_pointer,target_rva from slots where slot_rva=?',(rv,)).fetchone();assert row;bindings.append({'slotRva':hex(rv),'targetRva':hex(row[1])})
result={'schemaVersion':1,'apkVersion':'12.1.1.6','authority':'source instructions corroborated by passive code/metadata reads; no battle/global getter calls','sourceLibrary':{'path':str(source),'sha256':sha(lib)},'metadataSha256':sha(meta),'registeredYarpModule':{'manifest':str(cache/'manifest.json'),'sha256':sha((cache/'manifest.json').read_bytes()),'methodCount':4666},'registeredFields':selected,'enums':enums,'genericGetterBindings':genericBindings,'fallbackSemantics':{'world':'WorldData.get_renderSettingsVolume lazily gets a temporary volume when missing/dead and disables its GameObject; get_renderSetting returns that volume.settings (+38).','getter':'Typed Common/Exposure getters resolve GetSetting<T>; cache miss/dead component triggers ownerGameObject.GetComponent(requestedType), then AddComponent(requestedType) if absent; caches result.','defaults':'get_DefaultSettingsVolume lazily gets a temporary volume and disables its GameObject; Default returns volume.settings. YARenderSettings.Reset copies each existing setting from this default via BaseRenderSetting.Interp(weight1).','conditionalGamma':'A newly added CommonSetting begins with zero Gamma and ScreenPercentage1; a newly added ExposureSetting begins Fixed0/EV0/white. No serialized inactive volume is needed to construct this fallback.','unresolved':'No selected battle volume or full volume-merge lifecycle observed. Temp-volume pool reuse/state reset and possible subsequent default mutation are not closed here; no universal final-active Gamma claim.'},'classBindings':classes,'literalBindings':strings,'exp2fImport':exp2,'pointerCallBindings':bindings,'code':code,'matrixIdentityPassiveValue':{'columnMajor':identity,'reads':[pr,mr]},'reset':{'g_ExposureScale':[0,0,0,-1],'g_ColorMatrixColumnMajor':[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,-1]},'setterSemantics':{'mode':'CommonSetting.ColorSpaceMode==0 ? -1 : (CameraData.m_renderer==2 ? 3 : 1)','exposureScale':'GetExposureScale returns1 when IsAutoExposureEnable; otherwise exp2f(ExposureValue). ExposureValue is an exponent/stops, not a direct multiplier.','perFrameVector':'g_ExposureScale=(LegacyExposureColor.rgb*GetExposureScale()-1,mode)','setupExposureVector':'same, with an additional incoming preExposure multiplier before subtracting1','matrix':'HDRLinearColorEncode(mode) * ColorMatrix.Brightness(LegacyExposureColor * exposure), then overwrite m33=mode','HDRLinearColorEncode':'identity if mode<=1; RGB brightness0.5 if mode>1','constructorDefaults':'ExposureSetting constructor writes white LegacyExposureColor/BgExposureColor; CommonSetting constructor writes ScreenPercentage1. ColorSpaceMode and ExposureValue are not assigned there (fresh managed zero state would give Gamma/EV0; serialized settings may replace both).'},'program6OutputBranch':{'GammaOrReset':'g_ColorMatrix[3].w=-1 selects explicit native output curve','LinearOrdinary':'w=1 selects uncurved RGB','LinearJuNeiHDD':'w=3 and g_ExposureScale.w=3 selects RGB*0.5','scope':'This body program only tests these globals.w; it does not multiply RGB by g_ColorMatrix or exposure RGB.'},'callerSearch':{'path':str(cache/'callers.json'),'sha256':sha((cache/'callers.json').read_bytes()),'pattern':'LDR x8/x9 through static pointer slot, preceding48byte ADRP page check; inspect retained assembly for register preservation'},'callers':json.loads((cache/'callers.json').read_text()),'serializedCandidates':{'path':'public/reference/native-lighting/render-setting-candidates.json','sha256':sha((root/'public/reference/native-lighting/render-setting-candidates.json').read_bytes()),'commonSettingCount':6,'allRetainedCommonSettingsGamma':True,'exposureSettingCount':7,'activeBattleSelectionBound':False},'limits':['No active battle instance or selected world/camera settings observed; reset/setup instructions do not prove final battle globals.','Project PlayerSettings Gamma is separate from Yarp.CommonSetting.ColorSpaceMode; no equality/install join is claimed.','Caller search is bounded to direct ADRP/LDR pointer patterns and retained registered module methods, not exhaustive indirect calls.','Source-code equality checks are process-lifetime-specific, non-atomic passive reads.','No Gamma-derived universal exposure strength or color matrix default is invented; serialized settings, postprocess passes and overrides remain possible.','Other four hero-lighting globals and active shader pass/keyword/quality selection remain separately unresolved.']}
path=root/'public/reference/native-lighting/shader-globals.json';path.write_text(json.dumps(result,indent=2)+'\n')
profile=root/'src/native-body-output-profile.ts'
profile.write_text('/** Generated by tools/extraction/build_native_shader_global_evidence.py.\n * Explicit inspector/probe inputs; no active-world admission. */\nexport const NATIVE_BODY_OUTPUT_PROFILE = '+json.dumps({'reset':{'exposureScale':result['reset']['g_ExposureScale'],'colorMatrixColumnMajor':result['reset']['g_ColorMatrixColumnMajor']},'modes':{'gamma':-1,'linear':1,'linearJuNeiHdd':3},'proof':{'url':'/reference/native-lighting/shader-globals.json','sha256':sha(path.read_bytes())},'scope':'Source reset and conditional mode probe values; final selected battle globals and active world configuration remain unbound.'},indent=2)+' as const;\n')
print(json.dumps({'output':str(path),'codeRanges':len(code),'fieldTypes':len(selected),'enums':enums}))
