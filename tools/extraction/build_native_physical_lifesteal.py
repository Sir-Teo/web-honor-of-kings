#!/usr/bin/env python3
"""Original physical lifesteal consumer and ordinary integer HP store. Offline only."""
from pathlib import Path
import json,hashlib,struct
ROOT=Path(__file__).resolve().parents[2];base=ROOT/'tools/extraction/build_native_critical_hit.py';source=base.read_text();ns={'__file__':str(base),'__name__':'lifesteal_fixture_setup'}
exec(compile(source[:source.index("if __name__=='__main__':")],str(base),'exec'),ns)
VM,data,dis,rel,REF,manifest=[ns[k]for k in ['VM','data','dis','rel','REF','manifest']]
from unicorn.arm64_const import *
sha=lambda b:hashlib.sha256(b).hexdigest();encode=lambda n:((n>>19)|(n<<13))&0xffffffff
P=0x200000;O=0x201000;VT=0x202000;SRC=0x203000;DST=0x204000;CTRL=0x205000;VALUE=0x206000;CFG=0x207000

def install_recovery_service(v):
 # Original healing service, neutral property35/43 and equal self recipient.
 for a,n in [(0x22b63d0,0xa4),(0x22b57ec,0x148),(0x22b5934,0x3b4),(0x22b5ce8,0x1b8),(0x22b6474,0x158),(0x3ae61d0,0x28),(0x3ae61e8,12),(0x22b67b0,12),(0x22b6774,0x3c)]:v.code(a,n)
 for a,b in {0x4a49608:0x22b63d0,0x4a495a8:0x22b57ec,0x4a495b8:0x22b5934,0x4a495d8:0x22b5ce8,0x4a49618:0x22b6474,0x49044a8:0x3ae61e8,0x4b89380:0x3ae61d0,0x4a49650:0x22b6774}.items():v.slot(a,b)
 v.q(0x20f010,0x4904498);v.q(0x20f030,0x22b67b0)
 v.q(VALUE+0x7b0,0x21b000);v.q(VALUE+0x930,0x21c000);v.w(0x21b060,encode(10000));v.w(0x21c060,encode(10000))
 v.q(0x20e600,0x21d000);v.q(0x20e200+0x400,0x20e600)
 v.stub(0x4b370f8,lambda m:m.reg(UC_ARM64_REG_X0,0x21d000))
 # The frontend owner comparison sees the same actor/camp; its virtual60 is
 # an explicit pointer endpoint, not a heal-result producer.
 v.q(0x20e200+0x2b0,0x20e700);v.q(0x20e700,0x20e800);v.stub(0x20e860,lambda m:m.reg(UC_ARM64_REG_X0,0x20e900));v.q(0x20e900,0x20ea00)
 v.q(DST+0x200,0x20eb00);v.q(0x20eb88,0x20ec00)
 v.stub(0x4a4e9c8,lambda m:m.reg(UC_ARM64_REG_W0,0));v.stub(0x4a40f10,lambda m:m.reg(UC_ARM64_REG_X0,0x20f000))

def consumer_fixture(stageDamage=333,rate9=2000,coefficient118=10000,selector12c=0,coefficient11c=0,allVamp47=0,value25=0,targetKind=0,sourceInhibit308=0,sourceValid=True):
 v=VM()
 for a,n in [(0x2fe9470,0xccc),(0x2fe8784,0x68),(0x2fe87f0,0x30),(0x2fe6b98,0x3c),(0x2fcc1cc,0x48),(0x2fd185c,16),(0x40d46cc,12),(0x2ed6af8,8)]:v.code(a,n)
 for a,b in {0x4aecbb0:0x2fe8784,0x4aecbc0:0x2fe87f0,0x4aeb690:0x2fcc1cc,0x4aebcb8:0x2fd185c,0x4bdadb0:0x40d46cc,0x4adf698:0x2ed6af8}.items():v.slot(a,b)
 v.q(O,VT);v.q(O+0x10,DST);v.w(O+0x18,7);v.q(O+0x48,CFG);v.q(VT+0xc0,0x2fe9470)
 v.u.mem_write(CFG,table208);v.q(P+0x40,SRC if sourceValid else 0);v.w(P+0x48,5);v.q(P+0x58,DST);v.w(P+0x60,7);v.w(DST+0xc,7);v.w(DST+0x58,targetKind);v.w(DST+8,10)
 v.w(SRC+0xc,5);v.w(SRC+8,10);v.w(SRC+0x58,0);v.q(SRC+0x158,CTRL);v.w(SRC+0x160,8);v.w(CTRL+0xc,8);v.w(CTRL+0x50,4);v.w(CTRL+0x308,sourceInhibit308)
 v.q(SRC+0x188,VALUE);v.w(SRC+0x190,13);v.w(VALUE+0xc,13);v.q(VALUE+0x10,SRC);v.w(VALUE+0xb8,encode(1000))
 v.q(SRC+0x200,0x208000);v.q(0x208088,0x209000);v.w(0x20800c,6);v.w(SRC+0x208,6);v.w(0x208090,9);v.w(0x20900c,9)
 # Normal physical source snapshots, config soul level1, neutral secondary terms.
 for o,n in [(0xfc,0),(0x70,1),(0xb8,rate9),(0xc4,allVamp47),(0xc8,value25),(0x118,coefficient118),(0x11c,coefficient11c),(0x12c,selector12c)]:v.w(P+o,n)
 # Positive target SkillComponent, source's redirect component present butfalse.
 v.q(DST+0x170,0x20a000);v.w(DST+0x178,10);v.w(0x20a00c,10)
 v.q(0x49b0f28,0x21a000);v.q(SRC+0x170,0x20b000);v.w(0x20b044,8);v.q(0x20b028,0x20c000);v.q(0x20c0a8,0x20d000);v.w(0x20c0b0,11);v.w(0x20d00c,11)
 # Event publisher root, controller/amount endpoint records original requests.
 v.q(0x49afff0,0x20e000);v.q(0x20e000,0x20e100);v.q(0x20e100,0x20e200);v.q(0x20e5e8,0x20e300)
 v.q(0x49affe0,0x20e400);v.q(0x20e400,0)
 def lookup(m):m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X2),bytes(24));m.reg(UC_ARM64_REG_W0,0)
 requests=[]
 def heal(m):
  requests.append(dict(controller=hex(m.u.reg_read(UC_ARM64_REG_X0)),amount=ns['S32'](m.u.reg_read(UC_ARM64_REG_W1)),type=m.u.reg_read(UC_ARM64_REG_W2)))
  m.reg(UC_ARM64_REG_W0,0)
 v.stub(0x4a93330,lookup);v.stub(0x4b5b810,lambda m:None);v.stub(0x4b5b820,lambda m:None);v.stub(0x4b2ad30,heal)
 install_recovery_service(v)
 v.w(0x21e000,stageDamage);v.reg(UC_ARM64_REG_X25,P+0x58);v.reg(UC_ARM64_REG_X23,O);v.reg(UC_ARM64_REG_X20,P);v.reg(UC_ARM64_REG_X27,0x21e000);v.reg(UC_ARM64_REG_W2,stageDamage)
 v.start(0x2fe6b98,0x2fe6bd4)
 return dict(input=dict(stageDamage=stageDamage,rate9=rate9,coefficient118=coefficient118,selector12c=selector12c,coefficient11c=coefficient11c,allVamp47=allVamp47,value25=value25,targetKind=targetKind,sourceInhibit308=sourceInhibit308,sourceValid=sourceValid),requests=requests,externalCalls=v.calls,sourceHpUnchanged=v.read(VALUE+0xb8)==encode(1000))

def hp_fixture(currentHP,maximumHP,amount,state=4,positiveInhibit32c=0):
 v=VM()
 for a,n in [(0x35962b8,0xa0),(0x358af54,16),(0x2fcc214,0xf4),(0x2fcc1cc,0x48),(0x2fd185c,16),(0x2fcc5c4,0x1fc),(0x2fd186c,0xc4),(0x2fd1aec,0x1c),(0x40d46cc,12)]:v.code(a,n)
 for a,b in {0x4b2a3f0:0x358af54,0x4aeb690:0x2fcc1cc,0x4aebcb8:0x2fd185c,0x4aeb6a0:0x2fcc214,0x4aeb6e0:0x2fcc5c4,0x4aebcc8:0x2fd186c,0x4bdadb0:0x40d46cc}.items():v.slot(a,b)
 v.w(CTRL+0x50,state);v.q(CTRL+0x10,SRC);v.w(CTRL+0xc,8);v.w(CTRL+0x32c,positiveInhibit32c);v.q(SRC+0x158,CTRL);v.w(SRC+0x160,8);v.q(SRC+0x188,VALUE);v.q(VALUE+0x10,SRC);v.w(VALUE+0xb8,encode(currentHP));v.q(0x49affe0,0x20e000);v.q(0x20e000,0)
 v.stub(0x4aeb6c0,lambda m:m.reg(UC_ARM64_REG_W0,maximumHP));v.stub(0x4a4e9c0,lambda m:None)
 v.reg(UC_ARM64_REG_X0,CTRL);v.reg(UC_ARM64_REG_W1,amount);v.reg(UC_ARM64_REG_W2,5)
 # Either rejected through originalreturn or reaches exactpost-store instruction.
 v.ensure(0x100000,4)
 stored=[False]
 def stop_on_store(u,a,n,_):
  if a==0x2fd1930:stored[0]=True;u.emu_stop()
 v.u.hook_add(ns['UC_HOOK_CODE'],stop_on_store)
 v.start(0x35962b8)
 raw=v.read(VALUE+0xb8)&0xffffffff;hp=ns['S32'](((raw>>13)|(raw<<19))&0xffffffff)
 return dict(input=dict(currentHP=currentHP,maximumHP=maximumHP,amount=amount,state=state,positiveInhibit32c=positiveInhibit32c),storedHP=hp,nativeStoreReached=stored[0],stop='after nativeHPstore'if stored[0] else'originalrejection/nochange',externalCalls=v.calls)

if __name__=='__main__':
 tablePath=REF/'volume-0/2903ea52db98459f.bin';raw=tablePath.read_bytes();assert sha(raw)=='a8a45fc80e59b29556f283476167f9720c53b2099d866610efd301c721d7d3bf';table208=raw[152:240];assert table208[0x4a]==1 and struct.unpack_from('<i',table208,0x4c)[0]==1000
 fixtures=[consumer_fixture(**kw)for kw in [{},{'coefficient118':3000},{'selector12c':1},{'selector12c':2},{'selector12c':2,'coefficient11c':10000},{'rate9':0},{'rate9':-1000},{'stageDamage':0},{'stageDamage':333,'rate9':1234,'coefficient118':3000},{'allVamp47':1000},{'value25':80},{'targetKind':1},{'targetKind':2},{'sourceValid':False},{'sourceInhibit308':1},{'stageDamage':2147483647,'rate9':10000}]]
 hp=[hp_fixture(*args)for args in [(1000,2000,66),(1990,2000,66),(1000,2000,66,1),(1000,2000,66,24),(1000,2000,66,28),(1000,2000,66,4,1),(1000,2000,0),(2147483647,2147483647,1),(1000,2000,-66),(1000,2000,-66,28),(1000,2000,-66,1)]]
 assert [[r['amount']for r in f['requests']]for f in fixtures]==[[66],[19],[66],[],[66],[],[],[],[12],[99],[233],[66],[],[],[0],[]]
 assert [f['storedHP']for f in hp]==[1066,2000,1000,1000,1000,1000,1000,0,934,934,1000]
 links={0x4773200:0x2fea13c,0x4aecc20:0x2fe9470,0x4aecbb0:0x2fe8784,0x4aecbc0:0x2fe87f0,0x4a49608:0x22b63d0,0x4a495a8:0x22b57ec,0x4a495b8:0x22b5934,0x4a495d8:0x22b5ce8,0x4a49618:0x22b6474,0x49044a8:0x3ae61e8,0x4b89380:0x3ae61d0,0x49c7a38:0x22b67b0,0x4a49650:0x22b6774,0x4adf698:0x2ed6af8,0x4adf6a8:0x2ed6b00,0x4b2ad30:0x35962b8,0x4b2a3f0:0x358af54,0x4aeb690:0x2fcc1cc,0x4aebcb8:0x2fd185c,0x4aeb6a0:0x2fcc214,0x4aeb6e0:0x2fcc5c4,0x4aebcc8:0x2fd186c,0x4bdadb0:0x40d46cc,0x4aec240:0x2fda0a4,0x4ab8950:0x2b36148,0x4ab8960:0x2b36434,0x4ab87a0:0x2b32798}
 assert all(rel[a]==b for a,b in links.items())
 ranges=[('whole lifesteal consumer including live/snapshot alternatives',0x2fe9470,0xccc),('physical keyed contribution calculator',0x2fe8784,0x68),('configured healing minimum ratio',0x2fe87f0,0x30),('targetkind guard and lifesteal stagecall',0x2fe6b98,0x3c),('armor then per-hurt hooks',0x2fe6658,0x88),('source repeat/fade stages before shield/lifesteal',0x2fda12c,0x88),('ordinary shield route from buffdamage dispatcher',0x2fda280,0x78),('physicalshield dispatch',0x2b36148,0x10c),('kind3 shield consumer caller',0x2b36434,0x144),('lifesteal then protectionfold then later stages',0x2fe6bd4,0x3c),('later currentHP overkill bound',0x2fe6e10,0xe4),('actual targetHPapply',0x2fe71e8,0x90),('healing service source initializer callback selection',0x22b5550,0x140),('whole healing service wrapper',0x22b63d0,0xa4),('ordinary healing modifier composition',0x22b57ec,0x148),('encoded property35/43 modifier reader',0x22b5934,0x3b4),('selfsame recipient skips cross-actor property37',0x22b5ce8,0x1b8),('serioushurt event59 reduction',0x22b6474,0x158),('functor wrapper and argument shuffle',0x3ae61d0,0x24),('selected additive healing calculator',0x22b6774,0x48),('source heal redirect predicate/accumulator',0x2ed6af8,0x3c),('ordinary controller heal',0x35962b8,0xa0),('positiveheal rejects state28',0x358af54,16),('ordinary currentHP getter',0x2fcc1cc,0x48),('ordinary HP setter permission and delegation',0x2fcc214,0xf4),('positiveHP permission eventEB',0x2fcc5c4,0x1fc),('HP clamp and exact encodedstore',0x2fd186c,0xc4)]
 deps=[]
 for folder,name in [('native-combat','critical-hit.json'),('native-combat','mitigation.json'),('native-combat','hero-regeneration-rows-setter.json'),('native-combat','hurt-hp-units.json'),('native-combat','angela-s3-shield-depletion.json')]:
  f=ROOT/'public/reference'/folder/name;deps.append(dict(url='/reference/'+folder+'/'+name,sha256=sha(f.read_bytes())))
 proof=dict(schemaVersion=1,authority='Original native physical lifesteal consumer, selected original healing-service arithmetic and ordinary HP store chain executed on host; explicit synthetic inputs and external producer endpoints. No target calls.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=deps,battleParameterSource=dict(tableId=208,key=tablePath.stem,sha256=sha(raw),rowOffset=152,rowSha256=sha(table208),physicalValueM=10,physicalValueN=70,hemophagiaUseTherapicFormulaByte4a=1,recoveryUseMultiplicationByte49=0,recoveryRateMin4c=1000),originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in ranges],consumerFixtures=fixtures,hpFixtures=hp,contract=dict(stage='Shared2FE6B98..BCC rejects targetActorType2 and invokes HurtvirtualC0→2FE9470 with currentdamagestage count. It is after critical/armor, ordinary per-hurt repeat/fade and shield absorption; it precedes protectionfold2FE6BE8, later damage redistribution/overkillbounds and actual targetHPapply2FE7270.',shieldJoin='2FE6AFC→2FDA0A4→2FDA2E8/4AB8950=2B36148→2B36240/4AB8960=2B36434→2B3651C/4AB87A0=2B32798 withkind3. This is the same shield consumer bound by Angela shielddepletion proof, not an inferred post-HP healbasis.',amount='Physicalrate=wrap32(HurtB8+HurtC4+optional value25contribution). Withvalue25=0 andC4=0 this isProperty9 snapshot. Two separately truncated low32 products:nominal=trunc(wrap32(trunc(wrap32(stageDamage*rate)/10000)*selectedCoefficient)/10000). SelectorHurt12C>1 selects11C, else118; secondary event10B contribution uses120/124 and iszero infixtures.',keyed='PhysicalC8=Property25; ifnonzero,2FE8784 adds trunc(wrap32(C8*10000)/wrap32(C8+sourceLevel*M+N)) withpositivedenominator. Nonzero C4=ALLVAMP47 is retained as a positivecontrol; normal runtime admission keepsbothzero.',services='Config4A=1 executes22B63D0→22B57EC→originalneutralProperty35/43 reader22B5934 andselfsame-recipient22B5CE8; functor4904498+10→3AE61D0→selectedcallback22B6774 performs actualneutral additive arithmetic. Original22B6474 withabsentevent59 returnsserioushurt0;2FE87F0 then applies max(trunc(wrap32(nominal*1000)/10000),adjusted). No healing amount/result stub replaces these stages.',serviceCalculator='Initializer22B5550 reads selectedtable208byte49=0 andselects49C7A38→22B67B0→22B6774. Factorwrap32(10000+modifier0-modifier1+modifier2); nominal signed32 extends64, multiplicationwraps64 and unsignedreciprocal division executes. The neutral nonnegative domain preservesnominal exactly.',request='Onlypositive finalcomputedheal reaches ordinarydirectrequest branch; sourcecontroller308>0 changes itto0 before4B2AD30(type5). Invalid source or Organ target skips. SourceSkillComponent redirectbyte50 mustbefalse;true selects2ED6B00 accumulatorinstead.',hp='35962B8 rejectsstate1/24 foranydelta andpositivehealinstate28. Otherwise desiredHP=wrap32(currentHP+amount), type5 forwardedto2FCC214. Positivepermission requiresadmitted eventEB/no source32Cblock; normalnolinkeddelegate path enters2FD186C, clamps0..maximum andstoresROR19. Negative directcontrollerdelta can reduceHP, butordinarylifestealconsumer doesnotemitnegative requests.',selectorScope='Selector12C is explicitfixtureinput. Source payloadproducer exists, but originating hero execution194 producer/meaning isunresolved; neutral browser selector0 isproductpolicy, notuniversalnativehero default.'),fixtureExecution=dict(actual=['wholeoriginal2FE9470 viaactualtargetkindguard','original physicalvalue25 helper, arithmetic/coefficient selection andhealingminratio','original healingservice composition, encodedneutral35/43modifierreader, self37skip, additivefunctor andserioushurt absence','separate original35962B8→2FCC214→2FCC5C4→2FD186C through exactHPstore, ororiginal rejection/unchangedreturn'],externalEndpoints=['Event10B/101/59 absent; notification publishers inert','Serviceholder/ordinary configuration pointer supplied; global property35 overrideflag251false','Frontendcamp service pointer supplied; source/recipient selfhandleequal','Consumer controllerheal endpoint records requests, doesnot applyHP; separateHPfixtures execute actualstore chain','MaximumHP supplied integer; HPdebug callbacks inert; no linkeddelegate orsetterpublicationcallbacks'],targetCalls=0),admissions=['Accepted ordinary physicalpacket, valid source/target and unchanged normalHurtComponent; sourcecontroller2B4zero selects snapshotroute.','ActualsuppliedProperty9snapshot; optionalProperty25/ALLVAMP47/event10Bterms neutral exceptnamedpositivecontrols.','Selected sourcedefaulttherapicconfiguration, neutral35/43modifiers, selfsame recipient37branch, no serioushurt/hook/redirect contribution.','Supplied12Cselector andcoefficients; no actualcurrenthero executioncontext observed.'],limits=['No full native combat/HP parity, active hit observation, native source snapshot timing orall-mode receiver installation.','Consumer requests andHPstorefixtures are separate compositions; sourcehealing precedes targetHPcommit in retained source, but entiretwo-actor pipeline notjointlyemulated.','Sourcepacket118/11C producer rows andoriginating12Cselector require separateproof; do not infer eligibility merely fromskill/basiclabel.','Live-stat sourcecontroller2B4 route, keyedbuff/additionalhooks andredirect accumulatorlifecycle remainexcluded.','HPfixtures stop afteractualencodedstore beforefurther publication callbacks; no subscriber orreentrant sideeffects claimed.'])
 out=ROOT/'public/reference/native-combat/physical-lifesteal.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),consumerFixtures=len(fixtures),hpFixtures=len(hp))))
