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
globalOwner=q(read('nav-owner-cell',B+0x4d6d438,8));ob=read('nav-owner',globalOwner,0x88);holder=q(ob,0x70);hb2=read('nav-holder',holder,0x80);assert u(hb2,12)==u(ob,0x78)
hostfull=read('host-full',host,0x318);entity=q(hostfull,0x2f0);eb=read('entity-selector',entity,0x200);assert u(eb,12)==u(hostfull,0x2f8);assert [eb[o]for o in [0xe4,0xe7,0xfa]]==[0,0,1]and u(hb2,0x74)==0
instance=q(hb2,0x10);ib=read('nav-instance',instance,0x40);assert u(ib,12)==u(hb2,0x18)and u(ib,0x2c)==5;rows=read('nav-five-rows',q(ib,0x10),160);values={'navInstance':hex(instance),'generation':u(ib,12),'entityMasks':[u(eb,o)for o in [0x1e0,0x1e4,0x1e8]],'rows':[]}
assert values['entityMasks']==[129,0,0]
for j,key in enumerate([0,5,6,13,14]):
 assert u(rows,j*32)==key;mesh=q(rows,j*32+8);mb2=read('map-'+str(key)+'-header',mesh,0x240);assert u(mb2,12)==u(rows,j*32+16);r={'key':key,'mesh':hex(mesh),'generation':u(mb2,12),'headerEqualGroundAA':mb2==(ref/'recovered/arthur-solo/ground-map-1029-aa'/('map-'+str(key)+'-record.bin')).read_bytes(),'flags':{hex(o):mb2[o]for o in [0x1ad,0x1b0,0x1f8,0x1f9,0x1fa,0x1fb]},'bounds':list(struct.unpack_from('<4i',mb2,0x178))}
 if key in[5,6]:
  transform=q(mb2,0x228);tb2=read('map-'+str(key)+'-transform',transform,0xc0);assert u(tb2,12)==u(mb2,0x230);vt=q(tb2);vb=read('map-'+str(key)+'-transform-vtable',vt,0xc8);r['transform']={'pointer':hex(transform),'generation':u(tb2,12),'frameB8':tb2[0xb8],'transformEnabledB9':tb2[0xb9],'functions':{hex(o):hex(q(vb,o)-B)for o in[0xb0,0xb8,0xc0]}}
  assert [q(vb,o)-B for o in[0xb0,0xb8,0xc0]]==[0x389b38c,0x389b424,0x389b534]
 values['rows'].append(r)
for r,n in [(0x3dfa968,0x34),(0x3dfa99c,0x5c),(0x389b38c,0x8c),(0x389b424,0x104),(0x389b534,0xdc),(0x35b3570,0x23c),(0x35b5654,0x46c)]:assert read('code-'+hex(r),B+r,n)==data(r,n)
changes=[]
for name,addr,bb in guards[:]:
 if read(name+'-end',addr,len(bb),False)!=bb:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
endlines=end.decode().splitlines();usedStable=all(next((line for line in mp.decode().splitlines()if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None)in endlines for _,addr,_ in guards)
result={'scope':'Passive typed actualfive-map registry and key5/6 conversion flags. No target calls/hooks/writes/UI.','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'action':hex(expected),'actionMatchesHistoricalP':True,'values':values,'stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changes and usedStable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
