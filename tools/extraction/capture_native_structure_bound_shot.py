#!/usr/bin/env python3
"""Source-typed bound tower child/action/actor2/current-shape; passive only."""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,sys
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--actor',type=lambda s:int(s,0),required=True);p.add_argument('--generation',type=int,required=True);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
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

r=read('root-cell',BASE+0x4c00f50,8,True);nr=q(r);hc=q(read('host-context',nr+0x2c8,8,True));hp=q(read('host-holder',hc+0xa8,8,True));hh=read('host-handle',hp+0xe0,16,True);host=q(hh);hg=u(hh,8);hb=read('host-root',host,0x60,True);assert u(hb,0xc)==hg==14 and u(hb,0x50)==169
ar=read('bullet-root',a.actor,0x318,True);assert u(ar,0xc)==a.generation and u(ar,0x58)==5;typed('actor-root',q(ar),[0x3875428,0x3875434]);wp=q(ar,0x1d0);wg=u(ar,0x1d8);wb=read('bullet-wrapper',wp,0xc8,True);assert u(wb,0xc)==wg and q(wb,0x10)==a.actor and u(wb,0x18)==a.generation;typed('bullet-wrapper',q(wb),[0x2fe4a34,0x2fe4a40])
cp=q(wb,0x50);cg=u(wb,0x58);cb=read('bullet-context',cp,0xb0,True);assert u(cb,0xc)==cg;typed('bullet-context',q(cb),[0x2f85124,0x2f85130]);assert q(cb,0x78)==a.actor and u(cb,0x80)==a.generation
ex=q(cb,0x48);eg=u(cb,0x50);eb=read('execution-data',ex,0x200,True);assert u(eb,0xc)==eg;caster=q(eb,0x130);castergen=u(eb,0x138);sr=read('caster-root',caster,0x60,True);assert u(sr,0xc)==castergen and(u(sr,0x50),u(sr,0x58),u(sr,0x5c))==(1693,2,2);assert q(eb,0x118)==host and u(eb,0x120)==hg
ap=q(cb,0x28);ag=u(cb,0x30);ab=read('child-action',ap,0x240,True);assert u(ab,0xc)==ag;typed('action',q(ab),[0x2d2514c,0x2d25158]);owner=q(ab,0x18);ownerGen=u(ab,0x20);ob=read('serialized-action-owner',owner,0x18,True);assert u(ob,0xc)==ownerGen;template=q(ob,0x10);tb=read('raw-action-template',template,0x70,True);nameHash=rawq(tb,0x10);assert u(tb,8)==5000 and u(tb,0x3c)==23
profiles=json.loads((root/'public/reference/native-entities/structure-combat.json').read_bytes());matches=[]
for prog in profiles['programs']:
 if murmur64b(prog['logicalPath'].lower().encode())==nameHash:matches.append(prog)
assert len(matches)==1 and matches[0]['sourceKey']=='1dfe9350af6f5f5b';assert rawq(cb,0x18)==nameHash
size=u(ab,0x170);count=size&0x7fff;assert count==3 and size>>30==1;actors=read('action-actors',q(ab,0x174),count*24,True);expected=[(caster,castergen),(host,hg),(a.actor,a.generation)];assert[(q(actors,j*24),u(actors,j*24+8))for j in range(3)]==expected
entity=q(ar,0x2f0);entitygen=u(ar,0x2f8);en=read('bullet-entity',entity,0x100,True);assert u(en,0xc)==entitygen;typed('entity',q(en),[0x392bce0,0x392bcec]);assert u(en,0x60)==0;shape={'mode':0,'rawPointer':hex(rawq(en,0x68)),'generation':u(en,0x70)}
changes=[]
for name,address,b in guards[:]:
 if read(name+'-end',address,len(b))!=b:changes.append(name)
result={'schemaVersion':1,'authority':'Source-bound sequential paused native tower-shot capture; no query invocation or impact observation.','root':hex(nr),'host':{'pointer':hex(host),'generation':hg,'cfgId':169},'caster':{'pointer':hex(caster),'generation':castergen,'cfgId':1693,'actorType':2,'camp':2},'projectile':{'pointer':hex(a.actor),'generation':a.generation,'actorId':u(ar,0x34),'entity':hex(entity),'entityGeneration':entitygen,'shape':shape},'child':{'context':hex(cp),'contextGeneration':cg,'executionData':hex(ex),'action':hex(ap),'actionGeneration':ag,'actionCurrent148Ms':u(ab,0x148),'actionDelta108Ms':u(ab,0x108),'executionRaw178':u(eb,0x178),'programName':matches[0]['logicalPath'],'sourceKey':matches[0]['sourceKey'],'sourceSha256':matches[0]['sha256'],'nameHash':hex(nameHash),'actionTemplate':hex(template),'authoredDurationMs':u(tb,8),'trackCount':u(tb,0x3c),'actors':[{'index':j,'pointer':hex(ptr),'generation':gen}for j,(ptr,gen)in enumerate(expected)]},'stableUsedBytes':not changes,'changedRanges':changes,'receipts':caps,'limits':['Sequential equality cannot exclude intermediate/ABA changes; not an atomic snapshot.','Current Solo native mode/startup patch context, not every12.1.1.6 instance or all future shots.','Current shape admission is for observed phase only; no actual HitTick query executed or captured.','No blanket no-writer proof for remaining frames or alternate child programs.']};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changes,changes;print(json.dumps({k:v for k,v in result.items()if k not in ['receipts']},indent=2))
