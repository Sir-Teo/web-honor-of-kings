#!/usr/bin/env python3
"""Receipt-checked passive material-sheet/name-registry decode. No target getters."""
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
for name,address,n in [('material-float-getter',0x97b6f4,0x20),('material-color-getter',0x97b718,0x30),('material-float-sheet-consumer',0xf34e1c,0xe0),('material-color-sheet-consumer',0xf349ac,0xd0),('material-color-data-consumer',0xf517d0,0x60),('material-id-to-name-consumer',0xf754a4,0x30)]:
 path=cache/(name+'.bin')
 if not path.exists():
  assert a.capture_code,'missing '+str(path)
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(a.reference/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(0x7176451000+address),'--length',str(n),'--output',str(path)],check=True,stdout=subprocess.DEVNULL)
 c=cap(name);assert bytes.fromhex(c['bytesHex'])==src(address,n);checks.append({'name':name,'rva':hex(address),'length':n,'liveEqualsSource':True,'sha256':sha(path.read_bytes()),'receipt':c['receipt']})
s=b('material-property-sheet');keys=b('material-property-keys');ds=b('material-property-descriptors');values=b('material-property-values');ranges=struct.unpack_from('<6Q',s,0x118);assert ranges==(0,12,12,38,38,38)
assert s[0x1e8]&1 and struct.unpack_from('<Q',s,0x50)[0]!=0
names=b('property-name-table-entries');nc=struct.unpack_from('<I',b('property-name-table-header'),16)[0];rows=[]
for typ,start,end,base in [('float',ranges[0],ranges[1],0x168),('color',ranges[2],ranges[3],0x178)]:
 for i in range(start,end):
  id,sub=struct.unpack_from('<ii',keys,i*8);assert sub==0 and 0<=id<nc;d=struct.unpack_from('<Q',ds,i*8)[0];offset=(d&0xfffff)+struct.unpack_from('<I',s,base)[0];name=b(f'property-name-{id}').split(b'\0')[0].decode();value=list(struct.unpack_from('<f'if typ=='float'else'<4f',values,offset));rows.append({'name':name,'id':id,'subId':sub,'index':i,'kind':typ,'descriptor':hex(d),'descriptorFlag40':bool(d&(1<<40)),'offset':offset,'storedValues':value,'storedBits':list(struct.unpack_from('<I'if typ=='float'else'<4I',values,offset))})
assetpath=root/'public/assets/native/heroes/native-materials.json';hero=next(x for x in json.loads(assetpath.read_text())['heroes']if x['hero']=='hou-yi');material=hero['materials'][0];saved=material['data']['m_SavedProperties'];comparisons=[]
for row in rows:
 table=dict(saved['m_Floats']if row['kind']=='float'else saved['m_Colors'])
 if row['name']not in table:continue
 old=[table[row['name']]]if row['kind']=='float'else [table[row['name']][k]for k in ['r','g','b','a']]
 comparisons.append({'name':row['name'],'sourceSavedValues':old,'liveStoredValues':row['storedValues'],'equalFloat32':struct.pack('<'+'f'*len(old),*old)==struct.pack('<'+'f'*len(old),*row['storedValues'])})
assert [x['name']for x in comparisons if not x['equalFloat32']]==['_PlayerId']
original=json.loads((cache/'material-observations.json').read_text());captures=[cap(Path(x).name.removesuffix('.bin.json'))for x in original['receipts']]
result={'schemaVersion':1,'scope':'Passive live tutorial169 material instance stored values; non-atomic CPU material sheet, not GPU uniform capture','context':{'package':'com.levelinfinite.sgameGlobal.midaspay','pid':3236,'nativeUnityLoadBias':'0x7176451000','nativeMaterial':'0x7123eabe80','nativeRenderer':'0x71227ce460','sheet':'0x7123eabfe0','runtimePatch':'publisher7; saved asset retained from APK6'},'engine':{'path':str(unity),'sha256':sha(raw)},'sourceCodeChecks':checks,'decode':{'materialSheetOffset':'0x100','validFlagOffset':'0x1e8 bit0','cachedShaderDataOffset':'0x50','keysPointerOffset':'0xb0','descriptorsPointerOffset':'0xd8','valuesPointerOffset':'0xf8','floatIndexRangeOffset':'0x118','colorIndexRangeOffset':'0x128','floatValueBaseOffset':'0x168','colorValueBaseOffset':'0x178','valueAddressFormula':'valuesPointer + (descriptor & 0xfffff) + typedBaseOffset','nameRegistryGlobalRva':'0x1d46388','nameTablePointer':'0x7130003a10','nameCount':nc,'nameLookup':'Registry count signed32+10; pointerarray+0, index=propertyID, char* entries stride8. Native ID→namef754a4..d4.'},'properties':rows,'savedAsset':{'url':'/assets/native/heroes/native-materials.json','sha256':sha(assetpath.read_bytes()),'fileKey':material['file_key'],'pathId':material['path_id']},'savedComparisons':comparisons,'captures':captures,'limits':['These are cached stored material values; GPU upload/reconciliation and color-space conversion are separate from this observation.','Native float/color consumers can convert descriptor flag40 values when engine color-space state+208 is1; stored values and Shader program uniforms must not be conflated.','Native getter functions were not invoked. Exact source getters/typed-offset consumers were used to decode passive bytes.','Only one stationary tutorial renderer/material and process lifetime are observed. This is not a normal-PvP/default-profile admission.','No demonstrated color mismatch is attributed solely to root orientation or material values.','Texture bindings and live Mesh bindposes/animated GPU skin matrices are not decoded by this ledger.']}
out=root/'public/reference/native-lighting/tutorial-hero-material.json';out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'path':str(out),'properties':len(rows),'savedMatches':sum(x['equalFloat32']for x in comparisons),'savedDiffs':[x for x in comparisons if not x['equalFloat32']]}))
