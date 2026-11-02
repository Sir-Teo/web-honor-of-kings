#!/usr/bin/env python3
"""Recovery/fountain function3 packet admission to shared35/43 service."""
from pathlib import Path
import json,struct,hashlib
ROOT=Path(__file__).resolve().parents[2];base=ROOT/'tools/extraction/build_native_critical_hit.py';source=base.read_text();env={'__file__':str(base),'__name__':'recovery_healing_setup'}
exec(compile(source[:source.index("if __name__=='__main__':")],str(base),'exec'),env)
from unicorn.arm64_const import *
VM,data,dis,rel=map(env.get,['VM','data','dis','rel']);sha=lambda b:hashlib.sha256(b).hexdigest()

def producer_fixture(record):
 v=VM();ssf,raw,hurt=0x200000,0x201000,0x202000
 v.u.mem_write(raw,bytes(record));v.code(0x2aabf5c,0x40);v.reg(UC_ARM64_REG_X19,ssf);v.reg(UC_ARM64_REG_X23,raw);v.start(0x2aabf5c,0x2aabf9c)
 v.code(0x2eaccdc,0x100);v.code(0x412e6bc,0x1c);v.slot(0x4addec8,0x2eaccdc);v.reg(UC_ARM64_REG_X20,ssf);v.reg(UC_ARM64_REG_X19,hurt);v.reg(UC_ARM64_REG_X24,0x4add000);v.start(0x412e6bc,0x412e6d8)
 v.code(0x2eacddc,0x1c);v.code(0x412e7a0,0x90);v.slot(0x4added8,0x2eacddc);v.w(hurt+0x1c,1<<5);v.reg(UC_ARM64_REG_X23,0x4add000);v.start(0x412e7a0,0x412e830)
 return dict(sourceParam6=struct.unpack_from('<i',record,8+6*4)[0],sourceExtra2=struct.unpack_from('<i',record,0xa8)[0],ssfParam6=v.read(ssf+0x68+6*4),ssfExtra2=v.read(ssf+0x108),hurt160=v.read(hurt+0x160),hurt1cBit5=bool(v.read(hurt+0x1c)&(1<<5)))

def service_branch_fixture(selector,bypass35):
 v=VM();v.code(0x22b668c,0x84);v.w(0x200160,selector);v.w(0x20001c,int(bypass35)<<5);v.w(0x2000f8,5);calls=[]
 v.code(0x22b62c0,0x110);v.code(0x40d46cc,12);v.slot(0x4a495f8,0x22b62c0);v.slot(0x4bdadb0,0x40d46cc);v.stub(0x4a4e9c8,lambda m:m.reg(UC_ARM64_REG_W0,0))
 v.q(0x200040,0x205000);v.w(0x200048,5);v.w(0x20500c,5);v.q(0x205188,0x206000);v.q(0x206810,0x207000);v.w(0x207060,10000<<13)
 def shared(m):calls.append(dict(stage='22B57EC shared35/43 service',amount=m.u.reg_read(UC_ARM64_REG_W2),sourceCategory=m.u.reg_read(UC_ARM64_REG_W3),skip35=m.u.reg_read(UC_ARM64_REG_W5)))
 v.stub(0x4a495a8,shared)
 v.reg(UC_ARM64_REG_X0,0x201000);v.reg(UC_ARM64_REG_X1,0x202000);v.reg(UC_ARM64_REG_X2,0x200000);v.reg(UC_ARM64_REG_W3,106);v.start(0x22b668c)
 return dict(input=dict(hurt160=selector,hurt1cBit5=bypass35),calls=calls)

if __name__=='__main__':
 folder=ROOT/'public/reference/native-combat';recoveryPath=folder/'recovery-source.json';fountainPath=folder/'fountain-amount.json';recovery=json.loads(recoveryPath.read_bytes());fountain=json.loads(fountainPath.read_bytes());table=env['REF']/'volume-0/d87f9dff4a929959.bin';raw=table.read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
 selected=[]
 for cid in [90019,90015]:
  if cid==90019:
   row=next(r for r in recovery['combines']if r['combineId']==cid);f=next(f for f in row['functions']if f['functionType']==3);frequency=f['frequencyMs'];params=f['parameters'];growth=f['groups'];extra=f['extraParameters'];offset=row['source']['byteOffset'];rowSha=row['source']['rowSha256']
  else:
   row=fountain['row'];f=next(f for f in row['functions']if f['functionType']==3);frequency=f['frequency'];params=f['parameters'];growth=f['growth'];extra=f['extra'];offset=row['byteOffset'];rowSha=row['rowSha256']
  rb=raw[offset:offset+1048];assert sha(rb)==rowSha
  record=struct.pack('<44i',3,frequency,*params,*growth,*extra);assert len(record)==176 and rb.count(record)==1;assert not any(growth+extra+params[2:]);assert params[:2]==([0,106]if cid==90019 else[1,5])
  fixture=producer_fixture(record);assert fixture['hurt160']==0 and not fixture['hurt1cBit5']
  selected.append(dict(combineId=cid,byteOffset=offset,rowSha256=rowSha,functionRecordOffset=rb.index(record),functionRecordSha256=sha(record),functionRecordBytesHex=record.hex(),parameters=params,growth=growth,extra=extra,producerFixture=fixture))
 controls=[]
 for selector,extra2 in [(3,0),(0,1),(17,0)]:
  record=bytearray(bytes.fromhex(selected[0]['functionRecordBytesHex']));struct.pack_into('<i',record,8+6*4,selector);struct.pack_into('<i',record,0xa8,extra2);controls.append(producer_fixture(record))
 assert [(f['hurt160'],f['hurt1cBit5'])for f in controls]==[(3,False),(0,True),(17,False)]
 branches=[service_branch_fixture(*args)for args in [(0,False),(3,False),(0,True),(17,False)]]
 assert all(f['calls'][0]['amount']==106 for f in branches if f['calls'])
 assert [len(f['calls'])for f in branches]==[1,0,1,1];assert branches[0]['calls'][-1]['skip35']==0 and branches[2]['calls'][-1]['skip35']==1
 links={0x4addec8:0x2eaccdc,0x4added8:0x2eacddc,0x4a49638:0x22b668c,0x4a495a8:0x22b57ec,0x4a495f8:0x22b62c0};assert all(rel[k]==v for k,v in links.items())
 ranges=[('function record raw copy',0x2aabf5c,0x40),('ordinary parameter reader',0x2eaccdc,0x100),('extra parameter literal reader',0x2eacddc,0x1c),('Hurt160 fromParameter6',0x412e6bc,0x1c),('type3 branch and Extra2 skip35 flag',0x412e75c,0xd4),('sourceProperty37 preceding modifier',0x22b62c0,0x110),('generic heal service wrapper',0x22b56b8,0x68),('generic heal selector and service bypass flag',0x22b668c,0x84)]
 proof=dict(schemaVersion=1,authority='Exact Recovery/fountain function3 records and original native producer/branch host fixtures; no target calls.',nativeImage=dict(sourceSha256=env['manifest']['sourceSha256'],derivedSha256=env['manifest']['derivedSha256']),dependencies=[dict(url='/reference/native-combat/'+p.name,sha256=sha(p.read_bytes()))for p in [recoveryPath,fountainPath,folder/'buff-context-startup.json']],sourceTable=dict(key=table.stem,sha256=sha(raw),stride=1048,bodyOffset=152),selected=selected,producerControls=controls,serviceBranchFixtures=branches,relocations=[dict(slotRva=hex(k),targetRva=hex(v))for k,v in links.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in ranges],contract=dict(selected='Recovery90003 selectedself90019 andfountain90015 literalfunction3 records haveParameter6=0 andExtra2=0. Rawfunctionrecord copy maps parameters toSSF68 andextras toSSF100. Original readers produceHurt160=0 andHurt1Cbit5=false.',service='Generic22B56B8 scalespacket154 then22B668C. Selector160==3 bypasses sharedmodifiers; selected0 enters sourceProperty37 helper22B62C0 then22B57EC withw5=Hurt1Cbit5=0, soProperty35 reader is enabled. Bit5true skipsProperty35 only, nottheentire43 service.',qualification='Original unmodified parameter arrays, no linked replacement/override and admitted sourcepacketbuilding. This positively joins sharedmodifier service; it doesnot prove every preceding/following healhook is neutral.',startup='Existingbuff-context-startup proof:row3B1==1→owner60=true;36ACCA4 choosesimmediatebranch independentD73 andforwards fullFrameSynchr58 toAction.Update, including0. It doesnot guarantee event entry atzero or entireActioninstall/lifecycle.'),fixtureContract=dict(actual=['rawrecord SIMD copy','originalParameter6 andExtra2 readers','originalHurt160 andbit5 stores','original22B668C controlflow, original neutralProperty37 helper andtailcall arguments'],endpoints=['Original22B62C0 sourceProperty37 stage executes with neutral encoded54/58/64/70 andratio60=10000; no result stub','Shared22B57EC endpoint records callerarguments; original arithmetic covered by separate healing-reduction proof','Parameter6 uses neutral no linked override andw2=0; literalExtra2 has no override initsreader'],targetCalls=0),limits=['Not a generic regeneration multiplier. DirectProperty16/32 setters are separate paths.','No full Recovery/fountain nominal-to-finalHP pipeline; cross-target/event98/key25 and other hooks need explicit neutral admission.','No native running heal or equipment proc observed.','Startup sourcejoin is conditional; allocation/install/evententry and exactcurrentframe timing remain separate.'])
 out=folder/'recovery-healing-service.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),selected=len(selected),producerControls=len(controls),branchFixtures=len(branches))))
