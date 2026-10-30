#!/usr/bin/env python3
"""Decode retained passive tutorial observations; never reads/writes the live process."""
from pathlib import Path
import hashlib,json,struct
REF=Path('/Users/teodev/Developer/hok-reference')
R=REF/'android-runtime'
OUT=REF/'recovered/tutorial-combat-snapshot.json'
receipts=[]
def load(s):
 p=R/('tutorial-0332-'+s+'.bin');b=p.read_bytes();j=json.loads(p.with_suffix('.bin.json').read_text())
 assert hashlib.sha256(b).hexdigest()==j['sha256'] and len(b)==j['length']
 receipts.append({'path':str(p),'receipt':str(p.with_suffix('.bin.json')),**j});return b
def u(b,o):return struct.unpack_from('<I',b,o)[0]
def q(b,o):return struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
def dec(b,o):
 v=u(b,o);v=((v>>13)|(v<<19))&0xffffffff
 return v if v<0x80000000 else v-0x100000000
root=load('root-fields');f=load('frame-synchr');a=load('hero169-actor')
move=load('hero169-component0x140');props=load('hero169-properties-mp')
slot=load('hero169-slot0');cfg=load('hero169-slot0-config');row=load('hero169-slot0-row');energy=load('hero169-energy')
ps={n:load(f'hero169-property{n}'+('-full' if n in (18,31) else '')) for n in (1,5,15,18,31)}
assert q(root,0x3a0)==0x719082f630 and q(a,0x140)==0x719059e798
assert u(a,0x50)==169 and u(a,0x58)==0 and u(a,0x5c)==1
assert u(row,0)==16900 and u(slot,0xa8)==0
out={'schemaVersion':1,'authority':'Retained non-atomic passive PID3236 tutorial observations; no target invocation or mutation.',
 'versions':{'codeAndMetadata':'12.1.1.6','runtimeAssets':'startup merged 12.1.1.7 diff; tutorial mode/modifiers apply'},
 'root':'0x718ec47000','actor':{'address':'0x719067ea48','generation':u(a,0xc),'configId':u(a,0x50),'type':u(a,0x58),'camp':u(a,0x5c),'hostPlayerBinding':'closed by recovered/tutorial-host-node-proof.json and tutorial-host-actor-source-proof.json: GetHostActorNode root+2c8/context+a8→HostPlayer71908469e8; HostPlayer+e0→actor719067ea48 generation9'},
 'frameSynchr':{'address':hex(q(root,0x3a0)),'intervalMs':u(f,0x58),'frameCountAtReceipt':u(f,0x5c),'rationalRaw':[u(f,0x70),u(f,0x78)]},
 'observed':{'currentHP':dec(props,0xb8),'movementSpeedRaw':dec(move,0xc0),'currentMagicEnergy':dec(energy,0x48)},
 'propertyInputs':{str(n):{'keyId':u(b,0x84),'base48':dec(b,0x48),'growth4c':dec(b,0x4c),'flat54':dec(b,0x54),'extraFlat58':dec(b,0x58),'postFlat5c':dec(b,0x5c),'ratio60':dec(b,0x60),'percent64':dec(b,0x64),'dynamic78':dec(b,0x78),'cache8c':dec(b,0x8c),'modifierCount104':u(b,0x104)&0x7fff if len(b)>0x108 else None} for n,b in ps.items()},
 'basicSlot0':{'address':'0x7190591550','rank10':u(slot,0x10),'flag36':slot[0x36],'flagA4':slot[0xa4],'slotIndexA8':u(slot,0xa8),'config':hex(q(slot,0xe0)),'rawTableRow':hex(q(cfg,0x88)),'skillId':u(row,0),'rawBaseCooldownMs':u(row,0xc0),'actualCalculatedCD':'not observed; no getter invoked'},
 'codeProofs':{'currentEnergy':'BaseEnergy setter2f733b4,2f733f8..408 decodes energy+48 as previous/current energy. Magic virtualb0 2f73658 resolves maximum through property31; property31 base600 does not alone prove effective maximum.', 'propertyTotal':'2c2e208 reads flag140 then cache8c; cache0 falls through recompute and owner modifiers. Property18 cache0 and nonempty modifier list prohibit a1140 total claim.', 'clockAndCD':'docs/native-fixed-clock.md and docs/native-basic-attack-cooldown.md retain source consumers; frame interval66 observed tutorial-only.'},
 'conditionalOnly':{'simpleAttackSpeedArithmetic':1140,'simpleCooldownStageMs':9500000//11140,'qualification':'1000+140 ignores nonempty property18 modifier list, owner overrides and other CD modifiers. 852ms is an illustration of the retained source stage under supplied total1140, NOT an observed cooldown/attack interval.'},
 'limits':['Snapshots are not atomic and timestamps differ; do not treat named filename0332 as authoritative time.','No normal-match or normal-build baseline inferred from tutorial values.','No current cooldown cache or final attack cadence established.','No calls, writes, UI input or target lifecycle changes.'], 'captures':receipts}
OUT.write_text(json.dumps(out,indent=2)+'\n');print(OUT)
