from pathlib import Path
import subprocess,struct,json
R=Path('/Users/teodev/Developer/hok-reference'); O=R/'recovered/structure-bullet-shapes/position-callbacks-1029-g'; O.mkdir(parents=True,exist_ok=False); P=Path('/Users/teodev/Developer/web-honor-of-kings/tools/extraction/read_android_process_bytes.py'); py=R/'.venv/bin/python'; q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0xffffffffffffff

captures=[]
def read(n,a,l):
 p=O/(n+'.bin');subprocess.run([str(py),str(P),'--adb',str(R/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(a),'--length',str(l),'--output',str(p)],check=True,capture_output=True);b=p.read_bytes(); captures.append((n,a,b)); return b
b=read('tower-flight-actor-root-callbacks',0x6ee8ac6648,0x400)
print('view140',hex(q(b,0x140)), 'gen',struct.unpack_from('<I',b,0x148)[0])
r=read('tower-flight-root-position-manager',0x6ee72ab000+0x3e8,8);m=q(r);mb=read('tower-flight-position-manager',m,0x48);v=q(mb,0x28);s=read('tower-flight-position-event-b1',v+0xb1*0x48,0x48);print('manager',hex(m),'slot',hex(v+0xb1*0x48),'header',s.hex())
if q(b,0x140):
 v=read('tower-flight-view140',q(b,0x140),0xb0);vt=read('tower-flight-view140-vtable',q(v),0xb0);print('view a0 RVA',hex(q(vt,0xa0)-0x72faec6000))
l=read('tower-flight-position-event-b1-listener',q(s),0x88);print('listener',l.hex());vt=read('tower-flight-position-event-b1-vtable',q(l,0x18),0x20);print('listener10',hex(q(vt,0x10)-0x72faec6000))
x=q(l,0x38); hb=read('tower-flight-position-forward-owner',x,0x50);print('forwardowner',hex(x),'manager38',hex(q(hb,0x38)))
m2=q(hb,0x38);h2=read('tower-flight-position-forward-manager',m2,0x48);s2=read('tower-flight-position-forward-b1',q(h2,0x28)+0xb1*0x48,0x48);print('forwardB1',s2.hex())
l2=read('tower-flight-position-forward-b1-listener',q(s2),0x88);print('forwardlistener',l2.hex());vt2=read('tower-flight-position-forward-b1-vtable',q(l2,0x18),0x20);print('fwd10',hex(q(vt2,0x10)-0x72faec6000),'function',hex(q(l2,0x68)-0x72faec6000),'object',hex(q(l2,0x38)))
w=read('tower-flight-dispatch-wildcard',0x72faec6000+0x4d6c370,24);print('wildcard',w.hex())

t=read('tower-flight-current-transform',q(b,0x250),0xc0)
tv=read('tower-flight-current-transform-vtable',q(t),0x150)
assert q(tv,0x138)-0x72faec6000==0x389a7e4
entity=read('tower-flight-current-entity',q(b,0x2f0),0x200)
assert entity[0x60:0x74]==bytes(0x14) and entity[0xf6:0xf8]==bytes(2)
move=read('tower-flight-current-move13-event',0x6ee87b0a28,0x240)
assert q(move,0x58)==0x6ee8ac6648 and q(move,0x138)==0x71e8760a54
assert struct.unpack_from('<I',move,0x140)[0]==0 and move[0x21d]==0
assert q(b,0x140)==0
assert struct.unpack_from('<I',s,0x1c)[0]==1 and struct.unpack_from('<I',s,0x3c)[0]==0
assert q(l)==0 and struct.unpack_from('<I',l,8)[0]==0
assert q(l,0x68)-0x72faec6000==0x3dc3908
assert struct.unpack_from('<I',s2,0x1c)[0]==1 and struct.unpack_from('<I',s2,0x3c)[0]==0
assert (q(l2),struct.unpack_from('<I',l2,8)[0])==(0x6ee8d00438,14)
assert (q(w),struct.unpack_from('<I',w,8)[0])==(0,0)
changes=[]
for name,address,original in captures[:]:
 if read(name+'-end',address,len(original))!=original:changes.append(name)
result={'schemaVersion':1,'projectile':{'pointer':'0x6ee8ac6648','generation':2212},'stableUsedBytes':not changes,'changed':changes,'receipts':[json.loads((O/(n+'.bin.json')).read_bytes())for n,_,_ in captures],'limits':['Sequential paused reads; not atomic; current source callbacks only.','No actual impact or all-future-frame admission.']}
(O/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changes;print('stable callback receipts',len(captures))
