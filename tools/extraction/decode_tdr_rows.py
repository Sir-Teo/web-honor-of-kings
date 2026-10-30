#!/usr/bin/env python3
"""Decode candidate fixed TDR row layouts and validate appended static strings.
Layout identity remains candidate until matched to a named native loader/runtime.
No balance conversion, localization fallback, or website numbers are applied.
"""
import argparse,hashlib,json,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('layouts',type=Path);p.add_argument('volume',type=Path);p.add_argument('output',type=Path);p.add_argument('--table',action='append',default=[],help='Override candidate NAME=KEY');a=p.parse_args();d=json.loads(a.layouts.read_text())
chosen={'ResHeroCfgInfo':'02cdbf7c50706834','ResSkillCfgInfo':'d98d347e2b0c0ac5','ResEquipInBattle':'664a018b345c3281'}
for override in a.table:
 name,key=override.split('=',1);chosen[name]=key
alllayouts={x['name']:x for x in d['layouts']+d['dependentLayouts']};out={}
def decode(layout,b,base,strings):
 row={}
 for f in layout['fields']:
  pos=base+f['offset'];typ=f['provisionalResolvedType'].split('.')[-1];size=f['size'];name=f['name']
  if 'fixedBuffer'in f:
   row[name]={'hex':b[pos:pos+size].hex()}
   child=alllayouts.get(f['fixedBuffer'].get('accessorReturnType'))
   if child:
    assert size%child['size']==0
    row[name]['elementType']=child['name'];row[name]['elements']=[decode(child,b,pos+i,strings) for i in range(0,size,child['size'])]
   continue
  if typ in ['StaticStringId','StaticStringId2']:
   value=struct.unpack_from('<Q',b,pos)[0];ref=((value>>40)&0xffffff)*4
   row[name]={'idHex':f'0x{value:016x}','kind':typ}
   if typ=='StaticStringId'and value:
    assert ref in strings,('String reference outside dictionary',layout['name'],name,pos,hex(value),ref)
    row[name].update(dictionaryOffset=ref,text=strings[ref]['text'],textHash=strings[ref]['hash'])
  elif typ in alllayouts:row[name]=decode(alllayouts[typ],b,pos,strings)
  else:row[name]=int.from_bytes(b[pos:pos+size],'little',signed=typ in ['Int16','Int32','Int64','SByte'])
 return row
for layout in d['layouts']:
 name=layout['name'];key=chosen[name];candidate=next(x for x in layout['anonymousTablesWithMatchingMemoryRecordSize']if x['key']==key);b=(a.volume/(key+'.bin')).read_bytes();assert hashlib.sha256(b).hexdigest()==candidate['sha256'];count=struct.unpack_from('<I',b,24)[0];stringCount=struct.unpack_from('<I',b,8)[0];start=struct.unpack_from('<Q',b,144)[0];assert start==152+layout['size']*count
 strings={};pos=start
 for _ in range(stringCount):
  h=struct.unpack_from('<Q',b,pos)[0];end=b.index(0,pos+8);text=b[pos+8:end].decode('utf8');strings[pos]={'hash':f'0x{h:016x}','text':text};pos=(end+4)//4*4
 assert pos==len(b),('Dictionary does not consume EOF',pos,len(b))
 rows=[decode(layout,b,152+i*layout['size'],strings)for i in range(count)];idname=layout['fields'][0]['name']
 identity_fields=[idname]+(['iDifficultyLevel']if any(f['name']=='iDifficultyLevel'for f in layout['fields'])else[])
 assert len(set(tuple(x[k]for k in identity_fields)for x in rows))==count,('Nonunique row identity',name,identity_fields)
 out[name]={'sourceKey':key,'sourceSha256':candidate['sha256'],'typeCRC':candidate['type_crc'],'recordCount':count,'recordSize':layout['size'],'dictionaryCount':stringCount,'dictionaryStart':start,'dictionaryEndsAtEOF':True,'schemaIdentity':'candidate: metadata-derived layout, exact memory size, validated static string references and cross-table IDs; native named loader association outstanding','rows':rows,'dictionary':strings}
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print(json.dumps({k:{x:v[x]for x in ['sourceKey','recordCount','recordSize','dictionaryCount']}for k,v in out.items()},indent=2))
