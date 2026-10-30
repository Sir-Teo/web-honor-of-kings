"""Conditional original slow replacement branch and same-ID bulk-stop fixtures."""
import struct,json
from build_native_hou_yi_s2_slow import ROOT,REF,sha,data
from unicorn import *
from unicorn.arm64_const import *
def remove(cfg):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2fd8000,4096),(0x4a4e000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2fd8178,data(0x2fd8178,0x260));ret=0x100000;noop=ret+16;stop=ret+32
 for a in[ret,noop,stop]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));C=0x200000;lst=0x201000;vt=0x202000;empty=0x203000;sp=0x30ff00
 Q(0x4a4e9c8,noop);Q(C+0x48,lst);W(C+0x64,4);Q(vt+0x78,stop);Q(sp+16,empty+32)
 specs=[(169291,False),(169291,False),(169290,False),(169291,True)];ids={}
 for i,(cid,protected)in enumerate(specs):
  p=0x204000+i*0x1000;ids[p]=i;Q(lst+i*24,p);W(lst+i*24+8,7+i);Q(p,vt);W(p+0xc,7+i);W(p+0x10,cid);W(p+0x70,1);B(p+0x76,int(protected))
 events=[]
 def hook(c,a,n,d):
  if a==stop:events.append({'index':ids[c.reg_read(UC_ARM64_REG_X0)],'stopArg1':c.reg_read(UC_ARM64_REG_W1),'stopArg2':c.reg_read(UC_ARM64_REG_W2)})
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_SP,sp),(UC_ARM64_REG_X0,C),(UC_ARM64_REG_W1,cfg),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_W3,0),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_W5,1),(UC_ARM64_REG_W6,0),(UC_ARM64_REG_X7,empty),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x2fd8178,ret,count=10000);return{'incomingCombineId':cfg,'contexts':[{'index':i,'combineId':s[0],'alreadyStopped76':s[1]}for i,s in enumerate(specs)],'stopCalls':events}
def admit():
 from pathlib import Path
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2b2f000,4096),(0x2d2d000,4096),(0x4b37000,4096),(0x4aec000,4096),(0x10f9000,4096),(0x200000,0x10000),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x2b2f264,data(0x2b2f264,0x9cc));u.mem_write(0x2d2d5f8,bytes.fromhex('c0035fd6'));u.mem_write(0x10f905e,Path('/Users/teodev/Developer/hok-reference/recovered/hou-yi-s2-slow/overlay-rule-jump-table.bin').read_bytes())
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));ret=0x100000;maximum=ret+16;get=ret+32;remove=ret+48;overlay=ret+64
 for a in[ret,maximum,get,remove,overlay]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 manager=0x200000;handle=0x201000;incoming=0x202000;row=0x203000;buff=0x204000;oldhandle=0x205000;old=0x206000
 for a,v in[(0x4b37d18,maximum),(0x4aec1e0,get),(0x4aec160,remove),(0x4b37d38,overlay),(manager+0x10,buff),(handle,incoming),(incoming+0xb0,row),(oldhandle,old)]:Q(a,v)
 W(incoming+0x10,169291);B(row+0x57,3);W(oldhandle+8,7);W(old+0xc,7);W(old+0x70,1);events=[]
 def hook(c,a,n,d):
  if a==maximum:c.reg_write(UC_ARM64_REG_W0,1)
  elif a==get:c.reg_write(UC_ARM64_REG_X0,oldhandle)
  elif a==remove:
   sp=c.reg_read(UC_ARM64_REG_SP);events.append({'operation':'remove','combineId':c.reg_read(UC_ARM64_REG_W1),'removeLayers':c.reg_read(UC_ARM64_REG_W5),'flag6':c.reg_read(UC_ARM64_REG_W6),'stackStopBypass':bytes(c.mem_read(sp,1))[0]})
  elif a==overlay:events.append({'operation':'setIncomingOverlay','value':c.reg_read(UC_ARM64_REG_W1)})
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in[(UC_ARM64_REG_SP,0x30ff00),(UC_ARM64_REG_X0,manager),(UC_ARM64_REG_X1,handle),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x2b2f264,ret,count=10000);return{'preparedEffectiveMaxOverlay':1,'preparedExistingOverlay':1,'rule':3,'disableStopOnReplace':False,'events':events,'admitted':bool(u.reg_read(UC_ARM64_REG_W0))}
if __name__=='__main__':
 r=REF/'recovered/hou-yi-s2-slow';caps={}
 for name in ['overlay-rule-jump-table','replace-remove-slot','replace-buff-stop-vtable','replace-buff-stop-slot']:
  b=(r/(name+'.bin')).read_bytes();j=json.loads((r/(name+'.bin.json')).read_text());assert sha(b)==j['sha256']and b==(r/(name+'-end.bin')).read_bytes();caps[name]={'receipt':j,'hex':b.hex(),'endReceipt':json.loads((r/(name+'-end.bin.json')).read_text())}
 jump=bytes.fromhex(caps['overlay-rule-jump-table']['hex']);assert 0x2b2f470+4*struct.unpack_from('<H',jump,4)[0]==0x2b2f89c
 fixture=admit();assert fixture['admitted']and fixture['events'][0]['operation']=='remove'and fixture['events'][1]=={'operation':'setIncomingOverlay','value':1}
 fixtures=[remove(169291),remove(169290)];assert [[q['index']for q in f['stopCalls']]for f in fixtures]==[[1,0],[2]]
 code=[]
 for name,a,n in [('ordinary admission through jump',0x2b2f264,0x2f4),('rule3 flag branch',0x2b2f89c,0x60),('selected replace and admit new',0x2b2fbb8,0x78),('same-ID bulk remover',0x2fd8178,0x260),('reset stopped flag',0x36ae5d8,0x14),('concrete context stop',0x36ae8b0,0x1d4)]:
  b=data(a,n);code.append({'name':name,'rva':hex(a),'byteLength':n,'bytesHex':b.hex(),'sha256':sha(b)})
 deps={}
 for name in ['hou-yi-s2-slow.json','hou-yi-s2-slow-leave.json','angela-s1-repeat-lifecycle.json','angela-s1-actor-cleanup.json']:
  p=ROOT/'public/reference/native-combat'/name;deps[name]={'path':str(p.relative_to(ROOT)),'sha256':sha(p.read_bytes())}
 proof={'schemaVersion':1,'scope':'Ordinary effective-max1 rule3 replacement and eligible same-ID bulk-stop; external veto/reentrant lifecycle remainsqualified','codeVersion':'12.1.1.6','dependencies':deps,'captures':caps,'code':code,'nativeJump':{'tableRva':'0x10f905e','rule3Index':2,'branchRva':'0x2b2f89c'},'selectedSource':{'combineIds':[169290,169291],'bOverlayRule':3,'iOverlayMax':1,'bOverlayMaxGrowType':0,'bIsDisableStopActionWhenOverlayReplace':False,'bAgeImmeStop':False},'admissionFixture':fixture,'bulkStopFixtures':fixtures,'chain':['Ordinary admission2b2f264 compares existingoverlaycount toresolvedeffective max. Atcap1, actualrule3jumptable selects2b2f89c; selected40bfalse takes2b2fbb8.','This branch calls4aec160→2fd8178 with incomingcombineID,w2/3/4=0,w5=1,w6=0,emptyoriginator/receiverhandlefilters,andstackstopflagsfalse.','Bulkremover iterates targetcontextlist+48 backwards; checks exactcontext10combineID andnotalreadyStopped76. With ordinaryoverlay1 itcallscontextvirtual78(0,0), ratherthanjustchanging a timer.','Freshcontextreset36ae5e4 zerosbytes73..76; anexternal setter/already-stopped contextremainsseparate.','BuffContextvirtual78→36aebbc→4b37fc8=36ae8b0→base4ad05c8=2d29268→validActionStop2d26068, asindependentlyboundactor-cleanupproof. Itsactive Durationleave restoresadmittedsavedslow, thennormalfinish/remover erasesoldmembership. External callbacks/veto/reentrancy areexplicitconditions.','Afterremove returns, rule3 assigns incomingoverlay1 andreturnstrue; ordinaryactivation append/start islater, asretainedrepeat-lifecycle ordering.','Originator isnotpartofsuppliedfilter; distinctouter169291 andinner169290 IDs do notremoveeachother throughthisselector.'],'conditions':['resolvedeffectiveoverlaymax1','ordinaryexistingcontexts overlay1 andvalidownedtargetlist','incomingselectedrow remainsunchanged','eligibleoldcontext76false andnormalstop/leavecallbacks notvetoed','deterministicbrowser ordering isdeclared untilfullnativemanagerordering proved'],'fixtureContract':{'engine':'OriginalARM64 inhostUnicorn','admissionStubs':['effectiveMaxgetter1','onevalidexistinghandle','bulkremove callrecorded','incomingoverlaysetterrecorded','temporaryhandlecleanup no-op'],'bulkStopStubs':['Hotfixno-op','contextvirtual78 recordsstop; no actualcallback/listownership lifecycle emulated'],'noTargetCalls':True},'limits':['Not a strongest-slow group andnot a generic cross-combine stackrule.','Admittedreapplication creates/replacescontext; itdoesnotmutateoldtimer in place. Full applicationclock/withinframeinterleaving stayscallerowned.','No active reapplication observed; patch7/currentcontext remainsseparate.']}
 p=ROOT/'public/reference/native-combat/hou-yi-s2-slow-replacement.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps({'path':str(p),'sha256':sha(p.read_bytes()),'fixtures':3}))
