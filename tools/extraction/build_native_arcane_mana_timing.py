#!/usr/bin/env python3
"""Arcane function58 existence, periodic timing and negative duration source."""
from pathlib import Path
import ast,json,struct,hashlib
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];base=ROOT/'tools/extraction/build_native_critical_hit.py';text=base.read_text();env={'__file__':str(base),'__name__':'arcane_mana_setup'}
exec(compile(text[:text.index("if __name__=='__main__':")],str(base),'exec'),env)
VM,raw,dis,rel,REF=map(env.get,['VM','data','dis','rel','REF']);sha=lambda b:hashlib.sha256(b).hexdigest()

def extract(path,name,namespace,replacements=()):
 source=path.read_text();node=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef)and n.name==name);body=ast.get_source_segment(source,node)
 for a,b in replacements:assert a in body,(name,a);body=body.replace(a,b)
 exec(compile(body,str(path),'exec'),namespace);return namespace[name]

periodic=extract(ROOT/'tools/extraction/native_arthur_passive_fixtures.py','periodic',globals(),[
 ('def periodic(times,accurate=False):','def periodic(times,accurate=False,eligible=True,enter_delta=0):'),
 ('(0x2eae33c,0x68)', '(0x2eae33c,0x68),(0x2eae3b0,0x54),(0x2eb0334,0xc38)'),
 ('W(E+0x9c,2000);u.mem_write(E+0x271,b\'\\1\')','W(E+0x9c,5000);u.mem_write(E+0x271,bytes([int(eligible)]))'),
 ('Q(0x4addf00,0x2eae33c);','Q(0x4addf10,0x2eae3b0);Q(0x4ab5280,NOOP);Q(0x4addf00,0x2eae33c);'),
 ('phases.append(c.reg_read(UC_ARM64_REG_W1))',"phases.append(dict(phase=c.reg_read(UC_ARM64_REG_W1),eligible=bool(u.mem_read(E+0x271,1)[0])))"),
 ('run(0x2eaf650);', 'run(0x2eaf650,enter_delta);'),
 (' return out'," run(0x2eb0334);out.append({'stage':'leave','phases':list(phases)})\n return out")])
control=ROOT/'tools/extraction/build_native_angela_s2_initial_control.py';durationEnv=dict(globals());durationEnv['raw']=raw
base_duration=extract(control,'duration',durationEnv)
set_duration=extract(control,'setduration',durationEnv,[('1500','2000')])

manaSource=ROOT/'tools/extraction/build_native_recovery_mana.py'
manaEnv=dict(globals());manaEnv['data']=raw
for node in ast.parse(manaSource.read_text()).body:
 if isinstance(node,ast.Assign)and any(isinstance(t,ast.Name)and t.id in['regions','bindings']for t in node.targets):exec(compile(ast.Module(body=[node],type_ignores=[]),str(manaSource),'exec'),manaEnv)
manaEnv['regions']+=[(0x2f75680,0x14)];manaEnv['bindings'].update({0x476b650+0x68:0x2f75688,0x4ae7390:0x2f75680})
mana=extract(manaSource,'fixture',manaEnv,[('configured_kind=0):','configured_kind=0,resource_kind=0):'),('q(ENERGY, 0x476b4c8);','q(ENERGY, 0x476b4c8 if resource_kind==0 else 0x476b650);'),('resourceKind=0,','resourceKind=resource_kind,')])

def constructor_fixture():
 v=VM();v.code(0x28871a4,0x90);v.ensure(0x1f6be8c,4);v.u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));v.reg(UC_ARM64_REG_X0,0x200000);v.start(0x28871a4)
 return dict(accurateTiming58=bool(v.u.mem_read(0x200058,1)[0]),openClientRender59=bool(v.u.mem_read(0x200059,1)[0]),functionIndex54=v.read(0x200054))

def lookup_fixture(row):
 v=VM();v.code(0x36ad990,0xcc);v.stub(0x4a4e9c8,lambda m:m.reg(UC_ARM64_REG_W0,0));v.q(0x2000b0,0x201000);v.u.mem_write(0x201000,row);v.reg(UC_ARM64_REG_X0,0x200000);v.reg(UC_ARM64_REG_W1,58);v.reg(UC_ARM64_REG_X2,0x202000);v.start(0x36ad990);pointer=v.u.reg_read(UC_ARM64_REG_X0)
 result=dict(found=bool(pointer),functionIndex=v.read(0x202000))
 if pointer:
  v.code(0x2eae8c8,0x58);v.reg(UC_ARM64_REG_X22,pointer);v.reg(UC_ARM64_REG_X19,0x203000);v.start(0x2eae8c8,0x2eae920);result.update(copiedFunctionType=v.read(0x203098)&0xffff,frequency9c=v.read(0x20309c),parameter1=v.read(0x2030a4),parameters=[v.read(0x2030a0+4*i)for i in range(19)],groups=[v.read(0x2030ec+4*i)for i in range(19)],extraParameters=[v.read(0x203138+4*i)for i in range(4)])
 return result

if __name__=='__main__':
 programPath=ROOT/'public/reference/native-equipment/arcane-program.json';program=json.loads(programPath.read_bytes());track=program['program']['tracks'][2];assert track['eventClass']=='AGE::SkillFuncPerioidc'and track['events'][0]['properties'][0]['value']==58
 table=REF/'volume-0/d87f9dff4a929959.bin';tableBytes=table.read_bytes();assert sha(tableBytes)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
 source=[];durations=[]
 for selected in program['selectedRows']:
  off=selected['byteOffset'];row=tableBytes[off:off+1048];assert sha(row)==selected['rowSha256'];cid=selected['combineId'];lookup=lookup_fixture(row);assert lookup['found']==(cid==914245)
  if lookup['found']:
   assert lookup['frequency9c']==5000 and lookup['parameters']==[0,10]+[0]*17
   assert not any(lookup['groups']+lookup['extraParameters'])
  durationEnv['row']=row;nominal=base_duration();assert nominal==0xffffffff
  durations.append(dict(combineId=cid,rawDuration=-1,nativeUnsignedReturn=nominal,actionRescale=set_duration(-1)))
  source.append(dict(combineId=cid,rowSha256=sha(row),lookup=lookup))
 manaFixtures=[mana(100,600,0,10,phase=phase,resource_kind=kind)for kind in[0,1]for phase in[0,1,2]]
 assert [f['request']for f in manaFixtures]==[dict(desiredMana=110,notify=0),dict(desiredMana=110,notify=0),None,None,None,None]
 ctor=constructor_fixture();assert ctor==dict(accurateTiming58=False,openClientRender59=False,functionIndex54=-1)
 traces=[dict(eligible=eligible,times=times,observations=periodic(times,eligible=eligible))for eligible,times in[(True,[0,4999,5000,5000,9999,10000]),(True,[0,5001,10000,10001]),(True,[15000]),(False,[0,5000,10000])]]
 traces.append(dict(eligible=True,enterDeltaMs=66,times=[66,4999,5000],observations=periodic([66,4999,5000],enter_delta=66)))
 assert traces[-1]['observations'][0]['previous']==0 and traces[-1]['observations'][1]['accumulator']==66
 assert traces[0]['observations'][0]['phases']==[dict(phase=0,eligible=True)]
 assert traces[0]['observations'][3]['phases']==[dict(phase=1,eligible=True)]
 assert traces[0]['observations'][-1]['phases']==[dict(phase=2,eligible=True)]
 assert traces[1]['observations'][3]['phases']==[] and traces[1]['observations'][3]['accumulator']==4999
 assert traces[2]['observations'][1]['phases']==[dict(phase=1,eligible=True)]
 assert all(not x['phases']for x in traces[3]['observations'][1:-1])
 assert all(d['actionRescale']['actionLength']==1073741823 and d['actionRescale']['eventDuration']==1073741823 for d in durations)
 links={0x475e950+0xb0:0x2eb0328,0x475e950+0xc0:0x2eb0f60,0x475e950+0xe0:0x2ac8c44,0x4ab2b18:0x2ac8c3c}
 assert all(rel[k]==v for k,v in links.items())
 regions=[('periodic event positive duration scalability',0x2ac8c3c,0x14),('periodic template defaults',0x28871a4,0x90),('original function58 lookup',0x36ad990,0xcc),('initializer lookup/null gate',0x2eae708,0x44),('initializer functionrecord/frequency copy',0x2eae8c8,0x58),('initializer enablesonlysuccessfulpath',0x2eaed30,0x34),('wholeBaseEnterphase0',0x2eae33c,0x68),('wholeBaseLeavephase2',0x2eae3b0,0x54),('wholeperiodicEnter',0x2eaf650,0xcd8),('wholeperiodicLeave',0x2eb0334,0xc38),('wholeperiodicUpdate',0x2eb0f6c,0xcdc),('workereligibilitygate',0x2eaee34,0x64),('rowdurationcalculator',0x36af39c,0x25c),('Actionnegative-durationrescaler',0x2d27844,0x314)]
 proof=dict(schemaVersion=1,authority='Exact selected Arcane source rows/program plus original callback timing, function lookup, template constructor and negative duration fixtures. No target calls.',nativeImage=dict(sourceSha256=env['manifest']['sourceSha256'],derivedSha256=env['manifest']['derivedSha256']),dependencies=[dict(url='/reference/native-equipment/arcane-program.json',sha256=sha(programPath.read_bytes())),dict(url='/reference/native-combat/recovery-mana.json',sha256=sha((ROOT/'public/reference/native-combat/recovery-mana.json').read_bytes()))],harnessInputs=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in[ROOT/'tools/extraction/native_arthur_passive_fixtures.py',manaSource,control]],selectedRows=source,templateConstructor=ctor,durationFixtures=durations,periodicFixtures=traces,manaRequestFixtures=manaFixtures,originalRelativeRelocations=[dict(slotRva=hex(k),targetRva=hex(v))for k,v in links.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(raw(a,l)),bytesHex=raw(a,l).hex(),assembly=dis(a,l))for n,a,l in regions],contract=dict(defaults='SelectedsourceoverridesonlySkillFuncType58. Originaltemplateconstructorclearsaccurate58/render59 andsetsindex54=-1, selectingordinaryfunction-type lookup.',missing='Main914245 findsactualfn58 record atindex1 withfrequency5000,Param1=10. Auxiliary9142451 has no58; original36AD990 returnsnull/index-1. Initializer2EAE734 skipsvalidpath before271=true. It isabsent/ineligible, notfn58withargument0.',schedule='BaseEnter attemptsphase0 immediately; admittedmainworker invokesfn58. Update inaccuratefalse usesrelative-time delta accumulation, emitsatmostonceat>=5000, resetsaccumulator0 anddiscardsovershoot. Equality5000emits; repeatedsame timestampdoesnot. BaseLeaveattemptsphase2; existingfn58requestproofsuppressesphase2.',duration='Bothrowsduration-1: originalbasecalculatorreturns-1;Action.SetDuration turnsnegativeinto1073741823 andrescales admittedscalable2000event tothatspan. Thus theauthored2000doesnotendordinaryadmittedBuffafter2seconds. Thisisfinite native sentinel, notmathematicalinfinity.',admission='Wholeperiodicfixtures supplysuccessfulinitializereligibility/frequency for main, orfailedeligibility foraux; actualfunctionlookup/copy areseparateoriginalfixtures. Full initializer actor/config/context gates andfn58dispatch/stateapplication are notjointlyemulated.',resource='Newselectedfn58 fixtures reuseoriginalrecovery-mana callback: suppliedliteralmode0/amount10 requests currentMagic+10 onphase0/1 forMagic0; NoEnergy1 andphase2 areseparateguardedpaths. Finalresource98 is requestrecorder, soactualresource setter remainsseparate.'),fixtureContract=dict(actual=['wholeoriginalfn58 request with literalmode0/amount10 andoriginalMagic0/NoEnergy1kindgetters','wholeoriginalperiodicEnter/Update/Leave functionalbranches withrenderfalse','originaltemplateconstructor','originalrowfunctionlookup andrecordcopy','originalrowdurationcalculator andActionrescaler'],endpoints=['Periodicinitializer suppliesexactsourcefrequency5000 andexpliciteligibility; thisdoesnotreplaceahealingresult','Periodicworkerrecordsendpointphases andeligibility, notactualfn58calls','Templateconstructor debugendpoint inert','Actionrescaler suppliedscalableeventclass/start/duration endpoints','Cosmeticrenderfalse sourcebranch, referencesandobservers excluded','Manafixture literalparameter reader andconfiguredkind0 lookup; neutraloptionalcoefficients/hooks; finalresource98requestrecorder' ],targetCalls=0),limits=['No fullnativeActionconstruction/firstupdate/castobservation orphysicalclock benchmark.','Immediate row startupforwards currentframe delta; periodicworkerphase0 isonactualeventEnter, notunconditionalshoptransactiontime.','No newordinaryMana regenerationtimer multiplier; resource kind/getter/setter lifecycle retainsseparateadmissions.','Unknowninitializeroverrides, accuracyreferences, renderreplacement andexternalstop remainoutsideordinaryselectedscope.'])
 out=ROOT/'public/reference/native-equipment/arcane-mana-timing.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),traces=len(traces))))
