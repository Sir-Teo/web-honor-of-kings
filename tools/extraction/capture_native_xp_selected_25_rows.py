#!/usr/bin/env python3
"""Source-typed passive slot3/CD/configAction sampler; UI belongs to external owner."""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,sys,time
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--samples',type=int,default=2);p.add_argument('--release-file',type=Path);a=p.parse_args();assert 1<=a.samples<=32;a.output.mkdir(parents=True,exist_ok=False)
REF=Path('/Users/teodev/Developer/hok-reference');adb=[str(REF/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';pid=subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip();assert pid.isdecimal();q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0];i=lambda b,o=0:struct.unpack_from('<i',b,o)[0];sha=lambda b:hashlib.sha256(b).hexdigest();dec=lambda v:i(struct.pack('<I',((v>>13)|(v<<19))&0xffffffff))
def maps():return subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{pid}/maps'])
mp=maps();(a.output/'maps-start.txt').write_bytes(mp);ranges=[];bias=[]
for line in mp.decode().splitlines():
 f=line.split();lo,hi=[int(x,16)for x in f[0].split('-')];ranges.append((lo,hi,f[1],line))
 if line.endswith('/app_libs/libGameCore.so')and f[2]=='00000000':bias.append(lo)
assert len(bias)==1;B=bias[0];guards=[];receipts=[];used=[]
def read(name,addr,n,guard=True):
 assert 0<n<=256 and any(lo<=addr and addr+n<=hi and'r'in perms for lo,hi,perms,_ in ranges),(name,hex(addr),n)
 bs=1
 while bs<4096 and addr%(bs*2)==0 and n%(bs*2)==0:bs*=2
 before=time.monotonic_ns();utc=datetime.datetime.now(datetime.timezone.utc).isoformat();b=subprocess.check_output(adb+['exec-out',f"su 0 sh -c 'dd if=/proc/{pid}/mem bs={bs} skip={addr//bs} count={n//bs} 2>/dev/null'"],timeout=5);after=time.monotonic_ns();assert len(b)==n;(a.output/(name+'.bin')).write_bytes(b);receipts.append(dict(name=name,address=hex(addr),length=n,sha256=sha(b),beforeUtc=utc,monotonicBeforeNs=before,monotonicAfterNs=after));used.append((addr,n))
 if guard:guards.append((name,addr,b))
 return b
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
for r,n in[(0x2c48d6c,64),(0x2c48f88,32),(0x2c4971c,64),(0x2d272a8,32)]:assert read('source-'+hex(r),B+r,n)==data(r,n)
alias=q(read('root-got',B+0x49afff0,8));holder=q(read('root-alias',alias,8));root=q(read('root-cell',holder,8));hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);assert u(read('host-generation',host+12,4))==u(hh,8)and u(read('host-cfg',host+0x50,4))==169
sh=read('host-skill-handle',host+0x170,16);skill=q(sh);assert u(read('host-skill-generation',skill+12,4))==u(sh,8);slh=read('slot3-handle',skill+0xc0+3*24,16);slot=q(slh);assert u(read('slot3-generation',slot+12,4))==u(slh,8);frame=q(read('frame-pointer',root+0x3a0,16));read('frame-generation',frame+12,4)
fb=read('frame-paused-body48',frame+0x48,0x40);assert not fb[0]

assert u(fb,0x14)==428 and u(fb,0x38)==28248 and not fb[0]
for rv,n in[(0x2ce1020,0x48),(0x26af65c,0x18),(0x26b02d0,0x80),(0x26b0c94,0x80),(0x26b0cf4,0x28),(0x36a53d0,8),(0x36a720c,8),(0x2fcd504,0x24)]:assert read('XPUnit-source-'+hex(rv),B+rv,n)==data(rv,n)
unitInfo=dict(qualification='Selected entry3 unit class/vector/remap headers ONLY; no vectorentries,rowpointers or sourcecurve selection claim.')
battle=q(read('XPUnit-root-BattleLogic3b8',root+0x3b8,8));unitInfo['battleLogic']=hex(battle)
if not battle:unitInfo['stopped']='nullBattleLogic'
else:
 collection=q(read('XPUnit-BattleLogic-collectionB8',battle+0xb8,8));unitInfo['collection']=hex(collection)
 if not collection:unitInfo['stopped']='nullCollection'
 else:
  h=read('XPUnit-collection-header30',collection,0x30);arr=q(h,0x10);count=u(h,0x2c);cap=u(h,0x28);unitInfo['collectionHeader']=dict(rawHex=h.hex(),data10=hex(arr),count2c=count,capacity28=cap)
  if not(4<=count<=64 and count<=cap):unitInfo['stopped']='countCapacityNotAdmitted;fallbackNotFollowed'
  elif not arr or not any(lo<=arr and arr+96<=hi and 'r'in perm for lo,hi,perm,_ in ranges):unitInfo['stopped']='entry3StorageUnreadable'
  else:
   raw=read('XPUnit-entry3-handle',arr+3*24,24);unit=q(raw);gen=u(raw,8);unitInfo['entry3']=dict(rawHex=raw.hex(),pointer=hex(unit),generation=gen,qualification='Entry generation/readability checks stronger than facade.')
   if not unit:unitInfo['stopped']='nullUnit'
   else:
    head=read('XPUnit-unit-first16',unit,16);vp=q(head);unitInfo['unit']=dict(headerRawHex=head.hex(),vtable=hex(vp),generation=u(head,12))
    if u(head,12)!=gen:unitInfo['stopped']='unitGenerationMismatch'
    else:
     fn=q(read('XPUnit-v18-cell',vp+0x18,8));rv=fn-B;unitInfo['unit']['virtual18RVA']=hex(rv)
     if rv not in[0x26af65c,0x26af668]:unitInfo['stopped']='classGetterMismatch'
     else:
      assert read('XPUnit-v18-source',fn,12)==data(rv,12)
      if rv==0x26af668:
       leaf=q(read('XPUnit-class-cell4a7dd98',B+0x4a7dd98,8));unitInfo['unit']['classLeafRVA']=hex(leaf-B)
       if leaf-B!=0x26af65c:unitInfo['stopped']='classThunkMismatch'
       else:assert read('XPUnit-class-leaf-source',leaf,12)==data(0x26af65c,12)
      if 'stopped'not in unitInfo:
       vector=read('XPUnit-rule-vector10-header20',unit+0x10,32);flag=read('XPUnit-remapFlag30',unit+0x30,1)[0];unitInfo.update(classGetterAdmitted=True,vectorHeader=dict(rawHex=vector.hex(),data10=hex(q(vector)),count2c=u(vector,0x1c),capacity28=u(vector,0x18)),remapFlag30=flag)
contextInfo=dict(qualification='Source-owned root400 handle/gen/installed E7 gate and +10 getter route, no independent CLevelContext class-name claim.')
raw=read('XPUnit-root400-contextHandle',root+0x400,16);ctx=q(raw);contextInfo.update(pointer=hex(ctx),storedGeneration=u(raw,8),rawHandleHex=raw.hex())
if not ctx:contextInfo['stopped']='nullContext'
else:
 head=read('XPUnit-root400-first16',ctx,16);contextInfo['actualGeneration']=u(head,12)
 if u(head,12)!=u(raw,8):contextInfo['stopped']='contextGenerationMismatch'
 else:
  getter=q(read('XPUnit-growth-getter-cell4b37608',B+0x4b37608,8));contextInfo['growthGetterRVA']=hex(getter-B)
  if getter-B!=0x36a720c:contextInfo['stopped']='growthGetterMismatch'
  else:
   assert read('XPUnit-growth-getter-source',getter,8)==data(0x36a720c,8);gate=read('XPUnit-growthE7',ctx+0xe7,1)[0];contextInfo['rawE7']=gate
   if not gate:contextInfo['groupStopped']='sourceGrowthGateFalse'
   else:
    groupGetter=q(read('XPUnit-context-plus10-cell4b370f8',B+0x4b370f8,8));contextInfo['groupGetterRVA']=hex(groupGetter-B)
    if groupGetter-B!=0x36a53d0:contextInfo['groupStopped']='plus10GetterMismatch'
    else:assert read('XPUnit-context-plus10-source',groupGetter,8)==data(0x36a53d0,8);contextInfo['raw98GroupWord']=u(read('XPUnit-context-group98',ctx+0x98,4));contextInfo['sourceRouteAdmitted']=True
from elftools.elf.elffile import ELFFile
lib=REF/'recovered/libil2cpp-valid.so';lf=lib.open('rb');elf=ELFFile(lf);segments=[dict(seg.header)for seg in elf.iter_segments()if seg['p_type']=='PT_LOAD']
def ilsource(r,n):
 seg=next(seg for seg in segments if seg['p_vaddr']<=r and r+n<=seg['p_vaddr']+seg['p_filesz']);lf.seek(r-seg['p_vaddr']+seg['p_offset']);return lf.read(n)
candidates=[]
for line in mp.decode().splitlines():
 f=line.split()
 if line.endswith('/app_libs/libil2cpp.so')and f[2]=='00000000':
  addr=int(f[0].split('-')[0],16)
  if any(lo<=addr+0x53f97f8 and addr+0x53f9870<=hi and 'x'in perms for lo,hi,perms,_ in ranges):candidates.append(addr)
assert len(candidates)==1;IL=candidates[0]
for r,n in [(0x53f97f8,0x78),(0x3cbd264,0x3c)]:assert read('il-source-'+hex(r),IL+r,n)==ilsource(r,n)

assert u(fb,0x14)==428 and u(fb,0x38)==28248 and not fb[0]
assert read('SoulLvlUp-named-loader53fb31c',IL+0x53fb31c,96)==ilsource(0x53fb31c,96)
for rv,n in[(0x3f3bb48,36),(0x3f3bbc0,32),(0x409c5a4,64),(0x26b0c94,0x80)]:assert read('SoulLvlUp-source-'+hex(rv),B+rv,n)==data(rv,n)
tableInfo=dict(qualification='Table158 wrapper/base header ONLY. Candidate74e5... not admitted; no rawbuffer/body rows followed.')
vector=q(read('SoulLvlUp-DT-vector-cell4aa33b8',B+0x4aa33b8,8));tableInfo['vector']=hex(vector)
if not vector:tableInfo['stopped']='nullDTVector'
else:
 arr=q(read('SoulLvlUp-DT-array-pointer',vector,8));tableInfo['array']=hex(arr)
 if not arr:tableInfo['stopped']='nullDTArray'
 else:
  entry=q(read('SoulLvlUp-DT-wrapper-index158',arr+158*8,8));desk=q(read('SoulLvlUp-GameDesk-cell4a87190',B+0x4a87190,8));tableInfo.update(wrapper=hex(entry),desk=hex(desk))
  if not entry or not desk:tableInfo['stopped']='nullWrapperOrDesk'
  else:
   fromDesk=q(read('SoulLvlUp-GameDesk-wrapper70',desk+0x70,8));tableInfo['deskWrapperMatches']=fromDesk==entry
   if fromDesk!=entry:tableInfo['stopped']='DTDeskWrapperMismatch'
   else:
    wrapper=read('SoulLvlUp-wrapper-header20',entry,32);baseTable=q(wrapper,8);override=q(wrapper,0x10);suppress=wrapper[0x18];tableInfo.update(wrapperRawHex=wrapper.hex(),base=hex(baseTable),override=hex(override),suppressBase=suppress)
    if override or suppress:tableInfo['stopped']='overrideOrSuppressedBase'
    elif not baseTable:tableInfo['stopped']='nullBaseTable'
    else:
     header=read('SoulLvlUp-baseTable-header40',baseTable,64);tid=u(header,0x20);stride=u(header,0x18);tableInfo.update(baseHeaderRawHex=header.hex(),id20=tid,stride18=stride,buffer30=hex(q(header,0x30)),size38=u(header,0x38))
     if tid!=158 or stride!=48:tableInfo['stopped']='tableIDOrStrideMismatch'
registration=None
if 'stopped'not in tableInfo:
 assert q(read('il-codegen-callback-slot',IL+0xf7c8d38,8))==IL+0x3cbd264
 assert q(read('il-code-registration-installed',IL+0xf7c9e58,8))==IL+0xefd0c40
 assert q(read('il-metadata-registration-installed',IL+0xf7c9e60,8))==IL+0xefd0cc8
 assert q(read('il-secondary-metadata-registration',IL+0xf7ca320,8))==IL+0xefd0cc8
 reg=read('il-registration-fields-c0-f8',IL+0xefd0c40+0xc0,0x38);fieldCount=q(reg,0x18);fieldPointers=q(reg,0x20);sizeCount=q(reg,0x28);assert fieldCount==sizeCount==58029
 old=(REF/'android-runtime/il2cpp-registrations.bin').read_bytes();assert q(old,0xd8)==fieldCount and q(old,0xe8)==sizeCount
 pointer=q(read('SoulLvlUp-registered-pointer13535',fieldPointers+13535*8,8));raw=read('SoulLvlUp-registered-offsets10',pointer,40);offsets=list(struct.unpack('<10i',raw));candidate=[0,4,8,12,16,24,32,34,36,40]
 registration=dict(ilBias=hex(IL),typeDefIndex=13535,fieldCount=10,fieldOffsets=offsets,fieldOffsetsPointer=hex(pointer),candidateRawOffsets=candidate,registeredUniform8Match=offsets==[v+8 for v in candidate],qualification='Fresh source registration callback/cells/count association; exactly ten indexed registered offsets. No type pointers or schema-body follow.')
 if not registration['registeredUniform8Match']:registration['stopped']='registeredOffsetCandidateMismatch'

assert unitInfo.get('classGetterAdmitted')and unitInfo.get('remapFlag30')==0
assert unitInfo['vectorHeader']['count2c']==25 and unitInfo['vectorHeader']['capacity28']>=25
assert contextInfo.get('sourceRouteAdmitted')and contextInfo['rawE7']==1 and contextInfo['raw98GroupWord']==0
assert 'stopped'not in tableInfo and tableInfo['id20']==158 and tableInfo['stride18']==48 and tableInfo['size38']==22472 and registration['registeredUniform8Match']
sourcePath=REF/'volume-0/74e5d6e686a377f4.bin';sourceBody=sourcePath.read_bytes();assert len(sourceBody)==22472 and sha(sourceBody)=='4402bc48aa724ce2e76f92b62f717d97ed717f70a9a48d8b3ee999a22d615dc7'
array=int(unitInfo['vectorHeader']['data10'],16);buffer=int(tableInfo['buffer30'],16);refs=b''.join(read('XPUnit-selected25-refs-'+str(off),array+off,min(256,800-off))for off in range(0,800,256));assert len(refs)==800;(a.output/'XPUnit-selected25-refs800.bin').write_bytes(refs)
selection=dict(qualification='Actual current25selected DataRefs/within-table aligned48B rows only. Rawcontextselector0 is separate from observed rowdwID/group; no initializer execution/othergroups/XPgrant/callbackclaim.',sourceTablePath=str(sourcePath),sourceSHA256=sha(sourceBody),referenceCount=25,referenceSHA256=sha(refs),rows=[])
selectedRows=[]
for idx in range(25):
 ref=refs[idx*32:(idx+1)*32];ptr=struct.unpack_from('<Q',ref)[0];row=dict(index=idx,rawRefHex=ref.hex(),rawPointer=hex(ptr));selection['rows'].append(row)
 if not(buffer+152<=ptr and ptr+48<=buffer+22472):row['stopped']='RAWrowQOutsideTableBounds;NoTagMaskApplied';selection['stopped']=row;break
 offset=ptr-buffer
 if(offset-152)%48:row['stopped']='rowPointerNot48Aligned';selection['stopped']=row;break
 expected=sourceBody[offset:offset+48];head=read('XPUnit-selected-row-header-'+str(idx),ptr,12);row.update(sourceOffset=offset,sourceRowIndex=(offset-152)//48,headerRawHex=head.hex(),dwID=u(head),dwLevel=u(head,4),Exp=u(head,8),headerSourceEqual=head==expected[:12])
 if head!=expected[:12]:row['stopped']='sourceHeaderMismatch';selection['stopped']=row;break
 body=read('XPUnit-selected-row-full48-'+str(idx),ptr,48);row.update(currentSHA256=sha(body),sourceSHA256=sha(expected),wholeSourceEqual=body==expected)
 if body!=expected:row['stopped']='sourceFullRowMismatch';selection['stopped']=row;break
 selectedRows.append(body)
selection['complete']='stopped'not in selection and len(selectedRows)==25
if selection['complete']:
 full=b''.join(selectedRows);(a.output/'XPUnit-selected25-rows1200.bin').write_bytes(full);ids=sorted(set(r['dwID']for r in selection['rows']));levels=[r['dwLevel']for r in selection['rows']];selection.update(observedGroupIDs=ids,observedLevels=levels,contiguousLevels1To25=levels==list(range(1,26)),ExpByObservedLevel={str(r['dwLevel']):r['Exp']for r in selection['rows']},selectedRowsSHA256=sha(full))
 hvPath=REF/'recovered/arthur-solo/current-hero-xp-header-1029-hv/summary.json';hv=json.loads(hvPath.read_text());values=hv['heroXPHeader']['heroProperty']['decodedROR13'];selection['priorHVComparison']=dict(path=str(hvPath),sha256=sha(hvPath.read_bytes()),nonAtomicSamePausedFrame=hv['frame5c']==u(fb,0x14)and hv['logical80']==u(fb,0x38),level=values['level28'],cap=values['cap2c'],threshold=values['threshold34'],capWithinObservedCount=values['cap2c']<=25,thresholdMatchesObservedLevel=any(r['dwLevel']==values['level28']and r['Exp']==values['threshold34']for r in selection['rows']))

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
refsEnd=b''.join((a.output/('XPUnit-selected25-refs-'+str(off)+'-end.bin')).read_bytes()for off in range(0,800,256));assert refsEnd==refs;(a.output/'XPUnit-selected25-refs800-end.bin').write_bytes(refsEnd)
if selection['complete']:
 rowsEnd=b''.join((a.output/('XPUnit-selected-row-full48-'+str(idx)+'-end.bin')).read_bytes()for idx in range(25));assert rowsEnd==full;(a.output/'XPUnit-selected25-rows1200-end.bin').write_bytes(rowsEnd);selection['pairedReferencesAndRowsEqual']=True
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only actual selected25 DataRefs and aligned named-table15848B rows, with wrapper/registered schema/currentunit/source/pair guards. No othergroups/fallback/UI/functions/hooks/writes.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),xpUnitHeader=unitInfo,sourceContextGroup=contextInfo,table158Header=tableInfo,registration=registration,selectedXP25Rows=selection,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
