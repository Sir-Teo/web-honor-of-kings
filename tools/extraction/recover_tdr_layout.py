#!/usr/bin/env python3
"""Recover metadata-backed candidate layouts; do not assert anonymous table identity.
ResData uses ExplicitLayout. Offsets here are reconstructed using declared packing
and logical buffer accessor-record alignment, not native field-offset arrays.
Metadata v29 sections/attribute format: Perfare/Il2CppDumper MetadataClass.cs and
Utils/CustomAttributeDataReader.cs. Field type attribute variants are resolved
provisionally by the nearest lower declared byvalTypeIndex, explicitly recorded.
"""
import argparse,bisect,hashlib,json,struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('metadata',type=Path);p.add_argument('inventory',type=Path);p.add_argument('output',type=Path);p.add_argument('--type',action='append',default=[],help='Select exact ResData type names; repeat as needed');a=p.parse_args();b=a.metadata.read_bytes()
assert struct.unpack_from('<II',b)==(0xfab11baf,29)
def sec(o):return struct.unpack_from('<II',b,o)
so,sl=sec(24);to,tl=sec(160);fo,fl=sec(96);mo,ml=sec(48);do,dl=sec(72);fd,fds=sec(64);ao,al=sec(200);ro,rl=sec(208);io,il=sec(168)
def string(i):
 assert 0<=i<sl
 p=so+i;return b[p:b.index(0,p)].decode('utf8','replace')
def uint(data,pos):
 first=data[pos];pos+=1
 if first<0x80:return first,pos
 if first<0xc0:return ((first&0x3f)<<8)|data[pos],pos+1
 if first<0xe0:return ((first&0x1f)<<24)|(data[pos]<<16)|(data[pos+1]<<8)|data[pos+2],pos+3
 if first==0xf0:return struct.unpack_from('<I',data,pos)[0],pos+4
 if first==0xfe:return 0xfffffffe,pos
 if first==0xff:return 0xffffffff,pos
 raise ValueError('Unsupported compressed integer')
def sint(data,pos):
 n,pos=uint(data,pos);return (-(n>>1)-1 if n&1 else n>>1),pos
types=[]
for i in range(tl//88):
 r=struct.unpack_from('<8I8i8H2I',b,to+i*88);types.append({'index':i,'byvalTypeIndex':r[2],'name':string(r[0]),'namespace':string(r[1]),'row':r})
ordered=sorted(types,key=lambda t:t['byvalTypeIndex']);keys=[t['byvalTypeIndex']for t in ordered]
def resolve(ti):return ordered[bisect.bisect_right(keys,ti)-1]
def fields(t):
 r=t['row'];return [dict(zip(['nameIndex','typeIndex','token'],struct.unpack_from('<IiI',b,fo+i*12)),index=i)for i in range(r[8],r[8]+r[18])]
def attrs(t,token):
 for off in range(io,io+il,40):
  im=struct.unpack_from('<10i',b,off)
  if im[2]<=t['index']<im[2]+im[3]:break
 for i in range(im[8],im[8]+im[9]):
  tok,start=struct.unpack_from('<II',b,ro+i*8)
  if tok==token:
   _,end=struct.unpack_from('<II',b,ro+(i+1)*8);return b[ao+start:ao+end],ao+start
 return b'',None
def fixedbuffer(t,f):
 raw,offset=attrs(t,f['token'])
 if not raw:return None
 count,pos=uint(raw,0);ctors=struct.unpack_from('<'+'I'*count,raw,pos);pos+=4*count
 assert count==1
 cr=struct.unpack_from('<6I4H',b,mo+ctors[0]*32);ct=types[cr[1]];assert ct['name']=='FixedBufferAttribute'
 argc,pos=uint(raw,pos);fc,pos=uint(raw,pos);pc,pos=uint(raw,pos);assert(argc,fc,pc)==(2,0,0)
 assert raw[pos]==0xff;ti,pos=sint(raw,pos+1);assert raw[pos]==8;length,pos=sint(raw,pos+1);assert pos==len(raw)
 accessor=string(f['nameIndex']).removesuffix('_bytes')
 accessorReturn=None
 for methodIndex in range(t['row'][9],t['row'][9]+t['row'][16]):
  method=struct.unpack_from('<6I4H',b,mo+methodIndex*32)
  if string(method[0])==accessor:accessorReturn=resolve(method[2])
 return {'accessorReturnType':accessorReturn['name'] if accessorReturn else None,'elementTypeIndex':ti,'elementType':resolve(ti)['name'],'length':length,'metadataOffset':offset,'attributeHex':raw.hex(),'constructorMethodIndex':ctors[0]}
defaults={}
for off in range(fd,fd+fds,12):
 fi,ti,di=struct.unpack_from('<iii',b,off)
 if di>=0:defaults[fi]=(ti,di)
widths={'Byte':1,'SByte':1,'UInt16':2,'Int16':2,'Int32':4,'UInt32':4,'UInt64':8,'Int64':8,'Boolean':1,'Single':4,'Double':8}
cache={}
def layout(t):
 if t['name'] in widths and t['namespace']=='System':return {'size':widths[t['name']],'alignment':widths[t['name']]}
 if t['index']in cache:return cache[t['index']]
 r=t['row'];packingCode=(r[-2]>>6)&15;packing=[0,1,2,4,8,16,32,64,128][packingCode];packing=packing or 8
 out={'name':t['name'],'namespace':t['namespace'],'typeDefinitionIndex':t['index'],'byvalTypeIndex':t['byvalTypeIndex'],'token':hex(r[-1]),'metadataBitfield':hex(r[-2]),'packing':packing,'managedLayoutFlags':hex(r[7]&0x18),'offsetAuthority':'candidate native-layout reconstruction, not recovered explicit field offsets','fields':[],'constants':{}}
 cache[t['index']]=out;offset=0;align=1
 for f in fields(t):
  name=string(f['nameIndex'])
  if name.endswith('_length')and f['index']in defaults:
   ti,di=defaults[f['index']];val,end=sint(b,do+di);out['constants'][name]={'value':val,'metadataOffset':do+di,'encodedHex':b[do+di:end].hex()};continue
  if name=='Null':continue
  fb=fixedbuffer(t,f)if name.endswith('_bytes')else None
  resolved=resolve(f['typeIndex'])
  if fb:
   el=layout(resolve(fb['elementTypeIndex']));size=el['size']*fb['length'];aln=el['alignment']
   if fb['accessorReturnType']:
    match=next((x for x in types if x['name']==fb['accessorReturnType'] and x['namespace']=='ResData'),None)
    if match:
     recordLayout=layout(match);aln=recordLayout['alignment']
  else:
   child=layout(resolved);size=child['size'];aln=child['alignment']
  aln=min(aln,packing);offset=(offset+aln-1)//aln*aln;align=max(align,aln)
  out['fields'].append({'name':name,'metadataFieldIndex':f['index'],'metadataTypeIndex':f['typeIndex'],'provisionalResolvedType':resolved['namespace']+'.'+resolved['name'],'offset':offset,'size':size,'alignment':aln,**({'fixedBuffer':fb}if fb else{})});offset+=size
 out['alignment']=align;out['size']=(offset+align-1)//align*align;return out
selected_names=a.type or ['ResHeroCfgInfo','ResSkillCfgInfo','ResEquipInBattle']
selected=[layout(t)for t in types if t['name']in selected_names and t['namespace']=='ResData']
assert set(selected_names)=={t['name']for t in selected},('Missing selected ResData type',selected_names)
for extra in ['ResDT_SkillInfo','ResDT_EquipPassiveSkill','ResDT_EquipEffectCombine','ResDT_EquipActiveSkill']:
 for t in types:
  if t['name']==extra:layout(t)
inv=json.loads(a.inventory.read_text())
for t in selected:t['anonymousTablesWithMatchingMemoryRecordSize']=[x for x in inv if x['record_size']==t['size']]
result={'authority':'shipped metadata declarations with provisional native type-attribute variant resolution','input':str(a.metadata.resolve()),'sha256':hashlib.sha256(b).hexdigest(),'schemaAssociation':'unverified: nearest lower byvalTypeIndex is a candidate mapping, not proof of runtime type registration','rowRecovery':'no table identity/units/localization rows asserted','layouts':selected,'dependentLayouts':[v for v in cache.values()if v not in selected]}
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps([{k:t[k]for k in ['name','size','alignment','packing','anonymousTablesWithMatchingMemoryRecordSize']}for t in selected],indent=2))
