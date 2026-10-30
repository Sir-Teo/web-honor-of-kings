"""Bounded passive source-derived traversal for paused captured shot; process-specific addresses."""
from pathlib import Path
import subprocess,struct,json
R=Path('/Users/teodev/Developer/hok-reference'); O=R/'recovered/structure-shape-registered-source'; P=Path(__file__).with_name('read_android_process_bytes.py'); py=R/'.venv/bin/python'; q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0xffffffffffffff
def read(n,a,l):
 p=O/(n+'.bin');subprocess.run([str(py),str(P),'--adb',str(R/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(a),'--length',str(l),'--output',str(p)],check=True,capture_output=True);return p.read_bytes()


r=read('tower-poststep-packet-root2b0',0x6ee72ab000+0x2b0,8);v=read('tower-poststep-packet-current-stream',q(r)+0x80,8);h=read('tower-poststep-packet-stream',q(v),0x38);vt=read('tower-poststep-packet-stream-vtable',q(h),0x20);print('commit10',hex(q(vt,0x10)-0x72faec6000),'stream',hex(q(v)))
