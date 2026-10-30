#!/usr/bin/env python3
"""Decode retained global-package text index and join raw TDR localization IDs.

No target execution, web labels, or formula evaluation. All string IDs remain
hexadecimal. Hero names retain per-language selector variants, including the
observed selector-zero candidate; selecting the runtime variant is separate.
"""
import argparse,collections,hashlib,json,struct
from pathlib import Path
LANG_KEY='3cd364534e742e9d'
LANG_SHA='9e7f905ccddb6fe516c68d0510f85b0d26a55f83772055e6ed39f6c7ad90e363'
NAME_KEY='4a4e9ecd98a6e614'
NAME_SHA='89a38342b1cab88f76fa7dd6a53be44b98182564fd4a1c7297b5a016d417c5c5'
METADATA_SHA='e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204'
NAME_FIELDS=['strIdHeroName','strIdNickName','strIdPrevNickName','strIdChangeDescription','strIdNickNameJapPronounce','strIdPeevNickNameJapPronounce','strIdNameJapPronounce','strIdNickNameChangedTime']
def checked(path,sha):
 b=path.read_bytes()
 if hashlib.sha256(b).hexdigest()!=sha:raise ValueError(f'Source digest mismatch: {path}')
 return b

def text_index(path):
 b=checked(path,LANG_SHA);size,version,count,pool_end,extra=struct.unpack_from('<5I',b)
 if size!=len(b)or version!=10002 or pool_end!=len(b)or extra!=0:raise ValueError('Unsupported text header variant')
 start=20+12*count
 if start>size:raise ValueError('Index exceeds file')
 result={};texts={};previous=-1
 for i in range(count):
  key,offset=struct.unpack_from('<QI',b,20+12*i)
  if key<=previous or not start<=offset<size:raise ValueError('Unsorted/duplicate text ID or invalid text offset')
  previous=key
  if offset not in texts:
   end=b.index(0,offset);texts[offset]=b[offset:end].decode('utf-8')
  result[key]={'text':texts[offset],'indexRow':i,'indexByteOffset':20+12*i,'textByteOffset':offset}
 return result,{'key':LANG_KEY,'file':str(path.resolve()),'sha256':LANG_SHA,'bytes':size,'version':version,'entries':count,'indexStart':20,'indexStride':12,'textPoolStart':start,'uniqueTextOffsets':len(texts)}

def validate_name_declaration(path):
 b=checked(path,METADATA_SHA)
 if struct.unpack_from('<II',b)!=(0xfab11baf,29):raise ValueError('Expected IL2CPP metadata29')
 so,sl=struct.unpack_from('<II',b,24);to,tl=struct.unpack_from('<II',b,160);fo,fl=struct.unpack_from('<II',b,96)
 def s(i):
  if not 0<=i<sl:raise ValueError('Metadata string range')
  return b[so+i:b.index(0,so+i,so+sl)].decode('utf8')
 for i in range(tl//88):
  row=struct.unpack_from('<8I8i8H2I',b,to+i*88)
  if s(row[0])=='ResHeroNickNameInfo'and s(row[1])=='ResData':break
 else:raise ValueError('Missing ResHeroNickNameInfo declaration')
 fields=[s(struct.unpack_from('<I',b,fo+j*12)[0])for j in range(row[8],row[8]+row[18])]
 if fields!=['dwHeroLabelID','bLanguageID']+NAME_FIELDS:raise ValueError('Unexpected name schema fields')
 return {'type':'ResData.ResHeroNickNameInfo','metadataSha256':METADATA_SHA,'typeDefinitionIndex':i,'fields':fields,'offsetAuthority':'candidate packed layout checked against all localization and native string references; exact native field-offset array not recovered'}

def hero_names(path,lookup,metadata):
 b=checked(path,NAME_SHA);stride,count=struct.unpack_from('<II',b,20);dictionary_start=struct.unpack_from('<Q',b,144)[0];entry_count=struct.unpack_from('<I',b,8)[0]
 if b[:4]!=b'stdr'or (stride,count)!=(72,220)or dictionary_start!=152+stride*count:raise ValueError('Unexpected name table extent')
 strings={};cursor=dictionary_start
 for _ in range(entry_count):
  end=b.index(0,cursor+8);strings[cursor]=b[cursor+8:end].decode('utf8');cursor=(end+4)//4*4
 if cursor!=len(b):raise ValueError('Name dictionary does not consume EOF')
 rows=[];seen=set()
 for i in range(count):
  off=152+i*stride;hero_id,selector=struct.unpack_from('<IB',b,off)
  if (hero_id,selector)in seen:raise ValueError('Duplicate hero/selector row')
  seen.add((hero_id,selector));row={'heroId':hero_id,'languageSelector':selector,'sourceRow':i,'sourceByteOffset':off,'fields':{}}
  for j,name in enumerate(NAME_FIELDS):
   value=struct.unpack_from('<Q',b,off+8+j*8)[0];field={'idHex':f'0x{value:016x}','kind':'StaticStringId2'if j<2 else'StaticStringId'}
   if value:
    if j<2:
     if value not in lookup:raise ValueError('Unresolved name localization ID')
     field.update(lookup[value])
    else:
     location=((value>>40)&0xffffff)*4
     if location not in strings:raise ValueError('Unresolved name native string ID')
     field.update(text=strings[location],dictionaryByteOffset=location)
   row['fields'][name]=field
  rows.append(row)
 return rows,{'key':NAME_KEY,'file':str(path.resolve()),'sha256':NAME_SHA,'bytes':len(b),'rows':count,'rowStride':stride,'dictionaryEntries':entry_count,'declaration':metadata}

def main():
 p=argparse.ArgumentParser();p.add_argument('language_volume',type=Path);p.add_argument('main_volume',type=Path);p.add_argument('metadata',type=Path);p.add_argument('decoded_tables',type=Path);p.add_argument('output',type=Path);p.add_argument('--selected-output',type=Path);a=p.parse_args()
 lookup,source=text_index(a.language_volume/(LANG_KEY+'.bin'))
 names,name_source=hero_names(a.main_volume/(NAME_KEY+'.bin'),lookup,validate_name_declaration(a.metadata))
 byhero=collections.defaultdict(list)
 for row in names:byhero[row['heroId']].append(row)
 stats=collections.Counter();missing={}
 def join(value):
  if isinstance(value,dict):
   out={k:join(v)for k,v in value.items()}
   if value.get('kind')=='StaticStringId2':
    key=int(value['idHex'],16)
    if key:
     stats['nonzeroReferences']+=1
     if key in lookup:out.update(lookup[key]);stats['resolvedReferences']+=1
     else:missing[value['idHex']]=missing.get(value['idHex'],0)+1
   return out
  if isinstance(value,list):return[join(x)for x in value]
  return value
 raw=json.loads(a.decoded_tables.read_text());tables=join(raw)
 for row in tables.get('ResHeroCfgInfo',{}).get('rows',[]):row['nameVariants']=byhero.get(row['dwCfgID'],[])
 result={'schema':1,'authority':'static packaged text-index and candidate TDR row joins','languageSource':source,'heroNameSource':name_source,'rawTableSource':str(a.decoded_tables.resolve()),'rawTableSha256':hashlib.sha256(a.decoded_tables.read_bytes()).hexdigest(),'stats':dict(stats),'unresolvedIds':missing,'heroNames':names,'tables':tables,'limitations':['English-language bytes are observed; runtime language selection and patch precedence are not executed.','Selector 0 and selector 3 are preserved separately; no language enum meaning is assigned.','Hero placeholders, grammar markup and numbered parameter slots remain unexpanded.','Hero-name schema offsets are reconstructed candidates, not recovered native field offsets.','Raw scalar timing units, formula evaluation, selected equipment/mode and active balance remain unverified.']}
 a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 if a.selected_output:
  ids={'ResHeroCfgInfo':('dwCfgID',{142,166,169}),'ResSkillCfgInfo':('iCfgID',{14200,14210,14220,14230,16600,16610,16620,16630,16900,16910,16920,16930}),'ResEquipInBattle':('wID',{1111,1112,1113})};selected={}
  for name,(key,wanted)in ids.items():
   selected[name]={k:v for k,v in tables[name].items()if k not in ['rows','dictionary']}
   selected[name]['rows']=[{'sourceRow':i,'sourceByteOffset':152+i*tables[name]['recordSize'],**{k:v for k,v in row.items()if k in [key,'nameVariants','astSkillPropertyDescInfo_bytes']or (isinstance(v,dict)and v.get('kind')=='StaticStringId2')}}for i,row in enumerate(tables[name]['rows'])if row[key]in wanted]
  a.selected_output.write_text(json.dumps({k:v for k,v in result.items()if k not in ['tables','heroNames']}|{'selectedRows':selected},ensure_ascii=False,indent=2)+'\n')
 print(json.dumps({'output':str(a.output),'textEntries':len(lookup),'heroNameRows':len(names),'stats':dict(stats),'unresolvedDistinct':len(missing)},indent=2))
if __name__=='__main__':main()
