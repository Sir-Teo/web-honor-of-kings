#!/usr/bin/env python3
"""Bounded original healing modifier and target function89 addendum. Offline only."""
from pathlib import Path
import ast,json,hashlib,struct
ROOT=Path(__file__).resolve().parents[2]
BASE=ROOT/'tools/extraction/build_native_physical_lifesteal.py'
source=BASE.read_text(); env={'__file__':str(BASE),'__name__':'healing_reduction_setup'}
exec(compile(source[:source.rindex("if __name__=='__main__':")],str(BASE),'exec'),env)
sha=lambda b:hashlib.sha256(b).hexdigest()

def setup_reduction(v,percent35,percent43,flat35,flat43,event89,owner):
 for a,n in [(0x21b064,percent35),(0x21c064,percent43),(0x21b058,flat35),(0x21c058,flat43)]:v.w(a,((n&0xffffffff)>>19)|((n&0xffffffff)<<13))
 # Explicit resolved buff parameters; original event list traversal, generation
 # checks, function selection, addition and downstream arithmetic execute.
 v.q(0x21f000,0);v.w(0x21f008,2);v.w(0x21f00c,4);v.q(0x21f010,0x21f100);v.w(0x21f02c,len(event89))
 for i,n in enumerate(event89):
  context=0x21f200+i*0x80;handle=0x21f800+i*0x18
  v.q(0x21f100+i*0x18,handle);v.q(handle,context);v.w(handle+8,7);v.w(context+0xc,7);v.w(context+0x40,n)
 def lookup(m):
  out=m.u.reg_read(env['UC_ARM64_REG_X2']);manager=m.u.reg_read(env['UC_ARM64_REG_X0']);event=m.u.reg_read(env['UC_ARM64_REG_W1'])
  m.u.mem_write(out,bytes(24))
  if event==89 and manager==(0x20ec00 if owner=='target' else 0x209000) and event89:m.q(out,0x21f000);m.w(out+8,4)
  m.reg(env['UC_ARM64_REG_W0'],0)
 v.stub(0x4a93330,lookup)
 v.stub(0x4acb140,lambda m:None) # entry itself is the supplied context handle
 v.stub(0x4b37ef8,lambda m:m.reg(env['UC_ARM64_REG_W0'],0))
 v.stub(0x4b37f48,lambda m:m.reg(env['UC_ARM64_REG_W0'],m.read(m.u.reg_read(env['UC_ARM64_REG_X0'])+0x40)&0xffffffff))

# Reuse the exact retained whole-consumer harness without executing its generator.
node=next(x for x in ast.parse(source).body if isinstance(x,ast.FunctionDef)and x.name=='consumer_fixture')
text=ast.get_source_segment(source,node).replace('def consumer_fixture(', 'def reduction_fixture(percent35=0,percent43=0,flat35=0,flat43=0,event89=(),owner="target",')
text=text.replace(' install_recovery_service(v)',' install_recovery_service(v)\n setup_reduction(v,percent35,percent43,flat35,flat43,event89,owner)')
text=text.replace('return dict(input=dict(stageDamage=', 'return dict(modifiers=dict(percent35=percent35,percent43=percent43,flat35=flat35,flat43=flat43,event89=list(event89),event89Owner=owner),input=dict(stageDamage=')
env['setup_reduction']=setup_reduction
exec(compile(text,str(__file__),'exec'),env)

if __name__=='__main__':
 metadataPath=env['REF']/'recovered/global-metadata-o0.dat';metadata=metadataPath.read_bytes();assert sha(metadata)=='e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204'
 stringsOffset=struct.unpack_from('<I',metadata,24)[0];fieldsOffset=struct.unpack_from('<I',metadata,96)[0]
 enumNames={102290:'RES_SKILLFUNC_TYPE_CHANGEHEMOPHAGIA',102845:'RES_PROPERTY_RECOVERYGAINEFFECT',102847:'RES_PROPERTY_RECOVERYOTHEREFFECT',102853:'RES_PROPERTY_SERIOUSHURT',102856:'RES_PROPERTY_SERIOUSHURT_RESISTANCE'}
 for field,name in enumNames.items():
  nameOffset=struct.unpack_from('<I',metadata,fieldsOffset+12*field)[0]+stringsOffset
  assert metadata[nameOffset:metadata.index(0,nameOffset)].decode()==name
 table=env['REF']/'volume-0/2903ea52db98459f.bin';raw=table.read_bytes();assert sha(raw)=='a8a45fc80e59b29556f283476167f9720c53b2099d866610efd301c721d7d3bf'
 env['table208']=raw[152:240]
 cases=[{},dict(percent35=-3500),dict(percent43=3500),dict(percent35=-3500,percent43=3500),dict(percent43=-3500),dict(flat35=10,flat43=3),dict(event89=[3500]),dict(event89=[2000,1500]),dict(event89=[10000]),dict(event89=[15000]),dict(event89=[-3500]),dict(percent35=-3500,event89=[3500]),dict(event89=[3500],owner='source'),dict(percent35=-10000),dict(percent35=-15000),dict(event89=[2147483647,1]),dict(stageDamage=2147483647,rate9=10000)]
 fixtures=[env['reduction_fixture'](**kw)for kw in cases]
 amounts=[[r['amount']for r in f['requests']]for f in fixtures]
 assert amounts==[[66],[42],[42],[19],[89],[73],[42],[42],[6],[6],[89],[27],[66],[6],[6],[66],[]]
 links={0x4a49608:0x22b63d0,0x4a495a8:0x22b57ec,0x4a495b8:0x22b5934,0x4a495d8:0x22b5ce8,0x4a49618:0x22b6474,0x4a49650:0x22b6774,0x4aecbc0:0x2fe87f0}
 assert all(env['rel'][a]==b for a,b in links.items())
 ranges=[('ordinary35/43 composition',0x22b57ec,0x148),('encoded modifier reader',0x22b5934,0x3b4),('self versus cross-actor37 contribution',0x22b5ce8,0x1b8),('lifesteal service wrapper',0x22b63d0,0xa4),('target function89 iteration and sum',0x22b6474,0x158),('selected additive functor',0x22b6774,0x3c),('lifesteal normal service then target89 then minimum',0x2fe9cc0,0x80),('nominal minimum ratio helper',0x2fe87f0,0x30)]
 proof=dict(schemaVersion=1,authority='Retained original ARM64 whole lifesteal consumer and healing service with synthetic explicit modifiers and target function89 parameter endpoints; no target calls.',nativeImage=dict(sourceSha256=env['manifest']['sourceSha256'],derivedSha256=env['manifest']['derivedSha256']),dependencies=[dict(url='/reference/native-combat/physical-lifesteal.json',sha256=sha((ROOT/'public/reference/native-combat/physical-lifesteal.json').read_bytes()),role='Historical original whole-consumer fixture harness; event59 terminology corrected by this addendum.')],metadataNames=dict(sha256=sha(metadata),fields=[dict(fieldIndex=k,name=v)for k,v in enumNames.items()]),battleParameterSource=dict(key=table.stem,sha256=sha(raw),rowOffset=152,byte49=0,byte4a=1,minRatio4c=1000),originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(env['data'](a,n)),bytesHex=env['data'](a,n).hex(),assembly=env['dis'](a,n))for name,a,n in ranges],consumerFixtures=fixtures,contract=dict(names='Event0x59 is function89 CHANGEHEMOPHAGIA, not Property43 SERIOUSHURT. Property35 is RECOVERYGAINEFFECT,37 RECOVERYOTHEREFFECT,43 SERIOUSHURT,46 SERIOUSHURT_RESISTANCE. Historical lifesteal proof event59 serioushurt wording is superseded only for this name distinction.',modifier='For supplied nofunction/noHPscaled/noBounds inputs,22B5934 returns percent=decoded inner64 directly (including negatives), flat=wrap32(trunc(wrap32(inner54*inner60)/10000)+inner58). Flat35-flat43 is added after selected calculator; final signed result is floored0. Inner64 has no PropertyTotal nonnegative floor here.',calculator='Installed byte49=0: factor=wrap32(10000+percent35-percent43+extraPercent). Signed32 nominal and factor sign-extend, multiply wraps64; unsigned reciprocal division by10000 then low32 store. This is ordinary signed truncation only within admitted nonnegative product domain; negative/overflow controls execute original machine arithmetic.',target89='22B6474 iterates damaged target actor200→88 event89 contexts, validates generations, finds function89 and resolves parameter0 with overlay1/growth0, sums with wrap32 ADD. Source-only event89 does not affect this route.',downstream='After normal35/43 service, adjusted=trunc(wrap32(serviceHeal*wrap32(10000-target89Sum))/10000). Final=max(trunc(wrap32(nominal*table208minRatio)/10000),adjusted). Requests occur only for positive final computed heal; original source inhibition and HP semantics remain separate historical proof.',ordinary='percent35=-3500 gives42 from nominal66 (65%); same percent43=+3500 gives42. Both together give19 before minimum. Function89=3500 further scales42 to27; function89>=10000 retains minimum6 for nominal66.'),fixtureExecution=dict(actual=['whole original2FE9470 and actual targetkind dispatch','original22B57EC/22B5934 encoded modifier reads and additive22B6774','original22B6474 list traversal, generation validation, signed sum','original downstream low32 arithmetic, minimum and request eligibility'],externalEndpoints=['Explicit event89 manager/list membership, valid context handles and resolved function89 parameter0 values; no native effect entry/exit lifecycle claim','Function index0 and resolved parameter0 are input producer endpoints, not heal result stubs','Other event/hook routes absent; self-recipient37 contribution skipped by original code','Configuration owner pointer and Property35 special flag251=false; function/HPscaled/bounds modifiers neutral','HP endpoint records native requests only; separate previous proof executes HP store']),limits=['No Property46 resistance consumer or producer join established by reached service family; do not invent a resistance formula.','No function89 registration handler or equipment producer binding established here.','This does not establish which heals bypass or use the shared service, nor a generic regeneration reduction. Direct Property16/32 setter paths require their own callers.','Negative factors/overflow are explicit native boundary controls, not ordinary gameplay formula admissions.','No full native lifecycles, native timing, target captures or all-mode receiver claims.'])
 out=ROOT/'public/reference/native-combat/healing-reduction.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
