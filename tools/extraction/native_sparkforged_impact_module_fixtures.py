"""Original source impact birth and typed size/color consumers. Import is inert."""

def run_fixtures() -> dict:
    from pathlib import Path
    import hashlib
    import json
    import struct
    from elftools.elf.elffile import ELFFile
    from elftools.dwarf.callframe import FDE
    from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM
    root = Path(__file__).resolve().parents[2]
    image = root.parent / 'hok-reference/recovered/libunity-valid.so'
    raw = image.read_bytes()
    sha = lambda value: hashlib.sha256(value).hexdigest()
    image_sha = sha(raw)
    assert image_sha == '85e7f264d19b79e356666b431e51d0f8a541062c7579d7baa53bd9d10fe39a31'
    with image.open('rb') as stream:
        elf = ELFFile(stream)
        segments = [dict(s.header) for s in elf.iter_segments() if s['p_type'] == 'PT_LOAD']
        rel = {item.entry.r_offset: item.entry.r_addend for section in elf.iter_sections()
               if section['sh_type'] == 'SHT_RELA' for item in section.iter_relocations()}
        fdes = [entry for entry in elf.get_dwarf_info().EH_CFI_entries() if isinstance(entry, FDE)]
    def data(address, length):
        segment = next(s for s in segments if s['p_vaddr'] <= address and address + length <= s['p_vaddr'] + s['p_filesz'])
        offset = segment['p_offset'] + address - segment['p_vaddr']
        return raw[offset:offset + length]
    cs = Cs(CS_ARCH_ARM64, CS_MODE_ARM)
    def evidence(address):
        entry = next(e for e in fdes if e['initial_location'] <= address < e['initial_location'] + e['address_range'])
        start, length = entry['initial_location'], entry['address_range']
        value = data(start, length)
        return dict(rva=hex(start), length=length, sha256=sha(value), bytesHex=value.hex(),
                    assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}' for i in cs.disasm(value, start)])
    r = dict(raw=raw, segments=segments)
    from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UcError
    from unicorn.arm64_const import UC_ARM64_REG_FPCR, UC_ARM64_REG_LR, UC_ARM64_REG_PC, UC_ARM64_REG_S0, UC_ARM64_REG_S1, UC_ARM64_REG_S2, UC_ARM64_REG_SP, UC_ARM64_REG_TPIDR_EL0, UC_ARM64_REG_W0, UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_X2, UC_ARM64_REG_X3, UC_ARM64_REG_X4, UC_ARM64_REG_X5, UC_ARM64_REG_X6, UC_ARM64_REG_X7
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
    for s in r['segments']:
     a=s['p_vaddr']&~4095;n=((s['p_vaddr']+s['p_memsz']+4095)&~4095)-a;u.mem_map(a,n);u.mem_write(s['p_vaddr'],r['raw'][s['p_offset']:s['p_offset']+s['p_filesz']])
    u.mem_map(0x40000000,0x100000);u.mem_map(0x50000000,0x10000)
    put=lambda a,fmt,*v:u.mem_write(a,struct.pack(fmt,*v))
    reg=lambda r:u.reg_read(r)
    stubs={};events=[];cursor=0x40020000;allocations={}

    def allocate(size):
     nonlocal cursor
     a=cursor;allocations[a]=size;cursor+=(size+31)&~31;u.mem_write(a,bytes(size));u.reg_write(UC_ARM64_REG_X0,a);events.append(dict(kind='allocate',bytes=size,address=hex(a)))
    def direct(a,fn):u.mem_write(a,bytes.fromhex('c0035fd6'));stubs[a]=fn

    def copy():
     dest,src,n=[reg(k)for k in[UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2]]
     if n:u.mem_write(dest,bytes(u.mem_read(src,n)))
     events.append(dict(kind='copy',bytes=n))
    direct(0xc4acb0,lambda:allocate(reg(UC_ARM64_REG_X1)));direct(0x8cde34,lambda:allocate(reg(UC_ARM64_REG_W0)));direct(0x1be9960,copy)
    direct(0x1be99d0,copy)
    def reallocate():
     old,size=reg(UC_ARM64_REG_X1),reg(UC_ARM64_REG_X2)
     data=bytes(u.mem_read(old,min(size,allocations[old])))if old else b''
     allocate(size)
     if data:u.mem_write(reg(UC_ARM64_REG_X0),data)
     events.append(dict(kind='reallocate',old=hex(old),bytes=size))
    direct(0xc4b6e4,reallocate)
    direct(0xc47e38,lambda:events.append(dict(kind='free',allocator=hex(reg(UC_ARM64_REG_X0)),memory=hex(reg(UC_ARM64_REG_X1)))))
    put(0x1d81cf0,'<Q',1)
    def hook(uc,a,n,_):
     if a in stubs:stubs[a]()
    u.hook_add(UC_HOOK_CODE,hook)
    def call(a,x0=0,x1=0,x2=0,s0=0):
     for rr,v in[(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_X1,x1),(UC_ARM64_REG_X2,x2),(UC_ARM64_REG_SP,0x5000f000),(UC_ARM64_REG_LR,0x400f0000),(UC_ARM64_REG_FPCR,0),(UC_ARM64_REG_TPIDR_EL0,0x50008000),(UC_ARM64_REG_S0,struct.unpack('<I',struct.pack('<f',s0))[0])]:u.reg_write(rr,v)
     try:u.emu_start(a,0x400f0000,count=1000000)
     except UcError as e:raise RuntimeError(f'{e} pc={hex(reg(UC_ARM64_REG_PC))} x0={hex(reg(UC_ARM64_REG_X0))} x1={hex(reg(UC_ARM64_REG_X1))} x2={hex(reg(UC_ARM64_REG_X2))}')
     assert reg(UC_ARM64_REG_PC)==0x400f0000
     return reg(UC_ARM64_REG_X0)
    curve=call(0x934930)
    from native_sparkforged_impact_assets import read_assets
    source=read_assets();particle=next(o['data']for o in source['prefabs'][-1]['objects']if o['type']=='ParticleSystem')
    wrapper=0x40004000;key=0x40005000;put(wrapper+8,'<Q',curve)
    for k in particle['SizeModule']['curve']['maxCurve']['m_Curve']:
     put(key,'<4fi2f',k['time'],k['value'],k['inSlope'],k['outSlope'],k['weightedMode'],k['inWeight'],k['outWeight'])
     call(0x935174,wrapper,key)
    # Native constructor wrap fields2 match serialized infinity2; public WrapMode2 is a different enum.
    results=[]
    for t in[0,.1,.4,.5,.8,.8382540345191956,.9,1]:
     call(0x934fa8,wrapper,s0=t);value=struct.unpack('<f',struct.pack('<I',reg(UC_ARM64_REG_S0)))[0];results.append(dict(time=t,value=value,cacheBytesHex=bytes(u.mem_read(curve,0x38)).hex()))
    g=particle['ColorModule']['gradient']['maxGradient'];grad=call(0x9a1e4c);grad_wrapper=0x40006000;put(grad_wrapper+8,'<Q',grad)
    colors=0x40010000;alphas=0x40011000
    for i in range(g['m_NumColorKeys']):
     k=g[f'key{i}'];put(colors+i*20,'<5f',*[k[c]for c in 'rgba'],g[f'ctime{i}']/65535)
    for i in range(g['m_NumAlphaKeys']):put(alphas+i*8,'<2f',g[f'key{i}']['a'],g[f'atime{i}']/65535)
    call(0xe889cc,grad,colors,g['m_NumColorKeys']);call(0xe88b18,grad,alphas,g['m_NumAlphaKeys']);call(0x9a23fc,grad_wrapper,g['m_Mode']);call(0x9a2454,grad_wrapper,g['m_ColorSpace']&0xffffffff)
    pswrap=0x40007000;ps=0x40008000;properties=0x40009000;size_mod=0x4000a000;color_mod=0x4000b000;disabled=0x4000c000;packed=0x4000d000;out=0x4000e000;param=0x4000f000
    put(pswrap+8,'<Q',ps);put(ps+0x58,'<Q',properties);put(properties+0x730,'<Q',size_mod);put(properties+0x740,'<Q',color_mod);put(properties+0x788,'<Q',disabled);put(properties+0x798,'<Q',disabled)
    put(color_mod+8,'<B',1);put(param,'<I',1);put(param+0x10,'<Q',grad_wrapper)
    call(0x1587d94,color_mod+0x10,param)
    assert struct.unpack('<H',u.mem_read(color_mod+0x48,2))[0]==1
    installed_grad=struct.unpack('<Q',u.mem_read(color_mod+0x20,8))[0]
    assert bytes(u.mem_read(installed_grad,164))==bytes(u.mem_read(grad,164))
    put(size_mod+8,'<B',1)
    curve_param=0x40012000;put(curve_param,'<IfQQff',1,1,0,wrapper,0,0)
    call(0x15d80bc,size_mod+0x10,curve_param)
    samples=[]
    for t in[0,.1,.4,.5,.8,.8382540345191956,.9,.99999,1]:
     lifetime=particle['InitialModule']['startLifetime']['scalar'];remaining=lifetime*(1-t)
     put(packed+0x54,'<3f',4,4,4);put(packed+0x60,'<II',0xffffffff,123);put(packed+0x6c,'<ff',remaining,lifetime)
     call(0xac4aec,pswrap,packed);size=struct.unpack('<f',struct.pack('<I',reg(UC_ARM64_REG_S0)))[0]
     call(0xac4c20,pswrap,packed,out);rgba=struct.unpack('<I',u.mem_read(out,4))[0]
     samples.append(dict(time=t,remainingF32=struct.unpack('<f',u.mem_read(packed+0x6c,4))[0],initialF32=struct.unpack('<f',u.mem_read(packed+0x70,4))[0],inputPackedRgba=0xffffffff,size=size,color=hex(rgba)))
    installed_curve=struct.unpack('<Q',u.mem_read(size_mod+0x28,8))[0]
    # Original ordinary initializer with source constant inputs and explicit existing RNG lanes.
    def birth(dt, rng=None):
     rng=list(range(1,17)) if rng is None else rng
     assert len(rng)==16 and all(0<=word<=0xffffffff for word in rng)
     pr=properties;da=0x40050000;job=0x40060000;temp=0x40061000;mat=0x40062000;sp=0x5000f000
     put(job,'<QQQ',ps,temp,0x40040000);put(0x40040148,'<4f',1,1,1,0);put(temp+0x2c,'<f',particle['lengthInSec'])
     for off,value in[(0x20,particle['InitialModule']['startLifetime']['scalar']),(0x40,0),(0xa0,4),(0xc0,1),(0xe0,1),(0x100,0),(0x120,0),(0x140,particle['InitialModule']['startRotation']['scalar']),(0x160,0)]:put(pr+off+0xc,'<f',value)
     put(pr+0x144,'<H',3);put(pr+0x148,'<f',particle['InitialModule']['startRotation']['minScalar'])
     put(pr+0x88,'<4f',1,1,1,1);put(pr+0x1a0,'<16I',*rng);put(pr+0x1e0,'<I',0xffffffff);put(pr+0x1e4,'<4f',1,1,1,0);put(pr+0x208,'<ff',1,float('inf'))
     put(mat,'<16f',1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1)
     for i,off in enumerate(range(8,0x7c8,0x20)):put(da+off,'<Q',0x40070000+i*0x100)
     for off in range(0x730,0x7d0,8):put(pr+off,'<Q',disabled)
     # Disabled modules for birth snapshot isolate Initial and subsequent age/position;
     # independently evaluated Size/Color remain outside this particular control.
     put(temp+0x400,'<3f',1,0,1)
     put(da+0x18,'<Q',1);put(da+0x7d8,'<B',1);put(0x1d78690,'<B',1);put(0x1d78680,'<8H',*([128]*8));put(sp,'<QQQB',temp+0x100,0,temp+0x300,1)
     u.reg_write(UC_ARM64_REG_S1,0);u.reg_write(UC_ARM64_REG_S2,0)
     for rr,v in[(UC_ARM64_REG_X0,job),(UC_ARM64_REG_X1,temp+0x400),(UC_ARM64_REG_X2,0),(UC_ARM64_REG_X3,temp+0x500),(UC_ARM64_REG_X4,mat),(UC_ARM64_REG_X5,da),(UC_ARM64_REG_X6,0),(UC_ARM64_REG_X7,temp+0x600),(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_LR,0x400f0000),(UC_ARM64_REG_S0,struct.unpack('<I',struct.pack('<f',dt))[0])]:u.reg_write(rr,v)
     try:u.emu_start(0x15b20ac,0x400f0000,count=1000000)
     except UcError as e:raise RuntimeError(f'birth {e} pc={hex(reg(UC_ARM64_REG_PC))} lr={hex(reg(UC_ARM64_REG_LR))}')
     assert reg(UC_ARM64_REG_PC)==0x400f0000
     def lane(off,fmt='f'):
      a=struct.unpack('<Q',u.mem_read(da+off,8))[0];return list(struct.unpack('<4'+fmt,u.mem_read(a,16)))
     return dict(dt=dt,rngBefore=rng,position=[lane(x)for x in[8,0x28,0x48]],velocity=[lane(x)for x in[0x68,0x88,0xa8]],rotationZ=lane(0x228),size=lane(0x2a8),color=lane(0x368,'I'),age=lane(0x3c8),reciprocalLifetime=lane(0x3e8),rngAfter=list(struct.unpack('<16I',u.mem_read(pr+0x1a0,64))))
    births=[birth(dt)for dt in[0,.016,.066,.1]]
    rng_controls=[birth(.016,rng)for rng in [
        [0]*16,[0xffffffff]*16,
        [(0x12345678 ^ (0x9e3779b9*(i+1)))&0xffffffff for i in range(16)],
        [(0xffffffff-i*0x01020304)&0xffffffff for i in range(16)],
        [((i+1)*0x6c078965+0x12345678)&0xffffffff for i in range(16)]]]
    def burst(previous,current):
        state=0x40030000;cfg=0x40031000;output=0x40032000;b=cfg+0x50
        u.mem_write(state,bytes(0x3000))
        put(state+0xc,'<4I',1,2,3,4);put(cfg+0x48,'<I',1);put(b+8,'<f',0)
        put(b+0x14,'<H',0);put(b+0x1c,'<f',1);put(b+0x30,'<I',1)
        put(b+0x34,'<f',.01);put(b+0x38,'<f',1)
        for rr,value in [(UC_ARM64_REG_S1,current),(UC_ARM64_REG_S2,particle['lengthInSec'])]:
            u.reg_write(rr,struct.unpack('<I',struct.pack('<f',value))[0])
        count=call(0x15f6228,state,output,cfg,s0=previous)
        return dict(previous=previous,current=current,burstCount=count,
                    continuousCount=struct.unpack('<Q',u.mem_read(output,8))[0],
                    fraction=list(struct.unpack('<3f',u.mem_read(state,12))))
    bursts=[burst(*times)for times in[(0,0),(0,.016),(.016,.032),(0,.066),(0,.1)]]
    assert [row['burstCount']for row in bursts]==[0,1,0,1,1]
    assert all(row['fraction']==[1,0,1]for row in bursts if row['burstCount'])
    def step(age,dt):
        da=0x40050000;job=0x40060000;tmp=0x40061000
        put(job,'<QQ',ps,properties);put(tmp,'<Q',1);put(tmp+0x20,'<4f',*([dt]*4))
        put(properties+0x7c0,'<Q',tmp+0x100)
        for i,off in enumerate([8,0x28,0x48,0x68,0x88,0xa8,0xc8,0xe8,0x108,0x3c8,0x3e8]):
            address=0x40070000+i*0x100;put(da+off,'<Q',address)
            value=age if off==0x3c8 else 5 if off==0x3e8 else 0
            put(address,'<4f',*([value]*4))
        put(da+0x18,'<Q',4)
        for rr,value in [(UC_ARM64_REG_X0,job),(UC_ARM64_REG_X1,da),(UC_ARM64_REG_X2,0),
                         (UC_ARM64_REG_X3,tmp),(UC_ARM64_REG_X4,tmp+0x20),
                         (UC_ARM64_REG_X5,0),(UC_ARM64_REG_SP,0x5000f000)]:u.reg_write(rr,value)
        u.emu_start(0x15af6d0,0x15afa0c,count=10000)
        assert reg(UC_ARM64_REG_PC)==0x15afa0c
        address=struct.unpack('<Q',u.mem_read(da+0x3c8,8))[0]
        return dict(inputAgePercent=age,deltaSeconds=dt,agePercent=struct.unpack('<f',u.mem_read(address,4))[0],
                    stopRva='0x15afa0c-before-retirement')
    steps=[step(age,dt)for age,dt in[(8,.016),(33,.1),(99,.066),(100,.1)]]
    assert [row['agePercent']for row in steps]==[16,83,100.00000762939453,100.00000762939453]

    # The imported source has one initial particle; the native SIMD stores still
    # include padded lanes. Only lane0 is an admitted particle.
    assert all(row['size'][0] == 4 and row['reciprocalLifetime'][0] == 5 for row in births)
    assert [row['age'][0] for row in births] == [0, 8, 33, 50]
    assert samples[0]['size'] == 4 and samples[0]['color'] == '0xfffff1d7'
    assert samples[-1]['color'] == '0xff0003'
    assert struct.unpack('<H', u.mem_read(size_mod + 0x14, 2))[0] == 1
    assert u.mem_read(size_mod + 0x16, 1)[0] & 1
    assert struct.unpack('<II', u.mem_read(curve + 0x58, 8)) == (2, 2)
    selected = {'UnityEngine.AnimationCurve::Internal_Create', 'UnityEngine.AnimationCurve::AddKey_Internal_Injected',
                'UnityEngine.AnimationCurve::Evaluate', 'UnityEngine.Gradient::Init',
                'UnityEngine.Gradient::set_mode', 'UnityEngine.Gradient::set_colorSpace',
                'UnityEngine.ParticleSystem::GetParticleCurrentSize', 'UnityEngine.ParticleSystem::GetParticleCurrentColor_Injected',
                'UnityEngine.ParticleSystem/MainModule::get_flipRotation_Injected'}
    registrations = []
    for name_base, target_base, count in [(0x1c030c8, 0x1c0a918, 3850), (0x1c1dbf0, 0x1c1f638, 841)]:
        for i in range(count):
            cell = name_base + i * 8
            name = data(rel[cell], 256).split(b'\0')[0].decode()
            if name in selected:
                registrations.append(dict(name=name, nameCellRva=hex(cell), targetCellRva=hex(target_base + i * 8),
                                          targetRva=hex(rel[target_base + i * 8])))
    assert {row['name'] for row in registrations} == selected
    coefficients = list(struct.unpack('<9f', u.mem_read(installed_curve + 0x70, 36)))
    native_gradient = bytes(u.mem_read(grad, 164))
    return dict(schemaVersion=1, authority='Original retained source instructions in offline ARM64 FPCR0 controls; no target operations.',
        nativeImage=dict(path=str(image), sha256=image_sha),
        sourceAsset=dict(prefab=source['prefabs'][-1]['join'],
                         particleIdentity=next(o['identity'] for o in source['prefabs'][-1]['objects'] if o['type']=='ParticleSystem'),
                         initial=particle['InitialModule'], size=particle['SizeModule'], color=particle['ColorModule']),
        icallRegistrations=registrations,
        size=dict(originalCurveConstructor=True, originalKeyInsertion=True, originalTypedMinMaxConverter=True,
                  sourceInfinityValues=[2,2], nativeWrapValues=[2,2],
                  nativeCurveBytesHex=bytes(u.mem_read(installed_curve, 0x98)).hex(),
                  moduleBytesHex=bytes(u.mem_read(size_mod, 0x74)).hex(),
                  optimized=True, coefficients=coefficients,
                  curveKeyBytesHex=bytes(u.mem_read(struct.unpack('<Q',u.mem_read(curve+0x38,8))[0],84)).hex(),
                  evaluateControls=results),
        color=dict(originalGradientConstructor=True, originalActiveKeySetters=True, originalTypedMinMaxConverter=True,
                   nativeGradientBytesHex=native_gradient.hex(), nativeGradientSha256=sha(native_gradient),
                   mode=1, activeColorKeyCount=2, activeAlphaKeyCount=3, unusedSlotsAreNotKeys=True),
        currentValueControls=samples,
        birth=dict(sourceInitialInputs=[.20000000298023224,0,4], rotationZMode=3,
                   rotationConstants=[6.283185005187988,-6.283185005187988],
                   preparedRngLanes=list(range(1,17)), sourceDefaultEmissionColor='0xffffffff',
                   sourceDefaultSizeSpeedLifetimeMultipliers=[1,1,1],
                   positiveBurstFraction=[1,0,1], activeParticleCount=1, allocatedSimdLanes=4,
                   zeroDeltaControlIsInitializerOnly=True, overLifetimeModulesDisabledForBirthControl=True,
                   preparedFlipRotation=0, serializedRandomizeRotationDirection=particle['InitialModule']['randomizeRotationDirection'],
                   serializedFlipRotationAliasProved=False, preparedRotationOffset=0,
                   fixtures=births, rngControls=rng_controls, burstControls=bursts, stepControls=steps),
        events=events,
        code=[evidence(a)for a in [0x934930,0x935174,0x934fa8,0xe8b1d8,0x9a1e4c,0xe889cc,0xe88b18,
                  0x9a23fc,0x9a2454,0x1587d94,0x1583558,0x15d80bc,0xac4aec,0xac4c20,0x160a524,
                  0x15f4944,0x15f4438,0xe88dc8,0x15b20ac,0x15af6d0,0x15f6228,0x15f5fc8,0xf9ecd4,0xaccccc]],
        endpoints=['Allocation C4ACB0 sizeX1 and 8CDE34 sizeW0 return fresh zeroed synthetic memory.',
                   'Reallocation C4B6E4 receives allocatorX0, memoryX1, sizeX2, alignmentX3, labelW4; preserves the min(old,new) byte prefix.',
                   'Native vector/key/curve/gradient algorithms execute; allocator, free, memcpy1BE9960 and memmove1BE99D0 are supplied memory endpoints.',
                   'Native module and current-value objects are prepared with typed handles, enabled source modules and disabled speed modules.',
                   'Birth uses an explicit fresh ordinary interval, native default multipliers, source constant channels and supplied16-lane RNG state. Size/Color modules are disabled for that isolated birth control.',
                   'Current-value APIs use explicit remaining/initial lifetime inputs. Their construction from live renderer age and full serialized loader are not executed.'],
        limits=['Selected original revision only; no current native particle, pool/LOD, live scheduling or GPU observation.',
                'Native optimized size converter has nonzero endpoint rounding residue; no forced zero at age1.',
                'Gradient active RGB/alpha keys are initialized by original setters; inactive serialized slots are retained in source assets and are not interpreted as keys.',
                'Serialized infinity2 matches the native constructor wrap2; public WrapMode2 has a different enum mapping and is not used to initialize it.',
                'Typed MainModule.flipRotation getter reads properties180; serialized randomizeRotationDirection0 is retained but its Transfer alias is not authenticated. Native birth uses explicit flipRotation0/offset0.',
                'First birth and current-value controls are separate source stages. Native retirement, full renderer-age bridge and active module transfer/overrides remain outside these controls.'])
