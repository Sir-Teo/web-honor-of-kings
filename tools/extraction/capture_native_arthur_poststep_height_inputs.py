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
manager=q(read('manager-pointer',root+0x460,8));mb=read('manager',manager,0xa0);n=u(mb,0x9c);assert 0<n<=256;rows=read('manager-rows',q(mb,0x80),n*32);expected=0x6ee889a5d8;hits=[j for j in range(n)if q(rows,j*32+8)==expected];assert len(hits)==1;j=hits[0];ab=read('action',expected,0x240);assert u(ab,12)==u(rows,j*32+16)
old=ref/'recovered/arthur-solo/action-move12-1029-p/action-56.bin';assert ab==old.read_bytes()
state=read('default-move-direction-state-handle',B+0x4d6c3f0,24);hostfull=read('host-full',host,0x318);entity=q(hostfull,0x2f0);eb=read('entity',entity,0x200);assert u(eb,12)==u(hostfull,0x2f8);assert u(eb,0x28)==1;prop=read('entity-transform-property',q(eb,0x48),0x58);index=0
if u(prop,0x50):index=struct.unpack_from('<H',read('entity-transform-property-index',q(prop,0x30),4),2)[0]
handle=read('entity-transform-handle',q(prop,0x10)+index*24,24);transform=q(handle);tf=read('entity-transform',transform,0xc0);assert u(tf,12)==u(handle,8);point=read('entity-current-physical-point',q(tf,0x60),16);values={'globalStateHandleRva':'0x4d6c3f0','globalStatePointer':hex(q(state)),'globalStateGeneration':u(state,8),'globalStateHex':state.hex(),'entity':hex(entity),'entityGeneration':u(eb,12),'entityF4':eb[0xf4],'entityE0':eb[0xe0],'transform':hex(transform),'transformGeneration':u(tf,12),'transformParent28':hex(q(tf,0x28)),'transformParentGeneration30':u(tf,0x30),'transformBaseB0':struct.unpack_from('<i',tf,0xb0)[0],'transformOffsetB4':struct.unpack_from('<i',tf,0xb4)[0],'physicalPoint':list(struct.unpack_from('<3i',point)),'frame':point[0xc],'initialized':point[0xd]}
for r,n in [(0x2383d24,0x178),(0x2383444,0xa8),(0x23834ec,0x28c),(0x2384060,0x338)]:assert read('nav-source-'+hex(r),B+r,n)==data(r,n)
heightOwner=q(eb,0xb0);heightHeader=read('entity-height-term-owner',heightOwner,0x88);assert u(heightHeader,12)==u(eb,0xb8);values['heightTermOwner']={'pointer':hex(heightOwner),'generation':u(heightHeader,12),'term80':struct.unpack_from('<i',heightHeader,0x80)[0]};assert read('height-source-0x22ceb68',B+0x22ceb68,0x84)==data(0x22ceb68,0x84)
changes=[]
for name,addr,bb in guards[:]:
 if read(name+'-end',addr,len(bb),False)!=bb:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
endlines=end.decode().splitlines();usedStable=all(next((line for line in mp.decode().splitlines()if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None)in endlines for _,addr,_ in guards)
result={'scope':'Passive typed Arthur poststep navigation state anddynamic height inputs. No target calls/hooks/writes/UI.','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'action':hex(expected),'actionMatchesHistoricalP':True,'values':values,'stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changes and usedStable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
