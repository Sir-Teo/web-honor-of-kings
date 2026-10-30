"""Bounded passive source-derived traversal for paused captured shot; process-specific addresses."""
from pathlib import Path
import subprocess,struct,json
R=Path('/Users/teodev/Developer/hok-reference'); O=R/'recovered/structure-shape-registered-source'; P=Path(__file__).with_name('read_android_process_bytes.py'); py=R/'.venv/bin/python'; q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0xffffffffffffff
def read(n,a,l):
 p=O/(n+'.bin');subprocess.run([str(py),str(P),'--adb',str(R/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(a),'--length',str(l),'--output',str(p)],check=True,capture_output=True);return p.read_bytes()

a=read('tower-flight-bridge-manager-cell',0x72faec6000+0x4bb28a8,8);a=read('tower-flight-bridge-manager-holder',q(a),8);h=read('tower-flight-bridge-manager',q(a),0x60);print('bridge48',hex(q(h,0x48)))
if q(h,0x48):
 c=read('tower-flight-bridge-collection',q(h,0x48),0x28);row=read('tower-flight-bridge-id1453',q(c,0x18)+1453*24,24);obj=read('tower-flight-bridge-object1453',q(row),0x70);v=read('tower-flight-bridge-object1453-vtable',q(obj),0x50);print('objectvirtual48',hex(q(v,0x48)-0x72faec6000))
j=read('tower-flight-bridge-event-jumptable',0x72faec6000+0x10fae60,108);print('event25case',hex(0x3900f88+struct.unpack_from('<H',j,72)[0]*4))
