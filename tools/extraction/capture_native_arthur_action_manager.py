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
changes=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
startlines=mp.decode().splitlines();endlines=end.decode().splitlines();usedStable=all(next((line for line in startlines if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None) in endlines for _,addr,_ in guards)
result={'authority':'Source route 2d26670 Root460; manager3502cb8 active map80/count9c/stride32; passive procfs only','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'manager':hex(mgr),'count':count,'actions':actions,'stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
assert not changes and usedStable
