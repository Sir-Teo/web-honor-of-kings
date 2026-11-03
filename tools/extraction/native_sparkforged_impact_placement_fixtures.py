"""Tick-specific impact placement fragments; import has no reads, emulation or writes."""

def run_fixtures() -> dict:
    from pathlib import Path
    import hashlib, json, sqlite3, struct, sys
    from elftools.elf.elffile import ELFFile
    from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM
    from unicorn import arm64_const as R
    root=Path(__file__).resolve().parents[2];ref=root.parent/'hok-reference';rec=ref/'recovered'
    sys.path.insert(0,str(root/'tools/extraction'))
    import build_native_critical_hit as core
    sha=lambda b:hashlib.sha256(b).hexdigest()
    ilpath=rec/'libil2cpp-valid.so';ilraw=ilpath.read_bytes()
    assert sha(ilraw)=='b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86'
    with ilpath.open('rb')as f:
        elf=ELFFile(f);segments=[(s['p_vaddr'],s['p_offset'],s['p_filesz'])for s in elf.iter_segments()if s['p_type']=='PT_LOAD']
    def ilbytes(a,n):
        v,o,z=next(s for s in segments if s[0]<=a and a+n<=s[0]+s[2]);return ilraw[o+a-v:o+a-v+n]
    def capture(path):
        b=path.read_bytes();r=json.loads(path.with_suffix('.bin.json').read_bytes())
        assert len(b)==r['length'] and sha(b)==r['sha256']
        return dict(path=str(path),sha256=sha(b),bytesHex=b.hex(),receipt=r)
    defaults=[capture(rec/'hou-yi-vfx-runtime'/n)for n in ['hou-yi-default-bind-rotation-1028-a.bin','hou-yi-default-bind-name-1028-a.bin','hou-yi-default-bind-name-holder-1028-a.bin','hou-yi-default-bind-name-value-1028-a.bin']]
    quat=bytes.fromhex(defaults[0]['bytesHex']);assert struct.unpack('<4f',quat)==(0,0,0,1)
    assert int(defaults[0]['receipt']['address'],16)-0x72faec6000==0x4c01330
    assert struct.unpack('<Q',bytes.fromhex(defaults[1]['bytesHex']))[0]==int(defaults[2]['receipt']['address'],16)
    assert struct.unpack('<Q',bytes.fromhex(defaults[2]['bytesHex']))[0]==int(defaults[3]['receipt']['address'],16)
    assert bytes.fromhex(defaults[3]['bytesHex'])==bytes(16)
    unitCaptures=[capture(ref/'android-runtime'/(n+'.bin'))for n in ['movement-display-position-scale-pointer','movement-display-position-scale-float']]
    assert int(unitCaptures[0]['receipt']['address'],16)-0x72faec6000==core.rel[0x49b03b0]
    assert struct.unpack('<Q',bytes.fromhex(unitCaptures[0]['bytesHex']))[0]==int(unitCaptures[1]['receipt']['address'],16)
    unit=bytes.fromhex(unitCaptures[1]['bytesHex']);assert unit.hex()=='6f12833a'
    def direct(v,a,fn):
        v.ensure(a,4);v.u.mem_write(a,bytes.fromhex('c0035fd6'));v.stubs[a]=(hex(a),fn)
    def managed(v,a,n):v.ensure(a,n);v.u.mem_write(a,ilbytes(a,n))
    def ctor():
        v=core.VM();obj=0x200000;v.u.mem_write(obj,b'\xa5'*0x198)
        v.code(0x28ee41c,0x19c);direct(v,0x1f6be8c,lambda m:None)
        v.q(0x49b0068,0x201000);v.q(0x201000,0x202000);v.u.mem_write(0x202000,bytes(16));v.ensure(0x4c01330,16);v.u.mem_write(0x4c01330,quat)
        for a in[0x102dc50,0x102bc60,0x102cde0,0x102c7f0,0x102c0d0]:v.ensure(a,16);v.u.mem_write(a,core.data(a,16))
        v.stub(0x4a51488,lambda m:m.u.mem_write(m.u.reg_read(R.UC_ARM64_REG_X0),bytes(16)))
        v.reg(R.UC_ARM64_REG_X0,obj);v.start(0x28ee41c)
        return bytes(v.u.mem_read(obj,0x198))
    template=ctor();schemaPath=ref/'android-runtime/age-damage-schemas/schemas.json'
    schema=next(c for c in json.loads(schemaPath.read_bytes())['classes']if c['eventClass']=='AGE::TriggerParticleTick')
    assert schema['propertyCount']==81
    names=['targetId','objectSpaceId','resourceName','bindPosOffset','bindRotOffset','scaling','rootScale','bAdjustPosOffsetY','bUseActorBulletHeightOffset','bRootScaleByNum','bResetBornScale','bIgnoreActorExtraScale']
    fields=[p for p in schema['properties']if p['name']in names]
    assert {p['name']:p['nativeFieldOffset']for p in fields}==dict(targetId=0xdc,objectSpaceId=0xe0,resourceName=0x48,bindPosOffset=0xb8,bindRotOffset=0x68,scaling=0xc4,rootScale=0xd0,bAdjustPosOffsetY=0x177,bUseActorBulletHeightOffset=0x178,bRootScaleByNum=0x17d,bResetBornScale=0x17f,bIgnoreActorExtraScale=0x183)
    assert template[0x177]==1 and template[0x178]==template[0x17d]==template[0x17f]==0
    assert template[0x68:0x78]==quat
    def roles(spaceIndex):
        v=core.VM();v.ensure(0x30ff00,0x300);calls=[]
        templRef,templ,frameRef,frame=0x200000,0x201000,0x202000,0x203000
        v.q(templRef,templ);v.u.mem_write(templ,template);v.w(templ+0xdc,1);v.w(templ+0xe0,spaceIndex);v.q(frameRef,frame)
        objects={};actors={}
        for index,base in[(1,0x204000),(0,0x208000)]:
            objectRef,obj,actorRef,actor=base,base+0x1000,base+0x2000,base+0x3000
            for handle,value in[(objectRef,obj),(actorRef,actor)]:v.q(handle,value);v.w(handle+8,7);v.w(value+0xc,7)
            v.w(obj+0x30,101 if index==1 else 201);objects[index]=objectRef;actors[index]=actorRef
        def getter(m,kind):
            index=m.u.reg_read(R.UC_ARM64_REG_W1);calls.append(dict(kind=kind,index=index));m.reg(R.UC_ARM64_REG_X0,(objects if kind=='object'else actors)[index])
        v.stub(0x4ad0400,lambda m:getter(m,'object'));v.stub(0x4ad03f0,lambda m:getter(m,'actor'))
        for a,n in[(0x2c842a0,0x88),(0x2c84410,0x84),(0x2c84980,0x74),(0x2fa2dc8,8)]:v.code(a,n)
        v.slot(0x4ae9590,0x2fa2dc8)
        v.reg(R.UC_ARM64_REG_X19,templRef);v.reg(R.UC_ARM64_REG_X20,frameRef);v.reg(R.UC_ARM64_REG_X26,0x20c000);v.start(0x2c842a0,0x2c84328)
        targetObjectRef=v.u.reg_read(R.UC_ARM64_REG_X24)
        v.reg(R.UC_ARM64_REG_X0,templ);v.start(0x2c84410,0x2c84494)
        v.reg(R.UC_ARM64_REG_X24,targetObjectRef);v.start(0x2c84980,0x2c849f4)
        ids=list(struct.unpack('<2I',v.u.mem_read(0x30ff00+0xf8,8)))
        assert calls==[dict(kind='object',index=1),dict(kind='actor',index=1),dict(kind='object',index=spaceIndex),dict(kind='actor',index=spaceIndex)]
        assert ids==[101,101 if spaceIndex==1 else 201]
        return dict(targetId=1,objectSpaceId=spaceIndex,calls=calls,info68TargetVirtualID=ids[0],info6cObjectSpaceVirtualID=ids[1],qualification='Original literal/reference-reader blocks and generation/virtualID stores with supplied native indexed objects; selected both1 plus counterfactual objectSpace0.')
    roleControls=[roles(1),roles(0)]
    def empty_context_clone():
        v=core.VM();src,dst,srcRef=0x200000,0x201000,0x202000
        v.u.mem_write(src+0xf0,b'\xa5'*32)
        v.code(0x2f8e88c,0x1c);v.reg(R.UC_ARM64_REG_X19,src);v.reg(R.UC_ARM64_REG_X21,src);v.reg(R.UC_ARM64_REG_Q0,0);v.start(0x2f8e88c,0x2f8e8a8)
        header=bytes(v.u.mem_read(src+0xf0,32));assert struct.unpack_from('<I',header,0x1c)[0]==0
        for a,n in[(0x2f8f410,16),(0x2c35510,0x44),(0x2c355f8,0x1c),(0x2c357b0,0x8c),(0x2c35614,0x38)]:v.code(a,n)
        for s,t in[(0x4ac5328,0x2c355f8),(0x4ac5388,0x2c357b0),(0x4ac5338,0x2c35614)]:v.slot(s,t)
        v.q(srcRef,src);v.reg(R.UC_ARM64_REG_X0,dst);v.reg(R.UC_ARM64_REG_X1,srcRef);v.reg(R.UC_ARM64_REG_X8,0x2c35510);v.start(0x2f8f410,0x2f8f420)
        assert v.read(dst+0xf0+0x1c)==0
        return dict(constructorMapHeaderHex=header.hex(),cloneCount=v.read(dst+0xf0+0x1c),qualification='Original F0 constructor writes with Q0zero as set upstream at2F8E718; original copy/clear/reserve/assign path for empty source. Fresh/empty-parent case, not a current map observation.')
    def adjust(rows):
        v=core.VM();sp=0x30ff00;v.ensure(sp,0x500)
        event,templ,targetRef,target,contextRef,context,array=range(0x200000,0x207000,0x1000)
        v.code(0x2c8543c,0x274);v.ensure(0x2c84fa0,4)
        v.code(0x2c3bc3c,0x70);v.code(0x2c359fc,0x6c);v.slot(0x4ac53c8,0x2c359fc)
        v.q(event,templ);v.u.mem_write(templ,template);v.u.mem_write(templ+0xb8,struct.pack('<3f',0,1,0))
        v.q(targetRef,target);v.w(targetRef+8,7);v.w(target+0xc,7);v.w(target+0x34,42)
        v.q(contextRef,context);v.w(contextRef+8,7);v.w(context+0xc,7)
        v.q(context+0xf0,array);v.w(context+0xf0+0x1c,len(rows))
        for i,(key,value) in enumerate(rows):v.u.mem_write(array+8*i,struct.pack('<Ii',key,value))
        v.q(sp+0x2a8,targetRef);v.q(sp+0x38,targetRef)
        v.q(0x49b03b0,0x207000);v.q(0x207000,0x208000);v.u.mem_write(0x208000,unit)
        v.reg(R.UC_ARM64_REG_X19,event);v.reg(R.UC_ARM64_REG_X29,sp+0x90);v.reg(R.UC_ARM64_REG_X23,contextRef);v.start(0x2c8543c,0x2c84fa0)
        out=list(struct.unpack('<3f',v.u.mem_read(sp+0x120,12)))
        return dict(contextMapRows=[list(p)for p in rows],targetKey42=True,outputBindPosOffset=out,branch='default adjusttrue/useActorBulletHeightfalse; original map lookup plus f32 raw*.001 overwritesY only on hit')
    adjustments=[adjust([]),adjust([(99,500)]),adjust([(42,1200)]),adjust([(42,-250)])]
    assert [x['outputBindPosOffset']for x in adjustments]==[[0,1,0],[0,1,0],[0,1.2000000476837158,0],[0,-.25,0]]
    def pose(matrix,rotation,offset,label):
        v=core.VM();obj,transform,cls=0x200000,0x201000,0x202000
        managed(v,0x5c28b9c,0xd8);managed(v,0xbeb48e8,0x88);managed(v,0xc329db4,0x74)
        v.q(0xec31678,0xbeb48e8);v.q(0xec5ff10,0xc329db4);v.q(0xed59e20,cls);v.w(cls+0xe0,1)
        v.q(obj+0x130,transform);v.u.mem_write(obj+0x1e0,struct.pack('<3f',*offset));v.u.mem_write(obj+0x1ec,quat)
        v.stub(0xec335b8,lambda m:m.reg(R.UC_ARM64_REG_W0,1))
        v.stub(0xec34838,lambda m:m.u.mem_write(m.u.reg_read(R.UC_ARM64_REG_X8),struct.pack('<16f',*matrix)))
        def rotation_getter(m):
            for i,x in enumerate(rotation):m.reg(R.UC_ARM64_REG_S0+i,struct.unpack('<I',struct.pack('<f',x))[0])
        v.stub(0xec347a0,rotation_getter)
        v.reg(R.UC_ARM64_REG_X19,obj);v.reg(R.UC_ARM64_REG_X20,obj+0x150);v.reg(R.UC_ARM64_REG_X25,obj+0x11c);v.reg(R.UC_ARM64_REG_X29,0x30fe00)
        v.start(0x5c28b9c,0x5c28c70)
        position=list(struct.unpack('<3f',v.u.mem_read(obj+0x110,12)));orientation=list(struct.unpack('<4f',v.u.mem_read(obj+0x11c,16)))
        writes=[]
        def output(m,n):return [struct.unpack('<f',struct.pack('<I',m.u.reg_read(R.UC_ARM64_REG_S0+i)))[0]for i in range(n)]
        managed(v,0x5c29684,0x44);v.stub(0xec34728,lambda m:writes.append(dict(kind='localPosition',value=output(m,3))));v.stub(0xec347b8,lambda m:writes.append(dict(kind='localRotation',value=output(m,4))))
        v.reg(R.UC_ARM64_REG_X20,obj);v.reg(R.UC_ARM64_REG_X21,0x203000);v.start(0x5c29684,0x5c296c8)
        assert writes==[dict(kind='localPosition',value=position),dict(kind='localRotation',value=orientation)]
        return dict(label=label,targetMatrixColumnMajor=matrix,targetWorldRotation=rotation,offset=offset,calculatedWorldPosition=position,calculatedWorldRotation=orientation,callbackWrites=writes)
    q=.7071067811865476
    poses=[pose([1,0,0,0,0,1,0,0,0,0,1,0,10,20,30,1],[0,0,0,1],[0,1,0],'translation'),pose([0,0,-2,0,0,3,0,0,4,0,0,0,10,20,30,1],[0,q,0,q],[0,1,0],'yaw and nonuniform scale'),pose([0,2,0,0,-3,0,0,0,0,0,4,0,10,20,30,1],[0,0,q,q],[0,1,0],'roll and nonuniform scale'),pose([1,0,0,0,0,1,0,0,0,0,1,0,10,20,30,1],[0,0,0,1],adjustments[2]['outputBindPosOffset'],'adjusted Y provider')]
    assert [p['calculatedWorldPosition']for p in poses]==[[10,21,30],[10,23,30],[7,20,30],[10,21.200000762939453,30]]
    sourcePath=root/'public/reference/native-equipment/sparkforged-visual.json';visual=json.loads(sourcePath.read_bytes());track=next(t for t in visual['assets']['program']['e3']['tracks']if t['eventClass']=='AGE::TriggerParticleTick')
    assert [p['value']for p in track['events'][0]['properties']]==[1,1,'prefab_skill_effects/tongyong_effects/tongyong_hurt/zhuangbei_shandian_02',[0,1,0]]
    contextPagePath=ref/'android-runtime/movement-native-class-name-page-0x7373c20000.bin';contextPage=contextPagePath.read_bytes();contextReceipt=json.loads(contextPagePath.with_suffix('.bin.json').read_bytes())
    assert sha(contextPage)==contextReceipt['sha256'] and len(contextPage)==contextReceipt['length']==65536
    contextDescriptor=contextPage[0x9290:0x9290+0x168]
    assert struct.unpack_from('<I',contextDescriptor,0x18)[0]==0xc0069666
    assert struct.unpack_from('<Q',contextDescriptor,0x160)[0]==0x72faec6000+0x39c1d6c
    contextFactoryBinding=dict(className='SGSkill::SkillUseContext',pagePath=str(contextPagePath),pageSha256=sha(contextPage),receipt=contextReceipt,descriptorAddress='0x7373c29290',sliceOffset=0x9290,descriptorBytesHex=contextDescriptor.hex(),factoryRva='0x39c1d6c',poolFactoryRva='0x39c1cb4',placementRva='0x3a6ca48',constructorRva='0x2f8e6c0',mapOffset='0xf0',cloneSourceRva='0x2f8f288',cloneMapCallRva='0x2f8f410',qualification='Original descriptor/factory/placement/constructor source join and empty clone fragment. Current component lookup and map state remain supplied.')
    dependencies=[]
    for n in['angela-s1-age-placement.json','angela-s1-pool-contract.json','hou-yi-cache-producer.json','angela-s3-instance-arithmetic.json']:
        p=root/'public/reference/native-projectiles'/n;dependencies.append(dict(path=str(p.relative_to(root)),sha256=sha(p.read_bytes())))
    nativeWindows=[('whole Tick template ctor',0x28ee41c,0x19c),('Tick template placement',0x28ee3d8,0x18),('native target index readers',0x2c842a0,0x88),('native object-space index readers',0x2c84410,0x84),('virtual IDs to Info68/6C',0x2c84980,0x74),('Tick quaternion to Info9C',0x2c85110,0x38),('Tick rootScale to InfoD0',0x2c84b5c,0x4c),('original literal-offset and Y adjustment',0x2c8543c,0x274),('whole sorted-map value getter',0x2c3bc3c,0x70),('whole sorted-map binary search',0x2c359fc,0x6c),('SUC descriptor factory thunk',0x39c1d6c,12),('SUC pool factory',0x39c1cb4,0xb8),('SUC placement callback',0x3a6ca48,16),('whole SUC constructor source',0x2f8e6c0,0x26c),('SUC clone source selects mapcopy',0x2f8f288,0x30),('SUC constructor zeros Q0',0x2f8e718,12),('SUC constructor F0 map fields',0x2f8e88c,0x1c),('SUC clone F0 call',0x2f8f410,16),('whole map copy',0x2c35510,0x44),('whole map clear',0x2c355f8,0x1c),('whole map assign',0x2c357b0,0x8c),('map reserve zero-capacity path',0x2c35614,0x38)]
    managedWindows=[('ordinary current target matrix and quaternion branch',0x5c28b9c,0xd8),('whole MultiplyPoint',0xbeb48e8,0x88),('whole quaternion product',0xc329db4,0x74),('callback writes local pose',0x5c29684,0x44),('callback target parenting',0x5c29844,0x90),('whole SetParticleParent',0x6a2fafc,0x16c),('parent forwarding',0xbedc3a0,0x48),('parentInternal forwarding',0xbedc3d8,12),('one-argument SetParent true',0xbedc440,20),('callback root-scale multiply',0x5c29f24,0x54)]
    decoder=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
    def window(n,a,l,managed=False):
        b=ilbytes(a,l)if managed else core.data(a,l);return dict(name=n,rva=hex(a),length=l,sha256=sha(b),bytesHex=b.hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in decoder.disasm(b,a)])
    pointerPath=rec/'runtime-pointer-slots.sqlite';db=sqlite3.connect('file:'+str(pointerPath)+'?mode=ro',uri=True);expected={0xec31678:0xbeb48e8,0xec5ff10:0xc329db4,0xec34838:0xbedc570,0xec347a0:0xbedc0b8,0xec34728:0xbedbb00,0xec347b8:0xbedc160,0xea1b228:0x6a2fafc,0xec347f8:0xbedc2f8,0xec34818:0xbedc440}
    for a,t in expected.items():assert db.execute('select target_rva from slots where slot_rva=?',(a,)).fetchone()[0]==t
    db.close()
    return dict(schemaVersion=1,targetCalls=0,authority='Original Tick-specific typed schema/constructor/producer fragments and original managed pose arithmetic; no target calls or active placement observation.',nativeImage=core.manifest,managedImage=dict(path=str(ilpath),sha256=sha(ilraw)),selectedSource=dict(path=str(sourcePath),sha256=sha(sourcePath.read_bytes()),track=track),typedSchema=dict(path=str(schemaPath),sha256=sha(schemaPath.read_bytes()),className=schema['eventClass'],templateClass=schema['templateClass'],propertyCount=81,fields=fields),initializedDefaultCaptures=defaults,unitCaptures=unitCaptures,constructor=dict(bytesHex=template.hex(),bindRotation=list(struct.unpack('<4f',template[0x68:0x78])),scaling=list(struct.unpack('<3f',template[0xc4:0xd0])),rootScaleLiteralModel=list(struct.unpack('<3f',template[0xd0:0xdc])),bools={p['name']:bool(template[p['nativeFieldOffset']])for p in fields if p['nativeValueTypeName']=='bool'},qualification='Retained ELF constants, historical initialized quaternion/zero StringID and neutral custom string-param endpoints. Effective Tick rootScale is not admitted from this literal model.'),roleControls=roleControls,contextFactoryBinding=contextFactoryBinding,emptyContextClone=empty_context_clone(),adjustmentControls=adjustments,poseControls=poses,joins=dict(targetId=dict(templateOffset='0xdc',index=1,objectGetter='0x4ad0400→0x2d27310',virtualIdGetter='0x4ae9590→0x2fa2dc8',infoOffset='0x68'),objectSpaceId=dict(templateOffset='0xe0',index=1,infoOffset='0x6c'),bindPosOffset=dict(templateOffset='0xb8',infoOffset='0x90',wrapperOffset='0x1e0'),bindRotOffset=dict(templateOffset='0x68',infoOffset='0x9c',wrapperOffset='0x1ec'),rootScale=dict(templateOffset='0xd0',infoOffset='0xd0',wrapperOffset='0x220',effectiveValueAdmitted=False)),nativeCode=[window(*w)for w in nativeWindows],managedCode=[window(*w,True)for w in managedWindows],sourceLiterals=[dict(rva=hex(a),bytesHex=core.data(a,16).hex(),sha256=sha(core.data(a,16)))for a in[0x102dc50,0x102bc60,0x102cde0,0x102c7f0,0x102c0d0]],relocations=dict(native=[dict(slot=hex(a),target=hex(core.rel[a]))for a in[0x4ac53c8,0x4ac5308,0x4ac5328,0x4ac5338,0x4ac5388,0x4ad0400,0x4ad03f0,0x4ae9590,0x49b03b0,0x4b6c718,0x49e2da0,0x4b758d8,0x49fcac0]],managedPointerSource=dict(path=str(pointerPath),sha256=sha(pointerPath.read_bytes()),rows=[dict(slot=hex(a),target=hex(t))for a,t in expected.items()])),dependencies=dependencies,endpoints=dict(nativeContext='Generation-valid prepared context and target; original sorted uint32→int32 map executes on supplied rows, key from target+34. Typed map producer/current contents not observed.',pose='Prepared current target localToWorld matrix and world quaternion getters; original MultiplyPoint and quaternion product execute. Binding-name-empty/target-root selection admitted separately.',callback='Original localPosition/localRotation setter calls recorded. Engine hierarchy composition, staging/target parenting and incoming pool history are not executed.',template='Source ELF literal bytes only; historical bind quaternion and zero StringID captured. Neutral string-parameter constructors exclude custom-number scaling.',browser='A fresh identity-parent browser root, actor matrix/scale1, fixed LOD and browser scheduler are explicit integration admissions, not native observations.'),limits=['Default bAdjustPosOffsetY=true is honored. Map miss retains authoredY1; map hit replacesY with raw override*.001. Do not substitute CharInfo.iBulletHeight for this default map branch.','Fresh SUC construction and empty-parent F0 clone support conditional empty override maps; later writers, reuse/reset and actual current context state remain independent.','Tick rootScale literal model differs from normal TriggerParticle defaults. No final emitted/effective Tick root scale or source actor root scale claimed.','Managed binding-name conversion/current target object, successful resource callback, pooling and frame order remain explicit source boundaries.','Calculated world rotation is written as localRotation before reparent(true); identity incoming parent is required to equate final initial world rotation to the calculated value.','Source callback later multiplies root localScale by Info.rootScale and applies separate particle scaling. Cache scalingMode and current emitter hierarchy remain downstream; no scalar is inferred from screenshots.'])
