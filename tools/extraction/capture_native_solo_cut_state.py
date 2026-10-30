#!/usr/bin/env python3
"""Finite source SNavigation cut list and typed primary mesh current/backup arrays. Passive only."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff;u=lambda b,o=0:struct.unpack_from('<I',b,o)[0];sha=lambda b:hashlib.sha256(b).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('--prefix',required=True);a=p.parse_args();assert a.prefix.startswith('solo-cut-state-')and a.prefix.replace('-','').isalnum()
 root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/native-navigation';adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source
 prior=json.loads((root/'public/reference/native-navigation/solo-walking-endpoint.json').read_text());expected=prior['context'];assert expected['hero']==169 and expected['generation']==14
 maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat','/proc/3236/maps'],text=True);assert any(l.startswith(f'{BASE:x}-')and l.endswith('/libGameCore.so')for l in maps.splitlines());mp=out/(a.prefix+'.maps');assert not mp.exists();mp.write_text(maps)
 caps=[];guards=[];result={'schemaVersion':1,'authority':'Finite source-derived Solo navigation cut/current/backup arrays, passive procfs only; no calls/writes/hooks/input/heap scans.','status':'stopped'}
 def read(name,address,length,guard=True):
  assert 0<address<0x1000000000000 and 0<length<=262144
  path=out/(a.prefix+'-'+name+'.bin');assert not path.exists();subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(address),'--length',str(length),'--output',str(path)],check=True,stdout=subprocess.DEVNULL);b=path.read_bytes();r=json.loads(path.with_suffix('.bin.json').read_text());assert len(b)==length and sha(b)==r['sha256'];caps.append({'name':name,'receipt':r})
  if guard:guards.append((name,address,b))
  return b
 try:
  for name,rva,n in [('cut-register',0x35baeec,0x50),('cut-dirty-route',0x35bafa4,0x30),('mesh-backup-producer',0x3df816c,0xd4),('cut-class-getter',0x35e5ed0,0x18),('world-singleton',0x223e8e8,0x64)]:assert read('code-'+name,BASE+rva,n)==source(rva,n),'Code changed'
  nr=q(read('root-cell',BASE+0x4c00f50,8));assert nr==int(expected['root'],16),'Solo root changed'
  hc=q(read('host-context',nr+0x2c8,8));hp=q(read('host-pointer',hc+0xa8,8));ah=read('host-actor-handle',hp+0xe0,16);actor=q(ah);gen=u(ah,8);assert actor==int(expected['host'],16)and gen==14,'Host changed'
  identity=read('host-identity',actor+0xc,0x50);assert u(identity)==gen and u(identity,0x44)==169 and u(identity,0x4c)==0
  world=q(read('world-singleton',BASE+0x4d6d438,8));assert world==int(prior['movementFallback']['world'],16)
  nh=read('world-nav-handle',world+0x70,16);nav=q(nh);ng=u(nh,8);assert nav==int(prior['navigation']['sNavigation'],16);nb=read('navigation-header',nav,0xe0);assert u(nb,0xc)==ng
  ph=nb[0x10:0x28];instance=q(ph);ig=u(ph,8);ih=read('primary-instance-header',instance,0x30);assert u(ih,0xc)==ig;count=u(ih,0x2c);assert 0<count<=32;entries=read('primary-map-entries',q(ih,0x10),count*32);matches=[entries[j*32:(j+1)*32]for j in range(count)if u(entries,j*32)==0];assert len(matches)==1
  mh=matches[0][8:];mesh=q(mh);mg=u(mh,8);assert mesh==int(prior['navigation']['instances'][0]['mesh'],16);mb=read('mesh-header',mesh,0x208);assert u(mb,0xc)==mg
  arrays={}
  for name,offset,stride in [('current-vertices',0x10,12),('current-indices',0x30,4),('current-flags',0x70,4),('backup-vertices',0xd8,12),('backup-indices',0xf8,4),('backup-flags',0x138,4)]:
   n=u(mb,offset+0x1c);capacity=u(mb,offset+0x18);assert 0<n<=20000 and n<=capacity<=32768;address=q(mb,offset);b=read(name,address,n*stride);arrays[name]={'count':n,'stride':stride,'sha256':sha(b),'address':hex(address)}
  cutCount=u(nb,0x94);assert cutCount<=64 and cutCount<=u(nb,0x90);cutRows=read('registered-cut-handles',q(nb,0x78),cutCount*24)if cutCount else b'';cuts=[];vptrMemo={}
  for j in range(cutCount):
   row=cutRows[j*24:(j+1)*24];cut=q(row);cg=u(row,8);assert cut;cb=read('cut-'+str(j)+'-header',cut,0x104);assert u(cb,0xc)==cg
   vt=q(cb)
   if vt not in vptrMemo:
    entry=q(read('cut-vtable-'+hex(vt)+'-class-getter',vt+0x18,8));assert entry in [BASE+0x35e5edc,BASE+0x35e5ed0],'Unproved cut family'
    assert q(read('cut-class-method-slot',BASE+0x4b2f0f0,8))==BASE+0x35e5ed0
    desc=q(read('cut-class-descriptor-cell',BASE+0x4d5a728,8));assert desc==0x7373c54410;dh=read('cut-class-descriptor-header',desc,32);assert u(dh,0x18)==0xc60c504;vptrMemo[vt]=True
   n=u(cb,0x8c);assert 0<n<=64 and n<=u(cb,0x88);points=read('cut-'+str(j)+'-polygon',q(cb,0x70),n*12);cuts.append({'index':j,'pointer':hex(cut),'generation':cg,'count':n,'verticesRawInt3':[list(v)for v in struct.iter_unpack('<iii',points)],'headerSha256':sha(cb)})
  changes=[]
  for name,address,b in guards[:]:
   if read('end-'+name,address,len(b),False)!=b:changes.append(name)
  result.update(status='observed'if not changes else'stopped',root=hex(nr),host=hex(actor),hostGeneration=gen,world=hex(world),navigation=hex(nav),navGeneration=ng,mesh=hex(mesh),meshGeneration=mg,arrays=arrays,cutCount=cutCount,cuts=cuts,dirtyByteD8=nb[0xd8],stableUsedBytes=not changes,changedRanges=changes);assert not changes,'Used arrays or identities changed'
 finally:
  result['captures']=caps;result['limits']=['Sequential equality cannot exclude intermediate/ABA changes; no atomic mutation event or native query result.','Current Solo Practice only; no universal PvP geometry or source-loader path admission.'];p=out/(a.prefix+'.json');assert not p.exists();p.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
