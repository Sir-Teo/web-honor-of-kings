"""Original ordinary mode0 billboard writer, with explicit prepared render inputs.

Import performs no file reads, emulation, collection or writes.
"""
from pathlib import Path
import hashlib
import struct
import sys
import math


def run_fixtures() -> dict:
    from elftools.elf.elffile import ELFFile
    from elftools.dwarf.callframe import FDE
    from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
    from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
    from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X3,UC_ARM64_REG_X4,UC_ARM64_REG_X5,UC_ARM64_REG_X19,UC_ARM64_REG_X23,UC_ARM64_REG_S6,UC_ARM64_REG_S17,UC_ARM64_REG_Q0,UC_ARM64_REG_SP,UC_ARM64_REG_LR,UC_ARM64_REG_TPIDR_EL0,UC_ARM64_REG_FPCR,UC_ARM64_REG_PC
    root=Path(__file__).resolve().parents[2]
    source=root.parent/'hok-reference/recovered/libunity-valid.so'
    sha=lambda b:hashlib.sha256(b).hexdigest()
    native_sha=sha(source.read_bytes())
    assert native_sha=='85e7f264d19b79e356666b431e51d0f8a541062c7579d7baa53bd9d10fe39a31'
    with source.open('rb') as stream:
        elf=ELFFile(stream)
        ss=[(s['sh_addr'],s.data())for s in elf.iter_sections()if s['sh_flags']&2 and s['sh_type']!='SHT_NOBITS']
        bounds={x['initial_location']:x['address_range']for x in elf.get_dwarf_info().EH_CFI_entries()if isinstance(x,FDE)}
    def data(a,n):
        start,b=next((start,b)for start,b in ss if start<=a and a+n<=start+len(b));return b[a-start:a-start+n]
    cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
    def code(a,n=None):
        n=bounds[a]if n is None else n;b=data(a,n)
        return dict(rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(b,a)])
    assert bounds[0x1a7d81c]==0x1130 and bounds[0x1a83360]==0x220 and bounds[0x1a83834]==0x560
    sys.path.insert(0,str(root/'tools/extraction'))
    from native_sparkforged_impact_assets import read_assets
    assets=read_assets();prefab=next(p for p in assets['prefabs']if p['join']['suffix']=='_LOD4')
    renderer=next(o for o in prefab['objects']if o['type']=='ParticleSystemRenderer');fields=renderer['data']
    assert fields['m_RenderMode']==fields['m_RenderAlignment']==0
    assert fields['m_UseTextureCutout']and fields['m_HasCutoutMesh']and not fields['m_UseCustomVertexStreams']
    assert not fields['m_ApplyActiveColorSpace']and fields['m_AllowRoll']and fields['m_NormalDirection']==1
    assert fields['m_MinParticleSize']==0 and fields['m_MaxParticleSize']==1
    assert list(fields['m_Pivot'].values())==[0,0,0]and list(fields['m_Flip'].values())==[0,0,0]
    uv=fields['m_CutoutMesh'];assert len(uv)==16
    assert renderer['sha256']=='f7ad26c77c3cac884b481d2a817c9c0dc2ca2c0620e447b7a1595d9cae6a0444'
    assert data(0x2b04d4,4).hex()=='001a1e22'

    def fixture(name,position=(0,0,-10),size=4,rotation=0,color=0x12345678,cutout=True,view=None,local=None,coefficients=(0,0,0,100000),guard=0,cameraQuaternion=(0,0,0,0),emitterQuaternion=(0,0,0,0)):
        u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
        pages=set()
        for a,b in ss:
            pages.update(range(a&~4095,(a+len(b)+4095)&~4095,4096))
        # writable globals required by native cleanup; no native target operations.
        pages.update(range(0x1c00000,0x1e00000,4096))
        starts=[]
        for p in sorted(pages):
            if starts and starts[-1][0]+starts[-1][1]==p:starts[-1][1]+=4096
            else:starts.append([p,4096])
        for a,n in starts:u.mem_map(a,n)
        for a,b in ss:u.mem_write(a,b)
        u.mem_map(0x20000000,0x200000);put=lambda a,f,*v:u.mem_write(a,struct.pack(f,*v))
        put(0x1d81cf0,'<Q',1)
        rd=0x20000000;cfg=rd+0x1000;ps=rd+0x2000;pa=rd+0x3000;colors=rd+0x4000;out=rd+0x5000;tls=rd+0x6000;ret=rd+0x1f0000
        identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
        view=identity if view is None else view;local=identity if local is None else local
        put(rd+0xc0000,'<16f',*view);put(rd+0xc1000,'<16f',*local)
        put(rd+0xc2000,'<4f',*cameraQuaternion);put(rd+0xc4000,'<4f',*emitterQuaternion)
        for reg,v in [(UC_ARM64_REG_X0,rd),(UC_ARM64_REG_X1,rd+0xc0000),(UC_ARM64_REG_X2,rd+0xc2000),(UC_ARM64_REG_X3,rd+0xc1000),(UC_ARM64_REG_X4,rd+0xc4000),(UC_ARM64_REG_SP,rd+0x1e0000),(UC_ARM64_REG_LR,ret),(UC_ARM64_REG_FPCR,0)]:u.reg_write(reg,v)
        u.emu_start(0x15e93a4,ret,count=10000);assert u.reg_read(UC_ARM64_REG_PC)==ret
        put(rd+0xc3000+0x44,'<16f',*view)
        for reg,v in [(UC_ARM64_REG_X3,rd+0xc1000),(UC_ARM64_REG_X19,rd),(UC_ARM64_REG_X23,rd+0xc3000),(UC_ARM64_REG_S6,struct.unpack('<I',struct.pack('<f',view[6]))[0]),(UC_ARM64_REG_S17,struct.unpack('<I',struct.pack('<f',view[2]))[0])]:u.reg_write(reg,v)
        u.emu_start(0x15e9078,0x15e90e4,count=1000);assert u.reg_read(UC_ARM64_REG_PC)==0x15e90e4
        put(rd+0x120,'<3f',1,1,1);put(rd+0x12c,'<4f',*coefficients)
        put(cfg,'<H',0);put(cfg+0x24,'<I',0)
        if cutout:
            put(cfg+0xf0,'<BB',1,1);put(cfg+0xf4,'<16f',*uv)
        for i,off in enumerate(range(8,0x7c8,0x20)):
            p=rd+0x10000+i*0x100;put(pa+off,'<Q',p)
            if off==0x2a8:put(p,'<4f',*([size]*4))
            if off==0x3c8:put(p,'<4f',*([guard]*4))
            if off==0x228:put(p,'<4f',*([rotation]*4))
            if off in [8,0x28,0x48]:put(p,'<4f',*([position[[8,0x28,0x48].index(off)]]*4))
        put(pa+0x18,'<Q',1);put(ps+0x748,'<Q',rd+0x9000);put(colors,'<Q',rd+0x7000);put(rd+0x7000,'<4I',*([color]*4))
        trace=[];events=[];result={}
        def scalar_vector(uc,index):return struct.unpack('<4f',int(uc.reg_read(UC_ARM64_REG_Q0+index)).to_bytes(16,'little'))[0]
        def hook(uc,a,n,d):
            if a==0x1a7e228:result['nativeDepthDot']=scalar_vector(uc,7)
            if a==0x1a7e2a8:result['nativeClipRatio']=scalar_vector(uc,5)
            if a==0x1a7e2c8:result['nativeHalfSizeX']=scalar_vector(uc,5);result['nativeHalfSizeY']=scalar_vector(uc,4)
            if a in [0x1a7d81c,0x1a83360,0x1a83834]:trace.append(hex(a))
            if a==0x1a7dff0:
                b=uc.reg_read(UC_ARM64_REG_X19);result['stagedPositionsHex']=bytes(uc.mem_read(b+0x270,0xc0)).hex();roll_bytes=bytes(uc.mem_read(b+0x160,16));result['nativeRollCorrection']=struct.unpack('<f',roll_bytes[:4])[0];result['nativeRollWordsU32']=list(struct.unpack('<4I',roll_bytes))
            if a==0x1a81eac:put(uc.reg_read(UC_ARM64_REG_X0),'<Q',rd+0xb0000);uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_LR))
            if a in [0x92d164,0xc47e38]:
                events.append(dict(kind='staging-destructor' if a==0x92d164 else 'free-request',rva=hex(a),x0=hex(uc.reg_read(UC_ARM64_REG_X0)),x1=hex(uc.reg_read(UC_ARM64_REG_X1)),x2=hex(uc.reg_read(UC_ARM64_REG_X2))));uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_LR))
        u.hook_add(UC_HOOK_CODE,hook)
        for reg,v in [(UC_ARM64_REG_X0,rd),(UC_ARM64_REG_X1,cfg),(UC_ARM64_REG_X2,ps),(UC_ARM64_REG_X3,pa),(UC_ARM64_REG_X4,colors),(UC_ARM64_REG_X5,out),(UC_ARM64_REG_SP,rd+0x1e0000),(UC_ARM64_REG_LR,ret),(UC_ARM64_REG_TPIDR_EL0,tls),(UC_ARM64_REG_FPCR,0)]:u.reg_write(reg,v)
        u.emu_start(0x1a6fae0,ret,count=100000)
        assert u.reg_read(UC_ARM64_REG_PC)==ret
        b=bytes(u.mem_read(out,4*(12 if cutout else 4)*36))
        result.update(name=name,completedPc=hex(u.reg_read(UC_ARM64_REG_PC)),trace=trace,endpoints=events,inputs=dict(position=position,size=size,rotation=rotation,color=hex(color),cutout=cutout,worldToCamera=view,simulationToWorld=local,sizeClipCoefficients=coefficients,guard3c8=guard,cameraQuaternion=cameraQuaternion,emitterQuaternion=emitterQuaternion),paddedVertexCount=len(b)//36,paddedBytesSha256=sha(b),bytesHex=b[:(12 if cutout else 4)*36].hex(),wordBits=list(struct.unpack('<'+str((12 if cutout else 4)*9)+'I',b[:(12 if cutout else 4)*36])),vertices=[dict(position=list(struct.unpack_from('<3f',b,i*36)),color=hex(struct.unpack_from('<I',b,i*36+24)[0]),uv=list(struct.unpack_from('<2f',b,i*36+28)))for i in range(12 if cutout else 4)])
        return result

    identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
    def rx(degrees,translation=(0,0,0)):
        c=math.cos(math.radians(degrees));s=math.sin(math.radians(degrees));return [1,0,0,0,0,c,s,0,0,-s,c,0,*translation,1]
    cases=[fixture('source-cutout-neutral'),fixture('square-control',cutout=False),fixture('translated',position=(2,3,-10)),fixture('size-zero',size=0),fixture('size-half',size=2),fixture('z-quarter-turn',rotation=math.pi/2),fixture('z-negative',rotation=-.73,color=0x80ff0100),fixture('camera-rotated',view=rx(35,(0,2,-8))),fixture('local-translated',local=rx(0,(4,-2,7))),fixture('local-rotated',local=rx(-27,(4,-2,-10))),fixture('guard100',guard=100)]
    for case in cases:case['name']+='-zero-quaternion'
    def rz(degrees):
        c=math.cos(math.radians(degrees));s=math.sin(math.radians(degrees));return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]
    def ry(degrees):
        c=math.cos(math.radians(degrees));s=math.sin(math.radians(degrees));return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]
    def quat(axis,degrees):
        q=[0,0,0,math.cos(math.radians(degrees)/2)];q[axis]=math.sin(math.radians(degrees)/2);return q
    unit_cases=[fixture('identity-unit-quaternions',cameraQuaternion=(0,0,0,1),emitterQuaternion=(0,0,0,1)),fixture('camera-pitch42-unit',view=rx(42),cameraQuaternion=quat(0,42),emitterQuaternion=(0,0,0,1)),fixture('camera-roll30-unit',view=rz(30),cameraQuaternion=quat(2,30),emitterQuaternion=(0,0,0,1)),fixture('camera-roll30-negative-unit',view=rz(-30),cameraQuaternion=quat(2,-30),emitterQuaternion=(0,0,0,1)),fixture('emitter-yaw23-unit',local=ry(23),cameraQuaternion=(0,0,0,1),emitterQuaternion=quat(1,23))]
    for case in unit_cases:
        for key in ['cameraQuaternion','emitterQuaternion']:assert abs(sum(x*x for x in case['inputs'][key])-1)<1e-6
    c=math.cos(math.radians(42));sn=math.sin(math.radians(42))
    physical_view=[1,0,0,0,0,c,sn,0,0,sn,-c,0,0,0,-18,1]
    unit_cases.append(fixture('supplied-browser-candidate-physical-frame',position=(0,1,0),view=physical_view,cameraQuaternion=quat(0,42),emitterQuaternion=(0,0,0,1)))
    cases+=unit_cases
    f32=lambda value:struct.unpack('<f',struct.pack('<f',value))[0]
    inactive_coefficients=[0,f32(-f32(535.8983764648438)/1000),0,0]
    for guard in [8,33]:
        cases.append(fixture(f'physical42-source-inactive-clip-guard{guard}',position=(0,1,0),view=physical_view,cameraQuaternion=quat(0,42),emitterQuaternion=(0,0,0,1),coefficients=inactive_coefficients,guard=guard))
        cases.append(fixture(f'physical42-active-clip-guard{guard}',position=(0,1,0),view=physical_view,cameraQuaternion=quat(0,42),emitterQuaternion=(0,0,0,1),coefficients=[0,-.1,0,0],guard=guard))
    expected_uv=[uv[i*2:i*2+2]for i in [0,1,2,3,0,3,4,5,0,5,6,7]]
    for case in cases:
        assert case['trace']==['0x1a7d81c','0x1a83360','0x1a83834']
        assert all(v['color']==case['inputs']['color']for v in case['vertices'])
        if case['inputs']['cutout']:assert [v['uv']for v in case['vertices']]==expected_uv
    assert [v['position']for v in cases[1]['vertices']]==[[-2,2,-10],[2,2,-10],[2,-2,-10],[-2,-2,-10]]
    return dict(nativeImage=dict(path=str(source),sha256=native_sha),sourceAsset=dict(join=prefab['join'],source=prefab['source'],renderer={k:renderer[k]for k in ['identity','byteStart','byteSize','sha256']},selectedFields={k:fields[k]for k in ['m_RenderMode','m_RenderAlignment','m_Pivot','m_Flip','m_UseTextureCutout','m_HasCutoutMesh','m_CutoutMesh','m_MinParticleSize','m_MaxParticleSize','m_NormalDirection','m_UseCustomVertexStreams','m_ApplyActiveColorSpace','m_AllowRoll']}),route=dict(dispatchRva='0x1a6fae0',jumpTableRva='0x2b04d4',jumpTableBytesHex=data(0x2b04d4,4).hex(),selectedMode0Branch='0x1a6fbb8',selectedWriterRva='0x1a7d81c',selectedPreparedFlags={'particleData+7db':False,'particleData+7dc':False,'particleData+7da':False,'config+40':False},cameraPreparerRva='0x15e93a4',depthProducerRange=['0x15e9078','0x15e90e4'],streamReaderRva='0x1a83360',interleaverRva='0x1a83834'),fixtures=cases,code=[code(a,n)for a,n in [(0x1a6fae0,0x238),(0x1a7d81c,None),(0x1a83360,None),(0x1a83834,None),(0x1a682f0,None),(0x15e93a4,0x254),(0x15e9054,0x90),(0x15e91c4,0x44),(0x15e8d20,0x58)]],endpoints=dict(cutoutAllocator='1a81eac installs prepared host staging buffer only.',cleanup='92d164 staging destructor and C47E38 free request return without engine allocator work; original writer fully reaches return.',packing='Selected default stream stride36: XYZ+0, normalXYZ+c, packedRGBA+18,UV0+1c. Native SIMD rounds count1 to4 lanes; selected first12 vertices are retained alongside full padded buffer hash.'),limits=['Prepared particle position, current size, Z rotation, packed color, camera and simulation-to-world matrices are explicit provider inputs; no random seed, pooled lifecycle, module scheduling or live camera observation is inferred.','Source renderer is mode0/alignment0 with authored cutout, no custom vertex streams, zero pivot/flip and normalDirection1. Other renderer variants are outside scope.','Controls include prepared inactive and active perspective clipping coefficients with the physically supplied42-degree frame and raw guards8/33. Original mode0 depth,clip ratio and per-axis halfsize are recorded. Coefficient ownership/actual camera width producer remains explicit; the existing original perspective coefficient producer15E91C4 is independently reusable. Guard100 control executes original suppression branch.','Prepared unit source cache scale120 and nondegenerate camera matrices only. CameraQuaternion X2 copies to RenderData+C0; emitterQuaternion X4 copies to+D0 through original15E93A4. Old11controls explicitly use zero quaternion buffers; ten additional controls use declared unit quaternions, including an explicitly supplied det-minus1 browser candidate physical frame and four clipping controls. No native camera/quaternion producer or browser matrix-to-quaternion construction is inferred.','Source flags7da/7db/7dc are explicit ordinary 2D admissions; this helper does not establish whole renderer cache construction.','Four padded SIMD particle lanes do not imply four source particles or active draw count. No GPU draw, selected LOD, alpha blend, depth test or material consumer parity is claimed.'])
