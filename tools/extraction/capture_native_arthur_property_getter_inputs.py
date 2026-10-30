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
hostfull=read('host-full',host,0x198);wrapper=q(hostfull,0x188);wrapperGen=u(hostfull,0x190);wb=read('value-property-wrapper',wrapper,0x420);assert u(wb,12)==wrapperGen
sys.path.insert(0,str(Path(__file__).resolve().parent));from capture_native_valueproperty_identity import admit_base_valueproperty
identityProof=json.loads((Path(__file__).resolve().parents[2]/'public/reference/native-combat/valueproperty-runtime-identity.json').read_bytes());binding=admit_base_valueproperty(lambda name,addr,length:read('value-class-'+name,addr,length),q(wb),identityProof)
modifier=read('value-property-modifier-header',wrapper+0xae8,0x20);values={'wrapper':hex(wrapper),'wrapperGeneration':wrapperGen,'classBinding':binding,'modifierTable':hex(q(modifier)),'modifierCountB04':u(modifier,0x1c),'properties':[]}
for key in[5,15]:
 offset=0x108+48*key+0x18;ptr=q(wb,offset);generation=u(wb,offset+8);pb=read('property-'+str(key),ptr,0x148);assert u(pb,12)==generation and u(pb,0x84)==key and q(pb,0xa0)==wrapper and u(pb,0xa8)==wrapperGen
 if key==5:assert q(wb,0x210)==ptr
 entry={'key':key,'slotOffset':hex(offset),'pointer':hex(ptr),'generation':generation,'owner':hex(q(pb,0xa0)),'disabled140':pb[0x140],'providerB8':hex(q(pb,0xb8)),'rawEncodedWords':{hex(o):hex(u(pb,o))for o in[0x48,0x64,0x8c]},'field90':struct.unpack_from('<i',pb,0x90)[0]}
 if q(pb,0xb8):
  provider=read('property-'+str(key)+'-custom-provider',q(pb,0xb8),0x70);entry['customProviderActive68']=provider[0x68]
 values['properties'].append(entry)
override=q(wb,0xf0);values['overrideHandle']={'pointer':hex(override),'generation':u(wb,0xf8)}
if override:
 oh=read('value-override-owner-header',override,0x20);values['overrideHandle']['validGeneration']=u(oh,12)==u(wb,0xf8)
 if u(oh,12)==u(wb,0xf8):
  op=read('value-override-298-through-300',override+0x298,0x70);values['overrideHandle'].update({'active300':op[0x68],'inline298Hex':op[:0x18].hex(),'inlineVtable':hex(q(op))})
for r,n in[(0x2fcc55c,0x68),(0x2c2e158,0x44),(0x2c2e19c,0x6c),(0x2c2e208,0x260),(0x40d46cc,0xc)]:assert read('property-source-'+hex(r),B+r,n)==data(r,n)
level=q(wb,0x78);lb=read('property-level-reference',level,0x30);assert u(lb,12)==u(wb,0x80);values['levelReference']={'pointer':hex(level),'generation':u(lb,12),'encoded28':hex(u(lb,0x28))};values['wrapperOwner10']=hex(q(wb,0x10))
for entry in values['properties']:
 key=entry['key'];pb=(a.output/('property-'+str(key)+'.bin')).read_bytes();callback=q(pb,0xb8);cb=(a.output/('property-'+str(key)+'-custom-provider.bin')).read_bytes();vt=q(cb);slot=read('property-'+str(key)+'-callback-virtual10',vt+0x10,8);entry.update({'callbackVirtual10':hex(q(slot)),'callbackVirtual10Rva':hex(q(slot)-B),'callbackStored20':hex(q(cb,0x20)),'callbackStored20Rva':hex(q(cb,0x20)-B),'parent10':hex(q(pb,0x10)),'conversionMapD0':hex(q(pb,0xd0))})
 assert q(slot)==B+0x3b07d08 and q(cb,0x20)==B+0x2fcf6dc
 mh=read('property-'+str(key)+'-conversion-map',q(pb,0xd0),0x20);entry['conversionMapCount']=u(mh,0x1c)
 if u(mh,0x1c)==1:
  me=read('property-'+str(key)+'-conversion-entry',q(mh),0x28);entry['conversionSoleKey']=u(me)
branchProof=json.loads((Path(__file__).resolve().parents[2]/'public/reference/native-combat/angela-stat-getter-branches.json').read_bytes())
for code in branchProof['code']:
 bs=read('getter-proof-'+code['name'].replace(' ','-'),B+int(code['rva'],16),code['length']);assert hashlib.sha256(bs).hexdigest()==code['sha256']
for slot,rva in branchProof['pointerSlots'].items():assert q(read('getter-slot-'+slot[2:],B+int(slot,16),8))==B+int(rva,16)
changes=[]
for name,addr,bb in guards[:]:
 if read(name+'-end',addr,len(bb),False)!=bb:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
endlines=end.decode().splitlines();usedStable=all(next((line for line in mp.decode().splitlines()if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None)in endlines for _,addr,_ in guards)
result={'scope':'Passive typed Arthur property5/property15 activegetter completeinputs. No target calls/hooks/writes/UI.','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'action':hex(expected),'actionMatchesHistoricalP':True,'values':values,'stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changes and usedStable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
