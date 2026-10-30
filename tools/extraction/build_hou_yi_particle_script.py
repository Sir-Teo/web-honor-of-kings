#!/usr/bin/env python3
"""Exact retained virtual MonoScript association and conditional ParticleScaler branch."""
from pathlib import Path
import json,struct,hashlib,sqlite3
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
R=Path(__file__).resolve().parents[2];E=Path('/Users/teodev/Developer/hok-reference');V=E/'volume-0';sha=lambda b:hashlib.sha256(b).hexdigest();enable_volume_variant();trees=load_packaged_type_trees(V/'7e9a5d098c1ae3fa.bin')
def load(k):
 e=UnityPy.load(str(V/(k+'.bin')));attach_packaged_type_trees(e,trees);return next(iter(e.files.values()))
f=load('8c73899b9e1aae43');o=f.objects[8767689007341897411];d=o.read_typetree();t=o.serialized_type;ex=f.externals[d['m_Script']['m_FileID']-1];assert ex.path=='unity_buildin_payload/resourcesvolumecontext.asset';pid=int(d['m_Script']['m_PathID']);c=sqlite3.connect(V/'catalog.sqlite');rows=c.execute('select file_key,path_id,name from objects where class_id=115 and path_id=?',(pid,)).fetchall();assert rows==[('852a4b0a375f5cbc',pid,'ParticleScaler')];sf=load(rows[0][0]);script=sf.objects[pid];sd=script.read_typetree();ph=bytes(sd['m_PropertiesHash'][f'bytes[{i}]']for i in range(16));assert ph==t.old_type_hash;matches=[]
for x in sf.objects.values():
 if x.class_id==115:
  z=x.read_typetree()
  if bytes(z['m_PropertiesHash'][f'bytes[{i}]']for i in range(16))==ph:matches.append(str(x.path_id))
assert matches==[str(pid)]
meta=(E/'recovered/global-metadata-o0.dat').read_bytes();so,sn=struct.unpack_from('<II',meta,24);ss=meta[so:so+sn];st=lambda i:ss[i:ss.index(0,i)].decode();to,tn=struct.unpack_from('<II',meta,160);fo,fn=struct.unpack_from('<II',meta,96);td=struct.unpack_from('<8I8i8H2I',meta,to+12523*88);assert st(td[0])==sd['m_ClassName']=='ParticleScaler'and st(td[1])==sd['m_Namespace']=='';fields=[{'index':j,'name':st(struct.unpack_from('<I',meta,fo+j*12)[0]),'typeIndex':struct.unpack_from('<i',meta,fo+j*12+4)[0]}for j in range(td[8],td[8]+td[18])];assert [q['name']for q in fields]==['particleScale','alsoScaleGameobject','m_curScale','scriptGenerated','m_inited','particles'];io,inn=struct.unpack_from('<II',meta,168);images=[]
for i in range(inn//40):
 z=struct.unpack_from('<10I',meta,io+40*i)
 if z[2]<=12523<z[2]+z[3]:images.append(st(z[0]))
assert images==[sd['m_AssemblyName']]==['Scripts.Plugins.dll'];P=E/'recovered/libil2cpp-valid.so';raw=P.read_bytes()
with P.open('rb')as h:
 elf=ELFFile(h);segs=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];rel={z.entry.r_offset:z.entry.r_addend for sec in elf.iter_sections()if sec['sh_type']=='SHT_RELA'for z in sec.iter_relocations()}
def data(a,n):
 s=next(s for s in segs if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);off=s['p_offset']+a-s['p_vaddr'];return raw[off:off+n]
code=[]
for name,a,n in [('OnCreate',0x7eb5ae0,4),('OnGet',0x7eb5ae4,0x64),('OnRecycle',0x7eb5b48,4),('Start',0x7eb5b4c,0x64),('Init',0x7eb5bb0,0x8c),('ApplyScale default',0x7eb5c5c,0x20),('ApplyScale full',0x7eb5c98,0xf0)]:
 b=data(a,n);code.append({'name':name,'rva':hex(a),'bytesHex':b.hex(),'sha256':sha(b),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN).disasm(b,a)]})
assert rel[0xead3540]==0x7eb5bb0 and rel[0xead3558]==0x7eb5c5c
proof={'sourceVersion':'12.1.1.6','component':{'identity':'8c73899b9e1aae43:8767689007341897411','data':d,'serializedTypeOldHash':t.old_type_hash.hex(),'scriptId':t.script_id.hex(),'fileSha256':sha((V/'8c73899b9e1aae43.bin').read_bytes())},'virtualExternal':{'path':ex.path,'guid':ex.guid.hex(),'engineRemapProved':False},'script':{'identity':rows[0][0]+':'+str(pid),'data':sd,'objectSha256':sha(script.get_raw_data()),'fileSha256':sha((V/(rows[0][0]+'.bin')).read_bytes()),'uniqueSamePathId':True,'samePropertiesHashMatchesInRetainedScriptFile':matches},'metadata':{'sha256':sha(meta),'typeIndex':12523,'namespace':'','name':'ParticleScaler','image':'Scripts.Plugins.dll','fields':fields},'il2cppSha256':sha(raw),'code':code,'sourceSlots':{'Init':{'slot':'0xead3540','target':hex(rel[0xead3540])},'ApplyScale':{'slot':'0xead3558','target':hex(rel[0xead3558])}},'conditionalBehavior':{'OnCreate':'ret','OnRecycle':'ret','Init':'if !m_inited: set m_inited=true, m_curScale=particleScale, cache child particles','OnGetAndStart':'Init(); if scriptGenerated!=0 && m_curScale!=1 then ApplyScale(false)','selectedSerializedScriptGenerated':0,'selectedOnGetOrStartScaleWrite':False,'additionalAutomaticScaleMultiplier':1,'authoredParticleScale':d['particleScale'],'qualification':'Only ordinary source OnGet/Start with unchanged field and unmodified dispatch. External ApplyScale calls/virtual-context remap/live instance/pool initialization order remain separate.'},'admission':{'retainedSourceScriptAssociation':True,'nativeVirtualContextRemap':False,'liveComponentIdentity':False,'noAdditionalOnGetStartScaleUnderPreparedFields':True,'allExternalScaleCallsExcludedBySource':False}}
p=R/'public/reference/native-projectiles/hou-yi-particle-scaling-script.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()))
