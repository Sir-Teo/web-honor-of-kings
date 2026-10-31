"""Native Flash direction keys and bounded publication/read receipts, offline only."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()

def machine():
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
    def put(a,b):
        for page in range(a&~4095,(a+len(b)+4095)&~4095,4096):
            if page not in pages:u.mem_map(page,4096);pages.add(page)
        u.mem_write(a,b)
    def q(a,n):put(a,struct.pack('<Q',n))
    put(0x100000,bytes(0x10000));put(0x200000,bytes(0x10000));put(0x300000,bytes.fromhex('c0035fd6'))
    u.reg_write(UC_ARM64_REG_SP,0x20f000)
    return u,put,q

def publish(kind,vector):
    u,put,q=machine();sp=0x20f000
    put(0x2d29568,data(0x2d29568,0x20));put(0x2d29d5c,data(0x2d29d5c,0x60))
    put(0x100028,struct.pack('<iiiBB',*vector,0,1))
    q(sp+0x30,0x101000);q(0x101000,0x102000);q(0x1021d0,0x103000)
    q(0x49b0bf8,rel[0x49b0bf8]);q(0x4a58468,rel[0x4a58468]);q(0x4acff58,0x300000)
    u.reg_write(UC_ARM64_REG_X8,0x100000);u.reg_write(UC_ARM64_REG_X26,sp+0xc0)
    u.emu_start(0x2d29568,0x2d29838,count=100)
    assert u.reg_read(UC_ARM64_REG_W25)==1
    calls=[]
    def hook(c,a,n,d):
        if a==0x300000:calls.append(dict(bag=hex(c.reg_read(UC_ARM64_REG_X0)),keyObject=hex(c.reg_read(UC_ARM64_REG_X1)),vector=list(struct.unpack('<iii',c.mem_read(c.reg_read(UC_ARM64_REG_X2),12)))))
    u.hook_add(UC_HOOK_CODE,hook);u.emu_start(0x2d29d5c,0x2d29dbc,count=100)
    assert calls==[dict(bag='0x103000',keyObject=hex(rel[0x4a58468]),vector=vector)]
    return dict(kind=kind,executionDirection=vector,integerCell=True,calls=calls)

def typed_read(found,correct_type,vector):
    u,put,q=machine();put(0x2d222b8,data(0x2d222b8,0xb4));q(0x4bd9c48,0x300000)
    put(0x300010,bytes.fromhex('c0035fd6'));put(0x300020,bytes.fromhex('c0035fd6'))
    q(0x4b85628,0x300010);q(0x4b866a8,0x300020)
    put(0x100010,bytes(0x100));put(0x101000,struct.pack('<iii',*vector));put(0x102000,bytes.fromhex('cccccccccccccccccccccccc'))
    def hook(c,a,n,d):
        if a==0x300000:
            c.mem_write(c.reg_read(UC_ARM64_REG_X3),struct.pack('<i',0));c.reg_write(UC_ARM64_REG_W0,int(found))
        elif a==0x300010:c.reg_write(UC_ARM64_REG_W0,int(correct_type))
        elif a==0x300020:c.reg_write(UC_ARM64_REG_X0,0x101000)
    u.hook_add(UC_HOOK_CODE,hook)
    u.reg_write(UC_ARM64_REG_X0,0x100000);u.reg_write(UC_ARM64_REG_X1,rel[0x4a58468]);u.reg_write(UC_ARM64_REG_X2,0x102000);u.reg_write(UC_ARM64_REG_X30,0x400000)
    u.emu_start(0x2d222b8,0x400000,count=1000)
    result=u.reg_read(UC_ARM64_REG_W0);out=bytes(u.mem_read(0x102000,12))
    assert result==int(found and correct_type)
    assert out==(struct.pack('<iii',*vector) if result else bytes.fromhex('cccccccccccccccccccccccc'))
    return dict(found=found,correctVariantType=correct_type,vector=vector,success=bool(result),outputHex=out.hex())

capture=REF/'recovered/angela-passive-mark/s1-direction-source-kind-jump.bin'
jump=capture.read_bytes();assert jump.hex()=='00002b2f560a0a'
targets={str(i):hex(0x2d29540+v*4)for i,v in enumerate(jump)}
assert targets['5']==targets['6']=='0x2d29568'
keys=[]
for name,literal,init,slot in [('_TargetDir',0x10c4cde,0x234e728,0x49b0bf8),('ChageDirByFlush',0x1058f12,0x234e378,0x49b0bb0)]:
    raw=data(literal,len(name)+1);assert raw==name.encode()+b'\0'
    cell=rel[slot];keys.append(dict(name=name,literalRva=hex(literal),literalHex=raw.hex(),literalSha256=sha(raw),initializerRva=hex(init),gotSlot=hex(slot),pointerCell=hex(cell),keyObject=hex(rel[cell])))
fixtures=[publish(kind,list(v))for kind in [5,6]for v in [(1000,0,0),(0,0,1000),(-1000,0,0),(3,4,5),(0,0,0),(4000,50,-3000)]]
reads=[typed_read(found,typed,[3,4,5])for found,typed in [(True,True),(False,True),(True,False)]]
regions=[('TargetDir literal initializer',0x234e728,0x1c),('Recorded direction literal initializer',0x234e378,0x1c),('SUC kind to execution',0x2f8edd8,0xc),('SUC direction to execution',0x2f8ee3c,0x18),('Source-kind selector',0x2d29510,0x30),('Direct direction kinds5/6',0x2d29568,0x20),('Publish TargetDir',0x2d29d5c,0x60),('MoveActor skill direction fetch',0x381500c,0x50),('Typed VInt3 bag read',0x2d222b8,0xb4),('Record flash direction',0x3818070,0x124),('Remove recorded direction',0x38181d4,0x120),('Recorded key presence consumer',0x3e8d30c,0xb8)]
dependencies=[ROOT/'public/reference/native-combat/flash-source.json',ROOT/'public/reference/native-combat/angela-s1-direction.json']
proof=dict(schemaVersion=1,authority='Exact native literal initializers, pointer relocations and bounded original ARM64 host publication/read fixtures. No native target invocation or active command observation.',
    generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),
    dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in dependencies],keys=keys,
    sourceKindJump=dict(path=str(capture),sha256=sha(jump),bytesHex=jump.hex(),targets=targets),publicationFixtures=fixtures,typedReadFixtures=reads,
    code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],
    contract=dict(input='SUC+5c kind ->execution+110; SUC+20 packed direction ->execution+28. Captured switch maps kinds5/6 to direct packed-direction copy; w25=1 admits publication under _TargetDir. Integer-cell fixtures exclude conversion branches.',
      key='Native _TargetDir is authenticated by literal initializer and shared key object. Source reference name targetdir is a separate parameter name, not proof of this native key identity.',
      consumer='MoveActor bUseSkillDir true fetches _TargetDir from Action+1d0 bag as typed VInt3. Missing/wrong-type reads returnfalse without overwriting output.',
      record='At component+8==0 and source bRecordFlashDir true, validated actor/SkillComponent/current context chain publishes component+58 as Variant under ChageDirByFlush using bag virtual68. Separate helper looks up and removes that key.',
      presence='3e8d30c checks the current context chain and typed recorded-key lookup, returning whether it exists. This is not proof of a specific ongoing spell direction mutation.'),
    fixtureStubs=['Publication records typed bag-set endpoint without executing dictionary allocation/variant construction. Input execution object and Action bag are explicitly prepared.', 'Typed read executes whole native getter with prepared map lookup, type-check and typed-value accessor endpoints. Their outputs are admission inputs, not reconstructed dictionary/type internals.'],
    limits=['Command/joystick producer into SkillUseContext+20/+5c and Flash-selected active source kind remain unbound.', 'No source row enum is promoted to contextkind5/6 without its initializer join.', 'Ongoing spell coupling, recorded key consumers beyond presence, and publish/remove lifecycle ordering remain separate gaps.', 'Browser aim may supply an explicit prepared native direction seam; this is not observed native aim or acceptance. No Game/source graph changes, UI, native calls/writes/hooks.'])
out=ROOT/'public/reference/native-combat/flash-direction.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),publicationCases=len(fixtures),typedReadCases=len(reads)))
