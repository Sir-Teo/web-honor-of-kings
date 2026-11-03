"""Offline ordinary Sparkforged SpawnObject requested-pose fixtures."""
from pathlib import Path
import hashlib
import json
import struct
import sys


def run_fixtures() -> dict:
    ROOT=Path(__file__).resolve().parents[2]
    sys.path.insert(0,str(ROOT/'tools/extraction'))
    from build_native_critical_hit import VM,data,rel,dis,manifest
    from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X3,UC_ARM64_REG_X8,UC_ARM64_REG_X19,UC_ARM64_REG_X20,UC_ARM64_REG_X21,UC_ARM64_REG_X23,UC_ARM64_REG_SP
    def pose_fixture(target,parentpos,forward,valid_parent=True,target_flag=False):
     v=VM();c,t,ctx,parent,tr,out,vt,up=range(0x200000,0x208000,0x1000)
     for a,n in[(0x2e019f0,0x1a70),(0x4334b1c,0x14c),(0x4334c68,0x14c)]:v.code(a,n)
     for a,b in[(0x4bf02c8,0x4334b1c),(0x4bf02f8,0x4334c68)]:v.slot(a,b)
     def vector(a,x):v.u.mem_write(a,struct.pack('<3iBB',*x,0,1))
     v.q(c+0x10,t);v.q(c+0xa0,parent);v.w(c+0xa8,7);v.w(parent+0xc,7);v.q(parent+0x250,tr);v.q(tr,vt);vector(tr+0x90,forward);vector(tr+0x50,parentpos);vector(c+0x38,target);vector(c+0x48,[0,0,0]);vector(c+0x58,[0,0,0]);v.q(c+0xd0,ctx);v.w(c+0xd8,8);v.w(ctx+0xc,8)
     v.u.mem_write(t+0x145,bytes([target_flag]));v.q(c+0xa0,parent if valid_parent else 0);v.u.mem_write(t+0x152,b'\x01');v.u.mem_write(t+0x156,b'\x01');v.q(0x49b0438,up);v.q(up,up+0x100);vector(up+0x100,[0,1000,0])
     v.stub(vt+0x98,lambda m:m.reg(UC_ARM64_REG_X0,tr+0x50));v.stub(0x4b523f8,lambda m:m.reg(UC_ARM64_REG_X0,tr+0x50))
     vector(out,[0,0,0]);vector(out+32,[0,0,1000])
     for reg,x in[(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_X2,out+32),(UC_ARM64_REG_X3,0)]:v.reg(reg,x)
     v.start(0x2e019f0)
     result=dict(validObjectSpace0=valid_parent,targetPositionFlag=target_flag,target=target,parentpos=parentpos,forward=forward,outputPosition=list(struct.unpack('<3i',v.u.mem_read(out,12))),outputForward=list(struct.unpack('<3i',v.u.mem_read(out+32,12))),externalCalls=v.calls)
     assert result['outputPosition']==(parentpos if valid_parent else target if target_flag else[0,0,0])
     assert result['outputForward']==(forward if valid_parent else[0,0,1000])
     return result
    from unicorn.arm64_const import UC_ARM64_REG_X22

    def role_copy_fixture(source,target):
        v=VM();v.ensure(0x310000,0x1000);payload,use,execution,target_ref=0x200000,0x201000,0x202000,0x203000
        for a,n in[(0x2e97a78,0x30),(0x2e98190,12),(0x2fdddf8,0x18),(0x2f8ef00,8),(0x2f8ef84,8)]:v.code(a,n)
        v.q(payload+0x40,source);v.w(payload+0x48,7);v.w(source+0xc,7);v.w(source+8,100)
        v.reg(UC_ARM64_REG_X23,payload);v.start(0x2e97a78,0x2e97aa8)
        stack=0x30ff00;staged=struct.unpack('<Q',v.u.mem_read(stack+0x110,8))[0];assert staged==source
        v.reg(UC_ARM64_REG_X19,use);v.reg(UC_ARM64_REG_X8,staged);v.start(0x2e98190,0x2e9819c)
        v.q(target_ref,target);v.w(target_ref+8,9);v.q(target_ref+0x10,0)
        v.reg(UC_ARM64_REG_X22,target_ref);v.reg(UC_ARM64_REG_X23,use);v.start(0x2fdddf8,0x2fdde10)
        v.reg(UC_ARM64_REG_X21,use);v.reg(UC_ARM64_REG_X20,execution);v.start(0x2f8ef00,0x2f8ef08);v.start(0x2f8ef84,0x2f8ef8c)
        actual_source=struct.unpack('<Q',v.u.mem_read(execution+0x130,8))[0];actual_target=struct.unpack('<Q',v.u.mem_read(execution+0x118,8))[0]
        assert actual_source==source and actual_target==target
        return dict(source=hex(source),target=hex(target),execution130=hex(actual_source),execution118=hex(actual_target),contract='Original valid Hurt40 staging,33 source78 copy,direct Buff target60 copy and initializer scalar pointer copies. These bounded spans do not execute full allocation/initializer/action activation.')
    program=json.loads((ROOT/'public/reference/native-equipment/sparkforged-program.json').read_bytes())
    selected=next(p for p in program['programs']if p['key']=='f61d73b0c455280e')
    birth=next(t for t in selected['tracks']if t['eventClass']=='AGE::SpawnObjectDuration')
    fields={p['name']:p['value']for p in birth['events'][0]['properties']}
    assert fields==dict(targetId=2,objectSpaceId=0,targetPosition=dict(reference='_TargetPos'))
    ranges=[('whole ordinary spawn helper',0x2e019f0,0x1a70),('pure cross',0x4334b1c,0x14c),('pure affine',0x4334c68,0x14c),('spawn snapshots reference',0x2dfdf74,0x134),('spawn constructor defaults',0x2892224,0x98)]
    role_ranges=[('33 retains Hurt40 source',0x2e97a78,0x40),('33 sets SkillUseContext78 source',0x2e98190,0x30),('SkillUseContext child creation',0x2fddcc8,0x2e8),('whole SkillUseContext initializer',0x2f8edb4,0x4d4),('BuffContext ordered action actors',0x36ac158,0xf4)]
    paths=['public/reference/native-equipment/sparkforged-program.json','public/reference/native-combat/basic-attack-birth.json','public/reference/native-combat/hou-yi-s2-spawn.json']
    cases=[pose_fixture(a,p,f)for a,p,f in[([9000,100,8000],[1000,200,3000],[0,0,1000]),([-9000,100,-8000],[1000,200,3000],[600,0,800])]]
    cases.extend([pose_fixture([9000,100,8000],[1000,200,3000],[0,0,1000],False,flag)for flag in[False,True]])
    return dict(nativeImage=manifest,dependencies=[dict(path=p,sha256=hashlib.sha256((ROOT/p).read_bytes()).hexdigest())for p in paths],selectedSource=dict(key=selected['key'],sha256=selected['sha256'],fields=fields),ordinaryFlags=dict(bTargetPosition145=False,superTranslation151=False,modifyTranslation152=True,modifyDirection156=True,contextOverride1ea=False,translation=[0,0,0],rotation=[0,0,0]),fixtures=cases,roleCopyFixtures=[role_copy_fixture(a,b)for a,b in[(0x204000,0x205000),(0x205000,0x204000)]],actorRoles=dict(evidenceMode='static original code joins; endpoints and full startup are not executed by pose fixtures',actor0='Original admitted triggering Hurt40 source actor:33 2E97A78..AA4→stack110,2E98190..9C→SUC78,2F8EF84..88→Execution130,BuffContext36AC158..248 appends130 first.',actor1='Requesttarget→2FDDCC8 SUC60→2F8EF00..04 Execution118→BuffContext actor1.',creation='33 SkillUseContext wrappers4AEC2F0→2FDB62C or4AEC320→2FDB760, both4AEC350→2FDBA94→4AEC490→2FDDCC8; not Execution-clone Target4AEC310 route.',qualification='Unchanged direct BuffContext action activation, valid original source/requesttarget and no custom actor replacement. Source actor means triggering Hurt40; caster/equipmentowner equivalence requires caller attribution.',irrelevantBulletBranch='BulletContext parent90+7C actor0 branch is not used by direct BuffContext911351 action startup.'),roleCode=[dict(name=name,rva=hex(a),length=n,sha256=hashlib.sha256(data(a,n)).hexdigest(),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in role_ranges],code=[dict(name=name,rva=hex(a),length=n,sha256=hashlib.sha256(data(a,n)).hexdigest(),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in ranges],relocations=[dict(slotRva=hex(a),targetRva=hex(rel[a]))for a in[0x4ad8df8,0x4bf02c8,0x4bf02f8,0x4aec2f0,0x4aec320,0x4aec350,0x4aec490,0x4ae89b8]],limits=['Complete original2E019F0 and pure cross/affine execute. Position/forward getter is supplied for valid objectSpace0 prepared parent, primary physicaltransform, integer samecell0.','Selected ordinary flags derive from retained shared SpawnObject defaults. Authored reference_TargetPos snapshots component38 but selected valid-parent ordinary path does not consume it for birthposition.','Actor0 role static join identifies original triggering Hurt40 source under unchanged direct BuffContext startup; fixture parentpos is that actor0 physical point, with no unconditional caster/equipmentowner or firstvictim equivalence.','Requested logical birthpose only; receiver correction, active actor installation, mixedcells/float tags, nav/heights, nonordinary flags and scheduling remain separate.'])
