#!/usr/bin/env python3
"""Positive function33 request-flag→new child context→Hurt138 suppression."""
from pathlib import Path
import json,struct,hashlib
ROOT=Path(__file__).resolve().parents[2];seed=ROOT/'tools/extraction/build_native_equipment_doomsday_proc.py';env={'__file__':str(seed),'__name__':'doom_recursion_setup'};exec(compile(seed.read_text().split("\nif __name__=='__main__':")[0],str(seed),'exec'),env)
VM=env['g']['VM'];data,dis,rel=env['data'],env['dis'],env['rel'];sha=lambda b:hashlib.sha256(b).hexdigest()
from unicorn.arm64_const import *

def fixture(flag):
 v=VM();v.code(0x2fdb62c,0x40);v.code(0x2fddd84,0x24);v.code(0x2aac018,0x80);v.code(0x412ebf4,12)
 option,child,ssf,payload,out=range(0x200000,0x205000,0x1000);requests=[]
 def request(m):
  p=m.u.reg_read(UC_ARM64_REG_X4);b=bytes(m.u.mem_read(p,18));m.u.mem_write(option,b);requests.append(dict(childCombineId=struct.unpack_from('<I',b)[0],option11=b[17]));m.reg(UC_ARM64_REG_W0,0)
 v.stub(0x4aec350,request);v.reg(UC_ARM64_REG_W3,911261);v.reg(UC_ARM64_REG_X4,out);v.reg(UC_ARM64_REG_W5,flag);v.start(0x2fdb62c)
 v.q(0x30ff08,child);v.reg(UC_ARM64_REG_X23,option);v.start(0x2fddd84,0x2fddda8);contextFlag=bytes(v.u.mem_read(child+0x134,1))[0]
 # Original Instant setup copies the prepared owning Buff handle from its actual
 # bag-query return stackslot20 into SSF168; old SSF handle is null.
 v.q(0x30ff20,child);v.w(0x30ff28,7);v.w(child+0xc,7);v.w(child+8,3);v.reg(UC_ARM64_REG_X19,ssf);v.start(0x2aac018,0x2aac080)
 v.reg(UC_ARM64_REG_X20,ssf);v.reg(UC_ARM64_REG_X19,payload);v.start(0x412ebf4,0x412ec00);hurtFlag=bytes(v.u.mem_read(payload+0x138,1))[0]
 assert contextFlag==hurtFlag==flag&255
 calls=[]
 for cid in[911260,911263]:
  f=env['caller'](cid,0,hurt138=hurtFlag);f['input']['hurt138']=hurtFlag;calls.append(f);assert len(f['requests'])==int(hurtFlag==0)
 return dict(inputRequestW5=flag,requestOptions=requests,childContext134=contextFlag,hurt138=hurtFlag,callerFixtures=calls)

if __name__=='__main__':
 procPath=ROOT/'public/reference/native-equipment/doomsday-proc.json';proc=json.loads(procPath.read_bytes());rows={r['combineId']:dict(functions=[dict(parameters=r['parameters'])])for r in proc['source']['rows']};env['g']['rows']=rows;env['e']['ns']['rows']=rows
 fixtures=[fixture(n)for n in[0,1,2,255]]
 assert rel[0x4aec350]==0x2fdba94 and rel[0x4aec490]==0x2fddcc8 and rel[0x4b37ea8]==0x36ad638
 init=dis(0x2fddd70,0x28);assert '2fddd80: blr x8'in init and '2fddd94: strb w9, [x8, #0x134]'in init
 proof=dict(schemaVersion=1,authority='Originalrequestwrapper,postinitializationcreatorfieldcopy,Instantowninghandlecopy,Hurtbuilderandordinarypre-shieldcallerfixtures. No targetcalls.',dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in[procPath,ROOT/'public/reference/native-equipment/healing-entry.json',ROOT/'public/reference/native-combat/angela-s1-amount.json']],fixtures=fixtures,code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in[('wholechildrequestwrapper',0x2fdb62c,0x40),('requestpassesoptionstocreator',0x2fdba94,0x1a0),('originalcontextinitializationbeforeflagcopy',0x2fddd44,0x64),('InstantbaglookupforowningBuff',0x2aabadc,0x28),('InstantowningBuffhandlecopy',0x2aac018,0x80),('Hurt138writer',0x412ebf4,12),('ordinarysuppressioncaller',0x2fda12c,0xe0)]],contract=dict(request='Selected33consumer requestsbothchildrenwithW5=1. Whole2FDB62C serializesW5asoptionsbyte11;2FDBA94passessameoptions to2FDDCC8.',creation='CreatorcallsBuffInit4B37EA8=36AD638 at2FDDD80 BEFORE2FDDD90/94copiesoptions11toBuff134. Fixtureexecutesoriginalpostinitializationfieldcopy; objectallocator/wholeInit isnotresultstubbedorclaimedexecuted.',payload='OriginalInstantsetupqueriesActionContext1D0 opaqueBuffkey49B0C48 intostack20; fixtureexplicitlyadmitsreturnedowningchildBuffhandle,executesactual2AAC018..copytoSSF168. Hurtbuilder412EBF4..FC0 readsSSF168→Buff134→Hurt138 unchanged.',suppression='Originalpre-shield2FDA12C skips33dispatchwheneverHurt138nonzero. BothDoomsdayrootsproducezerochildrequestsforW5=1-derivedHurt138=1,despiteinheritedselector0. W5=0positivecontrolpermitsrequests;thisisaflaggate,notachildIDexception.',admission='SelectednormalnewchildcontextandInstantowningBuffbagbinding,nolateroptionalflagmutator. 36ABD48..36AC0AC isonlyaboundedadmissionprefix,notwholefunction; itdoesnotestablishno-later-writer. Selectednooptionalflagmutatorremainsanexplicitadmission.'),limits=['Allocation,wholecontextInit,Actionbagpublication andfullBuffadmission/startup arenotjointlyexecutedbythesefixtures. Existingnativecaller/startupreceipts remainnecessaryordinaryadmissions.','No universalflagimmutability,childdamage/HPresult,orcurrentnativeprocobservation.','No runtimeedits,newcollection,or oldproofupdates.'])
 assert rel[0x4bd9da8]==0x40ca9f0 and rel[0x4a58680]==0x2399cf0
 proof['code'].append(dict(name='positiveowningBuffActionbagpublication',rva='0x36ac3b4',length=0x58,sha256=sha(data(0x36ac3b4,0x58)),bytesHex=data(0x36ac3b4,0x58).hex(),assembly=dis(0x36ac3b4,0x58)))
 proof['contract']['owningBagPublisher']='36AC3B4..408 readsBuff28Action→Action1D0bag;4A58680 constructsownBuffhandlefromthisBuffX19;4BD9DA8=40CA9F0publishesunderkey49B0C48. OriginalInstant2AABADC..B04 queriessameActionbag/key. Publisherispositivesourcejoin,notwholemap/servicefixture; itsreturnedhandleisexplicitfixtureseam.'
 out=ROOT/'public/reference/native-equipment/doomsday-recursion.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
