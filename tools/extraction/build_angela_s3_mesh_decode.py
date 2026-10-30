#!/usr/bin/env python3
"""Source-bound original8position packed Mesh decode, with exact host ARM64 output."""
from pathlib import Path
import json,hashlib,struct
import UnityPy
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from probe_native_s3_alignment2_instance import data,raw,p as engine
root=Path(__file__).resolve().parents[2];v=Path('/Users/teodev/Developer/hok-reference/volume-0');sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();env=UnityPy.load(str(v/'31fff194436c009c.bin'));attach_packaged_type_trees(env,load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin'));obj=next(iter(env.files.values())).objects[-4775712072151256059];tree=obj.read_typetree();packed=tree['m_CompressedMesh']['m_Vertices'];assert packed['m_NumItems']==24 and packed['m_BitSize']==16 and len(packed['m_Data'])==48 and tree['m_VertexData']['m_Channels'][0]['dimension']==0
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0xe33000,0x1000);u.mem_write(0xe33000,data(0xe33000,0x1000));base=0x40000000;u.mem_map(base,0x10000);out=base+0x2000;stream=base+0x1000
u.mem_write(base,struct.pack('<IffB',packed['m_NumItems'],packed['m_Range'],packed['m_Start'],packed['m_BitSize']));u.mem_write(base+0x10,struct.pack('<Q',stream));u.mem_write(base+0x20,struct.pack('<Q',len(packed['m_Data'])));u.mem_write(stream,bytes(packed['m_Data']))
for r,x in[(UC_ARM64_REG_X0,base),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_W2,3),(UC_ARM64_REG_W3,12),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_W5,0xffffffff),(UC_ARM64_REG_SP,base+0xe000),(UC_ARM64_REG_LR,base+0xf000),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,x)
u.emu_start(0xe33968,base+0xf000,count=10000);b=bytes(u.mem_read(out,96));floats=list(struct.unpack('<24f',b));words=list(struct.unpack('<24I',b));quantized=list(struct.unpack('<24H',bytes(packed['m_Data'])))
preparedPath=root/'public/reference/native-projectiles/angela-s3-lod4-inputs.json';previous=json.loads(preparedPath.read_text())['preparedMeshSubset']['geometry']['positionNative'];assert b==struct.pack('<24f',*sum(previous,[]))
ranges=[]
for name,a,n in[('Mesh compressed transfer dispatch',0x1937b48,0xac),('compressed vertex record serializer',0x1939b14,0x60),('packed num/range/start serializer',0x193a124,0x2f0),('packed data/bits serializer',0x193a410,0x160),('compressed mesh vertex-count validation',0xe34350,0x30),('compressed position decoder dispatch',0xe34834,0x3c),('packed float decoder',0xe33968,0x1f4)]:
 bb=data(a,n);ranges.append(dict(name=name,rva=hex(a),byteCount=n,bytesHex=bb.hex(),sha256=sha(bb),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(bb,a)]))
fieldNames={hex(a):data(a,64).split(b'\0')[0].decode()for a in[0x2009a1,0x1b742c,0x224ced,0x1af1f1,0x1adfb7]};assert set(fieldNames.values())=={'m_NumItems','m_Range','m_Start','m_Data','m_BitSize'}
proof={'schemaVersion':1,'scope':'Exact original APK6 compressed source Mesh position decode for main8vertices; host source execution, not a live Mesh or renderer sample.','engine':{'path':str(engine),'sha256':sha(raw)},'source':{'identity':'31fff194436c009c:-4775712072151256059','fileSha256':sha((v/'31fff194436c009c.bin').read_bytes()),'objectSha256':sha(obj.get_raw_data()),'objectByteStart':obj.byte_start,'objectByteSize':obj.byte_size,'ordinaryVertexPositionChannelDimension':0,'packedVertices':packed,'packedBytesHex':bytes(packed['m_Data']).hex(),'quantizedUInt16':quantized},'code':ranges,'fieldBindings':{'literalNames':fieldNames,'nativeOffsets':{'m_NumItems':'0x0','m_Range':'0x4','m_Start':'0x8','m_BitSize':'0xc','m_DataPointer':'0x10','m_DataCount':'0x20'},'compressedMeshVerticesBaseOffset':'0x0','serializerRva':'0x193a124'},'sourceCallChain':['Mesh transfer1937be8 passes serialized compressedMesh stack object to e34328','e34354 validates m_Vertices.m_NumItems/3 as vertex count','e3483c passes compressedMesh base (m_Vertices),w2=3 components,w4=0 start,w5=−1 allgroups to e33968','e33968 unpacks little-endian LSB-first bitfields; for this exact source bitSize16 each uint16 is two adjacent bytes'],'arithmetic':{'rangeAndStart':'Input serialized float32 promoted to float64','scale':'float64(range)/float64((1<<bitSize)−1)','value':'fmadd.float64(unsignedQuantized,scale,float64(start)), then fcvt.float32/store','nativeFmaRva':'0xe33a24','nativeFloat32StoreRva':'0xe33a28','extraTrailer':'Source data count48 equals required packed48 bytes; no optional correction trailer consumed.'},'hostFixture':{'authority':'Host Unicorn executes retained decoder e33968..e33b58 with explicit source fields, FPCR0, components3,stride12,start0,groupCount−1. No target or system calls.','decodedFloat32':floats,'decodedFloat32Words':words,'decodedBytesHex':b.hex(),'decodedBytesSha256':sha(b),'count':8},'previousPreparedComparison':{'url':'/reference/native-projectiles/angela-s3-lod4-inputs.json','sha256AtComparison':sha(preparedPath.read_bytes()),'sameAfterFloat32Rounding':True,'nativeDecodedVsPreparedFloat32MismatchCount':0},'admitted':{'originalEightSourcePositionsNativeDecoderMatched':True,'arbitraryPackedInputDecoder':False,'liveMeshBytesObserved':False,'activeParticleOrProgramObserved':False},'limits':['Fixed-source browser helper covers these exact24quantized fields only. Native float64FMA is not replaced by a claim of general JavaScript float64FMA equivalence; every returned source value is independently matched to native host output.','Output positions are native Unity coordinates before instance transform/reflection. Decode does not apply AGEscale,size,cache/emitter/world state.','UV/normal/tangent/index/color decode and compressed correction-trailer branches are outside this positions-only profile.','FPCR0 is an explicit host fixture choice, not observed current target FPCR. No app edits, cross-version fallback or target execution.']}
p=root/'public/reference/native-projectiles/angela-s3-mesh-decode.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());print(p,digest)
module='''/** Fixed-source original APK6 main mesh position decode. No arbitrary packed input or live Mesh admission. */
import {bakeNativeAngelaS3MeshPositions} from './native-angela-s3-instance';
export const NATIVE_ANGELA_S3_MESH_DECODE_PROOF={url:'/reference/native-projectiles/angela-s3-mesh-decode.json',sha256:'DIGEST'} as const;
export const NATIVE_ANGELA_S3_MAIN_MESH_IDENTITY='31fff194436c009c:-4775712072151256059' as const;
/** Native decoder uses f64 division/FMA then f32; this fixed-source implementation is independently matched for all24returned float32 values. No generic float64 FMA parity is asserted. */
export function decodeNativeAngelaS3MainMeshPositions():Float32Array {
 const bytes=new Uint8Array(BYTES),view=new DataView(bytes.buffer),positions=new Float32Array(24);
 const range=RANGE,start=START,scale=range/65535;
 for(let i=0;i<24;i++)positions[i]=Math.fround(view.getUint16(i*2,true)*scale+start);
 return positions;
}
/** Compose source-proved decode and final CPU writer; caller still supplies the complete prepared native instance matrix. */
export function bakeSourceNativeAngelaS3MainMeshPositions(sourceNativeMatrix:ArrayLike<number>,coordinates:'unity-native'|'reflected-x'){
 const output=bakeNativeAngelaS3MeshPositions({sourceRenderModeRaw:4,sourceNativeMatrix,sourceNativePositions:decodeNativeAngelaS3MainMeshPositions()},coordinates);
 return {...output,nativeCompressedMeshDecodeMatched:true as const,sourceMeshIdentity:NATIVE_ANGELA_S3_MAIN_MESH_IDENTITY};
}
'''.replace('DIGEST',digest).replace('BYTES',json.dumps(packed['m_Data'],separators=(',',':'))).replace('RANGE',repr(packed['m_Range'])).replace('START',repr(packed['m_Start']))
(root/'src/native-angela-s3-mesh-decode.ts').write_text(module)
