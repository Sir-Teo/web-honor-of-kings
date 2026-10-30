#!/usr/bin/env python3
"""Passive bounded Arthur installed commit receiver capture. No target calls."""
import argparse,datetime,hashlib,json,struct,subprocess,sys
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=False)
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
for r,n in [(0x2385180,0x194),(0x35b3e24,0x248),(0x35b1384,0x6c),(0x3df9d84,0x5c),(0x3df4c64,0x104),(0x2388848,0x194)]:assert read('ground-code-'+hex(r),B+r,n)==data(r,n)
mh=ob[0x70:0x88];mptr=q(mh);mhb=read('metadata-holder',mptr,0x28);assert u(mhb,12)==u(mh,8);nav=q(mhb,0x10);nb=read('navigation-instance',nav,0x40);assert u(nb,12)==u(mhb,0x18);count=u(nb,0x2c);assert 0<count<=32;table=read('navigation-map-rows',q(nb,0x10),count*32);records=[];primary=None
for j in range(count):
 key=u(table,j*32);mesh=q(table,j*32+8);mb=read(f'map-{key}-record',mesh,0x240);assert u(mb,12)==u(table,j*32+16);records.append({'key':key,'pointer':hex(mesh),'generation':u(mb,12),'frame1f8':mb[0x1f8],'transformFromGlobal1f9':mb[0x1f9],'enabled1fa':mb[0x1fa],'maskOverride1fb':mb[0x1fb],'bounds178':list(struct.unpack_from('<4i',mb,0x178)),'query190':hex(q(mb,0x190))})
 if key==0:primary=(mesh,mb)
assert primary is not None;mesh,mb=primary
vertexCount=u(mb,0x2c);nodeCount=u(mb,0x174);assert 0<vertexCount<=4096 and 0<nodeCount<=4096
arrayJoins={}
for label,addr,n,oldfile in [('vertices',q(mb,0x10),vertexCount*12,'vertices'),('nodes',q(mb,0x158),nodeCount*68,'nodes')]:
 pieces=[]
 for offset in range(0,n,65536):pieces.append(read(f'primary-{label}-{offset}',addr+offset,min(65536,n-offset)))
 allbytes=b''.join(pieces);old=(ref/f'recovered/native-navigation/solo-primary-nodes-1028-k-b-{oldfile}.bin').read_bytes();arrayJoins[label]={'count':vertexCount if label=='vertices'else nodeCount,'length':n,'sha256':hashlib.sha256(allbytes).hexdigest(),'matchesRetainedFlatNavigation':allbytes==old}
query=q(mb,0x190);qb=read('primary-query-grid',query,0x60);assert q(qb,0x48)==mesh and u(qb,0x50)==u(mb,12)
meshtransform=q(mb,0x228);mt=read('primary-mesh-transform',meshtransform,0xc0);assert u(mt,12)==u(mb,0x230);mv=read('primary-mesh-transform-vtable',q(mt),0xc8);height=q(mv,0xa8);read('primary-height-a8-code',height,0x100)
ground={'metadataHolder':hex(mptr),'holderGeneration':u(mhb,12),'navigationInstance':hex(nav),'navigationGeneration':u(nb,12),'entity1e0':u(en,0x1e0),'entity1e8':u(en,0x1e8),'mapRows':records,'primary':{'mesh':hex(mesh),'meshGeneration':u(mb,12),'arrayJoins':arrayJoins,'queryGrid':hex(query),'queryGridFields30':list(struct.unpack_from('<5i',qb,0x30)),'meshTransform':hex(meshtransform),'meshTransformGeneration':u(mt,12),'meshTransformRawB0B4B8B9':mt[0xb0:0xba].hex(),'heightA8Rva':hex(height-B)}}
# Exact selected point-grid cell and installed height receiver, no target query calls.
columns,rows,cellsize,minx,minz=struct.unpack_from('<5i',qb,0x30);px,pz=-16119,-15768;gx=int((px-minx)/cellsize);gz=int((pz-minz)/cellsize);assert 0<=gx<columns and 0<=gz<rows;flat=gz*columns+gx;cell=read('primary-candidate-grid-cell',q(qb,0x10)+flat*0x54,0x54);tag=u(cell);candidatecount=tag&0x7fff;assert candidatecount<=1024
idsbytes=read('primary-candidate-node-ids',q(cell,4),candidatecount*4)if tag>>30 and candidatecount else cell[4:4+candidatecount*4];ids=list(struct.unpack('<'+'I'*candidatecount,idsbytes));oldgrid=json.loads((ref/'recovered/angela-passive-mark/solo-primary-grid-1028-k-summary.json').read_bytes());assert ids==oldgrid['cells'][flat]
getter90=q(mv,0x90);read('primary-height-position-getter90-code',getter90,0x60);meshpoint=read('primary-mesh-transform-point',q(mt,0x60),16)
ground['primary'].update({'candidate':{'x':px,'y':0,'z':pz,'frame':0},'candidateGridCell':flat,'candidateNodeIds':ids,'candidateNodeIdsMatchRetained':True,'positionGetter90Rva':hex(getter90-B),'meshTransformPosition':list(struct.unpack_from('<iii',meshpoint))})
for r,n in [(0x389b35c,0x24),(0x389b244,0xc4),(0x389aa5c,12),(0x389aa94,8)]:assert read('height-source-'+hex(r),B+r,n)==data(r,n)
worldpoint=read('primary-mesh-transform-world-point78',q(mt,0x78),16);ground['primary'].update({'meshTransformWorldPosition':list(struct.unpack_from('<iii',worldpoint)),'meshTransformParent28':hex(q(mt,0x28)),'meshTransformDirtyBB':mt[0xbb],'heightGetterChain':['389b35c virtual90','389b244 BB0 branch','4b52408 ->389aa5c ->4b52458 ->389aa94','Transform78 cached world point']})
changes=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changes.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid
startlines=mp.decode().splitlines();endlines=end.decode().splitlines();usedStable=all(next((line for line in startlines if int(line.split()[0].split('-')[0],16)<=addr<int(line.split()[0].split('-')[1],16)),None) in endlines for _,addr,_ in guards)
result={'schemaVersion':1,'authority':'Passive bounded source-route capture; no target calls, hooks, writes or UI','pid':int(pid),'bias':hex(B),'root':hex(root),'host':hex(host),'hostGeneration':gen,'entity':hex(entity),'entityGeneration':u(en,12),'entityLocalService138':hex(q(en,0x138)),'entityLocalServiceGeneration140':u(en,0x140),'entityTransformMode28':u(en,0x28),'entityLockYF3':en[0xf3],'entityProperty48':hex(propaddr),'actorProperty268':hex(q(hb,0x268)),'transform':hex(transform),'transformGeneration':u(tf,12),'transformVtable':hex(q(tf)),'transformSetter138':hex(setter),'transformSetter138Rva':hex(setter-B),'transformGetter18Rva':hex(getter-B),'physicalPosition':list(struct.unpack_from('<iii',point)),'globalOwner':hex(owner),'globalRootCallback':hex(callback),'globalRootCallbackRva':hex(callback-B),'globalRootReceiver':hex(receiver),'globalRootReceiverVtable':hex(q(rb)),'globalRootGetter70':hex(getter70),'globalRootGetter70Rva':hex(getter70-B),'globalState':hex(state),'globalActiveIndex':index,'globalActiveObject':hex(world),'globalActiveEntryContract':'Source uses pointer and virtual dispatch, with no generation field','globalActiveVtable':hex(q(worldbytes)),'globalWorldGetter58':hex(worldgetter),'globalWorldGetter58Rva':hex(worldgetter-B),'globalWorldSelector60Rva':hex(selector-B),'globalWorldArrayBase':hex(q(worldbytes,8)),'worldServiceFallbackAlternatives':alternatives,'groundMapCapture':ground,'worldServiceSelectedIdentity':'Unresolved target-thread TLS selector; alternatives are not an actual dispatch observation','stableUsedBytes':not changes,'changedRanges':changes,'mapsEqual':mp==end,'usedMappingsEqual':usedStable,'receipts':receipts};(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2));assert not changes and usedStable
