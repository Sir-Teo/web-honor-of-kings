#!/usr/bin/env python3
"""Passive bounded Arthur installed commit receiver capture. No target calls."""
import argparse,datetime,hashlib,json,struct,subprocess,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--candidate-x',type=int,required=True);p.add_argument('--candidate-z',type=int,required=True);p.add_argument('--candidate-frame',type=int,default=0);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
ref=Path('/Users/teodev/Developer/hok-reference');adb=[str(ref/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';pid=subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip();assert pid.isdecimal()
def maps():return subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps'])
mp=maps();(a.output/'maps-start.txt').write_bytes(mp);ranges=[];biases=[]
for line in mp.decode().splitlines():
 f=line.split();lo,hi=(int(v,16)for v in f[0].split('-'));ranges.append((lo,hi,f[1]))
 if line.endswith('/app_libs/libGameCore.so') and f[2]=='00000000':biases.append(lo)
assert len(biases)==1;B=biases[0];guards=[];receipts=[]
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
def read(name,addr,n,guard=True):
 assert 0<n<=65536 and any(lo<=addr and addr+n<=hi and 'r'in perm for lo,hi,perm in ranges),(name,hex(addr),n)
 bs=1
 while bs<4096 and addr%(bs*2)==0 and n%(bs*2)==0:bs*=2
 b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs={bs} skip={addr//bs} count={n//bs} 2>/dev/null'"]);assert len(b)==n
 (a.output/(name+'.bin')).write_bytes(b);receipts.append({'name':name,'address':hex(addr),'length':n,'sha256':hashlib.sha256(b).hexdigest(),'timeUtc':datetime.datetime.now(datetime.timezone.utc).isoformat()})
 if guard:guards.append((name,addr,b))
 return b
sys.path.insert(0,str(ref/'recovered/angela-s3-particle-transform'));from core_code import data
for r,n in [(0x40fded8,0x130),(0x223e8e8,0x64),(0x3714114,8),(0x40fe164,0x8c),(0x4101fd8,0xd0)]:assert read('code-'+hex(r),B+r,n)==data(r,n)
root=q(read('root-cell',B+0x4c00f50,8));hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);gen=u(hh,8);hb=read('host',host,0x318);assert u(hb,12)==gen and u(hb,0x50)==166
entity=q(hb,0x2f0);en=read('entity',entity,0x200);assert u(en,12)==u(hb,0x2f8)
assert u(en,0x28)==1
propaddr=q(en,0x48);prop=read('entity-transform-property',propaddr,0x58);idx=0
if u(prop,0x50):idx=struct.unpack_from('<H',read('entity-transform-index',q(prop,0x30),4),2)[0]
element=read('entity-transform-element',q(prop,0x10)+idx*24,24);transform=q(element);tf=read('transform',transform,0xc0);assert u(tf,12)==u(element,8)
vt=read('transform-vtable',q(tf),0x140);setter=q(vt,0x138);getter=q(vt,0x18);read('transform-setter-code',setter,0x100);read('transform-getter-code',getter,0x20)
point=read('transform-point',q(tf,0x60),16)
owner=q(read('global-owner-cell',B+0x4d6d438,8));ob=read('global-owner',owner,0x148);callback=q(ob,0x128);read('global-root-callback-code',callback,0x80)
for r,n in [(0x2baa4a0,0x2c),(0x3546be0,16)]:assert read('locator-code-'+hex(r),B+r,n)==data(r,n)
assert q(read('callback-target-slot',B+0x4abf580,8))==B+0x2baa4a0
assert q(read('helper-target-slot',B+0x4b27498,8))==B+0x3546be0
receiver=q(read('global-root-receiver-pointer',root+0x2b0,8));rb=read('global-root-receiver',receiver,0x20);rv=read('global-root-receiver-vtable',q(rb),0x78);getter70=q(rv,0x70);read('global-root-getter70-code',getter70,0x100)
assert getter70==B+0x37102a0
for r,n in [(0x37102a0,0x2c),(0x25307d4,0x14)]:assert read('locator-code-'+hex(r),B+r,n)==data(r,n)
assert q(read('indexed-helper-slot',B+0x4a668c8,8))==B+0x25307d4
state=q(read('global-state-pointer',receiver+0x68,8));statebytes=read('global-state',state,0xb0);active=q(statebytes,0xa8);index=u(read('global-active-index',active,4));assert index<=32
activehandle=read('global-active-handle',active+index*24+8,24);world=q(activehandle);worldbytes=read('global-active-object',world,0x20)
wv=read('global-active-vtable',q(worldbytes),0x68);worldgetter=q(wv,0x58);read('global-world-getter58-code',worldgetter,0x100)
selector=q(wv,0x60);read('global-world-selector60-code',selector,0x100)
assert worldgetter==B+0x2a0e744 and selector==B+0x2a0e770
for r,n in [(0x2a0e744,0x20),(0x2a0e770,0x14),(0x40a5490,0x60),(0x40a53c0,0x1c)]:assert read('selector-code-'+hex(r),B+r,n)==data(r,n)
assert q(worldbytes,8)==state
alternatives=[]
for candidateindex in [0,1]:
 candidate=q(statebytes,candidateindex*40);candidatebytes=read(f'fallback-{candidateindex}-root',candidate,0x240);service=q(candidatebytes,0x238);item={'fallbackSelector':candidateindex,'root':hex(candidate),'service238':hex(service)}
 if service:
  servicebytes=read(f'fallback-{candidateindex}-service',service,0x20);servicevt=read(f'fallback-{candidateindex}-service-vtable',q(servicebytes),0xa0);validate=q(servicevt,0x68);project=q(servicevt,0x98);read(f'fallback-{candidateindex}-validator68-code',validate,0x180);read(f'fallback-{candidateindex}-projector98-code',project,0x180);item.update({'vtable':hex(q(servicebytes)),'validator68Rva':hex(validate-B),'projector98Rva':hex(project-B)})
 alternatives.append(item)
# New source-defined passive query mirror; no target query scope or callback is invoked.
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
assert 0<=a.candidate_frame<256 and all(-(1<<31)<=v<1<<31 for v in [a.candidate_x,a.candidate_z])
for r,n in [(0x35c57c0,0xc8),(0x2b110b8,0x218),(0x2a132dc,0xfc),(0x2a1375c,0x74)]:assert read('query-code-'+hex(r),B+r,n)==data(r,n)
assert q(read('query-callback-slot',B+0x49ef350,16))==B+0x2a133f8
queries=[]
for candidateindex in [0,1]:
 region=q(read(f'region-{candidateindex}-owner-pointer',q(statebytes,candidateindex*40)+0x10,8));regionbytes=read(f'region-{candidateindex}-owner',region,0x130);frame=regionbytes[0x16+a.candidate_frame];gh=read(f'region-{candidateindex}-grid-handle',q(regionbytes,0x118)+frame*24,24);grid=q(gh);gb=read(f'region-{candidateindex}-grid',grid,0x40);assert u(gb,12)==u(gh,8)
 cellsize=struct.unpack_from('<i',gb,0x10)[0];width=u(gb,0x1c);height=u(gb,0x20);assert cellsize>0 and 0<width<=4096 and 0<height<=4096
 uc=Uc(UC_ARCH_ARM64,UC_MODE_ARM);uc.mem_map(0x35c5000,4096);uc.mem_write(0x35c57c0,data(0x35c57c0,0xc8));uc.mem_map(0x100000,4096);uc.mem_map(0x200000,4096);uc.mem_write(0x100000,gb);uc.mem_write(0x100100,bytes([frame])+bytes(15));uc.reg_write(UC_ARM64_REG_X0,0x100000);uc.reg_write(UC_ARM64_REG_X1,0x100100);uc.reg_write(UC_ARM64_REG_X2,(a.candidate_x&0xffffffff)|((a.candidate_z&0xffffffff)<<32));uc.reg_write(UC_ARM64_REG_W3,1000);uc.reg_write(UC_ARM64_REG_LR,0x200000);uc.emu_start(0x35c57c0,0x200000,count=500)
 rect=bytes(uc.mem_read(0x100100,10));sx,sz,nx,nz=struct.unpack_from('<hhhh',rect,2);assert 0<=nx*nz<=16 and 0<=sx<width and 0<=sz<height
 depth=u(regionbytes,0x10);assert depth<63;querybit=1<<(depth+1);visited=set();rows=[]
 for rz in range(max(0,nz)):
  for cx in range(max(0,nx)):
   flat=(sz+rz)*width+sx+cx;assert flat<width*height
   vhaddr=q(gb,0x38)+flat*0x230+9*0x1c+0x1c;vh=read(f'r{candidateindex}-cell-{flat}-category9',vhaddr,0x1c);tag=u(vh);count=tag&0x7fff;assert count<=128
   if not tag>>30:assert count<=1
   handles=read(f'r{candidateindex}-cell-{flat}-nodes',q(vh,4),count*24)if count and tag>>30 else vh[4:4+count*24]
   for j in range(count):
    node=q(handles,j*24);ng=u(handles,j*24+8);item={'cell':flat,'entry':j,'node':hex(node),'generation':ng};rows.append(item)
    if not node:item['skip']='null node';continue
    nb=read(f'r{candidateindex}-cell-{flat}-node-{j}',node,0x38)
    if u(nb,12)!=ng:item['skip']='stale node';continue
    owner=q(nb,0x28);og=u(nb,0x30);item.update({'owner':hex(owner),'ownerGeneration':og,'visitMask10':hex(struct.unpack_from('<Q',nb,0x10)[0])})
    if not owner:item['skip']='null node owner';continue
    ow=read(f'r{candidateindex}-cell-{flat}-owner-{j}',owner,0x30)
    if u(ow,12)!=og:item['skip']='stale node owner';continue
    if struct.unpack_from('<Q',nb,0x10)[0]&querybit or(node,ng)in visited:item['skip']='query visit bit or repeated node';continue
    visited.add((node,ng));block=q(ow,0x18);item['blockAlias18']=hex(block)
    if not block:item['callbackUnresolved']='null alias fallback not executed';continue
    bb=read(f'r{candidateindex}-cell-{flat}-block-header-{j}',block,0x20);bv=read(f'r{candidateindex}-cell-{flat}-block-vtable-{j}',q(bb),0x20);getter=q(bv,0x18);item['blockGetter18Rva']=hex(getter-B)
    if getter-B not in [0x39300a8,0x39300b4]:item['callbackUnresolved']='BlockEntity is-a cast not yet proved for this class';continue
    blockfull=read(f'r{candidateindex}-cell-{flat}-block-{j}',block,0x310);provider=q(blockfull,0x300);pg=u(blockfull,0x308);item.update({'blockClass':'Physics::BlockEntity','provider300':hex(provider),'providerGeneration308':pg})
    if not provider:item['providerStatus']='null provider handle appended by source';continue
    pb=read(f'r{candidateindex}-cell-{flat}-provider-{j}',provider,0x60)
    if u(pb,12)!=pg:item['providerStatus']='stale provider handle appended by source';continue
    pv=read(f'r{candidateindex}-cell-{flat}-provider-vtable-{j}',q(pb),0x98);item.update({'providerStatus':'valid provider handle','providerVtable':hex(q(pb)),'providerPredicate70Rva':hex(q(pv,0x70)-B),'providerProjection90Rva':hex(q(pv,0x90)-B)})
 queries.append({'fallbackIndex':candidateindex,'regionOwner':hex(region),'candidate':{'x':a.candidate_x,'z':a.candidate_z,'frame':a.candidate_frame},'radius':1000,'resolvedGridFrame':frame,'grid':hex(grid),'gridGeneration':u(gb,12),'gridParameters':list(struct.unpack_from('<7i',gb,0x10)),'rectangle':{'startX':sx,'startZ':sz,'countX':nx,'countZ':nz},'scopeDepthBefore':depth,'preparedQueryBit':hex(querybit),'rows':rows,'limits':['Passive mirror only; no query masks, lists or callback state were written.','Actual target-thread world/TLS selection unresolved.','Snapshot callbacks and provider geometry were not executed.']})
# Read only source-defined category9 tag words, not arbitrary memory or other categories.
strideguards=[]
def readtags(name,base,stride,count,guard=True):
 assert 0<count<=4096 and stride==0x230
 for i in range(count):assert any(lo<=base+i*stride and base+i*stride+4<=hi and 'r'in perm for lo,hi,perm in ranges)
 offsets=' '.join(str((base+i*stride)//4)for i in range(count));cmd=f"su 0 sh -c 'for offset in {offsets}; do dd if=/proc/{pid}/mem bs=4 skip=$offset count=1 2>/dev/null; done'"
 b=subprocess.check_output(adb+['exec-out',cmd]);assert len(b)==count*4;(a.output/(name+'.bin')).write_bytes(b);receipts.append({'name':name,'address':hex(base),'stride':stride,'count':count,'elementLength':4,'length':len(b),'sha256':hashlib.sha256(b).hexdigest(),'timeUtc':datetime.datetime.now(datetime.timezone.utc).isoformat()})
 if guard:strideguards.append((name,base,stride,count,b))
 return b
fullcounts=[]
for query in queries:
 i=query['fallbackIndex'];gp=int(query['grid'],16);cells=q(read(f'fullgrid-{i}-cells-pointer',gp+0x38,8));width=query['gridParameters'][3];height=query['gridParameters'][4];tags=readtags(f'fullgrid-{i}-category9-tags',cells+9*0x1c+0x1c,0x230,width*height);counts=[u(tags,j*4)&0x7fff for j in range(width*height)];fullcounts.append({'fallbackIndex':i,'regionOwner':query['regionOwner'],'grid':query['grid'],'gridGeneration':query['gridGeneration'],'gridParameters':query['gridParameters'],'candidateFrame':query['candidate']['frame'],'resolvedFrame':query['resolvedGridFrame'],'cellCount':len(counts),'category9Counts':counts,'nonemptyCells':[{'cellIndex':j,'category9Count':v}for j,v in enumerate(counts)if v],'scope':'Source-defined complete grid category9 count headers only; nonempty providers not read or inferred'})
for r,n in [(0x2385180,0x194),(0x37140fc,8),(0x392e3f4,8)]:assert read('ground-code-'+hex(r),B+r,n)==data(r,n)
assert q(read('ground-callback-slot',B+0x4a54c30,8))==B+0x2385180
metadatahandle=ob[0x70:0x88];metadataptr=q(metadatahandle);metagen=u(metadatahandle,8);metadata={'handlePointer':hex(metadataptr),'generation':metagen,'entity1e0':u(en,0x1e0),'entity1e8':u(en,0x1e8),'callbackRva':'0x2385180','validHolder':False,'validNavigationReceiver':False}
if metadataptr:
 metadataholder=read('ground-metadata-holder',metadataptr,0x28);metadata['validHolder']=u(metadataholder,12)==metagen
 if metadata['validHolder']:
  navptr=q(metadataholder,0x10);navgen=u(metadataholder,0x18);metadata.update({'navigationReceiver':hex(navptr),'navigationGeneration':navgen})
  if navptr:
   navbytes=read('ground-navigation-receiver',navptr,0x40);metadata['validNavigationReceiver']=u(navbytes,12)==navgen
   if metadata['validNavigationReceiver']:
    nv=read('ground-navigation-vtable',q(navbytes),0x20);metadata['navigationClassGetter18Rva']=hex(q(nv,0x18)-B)
changes=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changes.append(name)
for name,base,stride,count,b in strideguards[:]:
 if readtags(name+'-end',base,stride,count,False)!=b:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
startlines=mp.decode().splitlines();endlines=end.decode().splitlines();usedStable=all(next((line for line in startlines if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None) in endlines for _,addr,_ in guards)
usedStable=usedStable and all(next((line for line in startlines if int(line.split()[0].split('-')[0],16)<=base+i*stride<int(line.split()[0].split('-')[1],16)),None) in endlines for _,base,stride,count,_ in strideguards for i in range(count))
result={'schemaVersion':1,'authority':'Passive bounded source-route capture; no target calls, hooks, writes or UI','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'entity':hex(entity),'entityGeneration':u(en,12),'entityLocalService138':hex(q(en,0x138)),'entityLocalServiceGeneration140':u(en,0x140),'entityTransformMode28':u(en,0x28),'entityLockYF3':en[0xf3],'entityProperty48':hex(propaddr),'actorProperty268':hex(q(hb,0x268)),'transform':hex(transform),'transformGeneration':u(tf,12),'transformVtable':hex(q(tf)),'transformSetter138':hex(setter),'transformSetter138Rva':hex(setter-B),'transformGetter18Rva':hex(getter-B),'physicalPosition':list(struct.unpack_from('<iii',point)),'globalOwner':hex(owner),'globalRootCallback':hex(callback),'globalRootCallbackRva':hex(callback-B),'globalRootReceiver':hex(receiver),'globalRootReceiverVtable':hex(q(rb)),'globalRootGetter70':hex(getter70),'globalRootGetter70Rva':hex(getter70-B),'globalState':hex(state),'globalActiveIndex':index,'globalActiveObject':hex(world),'globalActiveEntryContract':'Source uses pointer and virtual dispatch, with no generation field','globalActiveVtable':hex(q(worldbytes)),'globalWorldGetter58':hex(worldgetter),'globalWorldGetter58Rva':hex(worldgetter-B),'globalWorldSelector60Rva':hex(selector-B),'globalWorldArrayBase':hex(q(worldbytes,8)),'worldServiceFallbackAlternatives':alternatives,'groundMetadataReceiver':metadata,'fullCategory9GridCounts':fullcounts,'preparedRegionQueries':queries,'worldServiceSelectedIdentity':'Unresolved target-thread TLS selector; alternatives are not an actual dispatch observation','stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k not in ['receipts','fullCategory9GridCounts','preparedRegionQueries']},indent=2));print(json.dumps([{'fallbackIndex':c['fallbackIndex'],'cellCount':c['cellCount'],'nonemptyCells':c['nonemptyCells']}for c in fullcounts],indent=2));assert not changes and usedStable
