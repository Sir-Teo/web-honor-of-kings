#!/usr/bin/env python3
"""Inventory Qts resource-volume serialized files with explicit absent-tree support.

The recovered volume files retain the enable-type-tree flag but omit each type
node blob. Their type dependencies/object tables remain present. This adapter
reads only that observed variant; it is not a general UnityPy replacement.
"""
import argparse, collections, gc, importlib, json
from pathlib import Path
import UnityPy


def enable_volume_variant():
    module=importlib.import_module('UnityPy.files.SerializedFile')
    original=module.SerializedType.__init__
    def init(self,reader,serialized_file,is_ref_type):
        enabled=serialized_file._enable_type_tree
        serialized_file._enable_type_tree=False
        try:original(self,reader,serialized_file,is_ref_type)
        finally:serialized_file._enable_type_tree=enabled
        if enabled and serialized_file.header.version>=21:
            if is_ref_type:
                self.m_ClassName=reader.read_string_to_null();self.m_NameSpace=reader.read_string_to_null();self.m_AssemblyName=reader.read_string_to_null()
            else:self.type_dependencies=reader.read_int_array()
    module.SerializedType.__init__=init


def load_packaged_type_trees(path):
    """Load exact game engine type trees from a recovered nested QtskDB."""
    from qtsk_db import Database
    from UnityPy.helpers.TypeTreeNode import TypeTreeNode
    from UnityPy.streams import EndianBinaryReader
    db=Database(path)
    return {r.key:TypeTreeNode.parse_blob(EndianBinaryReader(bytes(r.value),"<"),22) for r in db.records()}


def attach_packaged_type_trees(env,trees):
    for asset in env.files.values():
        for typ in getattr(asset,"types",[]):
            node=trees.get(typ.old_type_hash)
            if node is not None:typ.node=node


def raw_name(obj):
    obj.reset();size=obj.reader.read_int()
    if not 0<size<=512 or size+4>obj.byte_size:return None
    try:name=obj.reader.read_bytes(size).decode('utf-8')
    except UnicodeError:return None
    return name if all(c.isprintable()for c in name)else None

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    enable_volume_variant();manifest=json.loads((a.volume/'manifest.json').read_text());rows=[];errors=[];types=collections.Counter()
    for i,file in enumerate(x for x in manifest['files']if x['kind']=='unity-serialized-v22'):
        try:
            env=UnityPy.load(str(a.volume/file['file']))
            for asset in env.files.values():
                for obj in getattr(asset,'objects',{}).values():
                    types[obj.type.name]+=1
                    try:name=raw_name(obj)
                    except Exception:name=None
                    rows.append({'file':file['file'],'key':file['key'],'sha256':file['sha256'],'path_id':obj.path_id,'class_id':obj.class_id,'type':obj.type.name,'bytes':obj.byte_size,'name':name,'external_files':[{'path':x.path,'guid':x.guid.hex()if x.guid else None,'type':x.type}for x in asset.externals]})
        except Exception as e:errors.append({'file':file['file'],'error':type(e).__name__+':'+str(e)[:200]})
        if i%1000==0:gc.collect()
    report={'volume':str(a.volume.resolve()),'unitypy_version':UnityPy.__version__,'objects':rows,'types':dict(types),'errors':errors,'variant':'Qts omitted type-tree blob','limits':['Names are read from the leading aligned-string slot only for candidate named object classes.','Object names identify candidates; hero identity and rendering require object/material/dependency inspection.']}
    a.output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'objects':len(rows),'types':dict(types),'errors':len(errors),'output':str(a.output)}))
