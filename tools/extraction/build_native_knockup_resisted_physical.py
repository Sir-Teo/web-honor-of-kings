#!/usr/bin/env python3
"""Original duration-event rescale and resisted PickFly Enter/Actor/Leave."""
from pathlib import Path
import sys,hashlib,json,re
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools/extraction'))
seed=ROOT/'tools/extraction/build_native_critical_hit.py';env={'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),env)
VM,data,dis,rel,manifest=[env[k]for k in ['VM','data','dis','rel','manifest']]
sha=lambda b:hashlib.sha256(b).hexdigest()
import native_arthur_knockup_full_sequence_fixtures as original
# Preserve the original full-sequence fixture and expose only event duration
# and actual Actor steps; every original setup/curve/Leave/fallback body stays.
source=original.s
old='def full_sequence(validController=True,actorSteps=6,initialYRaw=0):'
assert old in source
source=source.replace(old,'def sequence(fly_time,actor_deltas,initialYRaw=0,validController=True):\n actorSteps=len(actor_deltas)')
assert source.count('W(event+0x34,400)')==1
source=source.replace('W(event+0x34,400)','W(event+0x34,fly_time)')
source=source.replace('if a==RET:c.emu_stop()',"if a==0x223b830:calls.append({'operation':'nativeMotionSetup','flyTimeMs':c.reg_read(UC_ARM64_REG_W1),'distance':c.reg_read(UC_ARM64_REG_W2),'gravity':c.reg_read(UC_ARM64_REG_W3)})\n  elif a==RET:c.emu_stop()")
source=source.replace('for i in range(actorSteps):commits.clear();run(0x386efa0,C,[66]);output.append(snapshot(\'actor-\'+str((i+1)*66)))',"for i,delta in enumerate(actor_deltas):commits.clear();run(0x386efa0,C,[delta]);output.append(snapshot('actor-'+str(sum(actor_deltas[:i+1]))))")
source=source.replace('(actorSteps+1)*66','sum(actor_deltas)+66')
source=source.replace("'action-leave-after400'if actorSteps==6 else'action-forced-leave'","'actual-event-leave'")
source=source.replace("return {'validController':validController,'actorSteps':actorSteps,'initialYRaw':initialYRaw,'samples':output}","return {'flyTimeMs':fly_time,'actorDeltas':actor_deltas,'validController':validController,'initialYRaw':initialYRaw,'motionSetupRequests':[c for c in calls if c['operation']=='nativeMotionSetup'],'samples':output}")
ns=vars(original).copy();exec(compile(source,str(Path(__file__))+'::adapted_sequence','exec'),ns)
sequence=ns['sequence']
classes=[dict(name='AGE::ForbidAbilityDuration',ctor=0x2e84a48,vt=0x4758738),dict(name='AGE::PlayAnimDuration',ctor=0x2ae2c30,vt=0x4709038),dict(name='AGE::PickFlyDuration',ctor=0x3600ddc,vt=0x48b82e0)]
links={0x46e5238:0x2a339a8,0x4ab2aa0:0x2ac8a04,0x4aaca88:0x2a33c34,0x4aac9a0:0x2a33714,0x4aaf428:0x2a7a508,0x4ab2b18:0x2ac8c3c,0x4aac9b8:0x2a339a0,0x4ab2ac8:0x2ac8bec}
for cls in classes:
 for off,target in [(0x68,0x2a339a8),(0xb8,0x2ac8bf0),(0xe0,0x2ac8c44)]:links[cls['vt']+off]=target
assert all(rel[a]==b for a,b in links.items())
def rescale(old_length,new_length,event_lengths,is_duration=True,starts=None):
    v=VM()
    for a,n in [(0x2d27844,0x314),(0x2ac8c3c,0x14),(0x2a339a0,0x14),(0x2ac8bec,0x10)]:v.code(a,n)
    for a,b in links.items():v.slot(a,b)
    action,tracks,nil=0x200000,0x201000,0x202000
    descriptor,descriptor_vt=0x260000,0x261000
    v.q(descriptor,descriptor_vt)
    class_yes=0x100980;v.ensure(class_yes,4);v.u.mem_write(class_yes,bytes.fromhex('20008052c0035fd6'if is_duration else'00008052c0035fd6'));v.q(descriptor_vt+0xb8,class_yes)
    v.q(nil,nil+0x100);v.q(0x49b0fa8,nil);v.q(action+0x190,tracks);v.w(action+0x120,old_length);v.w(action+0x1ac,len(event_lengths))
    for i,length in enumerate(event_lengths):
        track,event,vt=0x210000+i*0x3000,0x211000+i*0x3000,0x212000+i*0x3000
        v.q(tracks+i*24,track);v.w(tracks+i*24+8,1);v.w(track+0xc,1);v.w(track+0x18,1);v.q(track+0x1c,event);v.w(track+0x24,1);v.q(track+0x50,action)
        # Authentic class-specific 68/B8/E0 callbacks; source/target binding18
        # uses prepared descriptor classification, not full registry execution.
        v.q(event,vt);v.w(event+0xc,1);v.w(event+0x30,starts[i]if starts else 0);v.w(event+0x34,length)
        for off in [0x68,0xb8,0xe0]:v.q(vt+off,rel[classes[min(i,2)]['vt']+off])
        endpoint=0x100800+i*16;v.ensure(endpoint,4);v.u.mem_write(endpoint,bytes.fromhex('c0035fd6'));v.q(vt+0x18,endpoint)
        v.stubs[endpoint]=('prepared source-bound Duration class descriptor',lambda m:m.reg(UC_ARM64_REG_X0,descriptor))
    v.stub(0x4ab2aa0,lambda m:m.reg(UC_ARM64_REG_W0,0))
    v.reg(UC_ARM64_REG_X0,action);v.reg(UC_ARM64_REG_W1,new_length)
    for r in [UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4]:v.reg(r,0)
    v.start(0x2d27844);assert v.u.reg_read(UC_ARM64_REG_PC)==0x100000
    result=[v.read(0x211000+i*0x3000+0x34)for i in range(len(event_lengths))]
    assert v.read(action+0x120)==new_length
    expected=[(length*new_length+old_length//2)//old_length for length in event_lengths]if is_duration else event_lengths
    assert result==expected,(old_length,new_length,result,expected)
    start_result=[v.read(0x211000+i*0x3000+0x30)for i in range(len(event_lengths))]
    start_before=starts or [0]*len(event_lengths)
    expected_starts=[(start*new_length+old_length//2)//old_length for start in start_before]
    assert start_result==expected_starts
    return dict(oldActionMs=old_length,newActionMs=new_length,eventLengthsBefore=event_lengths,eventLengthsAfter=result,isDurationClass=is_duration,eventStartsBefore=start_before,eventStartsAfter=start_result)
if __name__=='__main__':
    scales=[rescale(500,d,[500,500,400])for d in [500,375,200]]
    scales += [rescale(2000,d,[2000,2000])for d in [750,1000,1500,2000,2500,3000,3500]]
    scales += [rescale(d,d*7500//10000,[d,d])for d in [750,1000,1500,2000,2500,3000,3500]]
    tick_fixtures=[rescale(500,375,[0],False,[6]),rescale(500,200,[0],False,[6]),rescale(500,375,[0],True,[6])]
    fixtures=[sequence(t,steps,y)for t,steps,y in [(400,[66]*6,0),(300,[66]*4,0),(300,[66]*4+[36],0),(160,[66]*2,0),(160,[66]*2+[28],0),(300,[66]*3,0),(160,[66],0),(300,[66]*4,1000)]]
    for f in fixtures:
        setup=f['motionSetupRequests'];assert len(setup)==1 and setup[0]['flyTimeMs']==f['flyTimeMs']
        assert setup[0]['distance']==0 and setup[0]['gravity']==((-450)&0xffffffff)
        assert f['samples'][0]['motionListCount']==1 and f['samples'][0]['floatingF3']
        leave=f['samples'][len(f['actorDeltas'])+1];prior=f['samples'][len(f['actorDeltas'])]
        assert leave['motionListCount']==0 and leave['physicalY']==prior['physicalY']
        assert all(s['physicalY']>=0 for s in f['samples'])
    deps=[ROOT/'public/reference/native-combat'/n for n in ['control-duration-resistance.json','arthur-knockup.json','arthur-knockup-lifecycle.json','arthur-knockup-physical.json','angela-s1-animation.json','hou-yi-16930-impact.json']]
    deps.append(ROOT/'public/reference/native-hero-animation/angela-s1-run-transition.json')
    regions=[('SetBehaviour class initializer binds Tick base',0x2a7a46c,0x9c),('SetBehaviour constructor',0x2a7ac44,0x30),('Tick class initializer binds common Event base',0x2a33c34,0x90),('Duration class initializer binds same common Event base',0x2ac8a04,0xfc),('Action.SetDuration',0x2d27844,0x314),('Duration scalable thunk and true',0x2ac8c3c,0x14),('Event scalable-start thunk and true',0x2a339a0,0x14),('Duration duration-changed no-op thunk',0x2ac8bec,0x10),('PickFly constructor',0x3600ddc,0x7c),('Forbid constructor',0x2e84a48,0x68),('PlayAnim constructor',0x2ae2c30,0x48),('PickFly actual duration selection',0x35ff6dc,0x1c0)]
    proof=dict(schemaVersion=1,authority='Original Action.SetDuration with authentic scalable callbacks; original PickFly Enter, Actor physical math, EventLeave and fallback on prepared source layouts. No target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],
        classes=[dict(name=c['name'],constructorRva=hex(c['ctor']),vtableRva=hex(c['vt']),scalableDurationVirtual='0xe0',scalableDuration=True)for c in classes],relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions],rescaleFixtures=scales,tickStartFixtures=tick_fixtures,physicalFixtures=fixtures,
        classGate=dict(requestedDescriptorGetterRva='0x2ac8a04',requestedNameRva='0x10d8064',requestedName=data(0x10d8064,19).split(b'\0')[0].decode(),tickBaseGetterRva='0x2a33c34',tickBaseNameRva='0x103b2d0',tickBaseName=data(0x103b2d0,15).split(b'\0')[0].decode(),tickDirectBaseRegistrationSlot='0x4aaca88',commonEventBaseSlot='0x4aac9a0',setBehaviourConstructorBase='0x2a33d0c'),
        adaptation=dict(sourceBuilder='tools/extraction/native_arthur_knockup_full_sequence_fixtures.py',sourceSha256=sha((ROOT/'tools/extraction/native_arthur_knockup_full_sequence_fixtures.py').read_bytes()),adaptedFixtureSha256=sha(source.encode()),adaptedFixtureSource=source),
        conclusions=dict(tickStart='SetBehaviourModeTick registers TickEvent as its direct base; its virtual68 shares native start-scalable true. For non-Duration events SetDuration separately scales start at2D27AB4..AEC. Tick start6 becomes5 for Action500→375 and2 for500→200, using nearest rounding. Duration-class start6 also becomes5. DurationEvent classification gates duration scaling, not this separate Tick-start branch.',eventRescale='ForbidAbility, PlayAnim and PickFly all inherit true Duration virtualE0. Action500→375 scales their event ends500/500/400→375/375/300; Action500→200 scales to200/200/160. HouYi authored2000 full control events scale to selected row duration, then resistance rescales them again.',
            motionDuration='Selected PickFly template64 is0. Enter35FF7BC falls back to event34;35FF7C4 reads it and35FF808 caps requested fly time to event34. Native motion setup receives rescaled300 or160, distance0, gravity−450. Fixed400 is not valid after this rescale.',
            physics='Curve initial velocity changes with flyTime through original Q32 setup. Actor advances its own motion clock; it adds curve-height differences to currentY and clamps ground. EventLeave removes the context/counter without a Ywrite; subsequent Actor phases use the same native builtin0/−980 fallback.',
            sourceClock='Actor deltas and actual AGE EventLeave delivery remain separate inputs. Fixtures intentionally test exact-end, earlier leave and elevatedY. They do not invent a final curve sample or equate Action clock with Actor clock.'),
        fixtureContract=dict(actual=['Whole original Action.SetDuration with native scalable-start/duration callbacks.','Original Enter physics prefix and setup/whole Actor physical/whole EventLeave/fallback from inherited fixture.'],prepared=['SetDuration virtual18 GetType returns a prepared descriptor; descriptor virtualB8 reports the independently source-bound Duration ancestry. Event virtual68/E0 execute original callbacks. No complete reflection registry execution.','Existing explicit no-override/no-extra-gravity/no-hang/one-motion/flat-frame/controller endpoints and mutation-free position receiver retained.','Native fixture EventLeave delivered explicitly after listed Actor samples; gameplay scheduling belongs to caller.']),
        limits=['Actual source accepted effect and physical readiness/generation must be admitted; no category-derived permission inferred.','Optional controller/state machine, observer/render tails and world commit mutation remain outside fixture.','Parameterized physical helper covers normal mode0 Q32 curve and ground clamp, not arbitrary gravity/distance/curve mode.'])
    path=ROOT/'public/reference/native-combat/knockup-resisted-physical.json';path.write_text(json.dumps(proof,indent=2)+'\n')
    helper=ROOT/'src/native-arthur-knockup-resisted-physical.ts'
    if helper.exists():
        helper.write_text(re.sub("proofSha256:'[0-9a-f]+'","proofSha256:'"+sha(path.read_bytes())+"'",helper.read_text()))
    print(json.dumps(dict(proof=str(path),sha256=sha(path.read_bytes()),rescaleFixtures=len(scales),physicalFixtures=len(fixtures),tickStartFixtures=len(tick_fixtures))))
