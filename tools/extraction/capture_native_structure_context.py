#!/usr/bin/env python3
"""Source-bound native organ difficulty/override and actor-domain getter capture. Passive reads only."""
import argparse,hashlib,json,struct,subprocess
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
p=argparse.ArgumentParser();p.add_argument('--follow-core-domain',action='store_true');p.add_argument('--follow-controller-manager',action='store_true');p.add_argument('--reference',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--maps',type=Path,required=True);p.add_argument('--pid',type=int,required=True);p.add_argument('--gamecore-base',type=lambda s:int(s,0),required=True);p.add_argument('--il2cpp-base',type=lambda s:int(s,0),required=True);p.add_argument('--adb',type=Path,required=True);a=p.parse_args();assert not a.output.exists();a.output.mkdir(parents=True)
sha=lambda b:hashlib.sha256(b).hexdigest();mask=lambda p:p&0x00ffffffffffffff
maps=a.maps.read_text();regions=[]
for l in maps.splitlines():
 z=l.split();lo,hi=[int(q,16)for q in z[0].split('-')];regions.append((lo,hi,z[1],z[-1]if len(z)>5 else''))
for base,name in[(a.gamecore_base,'libGameCore'),(a.il2cpp_base,'libil2cpp')]:assert any(lo<=base<hi and name in n for lo,hi,_,n in regions),(name,'bias not covered by supplied maps')
records=[];anchors=[]
def read(name,address,n,anchor=True):
 address=mask(address);assert address and 0<n<=1048576 and any(lo<=address<address+n<=hi and 'r'in mode for lo,hi,mode,_ in regions),(name,hex(address),n,'unmapped read')
 out=a.output/(name+'.bin');subprocess.run(['python3','tools/extraction/read_android_process_bytes.py','--adb',str(a.adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(a.pid),'--address',hex(address),'--length',str(n),'--output',str(out)],check=True,capture_output=True);b=out.read_bytes();records.append({'name':name,'address':hex(address),'bytes':n,'sha256':sha(b)})
 if anchor:anchors.append((name,address,b))
 return b
def q(name,address):return mask(struct.unpack('<Q',read(name,address,8))[0])
def source(path,rva,n):
 with open(path,'rb')as f:
  e=ELFFile(f);s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=rva<rva+n<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+rva-s['p_vaddr']);return f.read(n)
result={'schemaVersion':1,'status':'stopped','mapsSha256':sha(a.maps.read_bytes()),'pid':a.pid,'gameCoreBias':hex(a.gamecore_base),'limits':['Fresh passive native context observation; current tutorial/challenge is not ordinary PvP admission.','Getter bodies are captured and checked, never invoked. No unproved return field is traversed.']}
try:
 for libraryBase,libraryRva,libraryName in [(a.gamecore_base,0x387b944,'GameCore'),(a.il2cpp_base,0x53f7004,'IL2CPP')]:
  assert any(lo<=libraryBase+libraryRva<libraryBase+libraryRva+32<=hi and 'x'in mode for lo,hi,mode,_ in regions),(libraryName,'selected bias does not place source method in executable PT_LOAD mapping; raw-file alias is not a load bias')
 ilGuard=read('il2cpp-loaded-organ-loader-guard',a.il2cpp_base+0x53f7004,32);assert ilGuard==source(a.reference/'recovered/libil2cpp-valid.so',0x53f7004,32),'IL2CPP loaded method bytes differ; wrong bias/version or active patch'
 for name,rva,n in [('actor-root-controller-bootstrap',0x387b944,60),('organ-difficulty-context-source',0x2be651c,112),('context-common-getter-source',0x36a53d0,8),('context-override-getter-source',0x36a6e14,8)]:
  b=read(name,a.gamecore_base+rva,n);assert b==source(a.reference/'recovered/gamecore-live-executable/libGameCore-live-code.so',rva,n),(name,'runtime code changed')
 alias=q('root-global-alias',a.gamecore_base+0x49afff0);assert alias==a.gamecore_base+0x4b83a58;holder=q('root-holder-pointer',alias);root=q('current-root-pointer',holder);assert root,'Current native root is NULL; no active battle context'
 context=q('native-level-context-pointer',root+0x400);gen=struct.unpack('<I',read('native-level-context-generation',root+0x408,4))[0];actualGen=struct.unpack('<I',read('native-level-context-object-generation',context+0xc,4))[0];assert gen==actualGen
 difficulty=struct.unpack('<i',read('native-organ-difficulty',context+0x10+0x4c,4))[0];overrideFlag=read('native-organ-override-gate',context+0xe6,1)[0];alternateId=struct.unpack('<i',read('native-organ-alternate-override-id',context+0xd80+0x2c,4))[0];result['organContext']={'difficultyInt32':difficulty,'ordinaryDifficulty1':difficulty==1,'overrideGateByte':overrideFlag,'alternateOverrideIdInt32':alternateId,'difficultySource':'36a53d0 returns CLevelContext+10; organ loader reads returned+4c. This is NOT adjacent getter+b20.'}
 interface=q('actor-domain-interface-pointer',root+0x2b0);vt=q('actor-domain-interface-vtable',interface);getter=q('actor-domain-interface-getter60',vt+0x60);code=read('actor-domain-interface-getter60-code',getter,256);rva=getter-a.gamecore_base;assert code==source(a.reference/'recovered/gamecore-live-executable/libGameCore-live-code.so',rva,256),'getter differs from retained runtime-code image';instructions=list(Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(code,getter));result['controllerManagerGetter']={'rva':hex(rva),'sourceCodeMatches':True,'instructions':[{'rva':hex(i.address-a.gamecore_base),'mnemonic':i.mnemonic,'operands':i.op_str}for i in instructions]};
 if a.follow_controller_manager:
  assert rva==0x370ed0c and code[:8]==bytes.fromhex('00800091c0035fd6'),'Unadmitted native domain getter return'
  manager=q('controller-manager-pointer',interface+0x20);generation=struct.unpack('<I',read('controller-manager-handle-generation',interface+0x28,4))[0];actualGeneration=struct.unpack('<I',read('controller-manager-object-generation',manager+0xc,4))[0];assert generation==actualGeneration
  managerVt=q('controller-manager-vtable',manager)
  def resolved_function(label,ptr,bodyBytes):
   raw=read(label+'-entry-code',ptr,16);rv=ptr-a.gamecore_base;assert raw==source(a.reference/'recovered/gamecore-live-executable/libGameCore-live-code.so',rv,16),(label,'entry code differs');xs=list(Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(raw,rv));actual=ptr
   if [i.mnemonic for i in xs[:3]]==['adrp','ldr','br']:
    import re
    rd=xs[0].op_str.split(',')[0];pg=int(xs[0].op_str.split('#')[1],16);match=re.fullmatch(r'(x\d+), \['+rd+r', #(0x[0-9a-f]+)\]',xs[1].op_str);assert match and xs[2].op_str==match[1],(label,'unadmitted thunk shape');actual=q(label+'-indirect-slot',a.gamecore_base+pg+int(match[2],16))
   bb=read(label+'-body',actual,bodyBytes);ar=actual-a.gamecore_base;assert bb==source(a.reference/'recovered/gamecore-live-executable/libGameCore-live-code.so',ar,bodyBytes),(label,'actual body differs');return actual,bb
  update=q('controller-manager-virtual78',managerVt+0x78);actual,body=resolved_function('controller-manager-virtual78',update,512)
  classFn=q('controller-manager-class-getter18',managerVt+0x18);classActual,classBody=resolved_function('controller-manager-class-getter18',classFn,16);xs=list(Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(classBody,classActual-a.gamecore_base));assert [i.mnemonic for i in xs[:3]]==['adrp','ldr','ret'],'Unadmitted class-pointer getter shape'
  import re
  reg=xs[0].op_str.split(',')[0];page=int(xs[0].op_str.split('#')[1],16);m=re.fullmatch(r'x0, \['+reg+r', #(0x[0-9a-f]+)\]',xs[1].op_str);assert m,'Unadmitted class-pointer getter operands';desc=q('controller-manager-class-pointer',a.gamecore_base+page+int(m[1],16));header=read('controller-manager-class-header',desc,32);n,flags=struct.unpack_from('<II',header,8);assert 0<n<=128
  if flags<2:assert n<=8;name=header[16:16+n].decode()
  else:namePtr=mask(struct.unpack_from('<Q',header,16)[0]);name=read('controller-manager-class-name',namePtr,n).decode()
  from decode_age_actions import namehash
  assert struct.unpack_from('<I',header,24)[0]==namehash(name),'Native class name/hash mismatch';result['controllerManager']={'className':name,'handleGeneration':generation,'virtual78EntryRva':hex(update-a.gamecore_base),'virtual78ActualRva':hex(actual-a.gamecore_base),'bodySha256':sha(body),'classGetterRva':hex(classActual-a.gamecore_base),'qualification':'Exact current source-bound manager and callback; not assumed actor component group until body traced.'}
 if a.follow_core_domain:
  frameSource=read('core-domain-frame-step-source',a.gamecore_base+0x3544d38,44)
  assert frameSource==source(a.reference/'recovered/gamecore-live-executable/libGameCore-live-code.so',0x3544d38,44),'FrameSynchr core-domain source changed'
  core=q('core-domain-pointer',root+0x298);coreVt=q('core-domain-vtable',core)
  entries={}
  for label,offset in [('classGetter18',0x18),('frameStep88',0x88)]:
   fn=q('core-domain-'+label+'-entry',coreVt+offset);rv=fn-a.gamecore_base
   assert any(lo<=fn<fn+16<=hi and 'x'in mode for lo,hi,mode,_ in regions),(label,'not executable')
   bb=read('core-domain-'+label+'-entry-code',fn,16)
   assert bb==source(a.reference/'recovered/gamecore-live-executable/libGameCore-live-code.so',rv,16),(label,'source differs')
   instructions=list(Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(bb,rv))
   entries[label]={'rva':hex(rv),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in instructions]}
  result['coreDomainBoundary']={'source':'FrameSynchr3544d38..60 reads exact GameRoot+298 and calls virtual88 with unchanged integer period+58.','entries':entries,'limits':['Raw interface pointer and source-guarded entry bodies only. No unproved getter return, class descriptor or creator field traversed.','Historical snapshots do not establish current component selection or ordinary-mode policy.']}
 result['status']='observed'
except Exception as ex:result['error']={'type':type(ex).__name__,'message':str(ex)or repr(ex)}
checks=[]
for name,addr,b in anchors:
 try:after=read(name+'-end',addr,len(b),False);checks.append({'name':name,'stable':after==b})
 except Exception as ex:checks.append({'name':name,'stable':False,'error':str(ex)or repr(ex)})
result['anchorChecks']=checks;result['allUsedAnchorsStable']=bool(checks)and all(q['stable']for q in checks);result['reads']=records;(a.output/'structure-context.json').write_text(json.dumps(result,indent=2)+'\n');print(result['status'],'allUsedAnchorsStable',result['allUsedAnchorsStable'],result.get('error',''))
