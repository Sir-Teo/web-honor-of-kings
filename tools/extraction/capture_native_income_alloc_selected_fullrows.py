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
for rv,n in[(0x2ce1188,0x48),(0x2b2b538,0xd4),(0x2b2b520,0x18),(0x2b2c480,0x90),(0x2636374,0x74)]:assert read('IncomeAlloc-source-'+hex(rv),B+rv,n)==data(rv,n)
policy=dict(qualification='HQ phase1 ONLY: current source-owned collection entry1/class/header/flag. No mapentries,rowrefs,rows,fallbackroot or selectedallocationgroup claim.')
battle=q(read('IncomeAlloc-root-BattleLogic3b8',root+0x3b8,8));policy['battleLogic']=hex(battle)
if not battle:policy['stopped']='nullBattleLogic'
else:
 collection=q(read('IncomeAlloc-BattleLogic-collectionB8',battle+0xb8,8));policy['collection']=hex(collection)
 if not collection:policy['stopped']='nullCollection'
 elif not any(lo<=collection and collection+0x30<=hi and 'r'in perm for lo,hi,perm,_ in ranges):policy['stopped']='unmappedCollectionHeader'
 else:
  header=read('IncomeAlloc-collection-header30',collection,0x30);arr=q(header,0x10);count=u(header,0x2c);cap=u(header,0x28);policy['collectionHeader']=dict(rawHex=header.hex(),data10=hex(arr),count2c=count,capacity28=cap)
  if not(2<=count<=64 and count<=cap):policy['stopped']='collectionCountCapacityNotAdmitted;fallbackNotFollowed'
  elif not arr or not any(lo<=arr and arr+48<=hi and 'r'in perm for lo,hi,perm,_ in ranges):policy['stopped']='selectedEntry1StorageUnreadable'
  else:
   raw=read('IncomeAlloc-selected-entry1',arr+0x18,24);manager=q(raw);gen=u(raw,8);policy['selectedEntry1']=dict(rawHex=raw.hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',raw)[0]),pointer=hex(manager),generation=gen,qualification='Generation validity/readability is a stronger passive guard than facade2ce1188.')
   if not manager or not any(lo<=manager and manager+16<=hi and 'r'in perm for lo,hi,perm,_ in ranges):policy['stopped']='nullOrUnreadableManagerHeader'
   else:
    mh=read('IncomeAlloc-manager-first16',manager,16);vp=q(mh);actual=u(mh,12);policy['manager']=dict(headerRawHex=mh.hex(),vtable=hex(vp),generation=actual)
    if actual!=gen:policy['stopped']='managerGenerationMismatch'
    elif not vp or not any(lo<=vp+0x18 and vp+0x20<=hi and 'r'in perm for lo,hi,perm,_ in ranges):policy['stopped']='unreadableManagerClassSlot'
    else:
     fn=q(read('IncomeAlloc-manager-v18-cell',vp+0x18,8));rv=fn-B;policy['manager']['virtual18RVA']=hex(rv)
     if rv not in[0x2b2b520,0x2b2b52c]or not any(lo<=fn and fn+12<=hi and 'x'in perm for lo,hi,perm,_ in ranges):policy['stopped']='unexpectedManagerClassMethod'
     else:
      assert read('IncomeAlloc-manager-v18-source',fn,12)==data(rv,12)
      if rv==0x2b2b52c:
       leaf=q(read('IncomeAlloc-manager-class-cell4ab8080',B+0x4ab8080,8));policy['manager']['classThunkTargetRVA']=hex(leaf-B)
       if leaf-B!=0x2b2b520:policy['stopped']='unexpectedClassThunkTarget'
       else:assert read('IncomeAlloc-manager-class-leaf-source',leaf,12)==data(0x2b2b520,12)
      if 'stopped'not in policy:
       gridHeader=read('IncomeAlloc-manager-map550-header20',manager+0x550,32);flag=read('IncomeAlloc-manager-selector570',manager+0x570,1)[0];policy['mapHeader550']=dict(rawHex=gridHeader.hex(),data=hex(q(gridHeader)),capacity=u(gridHeader,0x18),count=u(gridHeader,0x1c));policy['selector570']=flag;policy['classGetterAdmitted']=True
       if u(gridHeader,0x1c)>u(gridHeader,0x18):policy['nextBranch']='invalidMapCountCapacity;stop'
       elif flag==0:policy['nextBranch']='source2b2c4e8 default inline grid manager+10; rowrefs require separate authorization'
       else:policy['nextBranch']='source2b2c4a4 keyed map550; exact key/search require separate authorization'
assert 'stopped'not in policy and policy.get('classGetterAdmitted')and gen==1 and policy.get('selector570')==0
assert policy['mapHeader550']['data']=='0x0'and policy['mapHeader550']['count']==0 and policy['mapHeader550']['capacity']==0
cell=q(read('IncomeAlloc-current-selector-cell4ab8190',B+0x4ab8190,8));assert cell-B==0x2b2c480;assert read('IncomeAlloc-current-selector-source',cell,0x90)==data(0x2b2c480,0x90)
sourcePath=REF/'volume-0/697ba4fe1b1d5a25.bin';sourceTable=sourcePath.read_bytes();rowCount=u(sourceTable,24);assert rowCount==214
sourceRows={}
for idx in range(rowCount):
 off=152+392*idx;head=sourceTable[off:off+12];ident=u(head);assert ident not in sourceRows;sourceRows[ident]=(idx,off,head)
phase2=dict(selectorCellRVA='0x4ab8190',actualSelectorRVA='0x2b2c480',manager=hex(manager),gridBase=hex(manager+0x10),sourceTablePath=str(sourcePath),sourceTableSHA256=sha(sourceTable),qualification='Only four32B defaultgrid refs and12B rowheaders. Raw rowpointer is not Actorhandle/gen. No392B rows,payout,mode-expAllocID or recipient admission.',references=[])
for gridOffset,target,income in[(0x200,2,1),(0x240,4,1),(0x3c0,2,2),(0x400,4,2)]:
 raw=read('IncomeAlloc-grid-ref-'+hex(gridOffset),manager+0x10+gridOffset,32);ptr=q(raw);rec=dict(gridOffset=hex(gridOffset),expectedTarget=target,expectedIncome=income,rawRefHex=raw.hex(),rawTaggedPointer=hex(struct.unpack_from('<Q',raw)[0]),rowPointer=hex(ptr));phase2['references'].append(rec)
 if not ptr:rec['stopped']='nullRowPointer';phase2['stopped']=rec;break
 if not any(lo<=ptr and ptr+12<=hi and 'r'in perm for lo,hi,perm,_ in ranges):rec['stopped']='rowHeaderUnreadable';phase2['stopped']=rec;break
 head=read('IncomeAlloc-row-header-'+hex(gridOffset),ptr,12);ident,soul,targetFound,incomeFound=struct.unpack('<IIHH',head);rec.update(headerRawHex=head.hex(),rowID=ident,soulID=soul,targetType=targetFound,incomeType=incomeFound)
 if(targetFound,incomeFound)!=(target,income):rec['stopped']='targetIncomeHeaderMismatch';phase2['stopped']=rec;break
 if ident not in sourceRows:rec['stopped']='unknownSourceRowID';phase2['stopped']=rec;break
 idx,off,expected=sourceRows[ident];rec.update(sourceRowIndex=idx,sourceByteOffset=off,sourceHeaderHex=expected.hex(),sourceHeaderEqual=head==expected)
 if head!=expected:rec['stopped']='sourceHeaderMismatch';phase2['stopped']=rec;break
phase2['complete']='stopped'not in phase2 and len(phase2['references'])==4
policy['phase2DefaultGridHeaders']=phase2

assert phase2.get('complete')and[r['rowID']for r in phase2['references']]==[402,404,419,421]
phase3=dict(qualification='Exactly current selected392B rows402/404/419/421 only, no payout/eventhistory/GamePlaySetting/creditmapping/allocation-fulltableclaim.',rows=[])
for rec in phase2['references']:
 ident=rec['rowID'];ptr=int(rec['rowPointer'],16);chunks=[]
 for offset in range(0,392,256):chunks.append(read('IncomeAlloc-fullrow-'+str(ident)+'-'+str(offset),ptr+offset,min(256,392-offset)))
 raw=b''.join(chunks);assert len(raw)==392 and u(raw)==ident;idx,off,_=sourceRows[ident];expected=sourceTable[off:off+392];f=a.output/('IncomeAlloc-row-'+str(ident)+'-full392.bin');f.write_bytes(raw);phase3['rows'].append(dict(ID=ident,pointer=hex(ptr),length=392,sourceRowIndex=idx,sourceByteOffset=off,currentSHA256=sha(raw),sourceSHA256=sha(expected),sourceEqual=raw==expected,differingOffsets=[j for j,(x,y)in enumerate(zip(raw,expected))if x!=y]))
phase3['allSourceEqual']=all(r['sourceEqual']for r in phase3['rows']);policy['phase3WholeRows']=phase3

changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
for rec in phase3['rows']:
 ident=rec['ID'];endRow=b''.join((a.output/('IncomeAlloc-fullrow-'+str(ident)+'-'+str(offset)+'-end.bin')).read_bytes()for offset in range(0,392,256));assert len(endRow)==392;(a.output/('IncomeAlloc-row-'+str(ident)+'-full392-end.bin')).write_bytes(endRow);rec['pairedWholeEqual']=endRow==(a.output/('IncomeAlloc-row-'+str(ident)+'-full392.bin')).read_bytes()
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used)
result=dict(scope='Read-only HQ income allocation header phase1 only. No UI,calls,hooks,writes/mapentries/rowrefs/rows/fallbackroot.',pid=pid,bias=hex(B),root=hex(root),host=hex(host),hostGeneration=u(hh,8),hero=169,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),incomeAllocationPhase1=policy,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts)
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps({k:v for k,v in result.items()if k!='receipts'},indent=2))
