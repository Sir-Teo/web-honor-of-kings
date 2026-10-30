#!/usr/bin/env python3
"""Export format-checked native PVP16 artist navigation; no rendering mesh input."""
from pathlib import Path
import collections,hashlib,json,struct,sys
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from export_native_heroes import hash_bytes
from native_navigation_dom import parse_native_dom
root=Path(__file__).resolve().parents[2];rec=Path('/Users/teodev/Developer/hok-reference/recovered');volume=Path('/Users/teodev/Developer/hok-reference/volume-0');out=root/'public/reference/native-navigation';out.mkdir(exist_ok=True)
sha=lambda b:hashlib.sha256(b).hexdigest();canonical='/RawAssets/Shared/SceneExport/Artist/ART_Valley_01_Lowest_Artist/ART_Valley_01_Lowest_Artist_core.bytessv';key=hash_bytes(canonical.lower().encode());assert key=='be9aa14d0c4975df';raw=(volume/(key+'.bin')).read_bytes();dom,count=parse_native_dom(raw);assert count==223
manifest=json.loads((volume/'manifest.json').read_text());entry=next(x for x in manifest['files']if x['key']==key);assert entry['sha256']==sha(raw)
def unpack(b):assert len(b)%4==0;return list(struct.unpack('<'+'i'*(len(b)//4),b))
def meshes(data):
 result=[]
 for obj in data['children']:
  name=obj['attributes']['ON']['bytes'].decode();co=next(x for x in obj['children']if x['name']=='Cop');assert co['attributes']['Type']['bytes']==b'NavMesh';fields={x['name']:x for x in co['children']};verts=unpack(fields['vertex']['content']);tris=unpack(fields['tris']['content']);flags=unpack(fields['layerFlags']['content']);assert len(verts)%3==len(tris)%3==0 and len(flags)==len(tris)//3 and min(tris)>=0 and max(tris)<len(verts)//3
  ints={n:unpack(f['content'])for n,f in fields.items()if n not in['vertex','tris','layerFlags']};tr=next(x for x in obj['children']if x['name']=='T');transform={n:unpack(v['bytes'])for n,v in tr['attributes'].items()};assert transform['P']==[0,0,0]and transform['R']==[0,0,0]and transform['S']==[1000,1000,1000]
  receipts={n:{'nodeOffset':f['offset'],'contentOffset':f['contentOffset'],'bytes':len(f['content']),'sha256':sha(f['content'])}for n,f in fields.items()}
  result.append({'name':name,'vid':obj['attributes']['VID']['bytes'].decode(),'objectNodeOffset':obj['offset'],'componentNodeOffset':co['offset'],'transformRaw':transform,'verticesRawInt3':[verts[i:i+3]for i in range(0,len(verts),3)],'triangleIndices':tris,'layerFlags':flags,'authoredFields':ints,'fieldRanges':receipts})
 return result
rows=meshes(dom);assert len(rows)==12;ground=next(x for x in rows if x['name']=='Nav');wall=next(x for x in rows if x['name']=='Nav2');assert ground['authoredFields']['wallNavMesh']==[0]and wall['authoredFields']['wallNavMesh']==[1];assert ground['authoredFields']['extraNavMesh']==ground['authoredFields']['dynamicTemplate']==[0]
otherkey='3ed5c6a58c2d7ace';otherraw=(volume/(otherkey+'.bin')).read_bytes();otherdom,_=parse_native_dom(otherraw);other=meshes(otherdom);comparisons=[]
for m in rows:
 o=next(x for x in other if x['name']==m['name']);same={n:m[n]==o[n]for n in ['verticesRawInt3','triangleIndices','layerFlags','authoredFields','transformRaw']};assert m['name']not in['Nav','Nav2']or all(same.values()),(m['name'],same);comparisons.append({'name':m['name'],'equalSemanticFields':same})
# Deterministic exact-index edge graph derived from authored triangle topology.
vertices=ground['verticesRawInt3'];tri=ground['triangleIndices'];N=len(tri)//3;edges=collections.defaultdict(list);deg=[]
for i in range(N):
 ids=tri[i*3:i*3+3];a,b,c=[vertices[j]for j in ids]
 if (b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])==0:deg.append(i)
 for j in range(3):edges[tuple(sorted([ids[j],ids[(j+1)%3]]))].append(i)
assert not deg and all(len(v)<=2 for v in edges.values());neighbors=[[]for _ in range(N)];boundary=[]
for edge,owner in sorted(edges.items()):
 if len(owner)==2:a,b=owner;neighbors[a].append(b);neighbors[b].append(a)
 else:boundary.append({'vertexIndices':list(edge),'triangle':owner[0]})
for n in neighbors:n.sort()
remaining=set(range(N));components=[]
while remaining:
 stack=[remaining.pop()];size=0
 while stack:
  i=stack.pop();size+=1
  for j in neighbors[i]:
   if j in remaining:remaining.remove(j);stack.append(j)
 components.append(size)
assert components==[1131];bounds={'min':[min(v[i]for v in vertices)for i in range(3)],'max':[max(v[i]for v in vertices)for i in range(3)]}
code=[];image=rec/'gamecore-live-executable/libGameCore-live-code.so';cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN)
with image.open('rb')as f:
 elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];relas={r['r_offset']:r['r_addend']for s in elf.iter_sections()if s['sh_type']=='SHT_RELA'for r in s.iter_relocations()}
 for name,rv,n in [('native_navmesh_descriptor',0x35f6614,0x70),('native_navmesh_ctor',0x35f7e8c,0x40),('native_navmesh_parser_stub',0x35f7e70,0xc),('native_navmesh_parser',0x35f6e88,0xb94),('source_height_query_selection',0x35b3e24,0x100),('source_xz_bounds',0x3df9d84,0x5c),('native_design_pathbuilder',0x35df458,0x110)]:
  s=next(s for s in segments if s['p_vaddr']<=rv<rv+n<=s['p_vaddr']+s['p_filesz']);off=s['p_offset']+rv-s['p_vaddr'];f.seek(off);b=f.read(n);code.append({'name':name,'rva':hex(rv),'length':n,'fileOffset':hex(off),'sha256':sha(b),'bytesHex':b.hex(),'assembly':[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in cs.disasm(b,rv)]})
 fixes={hex(a):hex(relas[a])for a in[0x48b2d28,0x4b2fcc0,0x4bda968,0x4bda9c8,0x4b2e8c8,0x4b307d8,0x4bab3c0]};assert relas[0x48b2d28]==0x35f7e70 and relas[0x4b2fcc0]==0x35f6e88
captures=[]
for fn in[rec/'native-navigation/nav-schema-1028-a-summary.json',rec/'native-navigation/nav-consumer-1028-a-summary.json']:
 j=json.loads(fn.read_text());items=j.get('receipts',[])or[r['receipt']for r in j['rows']]
 for c in items:
  p=Path(c['output']);b=p.read_bytes();assert sha(b)==c['sha256'];captures.append({'receipt':c,'bytesHex':b.hex()})
proof={'schema':1,'authority':'Full64 native resource-key match, exact size-framed native DOM geometry and source NavMesh DOM consumer; no render mesh inference','source':{'canonicalResourcePath':canonical,'computedFull64Key':key,'resourceSha256':sha(raw),'bytes':len(raw),'domNodeCount':count,'nativeImage':str(image),'nativeImageSha256':sha(image.read_bytes()),'scope':'Retained lowest artist candidate for Valley/PVP16 source family; active native sidecar load/instance is not observed.','familyDependency':{'path':'/reference/native-scene/lowest-artist-graph.json','sha256':sha((root/'public/reference/native-scene/lowest-artist-graph.json').read_bytes())}},'geometry':{'selectedAuthoredGroundMesh':'Nav','selectedGroundTriangleCount':N,'selectedGroundVertexCount':len(vertices),'groundRawBounds':bounds,'groundYValues':sorted({v[1]for v in vertices}),'wallMesh':'Nav2','wallTriangles':len(wall['triangleIndices'])//3,'extraMeshes':[x['name']for x in rows if x['name']not in['Nav','Nav2']]},'meshes':rows,'derivedGroundGraph':{'authority':'Exact shared-index triangle edges; derived offline, not native A* execution','neighbors':neighbors,'boundaryEdges':boundary,'connectedComponentSizes':components,'nonManifoldEdges':0,'degenerateXZTriangles':0},'sourceConsumer':{'component':'NavMesh ctor35f7e8c installs VT48b2c80. VT+a8→35f7e70→4b2fcc0→35f6e88 DOM parser. Reflection independently exposes sNavMesh_ at component+30.','vertex':'35f6f38..74 constructs literalvertex; selected DOM child40d1418; content40d1884→pointer/byte length.35f7054..70dc reads 12-byte chunks as three W integers then appends to SNavMesh+10. No float conversion or render mesh access.','indices':'35f6fb8..6fe4 literaltris;35f70e0..7130 reads4-byte W indices and appends to SNavMesh+30. Grouping3 indices per triangle is additionally checked against source per-triangle layerFlags cardinality.','layerFlags':'35f71f4..72ac loadslayerFlags child and appendsW values to SNavMesh+70.','region':'35f72b0..7318 loadsregionId asbyte intoSNavMesh+1f8.','extraAndWall':'35f75c4..7640 parsesextraNavMesh→SNavMesh+1ac;35f7644..76bc parseswallNavMesh→1ad. These authored types remain separate.','enabledAndMask':'35f792c..799c literal enable→1fa;35f79a0..7a18 validForAll→1fb. Query35b3ea4..ed0 skipsdisabled then acceptsvalidForAll or tests region bit against caller mask. Caller mask is not supplied by this export.','queryBoundary':'3df9d84 tests X andZ against SNavMesh raw bounds178/17c +sizes180/184 inclusively. It does not clamp to a scene rectangle or read camera bounds.'},'coordinateFrame':{'positions':'Source signed32 integerXYZ triplets; identity native parent/object transform in selected authored Nav records. Native Unity-style Y-up, unreflected X/Z.','displayBridge':'Divide raw coordinates by1000 for source world/display under the separately proved movement display bridge. Never apply browser X reflection to path-query inputs.','scaleAuthority':'Nav authoring T scale[1000,1000,1000], P/LP/R/LRzero; source runtime vertex loader preserves W integers. Active packed-cell/parent transforms remain separate.'},'crossSidecarCorroboration':{'otherFileKey':otherkey,'otherFileSha256':sha(otherraw),'logicalNameOfOtherFileEstablished':False,'meshes':comparisons},'sourceCode':code,'relocationSlots':fixes,'captures':captures,'admission':{'packagedGroundGeometryEstablished':True,'sourceIntegerVertexIndexConsumerEstablished':True,'activeNativeMapOrQueryObserved':False,'nativePathSearchAlgorithmEstablished':False,'dynamicCutOverlayApplied':False,'actorRadiusOrWallSelectionEstablished':False},'limits':['Lowest candidate source family is bound; neither currently selected PvP16 sidecar nor all map versions are observed.','Nav2 wall geometry, extra/dynamic templates,25designNavMeshCuts, camp/radius/region masks and replacement/door lifecycles are not silently unioned with ground.','Derived exact-edge adjacency/geometry queries are reusable source-data operations; they do not reproduce native A*, tie order, snapping, funnel, sliding, packed cells or scheduling.','No Game, native/UI or shared renderer changes.']}
f=out/'pvp16-lowest-artist-graph.json';f.write_text(json.dumps(proof,indent=2)+'\n');print(f,sha(f.read_bytes()),'triangles',N,'boundary',len(boundary));(root/'src/native-map-navigation-profile.ts').write_text('// Generated by build_native_map_navigation.py.\nexport const NATIVE_MAP_NAVIGATION_SOURCE = '+json.dumps({'url':'/reference/native-navigation/pvp16-lowest-artist-graph.json','sha256':sha(f.read_bytes()),'sourceKey':key,'ground':'Nav','groundVertices':len(vertices),'groundTriangles':N,'nativeAlgorithmEstablished':False},separators=(',',':'))+' as const;\n')
