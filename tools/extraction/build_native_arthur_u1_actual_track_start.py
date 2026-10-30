"""Original actual ordinary init gate for template68 and selected U1 stop-only track."""
from pathlib import Path
import json,hashlib
p=Path('tools/extraction/build_native_arthur_ultimate_cd_order.py');s=p.read_text();env={'__file__':str(p)};exec(s[:s.index('exec(src,ns)')],env);src=env['src'];ns=env['ns']
src=src.replace('ACTIVE=[6,18]','ACTIVE=[6,7,18]').replace('B(tr+0x7b,1);W(tr+0x70,1)','B(tr+0x7b,0);W(tr+0x70,0);B(tp+0x68,int(i==18))')
src=src.replace('B(tr+0x79,1);','B(tr+0x79,int(i in ACTIVE));B(tp+0x69,int(i not in ACTIVE));')
src=src.replace('Q=lambda a,n:',"u.mem_map(0x2d25000,4096);u.mem_write(0x2d25e6c,data(0x2d25e6c,0x80));u.mem_write(0x2d26260,data(0x2d26260,0x16c))\n Q=lambda a,n:")
src=src.replace('def sequence(samples):','def sequence(samples,stopFlag=None):')
src=src.replace(' output=[]',''' for reg,val in[(UC_ARM64_REG_X0,A),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(reg,val)
 u.emu_start(0x2d25e6c,0x2d25eec,count=10000)
 initial={str(i):{'active':bool(u.mem_read(TRACKS+i*0x100+0x7b,1)[0]),'starts':rw(TRACKS+i*0x100+0x70),'template68':bool(u.mem_read(TEMPLATES+i*0x100+0x68,1)[0])}for i in ACTIVE}
 output=[]''')
src=src.replace(' return output',''' stopTrace=None
 if stopFlag is not None:
  trace.clear();B(A+0x23a,int(stopFlag));W(A+0x148,samples[-1][1]if samples else0);W(A+0x120,2000)
  for reg,val in[(UC_ARM64_REG_X19,A),(UC_ARM64_REG_SP,0x30ff00)]:u.reg_write(reg,val)
  u.emu_start(0x2d26260,0x2d263cc,count=100000);stopTrace=list(trace)
 return {'initial':initial,'passes':output,'stopFlag23a':stopFlag,'stopTrace':stopTrace}'''.replace('else0','else 0'))
exec(src,ns)
fixtures=[dict(name=name,result=ns['sequence'](samples,flag))for name,samples,flag in [('normal66',[(66,66,{}),(66,132,{}),(66,198,{})],None),('fresh151',[(151,151,{})],None),('zero',[(0,0,{})],None),('early-stop-flagtrue',[(66,66,{})],True),('early-stop-flagfalse',[(66,66,{})],False),('late-stop-flagtrue',[(66,66,{}),(66,132,{}),(66,198,{})],True)]]
from core_code import data
sha=lambda b:hashlib.sha256(b).hexdigest();regions=[(0x283cbcc,0x54),(0x2d25e6c,0x80),(0x2d26e90,0x2ac),(0x2d26260,0x16c),(0x2d20180,0x140),(0x2a4039c,0xe4),(0x2d20bcc,0xa4)]
proof=dict(scope='Source flags9→template68, whole ordinary ActionStart trackloop, normalfullforward Tick and boundedstop-phase trackloop. Actualroot7eventbody recorded only.',supersedesAdmission='Earlierarthur-ultimate-cd-track-order fixture explicitlysuppliedalready-started18; itdoesnotadmitactualU1normalstart withtemplate68=1.',fixtures=fixtures,findings=['Original283cbcc..bd8 copiesserializedflags9byte directlytoTrackTemplate68','ActionStart2d25e6c skipsnormalstart when anytemplate68/69/6a set; selected6/7 start,18doesnot','Normal66 enters7butnever18; at198Stop6 disables18. Fresh151 alsoenters6 then7,never18','Boundedstop-phase runs18ONLY inpreparedactualrootflag23a=true beforeStop6disabled18;23a=false excludesit','Theproducer/meaning/currentselectionofroot23a remainsunbound; do notlabelallcancelsorcompletions asrefund.'],limits=['Root7 SkillCDTriggerTick enterbody notexecuted; source/default/slot/currentCDstart join pending.','Track18HitTick/combineallocation/immediatechildfunction16 delivery stillseparate.','Rootstopphaseinteriorstartsafterfirstactionstopgates; no wholeActionStop caller selection orcallbacks claimed.','OriginalStart loop only; laterActionevent90/debug callbacks are outsideboundary.'],code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())for a,n in regions],engine='OriginalARM64 hostUnicorn',targetCalls=0);out=Path('public/reference/native-combat/arthur-u1-actual-track-start.json');out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()));print(json.dumps([{'name':f['name'],'initial':f['result']['initial'],'traces':[p['trace']for p in f['result']['passes']],'stopTrace':f['result']['stopTrace']}for f in fixtures],indent=2))
