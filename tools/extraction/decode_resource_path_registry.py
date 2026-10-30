#!/usr/bin/env python3
"""Decode observed Qts raw-assets path registry, preserving uninitialized padding.

52cbb8a240b51faf is itself a directory node (not a version+record table).
Boolean nodes use one byte then three alignment bytes, which need not be zero.
Strings are length-prefixed exact UTF-8 bytes (not NUL terminated); directories
align to4, file identities align to8. This parser fails unless EOF is exact.
"""
import argparse, hashlib, json, struct
from pathlib import Path

def decode(data):
    position=0;files=[];directories=[]
    def u32():
        nonlocal position
        value=struct.unpack_from('<I',data,position)[0];position+=4;return value
    def node(parent='',depth=0):
        nonlocal position
        if depth>100:raise ValueError('directory recursion bound')
        offset=position
        if position+8>len(data):raise ValueError('truncated node')
        directory=data[position];position+=4
        if directory not in (0,1):raise ValueError(f'invalid bool at {offset}')
        length=u32()
        if length>4096 or position+length>len(data):raise ValueError('invalid name length')
        name=data[position:position+length].decode('utf-8');position+=length;position=(position+3)//4*4
        if '\0' in name or '/' in name:raise ValueError('invalid node name')
        path=parent+'/'+name if parent else name
        if directory:
            count=u32()
            if count>100000:raise ValueError('directory count bound')
            directories.append({'path':path,'children':count,'offset':offset})
            for _ in range(count):node(path,depth+1)
        else:
            position=(position+7)//8*8
            if position+8>len(data):raise ValueError('truncated identity')
            key=data[position:position+8].hex();position+=8
            files.append({'path':path,'key':key,'offset':offset})
    node()
    if position!=len(data):raise ValueError(f'EOF mismatch {position} != {len(data)}')
    if len({r['path']for r in files})!=len(files):raise ValueError('duplicate logical paths')
    return {'bytes':len(data),'consumed':position,'sha256':hashlib.sha256(data).hexdigest(),'files':files,'directories':directories}

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('input',type=Path);parser.add_argument('output',type=Path);args=parser.parse_args()
    result=decode(args.input.read_bytes());result['source']=str(args.input.resolve());args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'files':len(result['files']),'directories':len(result['directories']),'bytes':result['bytes'],'output':str(args.output)}))
