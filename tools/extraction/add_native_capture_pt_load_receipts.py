#!/usr/bin/env python3
"""Add immutable module-span receipts to an accepted passive capture; no target reads."""
from pathlib import Path
import argparse, hashlib, json, sys
from elftools.elf.elffile import ELFFile
parser=argparse.ArgumentParser();parser.add_argument('capture',type=Path);args=parser.parse_args()
ref=Path('/Users/teodev/Developer/hok-reference');folder=args.capture;summary=folder/'summary.json';record=json.loads(summary.read_text());sys.path.insert(0,str(ref/'recovered/angela-s3-particle-transform'));from core_code import e
modules=[('GameCore',int(record['bias'],16),[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'])]
for key in['registration','ilLiteralSlots','HUDModeGates','SpriteTemplate']:
 value=record.get(key,{})
 if 'ilBias'in value:
  with (ref/'recovered/libil2cpp-valid.so').open('rb')as file:
   elf=ELFFile(file);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD']
  modules.append(('IL2CPP',int(value['ilBias'],16),segments));break
rows=[]
for receipt in record['receipts']:
 address=int(receipt['address'],16);length=receipt['length']
 for name,bias,segments in modules:
  rva=address-bias;segment=next((s for s in segments if s['p_vaddr']<=rva and rva+length<=s['p_vaddr']+s['p_memsz']),None)
  if segment:
   rows.append(dict(module=name,name=receipt['name'],rva=hex(rva),length=length,sha256=receipt['sha256'],segment=dict(vaddr=hex(segment['p_vaddr']),filesz=segment['p_filesz'],memsz=segment['p_memsz'],flags=segment['p_flags']),fileBacked=rva+length<=segment['p_vaddr']+segment['p_filesz']));break
output=folder/'pt-load-addendum.json';assert not output.exists();output.write_text(json.dumps(dict(summarySha256=hashlib.sha256(summary.read_bytes()).hexdigest(),moduleReceipts=rows,qualification='Only module spans, including BSS under PT_LOAD memsz. Other typed heap spans use mapping/source/owner/generation/end guards from capture; no target reads performed by addendum.'),indent=2)+'\n');print('summarySHA',hashlib.sha256(summary.read_bytes()).hexdigest());print('PTLOADSHA',hashlib.sha256(output.read_bytes()).hexdigest())
