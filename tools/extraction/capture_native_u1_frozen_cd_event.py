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
alias=q(read('root-got',B+0x49afff0,8));holder=q(read('root-alias',alias,8));root=q(read('root-cell',holder,8));hc=q(read('host-context',root+0x2c8,8));hp=q(read('host-holder',hc+0xa8,8));hh=read('host-handle',hp+0xe0,16);host=q(hh);assert u(read('host-generation',host+12,4))==u(hh,8)and u(read('host-cfg',host+0x50,4))==166
sh=read('host-skill-handle',host+0x170,16);skill=q(sh);assert u(read('host-skill-generation',skill+12,4))==u(sh,8);slh=read('slot3-handle',skill+0xc0+3*24,16);slot=q(slh);assert u(read('slot3-generation',slot+12,4))==u(slh,8);frame=q(read('frame-pointer',root+0x3a0,16));read('frame-generation',frame+12,4)
currentHandles=read('current-slot-config-CD-handles',slot+0xe0,0x30);currentCfg=q(currentHandles);currentCd=q(currentHandles,0x18);cfgHeader=read('current-config-header',currentCfg,0xa0,False);assert u(cfgHeader,12)==u(currentHandles,8);row=q(cfgHeader,0x88);rowBytes=b''.join(read('current16630-row-'+str(off),row+off,min(256,1088-off))for off in range(0,1088,256));assert u(rowBytes)==16630;cdHead=read('current-CD-header',currentCd,0x60,False);assert u(cdHead,12)==u(currentHandles,0x20);cdVT=read('current-CD-vtable',q(cdHead),0x80);getCd=q(cdVT,0x70);assert B<=getCd<B+0x4a00000;getCdCode=read('current-CD-virtual70-code',getCd,0x80);assert getCdCode==data(getCd-B,0x80);cfgVT=read('current-config-vtable',q(cfgHeader),0x100);cfgMethods={}
for off in[0x70,0x78,0x88,0xf0]:
 fn=q(cfgVT,off);assert B<=fn<B+0x4a00000;assert read('current-config-method-'+hex(off),fn,64)==data(fn-B,64);cfgMethods[hex(off)]=hex(fn-B)
owner110=q(read('slot3-owner110-pointer',slot+0x110,8));read('slot3-owner110-header',owner110,0xa0)
currentCDSource={'configMethods':cfgMethods,'owner110':hex(owner110),'rowPointer':hex(row),'rowSha256':sha(rowBytes),'cooldownC0':i(rowBytes,0xc0),'growthSelector150':i(rowBytes,0x150),'growth154':i(rowBytes,0x154),'getCdVirtual70':hex(getCd-B),'cacheDisable38':cdHead[0x38]}
freezeHandle=read('frozen-context-action-handle',currentCfg+0x28,16);frozenAction=q(freezeHandle);frozenActionInfo=None
if frozenAction:
 fa=b''.join(read('frozen-action-'+str(off),frozenAction+off,min(256,0x250-off))for off in range(0,0x250,256));assert u(fa,12)==u(freezeHandle,8);actorCount=u(fa,0x170)&0x7fff;assert actorCount>0;actorBase=q(fa,0x174)if u(fa,0x170)>>30 else frozenAction+0x174;actor0Handle=read('frozen-action-actor0-handle',actorBase,24);assert q(actor0Handle)==host and u(actor0Handle,8)==u(hh,8);trackCount=u(fa,0x1ac);assert trackCount==19;trackArray=q(fa,0x190);trackInfo=[]
 for tid in[6,7,18]:
  trh=read(f'frozen-track{tid}-handle',trackArray+tid*24,24);tr=q(trh);trb=read(f'frozen-track{tid}-runtime',tr,0x80);assert u(trb,12)==u(trh,8)and q(trb,0x50)==frozenAction;tp=q(trb,0x10);tb=read(f'frozen-track{tid}-template',tp,0x80);entry={'track':tid,'runtime':hex(tr),'generation':u(trh,8),'active7b':bool(trb[0x7b]),'eligible79':bool(trb[0x79]),'finished7c':bool(trb[0x7c]),'template68':tb[0x68],'template69':tb[0x69],'template6a':tb[0x6a]}
  if tid==7:
   ew=u(trb,0x18);assert ew&0x7fff==1;ev= q(read('frozen-track7-event-pointer',q(trb,0x1c),8))if ew>>30 else q(trb,0x1c);eb=read('frozen-track7-event',ev,0x80);et=q(eb,0x10);etb=read('frozen-track7-event-template',et,0x70);evt=q(eb);b0=q(read('frozen-track7-event-virtualB0',evt+0xb0,8));assert b0 in[B+0x2e2cb18,B+0x2e2c8b0];assert read('frozen-track7-actual-virtualB0-code',b0,64)==data(b0-B,64);entry.update(event=hex(ev),eventTemplate=hex(et),eventVirtualB0=hex(b0-B),actor0Cached=hex(q(eb,0x38)),skillComponentCached=hex(q(eb,0x50)),inputContextCached=hex(q(eb,0x68)),inputContextGeneration=u(eb,0x70),target48=u(etb,0x48),ratio50=u(etb,0x50),override5c=u(etb,0x5c),specified58=u(etb,0x58),defaultFlags60_66=etb[0x60:0x67].hex())
  trackInfo.append(entry)
 bag=q(fa,0x1d0);bagHead=read('frozen-action-bag-header',bag,0x60);countWord=u(bagHead,0x10);count=countWord&0x7fff;assert count<=64;rowBase=q(bagHead,0x14)if countWord>>30 else bag+0x14;rows=b''.join(read('frozen-action-bag-rows-'+str(off),rowBase+off,min(256,count*0x90-off))for off in range(0,count*0x90,256));keyCell=q(read('SkillUseContext-key-GOT49b0070',B+0x49b0070,8));keyPtr=q(read('SkillUseContext-key-cell',keyCell,8));keyRaw=read('SkillUseContext-key-value',keyPtr,16);matched=[j for j in range(count)if rows[j*0x90:j*0x90+16]==keyRaw];assert len(matched)==1;selectedRow=rows[matched[0]*0x90:(matched[0]+1)*0x90];typeInfoAlias=q(read('SkillUseContext-typeinfo-alias4a57378',B+0x4a57378,8));expectedTypeInfo=q(read('SkillUseContext-typeinfo-cell',typeInfoAlias,8));assert q(selectedRow,0x38)==expectedTypeInfo;assert u(selectedRow,0x34)==0;inputCtx=q(selectedRow,0x10);inputGen=u(selectedRow,0x18);inputBytes=read('frozen-key49b0070-context',inputCtx,0xd0);assert u(inputBytes,12)==inputGen;inputVT=read('frozen-key49b0070-context-vtable',q(inputBytes),0x28);frozenActionInfo={'actor0':hex(q(actor0Handle)),'tracks':trackInfo,'expectedTypeInfo':hex(expectedTypeInfo),'variantTypeInfoMatches':True,'variantInlineStorage24':0,'contextPointer':hex(inputCtx),'contextGeneration':inputGen,'contextSlotC8':u(inputBytes,0xc8),'contextVptr':hex(q(inputBytes)),'pointer':hex(frozenAction),'generation':u(fa,12),'current148':u(fa,0x148),'duration120':u(fa,0x120),'rootFlag23a':fa[0x23a],'bag':hex(bag),'count':count,'rowBase':hex(rowBase),'keyPtr':hex(keyPtr),'keyHex':keyRaw.hex(),'exactKeyMatches':matched}
ready=dict(pid=pid,bias=hex(B),root=hex(root),host=hex(host),slot3=hex(slot));(a.output/'ready.json').write_text(json.dumps(ready));print('READY',flush=True)
if a.release_file:
 deadline=time.monotonic()+30
 while not a.release_file.exists():
  assert time.monotonic()<deadline,'Host release timeout';time.sleep(.02)
samples=[]
for x in range(a.samples):
 prefix=f'sample-{x:02d}';sb=read(prefix+'-slot0-e0',slot,0xe0,False);handles=read(prefix+'-slot-e0-110',slot+0xe0,0x30,False);assert u(sb,12)==u(slh,8);cd=q(handles,0x18);cdGen=u(handles,0x20);cb=read(prefix+'-cd',cd,0x60,False);assert u(cb,12)==cdGen and q(cb,0x18)==slot
 cfg=q(handles);cfgGen=u(handles,8);cf=read(prefix+'-config',cfg,0xa0,False);assert u(cf,12)==cfgGen;row=q(cf,0x88);sid=u(read(prefix+'-config-id',row,4,False));act=q(cf,0x28);actGen=u(cf,0x30);actinfo=None
 if act:
  ah=read(prefix+'-action-header',act,0x30,False)
  if u(ah,12)==actGen:
   ab=read(prefix+'-action-clock',act+0x100,0x50,False);flags=read(prefix+'-action-flags230',act+0x230,16,False);actinfo=dict(pointer=hex(act),generation=actGen,template=hex(q(ah,0x18)),delta108=u(ab,8),current148=u(ab,0x48),duration120=u(ab,0x20),ended231=bool(flags[1]),stop237=bool(flags[7]))
 fb=read(prefix+'-frame48-88',frame+0x48,0x40,False);samples.append(dict(index=x,slot=hex(slot),rank=i(sb,0x10),ready35=bool(sb[0x35]),cfg=hex(cfg),cfgVptr=hex(q(cf)),skillId=sid,cd=hex(cd),remaining3c=dec(u(cb,0x3c)),total40=dec(u(cb,0x40)),cache44=dec(u(cb,0x44)),action=actinfo,frameRunning48=bool(fb[0]),frame5c=u(fb,0x14),logical80=u(fb,0x38),firstReadReceipt=receipts[-(5+(3 if actinfo else 0))]['name']))
changed=[]
for name,addr,b in guards[:]:
 if read(name+'-end',addr,len(b),False)!=b:changed.append(name)
end=maps();(a.output/'maps-end.txt').write_bytes(end);assert subprocess.check_output(adb+['shell','pidof',pkg],text=True).strip()==pid;endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,_,line in ranges)for addr,n in used);result=dict(scope='Sequential typed slot3/currentconfig/CD/action passive observations. UI controls external. No target calls/hooks/writes.',**ready,frozenActionInfo=frozenActionInfo,currentCDSource=currentCDSource,samples=samples,stableUsedBytes=not changed,changedRanges=changed,mapsEqual=mp==end,usedMappingsEqual=stable,receipts=receipts,qualification='Sequential reads are notatomic; no retiredp action equality. Action observed onlyifconfighandle generation valid. Currentpatchedruntimevariant retained; resourceversion12.1.1.6.')
(a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n');assert not changed and stable;print(json.dumps(samples,indent=2))
