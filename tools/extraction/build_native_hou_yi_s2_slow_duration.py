"""Conditional zero-modifier slow-duration source fixtures; no native target execution."""
import sys,struct,json
from build_native_hou_yi_s2_slow import data,ROOT,REF,sha
from unicorn import *
from unicorn.arm64_const import *
def run(level):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x36af000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096),(0x2c47000,4096)]:u.mem_map(a,n)
 u.mem_write(0x36af39c,data(0x36af39c,0x264));u.mem_write(0x2c470f0,bytes.fromhex('c0035fd6'))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
 c=0x200000;row=0x201000;ctx=0x202000;actor=0x203000;sc=0x204000;slot=0x205000;static=0x206000
 for a,v in[(c+0xb0,row),(c+0x48,ctx),(ctx+0x130,actor),(actor+0x170,sc),(sc+0xf0,slot),(actor+0xc8,static)]:Q(a,v)
 for a,v in[(row+0xa0,2000),(c+0x7c,2),(ctx+0x138,7),(actor+0xc,7),(actor+0x178,8),(sc+0xc,8),(sc+0xf8,9),(slot+0xc,9),(slot+0x10,level),(static+0xdc,2)]:W(a,v)
 for reg,v in[(UC_ARM64_REG_X0,c),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,v)
 u.emu_start(0x36af39c,0x100000,count=10000);return{'resolvedSlotLevel':level,'originalRowDurationResult':u.reg_read(UC_ARM64_REG_W0)}
def recipient(duration,tenacity,ctrl,coefficient,base,level=1):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x36ab000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096),(0x4a4e000,4096),(0x4ac4000,4096),(0x4bda000,4096),(0x49af000,4096)]:u.mem_map(a,n)
 u.mem_write(0x36abb88,data(0x36abb88,0x128));ret=0x100000;get=ret+16;decode=ret+32;noop=ret+48
 for a in[ret,get,decode,noop]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));read=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 c=0x200000;row=0x201000;h=0x202000;actor=0x203000;props=0x204000;v=0x205000;holder=0x206000;rootref=0x206100;root=0x207000;static=0x208000;cfg=0x209000
 for a,p in[(c+0xb0,row),(h,actor),(actor+0x188,props),(props+0x660,0x204a00),(props+0x450,0x204b00),(0x4a4e9c8,noop),(0x4ac4b48,get),(0x4bdadb0,decode),(0x49afff0,holder),(holder,rootref),(rootref,root),(root+0x358,static),(static+0x728,cfg)]:Q(a,p)
 u.mem_write(row+0x74,bytes([2]));W(v,duration);W(cfg+0x34,coefficient);W(cfg+0x38,base)
 def hook(c,a,n,d):
  if a==get:c.reg_write(UC_ARM64_REG_W0,(tenacity if c.reg_read(UC_ARM64_REG_X0)==0x204a00 else ctrl)&0xffffffff)
  elif a==decode:c.reg_write(UC_ARM64_REG_W0,level)
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,x in[(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,h),(UC_ARM64_REG_X2,v),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,x)
 u.emu_start(0x36abb88,ret,count=10000);return{'initialDuration':duration,'recipientProperty28':tenacity,'recipientProperty17':ctrl,'preparedCoefficient':coefficient,'preparedBase':base,'preparedLevel':level,'result':read(v)}
if __name__=='__main__':
 r=REF/'recovered/hou-yi-s2-slow';captures={}
 for name in ['duration-adjuster-slot','duration-postmodifier-slot','duration-modifier-three-slots']:
  b=(r/(name+'.bin')).read_bytes();j=json.loads((r/(name+'.bin.json')).read_text());assert sha(b)==j['sha256'] and b==(r/(name+'-end.bin')).read_bytes();captures[name]={'receipt':j,'hex':b.hex(),'endReceipt':json.loads((r/(name+'-end.bin.json')).read_text())}
 assert struct.unpack('<Q',bytes.fromhex(captures['duration-adjuster-slot']['hex']))[0]-0x72faec6000==0x36af600
 assert struct.unpack('<Q',bytes.fromhex(captures['duration-postmodifier-slot']['hex']))[0]-0x72faec6000==0x36ad2c4
 assert [hex(x-0x72faec6000)for x in struct.unpack('<5Q',bytes.fromhex(captures['duration-modifier-three-slots']['hex']))][::2]==['0x36ab88c','0x36abb88','0x36abcb0']
 rawRows=json.loads((REF/'recovered/boot-effect-rows.json').read_text())['ResSkillCombineCfgInfo']['rows'];rows=[]
 for cid in[169290,169291]:
  row=next(r for r in rawRows if r['iCfgID']==cid);fields={k:row[k]for k in ['iCfgID','iDuration','iDurationGrow','wChangeDurationProperty','iChangeDurationPropertyRate','iAdditionalCharingDuration','iAdditionalCharingDurationGrowth','iDurationOverlayFadeRate','iDurationMax','iLongRangeReduction','bEffectType','bEffectSubType','bClearRule']};assert fields['iDuration']==2000 and fields['bEffectType']==2
  assert all(fields[k]==0 for k in fields if k not in['iCfgID','iDuration','bEffectType']);rows.append(fields)
 initial=[run(L)for L in[0,1,2,6]];recipientFixtures=[recipient(*q)for q in[(2000,0,0,0,0),(2000,0,0,0,600),(2000,0,0,1,600),(2000,300,0,0,600),(2000,0,2500,0,600)]]
 assert all(q['originalRowDurationResult']==2000 for q in initial);assert [q['result']for q in recipientFixtures]==[2000,2000,2000,1333,1500]
 deps={}
 for name in ['hou-yi-s2.json','hou-yi-s2-slow.json','angela-s1-repeat-completion.json']:
  p=ROOT/'public/reference/native-combat'/name;deps[name]={'path':str(p.relative_to(ROOT)),'sha256':sha(p.read_bytes())}
 code=[]
 for name,a,n in [('compute selected duration',0x36af39c,0x264),('external source observers',0x36af600,0xd8),('install and then postmodify action length',0x36ad01c,0xf8),('postmodifier owner',0x36ad2c4,0x250),('source type148 observer effects',0x36ab88c,0x2fc),('recipient reduction',0x36abb88,0x128),('conditional overlay duration fade',0x36abcb0,0x98),('action length setter',0x2d27844,0x24)]:
  b=data(a,n);code.append({'name':name,'rva':hex(a),'byteLength':n,'bytesHex':b.hex(),'sha256':sha(b)})
 proof={'schemaVersion':1,'scope':'Conditional selected slow action duration, not full reapplication/immunity/exit lifecycle','codeVersion':'12.1.1.6','dependencies':deps,'rows':rows,'captures':captures,'code':code,'initialDurationFixtures':initial,'recipientModifierFixtures':recipientFixtures,'conditionalResult':{'durationMs':2000,'authoredAgeTrackMs':5000,'sourceActionLengthReplaced':True,'conditions':['unchanged original row and no explicit duration override','no source duration-change observers inActorRoot218','no source function148 duration effects','recipient effectiveproperty28 TENACITY=0 and17 CTRLREDUCE=0','selected zero iDurationOverlayFadeRate andiDurationMax','no other externally supplied duration/cancellation hook']},'sourceChain':['36af39c uses context78 override ifnonzero, otherwise rowa0; selected duration growth/additional/property/range adjustment fields arezero, so ordinary result2000 independently ofresolvedlevel.','36ad01c calls that getter then36af600 sourceActor218 observer list; its modified result isinstalled through2d27844. Zero isignored, nonzero2000 replaces authored5000.','36ad2c4 then invokes source function148 duration adjustments36ab88c, recipient36abb88 andoverlay-duration-fade36abcb0; selected max-duration0 doesnotcap.','Recipient effectType2 passes36abb88, which reads effectiveproperty28 and17; zero inputs leave2000. Prepared nonzero controls intentionally demonstrate1333/1500 results rather than implyinguniversal2s.','Existing ordinary AGE action clock proof stops onstrict length crossing, dispatchesfinalclampedtick andnormalcompletion; these clock units areactionlocal simulationms, notwall time.'],'fixtureContract':{'engine':'Original ARM64 isolated functions inhostUnicorn','durationGetterCleanup':'Reference-handle destructor stubbed; no reference lifecycle parity claimed.','recipientGetters':'Explicit prepared property28/17 andlevel returnvalues; actual actors/root/config notsampled.','preparedCoefficientsNotSelectedConfigClaims':True,'targetCalls':0},'remaining':['Controller slow immunity/arbitration snapshot, accepted BuffContext overlayRule3 reapplication andactualstate selection areunclosed.','Full normal SkillFuncDuration leave→type7 snapshot restore andeffectinstance removal requiretheirownproof.','No selected live2s timer observed. Root/candidate/clock ownership remainscalleradmitted.']}
 out=ROOT/'public/reference/native-combat/hou-yi-s2-slow-duration.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({'path':str(out),'sha256':sha(out.read_bytes()),'initialFixtures':len(initial),'recipientFixtures':len(recipientFixtures)}))
