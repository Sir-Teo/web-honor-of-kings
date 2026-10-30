"""New immutable passive installed-row/dispatch supplement; no old proof edits."""
from pathlib import Path
import json,struct,hashlib,sys
from native_arthur_passive_delivery_fixtures import fixtures,RANGES
from build_native_hou_yi_s2_slow import ROOT,REF,data
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import rel
sha=lambda b:hashlib.sha256(b).hexdigest();O=ROOT/'public/reference/native-combat'
base=(O/'arthur-passive.json').read_bytes();old=json.loads(base)
specs={
 'passive-factory-header-1029-aj':['passive-factory-registry-header'],
 'passive-factory-records-1029-ak':['passive-factory-first5-records'],
 'passive-factory-descriptors-1029-al':['passive-factory-descriptor-key1','passive-factory-descriptor-key4'],
 'condition-factory-header-1029-am':['condition-factory-registry-header','condition-factory-zero-fallback'],
 'condition-factory-first-record-1029-ao':[],
 'passive-data-actual-rows-1029-ay':['passive-data-manager-wrapper','passive-data-fallback-table-header','passive-table-buffer-header152','passive-table-16600-16610-16620'],
 'passive-event-headers-1029-az':[],
 'passive-event-vtables-1029-bb':[],
}
captures=[]
for name,names in specs.items():
 p=REF/'recovered/arthur-solo'/name;s=json.loads((p/'summary.json').read_text());files=[]
 # Keep all explicitly paired passive/event/header evidence, excluding generic runtime guards.
 for f in p.glob('*.bin'):
  if f.stem.endswith('-end'):continue
  if names and f.stem not in names:continue
  if not names and not any(t in f.stem for t in['passive','condition']):continue
  end=f.with_name(f.stem+'-end.bin');assert end.exists(),f
  b=f.read_bytes();assert b==end.read_bytes(),f
  files.append({'name':f.name,'length':len(b),'sha256':sha(b),'bytesHex':b.hex(),'pairedEqual':True})
 captures.append({'folder':str(p),'summarySha256':sha((p/'summary.json').read_bytes()),'summary':s,'files':files})
ay=next(c for c in captures if c['folder'].endswith('-ay'));az=next(c for c in captures if c['folder'].endswith('-az'));bb=next(c for c in captures if c['folder'].endswith('-bb'))
rows=bytes.fromhex(next(f['bytesHex']for f in ay['files']if f['name']=='passive-table-16600-16610-16620.bin'));assert len(rows)==552
selected=[r for r in old['records']if r['id']in[16600,16610,16620]]
for i,r in enumerate(selected):assert sha(rows[i*184:(i+1)*184])==r['rowSha256'];assert struct.unpack_from('<i',rows,i*184)[0]==r['id']
assert ay['summary']['values']['override10']=='0x0'
ctx=az['summary']['values']['contexts'];assert [c['id']for c in ctx]==[16600,16610,16620]
for i,c in enumerate(ctx):
 assert c['validGeneration'];assert c['rowDataA8']==hex(0x7069d5133c+selected[i]['byteOffset']);e=c['event'];assert e['rowData38']==c['rowDataA8'];assert e['owner58']==az['summary']['host'];assert struct.unpack_from('<I',bytes.fromhex(e['headerHex']),0xa0)[0]&0x7fff==0;assert e['cooldown14']==[0,500,2000][i];assert e['params18_30']==([0,1,0,0,0,0,0]if i==0 else[0]*7)
vts=bb['summary']['values']['eventVtables'];assert [v['slots']['0xa0']['rva']for v in vts]==['0x2f455ac','0x2f45a0c'];assert all(v['slots']['0x70']['rva']=='0x2f37960'for v in vts)
slots=[0x4b71fb0,0x4b71fb8,0x49ebad0,0x49ebae0,0x4b7ece8,0x4b7ecf8,0x4a16ba0,0x4a16bb0,0x4ae4d18,0x4ae3ed8,0x4ae3e58,0x4ae4d38,0x4aa3b38,0x4ae4d90,0x4ae4d08]
ranges=RANGES+[(0x38770c4,0x180),(0x36842bc,0x220),(0x2f24790,0x10c),(0x2f2489c,0xc0),(0x2f23b78,0x1f0),(0x2f24f28,0x88),(0x2f468a8,0x140),(0x409c5a4,0xa0),(0x351df18,0xbc),(0x292dce4,0xe0),(0x2f37960,0x220),(0x2f46cd8,0xe8),(0x2f45ab8,0x68),(0x2f456c4,0xa4),(0x3a3da68,0xc),(0x3a3db2c,0xc),(0x3a3d9b0,0xbc),(0x3a3da74,0xb8),(0x3a82e64,0x30),(0x2f45860,0x30),(0x2f45c00,0x44)]
p={'schemaVersion':1,'authority':'Paired passive original process bytes close actual selected table126 rows, owned contexts/event parameters and actual event virtual slots. Unchanged offline ARM64 time consumers close update/cooldown semantics. No application calls/hooks/writes.','dependency':{'url':'/reference/native-combat/arthur-passive.json','sha256':sha(base)},'currentJoin':{'ids':[16600,16610,16620],'nativeTableId':126,'stride':184,'rawBase':'0x7069d5133c','rowSourceEqual':True,'wrapperOverrideNull':True,'holderRemapCount':0,'internalTableExtensionNonNull':True,'qualification':'Original Find first returns a present local row before consulting +B8 extension; current owned context A8 pointers equal each source-equal local record. Extension is not declared empty. These are paired endpoint observations, not all modes or a whole-session stability claim.'},'captures':captures,'dispatch':{'normalProducer':['ActorRoot38770c4→SkillComponent virtual90','36842bc→PassiveHolder virtual90','2f24790 contexts in forward order→event virtualA0'],'actualEventUpdate':{'16600':'0x2f455ac','16610':'0x2f45a0c','16620':'0x2f45a0c'},'actualProgramDelivery':'0x2f37960→context2f46cd8→genericAGE2d2a980','cooldown':'subtract delta/saturate0 BEFORE CanTrigger; <=0 permits one delivery; successful delivery resets full500/2000; no elapsed catchup','deadState1':'16600 has no alive wrapper; 16610/20 selected param5=0 freezes remaining and clears elapsed; delivered counts retained','notification':'selected param3=0 matching owner callback does not reset count; notification producer identity not named here','rejectedInference':'Factory thunk target can alias an earlier body; adjacent-body DeadHurt interpretation is invalid. Actual owned virtual slots are the dispatch authority.'},'fixtures':fixtures(),'relocationSlots':[{'rva':hex(a),'target':hex(rel[a])}for a in slots],'code':[{'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'bytesHex':data(a,n).hex()}for a,n in ranges],'limits':['Actual top-level hero spawn/revive installation caller remains unclosed; current owned installation is positively observed and helper requires actual selected installation. No automatic reset/reinstall on revive.','ActorRoot/AGE global pass ordering, pauses and delta producer rates remain caller policies. Helper outputs ordered program requests, without HP mutation.','Fixture virtual70 records successful program delivery and models original resetCD write; downstream context allocation/skin gates/AGE execution are source-bound separately, not executed in this fixture.','Current process endpoints close literal event parameters for these installed contexts only; external reinitialization/remap/mode mutation is not generalized.','Property5 amount/periodic children and P11/P2 speed filtering retain prior proof boundaries; no generic-slow or continuous1%-totalHP substitute.']}
out=O/'arthur-passive-delivery.json';out.write_text(json.dumps(p,indent=2)+'\n');digest=sha(out.read_bytes());(ROOT/'src/native-arthur-passive-delivery-profile.ts').write_text('export const NATIVE_ARTHUR_PASSIVE_DELIVERY_SOURCE='+json.dumps({'url':'/reference/native-combat/arthur-passive-delivery.json','sha256':digest})+' as const;\n');print(digest)
