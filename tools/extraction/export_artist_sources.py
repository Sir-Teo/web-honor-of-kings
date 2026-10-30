#!/usr/bin/env python3
"""Retain named artist configuration, DOM payload, and prefab reference lists."""
import argparse,hashlib,json
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);p.add_argument('--key',action='append',default=[]);a=p.parse_args();enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');a.output.mkdir(parents=True,exist_ok=True);rows=[]
for key in ['ff179b6c4dcd50e6','3e976113ec412347','fd7381008f8df27f','98d3d4d84aa983af','5bb9cae2e99de1b6','4cdd8e611eaaf5be']+a.key:
 source=a.volume/(key+'.bin');env=UnityPy.load(str(source));attach_packaged_type_trees(env,trees);asset=next(iter(env.files.values()));row={'key':key,'sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'externals':[{'path':x.path,'guid':x.guid.hex(),'key':guid_key(x.guid)}for x in asset.externals],'objects':[]}
 for obj in asset.objects.values():
  data=obj.read_typetree()
  if obj.type.name=='TextAsset':
   value=data.pop('m_Script');payload=value.encode('utf8','surrogateescape')if isinstance(value,str)else bytes(value);target=a.output/(key+'-TextAsset.bin');target.write_bytes(payload);data.update(retainedPayloadPath=str(target.resolve()),payloadSha256=hashlib.sha256(payload).hexdigest(),payloadBytes=len(payload))
  row['objects'].append({'path_id':str(obj.path_id),'type':obj.type.name,'data':data})
 rows.append(row)
(a.output/'artist-reference-assets.json').write_text(json.dumps(browser_safe(rows),indent=2)+'\n');print('retained',len(rows),'source assets')
