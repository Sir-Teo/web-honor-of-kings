#!/usr/bin/env python3
"""Original auxiliary row installation and null/default Doomsday packet fields."""
from pathlib import Path
import json,struct,hashlib
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];seed=ROOT/'tools/extraction/build_native_critical_hit.py';env={'__file__':str(seed)};exec(seed.read_text().split("if __name__=='__main__':")[0],env)
VM,data,dis,rel,REF,manifest=[env[k]for k in['VM','data','dis','rel','REF','manifest']];sha=lambda b:hashlib.sha256(b).hexdigest()
def fixture(coeffs,mode,stale):
 v=VM();C,B,A,H,S=range(0x200000,0x205000,0x1000);present=coeffs is not None
 v.code(0x412e984,0x50);v.code(0x412ec64,0xd0);v.q(C+0x168,B);v.q(B+0xd0,A if present else 0)
 for off,n in zip([4,8,12,16],coeffs or[0]*4):v.w(A+off,n)
 v.u.mem_write(A+0x16,bytes([mode]));v.q(S,0)
 for off in[0x118,0x11c,0x120,0x124,0x140]:v.w(H+off,stale)
 v.reg(UC_ARM64_REG_X19,H);v.reg(UC_ARM64_REG_X20,C);v.reg(UC_ARM64_REG_X25,S);v.start(0x412e984,0x412e9d4);v.start(0x412ec64,0x412ed34)
 actual=[v.read(H+o)for o in[0x118,0x11c,0x120,0x124]];actualmode=v.read(H+0x140);assert actual==(coeffs or[0]*4)and actualmode==(mode if present else 0)
 return dict(auxPresent=present,auxCoefficients=coeffs,auxMode=mode,stalePoolValue=stale,hurt118_11c_120_124=actual,hurt140=actualmode)
def install_miss():
 v=VM();B,D,T=range(0x200000,0x203000,0x1000);v.code(0x36ad694,0x1c);v.code(0x409cd58,0xb0);v.slot(0x4bd6258,0x409cd58);v.q(D+0x20,T);v.q(B+0xd0,0xabcdef);v.w(0x30ff2c,911262)
 v.reg(UC_ARM64_REG_X19,B);v.reg(UC_ARM64_REG_X21,D);v.reg(UC_ARM64_REG_X8,0x4bd6000);v.start(0x36ad694,0x36ad6b0);actual=struct.unpack('<Q',v.u.mem_read(B+0xd0,8))[0];assert actual==0
 return dict(combineId=911262,priorD0='0xabcdef',installedD0=actual,preparedLookupLayers='Both wrapper table layers absent: executes original409CD58 null result plus originalcopy. Exact nonempty table miss derives separately from exhaustive source row absence; no virtual search result stub.')
def cap_case(kind,amount,cap=80,skip=False):
 v=VM();O,H,A,M,R=range(0x200000,0x205000,0x1000);v.code(0x2fe6088,0x108);v.q(0x4b83a58,R);v.q(R,R+0x100);v.q(H+0x58,A);v.w(H+0x60,7);v.w(A+0xc,7);v.w(A+0x58,kind);v.w(H+0x150,cap);v.w(H+0x1c,128 if skip else 0);v.w(M,0)
 for r,n in[(UC_ARM64_REG_X0,O),(UC_ARM64_REG_X1,H),(UC_ARM64_REG_W2,amount),(UC_ARM64_REG_X3,M)]:v.reg(r,n)
 actual=v.start(0x2fe6088);expected=min(amount,cap)if kind==1 and not skip and cap>0 else amount;assert actual==expected
 return dict(targetKind=kind,amount=amount,hurt150=cap,skipBit7=skip,result=actual)
def factors(present,count):
 v=VM();C,B,A,R=range(0x200000,0x204000,0x1000);v.code(0x2be6098,0xa0);v.code(0x2be6144,0x104);v.q(C+0x168,B);v.w(C+0x170,7);v.w(B+0xc,7);v.q(B+0xd0,A if present else 0);v.q(B+0xb0,R);v.w(C+0x214,count);v.w(C+0x218,count)
 v.reg(UC_ARM64_REG_X0,C);duration=v.start(0x2be6098);v.reg(UC_ARM64_REG_X0,C);fade=v.start(0x2be6144);assert duration==fade==10000
 return dict(auxPresent=present,count=count,duration158=duration,fade154=fade)
def bypass_case(extra2,old):
 v=VM();C,H=0x200000,0x201000;v.code(0x412e7f8,0x38);v.code(0x2eacddc,0x1c);v.slot(0x4added8,0x2eacddc);v.w(C+0x108,extra2);v.w(H+0x1c,old)
 for r,n in[(UC_ARM64_REG_X19,H),(UC_ARM64_REG_X20,C),(UC_ARM64_REG_X23,0x4add000)]:v.reg(r,n)
 v.start(0x412e7f8,0x412e830);flag=bool(v.read(H+0x1c)&128);assert flag==bool(extra2&1)
 return dict(ssfExtra2=extra2,oldFlags=old,monsterCapBypassBit7=flag)

if __name__=='__main__':
 p=REF/'volume-0/2d0b780ddf900601.bin';raw=p.read_bytes();assert sha(raw)=='b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b';count=(len(raw)-152)//84;assert count==9795;rows=[]
 for cid in[911261,911262]:
  hits=[i for i in range(count)if struct.unpack_from('<I',raw,152+i*84)[0]==cid]
  assert len(hits)==(1 if cid==911261 else 0)
  for i in hits:
   b=raw[152+i*84:152+(i+1)*84];co=list(struct.unpack_from('<4i',b,4));assert co==[0]*4 and b[0x16]==0 and struct.unpack_from('<i',b,0x28)[0]==-1
   rows.append(dict(combineId=cid,rowIndex=i,byteOffset=152+i*84,rowSha256=sha(b),bytesHex=b.hex(),coefficients=co,criticalMode16=b[0x16],categoryOverride28=-1,kind1Cap1c=80,unjoinedField2c=10000,reductionMode15=b[0x15],reduction38=0,minimum3c=0))
 fixtures=[fixture(c,m,s)for c,m in[([0]*4,0), (None,0),([1,2,3,4],1)]for s in[0,0x12345678,-1]];installation=install_miss();caps=[cap_case(k,n,skip=s)for k in[0,1,2]for n in[7,80,140]for s in[False,True]];scales=[factors(p,n)for p in[False,True]for n in[1,3,10]];bypass=[bypass_case(e,f)for e in[0,1,2]for f in[0,-1]]
 combineRaw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();amountProof=json.loads((ROOT/'public/reference/native-equipment/doomsday-amount.json').read_bytes());extras=[]
 for selected in amountProof['source']['rows']:
  offset=selected['sourceByteOffset'];b=combineRaw[offset:offset+1048];assert sha(b)==selected['sha256'];values=list(struct.unpack_from('<4i',b,0x158));assert values==[0]*4 and struct.unpack_from('<i',b,0x5c)[0]==0;extras.append(dict(combineId=selected['combineId'],extraParams=values,rowFade5c=0))
 dep=[]
 for folder,name in[('native-combat','angela-s1-repeat'),('native-combat','critical-packet-modes'),('native-combat','physical-lifesteal'),('native-equipment','doomsday-amount')]:
  q=ROOT/'public/reference'/folder/(name+'.json')
  if not q.exists()and name=='angela-repeat-evidence':
   candidates=list((ROOT/'public/reference/native-combat').glob('*repeat*evidence*'));assert len(candidates)==1;q=candidates[0]
  assert q.exists(),q;dep.append(dict(path=str(q.relative_to(ROOT)),sha256=sha(q.read_bytes())))
 regions=[('Auxiliary row lookup returns null on missing layers',0x409cd58,0xb0),('CombineID lookup and copy toBuffD0',0x36ad638,0x78),('All four coefficient writes including null path',0x412e984,0x50),('Critical mode null/present selection and optional overrides',0x412ec64,0xd0),('Property38 snapshot intoHurtD8',0x412e4fc,0x34),('Mode0 critical fallback',0x2fe8d04,0x40),('Coefficient physical leech composition',0x2fe8784,0x68),('Packetcapdefaultcopy',0x412ed44,0xec),('Cap wholeconsumer',0x2fe6088,0x108),('Durationmultiplier',0x2be6098,0xa0),('Fadeordinaryzero bypass',0x2be6144,0x104),('SelectedrecordtoSSFcopy',0x2aabf5c,0x40),('Ordinaryphysicalbit7producer',0x412e7f8,0x38),('ExtraParam2reader',0x2eacddc,0x1c)]
 proof=dict(schemaVersion=1,authority='Exhaustive selected source table1259 row search and original packet-field windows; no target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=dep,selectedRecordExtras=extras,auxiliaryTable=dict(key=p.stem,sha256=sha(raw),headerBytes=152,rowStride=84,rows=count,selectedRows=rows,absentIds=[911262]),fixtures=fixtures,installationFixture=installation,capFixtures=caps,factorFixtures=scales,bypassFixtures=bypass,code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),assembly=dis(a,l))for n,a,l in regions],contract=dict(installation='36AD638 looks up exactcombineID throughDataMgr20 wrapper409CD58 then copies returned32-byte record toBuffD0. Exhaustive unchanged source table1259 has911261 butnot911262; source-equal ordinary table withnooverlays yieldsnull for911262. Overrides or replacement tables require independent admission.',defaults='Absent aux explicitly overwrites Hurt118/11C/120/124 with0, andHurt140 with0. These do not rely on new/zeroed pooled packet memory. Present911261 copies identicalzero coefficients/mode.',critical='Mode0 routes probability toProperty38 ratherthan basicrateProperty6. Neutral38/23/24/target11 yieldsnocrit under separatelyprovedordinaryreaction/keyedroutes; equipmentProperty6 alone doesnotaddchance. Mode0 itself isnotanunconditionalcriticaldisable.',lifesteal='Bothchildren havezero coefficients118/11C, so selected ordinaryProperty9physical-lifesteal term iszero. SeparateProperty47/additiveevents, servicehooks and forced/keyedpaths require existingneutraladmissions; no universalall-healingdisable.',bypass='Original176Bselectedrecordcopy2AABF5C mapsExtraParam2 recordA8 toSSF108; selectedchildphysicalrecordextra2=0. Original412E7F8 readsactual2EACDDC(index2) thenoverwritesHurt1Cbit7 withextra2&1, clearingstalevalue. Sixassertedbranchfixtures; optionalparameterrecordreplacement remainsoutsideadmission.',caps='911261aux1C80→Hurt150 capsamount80 onlyforrecipientActor58kind1withHurt1Cbit7clear. Hero0/organ2 do notuse150; Hurt14Cselected0disablesgenericcap. Nullaux911262writes1500. Originalconsumerfixtures coverkinds0/1/2 andskipbit. Sourcekindsemantics requireexistingActorRootenumadmission.',factors='Selectedaux15/38/3Callzero androw79+5C0: originalhelpersreturnduration158=fade154=10000 forpresentorabsentaux. These thenuseexistingstagedsigned32folds. Aux2C=10000 isretainedbutitsconsumernotyetjoined; no claimitinert.',category='911261aux28=-1 preservesorigin. Noaux911262 usesglobal4C01F48 branch: global−1 preservesorigin, otherwise0. Forordinaryorigin0bothbranchesproduce0; genericnonbasicoriginrequiresactualglobalvalue.'),limits=['No whole activation/recipient/armor/HP execution inthisproof.','Nonempty table lookup virtualimplementation notexecuted: absence isexhaustive authoritative source row fact composed with originallookup/installsemantics; sourceequaltable/nooverlays explicit.','Optional recipient critical mode overrides absent andsourcecontextdefault unchanged.','Aux2C10000consumer unresolved afterexactpacketbuilder/ordinaryamount/duration/fade ranges; cannotclaimgloballyinert.','No Game/runtime edits or newcapture.'])
 out=ROOT/'public/reference/native-equipment/doomsday-packets.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures)+1+len(caps)+len(scales)+len(bypass))))
