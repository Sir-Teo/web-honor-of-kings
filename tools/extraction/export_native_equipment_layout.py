#!/usr/bin/env python3
"""Resolve the normal battle equipment form by exact metadata path/registry.
Exports authored widgets and images; no active native form selection is claimed.
"""
import argparse,hashlib,json,struct
from pathlib import Path
from qtsk_db import Database
from export_native_heroes import hash_bytes
import export_native_hud_layout as ui
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);a=p.parse_args();ref=a.reference;volume=ref/'volume-0';metadata=ref/'recovered/global-metadata-o0.dat';b=metadata.read_bytes();offset,extent=struct.unpack_from('<II',b,8);pool,poollen=struct.unpack_from('<II',b,16)
index=53233;length,start=struct.unpack_from('<II',b,offset+index*8);logical=b[pool+start:pool+start+length].decode('utf8');assert logical=='UGUI/SystemRes/012_Battle/Form/Form_Battle_Equip.prefab';canonical='HOK/Common/'+logical.removesuffix('.prefab');key=hash_bytes(canonical.lower().encode());registry=volume/'d9a717596b9b9855.bin';matches=[bytes(r.value)for r in Database(registry).records()if r.key==bytes.fromhex(key)];assert len(matches)==1 and len(matches[0])==16;value=matches[0];filekey=value[:8].hex();pathid=struct.unpack('<q',value[8:])[0];assert filekey=='a9f107c3dbd457ed'
ui.FORMS={filekey:None};ui.PROFILES={};output=Path('public/reference/native-equipment-layout');assets=Path('public/assets/native/equipment-layout');ui.export(volume,metadata,output,assets,ref/'volume-0-current',all_widgets=True)
report=json.loads((output/'layout.json').read_text());assert len(report['forms'])==1 and report['forms'][0]['name']=='Form_Battle_Equip';source={'metadataSha256':hashlib.sha256(b).hexdigest(),'literalIndex':index,'literalRecordOffset':offset+index*8,'literalDataOffset':pool+start,'logicalPath':logical,'canonicalRegistryPath':canonical,'registryKey':key,'registryValueHex':value.hex(),'registrySha256':hashlib.sha256(registry.read_bytes()).hexdigest(),'root':{'fileKey':filekey,'gameObjectPathId':str(pathid)},'limits':['Static normal equipment form identity only. Active native mode/hotfix/form override was not observed.','Widget enum semantic names remain unresolved; serialized widget indices/PPtrs and actual node names are preserved.','Reference geometry assumes initialized full-viewport form roots; runtime prefab/control animations remain separate.']};(output/'form-selection.json').write_text(json.dumps(source,indent=2)+'\n');print(json.dumps({'selection':source['root'],'widgets':len(report['forms'][0]['widgets']),'nodes':len(report['nodes']),'errors':report['errors']}))
