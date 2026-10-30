#!/usr/bin/env python3
"""Bounded parent-coordinated passive MiniCamera setting snapshot.
Follows source-selected typed static/object chains only; never invokes a getter,
allocates a lazy resource, scans a heap, or changes target state.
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
ilfile=rec/'libil2cpp-valid.so'
for rv,n,label in [(0x6294454,0x48,'receiver-setting-chain'),(0xdf0fe64,0xc4,'setting-generic-getter'),(0x5902e98,0x34,'newbie-selector-getter'),(0x5afdbb0,0x48,'manager-instance-getter'),(0x5afd460,0x14c,'rt-lazy-producer'),(0x5afd378,0x78,'pic-rect-cache-producer')]:code(il,ilfile,rv,n,label)
settingClass=q(r(il+0xed5c418,8,'settings-class-cell'));settingStatic=q(r(settingClass+0xb8,8,'settings-static-cell'));assert w(r(settingClass+0xe0,4,'settings-class-initialized'))!=0
selector=w(r(settingStatic+0x208,4,'newbie-selector'));op=q(r(settingStatic+0x30,8,'op-setting-cell'));assert op
opIdentity=typed(op,'op-setting');assert opIdentity['name']=='CPlayerOpSettings'
wrapper=q(r(op+0x40,8,'SkillPIP-wrapper-cell'));assert wrapper
wrapperIdentity=typed(wrapper,'SkillPIP-wrapper');wr=r(wrapper,0x18,'wrapper-values');selected=q(wr,8 if selector==0 else 0x10);selectedIdentity=typed(selected,'selected-value')if selected else None
selectedData=None
if selected:
 klass=q(r(selected,8,'selected-class-cell'));getter=q(r(klass+0x268,16,'selected-virtual-getter'))
 assert il<=getter<il+0x10000000
 code(il,ilfile,getter-il,0x20,'selected-getter-code')
 selectedObject=r(selected,0x40,'selected-small-object');selectedGetter=r(klass+0x268,16,'selected-getter-and-metadata');selectedData={'identity':selectedIdentity,'getterRva':hex(getter-il),'rawObjectHex':selectedObject.hex()}
managerClass=q(r(il+0xf1a9be8,8,'manager-class-cell'));managerStatic=q(r(managerClass+0xb8,8,'manager-static-cell'));manager=q(r(managerStatic,8,'manager-singleton-cell'));assert w(r(managerClass+0xe0,4,'manager-class-initialized'))!=0;managerData=None
if manager:
 identity=typed(manager,'mini-manager');assert identity['name']=='MiniAreaCameraMgr'
 z=r(manager,0x150,'mini-manager-fields');managerData={'identity':identity,'rawHex':z.hex(),'renderTexture':hex(q(z,0x20)),'target':hex(q(z,0x28)),'innerPicRoot':hex(q(z,0x30)),'miniCameraTransform':hex(q(z,0x40)),'cameraComponent':hex(q(z,0x48)),'ageVirtualId':w(z,0x50),'picImage':hex(q(z,0x58)),'cachedPicRectSize':[f(z,0x138),f(z,0x13c)]}
 # Only already cached typed wrappers. Native RT/RectTransform layouts are not guessed.
 managerData['cachedWrappers']={}
 for off,name in [(0x20,'renderTexture'),(0x30,'innerPicRoot'),(0x40,'miniCameraTransform'),(0x48,'cameraComponent'),(0x58,'picImage')]:
  ptr=q(z,off)
  if ptr:managerData['cachedWrappers'][name]=typed(ptr,'cached-'+name)
 assert z==r(manager,0x150,'mini-manager-fields-end'),'Manager changed during bounded snapshot'
if selected:
 assert r(selected,0x40,'selected-small-object-end')==selectedObject,'Selected value object changed'
 assert q(r(selected,8,'selected-class-cell-end'))==klass
 assert r(klass+0x268,16,'selected-getter-and-metadata-end')==selectedGetter
assert q(r(il+0xed5c418,8,'settings-class-cell-end'))==settingClass
assert q(r(settingClass+0xb8,8,'settings-static-cell-end'))==settingStatic
assert q(r(settingStatic+0x30,8,'op-setting-cell-end'))==op
assert q(r(op,8,'op-setting-class-end'))==int(opIdentity['class'],0)
assert q(r(wrapper,8,'SkillPIP-wrapper-class-end'))==int(wrapperIdentity['class'],0)
assert q(r(il+0xf1a9be8,8,'manager-class-cell-end'))==managerClass
assert q(r(managerClass+0xb8,8,'manager-static-cell-end'))==managerStatic
assert r(wrapper,0x18,'wrapper-values-end')==wr
assert w(r(settingStatic+0x208,4,'newbie-selector-end'))==selector
assert q(r(op+0x40,8,'SkillPIP-wrapper-cell-end'))==wrapper
assert q(r(managerStatic,8,'manager-singleton-cell-end'))==manager
hostAfter=hostguard('after');assert hostAfter==hostBefore
m1=maps('maps-after')
result={'authority':'Bounded passive typed pointers and exact source guards; no calls/writes/hooks/UI. Nonatomic equal end reads only.','hostIdentity':hostBefore,'process':{'pid':pid,'gamecoreBias':hex(gc),'il2cppBias':hex(il),'unityBias':hex(unity)},'setting':{'opIdentity':opIdentity,'wrapperIdentity':wrapperIdentity,'newbieSelectorRaw':selector,'selectedWrapperOffset':8 if selector==0 else 16,'selected':selectedData},'miniCameraManager':managerData,'mapsSha256Before':m0,'mapsSha256After':m1,'receipts':receipts,'limits':['No getter is invoked; selected value requires decoding the source-verified installed getter, not guessing wrapper bytes.','Cached PicRect size is not current physical-screen rectangle or viewport position.','RenderTexture existence/typed wrapper is not actual render submission or native texture descriptor.','Singleton absent is a valid result; no object is allocated or lazy getter invoked.']}
(out/(a.prefix+'-summary.json')).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
