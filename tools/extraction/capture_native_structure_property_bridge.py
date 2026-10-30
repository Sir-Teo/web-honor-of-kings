"""Bounded passive source-derived traversal for paused captured shot; process-specific addresses."""
from pathlib import Path
import subprocess,struct,json
R=Path('/Users/teodev/Developer/hok-reference'); O=R/'recovered/structure-shape-registered-source'; P=Path(__file__).with_name('read_android_process_bytes.py'); py=R/'.venv/bin/python'; q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0xffffffffffffff
def read(n,a,l):
 p=O/(n+'.bin');subprocess.run([str(py),str(P),'--adb',str(R/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(a),'--length',str(l),'--output',str(p)],check=True,capture_output=True);return p.read_bytes()


a=read('tower-flight-property-bridge-static',0x72faec6000+0x4d6d438,8);s=read('tower-flight-property-bridge-singleton',q(a),0x90);m=q(s,0x88);g=read('tower-flight-property-bridge-gate',m+0x19cc,1);print('gate',g.hex(),'manager',hex(m))
if g[0]:
 cb=read('tower-flight-property-bridge-delegate',m+0x1964,0x68);vt=read('tower-flight-property-bridge-delegate-vtable',q(cb),0x20);print('v10',hex(q(vt,0x10)-0x72faec6000),'delegate',cb.hex())
o=read('tower-flight-property-delegate-owner',q(cb,0x20),0x20);i=struct.unpack_from('<I',o,0x10)[0];print('bridgeid',i)
root=read('tower-flight-property-native-bridge-global',0x72faec6000+0x4bb28a8,8);h=read('tower-flight-property-native-bridge-holder',q(root),8);h=read('tower-flight-property-native-bridge-manager',q(h),0x60);c=read('tower-flight-property-native-bridge-list',q(h,0x48),0x28);r=read('tower-flight-property-native-bridge-row',q(c,0x18)+i*24,24);ob=read('tower-flight-property-native-bridge-object',q(r),0x70);vt=read('tower-flight-property-native-bridge-object-vtable',q(ob),0x50);print('virtual48',hex(q(vt,0x48)-0x72faec6000))
j=read('tower-flight-property-bridge-event-jumptable',0x72faec6000+0x10fab50,242);print('event60case',hex(0x38a5ee0+struct.unpack_from('<H',j,(60-1)*2)[0]*4))
z=read('tower-flight-property-listener-3e4',0x6ee8ac5688+0x3e4,4);print('listener3e4',z.hex())
r=read('tower-flight-packet-root2b0',0x6ee72ab000+0x2b0,8);h=read('tower-flight-packet-manager',q(r),0x38);v=read('tower-flight-packet-manager-vtable',q(h),0x58);print('packetv50',hex(q(v,0x50)-0x72faec6000))
l=read('tower-flight-property-listener-3e4-record',0x6ee8ac5688+0x3e8,0x88);v=read('tower-flight-property-listener-3e4-vtable',q(l),0x20);print('listener10',hex(q(v,0x10)-0x72faec6000),'func50',hex(q(l,0x50)-0x72faec6000),'owner20',hex(q(l,0x20)))
