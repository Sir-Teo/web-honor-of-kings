"""Complete configured new prefab component-type inventory; source-only diagnostic."""
import json,collections,hashlib
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key
W=Path('/Users/teodev/Developer/hok-reference/recovered/jungle-alternate-assets-1029');V=Path('/Users/teodev/Developer/hok-reference/volume-0');enable_volume_variant();trees=load_packaged_type_trees(V/'7e9a5d098c1ae3fa.bin');cache={}
def load(k):
 if k not in cache:
  env=UnityPy.load(str(V/(k+'.bin')));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
 return cache[k]
audit=[]
for m in json.loads((W/'export-inventory.json').read_bytes())['models']:
 rows=[];counts=collections.Counter();other=[]
 for n in m['nodes']:
  f=load(n['gameObjectFileKey']);go=f.objects[int(n['gameObjectPathId'])]
  for ref in go.read_typetree()['m_Component']:
   ref=ref.get('component',ref);k=guid_key(f.externals[int(ref['m_FileID'])-1].guid)if int(ref['m_FileID'])else n['gameObjectFileKey'];o=load(k).objects[int(ref['m_PathID'])];row=dict(gameObjectPathId=n['gameObjectPathId'],componentFileKey=k,componentPathId=str(o.path_id),type=o.type.name);rows.append(row);counts[o.type.name]+=1
   if 'Renderer'in o.type.name and o.type.name not in['MeshRenderer','SkinnedMeshRenderer']:other.append(row)
 audit.append(dict(modelId=m['id'],rootName=m['rootName'],counts=dict(counts),components=rows,additionalRendererTypes=other))
p=dict(models=audit,sourceFiles={k:hashlib.sha256((V/(k+'.bin')).read_bytes()).hexdigest()for k in sorted(cache)});(W/'component-audit.json').write_text(json.dumps(p,indent=2)+'\n');print([(x['rootName'],x['counts'],x['additionalRendererTypes'])for x in audit])
