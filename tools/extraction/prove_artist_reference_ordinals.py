#!/usr/bin/env python3
"""Prove named artist PrefabAssets ordinal via shipped loader and full64 registry."""
import hashlib,json,sqlite3,struct
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from elftools.elf.elffile import ELFFile
import UnityPy
from qtsk_db import Database
from export_native_heroes import hash_bytes,guid_key,browser_safe
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';v=ref/'volume-0'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
metadata=rec/'global-metadata-o0.dat';b=metadata.read_bytes();so,sl=struct.unpack_from('<II',b,24);to,tl=struct.unpack_from('<II',b,160);fo,fl=struct.unpack_from('<II',b,96);lo,ll=struct.unpack_from('<II',b,8);ld,lds=struct.unpack_from('<II',b,16)
def st(i):p=so+i;return b[p:b.index(0,p)].decode()
def literals(file):
 raw=file.read_bytes();out=[]
 for x in struct.unpack('<'+'Q'*(len(raw)//8),raw):
  assert x>>29==5;i=(x&0x1fffffff)>>1;n,o=struct.unpack_from('<II',b,lo+i*8);out.append({'encodedUsage':hex(x),'literalIndex':i,'value':b[ld+o:ld+o+n].decode()})
 return out
attr=literals(rec/'prefab-root-attribute-slots-correct.bin');assert [x['value']for x in attr]==['ARP','ARPCNT'];prefix=literals(rec/'prefab-resource-prefix-slot.bin');assert prefix[0]['value']=='PrefabAssets';sepraw=(rec/'prefab-ref-index-join-string.bin').read_bytes();assert struct.unpack_from('<I',sepraw,8)[0]==1 and sepraw[12:14].decode('utf-16-le')=='_'
dompath=rec/'artist-dom-decoded.json';dom=json.loads(dompath.read_text());attrs=dom['root']['attributes'];arp=attrs['ARP']['utf8'];count=int(attrs['ARPCNT']['utf8']);assert count==4 and arp.endswith('.asset');registry={r.key:bytes(r.value)for r in Database(v/'d9a717596b9b9855.bin').records()};enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');flat=[];chunks=[]
for i in range(count):
 logical=arp[:-6]+'_'+str(i);canonical=('Shared/'+logical).lower();key=hash_bytes(canonical.encode());target=registry[bytes.fromhex(key)];filekey=target[:8].hex();pid=struct.unpack('<q',target[8:])[0];env=UnityPy.load(str(v/(filekey+'.bin')));attach_packaged_type_trees(env,trees);f=next(iter(env.files.values()));obj=f.objects[pid];d=obj.read_typetree();assert d['m_Name']==logical.split('/')[-1];entries=[]
 for local,r in enumerate(d['m_prefabObjects']):
  fk=guid_key(f.externals[r['m_FileID']-1].guid)if r['m_FileID']else filekey;pid=r['m_PathID'];te=UnityPy.load(str(v/(fk+'.bin')));attach_packaged_type_trees(te,trees);to_=next(iter(te.files.values())).objects[pid];td=to_.read_typetree();row={'ordinal':len(flat),'chunkIndex':i,'localIndex':local,'fileKey':fk,'pathId':str(pid),'type':to_.type.name,'name':td.get('m_Name'),'sourceSha256':sha(v/(fk+'.bin'))};flat.append(row);entries.append(row)
 chunks.append({'chunkIndex':i,'logicalPath':logical,'canonicalPath':canonical,'registryKey':key,'fileKey':filekey,'rootPathId':str(obj.path_id),'sourceSha256':sha(v/(filekey+'.bin')),'entries':entries})
assert flat[5]['fileKey']=='61e622bd938c15ee'and flat[5]['pathId']=='-8830888297929178839';assert len(flat)==6
ilpath=rec/'libil2cpp-valid.so';il=ilpath.read_bytes()
with ilpath.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
md=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);code=[]
for name,addr,size in [('GameSerializer.Load_Runtime',0x5efc1f8,0x344),('GameSerializer.LoadPrefabRefAsset',0x5efba14,0x438),('GameSerializer.AddPrefabRefAsset',0x5efb6f4,0xd0),('CPrefabRefAssetSet.AddPrefabRefAsset',0x5f0caa0,0x144),('CPrefabRefAssetSet.GetPrefab',0x5f0cbe4,0xb4),('GameSerializer.GetResource',0x5f028bc,0x27c),('GameSerializer.GetPrefabFormRefAsset',0x5efb7c4,0xbc),('LightmapApplierHigh.ApplyLightmapLiteData',0x4fe9160,0x4d4)]:
 s=next(s for s in segments if s['p_vaddr']<=addr<addr+size<=s['p_vaddr']+s['p_filesz']);off=s['p_offset']+addr-s['p_vaddr'];raw=il[off:off+size];code.append({'name':name,'rva':hex(addr),'size':size,'sha256':hashlib.sha256(raw).hexdigest(),'instructions':[{'rva':hex(i.address),'op':i.mnemonic+' '+i.op_str}for i in md.disasm(raw,addr)]})
slotdb=sqlite3.connect(rec/'runtime-pointer-slots.sqlite');methoddb=sqlite3.connect(rec/'native-method-map-expanded.sqlite');slots=[]
for slot in [0xe9e2490,0xe9e2498,0xe9e24a0,0xe9e24b8,0xe9e2500,0xe9e2820,0xe9e2828,0xec9b4e0,0xec9b438,0xecb1c88,0xec9b2d8,0xea32e18,0xec2dc20,0xec2dae0,0xec2daa8,0xec2dc18]:
 target=slotdb.execute('select target_rva from slots where slot_rva=?',(slot,)).fetchone()[0];names=methoddb.execute('select type_name,name from methods where rva=?',(target,)).fetchall();slots.append({'slotRva':hex(slot),'targetRva':hex(target),'registeredNames':names})
r=struct.unpack_from('<8I8i8H2I',b,to+12445*88);ofs=struct.unpack('<454i',(rec/'static-shaderid-field-offsets.bin').read_bytes());ids=[{'metadataFieldIndex':r[8]+i,'name':st(struct.unpack_from('<I',b,fo+(r[8]+i)*12)[0]),'offset':offset}for i,offset in enumerate(ofs)if offset in[0x398,0x3ac]];assert [x['name']for x in ids]==['_Lightmap','_LightmapST']
proof={'schemaVersion':1,'status':'verified','metadataSha256':sha(metadata),'librarySha256':sha(ilpath),'registrySha256':sha(v/'d9a717596b9b9855.bin'),'artistDom':{'sourceFileKey':'ff179b6c4dcd50e6','payloadSha256':dom['sha256'],'ARP':attrs['ARP'],'ARPCNT':attrs['ARPCNT']},'literalProof':{'rootAttributes':attr,'resourcePrefix':prefix,'chunkSeparator':'_','receipts':[str(rec/n)for n in ['prefab-root-attribute-slots-correct.bin.json','prefab-resource-prefix-slot.bin.json','prefab-ref-index-join-string.bin.json']]},'rules':['Load_Runtime obtains ARP and ARPCNT, converts count and calls LoadPrefabRefAsset.','For count>1 LoadPrefabRefAsset erases extension, loops index0..count-1, concatenates base+underscore+index and appends resources in that order.','Load_Runtime iterates the resource list in ascending order and calls AddPrefabRefAsset; CPrefabRefAssetSet appends each m_prefabObjects array in native order.','GetResource recognizes PrefabAssets, substrings its prefix length, parses UInt32 and calls GetPrefabFormRefAsset; GetPrefab returns the flat-list entry at that index.','LightmapApplierHigh retrieves each renderer property block, writes texture under native _Lightmap ID and ST vector under native _LightmapST ID, then assigns the property block.'],'chunks':chunks,'flatObjects':flat,'ordinal5':flat[5],'nativePropertyIds':ids,'registeredCalls':slots,'code':code,'limits':['This proves the retained named HIGH artist reference graph, not active runtime artist/quality selection.','All IDs are retained as strings at JSON boundary.','A discarded initial root-attribute read used an incorrectly transcribed address; only the corrected receipt named above is used.']}
(root/'public/reference/native-lighting/artist-reference-proof.json').write_text(json.dumps(browser_safe(proof),indent=2)+'\n');print('proved',len(chunks),'chunks',len(flat),'objects; ordinal5',flat[5])
