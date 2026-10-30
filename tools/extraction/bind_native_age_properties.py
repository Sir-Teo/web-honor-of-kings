#!/usr/bin/env python3
"""Bind exact native template property order/types to retained AGE payloads.
Only explicitly supported codecs are decoded; all raw bytes remain preserved.
"""
import argparse,hashlib,json,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--schemas',type=Path,required=True);p.add_argument('--program-graph',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args();schema=json.loads(a.schemas.read_text());graphbytes=a.program_graph.read_bytes();assert schema['sourceProgramGraphSha256']==hashlib.sha256(graphbytes).hexdigest();j=json.loads(graphbytes);schemas={x['eventTypeHash']:x for x in schema['classes']};count=0

def value(typ,b):
 if typ=='bool':assert len(b)==1 and b[0]in [0,1];return bool(b[0])
 if typ=='int32':assert len(b)==4;return struct.unpack('<i',b)[0]
 if typ=='uint32':assert len(b)==4;return struct.unpack('<I',b)[0]
 if typ=='float':assert len(b)==4;return struct.unpack('<f',b)[0]
 if typ=='StringId':
  assert len(b)>=4;n=struct.unpack_from('<I',b)[0];assert 4+n==len(b);return b[4:].decode('utf8')
 if typ in ['VInt3','Vector3','Quaternion']:
  fmt={'VInt3':'3i','Vector3':'3f','Quaternion':'4f'}[typ];assert len(b)==struct.calcsize('<'+fmt);return list(struct.unpack('<'+fmt,b))
 if typ.startswith('TArray<')and typ.endswith('>'):
  inner=typ[7:-1];assert len(b)>=4;n=struct.unpack_from('<I',b)[0];assert n<4096;off=4;vals=[]
  for _ in range(n):
   if inner=='StringId':assert off+4<=len(b);ln=4+struct.unpack_from('<I',b,off)[0]
   else:ln={'bool':1,'int32':4,'uint32':4,'float':4,'VInt3':12}[inner]
   assert off+ln<=len(b);vals.append(value(inner,b[off:off+ln]));off+=ln
  assert off==len(b);return vals
 raise ValueError('Unsupported native type '+typ)
for prog in j['programs']:
 for t in prog['program']['tracks']:
  s=schemas[t['typeHash']];t['nativeEventClass']=s['eventClass'];t['nativeTemplateClass']=s['templateClass'];props=s['properties']
  for e in t['events']:
   for prop in e['properties']:
    index=prop['propertyIndex'];assert index<len(props);field=props[index];prop.update(name=field['name'],nativeValueTypeName=field['nativeValueTypeName'],nativeFieldOffset=field['nativeFieldOffset']);b=bytes.fromhex(prop['rawHex']);assert len(b)==prop['byteLength']and b[0]in [0,1]
    if b[0]:prop['value']={'reference':prop['referenceName']}
    else:prop['value']=value(field['nativeValueTypeName'],b[1:])
    count+=1
j['limits']=[q for q in j['limits']if not q.startswith(('Serialized event class hashes absent','Property indices remain indices'))];j['nativeSchemaSource']=str(a.schemas.resolve());j['nativeSchemaSha256']=hashlib.sha256(a.schemas.read_bytes()).hexdigest();j['decodedPropertyCount']=count;j['limits'].append('Native named serialized values are proven; enum meanings, omitted defaults, trigger algorithms and effective patched execution remain separate evidence requirements.');a.output.write_text(json.dumps(j,indent=2)+'\n');print(json.dumps({'decodedProperties':count,'programs':len(j['programs']),'output':str(a.output)}))
