"""SetAttackDir template factory/defaults, separate from sealed consumer proof."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[('Template descriptor registration and named members',0x3fbec1c,0xc8),('Template factory wrappers',0x28899e0,0x44),('Complete template constructor',0x2889a24,0x84),('SetAttackDir event constructor',0x2e45194,0x80),('Consumer flag guard',0x2e44b4c,0x4c)]
slots={k:rel[k]for k in [0x49c4a00,0x49c4a08,0x4a9a520,0x4a9a528,0x49ff110]}
assert slots=={0x49c4a00:0x28899ec,0x49c4a08:0x2889a04,0x4a9a520:0x28899e0,0x4a9a528:0x28899f8,0x49ff110:0x2889a24}
fixtures=[]
for fill in [0,0xaa,0xff]:
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x2889000,0x1000),(0x1f6b000,0x1000),(0x100000,0x1000),(0x200000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x2889a24,data(0x2889a24,0x84));u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));u.mem_write(0x100000,bytes([fill])*0x1000)
 u.reg_write(UC_ARM64_REG_X0,0x100000);u.reg_write(UC_ARM64_REG_SP,0x20f000);u.reg_write(UC_ARM64_REG_LR,0x300000)
 u.emu_start(0x2889a24,0x300000,count=1000)
 fields=bytes(u.mem_read(0x10004c,8));vt=struct.unpack('<Q',u.mem_read(0x100000,8))[0];ref=struct.unpack('<Q',u.mem_read(0x100040,8))[0]
 assert fields.hex()=='ffffffff00000000' and vt==0x465de08 and ref==0x100053
 fixtures.append(dict(initialFill=fill,templateVtable=hex(vt),dynamicReferenceFlagsOffset=ref-0x100000,fields4cThrough53Hex=fields.hex(),attackerId=-1,bIgnoreNoMoveRotateAbilityFlag=False,bChangeRotateByFlash=False,bSetLerpTargetForwardOnEnd=False,referenceFlags=0))
names=[]
for name,a,serialized,native in [('attackerId',0x10c5af9,0x4d,0x4c),('bIgnoreNoMoveRotateAbilityFlag',0x10bb589,0x51,0x50),('bChangeRotateByFlash',0x105b810,0x52,0x51)]:
 b=data(a,len(name)+1);assert b==name.encode()+b'\0';names.append(dict(name=name,rva=hex(a),bytesHex=b.hex(),sha256=sha(b),serializedOffset=serialized,nativeOffset=native))
schemaPath=REF/'android-runtime/age-damage-schemas/schemas.json';schema=json.loads(schemaPath.read_text());cls=next(c for c in schema['classes']if c['eventClass']=='AGE::SetAttackDirDuration')
assert [(x['name'],x['nativeFieldOffset'])for x in cls['properties']]==[('attackerId',76),('bIgnoreNoMoveRotateAbilityFlag',80),('bChangeRotateByFlash',81),('bSetLerpTargetForwardOnEnd',82)]
proof=dict(schemaVersion=1,authority='Retained original template registration/member literals and relocations, imported passive native member offsets, whole original constructor executed offline with explicit instrumentation no-op. No native target access.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies={f:sha((ROOT/f).read_bytes())for f in ['public/reference/native-combat/flash-recorded-direction-consumer.json','public/reference/native-combat/skill-damage-types.json']},schemaReceipt=dict(path=str(schemaPath),sha256=sha(schemaPath.read_bytes()),selectedClass=cls),memberJoins=names,pointerJoins={hex(k):hex(v)for k,v in slots.items()},code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],fixtures=fixtures,contract=dict(identity='Same size58 template descriptor registration binds maker/delete pair and exact attackerId, bIgnoreNoMoveRotateAbilityFlag and bChangeRotateByFlash member names; imported schema independently binds native offsets4c/50/51. Identity does not rely on an unreadable template-name literal.',default='Fresh full-template ctor 2889a24 writes ffffffff00000000 at 4c..53: attackerId −1, all three bools false, dynamic reference flags 0. S3 authors only attackerId 0; unchanged fresh template therefore retains bChangeRotateByFlash false.',effect='Under that fresh unchanged S3 template admission, consumer 2e44b4c returns at its +51 flag gate. It does not consume the recorded Flash key or request direction. Separate RotateActor command/turn behavior and Flash eligibility remain independent.'),limits=['Instrumentation endpoint1f6be8c is a prepared no-op; constructor state stores execute original bytes. No native allocation/pooling/current template observation.', 'Template-name literal1041444 and final member-name literal1061b22 are unreadable in retained mixed encrypted data and are not cited as plaintext identity evidence.', 'No runtime/reference override, reused-template mutation, cross-action scheduling or actual beam pose admitted. Existing frozen consumer proof intentionally remains unchanged.'])
out=ROOT/'public/reference/native-combat/set-attack-dir-defaults.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()))
