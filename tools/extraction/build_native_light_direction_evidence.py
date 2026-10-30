#!/usr/bin/env python3
"""Decode exact authored HIGH light R1/world rotation and reproduce native arithmetic.
Host-only instruction emulation; optional passive source verification; no target calls.
"""
import struct,json,hashlib
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
import unicorn.arm64_const as reg
import argparse,subprocess,sys
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));p.add_argument('--capture-missing',action='store_true');args=p.parse_args()
root=Path(__file__).resolve().parents[2];r=args.reference/'recovered';cache=r/'light-transform-methods';il=r/'libil2cpp-valid.so';unity=r/'libunity-valid.so'
def image(p):
 b=p.read_bytes()
 with p.open('rb')as f: ss=[dict(x.header)for x in ELFFile(f).iter_segments()if x['p_type']=='PT_LOAD']
 def read(a,n):s=next(s for s in ss if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return b[o:o+n]
 return read
I=image(il);U=image(unity)
def uc_code(a,raw):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);start=a&~4095;u.mem_map(start,((a+len(raw)+4095)&~4095)-start);u.mem_write(a,raw);u.reg_write(reg.UC_ARM64_REG_FPCR,0);return u
f=lambda bits:struct.unpack('<f',struct.pack('<I',bits))[0]
def scalar(v):
 a=0x5d94df8;raw=I(a,0x14);u=uc_code(a,raw);u.reg_write(reg.UC_ARM64_REG_W0,v&0xffffffff);u.emu_start(a,a+len(raw));return u.reg_read(reg.UC_ARM64_REG_S0)
def norm(q):
 a=0xf8a2b4;raw=U(a,0x48);u=uc_code(a,raw);u.mem_map(0x156000,4096);u.mem_write(0x156ca0,U(0x156ca0,16));u.mem_map(0x100000,8192);u.mem_write(0x100018,struct.pack('<Q',0x101000));u.reg_write(reg.UC_ARM64_REG_X21,0x100000);u.reg_write(reg.UC_ARM64_REG_X20,0);u.reg_write(reg.UC_ARM64_REG_Q0,int.from_bytes(struct.pack('<4I',*q),'little'));u.emu_start(a,a+len(raw));return list(struct.unpack('<4I',u.reg_read(reg.UC_ARM64_REG_Q0).to_bytes(16,'little')))
def forward(q):
 a=0xbeb7b44;raw=I(a,0xa0);u=uc_code(a,raw)
 for k,v in enumerate(q+[0,0,0x3f800000]):u.reg_write(getattr(reg,f'UC_ARM64_REG_S{k}'),v)
 u.emu_start(a,a+len(raw));return [u.reg_read(getattr(reg,f'UC_ARM64_REG_S{k}'))for k in range(3)]
def hierarchy_uc(a,raw):
 u=uc_code(a,raw);u.mem_map(0x100000,0x4000)
 for page in [0x14e000,0x156000]:u.mem_map(page,4096);u.mem_write(page,U(page,4096))
 u.mem_write(0x100018,struct.pack('<QQ',0x101000,0x102000));u.mem_write(0x101010,struct.pack('<4f',0,0,0,1));u.mem_write(0x101020,struct.pack('<4f',1,1,1,0));u.mem_write(0x102000,struct.pack('<ii',-1,0));return u

def inverse_parent(q):
 a=0x9d61e8;raw=U(a,0x108);u=hierarchy_uc(a,raw);u.mem_write(0x100100,struct.pack('<QI',0x100000,0));u.mem_write(0x100200,struct.pack('<4I',*q));u.reg_write(reg.UC_ARM64_REG_X0,0x100100);u.reg_write(reg.UC_ARM64_REG_X1,0x100200);u.reg_write(reg.UC_ARM64_REG_SP,0x103000);u.reg_write(reg.UC_ARM64_REG_LR,0x200000);u.emu_start(a,0x200000);return list(struct.unpack('<4I',u.mem_read(0x100200,16)))

def get_world(q):
 a=0x9c79dc;raw=U(a,0xc0);u=hierarchy_uc(a,raw);u.mem_write(0x101040,struct.pack('<4I',*q));u.mem_write(0x100340,struct.pack('<I',1));u.reg_write(reg.UC_ARM64_REG_X20,0x100000);u.reg_write(reg.UC_ARM64_REG_X21,0x100300);u.reg_write(reg.UC_ARM64_REG_X19,0x100200);u.emu_start(a,a+len(raw));return list(struct.unpack('<4I',u.mem_read(0x100200,16)))

def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def observed(bias,address,length,name,expected):
 p=cache/(name+'.bin')
 if not p.exists():
  assert args.capture_missing,'Missing source verification '+str(p)
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(args.reference/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(bias+address),'--length',str(length),'--output',str(p)],check=True,stdout=subprocess.DEVNULL)
 raw=p.read_bytes();receipt=json.loads(p.with_suffix('.bin.json').read_text());assert receipt['address']==hex(bias+address) and receipt['length']==length and receipt['sha256']==digest(p);assert raw==expected,name+' code differs'
 return {'path':str(p),'receipt':str(p.with_suffix('.bin.json')),'sha256':digest(p),'timeUtc':receipt['timeUtc'],'sourceBytesEqual':True}
md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);ranges=[]
for library,reader,bias,name,address,length in [
 (il,I,0x714e820000,'CustomLighting.ShaderPropertyToID.base',0xc28b584,0x18),
 (il,I,0x714e820000,'CustomLighting.ShaderPropertyToID.MainLightDirID',0xc28b7e0,0x14),
 (il,I,0x714e820000,'GameSerializer.DeserializeObject.R1',0x5f03bf0,0x74),
 (il,I,0x714e820000,'StreamSceneLoader.CreateGameObjectSelf.parentBeforeDeserialize',0x5b66588,0x8c),
 (il,I,0x714e820000,'UnityBasetypeSerializer.BytesToQuaternionHighPrecision',0x5d94ee8,0x98),
 (il,I,0x714e820000,'UnityBasetypeSerializer.ReadFloatHighPrecision',0x5d94de0,0x34),
 (il,I,0x714e820000,'UnityBasetypeSerializer.ReadInt',0x5d929a4,0x70),
 (il,I,0x714e820000,'BinDomBitConverter.ToInt32',0x6bf2430,0x38),
 (il,I,0x714e820000,'Transform.get_forward',0xbedbfe8,0x9c),
 (il,I,0x714e820000,'Quaternion.multiplyVector',0xbeb7b44,0xa4),
 (il,I,0x714e820000,'CustomLighting.SetLighting.direction',0xc28bce0,0x50),
 (unity,U,0x7176451000,'UnityEngineCoreModule.icallRegistration',0x1844bec,0xb0),
 (unity,U,0x7176451000,'Transform.nativeSetRotationIcall',0x9c7ab0,0x20),
 (unity,U,0x7176451000,'Transform.SetWorldRotation.normalize',0xf8a23c,0xf4),
 (unity,U,0x7176451000,'Transform.inverseParentRotation',0x9d61e8,0x108),
 (unity,U,0x7176451000,'Transform.nativeGetRotation',0x9c7994,0x114)]:
 raw=reader(address,length);receipt=observed(bias,address,length,'verified-'+name,raw);ranges.append({'library':library.name,'name':name,'rva':hex(address),'length':length,'sha256':hashlib.sha256(raw).hexdigest(),'passiveVerification':receipt,'assembly':[{'rva':hex(i.address),'instruction':i.mnemonic+' '+i.op_str}for i in md.disasm(raw,address)]})
# Exact source DOM/owner/ancestor bytes, preserving file coordinates.
dompath=r/'artist-dom-decoded.json';dom=json.loads(dompath.read_text());payload=Path(dom['input']).read_bytes();assert hashlib.sha256(payload).hexdigest()==dom['sha256'];chains=[]
def walk(node,chain):
 name=node['attributes'].get('ON',{}).get('utf8');transform=next((x for x in node['children']if x['nodeName']=='T'),None)
 if name:chain=chain+[{'name':name,'objectNodeOffset':node['offset'],'transform':transform}]
 if name=='Directional Light':
  components=[x['attributes'].get('Type',{}).get('utf8')for x in node['children']if x['nodeName']=='Cop'];assert 'CustomLighting'in components;chains.append((chain,components))
 for child in node['children']:walk(child,chain)
walk(dom['root'],[]);assert len(chains)==1;chain,components=chains[0];assert [x['name']for x in chain]==['Artist','Directional Light']
for item in chain:
 for attr in item['transform']['attributes'].values():assert payload[attr['byteOffset']:attr['byteOffset']+attr['length']].hex()==attr['rawHex']
artist=chain[0]['transform']['attributes'];light=chain[1]['transform']['attributes'];assert struct.unpack('<4i',bytes.fromhex(artist['R1']['rawHex']))==(0,0,0,1000000);assert struct.unpack('<3i',bytes.fromhex(artist['S']['rawHex']))==(1000,1000,1000)
qraw=list(struct.unpack('<4i',bytes.fromhex(light['R1']['rawHex'])));q=[scalar(v)for v in qraw];local=inverse_parent(q);n=norm(local);world=get_world(n);fw=forward(world);neg=[x^0x80000000 for x in fw];assert local==q and world==n
# Exact native icall name/function array join; registration loop proves shared index.
with unity.open('rb')as file:
 elf=ELFFile(file);relocations={x.entry.r_offset:x.entry.r_addend for section in elf.iter_sections()if section.header.sh_type=='SHT_RELA'for x in section.iter_relocations()}
nameStart=0x1c030c8;functionStart=0x1c0a918;count=3850;index=2850;nameCell=nameStart+index*8;functionCell=functionStart+index*8;assert nameCell==0x1c089d8 and functionCell==0x1c10228
raw=U(relocations[nameCell],96);icallname=raw.split(b'\0')[0].decode();assert icallname=='UnityEngine.Transform::set_rotation_Injected' and relocations[functionCell]==0x9c7ab0
# Verify the R1 string usage and the setter function pointers from retained snapshots.
metadata=(r/'global-metadata-o0.dat').read_bytes();lo,ll=struct.unpack_from('<II',metadata,8);ld,ls=struct.unpack_from('<II',metadata,16);literal=(cache/'legacy-attr-f2c2e78.bin').read_bytes();value=struct.unpack('<Q',literal)[0];assert value>>29==5;li=(value&0x1fffffff)>>1;length,offset=struct.unpack_from('<II',metadata,lo+li*8);assert metadata[ld+offset:ld+offset+length]==b'R1'
namepath=cache/'main-light-name-cell.bin';namevalue=struct.unpack('<Q',namepath.read_bytes())[0];assert namevalue>>29==5;nameindex=(namevalue&0x1fffffff)>>1;nn,oo=struct.unpack_from('<II',metadata,lo+nameindex*8);assert metadata[ld+oo:ld+oo+nn]==b'_MainLightDir'
import sqlite3
slots=sqlite3.connect(r/'runtime-pointer-slots.sqlite');bindings=[]
for slot in [0xe9da730,0xe9da720,0xe9da5e8,0xea26e88,0xec347a8,0xec34790,0xec31a70,0xec347f8,0xe9e2650]:
 target=slots.execute('select target_rva from slots where slot_rva=?',(slot,)).fetchone()[0];bindings.append({'slotRva':hex(slot),'targetRva':hex(target)})
fixtures=[]
for name,rawq in [('authored',qraw),('identity',[0,0,0,1000000]),('zeroQuaternion',[0,0,0,0])]:
 d=[scalar(x)for x in rawq];l=inverse_parent(d);nn=norm(l);ww=get_world(nn);ff=forward(ww);negative=[x^0x80000000 for x in ff];fixtures.append({'name':name,'rawQuaternion':rawq,'decodedBits':d,'normalizedBits':nn,'getterWorldBits':ww,'negativeForwardBits':negative,'negativeForward':[f(x)for x in negative]})
lightingConfig=json.loads((root/'public/reference/native-lighting/config.json').read_text());assert any(x['name']=='_MainLightDirID' and x['offset']==0x290 for x in lightingConfig['customLightingNative']['registeredFieldOffsets']);assert lightingConfig['artistDom']['payloadSha256']==dom['sha256']
result={'schemaVersion':1,'apkVersion':'12.1.1.6','scope':'authored selected HIGH artist source; final active battle light remains unbound','sourceLibraries':[{'path':str(p),'sha256':digest(p)}for p in [il,unity]],'metadataSha256':hashlib.sha256(metadata).hexdigest(),'artistDom':{'path':str(dompath),'sha256':digest(dompath),'payloadPath':dom['input'],'payloadSha256':dom['sha256'],'hierarchy':chain,'lightComponents':components},'R1Binding':{'slotRva':'0xf2c2e78','encodedUsage':hex(value),'literalIndex':li,'text':'R1','rawQuaternion':qraw,'componentOrder':['x','y','z','w'],'scalarMultiplierBits':'0x358637bd','scalarMultiplier':f(0x358637bd),'setter':'UnityEngine.Transform.set_rotation (world)','absentR1AndPresentR':'R is tried first; R1 high-precision fallback runs only if R is absent. Selected source has R1 and no R.','notThisLoader':'UnityService.TransformSerializerPolicy uses LP/lr and localRotation; it is not the selected P/R1 DOM route.'},'nativeIcall':{'name':icallname,'nameArrayRva':hex(nameStart),'functionArrayRva':hex(functionStart),'count':count,'index':index,'nameCellRva':hex(nameCell),'functionCellRva':hex(functionCell),'targetRva':hex(relocations[functionCell]),'registrationLoopRva':'0x1844bec'},'shaderNameBinding':{'literalSlotRva':'0xf2f44e8','encodedUsage':hex(namevalue),'literalIndex':nameindex,'value':'_MainLightDir','fieldOffset':'0x290','fieldName':'_MainLightDirID','literalCapture':{'path':str(namepath),'sha256':digest(namepath),'receipt':str(namepath.with_suffix('.bin.json'))},'registeredFieldSource':{'path':'public/reference/native-lighting/config.json','sha256':digest(root/'public/reference/native-lighting/config.json')}},'pointerBindings':bindings,'code':ranges,'arithmetic':{'authority':'isolated host Unicorn ARM64 source instruction fragments, not target invocation','fpcr':0,'authoredDecodedQuaternion':[f(x)for x in q],'authoredNormalizedQuaternion':[f(x)for x in n],'authoredWorldQuaternionBits':world,'authoredForward':[f(x)for x in fw],'authoredMainLightDir':[f(x)for x in neg]+[0],'authoredMainLightDirBits':neg+[0],'fixtures':fixtures,'fragments':[{'library':p.name,'rva':hex(address),'length':length,'sha256':hashlib.sha256(reader(address,length)).hexdigest()}for p,reader,address,length in [(il,I,0x5d94df8,0x14),(unity,U,0x9d61e8,0x108),(unity,U,0xf8a2b4,0x48),(unity,U,0x9c79dc,0xc0),(il,I,0xbeb7b44,0xa0)]]},'limits':['This authored direction is not an observed battle shader-global value; later transforms, script changes, selection and overrides remain unbound.','R1 is a world rotation; it must not be multiplied by ancestor rotations again. Selected authored Artist world rotation is identity and scale one.','Light scale is serialized zero, but get_forward reads rotation and multiplies Vector3.forward; its own scale does not enter this getter.','Host arithmetic fixtures use FPCR0; selected target FPCR is not observed. Native source path and rounded host fixture outputs are separate evidence claims.','Native transform icall cache was zero at legal gate; name/function association is proven by source relocation arrays and registration loop, not active setter observation.','Source code verification reads are bounded, process-lifetime-specific and non-atomic. No game EULA, UI action, native target function or shader-global getter was invoked.']}
output=root/'public/reference/native-lighting/main-light-direction.json';output.write_text(json.dumps(result,indent=2)+'\n')
profile=root/'src/native-hero-light-direction-profile.ts'
profile.write_text('/** Generated by tools/extraction/build_native_light_direction_evidence.py.\n * Authored HIGH source direction, not observed active-world selection. */\nexport const NATIVE_HERO_LIGHT_DIRECTION_PROFILE = '+json.dumps({'authoredHigh':{'mainLightDir':result['arithmetic']['authoredMainLightDir'][:3],'mainLightDirVector4':result['arithmetic']['authoredMainLightDir']},'sourceCoordinates':'Unity world coordinates','proof':{'url':'/reference/native-lighting/main-light-direction.json','sha256':digest(output)},'scope':'Authored HIGH source under identity Artist world rotation; host arithmetic FPCR0. Final selected battle light and subsequent overrides remain unbound.'},indent=2)+' as const;\n')
print(json.dumps({'output':str(output),'authoredMainLightDir':result['arithmetic']['authoredMainLightDir'],'codeRanges':len(ranges),'fixtures':len(fixtures)}))
