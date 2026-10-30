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
hostfull=read('host-full',host,0x318);skill=q(hostfull,0x170);sk=read('host-skill-component',skill,0x400);assert u(sk,12)==u(hostfull,0x178);holder=q(sk,0x3d8);ph=read('host-passive-holder-header',holder,0x68);assert q(ph,0x50)==host and u(ph,0x58)==gen;assert u(ph,0x2c)<=128 and u(ph,0x4c)<=128;values={'skillComponent':hex(skill),'skillGeneration':u(sk,12),'holder':hex(holder),'holderHeaderGenerationC':u(ph,12),'memberRaw3e0':u(sk,0x3e0),'owner':hex(q(ph,0x50)),'ownerGeneration':u(ph,0x58),'contextVector':hex(q(ph,0x10)),'contextCount2c':u(ph,0x2c),'remapVector':hex(q(ph,0x30)),'remapCount4c':u(ph,0x4c),'holderHex':ph.hex()}
assert u(ph,12)==u(sk,0x3e0);assert u(ph,0x2c)==3;handles=read('passive-context-three-handles',q(ph,0x10),72);contexts=[]
for j in range(3):
 ptr=q(handles,j*24);generation=u(handles,j*24+8);peek=read('passive-context-'+str(j)+'-peek',ptr,0x18);entry={'index':j,'pointer':hex(ptr),'generation':generation,'validGeneration':u(peek,12)==generation,'id':u(peek,0x10)}
 if entry['validGeneration']and entry['id']in[16600,16610,16620]:
  context=read('passive-context-'+str(j)+'-header',ptr,0xc8);assert context[:0x18]==peek;entry.update({'rowDataA8':hex(q(context,0xa8)),'event90':hex(q(context,0x90)),'eventGeneration98':u(context,0x98),'execution48Raw':context[0x48:0x58].hex(),'headerHex':context.hex()})
 contexts.append(entry)
for entry in contexts:
 if not entry.get('validGeneration')or entry['id']not in[16600,16610,16620]:continue
 event=int(entry['event90'],16);eventBytes=read('passive-event-'+str(entry['id'])+'-header',event,0xd8);assert u(eventBytes,12)==entry['eventGeneration98'];entry['event']={'vtable':hex(q(eventBytes)),'pointer':hex(event),'generation':u(eventBytes,12),'remaining10':struct.unpack_from('<i',eventBytes,0x10)[0],'cooldown14':struct.unpack_from('<i',eventBytes,0x14)[0],'params18_30':list(struct.unpack_from('<7i',eventBytes,0x18)),'rowData38':hex(q(eventBytes,0x38)),'owner58':hex(q(eventBytes,0x58)),'passiveContext88':hex(q(eventBytes,0x88)),'runtimeC0_D4':list(struct.unpack_from('<6I',eventBytes,0xc0)),'headerHex':eventBytes.hex()}
eventVtables={}
for entry in contexts:
 if 'event'not in entry:continue
 vt=int(entry['event']['vtable'],16)
 if vt not in eventVtables:
  vb=read('passive-event-vtable-'+str(entry['id']),vt,0xb0);eventVtables[vt]={'pointer':hex(vt),'slots':{hex(o):{'pointer':hex(q(vb,o)),'rva':hex(q(vb,o)-B)}for o in[0x68,0x70,0x98,0xa0]}}
values['eventVtables']=list(eventVtables.values())
values['contexts']=contexts
changes=[]
for name,addr,bb in guards[:]:
 if read(name+'-end',addr,len(bb),False)!=bb:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
endlines=end.decode().splitlines();usedStable=all(next((line for line in mp.decode().splitlines()if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None)in endlines for _,addr,_ in guards)
result={'scope':'Passive typed Arthur ownedpassive eventdispatch vtables. No target calls/hooks/writes/UI.','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'action':hex(expected),'actionMatchesHistoricalP':True,'values':values,'stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changes and usedStable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
