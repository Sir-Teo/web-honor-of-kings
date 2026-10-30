"""Immutable current typed Sprite3D static triangle-template addendum."""
import hashlib,json,struct
from pathlib import Path
from native_monster_sprite_mesh_fixture import data
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
folder=REF/'recovered/arthur-solo/current-sprite3d-triangle-template-1029-gr'
summary=folder/'summary.json';assert sha(summary.read_bytes())=='7e223ae301ada5ed80f9147618d8fa9903671ca5007e324fd559073c687885f0'
s=json.loads(summary.read_text());assert s['stableUsedBytes'] and s['usedMappingsEqual'] and s['mapsEqual'] and not s['changedRanges']
assert s['pid']=='3236' and s['hero']==169 and s['hostGeneration']==2393 and not s['frameRunning48'] and s['frame5c']==273465
t=s['SpriteTemplate'];assert t['classInfo']['name']=='Sprite3D' and t['classInfo']['namespace']==''
assert t['arrayClass']['name']=='Int32[]' and t['arrayClass']['namespace']=='System'
assert t['arrayClassMatchesCtorTypeInfo'] and t['arrayLength']==6 and t['values']==[0,1,2,3,2,1]
receipts={r['name']:r for r in s['receipts']};retained=[]
for name,r in receipts.items():
 b=(folder/(name+'.bin')).read_bytes();assert len(b)==r['length'] and sha(b)==r['sha256']
 if not name.endswith('-end'):
  assert name+'-end' in receipts and (folder/(name+'-end.bin')).read_bytes()==b
  retained.append(dict(**r,bytesHex=b.hex(),endReceipt=receipts[name+'-end']))
def raw(name):return (folder/(name+'.bin')).read_bytes()
q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
assert q(raw('Sprite3D-class-cellF1B2DF8'))==int(t['classInfo']['pointer'],16)
assert q(raw('Sprite3D-static-fieldsB8'))==int(t['staticFields'],16)
assert q(raw('Sprite3D-static-template-array38'))==int(t['array'],16)
assert q(raw('Sprite3D-template-array-header'))==int(t['arrayClass']['pointer'],16)
assert q(raw('Sprite3D-cctor-array-TypeInfoED59DA8'))==int(t['arrayClass']['pointer'],16)
assert struct.unpack_from('<I',raw('Sprite3D-template-array-header'),16)[0]==6
assert list(struct.unpack('<6i',raw('Sprite3D-template-array-int-data')))==t['values']
assert raw('Sprite3D-template-array-int-data').hex()==t['dataRawHex'] and sha(raw('Sprite3D-template-array-int-data'))==t['dataSHA256']
for name in receipts:
 if name.startswith('Sprite3D-IL-source-') and not name.endswith('-end'):
  rva=int(name.split('source-')[1],16);assert raw(name)==data(rva,receipts[name]['length'])
for label,name in [('Sprite3D','Sprite3D-class'),('Int32[]','Sprite3D-Int32Array-class')]:
 h=raw(name+'-header');assert q(h,16)==int(receipts[name+'-name']['address'],16)
 assert q(h,24)==int(receipts[name+'-namespace']['address'],16)
 assert raw(name+'-name').split(b'\0')[0].decode()==label
 assert raw(name+'-namespace').split(b'\0')[0].decode()==('' if label=='Sprite3D' else 'System')
assert int(receipts['Sprite3D-static-fieldsB8']['address'],16)==int(t['classInfo']['pointer'],16)+0xb8
assert int(receipts['Sprite3D-static-template-array38']['address'],16)==int(t['staticFields'],16)+0x38
assert int(receipts['Sprite3D-template-array-int-data']['address'],16)==int(t['array'],16)+0x18
assert (folder/'maps-start.txt').read_bytes()==(folder/'maps-end.txt').read_bytes()
pt=folder/'pt-load-addendum.json';assert sha(pt.read_bytes())=='3867adca6238acb77ed7ef93fde989342f11211cf3dfa3a2e75c9fca132f2e72'
ptj=json.loads(pt.read_text());assert ptj['summarySha256']==sha(summary.read_bytes())
for row in ptj['moduleReceipts']:
 assert row['name'] in receipts and row['sha256']==receipts[row['name']]['sha256']
 start=int(row['segment']['vaddr'],16);rva=int(row['rva'],16)
 assert start<=rva<rva+row['length']<=start+row['segment']['memsz']
meta_path=REF/'recovered/global-metadata-o0.dat';meta=meta_path.read_bytes()
str_offset=struct.unpack_from('<I',meta,24)[0];cstring=lambda index:meta[str_offset+index:meta.index(0,str_offset+index)].decode()
type_at=struct.unpack_from('<I',meta,160)[0]+30311*88;type_row=struct.unpack_from('<16I8H2I',meta,type_at)
assert cstring(type_row[0])=='Sprite3D' and cstring(type_row[1])==''
method_at=struct.unpack_from('<I',meta,48)[0]+159075*32;method=struct.unpack_from('<6I4H',meta,method_at)
assert cstring(method[0])=='set_FillAmount' and method[1]==30311
field_at=struct.unpack_from('<I',meta,96)[0]+249290*12;field=struct.unpack_from('<III',meta,field_at)
assert cstring(field[0])=='s_quadVertexIndices' and field[1]==0x86e8 and field[2]==0x04003616
dep=ROOT/'public/reference/native-hud-overhead/monster-sprite-mesh.json'
assert sha(dep.read_bytes())=='13f21c3538b81eaa7d2e7d1770cc8ff65e45136832830b5d3a993998a34456cd'
proof=dict(schemaVersion=1,authority='Typed current passive paused Sprite3D existing static template observation, with paired code/identity/data guards. No target calls or writes.',
 dependency=dict(path=str(dep.relative_to(ROOT)),sha256=sha(dep.read_bytes())),
 capture=dict(summaryPath=str(summary),summarySha256=sha(summary.read_bytes()),
  ptLoadPath=str(pt),ptLoadSha256=sha(pt.read_bytes()),ptLoad=ptj,
  mapsSha256=sha((folder/'maps-start.txt').read_bytes()),pid=s['pid'],gameCoreBias=s['bias'],
  ilBias=t['ilBias'],root=s['root'],host=s['host'],hostGeneration=s['hostGeneration'],hero=s['hero'],
  frame=s['frame5c'],logical=s['logical80'],frameRunning=s['frameRunning48'],
  stableUsedBytes=True,usedMappingsEqual=True,wholeMapsEqual=True,receipts=retained),
 template=t,
 metadata=dict(path=str(meta_path),sha256=sha(meta),typeDefinitionIndex=30311,typeName='Sprite3D',
  typeRecordHex=meta[type_at:type_at+88].hex(),fieldIndex=249290,fieldName='s_quadVertexIndices',fieldTypeIndex=0x86e8,
  fieldToken='0x04003616',fieldRecordHex=meta[field_at:field_at+12].hex(),methodIndex=159075,
  methodName='set_FillAmount',methodRecordHex=meta[method_at:method_at+32].hex()),
 findings=['Current named Sprite3D class statics+B8→38 references an existing System.Int32[] whose class exactly equals cctor allocation typeInfoED59DA8.',
  'The source cctor installs a six-entry initialized array at statics38; current source bytes50bf008..18c match retained original.',
  'Current array length6/data[0,1,2,3,2,1] match the geometry fixture prepared template exactly, with paired root/host/frame/class/type/data guards.',
  'This addendum positively admits these six current static template values for the conditional geometry helper without rewriting its immutable provider proof.'],
 admission=dict(currentTypedTemplateObserved=True,preparedGeometryTemplateMatchesCurrent=True,
  currentSourceCodeCorroborated=True,targetCalls=0,targetWrites=0,historicalInitializerExecutionObserved=False,
  originalFieldInitializerBlobRecovered=False,actualMonsterHudRenderedObserved=False,activeHudModeSelected=False),
 limits=['This is current existing static data, not class initializer execution history, universal defaults or proof of the original FieldInfo initializer blob.',
  'No ordinary monster bar instance, material rendering or source HUD mode getter execution is observed here.',
  'The native process remained paused; no class lazy initialization, mesh generation or Array.CopyTo was invoked.'])
out=ROOT/'public/reference/native-hud-overhead/monster-sprite-template-current.json';encoded=json.dumps(proof,indent=2)+'\n'
if out.exists():assert out.read_text()==encoded,'Immutable template addendum differs'
else:out.write_text(encoded)
print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),receipts=len(retained),values=t['values'])))
