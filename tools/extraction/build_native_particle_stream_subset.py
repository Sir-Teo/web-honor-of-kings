#!/usr/bin/env python3
"""Prove bounded native particle packed-color/cutout staging operations.
Host Unicorn fixtures never invoke the Android target. Full stream remains open.
"""
from pathlib import Path
import json,struct,hashlib
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X19,UC_ARM64_REG_S0,UC_ARM64_REG_LR,UC_ARM64_REG_FPCR
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');cache=ref/'recovered/angela-projectile-geometry';binary=ref/'recovered/libunity-valid.so';b=binary.read_bytes();sha=lambda b:hashlib.sha256(b).hexdigest()
with binary.open('rb')as f:
 e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];rel={x.entry.r_offset:x.entry.r_addend for s in e.iter_sections()if s['sh_type']=='SHT_RELA'for x in s.iter_relocations()}
def data(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return b[o:o+n]
def ptr(a):return rel.get(a,struct.unpack('<Q',data(a,8))[0])
def text(a):return data(a,512).split(b'\0')[0].decode()
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
def assembly(bb,a):return [f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(bb,a)]
checks=[]
for name,a,n in [('particle-current-color-api',0xac4c20,0x84),('particle-color-module-multiply',0x15f4944,0x1bc),('particle-render-prepare',0x15e8d20,0x700),('particle-bake-entry',0xafe648,0xbb0),('particle-module-registration',0x1846c2c,0xa8),('particle-mode1-writer-cutout',0x1a758c8,0x60),('particle-cutout-prepare',0x1a682f0,0x128),('particle-geometry-dispatch',0x1a6fae0,0x338)]:
 p=cache/(name+'.bin');bb=p.read_bytes();j=json.loads(p.with_suffix('.bin.json').read_text());assert len(bb)==n and sha(bb)==j['sha256']and int(j['address'],16)==0x7176451000+a and bb==data(a,n)
 checks.append({'name':name,'rva':hex(a),'length':n,'sha256':sha(bb),'bytesHex':bb.hex(),'runtimeEqualsOriginal':True,'receipt':j,'assembly':assembly(bb,a)})
icalls=[]
for i in range(841):
 name=text(ptr(0x1c1dbf0+i*8))
 if name in ['UnityEngine.ParticleSystem::GetParticleCurrentColor_Injected','UnityEngine.ParticleSystemRenderer::get_renderMode','UnityEngine.ParticleSystemRenderer::get_lengthScale','UnityEngine.ParticleSystemRenderer::get_useTextureCutout','UnityEngine.ParticleSystemRenderer::BakeMesh']:
  icalls.append({'index':i,'name':name,'nameCellRva':hex(0x1c1dbf0+i*8),'functionCellRva':hex(0x1c1f638+i*8),'targetRva':hex(ptr(0x1c1f638+i*8))})
assert len(icalls)==5
mp=root/'public/assets/native/projectiles/angela-s1/manifest.json';manifest=json.loads(mp.read_text());prefab=next(p for p in manifest['prefabs']if p['registry']['suffix']=='_LOD4');renderer=next(o for o in prefab['objects']if o['type']=='ParticleSystemRenderer');uv=renderer['data']['m_CutoutMesh'];assert len(uv)==16 and renderer['data']['m_RenderMode']==1 and renderer['data']['m_UseTextureCutout']and renderer['data']['m_HasCutoutMesh']
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in [0x1a68000,0x14e000,0x15f4000]:u.mem_map(a,0x2000);u.mem_write(a,data(a,0x2000))
 u.mem_map(0x100000,0x4000);u.reg_write(UC_ARM64_REG_FPCR,0);return u
u=machine();u.mem_write(0x100000,struct.pack('<16f',*uv));u.reg_write(UC_ARM64_REG_X0,0x100000);u.reg_write(UC_ARM64_REG_X1,0x101000);u.reg_write(UC_ARM64_REG_LR,0x103000);u.emu_start(0x1a682f0,0x103000,count=3000);packed=bytes(u.mem_read(0x101000,0x3d4));rows=[]
for k,index in enumerate([0,1,2,3,0,3,4,5,0,5,6,7]):
 row={'centered':[struct.unpack_from('<f',packed,k*32)[0],struct.unpack_from('<f',packed,k*32+16)[0]],'uv':[struct.unpack_from('<f',packed,0x180+k*32)[0],struct.unpack_from('<f',packed,0x180+k*32+16)[0]],'laneIndex':struct.unpack_from('<I',packed,0x300+k*16)[0]};assert row['uv']==uv[index*2:index*2+2]and row['laneIndex']==k;rows.append(row)
colors=[]
for base,mult in [(0,0xffffffff),(0xffffffff,0xffffffff),(0x9bcccccc,0xffffffff),(0x9bcccccc,0),(0x12345678,0x87654321),(0x80ff0100,0x0100ff80),(0x7f7f7f7f,0x80808080)]:
 u=machine();u.mem_write(0x100000,struct.pack('<I',base));u.reg_write(UC_ARM64_REG_X19,0x100000);u.reg_write(UC_ARM64_REG_S0,mult);u.emu_start(0x15f4a9c,0x15f4af4,count=200);actual=struct.unpack('<I',u.mem_read(0x100000,4))[0];expected=sum(((((base>>(k*8))&255)*(((mult>>(k*8))&255)+1))>>8)<<(k*8)for k in range(4));assert actual==expected;colors.append({'base':base,'multiplier':mult,'result':actual})
proof={'schemaVersion':1,'authority':'Original12.1.1.6 Unity code/resource plus receipt-checked passive code equality; host Unicorn ARM64 FPCR0 fixtures, never target invocation','source':{'unitySha256':sha(b),'manifestUrl':'/assets/native/projectiles/angela-s1/manifest.json','manifestSha256':sha(mp.read_bytes()),'rendererFileKey':renderer['fileKey'],'rendererPathId':renderer['pathId']},'registry':{'registrationRva':'0x1846c2c','nameArrayRva':'0x1c1dbf0','functionArrayRva':'0x1c1f638','count':841,'binding':'1846c4c/58 forms arrays;1846c84/88 loads paired names/functions;1846c78 compares841. Separate particle registry, not3850-entry core registry.','icalls':icalls},'packedColorSubset':{'api':'ac4c20 reads packedParticle+60; enabled ColorModule atParticleSystem+58→+740 calls15f4944, then optional color-by-speed+798.','operationRva':'0x15f4a9c..0x15f4af0','perChannel':'resultByte=(baseByte*(multiplierByte+1))>>8','channelOrder':'Low byteR,nextG,nextB,highA for this packed word; exact integer arithmetic, no float roundtrip.','whiteMultiplierPreservesAllChannels':True,'fixtures':colors,'serializedStartColorToNativePackedInitializationAdmitted':False,'nativeGpuAttributeFormatAdmitted':False},'geometryRoute':{'rendererOffsets':{'mode':'0x288','lengthScale':'0x29c','useTextureCutout':'0x378','secondaryCutoutReadyFlag':'0x379','cutoutCoordinates':'0x37c'},'copy':'BakeMeshafe648 calls15e8ed8;15e8ff4 invokes15e8d20 copying renderer+288 configuration to staging, including fields+f0/+f1 and cutout coordinate table+f4. The+f1 readiness flag is not independently named from a getter.','mode1Dispatch':'BakeMeshafeedc→1a6f6d0→1a6fae0; source jump tables2b04d0/d4 select mode1 branches1a6fbf0/1a6fc20→writers1a7570c/1a7e94c depending camera/particle flags. Full branch inputs not admitted.','cutoutConsumer':'First mode1 writer1a758d8/e0 checks copied+f0/+f1;1a758e8 passes copied+f4 to1a682f0. This is a positive mode1 consumer, not a claim of captured active draw.','cutoutSourceUv':uv,'sourcePointOrder':[0,1,2,3,0,3,4,5,0,5,6,7],'centerRule':'float32(u−0.5),float32(v−0.5)','stagingDescription':'Twelve SoA staging vertices in three four-point groups. Each centered X/Y and UVX/UVY replicated acrossfour SIMD lanes; sequential laneIndex0..11 vectors. Final topology/index buffer/world stretch not supplied.','fixtures':rows,'nativeStagingOutputSha256':sha(packed),'nativeStagingOutputHex':packed.hex(),'footerHex':packed[0x3c0:].hex(),'finalStretchedWorldGeometryAdmitted':False},'code':checks,'limits':['Positive packed-color multiplier is downstream of an existing packed particle color; it does not prove how original float startColor is packed or bind actual GPU Color attribute format.','Source getters/serialized values and conditional BakeMesh route do not observe actual native render draw or LOD.','Cutout staging is exact; final stretched-billboard axes, camera/velocity/length contributions, projection-size clamps, pivot, vertex interleaving, triangulation and output writer remain unimplemented.','No assumption that a square or a1.2-scaled rectangle reproduces stretched mode1.','No Game/UI/battlefield changes.']}
out=root/'public/reference/native-projectiles/particle-stream-subset.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()))
