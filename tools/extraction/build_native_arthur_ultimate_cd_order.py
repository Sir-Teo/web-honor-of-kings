import ast,sys
from pathlib import Path
sys.path.insert(0,str(Path.cwd()/'tools/extraction'))
p=Path('tools/extraction/build_native_arthur_direct_track_lifecycle.py');s=p.read_text();ns={'__file__':str(p)};exec(s[:s.index('exec(src,globals())')],ns);src=ns['src']
src=src.replace('(0x2d20bcc,0x68)','(0x2d20bcc,0xa4)')
src=src.replace('ACTIVE=[32,33,34]','ACTIVE=[6,18]').replace('deps=[29,30,31] if i in [32,33] else [31]','deps=[]')
src=src.replace('Q(VT+0xb0,stub(0x204300+i*8,"enter"))','Q(VT+0xb0,stub(0x204300+i*8,"enter"));W(ev+0x30,150 if i==6 else 0);W(ev+0x34,0);Q(ev+0x10,ev+0x80);W(ev+0xc8,18);B(ev+0xcc,1)')
src=src.replace('  if i in ACTIVE:', '  if i in ACTIVE:\n   B(tr+0x7b,1);W(tr+0x70,1)')
src=src.replace("elif name=='enter':trace.append(['enter',rw(x1-0x50+0x74)])", "elif name=='enter':\n   i=rw(x1-0x50+0x74);trace.append(['enter',i])\n   if i==6:uc.reg_write(UC_ARM64_REG_PC,0x2a4039c)")
src=src.replace('u.emu_start(0x2d26e90,RET,count=100000)',"\n  try:u.emu_start(0x2d26e90,RET,count=100000)\n  except Exception:print('PC',hex(u.reg_read(UC_ARM64_REG_PC)),trace);raise")
exec(src,ns)
import json,hashlib
sha=lambda b:hashlib.sha256(b).hexdigest()
fixtures=[dict(samples=samples,passes=ns['sequence'](samples))for samples in [[(0,0,{})],[(66,66,{}),(66,132,{}),(66,198,{})],[(200,200,{})],[(150,150,{})],[(151,151,{})]]]
from core_code import data
regions=[(0x2d26e90,0x2ac),(0x2d1f36c,0x3c4),(0x2d20180,0x140),(0x2d20bcc,0xa4),(0x2a4039c,0xe4),(0x2c4971c,0x110),(0x40d46cc,12)]
from native_arthur_cd_subtract_fixtures import fixture as subtract_fixture
cdFixtures=[subtract_fixture(n,42000,42000,r)for n in[0,66,28000,100000,100001]for r in[False,True]]
proof=dict(cdFixtures=cdFixtures,scope='Original ordinary forward traversal plus complete Tick runner and actual StopTrack for prepared U1 tracks6/18. Not complete CD activation.',fixtures=fixtures,admissions=['Ordinary tracks are enabled/already-started atlocal0 as supplied prepared runtime input; unrelated tracks finished.','Runtime array preserves source6 before18; no conditions, recovery, reentrancy or dynamictemplate override.','Enter18 records request only; actual11018child allocation/immediateExecute/function16 separate.'],findings=['Fresh0 noevententry','Fresh66 enters18; later198 Stop6stops18','Fresh150 enters18 sinceStop6strictlywaitsuntil>150','Fresh151or200 entersStop6 first; actualTrackStop disables18 before forwardvisitation'],unresolved=['Source initialordinaryTrack.Start producer/currentruntime selection and reentrantcallback effects are not executed here.','Actual self11018child admission/instantfunction16 delivery and current slot3 readiness/previousremaining required.','PrimaryCD start/configuredCD scheduling relative tochild reset not yet sourcebound; do not unconditionally reset ataccept.'],engine='UnicornARM64 hostonly',targetCalls=0,actual=['Forward2d26e90','FullTick2d1f39c','StopTrack2a4039c','TrackStop2d20180 and finishing wrapper'],adapters=['Preparedtypedstructures','Logging disabled','Handle/vector/resulttable POD adapters','Event18 enter records only'],sourceBuilderSha256=sha(Path(__file__).read_bytes()),code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())for a,n in regions]);out=Path('public/reference/native-combat/arthur-ultimate-cd-track-order.json');out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
