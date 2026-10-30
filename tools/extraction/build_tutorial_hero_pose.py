#!/usr/bin/env python3
"""Replay passive tutorial hero transform records through native getter fragments.
No target calls. --capture-code verifies bounded engine code through passive reads.
Transform captures are independently timestamped, not an atomic frame or GPU read.
"""
from pathlib import Path
import argparse,json,struct,hashlib,math,subprocess,sys
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
import unicorn.arm64_const as R
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));p.add_argument('--capture-code',action='store_true');a=p.parse_args()
root=Path(__file__).resolve().parents[2];rec=a.reference/'recovered';cache=rec/'tutorial-hero-pose';obs=json.loads((cache/'observations.json').read_text());unity=rec/'libunity-valid.so';raw=unity.read_bytes()
with unity.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def src(address,n):
 s=next(s for s in segments if s['p_vaddr']<=address<address+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+address-s['p_vaddr'];return raw[o:o+n]
def sha(b):return hashlib.sha256(b).hexdigest()
def capture(path):
 b=path.read_bytes();j=json.loads(path.with_suffix('.bin.json').read_text());assert j['sha256']==sha(b) and j['length']==len(b) and j['pid']==3236 and j['package']=='com.levelinfinite.sgameGlobal.midaspay';return {'path':str(path),'receipt':j,'bytesHex':b.hex()}
checks=[]
for name,address,n in [('position-math',0x9c74bc,0xbc),('rotation-math',0x9c79dc,0xc0),('matrix-math',0xf8bb9c,0x180),('matrix-getter',0x9c7d48,0x3c),('renderer-bones-getter',0x982f18,0x60),('component-transform-getter',0x9b06f0,0x88)]:
 path=cache/(name+'.bin')
 if not path.exists():
  assert a.capture_code,'Missing code capture '+str(path)
  subprocess.run([sys.executable,str(root/'tools/extraction/read_android_process_bytes.py'),'--adb',str(a.reference/'android-runtime/sdk/platform-tools/adb'),'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid','3236','--address',hex(0x7176451000+address),'--length',str(n),'--output',str(path)],check=True,stdout=subprocess.DEVNULL)
 c=capture(path);assert path.read_bytes()==src(address,n);checks.append({'name':name,'rva':hex(address),'length':n,'sha256':sha(path.read_bytes()),'liveEqualsSource':True,'receipt':c['receipt']})
def execute(chain,kind):
 # Compact remap preserves every captured record and ancestor relation.
 addresses={'position':(0x9c74bc,0xbc),'quaternion':(0x9c79dc,0xc0),'matrix':(0xf8bb9c,0x180)};address,n=addresses[kind];u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);page=address&~4095;u.mem_map(page,8192);u.mem_write(address,src(address,n));u.mem_map(0x100000,0x8000)
 for pg in [0x14e000,0x153000,0x154000,0x156000,0x157000]:u.mem_map(pg,4096);u.mem_write(pg,src(pg,4096))
 u.mem_write(0x100018,struct.pack('<QQ',0x101000,0x102000));items=list(reversed(chain))
 for i,item in enumerate(items):u.mem_write(0x101000+48*i,bytes.fromhex(item['rawHex']));u.mem_write(0x102000+4*i,struct.pack('<i',i-1))
 u.mem_write(0x100340,struct.pack('<i',len(items)-1));u.reg_write(R.UC_ARM64_REG_X20,0x100000);u.reg_write(R.UC_ARM64_REG_X21,0x100300);u.reg_write(R.UC_ARM64_REG_X19,0x100200);u.reg_write(R.UC_ARM64_REG_FPCR,0)
 if kind=='matrix':u.reg_write(R.UC_ARM64_REG_X21,0x100000);u.reg_write(R.UC_ARM64_REG_X20,0x100300)
 u.emu_start(address,address+n)
 b=u.reg_read(R.UC_ARM64_REG_Q0).to_bytes(16,'little')if kind=='position'else bytes(u.mem_read(0x100200,64 if kind=='matrix' else 16));return {'values':list(struct.unpack('<'+'f'*(len(b)//4),b)),'bits':list(struct.unpack('<'+'I'*(len(b)//4),b))}
chain=obs['chainChildToRoot'];body=obs['renderer'];assert body['parent']==chain[0]['index']
poses={}
for label,items in [('model',chain),('renderer',[body]+chain)]:
 poses[label]={kind:execute(items,kind)for kind in ['position','quaternion','matrix']};q=poses[label]['quaternion']['values'];poses[label]['quaternionNorm']=sum(x*x for x in q)**.5
q=poses['model']['quaternion']['values'];yaw=2*math.atan2(q[1],q[3]);poses['model']['unityYawRadians']=yaw;poses['model']['unityYawDegrees']=math.degrees(yaw);poses['model']['xReflectedBrowserYawRadians']=-yaw
# The model hierarchy and shared bind poses are independent: no current GPU palette is inferred.
rigpath=root/'public/assets/native/heroes/hou-yi.rig.json';rig=json.loads(rigpath.read_text());mesh=rig['nodes'][rig['meshNode']]
receipts=[capture(Path(x).with_suffix(''))for x in obs['receipts']]
result={'schemaVersion':1,'scope':'Passive stationary onboarding tutorial hero169; not a normal PvP spawn/facing policy','context':{'package':'com.levelinfinite.sgameGlobal.midaspay','pid':3236,'gameRoot':'0x718ec47000','actorRoot':'0x719067ea48','actorGeneration':9,'actorLinker':'0x706f9e0000','nativeUnityLoadBias':'0x7176451000','captureNonAtomic':True,'tutorialPublisherPatch':'7; retained model source originally APK6'},'engine':{'path':str(unity),'sha256':sha(raw)},'observation':obs,'captures':receipts,'sourceCodeChecks':checks,'derivedNativeGetterOutputs':{'authority':'Host-only Unicorn execution of retained native ARM64 getter math on captured hierarchy records; FPCR0 is an explicit host fixture choice','matrixConvention':'column-major Unity localToWorld','poses':poses},'browserComparison':{'modelRootSourceLocalIdentity':True,'meshImportQuaternion':body['quaternion'],'retainedRigMeshNode':mesh,'retainedRigUrl':'/assets/native/heroes/hou-yi.rig.json','retainedRigSha256':sha(rigpath.read_bytes()),'retainedBindPoseCount':len(rig['bindPoses'])//16,'retainedBoneCount':len(rig['bones']),'unityYawDegrees':math.degrees(yaw),'xReflectedYawDegrees':-math.degrees(yaw),'claim':'Compare native Unity world with browser world only after X reflection. nativeBridgeYaw also includes affine ground anisotropy; heading −pi/4 alone does not assert the resulting Three yaw is exactly −45deg.'},'limits':['Observed hierarchy and getter math are not a captured GPU ObjectToWorld/palette buffer. Renderer optimizations, interpolation and GPU skinning remain separate.','Current source bind poses are retained asset data, not yet independently compared to the live shared Mesh bindposes.','Host source getter emulation does not invoke the target process and uses FPCR0 rather than claiming captured target FPCR.','The transform parent-chain records were read separately while the tutorial was stationary; no freeze or atomic snapshot is claimed.','Tutorial root orientation/position are not a normal-PvP or default-browser spawn policy.','Material instance floats/colors and current animated bone matrices are not established by this pose fixture.']}
out=root/'public/reference/native-lighting/tutorial-hero-pose.json';out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'output':str(out),'poses':poses,'captures':len(receipts)},indent=2))
