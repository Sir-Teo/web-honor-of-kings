#!/usr/bin/env python3
"""Coordinated bounded ordinary gesture plus passive source-bound movement samples."""
from pathlib import Path
import argparse,json,struct,hashlib,subprocess,sys,time
from elftools.elf.elffile import ELFFile
ap=argparse.ArgumentParser();ap.add_argument('--prefix',required=True);ap.add_argument('--execute-gesture',action='store_true');a=ap.parse_args();assert a.prefix.replace('-','').isalnum()
repo=Path(__file__).resolve().parents[2];rec=Path('/Users/teodev/Developer/hok-reference/recovered');out=rec/'current-tutorial';assert not any(out.glob(a.prefix+'*'))
adb='/Users/teodev/Developer/hok-reference/android-runtime/sdk/platform-tools/adb';gc=0x72faec6000;root=0x6ee72ab000;actor=0x6ee8d00438;pid=3236;receipts=[];mask=0xffffffffffffff
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&mask;w=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def r(addr,n,label):
 assert addr>0x100000000 and 0<n<=4096
 p=out/(a.prefix+'-'+label+'.bin');subprocess.run([sys.executable,str(repo/'tools/extraction/read_android_process_bytes.py'),'--adb',adb,'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(pid),'--address',hex(addr),'--length',str(n),'--output',str(p)],check=True,stdout=subprocess.DEVNULL);b=p.read_bytes();j=json.loads(p.with_suffix('.bin.json').read_text());assert j['sha256']==hashlib.sha256(b).hexdigest();receipts.append(j);return b
maps=subprocess.check_output([adb,'-s','emulator-5554','exec-out',f'su 0 cat /proc/{pid}/maps']);(out/(a.prefix+'-maps-before.maps')).write_bytes(maps)
assert subprocess.check_output([adb,'-s','emulator-5554','shell','pidof','com.levelinfinite.sgameGlobal.midaspay'],text=True).strip()==str(pid)
image=rec/'gamecore-live-executable/libGameCore-live-code.so'
with image.open('rb')as f:
 e=ELFFile(f)
 for rv,n,label in [(0x3801d60,0x138,'direction-source'),(0x26a1534,0x80,'uniform-gate-source'),(0x40fe284,0xb0,'limit-source')]:
  seg=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=rv<rv+n<=s['p_vaddr']+s['p_filesz']);f.seek(seg['p_offset']+rv-seg['p_vaddr']);assert r(gc+rv,n,label)==f.read(n)
def guard(label):
 rb=r(gc+0x4c00f50,8,'root-'+label);assert q(rb)==root;ctx=q(r(root+0x2c8,8,'context-'+label));player=q(r(ctx+0xa8,8,'player-'+label));h=r(player+0xe0,16,'host-'+label);assert q(h)==actor and w(h,8)==14;head=r(actor,0x310,'actor-'+label);assert w(head,12)==14 and w(head,0x50)==169;return head
head=guard('before');pm=q(head,0x140);ctl=q(head,0x158);entity=q(head,0x2f0)
if w(head,0x248):
 container=q(head,0x268);ch=r(container,0x58,'transform-container');index=struct.unpack_from('<H',r(q(ch,0x30),4,'transform-index'),2)[0] if w(ch,0x50) else 0
 assert index<64;transformHandle=r(q(ch,0x10)+index*24,24,'transform-handle')
else:transformHandle=head[0x250:0x268]
transform=q(transformHandle);th=r(transform,0x70,'transform-before');assert w(th,12)==w(transformHandle,8);position=q(th,0x60)
pmhead=r(pm,0x140,'pm-before');assert w(pmhead,12)==w(head,0x148);path=q(pmhead,0x90);pathhead=r(path,0x90,'path-before');assert w(pathhead,12)==w(pmhead,0x98)
bridge=q(r(root+0x2b0,8,'bridge-cell'));owner=q(r(bridge+0x68,8,'bridge-owner'));slots=r(owner,80,'context-slots');managers=[]
for i in range(2):managers.append(q(r(q(slots,i*40)+0x238,8,f'manager{i}-cell')))
frame=0x6ee8e93630
samples=[]
def sample(index):
 start=time.time();ph=r(pm,0x140,f's{index}-pm');ch=r(ctl,0x12c,f's{index}-controller');pth=r(path,0x90,f's{index}-path');pos=r(position,16,f's{index}-position');fr=r(frame,0xb0,f's{index}-frame');counts=[]
 for i,m in enumerate(managers):counts.append(w(r(m,0x30,f's{index}-manager{i}'),0x2c))
 assert w(ph,12)==w(pmhead,12) and w(pth,12)==w(pathhead,12)
 cached=q(ch,0x108);cachedType=None
 if cached:
  cb=r(cached,0x20,f's{index}-cachedcmd')
  if w(cb,12)==w(ch,0x110):cachedType=cb[0x18]
 samples.append({'index':index,'startedUnixSeconds':start,'endedUnixSeconds':time.time(),'positionRawInt3':list(struct.unpack_from('<3i',pos)),'positionTag':list(pos[12:14]),'pmDirectionRawInt3':list(struct.unpack_from('<3i',ph,0xdc)),'pmDirectionTag':list(ph[0xe8:0xea]),'pm102':ph[0x102],'path2c':pth[0x2c],'path2d':pth[0x2d],'pathHandle10':hex(q(pth,0x10)),'cachedCommand108':hex(cached),'cachedCommandType':cachedType,'limitManagerCounts':counts,'frame':w(fr,0x5c),'clock80':w(fr,0x80)})
sample(0);gesture=out/(a.prefix+'-gesture.json');process=None
try:
 if a.execute_gesture:
  process=subprocess.Popen([sys.executable,str(repo/'tools/interaction/drive_android_joystick.py'),'--direction','right','--duration-ms','10000','--execute','--output',str(gesture)],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
  for i in range(1,9):sample(i)
  stdout,stderr=process.communicate(timeout=20);assert process.returncode==0,(stdout.decode(),stderr.decode())
  sample(9)
 else:raise AssertionError('Explicit execution flag required for this coordinated collector')
finally:
 if process and process.poll() is None:process.wait(timeout=20)
end=guard('after');assert end[12:16]==head[12:16] and end[0x140:0x150]==head[0x140:0x150] and end[0x158:0x168]==head[0x158:0x168]
result={'authority':'One authorized ordinary SDK gesture plus bounded passive sequential procfs samples; no native calls/hooks/process writes','root':hex(root),'host':hex(actor),'hero':169,'generation':14,'pid':pid,'playerMovement':hex(pm),'heroController':hex(ctl),'pathController':hex(path),'physicalTransform':hex(transform),'positionPointer':hex(position),'limitManagers':list(map(hex,managers)),'gestureReceipt':str(gesture),'samples':samples,'receipts':receipts,'limits':['Non-atomic sample reads span native frames; sample timestamp bounds do not identify one instruction or query invocation.','Solo Practice AI/waves disabled by UI context; training dummies were cleared near-field only; no zero-actor assertion.','Cached command/flags during ordinary gesture support branch admission, not native path/collision result attribution.']};(out/(a.prefix+'-summary.json')).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
