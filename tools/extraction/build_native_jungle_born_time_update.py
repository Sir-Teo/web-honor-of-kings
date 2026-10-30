"""Original empty-condition time-event init/update, recorded action request only."""
from pathlib import Path
import json
from build_native_hou_yi_s2_slow import ROOT,data,sha
p=ROOT/'tools/extraction/build_native_jungle_passive_time_install.py'
s=p.read_text().split('fixtures=')[0]
s=s.replace('def fixture(params):','def fixture(params,updates):')
s=s.replace('(0x2f37c58,0x4c)]','(0x2f37c58,0x4c),(0x2f456c4,0xa4),(0x2f455ac,0xf8),(0x2f37810,0x150),(0x2f38274,0x9c),(0x2f38384,0x40)]')
s=s.replace('0x4ae3000,0x4ae4000','0x4a4e000,0x4ae3000,0x4ae4000')
s=s.replace('Q(0x4ae4d38,0x100010)','Q(0x4ae4d38,0x2f456c4);Q(0x4ae3dc8,0x2f37810);Q(0x4ae3ed8,0x2f38384);Q(0x4ae3e58,0x2f38274);Q(0x4a4e9c8,0x100020);Q(0x4767418,0x2f37954);Q(0x4767420,0x100030)')
s=s.replace('u.mem_write(0x100010,bytes.fromhex(\'c0035fd6\'));calls=[]','u.mem_write(0x100010,bytes.fromhex(\'c0035fd6\'));u.mem_write(0x100020,bytes.fromhex(\'c0035fd6\'));u.mem_write(0x100030,bytes.fromhex(\'c0035fd6\'));calls=[];currentDelta=None')
s=s.replace("if a==0x100010:calls.append('derived-post-init');c.emu_stop()","if a==0x100030:calls.append(dict(delta=currentDelta))")
s=s.replace(' I=lambda a:', ''' for currentDelta in updates:
  for r,v in [(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,currentDelta),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
  u.emu_start(0x2f455ac,0x100000,count=3000)
 I=lambda a:''')
scope={};exec(compile(s,str(p)+' [new update extension]','exec'),scope)
fixtures=[dict(updates=ds,**scope['fixture']([0,1,0,0,0,0,0],ds))for ds in [[],[0],[1],[0,0,66],[16,66,1000]]]
assert fixtures[0]['calls']==[] and fixtures[0]['countCC']==0
assert all(f['calls']==[dict(delta=f['updates'][0])] and f['countCC']==1 for f in fixtures[1:])
old=ROOT/'public/reference/native-entities/jungle-passive-time-tail.json'
assert sha(old.read_bytes())=='b86a215e89321940e62bc4135ccbdbbf2ae589ad31551f345750d9622dd08964'
rs=[(0x2f455ac,0xf8),(0x2f37810,0x150),(0x2f38274,0x9c),(0x2f38384,0x40)]
proof=dict(schemaVersion=1,authority='Original PassiveTime/base initialization and updates with physical parameters[0,1,0,0,0,0,0], zero-condition/cooldown/group; virtual70 action request recorder only.',dependency=dict(url='/reference/native-entities/jungle-passive-time-tail.json',sha256=sha(old.read_bytes())),source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in rs],fixtures=fixtures,contract=dict(targetCalls=0,debugEndpoint='no-op',actionExecution='virtual70 only records request; does not install Action or execute R0/900032',noReentrantMutation=True),limits=['Physical installed row/event parameters prepared; actual named table/actor/controller installation remains separate.','This proves zero-delta action REQUEST; AGE Tick0, immediate-execute frame delta, Action rate and successful self-buff installation require their own source admission.','No generic passive catchup, arbitrary conditions, cooldown, dependency or sharing-group implementation.'])
out=ROOT/'public/reference/native-entities/jungle-born-time-update.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
