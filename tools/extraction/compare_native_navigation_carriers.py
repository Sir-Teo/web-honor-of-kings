from pathlib import Path
import sys,json,hashlib
sys.path.insert(0,'tools/extraction');from native_navigation_dom import parse_native_dom
volume=Path('/Users/teodev/Developer/hok-reference/volume-0');manifest=json.load(open(volume/'manifest.json'));candidates=[];matches=[]
for m in manifest['files']:
 if m['kind']!='opaque' or not 30000<=m['bytes']<=300000:continue
 b=(volume/(m['key']+'.bin')).read_bytes()
 if b'layerFlags'not in b or b'NavMesh'not in b:continue
 try:d,n=parse_native_dom(b)
 except (AssertionError,KeyError,ValueError,UnicodeDecodeError,IndexError):continue
 meshes=[]
 def walk(node):
  for x in node['children']:
   if x['name']=='Cop'and x['attributes'].get('Type',{}).get('bytes')==b'NavMesh':
    fs={c['name']:c for c in x['children']}
    if all(k in fs for k in ['vertex','tris','layerFlags']):
     meshes.append({'name':node['attributes'].get('ON',{}).get('bytes',b'').decode(errors='replace'),'vid':node['attributes'].get('VID',{}).get('bytes',b'').decode(errors='replace'),'componentOffset':x['offset'],'arrays':{k:{'bytes':len(fs[v]['content']),'sha256':hashlib.sha256(fs[v]['content']).hexdigest()}for k,v in [('vertices','vertex'),('indices','tris'),('layerFlags','layerFlags')]}})
   walk(x)
 walk(d)
 if meshes:candidates.append({'key':m['key'],'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'domNodes':n,'meshes':meshes})
out=Path('/Users/teodev/Developer/hok-reference/recovered/native-navigation/package-carrier-comparison-1028-f.json');out.write_text(json.dumps({'searchBoundary':'volume0 manifest opaque carriers30000..300000 bytes containingNavMesh andlayerFlags, then exact size-framed DOM parse throughEOF','carriers':candidates},indent=2));print(len(candidates),out)
