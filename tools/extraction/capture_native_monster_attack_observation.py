#!/usr/bin/env python3
"""Bounded passive current-owned Jaguar observation; optional ordinary UI pause."""
from pathlib import Path
import argparse,subprocess,struct,json,hashlib,time,datetime,sys
p=argparse.ArgumentParser();p.add_argument('--output',type=Path,required=True);p.add_argument('--samples',type=int,default=1);p.add_argument('--poll-seconds',type=float,default=0);p.add_argument('--freeze-on-root',action='store_true');p.add_argument('--ready-file',type=Path);a=p.parse_args();assert 1<=a.samples<=32 and 0<=a.poll_seconds<=8;a.output.mkdir(exist_ok=False,parents=True)
REF=Path('/Users/teodev/Developer/hok-reference');ADB=[str(REF/'android-runtime/sdk/platform-tools/adb'),'-s','emulator-5554'];pkg='com.levelinfinite.sgameGlobal.midaspay';base=REF/'recovered/arthur-solo/monster-attack-paused-preflight-1029-id';s=json.loads((base/'summary.json').read_text());B=int(s['bias'],16);pid=subprocess.check_output(ADB+['shell','pidof',pkg],text=True).strip();assert pid==s['pid'];q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0];dec=lambda v:struct.unpack('<i',struct.pack('<I',((v>>13)|(v<<19))&0xffffffff))[0];sha=lambda b:hashlib.sha256(b).hexdigest()
def maps():return subprocess.check_output(ADB+['exec-out',f'su 0 cat /proc/{pid}/maps'])
mp=maps();(a.output/'maps-start.txt').write_bytes(mp);ranges=[]
for line in mp.decode().splitlines():
 f=line.split();lo,hi=map(lambda x:int(x,16),f[0].split('-'));ranges.append((lo,hi,f[1],line))
assert any(lo==B and line.endswith('/app_libs/libGameCore.so')for lo,hi,p,line in ranges)
receipts=[];used=[];seq=0

def batch(parts):
 global seq
 for name,addr,n in parts:assert 0<n<=256 and any(lo<=addr and addr+n<=hi and 'r'in p for lo,hi,p,_ in ranges),(name,hex(addr),n)
 cmd='; '.join(f'dd if=/proc/{pid}/mem bs=1 skip={addr} count={n} 2>/dev/null'for _,addr,n in parts)
 t=time.monotonic_ns();utc=datetime.datetime.now(datetime.timezone.utc).isoformat();b=subprocess.check_output(ADB+['exec-out',f"su 0 sh -c '{cmd}'"],timeout=8);end=time.monotonic_ns();assert len(b)==sum(n for _,_,n in parts)
 out={};o=0
 for name,addr,n in parts:
  z=b[o:o+n];o+=n;file=f'{seq:04d}-{name}.bin';seq+=1;(a.output/file).write_bytes(z);out[name]=z;used.append((addr,n));receipts.append(dict(file=file,name=name,address=hex(addr),length=n,sha256=sha(z),beforeUtc=utc,monotonicBeforeNs=t,monotonicAfterNs=end))
 return out
R={r['name']:r for r in s['receipts']if not r['name'].endswith('-end')};stableNames=['root-got','root-alias','root-cell','host-context','host-holder','host-handle','root-battle-logic3b8','battle-map-handle88','map-generation','map-group-vector140','chain-spawner-header-2','chain-spawner-embedded-handle-2','chain-tracked-header-2','chain-tracked-wrapper-handle-2','chain-wrapper-actor-handle10-2','host-ValueProperty188','jag-ValueProperty188','host-Entity2f0','jag-Entity2f0','jag-Skill170']
expect={n:(base/(n+'.bin')).read_bytes()for n in stableNames};parts=[(n,int(R[n]['address'],16),R[n]['length'])for n in stableNames]
# Actual source bytes from already selected class/getter and ownership paths are freshly equal.
sourceNames=['preflight-source-0x40d46cc','preflight-source-0x2fd18cc','preflight-source-0x389aa8c','preflight-source-0x2d0ef14','preflight-source-0x2d2b52c']
for n in sourceNames:
 r=R[n];v=batch([(n,int(r['address'],16),r['length'])])[n];assert v==(base/(n+'.bin')).read_bytes()
frame=q((base/'frame-pointer.bin').read_bytes());host=int(s['host'],16);jag=int(s['ownedJag']['actor']['pointer'],16);skill=int(s['attack']['skill']['pointer'],16);buff=int(s['attack']['buffComponent']['pointer'],16)
actors=[]
for label,info in zip(['host','jag'],s['baseline']):
 actors.append((label,int(info['actor'],16),info['generation'],int(info['value']['pointer'],16),info['value']['generation'],int(info['entity']['transform']['pointer'],16),info['entity']['transform']['generation']))
identityParts=parts+[(label+'-actorGen',actor+12,4)for label,actor,_,_,_,_,_ in actors]+[(label+'-valueGen',val+12,4)for label,_,_,val,_,_,_ in actors]+[(label+'-transformGen',tf+12,4)for label,_,_,_,_,tf,_ in actors]
samples=[];started=time.monotonic();accepted=None;error=None
try:
 while len(samples)<a.samples or (a.poll_seconds and time.monotonic()-started<a.poll_seconds):
  if a.poll_seconds and time.monotonic()-started>=a.poll_seconds:break
  t0=time.monotonic_ns();v=batch(identityParts)
  for n in stableNames:assert v[n]==expect[n],('changed ownership',n)
  for label,actor,gen,val,vg,tf,tg in actors:assert u(v[label+'-actorGen'])==gen and u(v[label+'-valueGen'])==vg and u(v[label+'-transformGen'])==tg
  pp=[('frame',frame+0x48,0x40),('currentUse',skill+0x78,16),('activeBuff',buff+0x48,32)]
  for label,_,_,val,_,tf,_ in actors:pp.extend([(label+'-hp',val+0xb8,4),(label+'-pointptr',tf+0x60,8)])
  z=batch(pp);row=dict(frame5c=u(z['frame'],0x14),logical80=u(z['frame'],0x38),running48=bool(z['frame'][0]),buffCount=u(z['activeBuff'],0x1c),hp={label:dec(u(z[label+'-hp']))for label,_,_,_,_,_,_ in actors},usePointer=hex(q(z['currentUse'])),useStoredGeneration=u(z['currentUse'],8))
  pos=batch([(label+'-point',q(z[label+'-pointptr']),16)for label,_,_,_,_,_,_ in actors]);row['positions']={label:list(struct.unpack_from('<iii',pos[label+'-point']))for label,_,_,_,_,_,_ in actors}
  use=q(z['currentUse'])
  if use:
   h=batch([('useHeader',use,16)])['useHeader'];row['useActualGeneration']=u(h,12)
   if u(h,12)==u(z['currentUse'],8):
    slot=batch([('useV18',q(h)+0x18,8),('useAction',use+0x28,16),('useRow',use+0x88,8)])
    fn=q(slot['useV18']);rv=fn-B;row['useClassGetterRVA']=hex(rv);assert rv in[0x2d2b52c,0x2d2b538]
    sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data
    assert batch([('useV18source',fn,12)])['useV18source']==data(rv,12)
    if rv==0x2d2b538:assert q(batch([('classThunk',B+0x4ad0710,8)])['classThunk'])==B+0x2d2b52c
    cfg=q(slot['useRow']);row['skillID']=u(batch([('skillRowHeader',cfg,16)])['skillRowHeader'])if cfg else None
    action=q(slot['useAction']);row['actionPointer']=hex(action);row['actionStoredGeneration']=u(slot['useAction'],8)
    if action:
     ah=batch([('actionHeader',action,16)])['actionHeader'];row['actionActualGeneration']=u(ah,12)
     if u(ah,12)==u(slot['useAction'],8):
      ac=batch([('actionRaw108',action+0x108,0x20),('actionDepth144',action+0x144,8),('actionFlags230',action+0x230,12),('actionResource18',action+0x18,16)])
      row.update(actionRaw108=u(ac['actionRaw108']),rate=list(struct.unpack_from('<qq',ac['actionRaw108'],8)),length120=u(ac['actionRaw108'],0x18),depth144=u(ac['actionDepth144']),current148=u(ac['actionDepth144'],4),flags230=ac['actionFlags230'].hex())
      resource=q(ac['actionResource18']);row['resource']=hex(resource)
      if resource:
       rh=batch([('resourceHeader',resource,16)])['resourceHeader'];assert u(rh,12)==u(ac['actionResource18'],8)
       tmpl=q(batch([('resourceTemplate10',resource+0x10,8)])['resourceTemplate10']);tb=batch([('templateHeader70',tmpl,0x70)])['templateHeader70'];row.update(template=hex(tmpl),templateLength8=u(tb,8),templateName10=hex(struct.unpack_from('<Q',tb,0x10)[0]),templateTrackCount3c=u(tb,0x3c))
      if row['skillID'] and 20600<=row['skillID']<20700:accepted=row
  row['durationMs']=(time.monotonic_ns()-t0)/1e6;samples.append(row);(a.output/'samples.json').write_text(json.dumps(samples,indent=2)+'\n');print(json.dumps(row),flush=True)
  if a.ready_file and not a.ready_file.exists():a.ready_file.write_text('first guarded sample ready\n')
  assert row['hp']['host']>=2018 and row['hp']['jag']>800,'HP safety stop'
  if accepted and a.freeze_on_root:
   r=subprocess.run([sys.executable,'tools/interaction/drive_android_joystick.py','--tap','215','280','--execute','--output',str(a.output/'freeze-ui.json')],capture_output=True,text=True,timeout=8);assert r.returncode==0,r.stderr
   row['freezeUI']=str(a.output/'freeze-ui.json');break
  if not a.poll_seconds and len(samples)>=a.samples:break
except Exception as e:error=repr(e)
finally:
 end=maps();(a.output/'maps-end.txt').write_bytes(end);endlines=set(end.decode().splitlines());stable=all(any(lo<=addr and addr+n<=hi and line in endlines for lo,hi,p,line in ranges)for addr,n in used);assert subprocess.check_output(ADB+['shell','pidof',pkg],text=True).strip()==pid
 result=dict(scope='IA C+D bounded passive observation; active clocks/HP deliberately mutable, source-owned identity endpoints checked every batch. Optional ordinary UI pause on accepted root only.',pid=pid,bias=hex(B),root=s['root'],samples=samples,accepted=accepted,error=error,usedMappingsEqual=stable,mapsEqual=mp==end,receipts=receipts,limits=['Sequential batches, no exact tick-time or HP-request timestamp claim.','No child-manager traversal or cadence window.'])
 (a.output/'summary.json').write_text(json.dumps(result,indent=2)+'\n')
 if error:raise RuntimeError(error)
 assert stable
