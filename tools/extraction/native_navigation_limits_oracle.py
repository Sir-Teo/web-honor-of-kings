#!/usr/bin/env python3
"""Source dispatch/glue in isolated Unicorn; receiver callback replies are explicit inputs."""
import sys,struct,collections
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read,e
from unicorn import *
from unicorn.arm64_const import *
rel={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()};pages=collections.defaultdict(list)
for k,v in rel.items():pages[k&~4095].append((k,v))
def create_oracle():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set();B=0x100000000;u.mem_map(B,0x100000);ENT=B+0x1000;ER=B+0x2000;EXT=B+0x3000;EVT=B+0x4000;WORLD=B+0x5000;CR=B+0x6000;CTX=B+0x7000;REC=B+0x8000;RVT=B+0x9000;P0=B+0xa000;P1=B+0xb000;DIR=B+0xc000;FLAGS=B+0xd000;OUT=B+0xe000;MAN=B+0xf000;ITEMS=B+0x10000;OBJ=B+0x20000;IVT=B+0x28000;STACK=B+0x80000;STOP=B+0xff000;cfg={};trace=[];indices=collections.Counter()
 q=lambda a:struct.unpack('<Q',bytes(u.mem_read(a,8)))[0]
 w=lambda a:struct.unpack('<I',bytes(u.mem_read(a,4)))[0]
 def putq(a,v):u.mem_write(a,struct.pack('<Q',v))
 def putw(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def point(a):return list(struct.unpack('<3i',bytes(u.mem_read(a,12))))
 def putpoint(a,p):u.mem_write(a,struct.pack('<3iBB',*p,0,1))
 def packet(a):return{'position':point(a),'direction':point(a+16),'auxiliaryPoint':point(a+32)}
 def putpacket(a,p):
  putpoint(a,p['position']);putpoint(a+16,p['direction'])
  if 'auxiliaryPoint'in p:putpoint(a+32,p['auxiliaryPoint'])
 def reg(i):return u.reg_read(UC_ARM64_REG_X0+i)
 def ret(v):u.reg_write(UC_ARM64_REG_X0,v);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 def invalid(u,access,addr,size,value,user):
  p=addr&~4095
  if not 0x100000<=p<0x5000000:return False
  if p not in mapped:
   u.mem_map(p,4096);mapped.add(p);u.mem_write(p,read(p,4096))
   for k,v in pages[p]:u.mem_write(k,struct.pack('<Q',v))
  return True
 u.hook_add(UC_HOOK_MEM_UNMAPPED,invalid)
 def nextreply(name):
  a=cfg.get(name,[]);j=indices[name];indices[name]+=1;assert j<len(a),(name,j);return a[j]
 def hook(u,addr,size,user):
  if addr==0x223e8e8:ret(WORLD);return
  if addr==B+0x30000:trace.append({'kind':'contextProvider'});ret(CR);return
  if addr in [B+0x30100,B+0x30200]:
   name='extensionQuery'if addr==B+0x30100 else'contextQuery';flags=w(reg(4));reply=nextreply(name);trace.append({'kind':name,'flags':flags,'current':point(reg(2)),'candidate':point(reg(3)),'mode':reg(5)&0xffffffff});putw(reg(4),reply['flags']);ret(int(reply['allowed']));return
  if addr in [B+0x30300,B+0x30400]:
   name='extensionPost'if addr==B+0x30300 else'contextPost';reply=nextreply(name);trace.append({'kind':name,'integerArg':reg(3)&0xffffffff});ret(int(reply));return
  if addr in [B+0x30500,B+0x30600]:
   name='extensionCorrection'if addr==B+0x30500 else'contextCorrection';reply=nextreply(name);trace.append({'kind':name,'flags':reg(5)&0xffffffff,'packetBefore':packet(reg(1)),'current':point(reg(2)),'candidate':point(reg(3)),'direction':point(reg(4))});
   if 'packet'in reply:putpacket(reg(1),reply['packet'])
   ret(int(reply['succeeded']));return
  if addr==0x237f128:
   reply=nextreply('candidateAdmitted');trace.append({'kind':'candidateAdmitted','position':point(reg(1))});ret(int(reply));return
  if addr==B+0x30700:
   index=(reg(0)-OBJ)//0x100;reply=cfg['items'][index];trace.append({'kind':'itemQuery','index':index});ret(int(reply['allowed']));return
 u.hook_add(UC_HOOK_CODE,hook)
 putq(ER,ENT);putw(ER+8,1);putq(WORLD+0x128,B+0x30000);putq(CR,CTX);putq(CTX+0x238,REC);putq(REC,RVT);putq(RVT+0x78,B+0x30200);putq(RVT+0x90,B+0x30400);putq(RVT+0xa0,B+0x30600);putq(EXT,EVT);putw(EXT+0xc,1);putq(EVT+0x78,B+0x30100);putq(EVT+0x90,B+0x30300);putq(EVT+0xa0,B+0x30500)
 def setup(config):
  cfg.clear();cfg.update(config);trace.clear();indices.clear();u.mem_write(ENT,bytes(0x200));status=cfg.get('extension','absent');putq(ENT+0x138,0 if status=='absent'else EXT);putw(ENT+0x140,2 if status=='stale'else 1);putpoint(P0,cfg.get('current',[10,30,20]));putpoint(P1,cfg.get('candidate',[110,50,220]));putpoint(DIR,cfg.get('direction',[1,0,2]));putw(FLAGS,cfg.get('initialFlags',0));u.mem_write(OUT,bytes(0x40));putpoint(OUT+32,cfg.get('auxiliaryPoint',[0,0,0]))
 def execute(entry,args):
  for i,v in enumerate(args):u.reg_write(UC_ARM64_REG_X0+i,v)
  u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP);u.emu_start(entry,STOP,count=100000);assert u.reg_read(UC_ARM64_REG_PC)==STOP;return bool(reg(0)&1)
 def dispatch(config,kind='query'):
  setup(config)
  if kind=='query':result=execute(0x40fe284,[ER,P0,P1,FLAGS,cfg.get('mode',0)]);return{'result':result,'flags':w(FLAGS),'trace':list(trace)}
  if kind=='post':result=execute(0x40fe094,[ER,DIR,cfg.get('integerArg',66),P0]);return{'result':result,'trace':list(trace)}
  if kind=='correction':putpacket(OUT,{'position':point(P1),'direction':point(DIR)});result=execute(0x40fe3e4,[OUT,ER,P0,P1,DIR,cfg.get('initialFlags',0)]);return{'result':result,'packet':packet(OUT),'trace':list(trace)}
  if kind=='requery':result=execute(0x40fe484,[OUT,ER,P0,P1,cfg.get('initialFlags',0),DIR]);return{'result':result,'packet':packet(OUT),'trace':list(trace)}
  raise ValueError(kind)
 def aggregate(items):
  setup({'items':items});putq(MAN+0x10,ITEMS);putw(MAN+0x2c,len(items));putq(IVT+0x78,B+0x30700)
  for j,item in enumerate(items):
   p=OBJ+j*0x100;putq(ITEMS+j*24,0 if item.get('null',False)else p);putw(ITEMS+j*24+8,1 if item['generationValid']else 2);putq(p,IVT);putw(p+0xc,1);putw(p+0x58,item['flags'])
  result=execute(0x2a11740,[MAN,ER,P0,P1,FLAGS,0]);return{'result':result,'flags':w(FLAGS),'trace':list(trace)}
 def remember(state,auxiliary,zeroPoint):
  setup({});TRACK=B+0x2c000;G=B+0x2a000;Z=B+0x2b000;invalid(u,0,0x49b0020,8,0,None);putq(0x49b0020,G);putq(G,Z);putpoint(Z,zeroPoint);putpoint(TRACK,state['point']);u.mem_write(TRACK+0x10,bytes([int(state['present'])]));putpoint(OUT+32,auxiliary);execute(0x40fc8ac,[TRACK,OUT]);return {'present':bool(bytes(u.mem_read(TRACK+0x10,1))[0]),'point':point(TRACK)}
 return dispatch,aggregate,remember
