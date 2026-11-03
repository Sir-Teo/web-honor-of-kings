#!/usr/bin/env python3
"""Original Fortitude ADG input sampler and integer expression parser/evaluator."""
from pathlib import Path
import json,struct,hashlib,re,sys
ROOT=Path(__file__).resolve().parents[2]
seed=ROOT/'tools/extraction/build_native_equipment_fortitude_entry.py';ns={'__file__':str(seed),'__name__':'fortitude_adg_setup'}
exec(compile(seed.read_text().split("\nif __name__=='__main__':")[0],str(seed),'exec'),ns)
VM,data,dis,rel,REF=[ns[k]for k in['VM','data','dis','rel','REF']]
from unicorn.arm64_const import *
sha=lambda b:hashlib.sha256(b).hexdigest()
CAP=REF/'android-runtime/fortitude-adg-native-iyea5wd8/capture'
TABLES={'adg-input-jump':(0x10f8a79,12),'adg-input-value-jump':(0x10fa6d8,13),'adg-expression-lexer-jump':(0x10fb1ab,39),'adg-rpn-literal-jump':(0x10fb1d2,32),'adg-rpn-operator-jump':(0x10fb25e,32),'adg-integer-arithmetic-jump':(0x10fb258,6)}

def captured(name):
 p=CAP/(name+'.bin');r=json.loads(Path(str(p)+'.json').read_bytes());b=p.read_bytes();assert sha(b)==r['sha256'];assert len(b)==r['length'];assert r['pid']==3986 and int(r['address'],16)==0x76ff850000+TABLES[name][0];return b,r

def init():
 v=VM()
 ranges=[(0x22bee64,0x358),(0x35248f4,0x50c),(0x40d46cc,12),(0x3e25374,0x10d0),(0x39b1b98,0x2c4),(0x43403ac,0x570),(0x39b2370,0x154),(0x2399cf0,0x48)]
 for a,n in ranges:v.code(a,n)
 for slot,target in rel.items():
  if any(a<=target<a+n for a,n in ranges):v.slot(slot,target)
 for name,(a,n)in TABLES.items():
  b,_=captured(name);assert len(b)==n;v.ensure(a,n);v.u.mem_write(a,b)
 v.ensure(0x4d90d98,0x1000);v.q(0x4bfef00,0x208000);v.w(0x208000,0x100000)
 def endpoint(a,fn):v.ensure(a,4);v.u.mem_write(a,bytes.fromhex('c0035fd6'));v.stubs[a]=(hex(a),fn)
 def string(m,a):
  out=bytearray()
  for i in range(100):
   n=bytes(m.u.mem_read(a+i,1))[0]
   if n==0:return bytes(out)
   out.append(n)
  raise AssertionError('unterminated fixture string')
 def compare(m):
  a,b,n=[m.u.reg_read(r)for r in[UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2]]
  x=string(m,a)[:n];y=string(m,b)[:n];m.reg(UC_ARM64_REG_W0,(x>y)-(x<y))
 def strtol(m):
  a=m.u.reg_read(UC_ARM64_REG_X0);out=m.u.reg_read(UC_ARM64_REG_X1);assert m.u.reg_read(UC_ARM64_REG_W2)==10
  token=re.match(rb'[+-]?\d+',string(m,a));assert token;m.q(out,a+len(token[0]));m.reg(UC_ARM64_REG_X0,int(token[0])&0xffffffffffffffff)
 def strtof(m):
  a=m.u.reg_read(UC_ARM64_REG_X0);out=m.u.reg_read(UC_ARM64_REG_X1);token=re.match(rb'[+-]?(?:[0-9]*\.[0-9]+)',string(m,a));assert token;m.q(out,a+len(token[0]));m.reg(UC_ARM64_REG_S0,struct.unpack('<I',struct.pack('<f',float(token[0])))[0])
 endpoint(0x45469c0,compare);endpoint(0x4546650,strtol);endpoint(0x45466d0,strtof)
 return v

def input_fixture(level,hero=True):
 v=init();context,config,descriptor,graph,actor,value,hp=range(0x200000,0x207000,0x1000)
 v.q(context+0x10,config);v.w(config+0x94,1);v.reg(UC_ARM64_REG_X0,context);v.reg(UC_ARM64_REG_X1,descriptor);v.start(0x22bee64)
 assert v.read(descriptor)==1
 v.q(graph+0x10,actor);v.w(graph+0x18,7);v.w(actor+0xc,7);v.q(actor+0x188,value);v.w(actor+0x190,8);v.w(value+0xc,8)
 if hero:v.q(value+0x78,hp);v.w(value+0x80,9);v.w(hp+0xc,9);v.w(hp+0x28,((level&0xffffffff)>>19)|((level&0xffffffff)<<13))
 v.reg(UC_ARM64_REG_X0,graph);v.reg(UC_ARM64_REG_X1,descriptor);ok=v.start(0x35248f4)
 return dict(input=dict(actorHeroPropertyValid=hero,soulLevel=level,authoredInputKind=1,optionalReferenceFlags=0),descriptorKind=v.read(descriptor),success=ok,value=v.read(descriptor+4))

def expression_fixture(level,expression='600+((X-1)*600/14)',minimum=600,maximum=1200):
 v=init();obj,buf,bindings,name,xptr,expr,out=range(0x200000,0x207000,0x1000)
 v.q(obj,buf);v.w(obj+0x18,100);v.q(bindings,name);v.q(bindings+8,xptr);v.w(bindings+0x10,0);v.u.mem_write(name,b'X\0');v.w(xptr,level);v.u.mem_write(expr,expression.encode()+b'\0')
 v.reg(UC_ARM64_REG_X0,obj);v.reg(UC_ARM64_REG_X1,expr);v.reg(UC_ARM64_REG_X2,bindings);v.reg(UC_ARM64_REG_W3,1);compiled=v.start(0x3e25b68);assert compiled==0,(expression,compiled)
 count=v.read(obj+0x1c);instructions=bytes(v.u.mem_read(buf,count*16));assert 0<count<100
 v.reg(UC_ARM64_REG_X0,obj);v.reg(UC_ARM64_REG_X1,out);success=v.start(0x3e263e0);nominal=v.read(out)
 # Whole native node evaluator uses its expression at+70 and applies signed min/max.
 node=0x20a000;v.u.mem_write(node+0x70,bytes(v.u.mem_read(obj,0x38)));v.w(node+0xa0,0);v.w(node+0xa4,0);v.w(node+0xa8,minimum);v.w(node+0xac,maximum)
 v.reg(UC_ARM64_REG_X0,node);v.start(0x39b2370)
 return dict(input=dict(soulLevel=level,expression=expression,minimum=minimum,maximum=maximum),compileStatus=compiled,rpnHex=instructions.hex(),instructionCount=count,integerResultAccepted=bool(success),integerResult=nominal,nodeResult=v.read(node+0xb4),nodeValid=bool(bytes(v.u.mem_read(node+0xb0,1))[0]))

def capture_identity():
 sessionPath=ROOT/'artifacts/task-artifacts/fortitude-native-session.json';session=json.loads(sessionPath.read_bytes());assert session['appPID']==3986 and session['nativeBase']=='0x76ff850000';assert session['nativeOnDiskSha256']==ns['ns']['manifest']['sourceSha256'];assert session['cleanup']['emulatorExited']and session['cleanup']['ownedAvdRemoved']and session['cleanup']['sourceImageStatsUnchanged']
 used=[]
 for name in list(TABLES)+['original-adg-evaluator-code','original-dynamic-parameter-code','adg-variable-names','adg-primary-variable-name','adg-variable-name-strings']:
  p=CAP/(name+'.bin');b=p.read_bytes();r=json.loads(Path(str(p)+'.json').read_bytes());end=CAP/(name+'-end.bin');er=json.loads(Path(str(end)+'.json').read_bytes());assert sha(b)==r['sha256']==er['sha256'];assert end.read_bytes()==b;assert r['pid']==er['pid']==3986;stable=next(v for v in session['stableUsedReads']if v['name']==name);assert stable['stable']and stable['sha256']==sha(b)
  if name.startswith('original-'):
   code=next(v for v in session['codeIdentity']if v['name']==name);assert code['matchesRetainedExecutable']and b==data(int(code['rva'],16),len(b))
  used.append(dict(name=name,receipt=r,stableEndReceipt=er,bytesHex=b.hex()))
 names=(CAP/'adg-variable-names.bin').read_bytes();primary=json.loads((CAP/'adg-primary-variable-name.bin.json').read_bytes());assert struct.unpack_from('<Q',names)[0]&0x00ffffffffffffff==int(primary['address'],16);assert (CAP/'adg-primary-variable-name.bin').read_bytes()==b'X\0\0\0'
 return dict(sessionPath=str(sessionPath.relative_to(ROOT)),sessionSha256=sha(sessionPath.read_bytes()),sourceSha256=session['nativeOnDiskSha256'],appPID=3986,nativeBase=session['nativeBase'],codeIdentity=session['codeIdentity'],usedStableRanges=used,primaryVariable='X',primaryAliasSource='39B2658..26A0 duplicates the sole generated inputbinding under global4DA5048 nameX before compiling expression. Prepared fixture bindingX uses the authenticated native variable name.',cleanup=session['cleanup'])

if __name__=='__main__':
 logical='Prefab_Gear/Movement/1421E21';key=ns['key']('/RawAssets/Shared/'+logical+'.bytes');program=(REF/'volume-0'/(key+'.bin')).read_bytes();header=ns['header'](program);assert len(program)==342 and header['complete'];props={p['propertyIndex']:p for p in header['tracks'][0]['events'][0]['properties']};assert set(props)=={1,13,14,16,18,19,21};assert [struct.unpack('<i',bytes.fromhex(props[i]['rawHex'])[1:])[0]for i in[1,13,14,18]]==[1,600,1200,2];assert props[16]['lengthPrefixedUtf8Candidate']=='600+((X-1)*600/14)' and props[19]['lengthPrefixedUtf8Candidate']=='1421num1' and props[21]['rawHex']=='0001'
 inputs=[input_fixture(n)for n in[0,1,2,8,15,16]]+[input_fixture(8,False)];assert [x['value']for x in inputs]==[0,1,2,8,15,16,1]
 cases=[expression_fixture(n)for n in range(1,16)]+[expression_fixture(0),expression_fixture(16),expression_fixture(-1),expression_fixture(2,'600+((X-1)*600/14.0)')]
 expected=[600+(n-1)*600//14 for n in range(1,16)];assert [x['integerResult']for x in cases[:15]]==expected
 assert all(x['integerResultAccepted']and x['nodeValid']for x in cases[:-1]);assert [x['nodeResult']for x in cases[-4:-1]]==[600,1200,600];assert not cases[-1]['integerResultAccepted']
 receipts=[]
 for name,(rva,n)in TABLES.items():
  b,r=captured(name);end=CAP/(name+'-end.bin')
  if end.exists():assert end.read_bytes()==b;er=json.loads(Path(str(end)+'.json').read_bytes());assert sha(b)==er['sha256']
  else:er=None
  receipts.append(dict(name=name,rva=hex(rva),receipt=r,stableEndReceipt=er,bytesHex=b.hex()))
 regions=[('wholeinputdescriptorproducer',0x22bee64,0x358),('wholeinputvaluesampler',0x35248f4,0x50c),('encodedSoulLevelgetter',0x40d46cc,12),('wholeexpressionparser/evaluator',0x3e25374,0x10d0),('originalpreparedcapacityinstructionappend',0x39b1b98,0x2c4),('typedarithmetichelpers',0x43403ac,0x570),('wholeparameternodeevaluate/clamp',0x39b2370,0x154)]
 proof=dict(schemaVersion=1,status='original-input1-soul-level-and-integer-expression',nativeImage=dict(sourceSha256=ns['ns']['manifest']['sourceSha256'],derivedSha256=ns['ns']['manifest']['derivedSha256']),captures=receipts,sourceProgram=dict(logicalPath=logical,key=key,sha256=sha(program),bytesHex=program.hex(),decodedHeader=header,fieldAdmission='Typed AddADGParamDuration property/config mapping, omitted targetId−1 initializer and Actor0 fallback belong to parent program proof; this artifact authenticates exact literals and executes prepared config94 inputkind1.'),inputFixtures=inputs,expressionFixtures=cases,expectedLevel1Through15=expected,code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions],contract=dict(input='Authoredconfig94 inputkind1 staysdescriptor1 through22BEE64 using initializedcapturedjump. Initializedsamplerjump1 selects3524998:graph10 actor188ValueProperty78HeroProperty+28 encodedSoulLevel via40D46CC; missing/invalidHeroProperty fallsback1. Graphowner/Actor0 equipment role is an explicit producer admission; inputkind1 is not targetId1.',expression='Originallexer/parser compiles sourceexpression and nativeRPN evaluator executes integer literals/references and native typed arithmetic. Integer division truncates towardzero. Typed result musttag1000 and fit signed32; floating result isrejected. Native nodeclamps successful signed32 result firsttomax thenmin.',result='Forlevels1..15,600+trunc((level−1)*600/14) yields assertedcurve600..1200; currentregisteredsourcegraph/ADGwriter mustsupply this samplerowner and expression. No constant600fallback is admitted.'),fixtureContract=dict(actual='Originalwholeinputbuilder,sampler,expressionparser,evaluator,typedoperators,nodeclamp. Capturedinitializedreadonly tables replace encryptedon-diskdata with authenticatedstablecurrenttables.',endpoints=['Cstrtol/strtof andstrncmp semantics with explicitfixtureASCII strings; no locale/exoticnumericinputs.','Instructionvector supplied capacity100 toavoidallocator; originalappend/clear runs. No nativeobjectallocator or targetcalls.','ExpressionbindingX explicitly references sampledSoulLevel; graphregistration andcontinuousrefresh remain separate proofs.','Nativeeventsubscriberlist empty; optionalreferenceflagszero.'],targetCalls=0),limits=['Full AGE graph admission, Actor0 ownerbinding, sourceitem/combine/program schema andADG→Buff138 writer lifecycle areseparate parent/sibling proofs.','Fresh tables authenticate their captured source revision; no universal future binary/table claim.','No Game/runtime edits, targetcalls, hooks or newcollection bythis builder.'])
 proof['captureIdentity']=capture_identity()
 out=ROOT/'public/reference/native-equipment/fortitude-adg-producer.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),inputFixtures=len(inputs),expressionFixtures=len(cases))))
