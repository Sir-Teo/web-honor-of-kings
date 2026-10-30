#!/usr/bin/env python3
"""Bounded passive typed Moba-camera snapshot. Run by root; never invokes native code.
Follows source static getter, Camera.native, native GameObject's finite component list,
and only the selected Transform's parent chain. Matrix dirty flags are evidence,
not a request to run a getter. Receipts are immutable under --prefix.
"""
from pathlib import Path
import argparse,datetime,hashlib,json,struct,subprocess,sys
from elftools.elf.elffile import ELFFile
P=argparse.ArgumentParser();P.add_argument('--prefix',required=True);P.add_argument('--expected-host',type=lambda x:int(x,0),required=True);P.add_argument('--expected-generation',type=int,required=True);P.add_argument('--expected-root',type=lambda x:int(x,0),required=True);P.add_argument('--expected-hero',type=int,required=True)
for flag in ['pid','gamecore-bias','il2cpp-bias','unity-bias']:P.add_argument('--'+flag,type=lambda x:int(x,0),required=True)
a=P.parse_args()
assert all(c.isalnum()or c in '-_'for c in a.prefix)
repo=Path(__file__).resolve().parents[2];rec=Path('/Users/teodev/Developer/hok-reference/recovered');out=rec/'current-tutorial';out.mkdir(exist_ok=True)
assert not any(out.glob(a.prefix+'*')),'Capture prefix already used; choose a new explicit prefix'
adb=['/Users/teodev/Developer/hok-reference/android-runtime/sdk/platform-tools/adb','-s','emulator-5554'];pid=a.pid;il=a.il2cpp_bias;unity=a.unity_bias;gc=a.gamecore_bias;host=a.expected_host;mask=0xffffffffffffff
receipts=[]
def r(address,n,label):
 assert address>0 and 0<n<=0x2000
 p=out/(a.prefix+'-'+label+'.bin');subprocess.run([sys.executable,str(repo/'tools/extraction/read_android_process_bytes.py'),'--adb',adb[0],'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(pid),'--address',hex(address),'--length',str(n),'--output',str(p)],check=True,stdout=subprocess.DEVNULL)
 z=p.read_bytes();j=json.loads(p.with_suffix('.bin.json').read_text());assert j['sha256']==hashlib.sha256(z).hexdigest();receipts.append(str(p.with_suffix('.bin.json')));return z
q=lambda z,o=0:struct.unpack_from('<Q',z,o)[0]&mask
w=lambda z,o=0:struct.unpack_from('<I',z,o)[0]
f=lambda z,o=0:struct.unpack_from('<f',z,o)[0]
def maps(label):
 z=subprocess.check_output(adb+['exec-out',f"su 0 cat /proc/{pid}/maps"]);p=out/(a.prefix+'-'+label+'.maps');p.write_bytes(z)
 for name,bias in [('libGameCore.so',gc),('libil2cpp.so',il),('libunity.so',unity)]:
  found=[]
  for row in z.decode().splitlines():
   fields=row.split()
   if name in row and int(fields[2],16)==0:found.append(int(fields[0].split('-')[0],16))
  assert bias in found,(name,found)
  # A contiguous r-- raw-file alias is not an ELF PT_LOAD load bias.
  image=rec/({'libGameCore.so':'gamecore-live-executable/libGameCore-live-code.so','libil2cpp.so':'libil2cpp-valid.so','libunity.so':'libunity-valid.so'}[name])
  with image.open('rb')as fh:
   elf=ELFFile(fh)
   for seg in elf.iter_segments():
    if seg['p_type']=='PT_LOAD' and seg['p_flags']&1:
     addr=bias+seg['p_vaddr'];assert any(name in row and 'x' in row.split()[1] and int(row.split()[0].split('-')[0],16)<=addr<int(row.split()[0].split('-')[1],16) and addr-int(row.split()[0].split('-')[0],16)+int(row.split()[2],16)==seg['p_offset'] for row in z.decode().splitlines()),(name,'no executable PT_LOAD mapping at supplied bias')
 return hashlib.sha256(z).hexdigest()
def source(file,rva,n):
 with file.open('rb')as h:
  e=ELFFile(h);s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=rva and rva+n<=s['p_vaddr']+s['p_filesz']);h.seek(s['p_offset']+rva-s['p_vaddr']);return h.read(n)
def code(bias,file,rva,n,label):
 z=r(bias+rva,n,label);assert z==source(file,rva,n),(label,'fresh code mismatch')
def typed(obj,label):
 z=r(obj,0x18,label+'-object-head');c=q(z);z=r(c,0xc0,label+'-class');name=r(q(z,0x10),96,label+'-class-name').split(b'\0')[0].decode();ns=r(q(z,0x18),128,label+'-class-namespace').split(b'\0')[0].decode();return {'object':hex(obj),'class':hex(c),'name':name,'namespace':ns}
m0=maps('maps-before')
def hostguard(label):
 root=q(r(gc+0x4c00f50,8,'root-cell-'+label));assert root==a.expected_root and root,'Root identity changed';context=q(r(root+0x2c8,8,'root-context-'+label));player=q(r(context+0xa8,8,'host-player-cell-'+label));handle=r(player+0xe0,16,'host-handle-'+label);actor=q(handle);generation=w(handle,8);assert actor==host and generation==a.expected_generation
 ab=r(host,0x60,'host-'+label);assert w(ab,12)==generation and w(ab,0x50)==a.expected_hero and w(ab,0x58)==0
 return {'root':hex(root),'context':hex(context),'player':hex(player),'actor':hex(actor),'generation':generation,'configId':a.expected_hero}
hostBefore=hostguard('before')
ilfile=rec/'libil2cpp-valid.so';ufile=rec/'libunity-valid.so'
for bias,file,rv,n,label in [(il,ilfile,0x4808134,0x5c,'current-moba-getter'),(il,ilfile,0xbf01a28,0x70,'pipeline-getter'),(unity,ufile,0x947710,0x38,'view-wrapper'),(unity,ufile,0xc9d6f4,0xc8,'view-body'),(unity,ufile,0x94777c,0x38,'projection-wrapper'),(unity,ufile,0xc9b4a0,0x218,'projection-body'),(unity,ufile,0xf8b6e4,0x70,'transform-source')]:code(bias,file,rv,n,label)
cell=il+0xf1a9d78;klass=q(r(cell,8,'moba-class-cell'));st=q(r(klass+0xb8,8,'moba-static-cell'));camera=q(r(st,8,'current-camera-cell'));assert camera
identity=typed(camera,'camera');assert identity['name']=='Camera'and identity['namespace']=='UnityEngine'
native=q(r(camera+8,8,'native-pointer'));assert native
z=r(native,0x540,'native-camera-state');go=q(z,0x30);g=r(go,0x48,'gameobject');arr=q(g,0x30);count=q(g,0x40);assert 0<count<=32
components=r(arr,count*16,'components');interval=r(unity+0x1c81440,8,'transform-type-interval');base,width=struct.unpack('<II',interval);matches=[]
for i in range(count):
 if ((w(components,i*16)-base)&0xffffffff)<width:matches.append(q(components,i*16+8))
assert len(matches)==1;transform=matches[0];t=r(transform,0x48,'transform');hier=q(t,0x38);idx=w(t,0x40);h=r(hier,0x30,'hierarchy');data=q(h,0x18);parents=q(h,0x20);chain=[]
for depth in range(12):
 assert 0<=idx<100000 and idx not in [v['index']for v in chain]
 v=r(data+48*idx,48,f'transform-record-{idx}');p=r(parents+4*idx,4,f'transform-parent-{idx}');parent=struct.unpack('<i',p)[0]
 chain.append({'index':idx,'parent':parent,'rawHex':v.hex(),'position':list(struct.unpack_from('<3f',v)),'quaternion':list(struct.unpack_from('<4f',v,16)),'scale':list(struct.unpack_from('<3f',v,32))})
 if parent<0:break
 idx=parent
else:raise AssertionError('Parent chain exceeded bounded depth')
# Current pipeline identity only; fields are not guessed into a MainCameraBundle.
pklass=q(r(il+0xf1acc78,8,'pipeline-class-cell'));pst=q(r(pklass+0xb8,8,'pipeline-static-cell'));pipeline=q(r(pst+0x18,8,'pipeline-cell'));pipelineIdentity=typed(pipeline,'pipeline')if pipeline else None
xr=q(r(unity+0x1d40c30,8,'xr-global'))
for row in chain:assert bytes.fromhex(row['rawHex'])==r(data+48*row['index'],48,f'transform-end-{row["index"]}')
ze=r(native,0x540,'native-camera-end');staticEnd=q(r(st,8,'current-camera-cell-end'));assert staticEnd==camera
assert q(r(camera+8,8,'native-pointer-end'))==native
hostAfter=hostguard('after');assert hostAfter==hostBefore
m1=maps('maps-after')
result={'process':{'pid':pid,'gamecoreBias':hex(gc),'il2cppBias':hex(il),'unityBias':hex(unity),'imageSelection':'Caller-selected offset-zero image bases, mapped before/after and guarded by exact source-code byte equality; other partial mappings not traversed.'},'hostIdentity':hostBefore,'authority':'Bounded passive procfs snapshot; no native call/write/hook/UI','capturesAtomic':False,'camera':identity,'nativeCamera':hex(native),'pipeline':pipelineIdentity,'gameObject':hex(go),'transform':hex(transform),'transformChain':chain,'lens':{'fov':f(z,0x180),'near':f(z,0x464),'far':f(z,0x468),'aspect':f(z,0x4f0),'orthographic':bool(z[0x523]),'viewport':list(struct.unpack_from('<4f',z,0x42c))},'matrixState':{'viewFloatColumnMajor':list(struct.unpack_from('<16f',z,0x80)),'projectionFloatColumnMajor':list(struct.unpack_from('<16f',z,0xc0)),'projectionDirty':z[0x510],'viewUsesTransform':z[0x512],'projectionMode':w(z,0x514),'xrGlobal':hex(xr),'viewCacheStable':z[0x80:0xc0]==ze[0x80:0xc0],'projectionCacheStable':z[0xc0:0x100]==ze[0xc0:0x100],'lensFlagsStable':z[0x42c:0x540]==ze[0x42c:0x540]},'mapsSha256Before':m0,'mapsSha256After':m1,'receipts':receipts,'limits':['Moba currentCamera static identity is proved; pipeline camera-bundle/active render submission equality still requires source join.','Cache matrix valid getter result only under corresponding dirty/mode conditions; no getter was invoked.','Non-atomic captures and equal end reads do not establish one frame atomicity.']}
p=out/(a.prefix+'-summary.json');p.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
