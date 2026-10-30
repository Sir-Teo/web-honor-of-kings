#!/usr/bin/env python3
"""Disassemble retained, receipted ARM64 process bytes without reading the target."""
import argparse,hashlib,json
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
p=argparse.ArgumentParser();p.add_argument('--capture',type=Path,required=True);p.add_argument('--load-bias',type=lambda x:int(x,0),default=0);p.add_argument('--output',type=Path,required=True);a=p.parse_args();b=a.capture.read_bytes();receipt=json.loads(a.capture.with_suffix(a.capture.suffix+'.json').read_text());assert len(b)==receipt['length']and hashlib.sha256(b).hexdigest()==receipt['sha256'];start=int(receipt['address'],16)-a.load_bias;assert start>=0
j={'capture':str(a.capture.resolve()),'receipt':receipt,'displayLoadBias':hex(a.load_bias),'displayAddress':hex(start),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,start)],'limits':['Retained bytes only; no function boundary or execution trace is inferred.','Display addresses are relative to the supplied load bias; original virtual address remains in the receipt.']};a.output.write_text(json.dumps(j,indent=2)+'\n');print(a.output)
