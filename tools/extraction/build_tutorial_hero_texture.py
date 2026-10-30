#!/usr/bin/env python3
"""Replay source-bound passive MainTex CPU texture format/color-space observations."""
from pathlib import Path
import argparse,struct,json,hashlib,subprocess,sys
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));p.add_argument('--capture-code',action='store_true');a=p.parse_args();root=Path(__file__).resolve().parents[2];r=a.reference/'recovered';cache=r/'tutorial-hero-pose';unity=r/'libunity-valid.so';raw=unity.read_bytes()
with unity.open('rb')as f:ss=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def src(address,n):
 s=next(s for s in ss if s['p_vaddr']<=address<address+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+address-s['p_vaddr'];return raw[o:o+n]
sha=lambda b:hashlib.sha256(b).hexdigest()
def cap(name):
 path=cache/(name+'.bin');b=path.read_bytes();j=json.loads(path.with_suffix('.bin.json').read_text());assert sha(b)==j['sha256']and len(b)==j['length']and j['pid']==3236;return {'path':str(path),'receipt':j,'bytesHex':b.hex()}
def b(name):return bytes.fromhex(cap(name)['bytesHex'])
checks=[]
for name,address,n in [('texture-material-getter',0x97babc,0x28),('texture-material-tree-consumer',0xf358ec,0x94),('texture-material-ID-consumer',0xf35b5c,0xc8),('texture-format-getter',0x994604,0x54),('texture-data-format-vfunction',0xd77664,0x2c),('texture-colorspace-getters',0x9936f0,0x6c)]:
 path=cache/(name+'.bin')
 if not path.exists():
  assert a.capture_code,'missing '+str(path)
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(a.reference/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(0x7176451000+address),'--length',str(n),'--output',str(path)],check=True,stdout=subprocess.DEVNULL)
 c=cap(name);assert bytes.fromhex(c['bytesHex'])==src(address,n);checks.append({'name':name,'rva':hex(address),'length':n,'liveEqualsSource':True,'sha256':sha(path.read_bytes()),'receipt':c['receipt']})
o=json.loads((cache/'texture-observations.json').read_text());backend=json.loads((cache/'texture-backend.json').read_text());td=b('main-texture-data');assert struct.unpack_from('<Q',td,0x40)[0]==0 and struct.unpack_from('<i',td,0x68)[0]==120;assert backend['colorSpaceValue']==0
# IL2CPP metadata signed enum defaults use compressed unsigned then zigzag, not fixed int32.
metadata=(r/'global-metadata-o0.dat').read_bytes();so=struct.unpack_from('<I',metadata,24)[0];to=struct.unpack_from('<I',metadata,160)[0];fo=struct.unpack_from('<I',metadata,96)[0];do,dl=struct.unpack_from('<II',metadata,64);vo=struct.unpack_from('<I',metadata,72)[0];text=lambda i:metadata[so+i:metadata.index(0,so+i)].decode();defs={struct.unpack_from('<i',metadata,x)[0]:struct.unpack_from('<iii',metadata,x)for x in range(do,do+dl,12)};t=struct.unpack_from('<8I8i8H2I',metadata,to+50085*88);assert text(t[0])=='GraphicsFormat';enums=[]
for fi in range(t[8],t[8]+t[18]):
 d=defs.get(fi)
 if not d:continue
 off=vo+d[2];first=metadata[off];n=1 if first<128 else 2 if first<192 else 4
 if n>2:continue
 unsigned=first if n==1 else ((first&63)<<8)|metadata[off+1];value=(unsigned>>1)^-(unsigned&1)
 if value in [119,120]:enums.append({'name':text(struct.unpack_from('<I',metadata,fo+fi*12)[0]),'value':value,'fieldIndex':fi,'defaultDataFileOffset':off,'encodedBytesHex':metadata[off:off+n].hex()})
assert enums==[dict(enums[0],name='RGB_ETC2_SRGB',value=119),dict(enums[1],name='RGB_ETC2_UNorm',value=120)]
refs=o['receipts']+backend['receipts']+[str(cache/'graphics-format-120-row.bin.json')];captures=[cap(Path(x).name.removesuffix('.bin.json'))for x in refs];matproof=root/'public/reference/native-lighting/tutorial-hero-material.json'
result={'schemaVersion':1,'scope':'Passive live tutorial169 MainTex CPU graphics-format and color-space getter inputs; GPU image format/binding not captured','context':{'package':'com.levelinfinite.sgameGlobal.midaspay','pid':3236,'nativeUnityLoadBias':'0x7176451000','nativeMaterial':'0x7123eabe80','texturePropertyId':5,'texturePropertyName':'_MainTex','textureInstanceId':68906,'nativeTexture':o['nativeTexture'],'textureData':o['textureData'],'captureNonAtomic':True},'engine':{'path':str(unity),'sha256':sha(raw)},'metadata':{'path':str(r/'global-metadata-o0.dat'),'sha256':sha(metadata),'GraphicsFormatTypeDefinition':50085,'enumDefaults':enums},'sourceCodeChecks':checks,'observation':o,'nativeGetterPrediction':{'graphicsFormatVirtualResult':{'authority':'Source native getter computation from passive values, not invoked','dataVtableSlot':'0x70','targetRva':'0xd77664','backendPointerOffset':'0x40','backendPointer':'0x0','fallbackGraphicsFormatOffset':'0x68','graphicsFormat':120,'graphicsFormatName':'RGB_ETC2_UNorm','sRgbEnumAlternative':119,'textureSubtype':0,'texture2DFormatFinalGetterLegacyValue':struct.unpack_from('<i',b('graphics-format-120-row'),0x24)[0],'legacyMapping':'Texture2D.format maps virtual GraphicsFormat through native table1d3b1e0+format*80+24; legacy result45 is distinct from GraphicsFormat120.'},'storedTextureColorSpace':{'getterRva':'0x99373c','dataOffset':'0x4c','rawValue':1},'activeTextureColorSpace':{'getterRva':'0x9936f0','engineSingletonGlobalRva':'0x1cea0f0','engineSingleton':backend['colorSpaceSetting'],'engineColorSpaceOffset':'0x208','engineColorSpaceRaw':0,'getterResult':0,'sourceBranch':'If engine field is1, return stored texture field; otherwise return0.'}},'materialProof':{'url':'/reference/native-lighting/tutorial-hero-material.json','sha256':sha(matproof.read_bytes())},'captures':captures,'limits':['This is a native getter/source-format prediction from observed CPU state, not a captured GPU image/internalformat, texture sampling or bound draw.','UNorm120 rather thanSRGB119 supports preserving stored texels and the source shader manual decode; it does not independently prove driver sampling lacks every conversion.','StoredColorSpace1 and activeGetterResult0 are distinct fields/results; enum names alone are not used to infer GPU decoding.','MainTexID68906 association is exact material-tree/name-registry/native-object-map evidence, not a filename match.','No native/GL getter invocation, injection, interception, GPU state change or process freeze occurred.','One non-atomic tutorial snapshot does not establish normal-PvP or all-frame texture policy.']}
out=root/'public/reference/native-lighting/tutorial-hero-texture.json';out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'path':str(out),'format':result['nativeGetterPrediction']['graphicsFormatVirtualResult'],'enums':enums}))
