#!/usr/bin/env python3
"""Typed current-pipeline FieldInfo and finite dictionary entry metadata, passive only."""
from pathlib import Path
from elftools.elf.elffile import ELFFile
import argparse,hashlib,json,struct,subprocess,sys
p=argparse.ArgumentParser();p.add_argument('--prefix',required=True);p.add_argument('--expected-host',type=lambda x:int(x,0),required=True);p.add_argument('--expected-generation',type=int,required=True);p.add_argument('--expected-root',type=lambda x:int(x,0),required=True)
for flag in ['pid','gamecore-bias','il2cpp-bias']:p.add_argument('--'+flag,type=lambda x:int(x,0),required=True)
a=p.parse_args();assert a.prefix.replace('-','').isalnum()
repo=Path(__file__).resolve().parents[2];rec=Path('/Users/teodev/Developer/hok-reference/recovered');out=rec/'current-tutorial';assert not any(out.glob(a.prefix+'*'))
adb='/Users/teodev/Developer/hok-reference/android-runtime/sdk/platform-tools/adb';il=a.il2cpp_bias;gc=a.gamecore_bias;mask=0xffffffffffffff;receipts=[];tracked=[]
def r(addr,n,name,guard=False):
 assert addr>0 and 0<n<=4096
 f=out/(a.prefix+'-'+name+'.bin');subprocess.run([sys.executable,str(repo/'tools/extraction/read_android_process_bytes.py'),'--adb',adb,'--serial','emulator-5554','--package','com.levelinfinite.sgameGlobal.midaspay','--pid',str(a.pid),'--address',hex(addr),'--length',str(n),'--output',str(f)],check=True,stdout=subprocess.DEVNULL);z=f.read_bytes();j=json.loads(f.with_suffix('.bin.json').read_text());assert hashlib.sha256(z).hexdigest()==j['sha256'];receipts.append(j)
 if guard:tracked.append((addr,n,name,z))
 return z
q=lambda z,o=0:struct.unpack_from('<Q',z,o)[0]&mask
w=lambda z,o=0:struct.unpack_from('<I',z,o)[0]
def text(addr,name):return r(addr,96,name).split(b'\0')[0].decode()
def host(label):
 root=q(r(gc+0x4c00f50,8,'root-'+label));assert root and root==a.expected_root,'Native gameplay root changed/null';ctx=q(r(root+0x2c8,8,'ctx-'+label));player=q(r(ctx+0xa8,8,'player-'+label));h=r(player+0xe0,16,'handle-'+label);assert q(h)==a.expected_host and w(h,8)==a.expected_generation;z=r(a.expected_host,0x60,'actor-'+label);assert w(z,12)==a.expected_generation and w(z,0x50)==142;return root,ctx,player
def imageguard():
 z=subprocess.check_output([adb,'-s','emulator-5554','exec-out',f'su 0 cat /proc/{a.pid}/maps']);(out/(a.prefix+'-maps-before.maps')).write_bytes(z)
 for name,bias,filename in [('libGameCore.so',gc,'gamecore-live-executable/libGameCore-live-code.so'),('libil2cpp.so',il,'libil2cpp-valid.so')]:
  with (rec/filename).open('rb')as fh:
   elf=ELFFile(fh)
   for seg in elf.iter_segments():
    if seg['p_type']=='PT_LOAD' and seg['p_flags']&1:
     addr=bias+seg['p_vaddr'];assert any(name in row and 'x' in row.split()[1] and int(row.split()[0].split('-')[0],16)<=addr<int(row.split()[0].split('-')[1],16) and addr-int(row.split()[0].split('-')[0],16)+int(row.split()[2],16)==seg['p_offset'] for row in z.decode().splitlines()),'Supplied bias is not executable ELF image'
 with (rec/'libil2cpp-valid.so').open('rb')as fh:
  elf=ELFFile(fh);rv=0xbf01a28;n=0x70;seg=next(t for t in elf.iter_segments()if t['p_type']=='PT_LOAD' and t['p_vaddr']<=rv<rv+n<=t['p_vaddr']+t['p_filesz']);fh.seek(rv-seg['p_vaddr']+seg['p_offset']);assert r(il+rv,n,'pipeline-getter-source',True)==fh.read(n)
imageguard()
h0=host('before')
# FieldInfo source schema is validated by exact registered names and declaring classes.
def fields(obj,label,count,expected):
 klass=q(r(obj,8,label+'-class-cell',True));c=r(klass,0xc0,label+'-class',True);name=text(q(c,0x10),label+'-class-name');fp=q(c,0x80);z=r(fp,count*32,label+'-fieldinfos',True);result={}
 for i,ename in enumerate(expected):
  f=z[i*32:i*32+32];actual=text(q(f),label+'-field-name-'+str(i));assert actual==ename,(name,i,actual,ename);assert q(f,0x10)==klass
  result[actual]=struct.unpack_from('<i',f,0x18)[0]
 return name,result
klass=q(r(il+0xf1acc78,8,'pipeline-global-class',True));st=q(r(klass+0xb8,8,'pipeline-static-cell',True));pipeline=q(r(st+0x18,8,'pipeline-cell',True))
name,pf=fields(pipeline,'pipeline',18,['<State>k__BackingField','m_frameId','m_isMaterialSystemInitialized','m_commands','m_rendererBundleDict']);assert name=='YARenderPipeline';off=pf['m_rendererBundleDict'];assert 0<off<512
dictionary=q(r(pipeline+off,8,'dictionary-cell',True));name,df=fields(dictionary,'dictionary',14,['_buckets','_entries','_count','_freeList','_freeCount','_version']);assert name=='Dictionary`2'
for n,v in df.items():assert 0<=v<128
header=r(dictionary,128,'dictionary-header');count=w(header,df['_count']);entries=q(header,df['_entries']);assert count<=64
arr=r(entries,0x20,'entries-array-header',True);length=q(arr,0x18);assert count<=length<=64
arrayClass=q(arr);ac=r(arrayClass,0xc0,'entries-array-class',True);elementClass=q(ac,0x40);ec=r(elementClass,0x140,'entry-element-class',True);entryFields=q(ec,0x80);ef=r(entryFields,4*32,'entry-element-fields',True);entry=[]
for i in range(4):
 z=ef[i*32:i*32+32];entry.append({'name':text(q(z),'entry-field-name-'+str(i)),'offset':struct.unpack_from('<i',z,0x18)[0],'declaringClass':hex(q(z,0x10)),'type':hex(q(z,8))})
# Retain small typed class layout sizes without guessing element stride or value layout.
endchanges=[]
for addr,n,k,z in tracked:
 if r(addr,n,k+'-end')!=z:endchanges.append(k)
assert host('after')==h0 and not endchanges
result={'authority':'Bounded passive typed metadata/finite dictionary headers only; no target call/write/hook/UI','pipeline':hex(pipeline),'pipelineFields':pf,'dictionary':hex(dictionary),'dictionaryFields':df,'count':count,'entries':hex(entries),'capacity':length,'elementClass':hex(elementClass),'entryFields':entry,'classSizesHex':ec[0xf0:0x118].hex(),'entryElementClassName':text(q(ec,0x10),'entry-element-name'),'entryRawClassBytesHex':ec.hex(),'guardsStable':True,'receipts':receipts,'limits':['Entry payload not interpreted until registered offsets/element stride/value layout are source joined.','Dictionary membership is not render submission execution.']};f=out/(a.prefix+'-summary.json');f.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
