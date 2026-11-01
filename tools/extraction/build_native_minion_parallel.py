#!/usr/bin/env python3
"""Recover the normal lane tree's sole Parallel node and original child pass."""
from pathlib import Path
import hashlib,itertools,json,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,ELF
from native_minion_parallel_fixture import fixture,policies,CODE,LOAD_CODE,LITERALS
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
path=ROOT/'public/reference/native-minion-behavior/profile.json';behavior=json.loads(path.read_bytes())
def flatten(n):return[n]+[d for c in n['children']for d in flatten(c)]
key,normal=next((k,v)for k,v in behavior['programs'].items()if'Normal'in v['logicalPath'])
nodes=[n for n in flatten(normal['tree'])if n['tag']=='node'and n['attributes']['class']=='Parallel'];assert len(nodes)==1
node=nodes[0];props={k:v for n in node['children']if n['tag']=='property'for k,v in n['attributes'].items()}
assert props==dict(ChildFinishPolicy='CHILDFINISH_LOOP',ExitPolicy='EXIT_ABORT_RUNNINGSIBLINGS',FailurePolicy='FAIL_ON_ONE',SuccessPolicy='SUCCEED_ON_ALL')
assert[node['attributes']['id']]+[n['attributes']['id']for n in node['children']if n['tag']=='node']==['2','3','29']
selected=policies(props);assert selected==dict(failure=0,success=1,exit=1,childFinish=1)
enumFixtures=[]
values=dict(FailurePolicy=['FAIL_ON_ONE','FAIL_ON_ALL'],SuccessPolicy=['SUCCEED_ON_ONE','SUCCEED_ON_ALL'],ExitPolicy=['EXIT_NONE','EXIT_ABORT_RUNNINGSIBLINGS'],ChildFinishPolicy=['CHILDFINISH_ONCE','CHILDFINISH_LOOP'])
for choice in itertools.product([0,1],repeat=4):
 properties={k:v[i]for(k,v),i in zip(values.items(),choice)};result=policies(properties)
 assert list(result.values())==list(choice);enumFixtures.append(dict(properties=properties,fields=result))
fixtures=[]
def add(before,updates,**kwargs):
 f=fixture(before,updates,**kwargs);s=before.copy();calls=[];results=[]
 for i,v in enumerate(before):
  calls.extend([dict(kind='status',index=i,value=v),dict(kind='update',index=i)]);results.append(updates[i])
  if f['writeStatus']:s[i]=updates[i]
 status=2 if 2 in results else 3 if 3 in results else 1
 if status!=3:
  for i,v in enumerate(s):
   calls.append(dict(kind='status',index=i,value=v))
   if v==3:calls.append(dict(kind='abort',index=i))
 assert f['output']==dict(status=status,calls=calls,childStatuses=s),f
 fixtures.append(f)
for before,updates in itertools.product(itertools.product(range(4),repeat=2),repeat=2):add(list(before),list(updates))
for incoming in [0,1,2]:add([3,3],[2,3],incoming=incoming)
for before,updates in [([3,3],[2,1]),([1,2],[2,3]),([3,1],[1,2]),([0,3],[2,1])]:add(before,updates,write_status=False)
r=source_relocations();dispatch={hex(c):hex(r[c][1])for c in [0x4a7a040,0x4a79728,0x4a78b98,0x4a78b58,0x4a78b78,0x4a7a030]}
assert dispatch['0x4a7a040']=='0x266fd90'and dispatch['0x4a79728']=='0x26698b8'and dispatch['0x4a78b98']=='0x2662bdc'and dispatch['0x4a7a030']=='0x266fb50'
code=[]
for a,n in CODE+[LOAD_CODE,(0x266f9c4,0x9c),(0x266fa78,0x40)]:
 raw=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=raw.hex(),sha256=sha(raw),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(raw,a)]))
name=read(0x10e388d,9);assert name==b'Parallel\0'
proof=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),
 authority='Complete original ParallelTask forwarding and Parallel child-pass kernel, with original signed task-status getter. Child execution/status writes and abort lifecycle are declared producers; selected original policy-value handlers run separately.',
 dependencies=[dict(url='/reference/native-minion-behavior/profile.json',sha256=sha(path.read_bytes()))],dispatch=dispatch,code=code,
 className=dict(rva='0x10e388d',bytesHex=name.hex()),authoredNode=dict(programKey=key,id='2',children=['3','29'],properties=props,fields=selected),
 enumLiterals=[dict(rva=hex(a),value=v,bytesHex=read(a,len(v)+1).hex())for a,v in LITERALS.items()],enumFixtures=enumFixtures,fixtures=fixtures,
 contract=dict(visit='Task26698b8 ignores incoming status and forwards node10, agent and child vector60 to266fd90. LOOP1 updates every child in vector order, even if its stored status is success/failure, and does not stop after an earlier child failure.',
 result='Selected FAIL_ON_ONE0 overrides success and running. Otherwise SUCCEED_ON_ALL1 succeeds if all aggregate flags remain successful; INVALID0 returned by a child leaves aggregate flags unchanged. Any remaining running result yields Running3.',
 exit='For selected EXIT_ABORT_RUNNINGSIBLINGS1, terminal success/failure scans current child status again and requests abort for each stillRunning3 child. Parallel does not itself write those statuses or model recursive abort/Action cleanup.',
 owner='Generic child execution is a declared producer that optionally writes its returned status. The no-write controls prove abort reads stored task status, not only the returned values.',
 enum='Original selected value-handler blocks bind the eight plaintext enum tokens to policy fieldsBC/C0/C4/C8. String extraction and comparison are pure prepared producers. Complete property-key selection/XML parsing is not executed.',
 stubs=['Generic child execution returns each prepared status and optionally writes child40','Abort records requests without executing recursive/lifecycle cleanup','Policy-value string extraction supplies prepared C strings; comparison supplies equality/inequality']),
 limits=['No full minion tree, node entry/reentry/preemption, movement/skill lifecycle or Game integration is claimed.','The selected helper implements the sole authored normal-minion Parallel node, not arbitrary Parallel policy combinations.','Initialized SuccessPolicy/ExitPolicy key comparison strings at10712c8/10d0e6e are not observed; their file bytes are not substituted. Only selected value handlers execute.','Original class-name registration and node constructor/vtable code are retained static source facts, not a complete current factory/installation replay.'])
out=ROOT/'public/reference/native-minion-behavior/parallel.json';data=(json.dumps(proof,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=data
if changed:out.write_bytes(data)
print(json.dumps(dict(sha256=sha(data),bytes=len(data),fixtures=len(fixtures),enumFixtures=len(enumFixtures),written=int(changed))))
