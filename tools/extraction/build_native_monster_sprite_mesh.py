"""Conditional original Sprite3D monster BG/HP geometry and pure drawing planner."""
import argparse,hashlib,json
from pathlib import Path
from native_monster_sprite_mesh_fixture import mesh,data,reloc,RANGES,LIB
ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
p=argparse.ArgumentParser();p.add_argument('--triangle-capture',type=Path);args=p.parse_args()
source_path=ROOT/'public/reference/native-hud-overhead/monster-policy.json';source=json.loads(source_path.read_text())
assert sha(source_path.read_bytes())=='539ae851e6dbcec66afc756e0e4fa45a6518e6b14a381934dc1111cce4eb03b2'
profiles={};fixtures=[]
for key,profile in source['profiles'].items():
 rows=[]
 for node in profile['nodes']:
  if node['role'] not in ['background','hp']:continue
  d=node['serializedFields'];s=node['sprite']
  assert node['componentEnabled'] and node['serializedActive']
  assert node['ancestorScale']==dict(x=1.,y=1.,z=1.)
  assert all(t['m_LocalRotation']==dict(x=0.,y=0.,z=0.,w=1.) for t in node['ancestorChain'])
  assert [d['m_color'][a] for a in 'rgb']==[1.,1.,1.]
  assert d['m_fillType']==0 and not d['m_flipFillDir']
  fields=dict(kind='fill' if node['role']=='hp' else 'sliced' if d['m_renderType']==1 else 'simple',
   width=node['activeNativePixelSize']['width'],height=node['activeNativePixelSize']['height'],
   textureWidth=s['png']['width'],textureHeight=s['png']['height'],mirror=d['m_mirrorType'],
   top=d['m_slicedTop'],bottom=d['m_slicedBottom'],left=d['m_slicedLeft'],right=d['m_slicedRight'],
   fill=1,reverse=False,rotation=bool(s['sourceRotation']),alignHorizontal=d['m_alignHoriontal'],alignVertical=d['m_alignVertical'],
   pixelScale=source['projection']['pixelToWorld'],uv=[s['atlasUV'][c][a] for c in ['uvTL','uvTR','uvBL','uvBR'] for a in 'xy'],color=[d['m_color'][a] for a in 'rgba'])
  rows.append(dict(role=node['role'],url=s['png']['url'],sortingOrder=d['m_SortingOrder'],rootRelativePosition=[node['rootRelativePosition'][a]for a in 'xyz'],input=fields))
  for fill in [0,.0001,.125,.5,.9999,1] if node['role']=='hp' else [1]:
   f=mesh(**{**fields,'fill':fill});f['authoredNode']=dict(profileKey=key,role=node['role'],pathId=node['pathId'],sha256=node['objectSha256']);fixtures.append(f)
 profiles[key]=rows
for kind in ['sliced','simple','fill']:
 for mirror in [0] if kind=='fill' else [0,1]:
  for wh,tex,rotation in [((183,44),(22,38),False),((245,54),(28,54),True),((10,12),(22,38),False),((22,38),(22,38),False)]:
   for fill,reverse in [(1,False),(.25,False),(.25,True),(0,False),(-.1,False),(1.1,False)] if kind=='fill' else [(1,False)]:
    fixtures.append(mesh(kind=kind,width=wh[0],height=wh[1],textureWidth=tex[0],textureHeight=tex[1],mirror=mirror,rotation=rotation,fill=fill,reverse=reverse,top=10,bottom=20,left=3,right=7))
for horizontal in range(3):
 for vertical in range(3):
  fixtures.append(mesh(kind='sliced',width=17,height=23,textureWidth=22,textureHeight=38,top=41,bottom=0,left=25,right=0,alignHorizontal=horizontal,alignVertical=vertical,color=(.25,.5,.75,.125)))
compact=ROOT/'src/native-monster-overhead-mesh-profile.ts'
encoded='// Generated conditional ordinary monster Sprite3D drawing inputs.\nexport const NATIVE_MONSTER_OVERHEAD_MESH_PROFILE = '+json.dumps(dict(profiles=profiles),indent=2)+' as const;\n'
if compact.exists():assert compact.read_text()==encoded,'Mesh profile differs; review before replacing'
else:compact.write_text(encoded)
capture=None
if args.triangle_capture:
 capture=dict(path=str(args.triangle_capture),sha256=sha(args.triangle_capture.read_bytes()),summary=json.loads(args.triangle_capture.read_text()))
slots=[0xe980dd8,0xe980e10,0xe981f08,0xe981f18,0xe981f78,0xe981fd8,0xe980b08,0xe980b10,0xec5e928,0xe980e20,0xe980dc8,0xe947510,0xecb2658]
files=['src/native-monster-sprite-mesh.ts','src/native-monster-overhead-planner.ts','src/native-monster-overhead-mesh-profile.ts','tools/extraction/native_monster_sprite_mesh_fixture.py']
proof=dict(schemaVersion=1,sourceVersion='Official Android12.1.1.6/revision5193994',
 authority='Offline whole retained original Sprite3D methods with prepared class initialization, arrays, dimensions, scale and false hotfix probes. No target calls.',
 sourceImage=dict(path=str(LIB),sha256=sha(LIB.read_bytes())),
 source=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex()) for a,n in RANGES+[(0x50abae8,0x2c),(0x50bf008,0x1ac)]],
 relocationTargets=[dict(slot=hex(a),targetRva=hex(reloc[a])) for a in slots],
 jumpTables=[dict(rva=hex(a),bytesHex=data(a,14).hex(),sha256=sha(data(a,14)))for a in [0x15ccf8c,0x15ccf9a,0x15ccfa8,0x15ccfba,0x15ccfc8]],
 dependencies=[dict(path=str(source_path.relative_to(ROOT)),sha256=sha(source_path.read_bytes()))],
 implementations=[dict(path=f,sha256=sha((ROOT/f).read_bytes())) for f in files],
 triangleTemplate=dict(values=[0,1,2,3,2,1],fixturePrepared=True,currentCapture=capture,
  sourceRoute='Sprite3D.cctor50bf140..188 allocates6 then InitializeArray(FieldInfoF270610), stores statics38. Fill50b7244..268 copies this template viaArray.CopyTo.',
  fixtureProvider='Prepared6-entry template copied by declared host Array.CopyTo provider; array allocator is capacity-preserving prepared provider.'),
 fixtures=fixtures,
 findings=['Sliced SplitHorizontal invokes original inner writer twice: left half unflipped then right half flipX=true, total32positions/32UV/108indices.',
  'Simple SplitHorizontal writes6vertices/12indices sharing seam; each half uses the full source sprite UV range with reversed second half.',
  'stRect ctor50feee4 takes left/right/top/bottom and derives dimensions; GetMeshRect performs source alignment before outer split.',
  'Slice borders use source pixel-scale offsets when target patch dimension>=textureDimension*scale; smaller patches use clamped scalar interpolation by border/textureDimension. This is not a generic border-sum clamp.',
  'Rotated SpriteInfo swaps grid UV component selection; actual PVE BG is rotated and its exported crop orientation is retained.',
  'set_FillAmount50abae8 forces RenderType3 even when fill equals the previous amount. Horizontal fill clamps0..1; zero returnsfalse/no upload, one callsSimple; reverse partial fill anchors right but uses source UV prefix.',
  'Planner pngUV is normalized top-left exported PNG coordinates, v down; localMesh retains original atlas UV and topology. Screen projection is the explicit existing orthographic50 bridge.'],
 contract=dict(targetCalls=0,gameEdits=False,wholeOriginalSlicedOuterAndInner=True,wholeOriginalSimpleAndHorizontalFill=True,
  originalTextureInfoGetters=True,originalRectAndScalarVectorInterpolation=True,
  preparedClassInitialized=True,hotfixProbeFalse=True,spriteInfoPresent=True,customUvCacheAbsent=True,
  pixelScaleProviderExternal=True,readyPredicateTrue=True,meshClearAndUploadRecorded=True,
  arrayCapacity=200,sliceScratchLength=200,templateCopyProviderExternal=True,
  admittedMirrors=[0,1],fillMirror=0,flipYFalse=True,
  actualCurrentHudVisibilityObserved=False,actualCurrentModeProfileSelected=False,materialCompositingEstablished=False),
 limits=['Caller must establish ordinary profile/mode, source HP fill setter, visibility and absence of runtime size/transform/color overrides.',
  'This does not execute class lazy initialization, Graphics3D scale producer, Unity Mesh upload/rendering, material shader or final HUD sorting/depth arbitration.',
  'Default triangle template is an explicit prepared provider boundary unless separately admitted by its typed current capture; current bytes alone do not establish cctor history.',
  'Mirrors2..6, fill mirror1, vertical/radial/tiled modes, customUVcache and false ready predicate are rejected rather than substituted.',
  'Planner only admits authored identity rotations/unit scales and constant white RGB; alpha is retained, runtime RGB tint is unsupported.',
  'Source zero-fill returnsfalse without uploads; planner emits an empty HP mesh and does not claim native mesh visibility lifecycle.',
  'Canvas projection/PNG basis conversion is a prepared browser drawing bridge, distinct from original local mesh arithmetic.'])
out=ROOT/'public/reference/native-hud-overhead/monster-sprite-mesh.json';encoded=json.dumps(proof,indent=2)+'\n'
if out.exists():assert out.read_text()==encoded,'Immutable monster mesh proof differs; use an addendum'
else:out.write_text(encoded)
print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures),triangleCaptureIncluded=capture is not None)))
