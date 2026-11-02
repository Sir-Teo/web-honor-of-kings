#!/usr/bin/env python3
"""Equipment child rule4 replacement and selected row-backed duration. Offline."""
import ast,json,struct,sys
from pathlib import Path
import build_native_arthur_primary_readmission as old
from core_code import data,dis,rel
ROOT,REF,sha=old.ROOT,old.REF,old.sha

def source_function(path,name,env,replacements=()):
 text=path.read_text();node=next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef)and n.name==name);body=ast.get_source_segment(text,node)
 for a,b in replacements:body=body.replace(a,b)
 exec(compile(body,str(path),'exec'),env)
 return env[name]

env=dict(vars(old))
fixture=source_function(ROOT/'tools/extraction/build_native_arthur_primary_readmission.py','fixture',env,[
 ('0x2b2f000,','0x2b2f000,0x2b30000,0x4ab8000,'),
 ('(0x2b2f264,0x9cc),','(0x2b2f264,0x9cc),(0x2b2fee0,0xf8),'),
 ('(0x4b37d18,0x36aaee8),','(0x4ab8500,0x2b2fee0),(0x4b37d18,0x36aaee8),'),
 ("rows=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']","rows=None"),
 ("index=next(i for i,r in enumerate(rows) if r['iCfgID']==combine_id);raw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes()","index=_row_indices[combine_id];raw=_raw_table")])
# Extract only the reusable functions, never execute old generator top-levels.
durationEnv=dict(vars(old));durationEnv['raw']=data
control=ROOT/'tools/extraction/build_native_angela_s2_initial_control.py'
duration=source_function(control,'duration',durationEnv)
setduration=source_function(control,'setduration',durationEnv,[('1500','3000')])

if __name__=='__main__':
 sourcePath=ROOT/'public/reference/native-equipment/healing-reduction.json';parent=json.loads(sourcePath.read_bytes());table=REF/'volume-0/d87f9dff4a929959.bin';raw=table.read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
 env['_raw_table']=raw;env['_row_indices']={r['id']:r['sourceRow']for r in parent['table79']['rows']}
 rows=[];durations=[];fixtures=[]
 for cid in [911301,911303]:
  r=next(r for r in parent['table79']['rows']if r['id']==cid);f=r['fields'];assert (f['bOverlayRule'],f['iOverlayMax'],f['bOverlayType'],f['iDuration'])==(4,1,0,2500)
  off=r['byteOffset'];row=raw[off:off+1048];assert sha(row)==r['rowSha256'];rows.append(r)
  durationEnv['row']=row;assert duration()==2500
  durations.append(dict(combineId=cid,baseDuration=2500,setDuration=setduration(2500)))
  other=911303 if cid==911301 else 911301
  for specs in [[],[{'combineId':cid}],[{'combineId':other}],[{'combineId':cid},{'combineId':other}],[{'combineId':cid},{'combineId':cid}],[{'combineId':cid,'actionEnded231':True}],[{'combineId':cid,'generationValid':False}],[{'combineId':cid,'actionValid':False}]]:fixtures.append(fixture(cid,specs))
 assert all(f['admitted']for f in fixtures)
 assert all(f['incomingOverlay']==1 for f in fixtures)
 for offset in [0,8]:
  assert fixtures[offset+1]['events']==[{'operation':'stopOld','index':0,'arg1':0,'arg2':0},{'operation':'setIncomingOverlay','value':1}]
  assert fixtures[offset+2]['events']==[{'operation':'setIncomingOverlay','value':1}]
  assert fixtures[offset+4]['events']==[{'operation':'stopOld','index':1,'arg1':0,'arg2':0},{'operation':'stopOld','index':0,'arg1':0,'arg2':0},{'operation':'setIncomingOverlay','value':1}]
 for d in durations:assert d['setDuration']==dict(requested=2500,actionLength=2500,eventStart=0,eventDuration=2500)
 jumpPath=REF/'recovered/hou-yi-s2-slow/overlay-rule-jump-table.bin';jump=jumpPath.read_bytes();receipt=json.loads(jumpPath.with_suffix('.bin.json').read_bytes());assert sha(jump)==receipt['sha256'];assert jump==jumpPath.with_name('overlay-rule-jump-table-end.bin').read_bytes();assert 0x2b2f470+4*struct.unpack_from('<H',jump,6)[0]==0x2b2f558
 assert rel[0x4ab8500]==0x2b2fee0
 ranges=[('whole ordinary admission',0x2b2f264,0x9cc),('rule4 at-cap replacement helper',0x2b2fee0,0xf8),('same-ID active context getter',0x2fd9b18,0x128),('same-ID bulk removal',0x2fd8178,0x260),('effective overlay cap',0x36aaee8,0x278),('Buff duration setup',0x36ad01c,0xf4),('row-backed duration calculator',0x36af39c,0x25c),('Action duration scaler',0x2d27844,0x314)]
 proof=dict(schemaVersion=1,authority='Exact selected source child rows and original ARM64 admission/getter/cap/removal/rule4 helper, base duration and Action rescale fixtures. No target calls.',dependencies=[dict(url='/reference/native-equipment/healing-reduction.json',sha256=sha(sourcePath.read_bytes())),dict(url='/reference/native-combat/arthur-primary-readmission.json',sha256=sha((ROOT/'public/reference/native-combat/arthur-primary-readmission.json').read_bytes()))],sourceRows=rows,programs=[p for p in parent['programs']if p['combineId']in[911301,911303]],admissionFixtures=fixtures,durationFixtures=durations,jumpTable=dict(rva='0x10f905e',sha256=sha(jump),bytesHex=jump.hex(),receipt=receipt,rule4Branch='0x2b2f558'),relocations=[dict(slotRva='0x4ab8500',targetRva='0x2b2fee0')],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in ranges],contract=dict(rule4='For admitted cap1 same-ID active context, jump4→2B2F558 calls2B2FEE0. Helper preserves old overlay count, bulk-stops eligible same-ID contexts, assigns that count to incoming context and returns admittedtrue. Fresh incoming context/action replaces old; this is not an old-action timer refresh.',differentIds='Target-owned matching and bulk-removal use exact combineID.911301 and911303 do not remove each other; no source/originator filter is supplied here. Cross-source same-ID requests share this matching scope.',layers='Selected max1 yields incoming overlay1 for empty, single active or duplicate same-ID lists. Duplicate eligible contexts are stopped in reverse list order; stale generation/invalid Action/ended Action are ignored by active getter.',duration='Selected child row iDuration2500 is returned by original36AF39C under neutral modifiers.36AD01C routes positive duration intoAction.SetDuration; original2D27844 replaces declaredAction3000 with2500 and rescales admitted scalable0..3000 event to0..2500.',lifetime='2500 is a qualified fresh incoming Action local duration. Deferred stop/removal scheduling, current action clock, source/target duration modifiers and external interruptions remain separate; no exact wall-clock2500 claim.'),fixtureContract=dict(actual=['whole admission','original effective max and active getter','original rule4 helper and same-ID bulk remove','original base duration and Action scaler'],endpoints=['Old context virtual78 records stop request; removal callbacks and modifier exit are not executed','Incoming overlay setter records and sets70; view callbacks omitted','Sourceextra-overlay list empty; row growth0','Duration modifiers/overrides neutral; scalable event identity/class callbacks supplied','Action.SetDuration fixture uses a prepared scalable event; actualAGE event concrete inheritance is not newly established'],targetCalls=0),limits=['No whole replacement→ActionStop→function64phase2→incomingphase0 composition or transient modifier overlap claim.','DifferentIDs remain separate contexts, but their Property35 accumulation/compound policy is a distinct source obligation.','SkillFuncDuration scalable classification and exact effect-start/end scheduling should retain existing source admissions; rescaler fixture does not invoke actual equipment AGE event.','No current native effect activation or complete BuffManager insertion lifecycle observed.'])
 out=ROOT/'public/reference/native-equipment/rule4.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),admissionFixtures=len(fixtures),durationFixtures=len(durations))))
