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
cell=read('game-desk-static-members-cell',B+0x4a87190,8);desk=q(cell);db=read('game-desk-static-members',desk,0x30);wrapper=q(db,0x28);wb=read('passive-data-manager-wrapper',wrapper,0x20);values={'staticCellRva':'0x4a87190','desk':hex(desk),'wrapper':hex(wrapper),'wrapperHex':wb.hex(),'fallback8':hex(q(wb,8)),'override10':hex(q(wb,0x10)),'flag18':wb[0x18]}
assert q(wb,0x10)==0 and wb[0x18]==0;table=q(wb,8);assert table==0x72ffbcf630;tableHeader=read('passive-data-fallback-table-header',table,0x80);values['tableHeader']={'pointer':hex(table),'hex':tableHeader.hex(),'vtable':hex(q(tableHeader)),'words':[u(tableHeader,o)for o in range(0,0x80,4)]}
assert u(tableHeader,0x18)==184 and u(tableHeader,0x20)==126;buffer=q(tableHeader,0x10);assert buffer==0x73d3a478d0;header152=read('passive-table-buffer-header152',buffer,152);rowBytes=read('passive-table-16600-16610-16620',buffer+19288,552);ids=[u(rowBytes,j*184)for j in range(3)];idsMatch=ids==[16600,16610,16620];rowExpected=['cacfda3c4fe806fd7a29eb0b7669676ed1023ee50aaf25b45305f98c889521ac','98de0040a56361b1f2d31bd44ca070a03efc5b80a2e40afe598a7e3e4467563e','25e81168bd2b84574ad6da81a30eac83cf61ee8879475db40a0da4a4ff9571ef'];values['selectedRows']={'buffer':hex(buffer),'offset':19288,'stride':184,'ids':ids,'idsMatchRequested':idsMatch,'rows':[{'id':ids[j],'sha256':hashlib.sha256(rowBytes[j*184:(j+1)*184]).hexdigest(),'packagedSha256':rowExpected[j],'equalsPackaged':(hashlib.sha256(rowBytes[j*184:(j+1)*184]).hexdigest()==rowExpected[j])if idsMatch else None}for j in range(3)]}
changes=[]
for name,addr,bb in guards[:]:
 if read(name+'-end',addr,len(bb),False)!=bb:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
endlines=end.decode().splitlines();usedStable=all(next((line for line in mp.decode().splitlines()if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None)in endlines for _,addr,_ in guards)
result={'scope':'Passive typed selectedbase table source-metadata discrepancy, requestedoffsets only. No target calls/hooks/writes/UI.','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'action':hex(expected),'actionMatchesHistoricalP':True,'values':values,'stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changes and usedStable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
