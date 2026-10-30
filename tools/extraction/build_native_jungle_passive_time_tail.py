"""New supplement: execute original post-init tail with row+B4 zero."""
from pathlib import Path
import json,sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
p=ROOT/'tools/extraction/build_native_jungle_passive_time_install.py'
s=p.read_text().split('fixtures=')[0]
assert s.count('Q(0x4ae4d38,0x100010)')==1
s=s.replace('(0x2f37c58,0x4c)]','(0x2f37c58,0x4c),(0x2f456c4,0xa4)]').replace('Q(0x4ae4d38,0x100010)','Q(0x4ae4d38,0x2f456c4)')
scope={};exec(compile(s,str(p)+' [new tail extension]','exec'),scope)
fixtures=[scope['fixture'](q)for q in [[0,1,0,0,0,0,0],[66,0,3,4,5,6,7],[100,-1,0,0,0,0,0],[0,2,0,17,0,0,0]]]
assert all(not f['calls'] and f['countCC']==0 and f['elapsedD0']==0 for f in fixtures)
old=ROOT/'public/reference/native-entities/jungle-passive-time-install.json'
assert sha(old.read_bytes())=='68e7dd96b57ea38c57cf819fffdfd17b716410fc2a5d99fd7ca9dd5557459423'
b=data(0x2f456c4,0xa4)
proof=dict(schemaVersion=1,authority='Whole original PassiveTime/base init including real post-init tail, prepared physical row+B4zero; no live calls.',dependency=dict(url='/reference/native-entities/jungle-passive-time-install.json',sha256=sha(old.read_bytes())),generatorDependency=dict(path=str(p),sha256=sha(p.read_bytes())),additionalSource=dict(rva='0x2f456c4',length=len(b),bytesHex=b.hex(),sha256=sha(b)),fixtures=fixtures,conclusions=['Base virtual78 copies physical row parameters2c..44 to18..30 before time-event installation.','C0=parameter1; C4=positive parameter2 else INT_MAX; C8=parameter4. Parameter3 is not the dependency.','Real post-init2f456c4 first reads actual owning context row+B4; zero returns without an action execution request.','CountCC and elapsedD0 remainzero after complete selected init. This is separate from subsequent update and action immediate-execute.'],limits=['Actual native named passive table126 loader, row identity and installed event/controller remain required.','Prepared row+B4zero only. Nonzero sharing-group branch can reuse sibling elapsed time and is unported.','No subsequent update/action installation, born animation start, display availability or absolute match clock admitted.'])
out=ROOT/'public/reference/native-entities/jungle-passive-time-tail.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
