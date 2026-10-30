#!/usr/bin/env python3
"""Narrow existing-process host→HurtComponent snapshot. Passive reads only, no target calls."""
from pathlib import Path
import argparse,json,struct,subprocess,hashlib,sys
P=argparse.ArgumentParser();P.add_argument('--context-json',type=Path,required=True);P.add_argument('--output-directory',type=Path,required=True);P.add_argument('--adb',required=True);P.add_argument('--serial',default='emulator-5554');a=P.parse_args();a.output_directory.mkdir(parents=True,exist_ok=True)
R=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data
ctx=json.loads(a.context_json.read_bytes());assert ctx['pid']==3236 and ctx['configId']==142 and ctx['actorType']==0
BASE=0x72faec6000;mask=lambda x:x&0xffffffffffffff;Q=lambda b,o=0:mask(struct.unpack_from('<Q',b,o)[0]);W=lambda b,o:struct.unpack_from('<I',b,o)[0];sha=lambda b:hashlib.sha256(b).hexdigest();caps=[]
def read(n,address,length):
 f=a.output_directory/(n+'.bin');subprocess.run([sys.executable,str(R/'tools/extraction/read_android_process_bytes.py'),'--adb',a.adb,'--serial',a.serial,'--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(address),'--length',str(length),'--output',str(f)],check=True,capture_output=True);b=f.read_bytes();r=json.loads(f.with_suffix('.bin.json').read_bytes());assert len(b)==length and sha(b)==r['sha256'];caps.append(dict(name=n,receipt=r));return b
rootCell=read('root-cell',BASE+0x4c00f50,8);root=Q(rootCell);assert root==int(ctx['root'],16),(hex(root),ctx['root'])
rootLink=read('root-host-link',root+0x2c8,8);context=Q(rootLink);assert context
hostLink=read('context-host-link',context+0xa8,8);host=Q(hostLink);assert host
actorHandle=read('host-actor-handle',host+0xe0,16);actor=Q(actorHandle);gen=W(actorHandle,8);assert actor==int(ctx['actor'],16)and gen==ctx['generation']
actorHeader=read('actor-identity',actor,0x60);assert W(actorHeader,0xc)==gen and W(actorHeader,0x50)==142 and W(actorHeader,0x58)==0
hurtHandle=read('actor-hurt-handle',actor+0x1a0,24);hurt=Q(hurtHandle);hurtGen=W(hurtHandle,8);assert hurt
hurtData=read('hurt-component',hurt,0xa8);vt=Q(hurtData);assert W(hurtData,0xc)==hurtGen and Q(hurtData,0x10)==actor
vName=read('hurt-vtable-class-getter',vt+0x18,8);vInit=read('hurt-vtable-init',vt+0x68,8);assert Q(vName)in[BASE+0x2fe4f24,BASE+0x2fe4f18]and Q(vInit)in[BASE+0x2fea4f8,BASE+0x2fea444]
getterRva=Q(vName)-BASE;getterCode=read('hurt-class-getter-code',BASE+getterRva,12);assert getterCode==data(getterRva,12)
initSlot=read('hurt-initializer-slot',BASE+0x4aecc80,8);assert Q(initSlot)==BASE+0x2fea444
initCode=read('hurt-initializer-code',BASE+0x2fea444,0xc0);assert initCode==data(0x2fea444,0xc0)
nameCell=read('hurt-class-cell',BASE+0x4c02068,8);descriptor=Q(nameCell);nameHead=read('hurt-class-descriptor',descriptor,32);n,flags=struct.unpack_from('<II',nameHead,8);assert 0<n<=64
name=read('hurt-class-name',Q(nameHead,16),n)if flags>=2 else nameHead[16:16+n];assert name==b'HurtComponent'and W(nameHead,24)==0x6c893441
assert read('hurt-class-cell-end',BASE+0x4c02068,8)==nameCell
assert read('hurt-class-descriptor-end',descriptor,32)==nameHead
# Bracket only fields used by this proof; reference counts and unrelated live state may change.
endHurt=read('hurt-component-end',hurt,0xa8);assert Q(endHurt)==vt and W(endHurt,0xc)==hurtGen and Q(endHurt,0x10)==actor and endHurt[0xa1]==hurtData[0xa1]
assert read('hurt-vtable-class-getter-end',vt+0x18,8)==vName
assert read('hurt-vtable-init-end',vt+0x68,8)==vInit
assert read('actor-hurt-handle-end',actor+0x1a0,24)[:12]==hurtHandle[:12]
endActor=read('actor-identity-end',actor,0x60);assert all(W(endActor,o)==W(actorHeader,o)for o in[0,4,0xc,0x30,0x50,0x58])
assert read('host-actor-handle-end',host+0xe0,16)[:12]==actorHandle[:12]
assert read('context-host-link-end',context+0xa8,8)==hostLink
assert read('root-host-link-end',root+0x2c8,8)==rootLink
assert read('root-cell-end',BASE+0x4c00f50,8)==rootCell
result=dict(authority='Current source-bound narrow passive native host→HurtComponent observation, non-atomic stable used endpoints',pid=3236,sourceContext=dict(path=str(a.context_json),sha256=sha(a.context_json.read_bytes())),root=hex(root),actor=hex(actor),actorGeneration=gen,heroId=142,actorType=0,hurtComponent=hex(hurt),hurtGeneration=hurtGen,actualVtable=hex(vt),classGetterRva=hex(Q(vName)-BASE),initEntryRva=hex(Q(vInit)-BASE),name='HurtComponent',initializerRva='0x2fea444',attackIntensityFlagA1=hurtData[0xa1],stableUsedEndpoints=True,captures=caps,limits=['This guided5v5 host observation is not a universal creator-group selection proof or another game mode.','No damage packet was invoked or HP change measured.','Effective property36 snapshot/parameter overrides/final hooks remain outside this flag observation.'])
(a.output_directory/'snapshot.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items()if k not in['captures','limits']}))
