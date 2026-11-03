#!/usr/bin/env python3
"""Bounded original Doomsday selectors and source soul-level Param1 growth."""
from pathlib import Path
import ast,json,struct,hashlib
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest();s32=lambda n:(n+2**31)%2**32-2**31
ns={'__file__':str(ROOT/'tools/extraction/build_native_critical_hit.py')};exec((ROOT/'tools/extraction/build_native_critical_hit.py').read_text().split("if __name__=='__main__':")[0],ns)
VM,data,dis,rel,manifest=[ns[k]for k in ['VM','data','dis','rel','manifest']]
# Reuse only the existing pure fixture function, not its generator side effects.
p=ROOT/'tools/extraction/build_native_arthur_s1_combat.py';src=p.read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='percent_fixture');code=ast.get_source_segment(src,node)
code=code.replace('mode=1,flat=1):','mode=1,flat=1,hpTotal=0,hpBase=0):')
code=code.replace('(0x2fead04,0x40)]','(0x2fead04,0x40),(0x2fcc55c,0x68),(0x2c2e158,0x44)]')
code=code.replace('(0x2fe5000,0x1000),','(0x2fe5000,0x1000),(0x2fcc000,0x1000),(0x2c2e000,0x1000),')
code=code.replace('for a in[RET,ZERO,MAX,CUR,EXTRA]:','for a in[RET,ZERO,MAX,CUR,EXTRA,0x100050,0x100060]:')
code=code.replace('OWNER=0x200000;',"Q(0x4aeb6d0,0x2fcc55c);Q(0x4ac4b28,0x2c2e158);Q(0x4ac4b48,0x100050);Q(0x4ac4b38,0x100060)\n OWNER=0x200000;")
code=code.replace('Q(TARGET+0x188,PROP)','Q(TARGET+0x188,PROP);Q(PROP+0x210,0x204000)')
code=code.replace('if a in[ZERO,MAX,CUR,EXTRA]:','if a in[0x100050,0x100060]:uc.reg_write(UC_ARM64_REG_W0,(hpTotal if a==0x100050 else hpBase)&0xffffffff)\n  if a in[ZERO,MAX,CUR,EXTRA]:')
env=dict(globals(),ref=REF,raw=data,rels=rel);exec(code,env);amount=env['percent_fixture']
def trunc(a,b):return (-1 if(a<0)!=(b<0)else 1)*(abs(a)//abs(b))
def amount_case(selector,flat,total,base,current):
 r=amount(total,current,mode=selector,flat=flat,hpTotal=total,hpBase=base);expected=s32(trunc(flat*(s32(total-base)if selector==11 else 1),100 if selector==11 else 10000));assert r['rawBaseline']==expected,(r,expected)
 return dict(selector=selector,flat=flat,targetProperty5Total=total,targetProperty5Base=base,targetCurrentHp=current,extraMaximumHp=s32(total-base),amount=expected)
def growth_case(level,origin=0,cap=15,overlay=1,base=800000,growth=57143):
 v=VM()
 for a,n in [(0x2eaccdc,0x100),(0x2eacb94,0x64),(0x2eac5f0,0x560),(0x2eacb4c,0x48),(0x40d46cc,12),(0x36af850,0x34)]:v.code(a,n)
 for slot in [0x4addea0,0x4addeb0,0x4adde80,0x4adde90,0x4bdadb0]:v.slot(slot,rel[slot])
 # Refcount cleanup has no amount semantics. Selected native config cap is supplied explicitly.
 v.code(0x2d2d5f8,4);v.u.mem_write(0x2d2d5f8,bytes.fromhex('c0035fd6'));v.slot(0x4b38080,0x36af850);v.q(0x4b83a58,0x207000);v.q(0x207000,0x208000);v.q(0x208358,0x209000);v.q(0x209728,0x20a000);v.w(0x20a054,cap)
 C,A,B,R,V,L,E=range(0x200000,0x207000,0x1000)
 v.q(C+0x18,A);v.w(C+0x20,7);v.q(C+0x168,B);v.w(C+0x170,9);v.w(B+0xc,9);v.q(B+0xb0,R);v.w(B+0x70,overlay);v.u.mem_write(R+0x39b,b'\1');v.w(C+0x68+4,base);v.w(C+0xb4+4,growth)
 v.w(A+0xc,7);v.w(A+8,10);v.q(A+0x188,V);v.w(A+0x190,11);v.w(V+0xc,11);v.q(V+0x78,L);v.w(V+0x80,13);v.w(L+0xc,13);v.w(L+0x28,((level&0xffffffff)<<13|(level&0xffffffff)>>19)&0xffffffff)
 v.q(C+0x30,E);v.w(E+0xc8,origin)
 v.reg(UC_ARM64_REG_X0,C);v.reg(UC_ARM64_REG_W1,1);v.reg(UC_ARM64_REG_W2,1);result=v.start(0x2eaccdc)
 expected=s32(s32(base+s32((min(level,cap)-1)*growth))*overlay);assert result==expected,(level,origin,result,expected)
 return dict(sourceSoulLevel=level,originatingSlot=origin,selectedGrowthCap=cap,overlay=overlay,base=base,growth=growth,resolvedParam1=result,selector10Baseline=trunc(result,10000))
def base_case(level,extra,flat):
 v=VM()
 for a,n in [(0x2c2e19c,0x6c),(0x3b07d08,0x10),(0x2fcf204,0x50),(0x2fcf17c,0x88),(0x2c300fc,0xb0),(0x40d46cc,12)]:v.code(a,n)
 for slot in[0x4aebaf0,0x4aebb00,0x4ac4cc8,0x4bdadb0]:v.slot(slot,rel[slot])
 P,C,T,W,L=range(0x200000,0x205000,0x1000)
 def enc(a,n):v.w(a,((n&0xffffffff)<<13|(n&0xffffffff)>>19)&0xffffffff)
 for off,n in[(0x48,3000),(0x4c,2000000),(0x54,extra),(0x58,flat),(0x60,10000)]:enc(P+off,n)
 v.q(P+0xb8,C);v.q(P+0xa0,W);v.q(C,T);v.q(T+0x10,0x3b07d08);v.q(C+0x20,0x2fcf204);v.u.mem_write(C+0x68,b'\1');v.q(W+0x78,L);v.w(W+0x80,7);v.w(L+0xc,7);enc(L+0x28,level)
 v.reg(UC_ARM64_REG_X0,P);result=v.start(0x2c2e19c);expected=3000+200*(level-1);assert result==expected,(result,expected)
 return dict(level=level,rawBase48=3000,growth4c=2000000,extra54=extra,flat58=flat,property5Base=result)
if __name__=='__main__':
 battlePath=REF/'volume-0/2903ea52db98459f.bin';battle=battlePath.read_bytes();assert sha(battle)=='a8a45fc80e59b29556f283476167f9720c53b2099d866610efd301c721d7d3bf' and struct.unpack_from('<i',battle,152+0x54)[0]==15
 table=REF/'volume-0/d87f9dff4a929959.bin';raw=table.read_bytes();parsed=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo'];assert sha(raw)==parsed['sourceSha256'];rows=[]
 for cid in[911261,911262]:
  index=next(i for i,r in enumerate(parsed['rows'])if r['iCfgID']==cid);offset=152+1048*index;b=raw[offset:offset+1048];params=list(struct.unpack_from('<19i',b,0xc0));grow=list(struct.unpack_from('<19i',b,0x10c));assert params==([11,7]if cid==911261 else[10,800000])+[0]*17;assert grow==([0]*19 if cid==911261 else[0,57143]+[0]*17)
  assert struct.unpack_from('<i',b,0xb8)[0]==0 and b[0x39b]==(0 if cid==911261 else 1) and struct.unpack_from('<i',b,0x404)[0]==0 and struct.unpack_from('<i',b,0x3a4)[0]==0;rows.append(dict(combineId=cid,rowIndex=index,sourceByteOffset=offset,sha256=sha(b),functionType=0,parameters=params,growth=grow,growthType=b[0x39b],growthCap=struct.unpack_from('<i',b,0x404)[0]))
 fixtures=[amount_case(11,7,t,b,c)for t,b,c in[(1000,1000,1000),(1000,1000,1),(2000,1000,2000),(2000,1000,1),(1014,1000,999),(1015,1000,1),(999,1000,1),(0,1000,0),(2147483647,0,1),(-2147483648,1,1)]]
 fixtures +=[amount_case(10,n,1000,900,c)for n in[800000,857143,1600002,-800000,2147483647]for c in[1,999]]
 growths=[growth_case(l,o)for l in[1,2,8,15,16]for o in[0,3,16]]+[growth_case(3,overlay=2)]
 bases=[base_case(l,e,f)for l in[1,2,15]for e,f in[(0,0),(1000,500)]]
 receipts=[]
 for p in[REF/'recovered/arthur-s1-amount-numerator-jump.bin',REF/'android-runtime/skill-amount-outer-denominator-table.bin']:
  j=json.loads(p.with_suffix('.bin.json').read_bytes());b=p.read_bytes();assert sha(b)==j['sha256'];receipts.append(dict(receipt=j,rawHex=b.hex()))
 ranges=[('ordinary amount',0x2fea76c,0x220),('ordinary coefficient sum',0x2fea98c,0x378),('selector numerator and denominator',0x2ff164c,0x14c),('target extraHP',0x2fcc55c,0x68),('Total minus Base',0x2c2e158,0x44),('Base callback selection',0x2c2e19c,0x6c),('Param1 payload binding',0x412e624,0x18),('Param read',0x2eaccdc,0x100),('growth product',0x2eacb94,0x64),('growth source level',0x2eac5f0,0x560),('growth divisor',0x2eacb4c,0x48),('growth cap',0x36af850,0x34),('HP initializer function1',0x2fd0d6c,0x2c),('ordinary callback selection',0x2fcf204,0x50),('function1 Base currentlevel growth',0x2fcf17c,0x88),('provider adapter',0x3b07d08,0x10)]
 proof=dict(schemaVersion=1,authority='Original selected row bytes, retained selector tables and offline ARM64 ordinary amount/growth execution. No native calls.',nativeImage=manifest,source=dict(itemId=1126,rows=rows,growthCapSource=dict(tableId=208,key=battlePath.stem,sha256=sha(battle),selectedRowOffset=152,fieldOffset='0x54',cap=15)),amountFixtures=fixtures,growthFixtures=growths,baseFixtures=bases,captures=receipts,code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),assembly=dis(a,l))for n,a,l in ranges],contract=dict(selector11='truncSigned64(resolvedParam1 * wrap32(targetProperty5Total−targetProperty5Base+optionalOwnerDelegate)/100), low32 result. Selected Param1=7. CurrentHP getter is sampled by dispatcher but does not contribute to this selector.',selector10='Numerator1, denominator10000: truncSigned64(resolvedParam1/10000), low32 result. Target current/max HP do not contribute.',growth='Param1 reads growth=true; growthType1 takes source context18 actor soul-level viaValueComponent78 level28, capped by buff growth cap or installed config15. Originating slot C8 is irrelevant to this branch. Param1=wrap32(800000+wrap32(57143*(min(level,15)−1))) for neutral layer1; levels1/2/8/15 yield80/85/120/160 baseline.',baseQualification='Property5 initializer selectsfunction1. GetBase invokes active provider virtual10 withW2=0; ordinarydynamicCfg0 callback2FCF204 chooses2FCF17C and includes currentlevelgrowth but excludesextra54/flat58/percent64/final68. Asserted Base fixtures prove sameBase with added54/58. Nonzero dynamicCfg uses its own base lookup before the same growth branch; customproviders remain unadmitted.',bounds='No additional minimum/maximum in admitted ordinary coefficient/selector path. Negative diagnostic amounts remain negative here. Downstream damage floors, type filters, armor and recipient rules are separate.'),endpoints=['Prepared current/max HP getters, Property5 Total/Base endpoints; actual2FCC55C and2C2E158 execute, optionalownerF0 absent.','Growth source actor ordinary no specialminion remapping; valid sourceValueComponent/currentlevel handles, originalnativecapgetter reads source-bound selectedconfig15, original parameter/growth/overlay math executes.','Zero optional AD/AP/keyed/split terms; no whole packet activation or final HP commit.'],limits=['Nonzero dynamicCfg/customProperty5 providers and optional owner delegates remain qualified; no currentHP-percent surrogate.','No runtime edits or new native captures.'])
 out=ROOT/'public/reference/native-equipment/doomsday-amount.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),amountFixtures=len(fixtures),growthFixtures=len(growths))))
