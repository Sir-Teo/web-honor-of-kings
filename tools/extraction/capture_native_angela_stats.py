#!/usr/bin/env python3
"""Source-backed bounded passive stat collector. Never calls or writes target functions.
Output stays in hok-reference/recovered/current-tutorial, outside public app resources.
"""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from capture_native_valueproperty_identity import admit_base_valueproperty,revalidate_runtime_valueproperty
from native_stat_getter_branches import inspect_active_dynamic_zero,revalidate_stat_branches
BASE=0x72faec6000;MASK=0x00ffffffffffffff
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
s32=lambda n:n-(1<<32)if n&(1<<31)else n
wrap=lambda n:s32(n&0xffffffff)
def decoded(b,o):
 n=u(b,o);return s32(((n>>13)|(n<<19))&0xffffffff)
def trunc(a,b):return (abs(a)//abs(b))*(-1 if(a<0)!=(b<0)else 1)
def ordinary_candidate(prop,wrapper,map_count,parent_valid):
 """Only the source no-hook/no-context-override getter branch; never invent cache validity."""
 values={hex(o):decoded(prop,o)for o in range(0x48,0x78,4)};blocked=[]
 if prop[0x140]:return {'effectiveValueAdmitted':True,'value':0,'path':'getter disabled140→0','decodedInputs':values}
 override=decoded(prop,0x8c)
 if override:return {'effectiveValueAdmitted':True,'value':override,'path':'nonzero explicit override8c','decodedInputs':values}
 if q(prop,0xb8):blocked.append('custom callback B8 present')
 if parent_valid:blocked.append('valid inherited property handle10 present')
 if u(wrapper,0xb04):blocked.append('wrapper context override array flagB04 active')
 if u(prop,0x90):blocked.append('post-baseline transform90 active')
 if map_count!=0:blocked.append('final conversion map absent/unvalidated/nonempty')
 # Exact baseline32 product andwide percentage branches; this candidate is suppressedifblocked.
 v=lambda o:values[hex(o)];extra=trunc(wrap(v(0x54)*v(0x60)),10000);subtotal=wrap(wrap(extra+v(0x58))+v(0x48));subtotal=wrap(subtotal-v(0x50));value=wrap(v(0x5c)+trunc(wrap(10000+v(0x64))*subtotal,10000));value=wrap(trunc(wrap(10000+v(0x68))*value,10000))
 # Baseline nonnegative policy: property2/4 areoutside negative-preserving bitset, unless96true.
 bits=0x0003010160040000
 if not v(0x70) and not((1<<u(prop,0x84))&bits)and not prop[0x96]:value=max(value,0)
 if v(0x6c)>=1:value=min(value,wrap(v(0x6c)+v(0x74)))
 if v(0x70):value=max(value,v(0x70))
 return {'effectiveValueAdmitted':not blocked,'value':value if not blocked else None,'ordinaryNoOverrideCandidate':value,'path':'no-hook unchanged ordinary getter(1,0)','blockedReasons':blocked,'decodedInputs':values,'raw90':u(prop,0x90),'negativePolicy96':prop[0x96],'finalConversionMapCount1c':map_count}

def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);p.add_argument('--pid',type=int,default=3236);p.add_argument('--expected-actor',required=True,type=lambda s:int(s,0));p.add_argument('--expected-generation',required=True,type=int);a=p.parse_args();assert a.label.replace('-','').isalnum()
 root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/current-tutorial';out.mkdir(exist_ok=True,parents=True);adb=ref/'android-runtime/sdk/platform-tools/adb';package='com.levelinfinite.sgameGlobal.midaspay';captures=[]
 maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat',f'/proc/{a.pid}/maps'],text=True);assert any(l.startswith(f'{BASE:x}-')and l.endswith('/libGameCore.so')for l in maps.splitlines()),'Module/bias no longer matches; stop'
 def read(name,address,length):
  assert 0<address<0x1000000000000 and 0<length<=4096
  dest=out/(a.label+'-'+name+'.bin');assert not dest.exists(),'Fresh label required'
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package',package,'--pid',str(a.pid),'--address',hex(address),'--length',str(length),'--output',str(dest)],check=True,stdout=subprocess.DEVNULL)
  b=dest.read_bytes();j=json.loads(dest.with_suffix('.bin.json').read_text());assert len(b)==length and hashlib.sha256(b).hexdigest()==j['sha256'];captures.append({'name':name,'receipt':j});return b
 nativeRoot=q(read('root-cell',BASE+0x4c00f50,8));rb=read('root-fields',nativeRoot,0x400);context=q(rb,0x2c8);cb=read('host-context',context,0xb0);host=q(cb,0xa8);hb=read('host-actor-handle',host+0xe0,16);actor=q(hb);gen=u(hb,8);assert actor==a.expected_actor and gen==a.expected_generation,'Host identity changed; re-resolve before capture'
 frame=q(rb,0x3a0);begin=read('frame-begin',frame,0xb0);ab=read('actor-begin',actor,0x1a0);assert u(ab,0xc)==gen and u(ab,0x50)==142 and u(ab,0x58)==0
 wrapper=q(ab,0x188);wg=u(ab,0x190);wb=read('value-wrapper',wrapper,0xb08);assert u(wb,0xc)==wg,'ValueProperty handle invalid';vt=q(wb);identityProof=json.loads((root/'public/reference/native-combat/valueproperty-runtime-identity.json').read_text());identity=admit_base_valueproperty(lambda n,a,l:read('identity-'+n,a,l),vt,identityProof);family=0x4772520
 properties={};branchContext={'guards':{}}
 def remember_guard(name,address,b):
  key=(address,len(b));guards=branchContext['guards']
  if key in guards:assert guards[key]['hex']==b.hex(),'Used property or map changed during collection'
  else:guards[key]={'name':name,'address':hex(address),'length':len(b),'hex':b.hex()}
 branchProof=json.loads((root/'public/reference/native-combat/angela-stat-getter-branches.json').read_text())
 for pid,name in[(2,'magicAttack'),(4,'magicDefence')]:
  entry=0x108+48*pid;address=q(wb,entry+0x18);assert address
  prop=read(name+'-property',address,0x148);remember_guard(name+'-property',address,prop);assert u(prop,0x84)==pid,'Property ID mismatch';assert q(prop,0xa0)==wrapper and u(prop,0xa8)==wg,'Property owner mismatch'
  map_pointer=q(prop,0xd0);map_count=None;map_header=None
  if map_pointer:map_header=read(name+'-conversion-map',map_pointer,0x20);map_count=u(map_header,0x1c);remember_guard(name+'-conversion-map',map_pointer,map_header)
  parent=q(prop,0x10);parent_valid=False
  if parent:
   parent_header=read(name+'-parent-header',parent,16);parent_valid=u(parent_header,0xc)==u(prop,0x18);remember_guard(name+'-parent-header',parent,parent_header)
  after=read(name+'-property-end',address,0x148);stable=prop==after;map_stable=not map_pointer or map_header==read(name+'-conversion-map-end',map_pointer,0x20);derived=ordinary_candidate(prop,wb,map_count,parent_valid)
  if not derived['effectiveValueAdmitted']and q(prop,0xb8):
   branch=inspect_active_dynamic_zero(read,name+'-active',prop,wb,parent_valid,branchProof,branchContext);derived['activeCalculatorBranch']=branch
   if branch['effectiveValueAdmitted']:derived.update(effectiveValueAdmitted=True,value=branch['value'],path=branch['path'],blockedReasons=[])
  if not stable or not map_stable:
   derived.update(effectiveValueAdmitted=False,value=None);derived.setdefault('blockedReasons',[]).append('property/conversion-map bytes changed across reads')
   if 'activeCalculatorBranch'in derived:derived['activeCalculatorBranch'].update(effectiveValueAdmitted=False,value=None)
  properties[name]={'propertyId':pid,'object':hex(address),'ownerHandleValid':True,'stableRawBytes':stable,'stableConversionMap':map_stable,'derived':derived}
 skill=q(ab,0x170);sg=u(ab,0x178);sb=read('skill-component',skill,0x240);assert u(sb,0xc)==sg
 slot=q(sb,0xc0+24);slotgen=u(sb,0xc0+24+8);sl=read('skill1-slot',slot,0x1f0);assert u(sl,0xc)==slotgen
 selected=None
 for name,o in [('override',0x1e0),('base',0xe0)]:
  cfg=q(sl,o)
  if not cfg:continue
  cfgbytes=read('skill1-'+name+'-config',cfg,0xa0)
  if u(cfgbytes,0xc)!=u(sl,o+8):continue
  row=q(cfgbytes,0x88)
  if not row:continue
  key=u(read('skill1-'+name+'-source-id',row,4));selected={'branch':name,'config':hex(cfg),'row':hex(row),'skillId':key};break
 assert selected and selected['skillId']==14210,'Current selected S1 source ID mismatch'
 rank={'slot':1,'slotPointer':hex(slot),'slotGeneration':slotgen,'selectedConfig':selected,'learnedSlotInteger10':s32(u(sl,0x10)),'usableZeroLevel36':sl[0x36],'wrappedFlagA4':sl[0xa4],'ordinaryResolvedGrowthLevelAdmitted':sl[0x36]==0 and sl[0xa4]==0 and s32(u(sl,0x10))>0}
 branchRevalidation=revalidate_stat_branches(lambda n,a,l:read('stat-branch-end-'+n,a,l),branchContext)
 identityRevalidation=revalidate_runtime_valueproperty(lambda n,a,l:read('identity-end-'+n,a,l),identity)
 endActor=read('actor-end',actor,0x1a0);endWrapper=read('value-wrapper-end',wrapper,0xb08);endSlot=read('skill1-slot-end',slot,0x1f0);end=read('frame-end',frame,0xb0);rootend=q(read('root-cell-end',BASE+0x4c00f50,8));contextend=q(read('root-context-end',nativeRoot+0x2c8,8));hostend=q(read('host-player-pointer-end',context+0xa8,8));hosthandleend=read('host-actor-handle-end',host+0xe0,16);identityStable=rootend==nativeRoot and contextend==context and hostend==host and q(hosthandleend)==actor and u(hosthandleend,8)==gen and u(endActor,0xc)==gen and u(endActor,0x50)==142 and endActor[0x170:0x198]==ab[0x170:0x198]and u(endWrapper,0xc)==wg;wrapperStable=wb==endWrapper;wrapperRelevantStable=wb[:16]==endWrapper[:16]and wb[0xb04:0xb08]==endWrapper[0xb04:0xb08]and wb[0x78:0x90]==endWrapper[0x78:0x90]
 for v in properties.values():
  if not identityStable or not wrapperRelevantStable or not identityRevalidation['stable']or not branchRevalidation['stable']:
   v['derived'].update(effectiveValueAdmitted=False,value=None);v['derived'].setdefault('blockedReasons',[]).append('used wrapper fields/actor identity/runtime class map/calculator branch changed across bracket')
   if 'activeCalculatorBranch'in v['derived']:v['derived']['activeCalculatorBranch'].update(effectiveValueAdmitted=False,value=None)
 rank['stableRawBytes']=sl==endSlot;rank['stableUsedRankFields']=all(sl[o:o+n]==endSlot[o:o+n]for o,n in[(0xc,8),(0x36,1),(0xa4,1),(0xe0,16),(0x1e0,16)]);rank['ordinaryResolvedGrowthLevelAdmitted'] &=rank['stableUsedRankFields']and identityStable
 result={'authority':'Source-backed current host passive bounded procfs reads; no target calls/writes/hooks/input; sequential non-atomic snapshot.','label':a.label,'pid':a.pid,'root':hex(nativeRoot),'actor':hex(actor),'generation':gen,'cfgId':142,'frameBracket':[u(begin,0x5c),u(end,0x5c)],'clock80Bracket':[u(begin,0x80),u(end,0x80)],'identityStable':identityStable,'wrapper':{'pointer':hex(wrapper),'generation':wg,'class':'ValueProperty','compiledVtableRva':hex(family),'currentVptr':hex(vt),'runtimeClassBinding':identity,'runtimeClassRevalidation':identityRevalidation,'statBranchRevalidation':branchRevalidation,'stableRawBytes':wrapperStable,'stableUsedGetterFields':wrapperRelevantStable,'currentHpB8Decoded':decoded(wb,0xb8),'currentHpStable':wb[0xb8:0xbc]==endWrapper[0xb8:0xbc]},'properties':properties,'skill1':rank,'lockedTarget':{'admitted':False,'reason':'No source-bound lock-target traversal is implemented; no heap scan or guessed actor handle.'},'limits':['Live tutorial/codeAPK.6 startup resourcespatched.7; tutorial modifiers remain active possibilities.','Effective values require exact unchanged ordinary orsupportedactivefunction1/dynamicCfg0/conversionkey18 getter branch andstabledata; numeric candidates are not admitted totals whenblocked.','No damage event time or HP delta attribution is inferred; teammate projectiles/tutorial modifiers canconfound impacts.','Used owner identity/context-override fields and property bytes are rechecked; sequential reads cannot rule out intermediate or ABA changes.','Capture remains outside served app; host account fields are not decoded/published.'],'captures':captures}
 dest=out/(a.label+'.json');dest.write_text(json.dumps(result,indent=2)+'\n');print(dest);print(json.dumps({k:v for k,v in result.items()if k!='captures'},indent=2))
if __name__=='__main__':main()
