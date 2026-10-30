#!/usr/bin/env python3
"""Host-emulate retained native small-group sort/comparator and percent arithmetic.
No device access or target function invocation. Requires task-local unicorn2.1.4.
"""
import argparse,hashlib,json,random,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
import unicorn
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));p.add_argument('--output',type=Path,default=Path('public/reference/native-equipment/boot-selector-arithmetic.json'));a=p.parse_args();u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set();sources=[];bias=0x72faec6000;sha=lambda b:hashlib.sha256(b).hexdigest()
def mapat(addr,n):
 for p in range(addr&~4095,(addr+n+4095)&~4095,4096):
  if p not in pages:u.mem_map(p,4096);pages.add(p)
def code(lo,b,source):mapat(lo,len(b));u.mem_write(lo,b);sources.append({'rva':hex(lo),'length':len(b),'sha256':sha(b),'source':source})
def captured(name,lo,hi):
 p=a.reference/'android-runtime'/(name+'.bin');p=p if p.exists() else a.reference/'recovered'/(name+'.bin');b=p.read_bytes();r=json.loads(p.with_suffix('.bin.json').read_text());assert r['sha256']==sha(b);start=int(r['address'],16)-bias;assert start<=lo<hi<=start+len(b);code(lo,b[lo-start:hi-start],{'receipt':r,'sliceOffset':lo-start})
captured('boot-equip-group-sort-small',0x23080d8,0x23081e0);captured('boot-equip-group-comparator',0x40d4718,0x40d47c8);captured('equipment-property-recompute-live',0x2c2e568,0x2c2e594)
elf=a.reference/'recovered/gamecore-live-executable/libGameCore-live-code.so';manifest=json.loads(elf.with_name('manifest.json').read_text());assert sha(elf.read_bytes())==manifest['derivedSha256']
with elf.open('rb')as f:
 e=ELFFile(f)
 for lo,hi in [(0x230feec,0x230ff2c),(0x40d46cc,0x40d46d8)]:
  seg=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=lo and hi<=s['p_vaddr']+s['p_filesz']);b=seg.data()[lo-seg['p_vaddr']:hi-seg['p_vaddr']];code(lo,b,{'derivedElfSha256':manifest['derivedSha256'],'manifestPath':str(elf.with_name('manifest.json')),'fileOffset':seg['p_offset']+lo-seg['p_vaddr']})
for slot,target in [(0x4bdadd0,0x40d4718),(0x4bdadb0,0x40d46cc),(0x4a4daf0,0x230feec)]:mapat(slot,8);u.mem_write(slot,struct.pack('<Q',target))
stack=0x10000000;mem=0x20000000;stop=0x30000000;mapat(stack,65536);mapat(mem,4096);mapat(stop,4096)
def call(start,end=stop):u.reg_write(UC_ARM64_REG_SP,stack+60000);u.reg_write(UC_ARM64_REG_X30,stop);u.emu_start(start,end,count=100000);assert u.reg_read(UC_ARM64_REG_PC)==end
boots={x['id']:x for x in json.load(open('public/reference/native-equipment/boot-effects.json'))['boots']}
def sort(entries):
 raw=bytearray()
 for i,x in enumerate(entries):
  b=boots[x['itemId']];p=b['buyPriceRaw'];enc=((p>>19)|(p<<13))&0xffffffff
  # Marker field14 is ignored by this sorting routine; it identifies fixture entries only.
  raw+=struct.pack('<IIIHHBBBB',enc,x['sequence'],b['effectCombineId'],x['itemId'],i,0,x['active'],0,0)
 if raw:u.mem_write(mem,bytes(raw))
 u.reg_write(UC_ARM64_REG_X0,mem);u.reg_write(UC_ARM64_REG_X1,mem+len(raw));call(0x23080d8)
 return [struct.unpack_from('<H',u.mem_read(mem+i*20,20),14)[0]for i in range(len(entries))]
def entry(item,seq,active=False):return {'itemId':item,'sequence':seq,'active':active}
cases=[[],[entry(1411,0)],[entry(1426,0,True),entry(1421,1)],[entry(1421,0),entry(1426,1)],[entry(1426,0,True),entry(1426,1)],[entry(1426,0xffffffff,True),entry(1421,0)],[entry(1421,5),entry(1426,5)], [entry(1421,0,True),entry(1426,1),entry(1421,2)]]
rng=random.Random(1411);ids=list(boots)
for _ in range(150):
 n=rng.randint(1,6);seqs=rng.sample(range(0,100),n);xs=[entry(rng.choice(ids),seq)for seq in seqs]
 if rng.random()<.8:xs[rng.randrange(n)]['active']=True
 rng.shuffle(xs);cases.append(xs)
def signed32(x):return (x+2**31)%2**32-2**31
calc=[(3850,300,0),(3600,500,1000),(3700,700,1500),(500,300,-9999),(-2147483648,-1,0),(2147483647,700,2147483647)]
calc += [(rng.randint(-2147483648,2147483647),rng.choice([0,300,500,700]),rng.randint(-2147483648,2147483647))for _ in range(70)]
results=[]
for base,flat,percent in calc:
 subtotal=signed32(base+flat);u.reg_write(UC_ARM64_REG_W23,subtotal&0xffffffff);u.reg_write(UC_ARM64_REG_W0,percent&0xffffffff);call(0x2c2e568,0x2c2e594);after=signed32(u.reg_read(UC_ARM64_REG_W8));results.append({'baseRaw':base,'flatRaw':flat,'percentBasis':percent,'subtotalRaw':subtotal,'afterPercentRaw':after,'controllerSpeedRaw':max(after,1200)})
out={'schemaVersion':1,'authority':'Isolated host ARM64 execution of exact retained sort/comparator/ordinary-percent instruction bytes; no target calls','unicornVersion':unicorn.__version__,'sourceBootEffectsSha256':sha(Path('public/reference/native-equipment/boot-effects.json').read_bytes()),'sourceRanges':sources,'sortCases':[{'entries':x,'expectedOrder':sort(x)}for x in cases],'baselineCases':results,'limits':['Sort fixtures use field14 only as an opaque marker; this routine does not compare it. Native group IDs are not inferred from fixture markers.','Only the≤32-entry native insertion-sort branch is emulated; fixture inventories have≤6entries.','Percent fixtures execute the ordinary64-bit multiplication/divide stage; unspecified property overrides and clamps remain separate.']};a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'output':str(a.output),'sortCases':len(cases),'baselineCases':len(results)}))
