#!/usr/bin/env python3
"""Exact final CPU position writer fixtures, on explicit prepared decoded mesh inputs."""
from pathlib import Path
import json,hashlib,struct,re
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from probe_native_s3_alignment2_instance import data,raw,p as engine
root=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest();ip=root/'public/reference/native-projectiles/angela-s3-instance-arithmetic.json';ins=json.loads(ip.read_text());mp=root/'public/reference/native-projectiles/angela-s3-lod4-inputs.json';mesh=json.loads(mp.read_text())['preparedMeshSubset']['geometry'];positions=mesh['positionNative'];assert len(positions)==8
start=0x1a92e98;end=0x1a92ec4;code=data(start,end-start)
def fixture(matrix):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(start&~4095,0x1000);u.mem_write(start,code);u.mem_map(0x40000000,0x2000);u.mem_write(0x40000000,struct.pack('<16f',*matrix));result=[]
 for xyz in positions:
  u.reg_write(UC_ARM64_REG_X19,0x40000000);u.reg_write(UC_ARM64_REG_X16,0x40001000);u.reg_write(UC_ARM64_REG_Q5,int.from_bytes(struct.pack('<4f',*xyz,0),'little'));u.reg_write(UC_ARM64_REG_W15,0);u.reg_write(UC_ARM64_REG_FPCR,0);u.emu_start(start,end,count=20);result.append(list(struct.unpack('<3f',u.mem_read(0x40001000,12))))
 return{'sourceNativeMatrix':matrix,'nativePackedPositionFloat32':result}
fixtures=[fixture(x['matrix'])for x in ins['fixtures']]
proof={'schemaVersion':1,'scope':'Conditional final mode4 CPU mesh position arithmetic using explicit prepared decoded float32 source inputs; no native compressed Mesh decoder or current draw claim.','engine':{'path':str(engine),'sha256':sha(raw)},'dependencies':{'instanceArithmetic':{'url':'/reference/native-projectiles/angela-s3-instance-arithmetic.json','sha256':sha(ip.read_bytes())},'preparedMesh':{'url':'/reference/native-projectiles/angela-s3-lod4-inputs.json','sha256':sha(mp.read_bytes())}},'code':{'rva':hex(start),'endExclusive':hex(end),'sha256':sha(code),'bytesHex':code.hex(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(code,start)]},'sourceMesh':{'identity':mesh['identity'],'sourceFileSha256':mesh['sourceFileSha256'],'explicitPreparedNativePositions':positions,'serializedStorage':'PackedFloatVector:24items,bitSize16,range0.6358739733695984,start−0.04047318547964096; no ordinary VertexData position channel.','nativeCompressedDecodeMatched':False,'decodedInputQualifier':'These are retained UnityPy prepared-source arrays rounded to float32 at helper ingress. Final writer fixture treats them as explicit input, not observed native Mesh unpack output.'},'formula':'t=float32(column2*z);t=fma32(column1,y,t);t=fma32(column0,x,t);out=float32(column3+t);storeXYZ32. No perspective divide or shader/ObjectToWorld multiplication.','hostFixtures':{'authority':'Host-only Unicorn executes exact retained writer instructions with FPCR0; eight source points for each explicit prepared matrix. No target/driver calls.','fixtures':fixtures},'outputCoordinates':'Source-native writer output first; explicit reflected-x output negates final X once. Native ObjectToWorld identity is a separate conditional draw policy.','limits':['Input source compressed Mesh native decompression/float32 rounding is not closed by this writer proof.','UV/color/tangent/normal packing and actual output interleaved stride are excluded from this positions-only helper; reuse separately admitted source UV/COLOR policy.','No second model/world matrix, hierarchyScale, birth/age/visibility/emission, live native LOD/program or current GPU state is inserted.']}
out=root/'public/reference/native-projectiles/angela-s3-vertex-positions.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());print(out,digest)
module=root/'src/native-angela-s3-instance.ts'
if module.exists():
 s=module.read_text();s=re.sub(r"(NATIVE_ANGELA_S3_VERTEX_PROOF=\{url:'/reference/native-projectiles/angela-s3-vertex-positions.json',sha256:')[0-9a-f]{64}",lambda m:m[1]+digest,s);module.write_text(s)
