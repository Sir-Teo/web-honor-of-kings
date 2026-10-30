#!/usr/bin/env python3
"""Re-resolve exact root/context/host; capture raw initializer mode and d72, passive only."""
from pathlib import Path
import argparse,hashlib,json,struct,subprocess,sys
BASE=0x72faec6000;MASK=0x00ffffffffffffff
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&MASK
u=lambda b,o=0:struct.unpack_from('<I',b,o)[0]
sha=lambda b:hashlib.sha256(b).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('--label',required=True);p.add_argument('--expected-context-capture',type=Path,required=True);a=p.parse_args();assert a.label.startswith('source-child-gate-')and a.label.replace('-','').isalnum()
 root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=ref/'recovered/current-tutorial';adb=ref/'android-runtime/sdk/platform-tools/adb';sys.path.insert(0,str(ref/'recovered'));from angela_death_static import read as source
 prior=json.loads(a.expected_context_capture.read_text());assert prior['status']=='observed'and prior['allUsedAnchorsStable']and prior['pid']==3236 and prior['gameCoreBias']==hex(BASE)
 folder=a.expected_context_capture.parent;oldroot=int(next(x['address']for x in prior['reads']if x['name']=='native-level-context-pointer'),16)-0x400;oldctx=q((folder/'native-level-context-pointer.bin').read_bytes());oldgen=u((folder/'native-level-context-generation.bin').read_bytes())
 maps=subprocess.check_output([str(adb),'-s','emulator-5554','shell','su','0','cat','/proc/3236/maps'],text=True)
 for bias,name in [(BASE,'libGameCore.so'),(0x714e820000,'libil2cpp.so'),(0x7176451000,'libunity.so')]:assert any(l.startswith(f'{bias:x}-')and l.endswith('/'+name)for l in maps.splitlines()),'Module identity changed'
 mapPath=out/(a.label+'.maps');assert not mapPath.exists();mapPath.write_text(maps)
 captures=[];guards=[];result={'schemaVersion':1,'authority':'Narrow fresh source-derived procfs observation only; no target call/write/hook/input/scan.','pid':3236,'scenario':'Parent-observed active guided5v5; not universal ordinaryPvP.','expectedContextCaptureSha256':sha(a.expected_context_capture.read_bytes()),'mapsSha256':sha(mapPath.read_bytes()),'status':'stopped'}
 def read(name,address,length,guard=True):
  assert 0<address<0x1000000000000 and 0<length<=128
  path=out/(a.label+'-'+name+'.bin');assert not path.exists(),'Use unique immutable output label'
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(adb),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(address),'--length',str(length),'--output',str(path)],check=True,stdout=subprocess.DEVNULL)
  b=path.read_bytes();j=json.loads(path.with_suffix('.bin.json').read_text());assert len(b)==length and sha(b)==j['sha256'];captures.append({'name':name,'receipt':j})
  if guard:guards.append((name,address,b))
  return b
 try:
  assert read('code-d72-getter',BASE+0x36a6de4,8)==source(0x36a6de4,8),'Source getter changed'
  assert q(read('getter-slot',BASE+0x4b37438,8))==BASE+0x36a6de4,'Getter binding differs'
  assert read('code-root-mode-context-call',BASE+0x3a9a1b8,0x38)==source(0x3a9a1b8,0x38),'Root source changed'
  alias=q(read('root-alias',BASE+0x49afff0,8));assert alias==BASE+0x4b83a58
  holder=q(read('root-holder',alias,8));assert holder==BASE+0x4c00f50
  nativeRoot=q(read('root-cell',holder,8));assert nativeRoot==oldroot,'Root changed since selected context capture'
  rawMode=u(read('root-raw-mode',nativeRoot+0x310,4));ch=read('root-level-context-handle',nativeRoot+0x400,16);context=q(ch);gen=u(ch,8);assert context==oldctx and gen==oldgen,'Selected native level context changed'
  assert u(read('level-context-object-generation',context+0xc,4))==gen,'Context generation differs'
  # Retained exact host traversal; only native handle and identity fields, no account data.
  hc=q(read('host-context-pointer',nativeRoot+0x2c8,8));assert hc
  hp=q(read('host-player-pointer',hc+0xa8,8));assert hp
  ah=read('host-actor-handle',hp+0xe0,16);actor=q(ah);ag=u(ah,8);assert actor
  identity=read('host-actor-identity',actor+0xc,0x50);cfg=u(identity,0x50-0xc);typ=u(identity,0x58-0xc);assert u(identity)==ag and cfg in [142,166,169]and typ==0,'Unadmitted host actor identity'
  frame=q(read('frame-pointer',nativeRoot+0x3a0,8));assert frame
  begin=read('frame-begin',frame+0x58,0x2c,False)
  gate=read('context-d72',context+0xd72,1)[0]
  end=read('frame-end',frame+0x58,0x2c,False)
  changed=[]
  for name,address,b in guards[:]:
   if read('end-'+name,address,len(b),False)!=b:changed.append(name)
  result.update(root=hex(nativeRoot),context=hex(context),contextGeneration=gen,hostActor=hex(actor),hostGeneration=ag,hostCfgId=cfg,rawRootMode310=rawMode,contextD72Byte=gate,sourceGetterBit0=bool(gate&1),supportedInitializerRawMode=rawMode in [0,1,2,4],frameInterval58=[u(begin),u(end)],frameBracket5c=[u(begin,4),u(end,4)],clockBracket80=[u(begin,0x28),u(end,0x28)],changedRanges=changed,stableUsedBytes=not changed,status='observed'if not changed else'stopped')
  assert not changed,'Used identity/getter/gate anchors changed'
 finally:
  result['captures']=captures;result['limits']=['Sequential stable byte rereads cannot exclude intermediate/ABA changes or provide atomic event-time state.','Current guided5v5 rawmode and override do not bind a universal ordinaryPvP mode enum or all future casts.','No getter invoked, no child/attack/action was triggered and no absolute impact timing measured.'];path=out/(a.label+'.json');assert not path.exists();path.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
