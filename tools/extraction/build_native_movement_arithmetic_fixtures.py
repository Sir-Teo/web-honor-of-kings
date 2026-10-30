#!/usr/bin/env python3
"""Execute retained ARM64 movement bytes in task-local host Unicorn, never in target.
Fixture generation needs unicorn2.1.4; browser tests only consume the saved results.
"""
import argparse,hashlib,json,random,struct
from pathlib import Path
import unicorn
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
p=argparse.ArgumentParser();p.add_argument('--captures',type=Path,default=Path('/Users/teodev/Developer/hok-reference/android-runtime'));p.add_argument('--output',type=Path,default=Path('public/reference/native-combat/movement-arithmetic.json'));a=p.parse_args();bias=0x72faec6000;u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set();sources=[];sha=lambda b:hashlib.sha256(b).hexdigest()
def mapped(addr,n):
 for pg in range(addr&~4095,(addr+n+4095)&~4095,4096):
  if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
def load(name,lo,hi):
 f=a.captures/(name+'.bin');b=f.read_bytes();r=json.loads(f.with_suffix('.bin.json').read_text());assert r['sha256']==sha(b);start=int(r['address'],16)-bias;assert start<=lo<hi<=start+len(b);q=b[lo-start:hi-start];mapped(lo,len(q));u.mem_write(lo,q);sources.append({'name':name,'rva':hex(lo),'length':len(q),'sha256':sha(q),'sliceOffset':lo-start,'receipt':r})
load('movement-vector-step',0x43514c8,0x435155c);load('movement-vector-rescale',0x4334f84,0x433505c);load('movement-length-square-root',0x434f9f0,0x434fa3c);load('movement-state-code',0x26a1968,0x26a1990);load('movement-shared-display-buffer-production-region',0x3f3995c,0x3f39988)
for slot,target in [(0x4bf0328,0x4334f84),(0x4bf13a0,0x434f9f0)]:mapped(slot,8);u.mem_write(slot,struct.pack('<Q',target))
stack=0x10000000;memory=0x20000000;stop=0x30000000;mapped(stack,65536);mapped(memory,4096);mapped(stop,4096);u.mem_write(memory+0x300,struct.pack('<I',0x3a83126f))
def signed(v,bits=32):return (v+(1<<(bits-1)))%(1<<bits)-(1<<(bits-1))
def call(pc,end=stop):
 u.reg_write(UC_ARM64_REG_SP,stack+60000);u.reg_write(UC_ARM64_REG_X30,stop);u.emu_start(pc,end,count=10000);assert u.reg_read(UC_ARM64_REG_PC)==end

def move(cur,tgt,d):
 u.mem_write(memory,struct.pack('<3i',*cur));u.mem_write(memory+16,struct.pack('<3i',*tgt));u.reg_write(UC_ARM64_REG_X0,memory);u.reg_write(UC_ARM64_REG_X1,memory+16);u.reg_write(UC_ARM64_REG_W2,d&0xffffffff);call(0x43514c8);r=u.reg_read(UC_ARM64_REG_X0);return [signed(r),signed(r>>32),signed(u.reg_read(UC_ARM64_REG_W1))]
def travel(s,dt):
 u.reg_write(UC_ARM64_REG_W0,s&0xffffffff);u.reg_write(UC_ARM64_REG_W19,dt&0xffffffff);call(0x26a1968,0x26a1990);return signed(u.reg_read(UC_ARM64_REG_W2))
def display(v):
 u.reg_write(UC_ARM64_REG_X0,(v[0]&0xffffffff)|((v[1]&0xffffffff)<<32));u.reg_write(UC_ARM64_REG_W1,v[2]&0xffffffff);u.reg_write(UC_ARM64_REG_X25,memory+0x300);u.reg_write(UC_ARM64_REG_X19,memory+0x200);u.reg_write(UC_ARM64_REG_X22,0);call(0x3f3995c,0x3f39988);return list(struct.unpack('<3I',u.mem_read(memory+0x210,12)))
rng=random.Random(43514);cases=[([0,0,0],[3,4,0],5),([0,0,0],[3,4,0],2),([0,0,0],[-3,-4,0],2),([0,0,0],[1,1,1],1),([0,0,0],[1000,0,1000],127),([10,20,30],[100,200,300],0),([0,0,0],[3,4,0],-2),([0,0,0],[33554432,0,0],0),([2147483647,0,0],[-2147483648,0,0],1),([0,0,0],[100000,100000,0],50000),([0,0,0],[16777215,0,0],1),([0,0,0],[16777216,0,0],1)]
for _ in range(160):cases.append(([rng.randint(-200000,200000)for _ in range(3)],[rng.randint(-200000,200000)for _ in range(3)],rng.randint(0,600)))
for _ in range(48):cases.append(([rng.randint(-2147483648,2147483647)for _ in range(3)],[rng.randint(-2147483648,2147483647)for _ in range(3)],rng.randint(-2147483648,2147483647)))
speeds=[(3850,33),(3600,66),(3700,1000),(1200,1),(3850,0),(3850,-33),(2147483647,2),(-2147483648,-1)]+[(rng.randint(-2147483648,2147483647),rng.randint(-2147483648,2147483647))for _ in range(100)]
vecs=[[0,1000,-1000],[1,-1,100000],[2147483647,-2147483648,16777217]]+[[rng.randint(-2147483648,2147483647)for _ in range(3)]for _ in range(30)]
sqrts=[]
for n in [0,1,2,3,4,15,16,17,2147483647**2,2147483648**2,2**63-1,2**63,2**64-1]:
 u.reg_write(UC_ARM64_REG_X0,n);call(0x434f9f0);sqrts.append({'inputBits':str(n),'outputUnsigned32':u.reg_read(UC_ARM64_REG_W0)})
out={'schemaVersion':1,'authority':'Isolated host ARM64 Unicorn execution of retained instruction bytes; no target function calls or observed battle execution','unicornVersion':unicorn.__version__,'emulatorFloatingPointControl':{'fpcr':u.reg_read(UC_ARM64_REG_FPCR),'rounding':'nearest, ties to even (FPCR0)','runtimeFpcrObserved':False},'sourceRanges':sources,'moveTowards':[{'current':c,'target':t,'travelRaw':d,'expected':move(c,t,d)}for c,t,d in cases],'travel':[{'speedRaw':s,'deltaMs':dt,'expected':travel(s,dt)}for s,dt in speeds],'display':[{'raw':v,'expectedFloat32Bits':display(v)}for v in vecs],'squareRoot':sqrts,'limits':['Navigation/collision follows this point step and may shorten displacement.','This emulates arithmetic only; selected actor components, modifiers, packed cells, parent transforms and scheduler are separate.','All integer wrapping and conditional branches execute source bytes in host emulation, not an approximate float normalization.']};a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'output':str(a.output),'moveCases':len(cases),'travelCases':len(speeds),'displayCases':len(vecs)}))
