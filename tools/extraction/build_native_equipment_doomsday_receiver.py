#!/usr/bin/env python3
"""Original Doomsday organ filter and omitted SkillFuncInstant defaults."""
from pathlib import Path
import ast,json,struct,hashlib,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
p=ROOT/'tools/extraction/build_native_equipment_resistance_program.py';env={'__file__':str(p),'__name__':'doom_filter_setup'};exec(compile(p.read_text().split("\nif __name__=='__main__':")[0],str(p),'exec'),env)
old=env['old'];data,dis,rel=env['data'],env['dis'],env['rel'];quads=env['quads'];header=env['header']
source=(ROOT/'tools/extraction/build_native_hou_yi_passive_gate.py').read_text();node=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');body=ast.get_source_segment(source,node)
body=body.replace('def fixture(layers,same=True,aggregate=False):','def organ_fixture(actorType):\n layers,same,aggregate=0,True,True')
body=body.replace('(0x300000,0x10000)','(0x300000,0x10000),(0x49af000,4096),(0x49b0000,4096),(0x3da1000,0x2000),(0x102b000,4096),(0x102d000,4096),(0x1f6b000,4096)')
body=body.replace('Q(c,t);',"u.mem_write(0x3da1fdc,data(0x3da1fdc,0x120));u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'))\n for a,b,_ in quads:u.mem_write(a,b)\n for r,v in [(UC_ARM64_REG_X0,t),(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)\n u.emu_start(0x3da1fdc,ret,count=10000)\n Q(c,t);")
body=body.replace('B(t+0x113,1);B(t+0x120,1);W(t+0xc0,169920);W(t+0xc4,5);W(t+0xc8,3)','')
body=body.replace('B(t+0x111,1);B(t+0x112,1);W(t+0xdc,-1);W(t+0xec,-1);W(t+0xf4,3)', 'B(t+0x10e,1);W(t+0xa8,1);B(c+0x2e,1);W(actor+0x58,actorType);W(actor+0x50,166)\n  Q(0x49b0448,0x207100);Q(0x207100,0x207200);Q(actor+0x158,0x208000);W(actor+0x160,7);W(0x20800c,7);Q(0x208658,0x209000);Q(actor+0xc8,0x209000);B(0x209172,1)')
body=body.replace("return {'preparedSelfAndCandidateSame':same", "return {'actorType':actorType,'preparedSelfAndCandidateSame':same")
g=dict(vars(old));g['quads']=quads;exec(compile(body,str(p),'exec'),g);organ_fixture=g['organ_fixture']
seed=ROOT/'tools/extraction/build_native_critical_hit.py';vm={'__file__':str(seed),'__name__':'doom_instant'};exec(compile(seed.read_text().split("\nif __name__=='__main__':")[0],str(seed),'exec'),vm)
from unicorn.arm64_const import *

def instant_fixture(row,explicitType=None):
 v=vm['VM']()
 for a,n in[(0x28dfaa4,12),(0x1f6beec,0x30),(0x28dfae8,0x88),(0x36ad990,0xcc)]:v.code(a,n)
 for a,b in[(0x49ff2c0,0x28dfae8)]:v.slot(a,b)
 v.ensure(0x1f6be8c,4);v.u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));template,context,raw,out=range(0x200000,0x204000,0x1000);v.u.mem_write(template,bytes([0xa5])*0x60);v.reg(UC_ARM64_REG_X0,template);v.start(0x28dfaa4)
 defaults=dict(vtableRva=hex(struct.unpack('<Q',v.u.mem_read(template,8))[0]),skillFuncType=v.read(template+0x48),effectParamIndex=v.read(template+0x4c));assert defaults==dict(vtableRva='0x46643c8',skillFuncType=0,effectParamIndex=-1)
 if explicitType is not None:v.w(template+0x48,explicitType)
 v.q(context+0xb0,raw);v.u.mem_write(raw,row);v.w(out,-777);v.stub(0x4a4e9c8,lambda m:None);v.reg(UC_ARM64_REG_X0,context);v.reg(UC_ARM64_REG_W1,v.read(template+0x48));v.reg(UC_ARM64_REG_X2,out);v.start(0x36ad990);ptr=v.u.reg_read(UC_ARM64_REG_X0)
 return dict(explicitType=explicitType,constructorDefaults=defaults,resolvedType=v.read(template+0x48),selectedFunctionIndex=v.read(out),selectedRecordOffset=None if not ptr else ptr-raw)

def receipts():
 result=[]
 for n in['skill-context-instant-template-descriptor','skill-context-instant-template-constructor-slot','skill-context-instant-template-placement-data','skill-context-instant-template-initialization']:
  p=REF/'android-runtime'/(n+'.bin');b=p.read_bytes();r=json.loads(Path(str(p)+'.json').read_bytes());assert sha(b)==r['sha256'];result.append(dict(name=n,receipt=r,bytesHex=b.hex()))
  if n.endswith('descriptor'):assert struct.unpack_from('<Q',b,0x150)[0]-0x72faec6000==0x28dfab0
  elif n.endswith('constructor-slot'):assert struct.unpack('<Q',b)[0]-0x72faec6000==0x28dfaa4
  elif n.endswith('placement-data'):assert struct.unpack_from('<Q',b)[0]-0x72faec6000==0x28dfae8
 return result

if __name__=='__main__':
 raw=(REF/'volume-0/945ab16ea6221ca0.bin').read_bytes();h=header(raw);assert len(raw)==287 and h['complete'];assert h['tracks'][0]['events'][0]['properties'][1]['propertyIndex']==12;assert all(h['tracks'][i]['conditions']==[dict(id=0,value=True)]for i in[1,2,3]);assert h['tracks'][3]['events'][0]['properties']==[]
 filters=[organ_fixture(t)for t in[0,1,2]];assert [f['selectedStagesResult']for f in filters]==[True,True,False]
 table=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(table)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052';decoded=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'];lookups=[];sources=[]
 for cid in[911261,911262]:
  i,r=next((i,r)for i,r in enumerate(decoded)if r['iCfgID']==cid);row=table[152+i*1048:152+(i+1)*1048];assert [f['nSkillFuncType']for f in r['astSkillFuncInfo_bytes']['elements']]==[0,-1,-1,-1];sources.append(dict(combineId=cid,rowIndex=i,byteOffset=152+i*1048,rowSha256=sha(row),rowBytesHex=row.hex()));a=instant_fixture(row);b=instant_fixture(row,1);assert (a['selectedFunctionIndex'],a['selectedRecordOffset'])==(0,0xb8) and (b['selectedFunctionIndex'],b['selectedRecordOffset'])==(-1,None);lookups.extend([dict(combineId=cid,**a),dict(combineId=cid,**b)])
 assert rel[0x4a9f210]==0x28dfaa4 and rel[0x49ff2c0]==0x28dfae8
 proof=dict(schemaVersion=1,authority='OriginalwholeFilterTargetTypeaggregate with actualtemplateconstructor; originalboundInstantplacementconstructor andwholeby-typefunctionlookup.',program=dict(key='945ab16ea6221ca0',sha256=sha(raw),bytesHex=raw.hex(),decodedHeader=h),sourceRows=sources,filterFixtures=filters,instantFixtures=lookups,templateConstructorReceipts=receipts(),constructorConstantReceipts=[dict(rva=hex(a),bytesHex=b.hex(),receipt=r)for a,b,r in quads],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in[('wholeFilterTargetTypeaggregate',0x2c55000,0x4000),('FilterTargetTypetemplatector',0x3da1fdc,0x120),('Instanttypedconstructorthunk',0x28dfaa4,24),('sharedplacementdispatch',0x1f6beec,0x30),('Instanttemplatector',0x28dfae8,0x88),('wholefunctionlookup',0x36ad990,0xcc),('Instantnegativeindexbytypeselection',0x2aabd78,0x54)]],contract=dict(filter='SourceFilterTargetType target1/bFilterOrgantrue; originalaggregate returns true forpreparedordinaryHero0/Monster1,falseforOrgan2. Tracks1/2/3requirecondition0true. Target1resolution/conditionpublicationremainoutercalleradmissions.',binding='Retainedtypedtemplatedescriptor+150→28DFAB0→slot4A9F210=28DFAA4→1F6BEECdispatchesslot49FF2C0=28DFAE8. OriginalplacementconstructorwritesVT46643C8 anddefaults48=0,4C=−1.',selection='OmittedInstanttrack3 usesconstructorSkillFuncType0/effectParamIndex−1; existingtypedfield48/4C setup selectsoriginalbytype36AD990. Bothchildrowscontainonlyphysical0index0,soselectrawrecord+B8. Explicitmagical1track1findsnoneanddoesnotselectanotherrow. No fallbackfrommissingmagicaltop hysicalisclaimed.',limits='Actualpreparedfilteractorrole1,AGEconditionpublication/frameorder,SSFcontextcopy/dispatch/childamount andHP remainseparate sourceproofs.'),fixtureContract=dict(actual=['actualFilterTargetTypector+wholeaggregate','actualboundInstantplacementctor','whole36AD990firstmatchingtypewithin4records'],endpoints=['Debug/referencebookkeepinginert','Filterpreparedvalidcandidate/selfactorhandles andnormaloptionalstate','InstantlookupreceivesexactsourceRows; no overrides','No nativecollectionor targetcalls'],targetCalls=0))
 out=ROOT/'public/reference/native-equipment/doomsday-receiver.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(filters)+len(lookups))))
