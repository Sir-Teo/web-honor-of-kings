"""Original ordinary Hou Yi passive row/flat-AS/overlay stage; no target calls."""
import json,struct
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
def admit(oldLayers):
 from pathlib import Path
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2b2f000,4096),(0x4ab8000,4096),(0x2d2d000,4096),(0x4b37000,4096),(0x4aec000,4096),(0x10f9000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2b2f264,data(0x2b2f264,0xd74));u.mem_write(0x2d2d5f8,bytes.fromhex('c0035fd6'));u.mem_write(0x10f905e,Path('/Users/teodev/Developer/hok-reference/recovered/hou-yi-s2-slow/overlay-rule-jump-table.bin').read_bytes())
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));ret=0x100000;maximum=ret+16;get=ret+32;remove=ret+48;overlay=ret+64;grow=ret+80
 for a in[ret,maximum,get,remove,overlay,grow]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 manager=0x200000;handle=0x201000;incoming=0x202000;row=0x203000;buff=0x204000;oldhandle=0x205000;old=0x206000
 for a,v in[(0x4b37d18,maximum),(0x4aec1e0,get),(0x4aec160,remove),(0x4b37d38,overlay),(0x4ab8500,0x2b2fee0),(0x4b37d28,grow),(manager+0x10,buff),(handle,incoming),(incoming+0xb0,row),(oldhandle,old if oldLayers else 0)]:Q(a,v)
 W(incoming+0x10,169920);B(row+0x57,4);W(oldhandle+8,7);W(old+0xc,7);W(old+0x70,oldLayers);W(old+0x10,169920);events=[]
 def hook(c,a,n,d):
  if a==maximum:c.reg_write(UC_ARM64_REG_W0,3)
  elif a==grow:c.reg_write(UC_ARM64_REG_W0,0)
  elif a==get:c.reg_write(UC_ARM64_REG_X0,oldhandle)
  elif a==remove:
   sp=c.reg_read(UC_ARM64_REG_SP);events.append({'operation':'remove','combineId':c.reg_read(UC_ARM64_REG_W1),'removeLayers':c.reg_read(UC_ARM64_REG_W5),'flag6':c.reg_read(UC_ARM64_REG_W6),'stackStopBypass':bytes(c.mem_read(sp,1))[0]})
  elif a==overlay:events.append({'operation':'setIncomingOverlay','value':c.reg_read(UC_ARM64_REG_W1)})
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_X0,manager),(UC_ARM64_REG_X1,handle),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x2b2f264,ret,count=10000);return{'preparedEffectiveMaxOverlay':3,'preparedExistingOverlay':oldLayers,'rule':4,'disableStopOnReplace':False,'events':events,'admitted':bool(u.reg_read(UC_ARM64_REG_W0))}

def parameter(layers,mode=1):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2eac000,4096),(0x4add000,4096),(0x200000,0x10000),(0x300000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2eaccdc,data(0x2eaccdc,0x100));u.mem_write(0x2eacb94,data(0x2eacb94,0x64));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));c=0x200000;owner=0x201000;row=0x202000
 Q(0x4addea0,0x2eacb94);Q(0x4addeb0,0x2eacba8);W(c+0x6c,200);Q(c+0x168,owner);W(c+0x170,7);W(owner+0xc,7);W(owner+0x70,layers);Q(owner+0xb0,row)
 for reg,v in[(UC_ARM64_REG_X0,c),(UC_ARM64_REG_W1,1),(UC_ARM64_REG_W2,mode),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,v)
 u.emu_start(0x2eaccdc,0x100000,count=10000);return{'ownOverlayLayers':layers,'readerMode':mode,'SSF224OverlayOverride':0,'sourceParameter1':200,'resultRaw':u.reg_read(UC_ARM64_REG_W0)}
def handler(state):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x4310000,4096),(0x4a4e000,4096),(0x4add000,4096),(0x4bee000,4096),(0x200000,4096),(0x300000,4096),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x431026c,data(0x431026c,0x84));ret=0x100000;noop=ret+16;param=ret+32;generic=ret+48
 for a in[ret,noop,param,generic]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for a,v in[(0x4a4ea60,noop),(0x4addec8,param),(0x4bee328,generic)]:u.mem_write(a,struct.pack('<Q',v))
 u.mem_write(0x200060,struct.pack('<H',4));u.mem_write(0x200110,struct.pack('<I',state));out=[]
 def hook(c,a,n,d):
  if a==param:c.reg_write(UC_ARM64_REG_W0,0)
  elif a==generic:out.extend(c.reg_read(r)&0xffffffff for r in[UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4,UC_ARM64_REG_W5])
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x431026c,ret,count=10000);return{'state':state,'genericArguments':out}
if __name__=='__main__':
 gpath=ROOT/'public/reference/native-combat/skill-damage-types.json';g=json.loads(gpath.read_text());programs=[p for p in g['programs']if p['key']in['ddce55f12f3b064d','1d416992efc44313','1e0451b90c563e3a','0fd22120fd6fee5a','08965380daffc8bb']]
 for p in programs:assert sha((REF/'volume-0'/f"{p['key']}.bin").read_bytes())==p['sourceSha256']
 raw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052';decoded=json.loads((REF/'recovered/boot-effect-rows.json').read_text())['ResSkillCombineCfgInfo']['rows'];rows=[]
 for cid in[169920,169910,169900,169901]:
  i=next(i for i,r in enumerate(decoded)if r['iCfgID']==cid);row=decoded[i];off=152+i*1048;rb=raw[off:off+1048];assert struct.unpack_from('<i',rb)[0]==cid
  fields={k:v for k,v in row.items()if not isinstance(v,dict)};funcs=[f for f in row['astSkillFuncInfo_bytes']['elements']if f['nSkillFuncType']>=0];rows.append({'combineId':cid,'sourceRowIndex':i,'sourceByteOffset':off,'rowSha256':sha(rb),'rowHex':rb.hex(),'fields':fields,'prefab':row['strIdPrefab'],'functions':funcs})
 stack=rows[0];assert stack['fields']['iOverlayMax']==3 and stack['fields']['bOverlayRule']==4 and stack['fields']['iDuration']==3000
 f=stack['functions'][0];assert f['nSkillFuncType']==4;assert[q['iParam']for q in f['astSkillFuncParam_bytes']['elements']]==[0,200]+[0]*17
 own=[parameter(n)for n in[1,2,3]]+[parameter(3,0)];assert[q['resultRaw']for q in own]==[200,400,600,200]
 handlers=[handler(n)for n in[0,2]];assert all(q['genericArguments']==[18,1,0,0,0]for q in handlers)
 overlays=[admit(n)for n in range(4)];assert[q['events'][-1]['value']for q in overlays]==[1,2,3,3]
 caps={};r=REF/'recovered/hou-yi-passive'
 for name in['function4-slot','function113-slot','function70-slot','rule4-atcap-slot']:
  b=(r/(name+'.bin')).read_bytes();j=json.loads((r/(name+'.bin.json')).read_text());assert sha(b)==j['sha256']and b==(r/(name+'-end.bin')).read_bytes();caps[name]={'receipt':j,'hex':b.hex(),'endReceipt':json.loads((r/(name+'-end.bin.json')).read_text())}
 for name in['boot-property-delegator-method2','boot-property-method2-attribute']:
  p=REF/'android-runtime'/(name+'.bin');b=p.read_bytes();j=json.loads(p.with_suffix('.bin.json').read_text());assert sha(b)==j['sha256'];caps[name]={'receipt':j,'hex':b.hex()}
 assert struct.unpack_from('<I',bytes.fromhex(caps['boot-property-method2-attribute']['hex']),12)[0]==4
 deps={}
 for name in['native-combat/skill-damage-types.json','native-equipment/boot-effects.json','native-combat/basic-attack-speed.json','native-combat/hou-yi-s2-slow-replacement.json','native-combat/hou-yi-s2-slow-leave.json','native-combat/angela-s1-repeat-completion.json']:
  p=ROOT/'public/reference'/name;deps[str(p.relative_to(ROOT))]=sha(p.read_bytes())
 code=[]
 for name,a,n in[('function4 callback',0x431026c,0x90),('parameter own-overlay consumer',0x2eaccdc,0x100),('zero growth consumer',0x2eacb94,0x64),('generic flat selector',0x430f054,0x1a0),('flat58 add',0x2c2f8d0,0x100),('rule4 atcap refresh',0x2b2fee0,0xf8),('rule4 belowcap refresh',0x2b2f60c,0x10c),('source113 registration body',0x3721d60,0x238),('source70 remove auxiliary',0x371f848,0x198),('immediate stop depth gate',0x2d26228,0x50),('active-track stop',0x2d2638c,0x40)]:
  b=data(a,n);code.append({'name':name,'rva':hex(a),'byteLength':n,'bytesHex':b.hex(),'sha256':sha(b)})
 proof={'schemaVersion':1,'scope':'Ordinary169920 configured flat attack-speed and prepared overlay transition; strengthened-selection consumer and whole lifecycle remain qualified','codeVersion':'12.1.1.6','dependencies':deps,'sourceTable79Sha256':sha(raw),'rows':rows,'programs':programs,'captures':caps,'code':code,'parameterFixtures':own,'handlerFixtures':handlers,'overlayFixtures':overlays,'attackSpeedContribution':{'functionType':4,'handler':'PropertyDelegator method2 attr4→43102f0→fresh4bee350=431026c','property':18,'sourceParameter0':0,'sourceParameter1':200,'growthZero':True,'extraParametersZero':True,'accumulator':'flat58','callerBranch':'431026c requestsproperty18/addtruefor type4; selectedparam14=0 meansw4false; genericparam0=0 entersflat-add4ac4c48→2c2f8d0. Itdoesnotselectpercent64.','ordinaryOwnOverlay':'SSF224=0 plusvalidownBuffContext168 andnooverride selectsownoverlay70 in2eaccdc; unchangedselectedparams/growth give200*layers.','preparedContributionsRaw':[200,400,600],'downstream':'Sourceproperty18aggregation/caps/CDconsumer remaininbasic-attack-speed.json; thisisnotwholecadenceorfinalpercent.'},'ordinaryReplacement':{'resolvedEffectiveMax':3,'rule':4,'newCounts':[1,2,3,3],'behavior':'Belowcap removesprior sameIDcontext thenincomingold+1 clampedmax;atcap2b2fee0 removesprior thenincomingoldcount. Newaction getsfreshdurationinputs.','noCasterFilterSupplied':True,'notIndividualStackExpiry':True,'stopCondition':'169920bAgeImmeStoptrue forcesActionStopw1=true. Depth144=0 reachesactiveTrackStop→Durationleave synchronously; depth>=1 marks238pending andreturns. Oldcontributionundo-before-newapply requiresdepth0/no reentrantcallbacks.'},'duration':{'rowMs':3000,'authoredP2E1Ms':1000,'conditionalActionMs':3000,'conditions':['originalrow/no explicitdurationoverride','no source durationlisteners/function148 modifiers','sourceeffectType0 bypassesnegativeeffect recipientdurationreducer','zero growth/additional/property/fade/max modifiers'],'end':'OrdinaryAGEclock usesstrictcrossing; externalstop/reapplication ordering remainsseparate.'},'strengthenedSource':{'checkCombine':169910,'check':'P1E2 FilterTargetType target0,bOnlySelftrue,bFilterBufferLayerstrue,buff169920,operator5,threshold3','then':'ConditiontrueHitTriggerTick self169900and169901. Actualbuffer/selfpredicate aggregate anddispatchinterleaving requireseparatejoin.','mechanicalCombine':169900,'mechanicalProgram':'P1E1','mechanicalDurationMs':3000,'mechanicalFunction113':'Param0=1 storedper-current-buffcontext inlogicunit113atenter; state2removesownentry. Exactconsumer→SkillUseContextea/strongbulletselection remainsunjoinedhere.','auxiliary169901':'P1E11 hasvisualtracks,nodirectskillfunctions, rowduration−1. P1E1 local2900function70 removes169901; thisdoesnotshorten113mechanicalduration byitself.','disabledProducerExcluded':'A1B2HitTriggerDurationtrack4enabledfalse; itslistedselfIDsarenotadmittedproducers.'},'fixtureContract':{'engine':'HostUnicorn originalARM64','parameterStubs':[],'parameterInputs':'validpreparedowncontextlayer1..3,SS224zero,nooverrides,zeroactualgrowthcoef','handlerStubs':['debugno-op','param14read0','genericcallrecorded'], 'overlayStubs':['effectiveMax3','preparedexistinghandle/count','bulkremove requestrecorded','overlaysetterrecorded','temporaryhandlecleanup no-op'],'targetCalls':0},'remaining':['Selected selfcombine source-recipient/order andaccepted-hit application mustjoinordinary basic branch, notUIclick alone.','Exact FilterTargetType fullaggregate operator5/selfadmission andfunction113 consumer→specialflag remainopen.','No attributedliveflat58=700 origin.','Actualsnapshotownership/Actionexecutiondepth/role flags andexternaloverride paths stayexplicit.']}
 p=ROOT/'public/reference/native-combat/hou-yi-passive.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes())
 ts='// Prepared original passive flat-AS contribution and overlay transition only.\nexport const NATIVE_HOU_YI_PASSIVE_PROOF = '+json.dumps({'url':'/reference/native-combat/hou-yi-passive.json','sha256':digest},indent=2)+' as const;\nexport function nativeHouYiPassiveFlatAttackSpeedRaw(layers:number):number { if(!Number.isInteger(layers)||layers<0||layers>3) throw new RangeError("Prepared passive layers0..3 required"); return Math.imul(layers,200); }\nexport function nativeHouYiPassiveNextOverlay(layers:number):number { if(!Number.isInteger(layers)||layers<0||layers>3) throw new RangeError("Prepared ordinary rule4/max3 layers required"); return Math.min(layers+1,3); }\n';(ROOT/'src/native-hou-yi-passive.ts').write_text(ts);print(json.dumps({'path':str(p),'sha256':digest,'parameterFixtures':len(own),'overlayFixtures':len(overlays)}))
