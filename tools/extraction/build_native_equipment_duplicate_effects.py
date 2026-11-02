#!/usr/bin/env python3
"""Bounded equipment record enable/disable semantics; no owner restoration claim."""
from pathlib import Path
import json,hashlib,struct
ROOT=Path(__file__).resolve().parents[2];base=ROOT/'tools/extraction/build_native_critical_hit.py';text=base.read_text();env={'__file__':str(base),'__name__':'duplicate_effect_setup'}
exec(compile(text[:text.index("if __name__=='__main__':")],str(base),'exec'),env)
from unicorn.arm64_const import *
VM,data,dis,rel=map(env.get,['VM','data','dis','rel']);sha=lambda b:hashlib.sha256(b).hexdigest()
M,A,R,SUC,VT,ITEMS,ITEMARRAY,LIST,CONTEXTS=range(0x200000,0x209000,0x1000)

def prepared(combine,active):
 v=VM();v.q(M,VT);v.q(M+0x10,A);v.w(M+0x18,7);v.w(A+0xc,7);v.w(A+8,2);v.q(A+0x200,0x209000);v.w(R+8,combine);v.w(R+0xc,1424);v.u.mem_write(R+0x11,bytes([active]));v.stub(0x4a4ea10,lambda m:None)
 return v

def enable_fixture(combine,alreadyActive=False,recordFlag10=False):
 v=prepared(combine,alreadyActive);v.code(0x36c331c,0x178);v.u.mem_write(R+0x10,bytes([recordFlag10]));v.w(SUC+8,2);v.w(SUC+0xc,9);calls=[]
 def allocate(m):
  out=m.u.reg_read(UC_ARM64_REG_X8);m.q(out,SUC);m.w(out+8,9)
 def activate(m):
  handle=m.u.reg_read(UC_ARM64_REG_X2);p=struct.unpack('<Q',m.u.mem_read(handle,8))[0]
  calls.append(dict(combineId=m.u.reg_read(UC_ARM64_REG_W3),sourceHandle=m.u.reg_read(UC_ARM64_REG_X1),useContext54=m.read(p+0x54),useContextC8=m.read(p+0xc8),useContextC0=m.read(p+0xc0),owner78=hex(struct.unpack('<Q',m.u.mem_read(p+0x78,8))[0])));m.reg(UC_ARM64_REG_W0,1)
 v.stub(0x4b6c710,allocate);v.stub(0x4aec2e0,activate);v.reg(UC_ARM64_REG_X0,M);v.reg(UC_ARM64_REG_X1,R);v.start(0x36c331c)
 return dict(input=dict(combineId=combine,alreadyActive=alreadyActive,recordFlag10=recordFlag10),calls=calls,recordActive=bool(v.u.mem_read(R+0x11,1)[0]))

def disable_fixture(combine,sameItemPresent,flags=(0,1),forceAll=False):
 v=prepared(combine,True);v.code(0x36c34c0,0x244);v.q(ITEMS+8,ITEMARRAY);v.w(ITEMS+0x24,int(sameItemPresent));v.w(ITEMARRAY,1424);v.u.mem_write(ITEMARRAY+6,b'\1');v.q(LIST,CONTEXTS);calls=[]
 v.stub(VT+0xa8,lambda m:m.reg(UC_ARM64_REG_X0,ITEMS))
 def contexts(m):
  out=m.u.reg_read(UC_ARM64_REG_X2);m.q(out,CONTEXTS);m.w(out+0x1c,len(flags));calls.append(dict(operation='listSameCombine',combineId=m.u.reg_read(UC_ARM64_REG_W1)))
 def remove(m):
  p=m.u.reg_read(UC_ARM64_REG_X1);calls.append(dict(operation='removeContext',context=hex(struct.unpack('<Q',m.u.mem_read(p,8))[0]),arg2=m.u.reg_read(UC_ARM64_REG_W2)))
 def bulk(m):calls.append(dict(operation='bulkRemoveSameCombine',combineId=m.u.reg_read(UC_ARM64_REG_W1),arg5=m.u.reg_read(UC_ARM64_REG_W5)))
 for i,flag in enumerate(flags):
  p=0x20a000+i*0x1000;v.q(CONTEXTS+i*24,p);v.w(CONTEXTS+i*24+8,10+i);v.w(p+0xc,10+i);v.u.mem_write(p+0x158,bytes([flag]))
 v.stub(0x4aec1f0,contexts);v.stub(0x4aec170,remove);v.stub(0x4aec160,bulk);v.stub(0x4ab6160,lambda m:None)
 v.reg(UC_ARM64_REG_X0,M);v.reg(UC_ARM64_REG_X1,R);v.reg(UC_ARM64_REG_W2,int(forceAll));v.start(0x36c34c0)
 return dict(input=dict(combineId=combine,sameItemPresent=sameItemPresent,context158Flags=list(flags),forceAll=forceAll),calls=calls,recordActive=bool(v.u.mem_read(R+0x11,1)[0]))

def flag_reset_fixture(mode):
 v=VM();v.q(0x200000,0x201000);v.w(0x2010c0,mode);v.code(0x2f8f0d8,12);v.reg(UC_ARM64_REG_X19,0x200000);v.reg(UC_ARM64_REG_X20,0x202000);v.start(0x2f8f0d8,0x2f8f0e4)
 v.q(0x203158,0xffffffffffffffff);v.code(0x36ae5b4,0x18);v.reg(UC_ARM64_REG_X19,0x203000);v.start(0x36ae5b4,0x36ae5cc)
 return dict(useContextC0=mode,execution220=v.read(0x202220),buff158AfterReset=v.read(0x203158),qualification='Independent original copy and reset fragments; no source edge from execution220 to158 is claimed.')

if __name__=='__main__':
 flagFixtures=[flag_reset_fixture(mode)for mode in[1,4]];assert all(f['buff158AfterReset']==0 and f['execution220']==f['useContextC0']for f in flagFixtures)
 enable=[enable_fixture(cid,active,flag)for cid in[914245,9142451]for active,flag in[(False,False),(True,False),(False,True)]]
 disable=[disable_fixture(cid,present,flags,force)for cid in[914245,9142451]for present,flags,force in[(False,(0,1),False),(True,(0,1),False),(True,(1,),False),(False,(0,1),True)]]
 assert all(f['recordActive']for f in enable)and not any(f['recordActive']for f in disable)
 assert [len(f['calls'])for f in enable]==[1,0,1]*2
 for i in[0,4]:
  assert disable[i]['calls'][0]['operation']=='bulkRemoveSameCombine'
  assert [c['operation']for c in disable[i+1]['calls']]==['listSameCombine','removeContext']
  assert [c['operation']for c in disable[i+2]['calls']]==['listSameCombine']
  assert [c['operation']for c in disable[i+3]['calls']]==['listSameCombine','removeContext']
 links={0x4b38cc8:0x36c0634,0x4b38cf8:0x36c0f94,0x4b38da8:0x36c2c88,0x4b38db8:0x36c2fb8,0x48bf0f8:0x36c0a44,0x4aec2e0:0x2fdb58c,0x4aec350:0x2fdba94,0x4aec490:0x2fddcc8,0x4aec4b0:0x2fde398,0x4aec1f0:0x2fd9c40,0x4aec160:0x2fd8178,0x4aec170:0x2fd83d8};assert all(rel[k]==v for k,v in links.items())
 ranges=[('whole effect-add entry no item-count gate',0x36c0634,0x810),('whole effect-remove entry no item-count gate',0x36c0f94,0x33c),('effect-add source trampoline',0x36c0a44,12),('ordinary equipment caller supplies flag0',0x36c07e0,0xa0),('groupadd flag input',0x36c2ca4,0x30),('UseContextC0 toexecution220',0x2f8f0d8,12),('Buff reset clears158',0x36ae5b4,0x18),('concrete Buff virtual98 trampoline',0x36ae528,12),('concrete Buff ordinary admission wrapper',0x36ae470,0x98),('effectrecord fields from groupadd',0x36c2f20,0x34),('group reconcile',0x36c3190,0x18c),('enable creates UseContext but retains no childBuff handle',0x36c331c,0x178),('disable combine scope and same-item branch',0x36c34c0,0x244),('no-result-handle activationwrapper',0x2fdb58c,0x80),('Buff create/apply flow',0x2fdba94,0x1a0),('Buff create request fields',0x2fddcc8,0x2e0),('Buff admission applies requested context',0x2fde398,0x140)]
 deps=[]
 for name in['flat-pierce','rule4','boot-effects']:
  p=ROOT/'public/reference/native-equipment'/(name+'.json');deps.append(dict(url='/reference/native-equipment/'+p.name,sha256=sha(p.read_bytes())))
 proof=dict(schemaVersion=1,authority='Original equipment enable/disable host fixtures with explicit item-list and context endpoints, plus exact source call/field receipts. No target calls.',nativeImage=dict(sourceSha256=env['manifest']['sourceSha256'],derivedSha256=env['manifest']['derivedSha256']),dependencies=deps,enableFixtures=enable,disableFixtures=disable,flagResetFixtures=flagFixtures,relocations=[dict(slotRva=hex(k),targetRva=hex(v))for k,v in links.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in ranges],contract=dict(record='Ordinary equipment caller36C0860 suppliesw2=0 togroupadd;36C2CCC masksbit0 and36C2F48 storesrecord10. Thus thiscaller producesrecord10false→UseC0=1.20-byte effectrecord:priority0,sequence4,combineID8,itemIDushortC,uniqueGroupushortE,flag10,active11,removed12. EnablecopiesitemIDC toUseContextC8; setsUseContext54=16 andC0=flag10?4:1;owner78 receivesEquipmentComponent actorhandle.',flag='Originalreset36AE5C8 clears158..15F. UseContextC0 separately copiesintoexecution220 at2F8F0D8..E0. No positive sourceedge fromexecution220 tocontext158 isestablished, so mode1/4 cannot be equatedwithflag0/1.',ownership='Enable calls2FDB58C withactorhandle andUseContext then marksrecordactive. Wrapperdiscards/releasestemporaryresult context handle. No created childBuff handle isstored inthiseffectrecord. Do not model remove by invented per-purchase Buffhandle.',disable='Withw2=false, checks currentitemlist for sameitemID andactivebyte6. Ifabsent, calls samecombine bulkremoval2FD8178. Ifpresent, obtainsall samecombine contexts2FD9C40 and removes validcontexts whose158bit0 isclear through2FD83D8. Withw2=true, always selects this filtered-list branch. Active11 iscleared afterward.',arbitration='Nonzero group1424 reconciles sortedrecordlist bydisabling allbutlast and enablinglast. Group0 enableseach survivingrecord. Enableactiveguard prevents reenteringalreadyactive record. Existing comparator prioritizesactive amongsamecombine, preservingits snapshot when selected.',rule4='Both914245/9142451 source rows are rule4/max1. Separate priorrule4 proof: admittedsame-ID incoming replacesactiveoldcontext andkeepslayer1. Group0 doesnotmean multiple samecombine nativebuff layers.',noRestore='These bounded bodies establish neither per-purchase child ownership nor automatic restoration after selling another copy. Reconcile may enable a surviving inactive record, but whether duplicate-removal preserves a selected context depends on158bit0 andcaller ordering.'),fixtureContract=dict(actual=['whole36C331C ordinaryenable','whole36C34C0 ordinarydisable andsame-item search','generation checks and158bitfilter'],endpoints=['UseContext allocation returns explicit preparedvalid object','EnableBuff endpoint recordsoriginalrequest only; no nativeBuffcreated','Currentitemlist getter returnssupplied typedentries','Samecombine-list and removal endpoints expose requestedcontexts/operations; nativeBuffstop/phase2notinvoked','Debug/hotfix andtemporaryvectorcleanup inert'],targetCalls=0),gaps=['Context158bit0 resetzero ispositive, butlaterwrite/selectedpreservation producer remainsunbound withinknownBuffinit36AD400..36ADF00 andcreation2FDDCC8..2FDE018; searchednegativeonlydirectstores150/154/158/15C.','Item-removal caller ordering relative tocurrentitemlist activebyte6 andgroupdirtyreconcile isnotjointlyexecuted.','Wholegroupadd/container-sort/reconcile→enable/disable→rule4→function25Enter/Leave isnotcomposed.','No level-uprefresh orduplicateownership/removal restoration policy admitted.'])
 proof['boundedCallerFinding']=dict(status='partial-upstream-purchase-sell-ingress-unjoined',addEntry='4B38CC8=36C0634..36C0A40',removeEntry='4B38CF8=36C0F94..36C12CC',add='The whole addentry resolves item config, applies ordinary stat callback, then visits four passive effect slots. Each nonzero selected passive calls4B38DA8=36C2C88 with itemID, flag0,combineID,uniquegroup,buyprice and sequence. No itemcount0-to1 predicate is established in this body.',remove='The whole removeentry resolves item config, applies ordinary stat-removal callback, then visits four passive slots. Each nonzero selected passive calls4B38DB8=36C2FB8 withitemID,flag0,combineID,uniquegroup,w5=(callerw2 OR configvirtual120)&1,w6=callerw5&1. There is no itemcount1-to0 predicate established in this body.',groupBoundary='Groupadd scans matching records only when removed12 istrue, permitting reactivation. Otherwise it appends a record. This is per incoming entry call, not proof that a purchase of another copy invokes this entry.',unresolved='Actual purchase/sell callers could gate invocation by count or chosen slot. Those incoming callers are not positively joined here; native duplicate transactions must not be inferred from these lower entry bodies or browser per-instance history.',searchBoundary='Only retained exact component entries and previously selected groupadd/removal functions. No broad caller or binary scan, new target capture, or native transaction observation.')
 out=ROOT/'public/reference/native-equipment/duplicate-effects.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),enableFixtures=len(enable),disableFixtures=len(disable))))
