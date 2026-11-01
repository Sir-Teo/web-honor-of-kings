"""Source142901 own-overlay replacement and saved movement contribution. Offline only."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel
raw=data;sha=lambda b:hashlib.sha256(b).hexdigest()

def source(path,name,edits=()):
 t=(ROOT/'tools/extraction'/path).read_text();node=next(n for n in ast.parse(t).body if isinstance(n,ast.FunctionDef)and n.name==name);s=ast.get_source_segment(t,node)
 for a,b in edits:assert a in s,a;s=s.replace(a,b)
 ns=globals().copy();exec(s,ns);return ns[name]

admission=source('build_native_arthur_primary_readmission.py','fixture',[
 ("json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']",'CACHED_ROWS'),
 ("(REF/'volume-0/d87f9dff4a929959.bin').read_bytes()",'CACHED_TABLE'),
 ('0x4b37000,0x4aec000','0x4ab8000,0x4b37000,0x4aec000'),
 ('(0x36aaee8,0x278)', '(0x36aaee8,0x278),(0x2b2fee0,0xf8)'),
 ('(0x4b37d38,overlay)', '(0x4ab8500,0x2b2fee0),(0x4b37d38,overlay)'),
 ('Q(old,vt);','Q(old,vt);Q(old+0xb0,row);'),
 ('W(old+0x70,1)',"W(old+0x70,s.get('overlay',1))")])

def amount(layer,old=0,state=0,saved=0,explicit=0):
 # Execute complete generic function, source amount helper, and original parameter reader.
 generic=source('build_native_hou_yi_s2_slow.py','generic',[
  ("u.mem_write(0x430ed80,data(0x430ed80,0x6c0))", """u.mem_write(0x430ed80,data(0x430ed80,0x6c0));u.mem_write(0x430e710,data(0x430e710,0x3b4))
 for a,n in [(0x2eac000,0x1000),(0x4aeb000,0x1000)]:u.mem_map(a,n)
 u.mem_write(0x2eaccdc,data(0x2eaccdc,0x100));u.mem_write(0x2eacb94,data(0x2eacb94,0x64))"""),
  ('(0x4bee310,amt),(0x4addec8,param),(0x4ac4c88,remove)', '(0x4bee310,0x430e710),(0x4addec8,0x2eaccdc),(0x4addea0,0x2eacb94),(0x4addeb0,0x2eacba8),(0x4a4ea60,noop),(0x4ac4b48,hot),(0x4ac4b58,hot),(0x4aeb6c0,hot),(0x4aeb6d0,hot),(0x4ac4c78,remove),(0x4ac4c88,remove)'),
  ('W(0x200008,7);', """W(0x200060,6);W(0x200068,1);W(0x20006c,200);W(0x200110,STATE);W(0x200114,SAVED);W(0x200224,EXPLICIT)
 Q(0x200168,0x204000);W(0x200170,7);W(0x20400c,7);W(0x204070,LAYER);Q(0x2040b0,0x205000)
 Q(0x200018,0x201000);W(0x200020,7);W(0x201190,7);W(0x20200c,7)
 W(0x200008,7);"""),
  ('read(0x203064)-v', 'read(0x203064)+(-v if STATE==2 else v)'),
  ('(UC_ARM64_REG_W2,0)', '(UC_ARM64_REG_W2,1)'),
  ("'sourceAmount':amount","'amountProvider':'original430e710'"),
  ("'removeArguments':out", "'propertyArguments':out,'saved114':read(0x200114)")])
 # Re-extracting the bounded function isolates explicit fixture state from frozen builders.
 generic.__globals__.update(STATE=state,SAVED=saved,LAYER=layer,EXPLICIT=explicit)
 f=generic(0,0,old);f.update(ownBuffOverlay=layer,state=state,explicit224=explicit);return f

if __name__=='__main__':
 movementPath=ROOT/'public/reference/native-combat/angela-passive-movement-effect.json';movement=json.loads(movementPath.read_bytes())
 br=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo'];idx=next(i for i,r in enumerate(br['rows'])if r['iCfgID']==142901);cfg=br['rows'][idx]
 table=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(table)==br['sourceSha256'];row=table[152+idx*1048:152+(idx+1)*1048]
 assert movement['source']['row']['functions'][0]['parameters']==[1,200]+[0]*17
 assert cfg['bOverlayRule']==4 and cfg['iOverlayMax']==10 and cfg['iDuration']==3000 and cfg['bAgeImmeStop']==cfg['bAgeImmeExcute']==1
 admission.__globals__.update(CACHED_ROWS=br['rows'],CACHED_TABLE=table)
 cases=[[],*[ [dict(combineId=142901,overlay=n)]for n in [1,2,9,10]], [dict(combineId=142900,overlay=9)],[dict(combineId=142901,overlay=9,actionEnded231=True)],[dict(combineId=142901,overlay=9,generationValid=False)]]
 admissions=[admission(142901,s)for s in cases]
 assert [f['incomingOverlay']for f in admissions]==[1,2,3,10,10,1,1,1]
 assert all(f['admitted']for f in admissions)
 amounts=[amount(n)for n in [1,2,3,9,10]]
 assert [f['nextPercent64']for f in amounts]==[200,400,600,1800,2000]
 exits=[amount(1,old,2,saved)for old,saved in [(200,200),(900,400),(3000,2000)]]
 assert [f['nextPercent64']for f in exits]==[0,500,1000]
 durationPhase=source('native_arthur_s1_lifecycle_fixtures.py','periodic',[("'enter':0x2eaf650,'update':0x2eb0f6c,'leave':0x2eb0334","'enter':0x2eae33c,'update':0x2eae430,'leave':0x2eae3b0"),('(0x2eae3b0,0x54)','(0x2eae3b0,0x84)')])
 phases=[durationPhase(op)for op in ['enter','update','leave']]
 for f in phases:f.pop('resolvedFrequency0');f.pop('template59False')
 assert [f['SSFStateDispatches']for f in phases]==[[0],[],[2]]
 completion=source('build_native_hou_yi_passive_clock.py','completion_fixture');completionFixtures=[completion(t,1)for t in [2999,3000,3001]]
 duration=source('build_native_angela_s2_initial_control.py','duration');duration.__globals__['row']=row;assert duration()==3000
 setduration=source('build_native_angela_s2_initial_control.py','setduration',[('1500','3000')]);scaled=setduration(3000)
 codeRanges=[(0x2b2f264,0x9cc),(0x2b2fee0,0xf8),(0x2fd9b18,0x128),(0x36aaee8,0x278),(0x2fd8178,0x260),
  (0x430e710,0x3b4),(0x430ed80,0x6c0),(0x2eaccdc,0x100),(0x2eacb94,0x64),(0x36af39c,0x25c),(0x2d27844,0x314),(0x2d267d0,0x1c8),(0x2eae33c,0x68),(0x2eae3b0,0x84)]
 deps=['angela-passive-movement-effect','angela-passive-parent-defaults','angela-passive-target-recipient','arthur-s1-lifecycle','hou-yi-passive-clock','age-track-order']
 p=dict(schemaVersion=1,scope='142901 own layer replacement, ordinary function6 amount/save/undo and prepared3000ms duration; no live passive admission claim',
  dependencies=[dict(path='public/reference/native-combat/'+n+'.json',sha256=sha((ROOT/'public/reference/native-combat'/(n+'.json')).read_bytes()))for n in deps],
  sourceTableSha256=sha(table),
  extractionInputs=[dict(path='tools/extraction/'+n,sha256=sha((ROOT/'tools/extraction'/n).read_bytes()))for n in ['build_native_arthur_primary_readmission.py','build_native_hou_yi_s2_slow.py','build_native_angela_s2_initial_control.py','build_native_hou_yi_passive_clock.py','native_arthur_s1_lifecycle_fixtures.py']],
  jumpTable=dict(rva='0x10f905e',bytesHex=(REF/'recovered/hou-yi-s2-slow/overlay-rule-jump-table.bin').read_bytes().hex()),
  combine=dict(id=142901,rowIndex=idx,rowHex=row.hex(),rowSha256=sha(row),durationMs=3000,overlayRule=4,maxOverlay=10,immediateExecute=True,immediateStop=True),
  admissionFixtures=admissions,durationPhases=phases,amountFixtures=amounts,exitFixtures=exits,baseDurationFixture=3000,setDurationFixture=scaled,completionFixtures=completionFixtures,
  bindings={hex(a):hex(rel[a])for a in [0x4ab8500,0x4bee310,0x4bee328,0x4ac4c78,0x4ac4c88,0x4addec8,0x4addea0,0x4addeb0]},
  code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in codeRanges],
  actual=['Complete admission/getter/effectiveMax/bulkstop code with actual142901 row','Complete rule4 cap branch2b2fee0; same-ID bulkstop then incomingoverlay retains oldcount10','Complete generic430ed80, source amount430e710 and parameter reader2eaccdc with own BuffContext70','Original row-backed duration calculator and complete Action.SetDuration'],
  prepared=['Actual target list/valid context Action membership provided; virtual78 stop records call rather than executing lifecycle','Incoming overlay setter records and stores70; source max extra-list empty; unchanged row/no override','Own BuffContext70 supplied and explicit SSF224=0; zero source totals and native growth0 supplied as prepared inputs','Property15 percentage setter captured with ordinary additive arithmetic; hooks/caps/stat readback outside fixture','Action clock/stop and saved contribution removal compose under separately sealed manager/Action lifecycle conditions'],
  findings=['Fresh142901 admission sets own layer1. Existing eligible same-ID layer1..9 causes old-context stop and new layer n+1. At cap10 full rule4 helper stops old and installs new layer10; no independent per-stack expiry is authored by this route.',
   'Own layer n produces positive200*n basis points, saved atSSF114. Leave state2 subtracts saved114 even if current ownlayer or resolved amount changed. Other contributions survive.',
   'Own row/program duration3000 and immediate execute/stop flags1; separate new Action lifetime begins on each admitted application. It does not inherit mark14200 count or timer.',
   'Normal strict-crossing Action stop (>3000, not equality) and depth0 immediate leave apply under prior shared clock proof; pauses/rate changes/external hooks remain admissions.'],
  limits=['No actual passive142901 activation, current property15 object, native clock delivery or final movement speed observed','Property15 effective total/caps/hook/alternate compound mode and active other contributions remain separate','Full context creation/fresh explicit224/defaults, runtime overrides, source actor remaps and removal veto/reentrancy remain caller conditions','Layer clamp statement assumes prior count1..10; malformed count>10 not silently normalized','No Game edit and no existing seal/generator/helper edits'],
  generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())))
 out=ROOT/'public/reference/native-combat/angela-passive-movement-lifecycle.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()))
