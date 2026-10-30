#!/usr/bin/env python3
"""Source-typed bound tower child/action/actor2/current-shape; passive only."""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,sys
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');adb=[str(ref/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];BASE=0x72faec6000;MASK=0x00ffffffffffffff;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK;rawq=lambda b,o=0:struct.unpack_from('<Q',b,o)[0];u=lambda b,o=0:struct.unpack_from('<I',b,o)[0];sha=lambda b:hashlib.sha256(b).hexdigest();caps=[];guards=[]
assert subprocess.check_output(adb+['shell','pidof','com.levelinfinite.sgameGlobal.midaspay'],text=True).strip()=='3236'
sys.path.insert(0,str(root/'tools/extraction'));from decode_age_actions import murmur64b

def read(name,address,n,guard=False):
 assert 0<address<1<<48 and 0<n<=65536
 bs=1
 while bs<4096 and address%(bs*2)==0 and n%(bs*2)==0:bs*=2
 b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/3236/mem bs={bs} skip={address//bs} count={n//bs} 2>/dev/null'"]);assert len(b)==n
 receipt={'name':name,'address':hex(address),'length':n,'sha256':sha(b),'timeUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'pid':3236,'method':'passive su0 procfs only; no target execution'};(a.output/(name+'.bin')).write_bytes(b);(a.output/(name+'.bin.json')).write_text(json.dumps(receipt,indent=2)+'\n');caps.append(receipt)
 if guard:guards.append((name,address,b))
 return b

def typed(name,ptr,allowed):
 vb=read(name+'-vtable',ptr,0x20,True);getter=q(vb,0x18);assert getter-BASE in allowed,(name,hex(getter-BASE));return hex(getter-BASE)

r=read('root-cell',BASE+0x4c00f50,8,True);nr=q(r);hc=q(read('host-context',nr+0x2c8,8,True));hp=q(read('host-holder',hc+0xa8,8,True));hh=read('host-handle',hp+0xe0,16,True);host=q(hh);hg=u(hh,8);hb=read('host-root',host,0x400,True);assert u(hb,0xc)==hg and u(hb,0x50)==166
entity=q(hb,0x2f0);en=read('host-entity',entity,0x200,True);transform=q(hb,0x250)
if u(hb,0x248):
 prop=read('host-transform-property',q(hb,0x268),0x58,True);index=0
 if u(prop,0x50):index=struct.unpack_from('<H',read('host-transform-property-index',q(prop,0x30),4,True),2)[0]
 transform=q(read('host-transform-property-element',q(prop,0x10)+index*24,24,True))
tr=read('host-transform',transform,0xc0,True);point=read('host-transform-point',q(tr,0x60),16,True)
skill=q(hb,0x170);sk=read('host-skill-component',skill,0x240,True);assert u(sk,0xc)==u(hb,0x178)
slots=[]
for index in [0,1]:
 slot=q(sk,0xc0+index*24);sg=u(sk,0xc8+index*24);sl=read(f'host-slot{index}',slot,0x260,True);assert u(sl,0xc)==sg
 selected=None
 for branch,offset in [('override',0x1e0),('base',0xe0)]:
  cfg=q(sl,offset)
  if not cfg:continue
  cf=read(f'host-slot{index}-{branch}',cfg,0xa0,True)
  if u(cf,0xc)!=u(sl,offset+8):continue
  row=q(cf,0x88)
  if row:selected={'branch':branch,'skillId':u(read(f'host-slot{index}-{branch}-id',row,4,True))};break
 slots.append({'index':index,'pointer':hex(slot),'generation':sg,'learnedLevel':struct.unpack_from('<i',sl,0x10)[0],'selected':selected})
wrapper=q(hb,0x188);wg=u(hb,0x190);vb=read('host-value-component',wrapper,0x420,True);assert u(vb,0xc)==wg
prop=q(vb,0x108+15*48+0x18);pb=read('host-property15',prop,0x148,True);assert u(pb,0x84)==15 and q(pb,0xa0)==wrapper and u(pb,0xa8)==wg
sys.path.insert(0,str(root/'tools/extraction'));from capture_native_valueproperty_identity import admit_base_valueproperty,revalidate_runtime_valueproperty
vpProof=json.loads((root/'public/reference/native-combat/valueproperty-runtime-identity.json').read_bytes());binding=admit_base_valueproperty(lambda n,a,l:read('property15-class-'+n,a,l,True),q(vb),vpProof)
prop15={'object':hex(prop),'percent64Signed':struct.unpack_from('<i',pb,0x64)[0],'rawBytes':pb.hex(),'classBinding':binding,'interpretation':'Only source property15 and percent64 field; no generic total value/cache label inferred.'}
sl0=read('host-slot0-unit-handle',int(slots[0]['pointer'],16)+0x150,16,True);unit=q(sl0);unitb=read('host-slot0-change-unit',unit,0xa0,True);assert u(unitb,0xc)==u(sl0,8)
unitState={'pointer':hex(unit),'generation':u(unitb,0xc),'remaining1cSigned':struct.unpack_from('<i',unitb,0x1c)[0],'combo20Signed':struct.unpack_from('<i',unitb,0x20)[0],'active10':unitb[0x10],'paused88':unitb[0x88]}
changes=[]
for name,address,b in guards[:]:
 if read(name+'-end',address,len(b))!=b:changes.append(name)
result={'schemaVersion':1,'host':{'pointer':hex(host),'generation':hg,'heroId':u(hb,0x50),'actorId':u(hb,0x34),'camp':u(hb,0x5c),'entity':hex(entity),'transform':hex(transform),'rawPositionBytes':point.hex()},'root':hex(nr),'skillSlots':slots,'property15':prop15,'replacementUnit':unitState,'stableUsedBytes':not changes,'changes':changes,'receipts':caps}
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
