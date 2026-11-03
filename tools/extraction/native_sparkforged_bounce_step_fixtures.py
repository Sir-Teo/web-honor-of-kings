"""Import-safe original Sparkforged Bounce movement step fixtures.

run_fixtures() reads authenticated retained source and executes offline Unicorn
controls. Import performs no source reads, emulation, collection or writes.
"""


def run_fixtures() -> dict:
    from pathlib import Path
    import sys,json,struct
    ROOT=Path(__file__).resolve().parents[2]
    sys.path.insert(0,str(ROOT/'tools/extraction'))
    from build_native_critical_hit import VM,data,dis,rel,manifest
    from unicorn import UC_HOOK_CODE
    from unicorn.arm64_const import UC_ARM64_REG_W0,UC_ARM64_REG_W2,UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X19,UC_ARM64_REG_X20
    p=json.loads((ROOT/'public/reference/native-equipment/sparkforged-bounce.json').read_bytes())
    schema=next(c for c in p['capture']['schema']['classes']if c['name']=='AGETemplate::BounceBulletDuration')
    literal=bytearray(0x140)
    for prop in schema['members']:
     val=p['bounce']['effectiveFields'][prop['name']];typ=prop['nativeValueTypeName'];o=prop['nativeFieldOffset']
     b=bytes.fromhex(val['bytesHex'])if isinstance(val,dict)else bytes([int(val)])if typ=='bool'else struct.pack('<i',val)
     literal[o:o+len(b)]=b

    def case(delta,start=(0,0,0),dest=(3000,0,0),old=0):
     v=VM();e,t,actionref,action,mover,target,mc,tc,vt=range(0x200000,0x209000,0x1000)
     v.q(e+0x10,t);v.u.mem_write(t,bytes(literal));v.q(actionref,action)
     v.q(e+0x68,mover);v.q(mover+0x250,mc);v.q(target+0x250,tc);v.q(mc,vt);v.w(target+0xc,7);v.q(e+0x38,target);v.w(e+0x40,7)
     v.w(target+0x58,1);v.q(e+0x50,0x20c000);v.w(e+0x58,7);v.w(0x20c00c,7);v.w(0x20c008,100);v.q(0x20c170,0x20d000);v.w(0x20d044,1);v.q(0x20d028,0x20e000);v.q(0x20e000,0);v.q(0x49b0440,0x20f000);v.q(0x20f000,0x20e000)
     v.w(e+0x130,30000);v.w(e+0x110,old)
     def pos(a,xyz):v.u.mem_write(a,struct.pack('<iiiBBxx',*xyz,0,1))
     pos(mc+0x90,start);pos(tc+0x90,dest)
     v.q(e+0xc8,0x209000);v.q(0x209000,0x20a000);v.stub(0x20a070,lambda m:m.reg(UC_ARM64_REG_W0,0))
     v.q(mover+0x2f0,0x20b000)
     regions=[(0x2edd294,0x1724),(0x22cd64c,0x28),(0x22cd560,0x20),(0x2edcce4,0x28c),(0x2edebf8,0x160),(0x4334f84,0xd8),(0x434f9f0,0x4c),(0x2eded58,0x178)]
     for a,n in regions:v.code(a,n)
     for s in[0x4a4aa48,0x4a4aa38,0x4adf8b8,0x4adf908,0x4bf0328,0x4bf13a0,0x4adf918]:v.slot(s,rel[s])
     v.stub(0x4a4e9c8,lambda m:None);v.stub(0x4a4e9e8,lambda m:m.reg(UC_ARM64_REG_W0,0));v.stub(0x4b523f8,lambda m:m.reg(UC_ARM64_REG_X0,m.u.reg_read(UC_ARM64_REG_X0)+0x90))
     v.stub(0x4a54c18,lambda m:m.reg(UC_ARM64_REG_W0,0))
     events=[]
     v.ensure(0x2c3bc3c,4);v.u.mem_write(0x2c3bc3c,bytes.fromhex('c0035fd6'));v.stubs[0x2c3bc3c]=('supplied mapmiss',lambda m:m.reg(UC_ARM64_REG_W0,0))
     v.stub(0x4ac5368,lambda m:None)
     v.stub(0x4adf888,lambda m:events.append(dict(kind='arrivalReceiver',count=m.u.reg_read(UC_ARM64_REG_W2),frameRef=hex(m.u.reg_read(UC_ARM64_REG_X1)))))
     def record(kind):
      def fn(m):
       a=m.u.reg_read(UC_ARM64_REG_X1);xyz=list(struct.unpack('<iii',m.u.mem_read(a,12)));events.append(dict(kind=kind,position=xyz));pos(mc+0x90,xyz)
      return fn
     v.stub(vt+0x130,record('travelSetter'));v.stub(vt+0x138,record('snapSetter'))
     stops=[]
     def hook(u,a,n,_):
      if a in[0x2ede584,0x2ede08c]:stops.append(hex(a));u.emu_stop()
     v.u.hook_add(UC_HOOK_CODE,hook)
     v.reg(UC_ARM64_REG_X0,e);v.reg(UC_ARM64_REG_X1,actionref);v.reg(UC_ARM64_REG_W2,delta & 0xffffffff);v.start(0x2edd294)
     return dict(newTime=delta,oldTime=old,start=start,dest=dest,events=events,stoppedAt=stops,lastTime=v.read(e+0x110),remaining=list(struct.unpack('<iii',v.u.mem_read(e+0x11c,12))))
    def runner_case(current,start):
     v=VM();e,actionref,action=0x200000,0x201000,0x202000
     v.q(e,0x4760a50);v.w(e+0x30,start);v.q(actionref,action)
     v.code(0x2d1f6ec,0x2c);v.code(0x2ed8f70,12);v.code(0x2ed8a9c,4)
     v.slot(0x4760b20,0x2ed8f70);v.slot(0x4adf820,0x2ed8a9c)
     got=[]
     def hook(u,a,n,_):
      if a==0x2ed8a9c:got.append(u.reg_read(UC_ARM64_REG_W2));u.emu_stop()
     v.u.hook_add(UC_HOOK_CODE,hook);v.reg(UC_ARM64_REG_X0,e);v.reg(UC_ARM64_REG_X19,current);v.reg(UC_ARM64_REG_X20,actionref);v.start(0x2d1f6ec)
     assert got==[current-start]
     return dict(trackCurrent=current,eventStart=start,processTimestamp=got[0],target='2ED8A9C via actual D0 thunk')

    def collect():
     import hashlib
     sha=lambda b:hashlib.sha256(b).hexdigest()
     args=[(dt,(0,0,0),(3000,0,0),0)for dt in[0,1,99,100,101]]
     args += [(99,(0,0,0),(3000,4000,0),0),(100,(0,0,0),(3000,4000,0),0),(0,(0,0,0),(0,4000,0),0),(-1,(0,0,0),(3000,0,0),0),(1334,(0,0,0),(3000,0,0),1234),(-2147483639,(0,0,0),(3000,0,0),2147483637),(71583,(0,0,0),(3000000,0,0),0),(1,(100,0,-50),(-2900,0,-50),0),(1,(0,0,0),(3000,0,4000),0),(0,(0,0,0),(0,0,0),0)]
     fs=[case(*a)for a in args]
     expected=[('travelSetter',[0,0,0]),('travelSetter',[30,0,0]),('travelSetter',[2970,0,0]),('snapSetter',[3000,0,0]),('snapSetter',[3000,0,0]),('travelSetter',[1782,2376,0]),('snapSetter',[3000,4000,0]),('snapSetter',[0,4000,0]),('travelSetter',[-30,0,0]),('snapSetter',[3000,0,0]),('travelSetter',[600,0,0]),('travelSetter',[-2147477,0,0]),('travelSetter',[70,0,-50]),('travelSetter',[18,0,24]),('snapSetter',[0,0,0])]
     for f,(kind,xyz)in zip(fs,expected):
      assert f['events'][0]==dict(kind=kind,position=xyz),f
      assert len(f['events'])==(2 if kind=='snapSetter'else 1)
      assert f['stoppedAt']==(['0x2ede584']if kind=='snapSetter'else['0x2ede08c'])
     ranges=[(0x2edd294,0x1724),(0x22cd64c,0x28),(0x22cd560,0x20),(0x2edcce4,0x28c),(0x2edebf8,0x160),(0x4334f84,0xd8),(0x434f9f0,0x4c),(0x2eded58,0x178),(0x2d1f6ec,0x2c),(0x2ed8f70,12),(0x2ed8a9c,0x4d4)]
     slots=[0x4a4aa48,0x4a4aa38,0x4adf8b8,0x4adf908,0x4bf0328,0x4bf13a0,0x4adf918,0x4760b20,0x4adf820,0x4adf8d8]
     return dict(schemaVersion=1,targetCalls=0,authority='Offline original ARM64 selected Bounce movement and event-relative runner timestamp controls; no collection or target execution.',runnerFixtures=[runner_case(250,100),runner_case(3300,3300)],nativeImage=manifest,sourceProof=dict(path='public/reference/native-equipment/sparkforged-bounce.json',sha256=sha((ROOT/'public/reference/native-equipment/sparkforged-bounce.json').read_bytes())),fixtures=fs,relocations=[dict(slotRva=hex(a),targetRva=hex(rel[a]))for a in slots],code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for a,n in ranges],endpoints=['Position getter4B523F8 returns prepared component90; actual2EDCCE4 joins destination handle to its position.', 'Mover virtual130 travel and virtual138 snap record positions and update supplied mover position.', 'Zero gravity virtual70 returns0; optional height query4A54C18 returnsfalse. No terrain height policy inferred.', 'Arrival history lookupmiss/insertion endpoint and arrival4ADF888 receiver recorded; actual2EDED58 neutral extra-counter guard executes.', 'Selected common coordinate frame id0 and direct-position flag1; no cross-reference transform called.'],limits=['Starts at original movement entry, not whole Process or AGE scheduler; current event velocity30000 and valid mover/destination/attacker are caller admissions.', 'Stop at next-target enumeration2EDE584 or common parameter publication2EDE08C. No candidate enumeration, accepted childdamage or birth-position claim.', 'Negative/wrapped controls document native arithmetic only; ordinary browser model should admit nonnegative bounded deltas.', 'Runner timestamp fixtures execute ordinary current>=eventStart fragment2D1F6EC..714 to captured Bounce D0 thunk/Process entry; full track membership/start guards remain separate. Process preserves W2 at2ED8AB8 and forwards unchanged at2ED8F14 to4ADF8D8=2EDD294.'])

    return collect()
