"""Bounded passive source-derived traversal for paused captured shot; process-specific addresses."""
from pathlib import Path
import subprocess,struct,json
R=Path('/Users/teodev/Developer/hok-reference'); O=R/'recovered/structure-shape-registered-source'; P=Path(__file__).with_name('read_android_process_bytes.py'); py=R/'.venv/bin/python'; q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0xffffffffffffff
def read(n,a,l):
 p=O/(n+'.bin');subprocess.run([str(py),str(P),'--adb',str(R/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(a),'--length',str(l),'--output',str(p)],check=True,capture_output=True);return p.read_bytes()

r=read('tower-flight-unreg-root298',0x6ee72ab000+0x298,8);h=read('tower-flight-unreg-wrapper',q(r),0x28);m=q(h,0x10);b=read('tower-flight-unreg-map',m+0x10,0x40);W=lambda b,o:struct.unpack_from('<I',b,o)[0];key=0x6ee87b0a28+0x38
for event in [0x29,0x2a,1,0x2c,0x1e,0x25,0x26]:
 bucket=((key&0xffffffff)+event)&(W(b,4)-1);i=bucket>>W(b,8);j=bucket&(W(b,0xc)-1);page=q(read(f'unreg-{event}-bucket-page',q(b,0x10)+i*24,8));idx=W(read(f'unreg-{event}-bucket-index',page+j*4,4),0)
 n=0
 while idx!=0xffffffff:
  assert n<32;n+=1;i=idx>>W(b,0x30);j=idx&(W(b,0x34)-1);page=q(read(f'unreg-{event}-entry-page{n}',q(b,0x38)+i*24,8));row=read(f'unreg-{event}-entry{n}',page+j*0x44,0x44)
  if q(row)==key and W(row,0x18)==event:
   obj=read(f'unreg-{event}-object',q(row,0x20),0x88);vt=read(f'unreg-{event}-vtable',q(obj),0x88);print(event,'v80',hex(q(vt,0x80)-0x72faec6000));break
  if W(row,0x38)!=bucket:break
  idx=W(row,0x40)
 else:print(event,'missing')
for event in [42,37]:
 obj=(O/f'unreg-{event}-object.bin').read_bytes();v=read(f'unreg-{event}-virtual108',q(obj)+0x108,8);print(event,'v108',hex(q(v)-0x72faec6000))
