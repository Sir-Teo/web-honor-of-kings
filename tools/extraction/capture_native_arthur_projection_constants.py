#!/usr/bin/env python3
"""Passive bounded source-route Root460 CActionManager capture. No target calls."""
import argparse,datetime,hashlib,json,struct,subprocess,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--action-pointer',type=lambda s:int(s,0));a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
ref=Path('/Users/teodev/Developer/hok-reference');adb=[str(ref/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';pid=subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip();assert pid.isdecimal()
def maps():return subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps'])
mp=maps();(a.output/'maps-start.txt').write_bytes(mp);ranges=[];biases=[]
for line in mp.decode().splitlines():
 f=line.split();lo,hi=(int(v,16)for v in f[0].split('-'));ranges.append((lo,hi,f[1]))
 if line.endswith('/app_libs/libGameCore.so') and f[2]=='00000000':biases.append(lo)
assert len(biases)==1;B=biases[0];guards=[];receipts=[]
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def read(name,addr,n,guard=True):
 assert 0<n<=65536 and any(lo<=addr and addr+n<=hi and 'r'in perm for lo,hi,perm in ranges),(name,hex(addr),n)
 bs=1
 while bs<4096 and addr%(bs*2)==0 and n%(bs*2)==0:bs*=2
 b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs={bs} skip={addr//bs} count={n//bs} 2>/dev/null'"]);assert len(b)==n
 (a.output/(name+'.bin')).write_bytes(b);receipts.append({'name':name,'address':hex(addr),'length':n,'sha256':hashlib.sha256(b).hexdigest(),'timeUtc':datetime.datetime.now(datetime.timezone.utc).isoformat()})
 if guard:guards.append((name,addr,b))
 return b
sys.path.insert(0,str(ref/'recovered/angela-s3-particle-transform'));from core_code import data
for r,n in [(0x2d26670,32),(0x3502cb8,80),(0x2d2514c,12)]:assert read('code-'+hex(r),B+r,n)==data(r,n)
root=q(read('root-cell',B+0x4c00f50,8));hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);gen=u(hh,8);hb=read('host',host,0x60);assert u(hb,12)==gen and u(hb,0x50)==166
mgr=q(read('manager-pointer',root+0x460,8));mb=read('manager',mgr,0x220);count=u(mb,0x9c);assert count<=256;rows=read('manager-active-map',q(mb,0x80),count*32)if count else b'';actions=[]
for j in range(count):
 ptr=q(rows,j*32+8);generation=u(rows,j*32+16)
 if not ptr:continue
 if a.action_pointer and ptr!=a.action_pointer:continue
 ab=read(f'action-{j}',ptr,0x240)
 if u(ab,12)!=generation:continue
 vt=read(f'action-{j}-vtable',q(ab),32);assert q(vt,24)-B in [0x2d2514c,0x2d25158]
 owner=q(ab,0x18);ob=read(f'action-{j}-owner',owner,24);assert u(ob,12)==u(ab,0x20);tb=read(f'action-{j}-template',q(ob,16),0x70)
 size=u(ab,0x170);ac=size&0x7fff;actors=[]
 if size>>30==1 and 0<ac<=32:
  ar=read(f'action-{j}-actors',q(ab,0x174),ac*24);actors=[{'ptr':hex(q(ar,k*24)),'generation':u(ar,k*24+8)}for k in range(ac)]
 actions.append({'mapIndex':j,'pointer':hex(ptr),'generation':generation,'template':hex(q(ob,16)),'nameHash':hex(struct.unpack_from('<Q',tb,16)[0]),'duration':u(tb,8),'trackCount':u(tb,0x3c),'localTime148':u(ab,0x148),'delta108':u(ab,0x108),'actors':actors})
 if struct.unpack_from('<Q',tb,16)[0]==0x100e5efa901c04d8:
  assert u(tb,8)==1200 and u(tb,0x3c)==36 and actors[0]=={'ptr':hex(host),'generation':gen}
  tc=u(ab,0x1ac);assert tc<=64;tracks=read(f'action-{j}-tracks',q(ab,0x190),tc*24)
  for k in range(tc):
   tr=q(tracks,k*24);trb=read(f'track-{k}',tr,0x80);assert u(trb,12)==u(tracks,k*24+8)
   if u(trb,0x74)!=12:continue
   sz=u(trb,0x18);ec=sz&0x7fff;assert 0<ec<=16
   evs=read('move12-events',q(trb,0x1c),ec*24)if sz>>30 else trb[0x1c:0x1c+ec*24]
   for z in range(ec):
    ev=q(evs,z*24);eb=read(f'move12-event-{z}',ev,0x240);assert u(eb,12)==u(evs,z*24+8)
    vb=read(f'move12-event-{z}-vtable',q(eb),0x100);assert q(vb,0x18)==B+0x381f800
    hfull=read('host-full',host,0x318);pm=q(hfull,0x140);pmb=read('player-movement',pm,0x140);assert q(pmb,0x10)==host and u(pmb,0x18)==gen
    pmvb=read('player-movement-vtable',q(pmb),32);assert q(pmvb,0x18)-B in [0x3800660,0x380066c]
    transform=q(hfull,0x250)
    if not transform:
     prop=read('transform-property',q(hfull,0x268),0x58);idx=0
     if u(prop,0x50):idx=struct.unpack_from('<H',read('transform-property-index',q(prop,0x30),4),2)[0]
     transform=q(read('transform-property-element',q(prop,0x10)+idx*24,24))
    tf=read('host-transform',transform,0xc0);pos=read('host-point',q(tf,0x60),16)
    c=eb[0x38:];vec=lambda off:list(struct.unpack_from('<iii',c,off))
    actions[-1]['move12']={'track':hex(tr),'event':hex(ev),'eventGeneration':u(eb,12),'runtimeVtable':hex(q(eb)),'classGetterRva':'0x381f800','eventStartMs':u(eb,0x30),'eventDurationMs':u(eb,0x34),'owner':hex(q(c,0xe8)),'ownerGeneration':u(c,0xf0),'completion':c[0x1a4],'context84':vec(0x84),'context94':vec(0x94),'contexta4':vec(0xa4),'contextb4':vec(0xb4),'context120':vec(0x120),'rawFlags':{hex(o):c[o]for o in [0xc5,0xcc,0x149,0x190,0x191,0x1a6,0x1a7,0x1a8]},'context28':u(c,0x28),'context3c':struct.unpack_from('<i',c,0x3c)[0],'context198':u(c,0x198),'rawWord1a0':u(c,0x1a0),'pm':hex(pm),'currentHostPosition':list(struct.unpack_from('<iii',pos))}
assert len(actions)==1 and actions[0]['nameHash']=='0x100e5efa901c04d8';targetinfo=actions[0]['actors'][1];target=int(targetinfo['ptr'],16);tg=targetinfo['generation'];tb=read('target-root',target,0x318);assert u(tb,12)==tg and u(tb,0x50)==620 and u(tb,0x58)==0
if u(tb,0x248):
 tprop=read('target-transform-property',q(tb,0x268),0x58);ti=0
 if u(tprop,0x50):ti=struct.unpack_from('<H',read('target-transform-index',q(tprop,0x30),4),2)[0]
 th=read('target-transform-element',q(tprop,0x10)+ti*24,24);tt=q(th);ttg=u(th,8)
else:tt=q(tb,0x250);ttg=u(tb,0x258)
ttr=read('target-transform',tt,0xc0);assert u(ttr,12)==ttg;tpos=read('target-physical-point',q(ttr,0x60),16)
controller=q(hfull,0x158);controllerGen=u(hfull,0x160);ctrl=read('host-controller',controller,0x2b0);assert u(ctrl,12)==controllerGen
historical=ref/'recovered/arthur-solo/action-move12-1029-p';oldAction=(historical/'action-56.bin').read_bytes();oldEvent=(historical/'move12-event-0.bin').read_bytes();currentAction=(a.output/'action-56.bin').read_bytes();currentEvent=(a.output/'move12-event-0.bin').read_bytes()
owner=q(read('nav-global-owner-cell',B+0x4d6d438,8));ownerbytes=read('nav-global-owner',owner,0x88);nh=ownerbytes[0x70:0x88];navholder=q(nh);nhb=read('point-nav-holder',navholder,0x80);assert u(nhb,12)==u(nh,8);entity=q(hfull,0x2f0);en=read('host-entity-selection',entity,0x200);assert u(en,12)==u(hfull,0x2f8)
selection={'entityE4':en[0xe4],'entityE7':en[0xe7],'entityFA':en[0xfa],'holder74':u(nhb,0x74),'entity1e0':u(en,0x1e0),'entity1e4':u(en,0x1e4),'entity1e8':u(en,0x1e8)};selected=None
for off,enabled in [(0x28,en[0xe4]!=0),(0x40,en[0xe7]!=0)]:
 if enabled and q(nhb,off):
  nhcandidate=read('nav-selection-'+hex(off),q(nhb,off),0x20)
  if u(nhcandidate,12)==u(nhb,off+8):selected=(q(nhb,off),u(nhb,off+8),hex(off));break
if selected is None:
 if u(nhb,0x74):selectedhandle=read('nav-selection-indexed',q(nhb,0x58)+en[0xfa]*24,24);selected=(q(selectedhandle),u(selectedhandle,8),'indexed58')
 else:selected=(q(nhb,0x10),u(nhb,0x18),'default10')
selectedbytes=read('selected-point-nav-instance',selected[0],0x40);assert u(selectedbytes,12)==selected[1];selection.update({'selectedPointer':hex(selected[0]),'selectedGeneration':selected[1],'selectedRoute':selected[2]})
targetClock={'target':{'pointer':hex(target),'generation':tg,'cfg':620,'type':0,'transform':hex(tt),'transformGeneration':ttg,'physicalPosition':list(struct.unpack_from('<iii',tpos))},'controller':{'pointer':hex(controller),'generation':controllerGen,'value274':struct.unpack_from('<i',ctrl,0x274)[0]},'comparisonToP':{'historicalDirectory':str(historical),'actionBytesEqual':currentAction==oldAction,'eventBytesEqual':currentEvent==oldEvent,'contextBytesEqual':currentEvent[0x38:]==oldEvent[0x38:],'currentActionSha256':hashlib.sha256(currentAction).hexdigest(),'historicalActionSha256':hashlib.sha256(oldAction).hexdigest(),'currentEventSha256':hashlib.sha256(currentEvent).hexdigest(),'historicalEventSha256':hashlib.sha256(oldEvent).hexdigest()},'navSelection':selection,'limits':['Fresh sequential target observation; not an earlier atomic target pose at the historical75ms update.','Source action/context byte equality supports a paused-state consistency fixture, not an exact previous-motion trace.','Controller274 is current state, not an observed future Leave invocation.']}
# Source-defined projection constants and current Move12 optimization properties.
for r,n in [(0x3ff1c24,0x20),(0x434fc04,0x60),(0x380e964,0xa8),(0x381a3ac,0x280),(0x238096c,0x6a4)]:assert read('projection-code-'+hex(r),B+r,n)==data(r,n)
multiplier=struct.unpack('<i',read('trig-angle-multiplier',B+0x4d51c40,4))[0];trig=[]
for label,slot in [('sine',0x49b1870),('cosine',0x49b1878)]:
 holder=q(read(label+'-holder',B+slot,8));table=q(read(label+'-table',holder,8));values=read(label+'-4096-values',table,4096*4);trig.append({'label':label,'slot':hex(slot),'holder':hex(holder),'table':hex(table),'sha256':hashlib.sha256(values).hexdigest()})
fh=q(read('projection-frame-keys-holder',B+0x49b0d80,8));fv=q(read('projection-frame-keys-vector-pointer',fh,8));fb=read('projection-frame-keys-vector',fv,0x20);fc=u(fb,0x1c);assert fc<=64;keys=list(read('projection-frame-keys',q(fb),fc))if fc else[]
template=q(currentEvent,0x38);tem=read('move12-template-data',template,0x180);projectionConstants={'angleMultiplier':multiplier,'trig':trig,'frameKeys':keys,'template':{'pointer':hex(template),'forceProject14a':tem[0x14a],'flushOptimization16a':tem[0x16a],'otherOptimization16b':tem[0x16b],'radius138':u(tem,0x138),'fieldRefs17d':tem[0x17d]}}
changes=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
startlines=mp.decode().splitlines();endlines=end.decode().splitlines();usedStable=all(next((line for line in startlines if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None) in endlines for _,addr,_ in guards)
result={'projectionConstants':projectionConstants,'targetClockEvidence':targetClock,'authority':'Source route 2d26670 Root460; manager3502cb8 active map80/count9c/stride32; passive procfs only','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'manager':hex(mgr),'count':count,'actions':actions,'stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
assert not changes and usedStable
