#!/usr/bin/env python3
"""Bounded read-only declarations/literals from recovered IL2CPP metadata v29.

Layout follows Perfare/Il2CppDumper MetadataClass.cs (version-filtered v29).
This inventories declarations, never reconstructs or executes method bodies.
"""
import argparse, hashlib, json, re, struct
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('input',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
b=a.input.read_bytes()
if struct.unpack_from('<II',b)!=(0xfab11baf,29):raise SystemExit('Requires metadata version 29')
def section(header_offset):
 off,length=struct.unpack_from('<II',b,header_offset)
 if off+length>len(b):raise ValueError('Section outside metadata')
 return off,length
strings_off,strings_len=section(24)
def string(index):
 if not 0<=index<strings_len:return '<invalid>'
 start=strings_off+index;end=b.find(b'\0',start,strings_off+strings_len)
 return b[start:end].decode('utf-8','replace')
fields_off,fields_len=section(96);types_off,types_len=section(160)
assert fields_len%12==0 and types_len%88==0
wanted={"ResHeroCfgInfo","ResSkillCfgInfo","ResSkillPassiveCfgInfo","ResEquipInBattle","ResBattleEquipCfgInfo","QtskDBBinding","QtskDBBindingPINVOKE","QtsVFSBinding","QtsVFSBindingPINVOKE"}
types=[]
for i in range(types_len//88):
 row=struct.unpack_from('<8I8i8H2I',b,types_off+i*88);name=string(row[0]);namespace=string(row[1])
 if name not in wanted and not (re.search(r'Res.*(?:Hero|Skill|Equip).*Cfg',name) or re.search('DBF|STDB|STOpenTable|QtsVolume',name)):continue
 fs,fc=row[8],row[18];fields=[]
 if fc and not(0<=fs and fs+fc<=fields_len//12):raise ValueError('Field extent invalid')
 for f in range(fs,fs+fc):
  ni,ti,token=struct.unpack_from('<IiI',b,fields_off+f*12);fields.append({'index':f,'name':string(ni),'type_index':ti,'token':hex(token)})
 types.append({'index':i,'name':name,'namespace':namespace,'token':hex(row[-1]),'fields':fields})
literal_off,literal_len=section(8);data_off,data_len=section(16);literals=[]
for i in range(literal_len//8):
 length,index=struct.unpack_from('<II',b,literal_off+i*8)
 if index+length>data_len:raise ValueError('Literal extent invalid')
 if length>4096:continue
 text=b[data_off+index:data_off+index+length].decode('utf-8','replace')
 if re.search(r'HeroCfg|SkillCfg|EquipInBattle|QtskDB|QtsResourcesVolume|\.databin|\.bytes|\.bin$',text,re.I):literals.append({'index':i,'text':text})
result={'input':str(a.input.resolve()),'sha256':hashlib.sha256(b).hexdigest(),'version':29,'total_type_definitions':types_len//88,'total_field_definitions':fields_len//12,'selected_types':types,'selected_literals':literals,'limits':['Declarations/literals only; no runtime field values or method bodies.']}
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({'type_count':result['total_type_definitions'],'selected_types':len(types),'selected_literals':len(literals),'output':str(a.output)}))
