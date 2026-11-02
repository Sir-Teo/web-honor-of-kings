"""Whole original slot0 GetCD with source rows and declared effective speed."""
from pathlib import Path
from functools import cache
import ast,struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *

@cache
def machine():
 root=Path(__file__).resolve().parents[2];path=root/'tools/extraction/build_native_skill_cdr.py';source=path.read_text()
 tree=ast.parse(source);line=next(n.lineno for n in tree.body if isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='fixtures'for t in n.targets))
 ns={'__file__':str(path)};exec(compile(''.join(source.splitlines(keepends=True)[:line-1]),str(path),'exec'),ns)
 prop18=0x290000;pointer=ns['pointer'];word=ns['word'];u=ns['u'];state=dict(speed=0)
 for a in [prop18,0x4ac6000,0x4b83000,0x291000,0x292000,0x293000]:ns['ensure'](a,4096)
 ns['ensure'](0x2c488b0,0x60);u.mem_write(0x2c488b0,ns['data'](0x2c488b0,0x60))
 pointer(0x4ac6250,0x2c488b0);pointer(0x4b83a58,0x291000);pointer(0x291000,0x292000);pointer(0x2923a0,0x293000)
 def hook(c,a,n,_):
  if a==0x2c48304:pointer(ns['VALUE']+0x480,prop18)
  elif a==0x2c2e208 and c.reg_read(UC_ARM64_REG_X0)==prop18:
   assert c.reg_read(UC_ARM64_REG_W1)==1 and c.reg_read(UC_ARM64_REG_W2)==0
   c.reg_write(UC_ARM64_REG_W0,state['speed']);c.reg_write(UC_ARM64_REG_PC,c.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook)
 return ns,state

def fixture(row,*,rank=1,speed=0,frame_ms=66,base_override=None):
 ns,state=machine();sid=struct.unpack_from('<i',row)[0];raw=bytearray(row)
 if base_override is not None:struct.pack_into('<i',raw,192,base_override)
 ns['rows'][sid]=bytes(raw);state['speed']=speed;ns['word'](0x293058,frame_ms)
 out=ns['fixture'](sid,0,rank=rank)
 out.update(effectiveAttackSpeedRaw=speed,frameIntervalMs=frame_ms,baseOverride=base_override)
 return out
