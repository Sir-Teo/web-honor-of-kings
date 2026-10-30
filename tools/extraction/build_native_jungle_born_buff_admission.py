"""Independent source900032 rule3/max1 receiver admission, original ARM."""
import ast,json,struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
old=ROOT/'tools/extraction/build_native_arthur_primary_readmission.py';s=old.read_text();tree=ast.parse(s);fn=next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='fixture');ns=dict(globals());exec(ast.get_source_segment(s,fn),ns)
specs=[[],[dict(combineId=900032)],[dict(combineId=900032,actionEnded231=True)],[dict(combineId=166190)],[dict(combineId=900032,stopped76=True)],[dict(combineId=900032),dict(combineId=900032)],[dict(combineId=900032,actionValid=False)],[dict(combineId=900032,generationValid=False)]]
fs=[ns['fixture'](900032,v)for v in specs];assert all(f['admitted']and f['incomingOverlay']==1 for f in fs)
assert [e['index']for e in fs[5]['events']if e['operation']=='stopOld']==[1,0]
assert not any(e['operation']=='stopOld'for f in[fs[0],fs[2],fs[3],fs[4],fs[6],fs[7]]for e in f['events'])
rows=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'];r=next(r for r in rows if r['iCfgID']==900032)
fields={k:r[k]for k in['bOverlayRule','iOverlayMax','bOverlayMaxGrowType','bIsDisableStopActionWhenOverlayReplace','bAgeImmeExcute','bAgeImmeStop','bIsGroupBySrc','bSrcType']};assert list(fields.values())==[3,1,0,0,1,0,0,0]
deps=[]
for url in['/reference/native-entities/jungle-born-duration.json','/reference/native-combat/arthur-primary-readmission.json','/reference/native-combat/hou-yi-s2-slow.json']:
 p=ROOT/'public'/url.removeprefix('/');deps.append(dict(url=url,sha256=sha(p.read_bytes())))
rs=[(0x2b2f264,0x9cc),(0x2fd8178,0x260),(0x2fd9b18,0x128),(0x36aaeb8,0x30),(0x36aaee8,0x278)]
proof=dict(schemaVersion=1,authority='Actual900032 row-backed original target-owned admission/getter/max/bulk receiver paths; no live context installation.',dependencies=deps,row900032=fields,fixtures=fs,source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in rs],facts=['Source rule3/max1 admitsincomingoverlay1. Existingmatch is exactcombine900032 inactualtarget-owned list withvalidcontext andvalidnonendedAction. Empty source/originatorfilter meansdifferentcasters are not automatically separated.','Ifsuchactivematch exists, bulkstop scansactualtargetlist inreverse, requestingstop(0,0) forvalidmatchingcontexts notalreadyStopped76. Ended/missingAction alone doesnotselectactiveexistingmatch.','bAgeImmeStop0 doesnotforce synchronous eventleave. Old/newcontributions can coexist untilactualmanagercleanup; source callbacks/reentrancy remaincalleradmitted.','This doesnot deduplicate casts or allselfrequests; a laterfreshactualcontext canbeadmittedagain.'],contract=dict(targetCalls=0,actual='Wholeoriginaladmission/getter/effective-max/bulk withactual900032rawrow',stubs=['oldvirtualstoprecordsrequest','incomingoverlaysetterwritesrequestedvalue','debug/refcleanupnonmutating']),limits=['ActualBuffContextallocation/rowloader/listpopulation/Actioninitialization and callbacks remainrequired.','No complete900032manager orcurrentremainingtimer.','No currentmonstercontextsample orautomaticrespawnresetclaim.'])
out=ROOT/'public/reference/native-entities/jungle-born-buff-admission.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
