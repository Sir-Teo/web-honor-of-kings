#!/usr/bin/env python3
"""Source-bound CustomLighting→native Transform parent chain. Passive reads only.
Initial stage captures native name getter bodies; does not assume name layout,
scan child arrays, resolve instance IDs, invoke methods or mutate target state.
"""
import argparse,datetime,hashlib,json,struct,subprocess,sys
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from elftools.elf.elffile import ELFFile
p=argparse.ArgumentParser();p.add_argument('--adb',type=Path,required=True);p.add_argument('--serial',default='emulator-5554');p.add_argument('--pid',type=int,required=True);p.add_argument('--il2cpp-base',type=lambda s:int(s,0),required=True);p.add_argument('--unity-base',type=lambda s:int(s,0),required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--terrain-selected-properties',action='store_true',help='Requires --terrain-maintex-uv; exact name hash lookups for Power/Color/ExposureColor and selected material/global queries only');p.add_argument('--terrain-maintex-uv',action='store_true',help='Requires --terrain-shader-texture; exact selected MainTex cached-descriptor binary lookup, no property scan');p.add_argument('--terrain-shader-texture',action='store_true',help='Requires --terrain-render-inputs; exact ShaderID and single-root _MainTex only, with source cache gates');p.add_argument('--terrain-render-inputs',action='store_true',help='Requires --terrain-leaf; typed sameleaf MeshRenderer/first Material and raw lightmap bindings only');p.add_argument('--terrain-leaf',action='store_true',help='Requires --scene-mesh-candidate; single Buff/PGD leaf→strict MeshFilter/Mesh types and exact instanceID lookup, no scan');p.add_argument('--scene-mesh-candidate',action='store_true',help='Requires --native-names; test only authored root child17 for exact SceneMesh name, no enumeration');p.add_argument('--native-names',action='store_true',help='Read only parent-chain native GO names after exact c4a61c getter admission; no child arrays');p.add_argument('--reference',type=Path,default=Path('/Users/teodev/Developer/hok-reference'));a=p.parse_args();assert not a.terrain_selected_properties or a.terrain_maintex_uv,'--terrain-selected-properties requires --terrain-maintex-uv';assert not a.terrain_maintex_uv or a.terrain_shader_texture,'--terrain-maintex-uv requires --terrain-shader-texture';assert not a.terrain_shader_texture or a.terrain_render_inputs,'--terrain-shader-texture requires --terrain-render-inputs';assert not a.terrain_render_inputs or a.terrain_leaf,'--terrain-render-inputs requires --terrain-leaf';assert not a.terrain_leaf or a.scene_mesh_candidate,'--terrain-leaf requires --scene-mesh-candidate';assert not a.scene_mesh_candidate or a.native_names,'--scene-mesh-candidate requires --native-names';assert not a.output.exists(),'Fresh output directory required';a.output.mkdir(parents=True)
PKG='com.levelinfinite.sgameGlobal.midaspay';mask=0xffffffffffffff;sha=lambda b:hashlib.sha256(b).hexdigest();q=lambda b,o=0:struct.unpack_from('<Q',b,o)[0]&mask
adb=[str(a.adb),'-s',a.serial];assert str(a.pid)in subprocess.check_output(adb+['shell','pidof',PKG],text=True).split()
maps=subprocess.check_output(adb+['exec-out',f'su 0 cat /proc/{a.pid}/maps'],text=True);(a.output/'maps.txt').write_text(maps)
for module,base in [('libil2cpp',a.il2cpp_base),('libunity',a.unity_base)]:assert any(module in s and int(s.split()[0].split('-')[0],16)-int(s.split()[2],16)==base for s in maps.splitlines()),('Load bias absent in fresh maps',module,hex(base))
artifacts={};handles=[]
for name in ['libil2cpp','libunity']:
 path=a.reference/'recovered'/(name+'-valid.so');f=path.open('rb');e=ELFFile(f);artifacts[name]=(f,e);handles.append(f)
def source(module,rva,size):
 f,e=artifacts[module];s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD'and s['p_vaddr']<=rva<rva+size<=s['p_vaddr']+s['p_filesz']);f.seek(s['p_offset']+rva-s['p_vaddr']);return f.read(size)
receipts=[];anchors=[];stage=None
result={'schemaVersion':1,'authority':'Source-bound passive CustomLighting/native Transform parent reads only; no native invocation or terrain identity inferred.','pid':a.pid,'il2cppBase':hex(a.il2cpp_base),'unityBase':hex(a.unity_base),'mapsSha256':sha(maps.encode()),'nodes':[],'sourceChecks':[],'limits':['Current lighting singleton is a loaded component entry point, not terrain identity.','Native GameObject name getter is captured but not invoked or assigned a guessed string field.','Only direct parent pointers are followed, maximum4 transforms. Child counts/pointers are captured, no child arrays are scanned.','Original APK6 source versus patched tutorial resources remain distinct. Snapshot is non-atomic; all used bytes are bracketed.']}
def read(n,addr,size,anchor=True):
 global stage
 stage=n;addr&=mask;assert 0x6000000000<addr<0x8000000000 and 0<size<=4096,('Unadmitted bound',n,hex(addr),size)
 out=a.output/(n+'.bin');subprocess.run([sys.executable,str(Path(__file__).with_name('read_android_process_bytes.py')),'--adb',str(a.adb),'--serial',a.serial,'--package',PKG,'--pid',str(a.pid),'--address',hex(addr),'--length',str(size),'--output',str(out)],check=True,capture_output=True)
 b=out.read_bytes();rc=json.loads(out.with_suffix('.bin.json').read_text());assert len(b)==size and sha(b)==rc['sha256'];receipts.append(rc)
 if anchor:anchors.append((n,addr,b))
 return b
try:
 for n,module,base,rva,size in [('lighting-singleton','libil2cpp',a.il2cpp_base,0xc28b294,0x4c),('component-transform','libunity',a.unity_base,0x9b06f0,0x24),('component-gameobject','libunity',a.unity_base,0x9b07b8,0x18),('transform-parent','libunity',a.unity_base,0x9c7c14,0x20),('transform-child-count','libunity',a.unity_base,0x9c9150,0x1c),('transform-child-access','libunity',a.unity_base,0x9c99d8,0x30),('native-object-name-dispatch','libunity',a.unity_base,0x9b9028,0x20),('meshfilter-sharedmesh-id','libunity',a.unity_base,0x981f3c,0x18)]:
  body=read('code-'+n,base+rva,size);assert body==source(module,rva,size),('Runtime source mismatch',n);result['sourceChecks'].append({'name':n,'module':module,'rva':hex(rva),'length':size,'sha256':sha(body)})
 if a.terrain_leaf:
  for n,rva,size in [('component-count-loop',0x10a84fc,0x3c),('meshfilter-factory',0xe2d634,0x14),('meshfilter-id-resolution',0x981f3c,0x12c),('mesh-constructor-vtable',0x1930938,0x14),('mesh-name-getter',0xc3d818,8),('mesh-vertex-count-getter',0x98db80,0x20),('mesh-submesh-count-getter',0x98dba8,0x20)]:
   body=read('code-'+n,a.unity_base+rva,size);assert body==source('libunity',rva,size),('Runtime source mismatch',n);result['sourceChecks'].append({'name':n,'module':'libunity','rva':hex(rva),'length':size,'sha256':sha(body)})
 if a.terrain_render_inputs:
  for n,rva,size in [('meshrenderer-factory-final-vtable',0xe108ec,0x30),('renderer-getsharedmaterial',0x96a6c4,0x168),('meshrenderer-material-getters',0xd662fc,0x14),('meshrenderer-enabled-getter',0xd65e10,8),('renderer-lightmap-index',0x96da28,0x2c),('renderer-lightmap-st',0x96dc08,0x28),('material-factory-vtable',0xf38db4,0x20),('material-shader-id',0x975254,0x1c),('material-queue-field',0x975a14,0x20)]:
   code=read('code-'+n,a.unity_base+rva,size);assert code==source('libunity',rva,size),('Runtime source mismatch',n);result['sourceChecks'].append({'name':n,'module':'libunity','rva':hex(rva),'length':size,'sha256':sha(code)})
 if a.terrain_shader_texture:
  for n,rva,size in [('shader-resident-id-resolver',0xf309e0,0xdc),('shader-factory-vtable',0x199c858,0x24),('shader-name-wrapper',0x197b15c,0x28),('shader-name-record-choice',0x197feb8,0x38),('material-effective-queue',0x975a14,0x3c),('material-texture-cache-and-root',0xf358ec,0xa0),('material-texture-return-id',0xf35b5c,0x10),('native-property-id-name',0xf754a4,0x30),('texture2d-final-factory-vtable',0xda36e8,0x34),('material-stored-texture-st',0xf35e4c,0x1c)]:
   code=read('code-'+n,a.unity_base+rva,size);assert code==source('libunity',rva,size),('Runtime source mismatch',n);result['sourceChecks'].append({'name':n,'module':'libunity','rva':hex(rva),'length':size,'sha256':sha(code)})
 if a.terrain_maintex_uv:
  for n,rva,size in [('material-effective-uv-query',0xf35cd8,0x130),('material-effective-uv-default',0xf36080,0x10),('material-effective-uv-output',0xf36060,8)]:
   code=read('code-'+n,a.unity_base+rva,size);assert code==source('libunity',rva,size),('Runtime source mismatch',n);result['sourceChecks'].append({'name':n,'module':'libunity','rva':hex(rva),'length':size,'sha256':sha(code)})
 if a.terrain_selected_properties:
  for n,rva,size in [('property-name-hash-lookup',0xf733bc,0x164),('material-power-root',0xf34cd8,0xa0),('material-color-root',0xf344f4,0xb4),('material-float-selected-cache',0xf34e1c,0xf8),('material-color-selected-cache',0xf349ac,0xd0),('material-color-data-flags',0xf517d0,0x5c),('shader-global-vector-query',0x9732c4,0x114)]:
   code=read('code-'+n,a.unity_base+rva,size);assert code==source('libunity',rva,size),('Runtime source mismatch',n);result['sourceChecks'].append({'name':n,'module':'libunity','rva':hex(rva),'length':size,'sha256':sha(code)})
 cls=q(read('lighting-class-cell',a.il2cpp_base+0xf1a2ed8,8));sf=q(read('lighting-static-fields',cls+0xb8,8));managed=q(read('lighting-singleton-field',sf,8));actualcls=q(read('lighting-object-class',managed,8));np=q(read('lighting-class-name-field',actualcls+0x10,8));name=read('lighting-class-name',np,64).split(b'\0')[0].decode();assert name=='CustomLighting',('Unexpected lighting type',name)
 native=q(read('lighting-native-field',managed+8,8));go=q(read('lighting-native-gameobject-field',native+0x30,8));components=q(read('lighting-go-components-field',go+0x30,8));transform=q(read('lighting-go-first-component',components,16),8)
 result['lighting']={'classPointer':hex(actualcls),'managedInstance':hex(managed),'nativeComponent':hex(native),'nativeGameObject':hex(go),'nativeTransform':hex(transform)}
 seen=set()
 for depth in range(4):
  assert transform not in seen,('Parent cycle',hex(transform));seen.add(transform);prefix='parent-'+str(depth)
  go=q(read(prefix+'-gameobject-field',transform+0x30,8));vtable=q(read(prefix+'-gameobject-vtable',go,8));fn=q(read(prefix+'-name-getter-field',vtable+0x50,8));rva=fn-a.unity_base;assert 0<rva<0x2000000,('Native name getter outside selected Unity module',hex(fn))
  body=read(prefix+'-name-getter-code',fn,128);assert body==source('libunity',rva,128),('Name getter source mismatch',hex(rva))
  nativeName=None
  if a.native_names:
   assert rva==0xc4a61c and body[:8]==bytes.fromhex('003040f9c0035fd6'),('Unadmitted native GameObject name getter',hex(rva))
   nameptr=q(read(prefix+'-native-name-field',go+0x60,8));parts=[]
   for off in range(0,256,8):
    chunk=read(prefix+'-native-name-'+str(off),nameptr+off,8);parts.append(chunk.split(b'\0',1)[0])
    if b'\0'in chunk:break
   else:raise AssertionError(('Native name exceeds256-byte bound',prefix))
   nativeName=b''.join(parts).decode('utf-8')
  childbytes=read(prefix+'-child-pointer-count',transform+0x70,0x14);parent=q(read(prefix+'-parent-field',transform+0x90,8));count=struct.unpack_from('<I',childbytes,0x10)[0];assert count<=4096,('Child count rejected',count)
  result['nodes'].append({'depth':depth,'nativeName':nativeName,'nativeTransform':hex(transform),'nativeGameObject':hex(go),'nativeGameObjectVtable':hex(vtable),'nameGetterRva':hex(rva),'nameGetterCodeSha256':sha(body),'nameGetterAssembly':[{'rva':hex(i.address),'instruction':i.mnemonic+' '+i.op_str}for i in Cs(CS_ARCH_ARM64,CS_MODE_ARM).disasm(body,rva)],'parentTransform':hex(parent),'childPointer':hex(q(childbytes)),'childCount':count,'childrenRead':False})
  if not parent:break
  transform=parent
 if a.scene_mesh_candidate:
  root=result['nodes'][-1];assert root['nativeName']=='Artist'and root['parentTransform']=='0x0'and result['nodes'][0]['nativeName']=='Directional Light',('Unadmitted named source artist chain',[(n['nativeName'],n['parentTransform'])for n in result['nodes']])
  # Finite authored ordinal hypothesis, NOT an assumption that runtime creation preserves order.
  assert root['childCount']>17,('Authored candidate index unavailable',root['childCount'])
  child=q(read('scene-mesh-candidate-transform',int(root['childPointer'],16)+17*8,8));go=q(read('scene-mesh-candidate-gameobject',child+0x30,8));vt=q(read('scene-mesh-candidate-go-vtable',go,8));fn=q(read('scene-mesh-candidate-name-getter-field',vt+0x50,8));assert fn==a.unity_base+0xc4a61c,('Candidate name getter not admitted',hex(fn))
  body=read('scene-mesh-candidate-name-getter-code',fn,8);assert body==bytes.fromhex('003040f9c0035fd6')and body==source('libunity',0xc4a61c,8)
  np=q(read('scene-mesh-candidate-name-field',go+0x60,8));parts=[]
  for off in range(0,256,8):
   chunk=read('scene-mesh-candidate-name-'+str(off),np+off,8);parts.append(chunk.split(b'\0',1)[0])
   if b'\0'in chunk:break
  else:raise AssertionError('Candidate name exceeds256-byte bound')
  name=b''.join(parts).decode('utf-8');result['sceneMeshCandidate']={'authoredRootChildIndex':17,'sourceDomByteOffset':24228,'nativeTransform':hex(child),'nativeGameObject':hex(go),'nativeName':name,'qualification':'Single authored ordinal tested and exact name validated; runtime ordering not assumed. No sibling scan or mesh identity inferred.'};assert name=='SceneMesh',('Candidate name mismatch; no sibling fallback',name)
  parent=q(read('scene-mesh-candidate-parent-field',child+0x90,8));assert parent==int(root['nativeTransform'],16),('Candidate parent mismatch',hex(parent))
  cp=q(read('scene-mesh-candidate-component-vector',go+0x30,8));first=read('scene-mesh-candidate-first-component',cp,16);assert q(first,8)==child,('Candidate first component is not selected Transform',hex(q(first,8)))
  ch=read('scene-mesh-candidate-child-pointer-count',child+0x70,0x14);count=struct.unpack_from('<I',ch,0x10)[0];assert count<=4096
  result['sceneMeshCandidate'].update({'parentTransform':hex(parent),'childPointer':hex(q(ch)),'childCount':count,'childrenRead':False,'sharedMeshObserved':False})
 if a.terrain_leaf:
  def cstring(label,ptr):
   parts=[]
   for off in range(0,256,8):
    chunk=read(label+'-'+str(off),ptr+off,8);parts.append(chunk.split(b'\0',1)[0])
    if b'\0'in chunk:return b''.join(parts).decode('utf-8')
   raise AssertionError(('Native name exceeds256-byte bound',label))
  current=result['sceneMeshCandidate'];edges=[]
  for label,index,expected in [('terrain-buff',5,'Buff'),('terrain-leaf',0,'PGD_M_MYHDLair_01_[0]')]:
   assert current['childCount']>index,('Source candidate unavailable',label,index,current['childCount'])
   child=q(read(label+'-transform',int(current['childPointer'],16)+index*8,8));go=q(read(label+'-gameobject',child+0x30,8));vt=q(read(label+'-go-vtable',go,8));fn=q(read(label+'-name-getter-field',vt+0x50,8));assert fn==a.unity_base+0xc4a61c
   code=read(label+'-name-getter-code',fn,8);assert code==bytes.fromhex('003040f9c0035fd6')and code==source('libunity',0xc4a61c,8)
   name=cstring(label+'-name',q(read(label+'-name-field',go+0x60,8)));assert name==expected,('Source candidate name mismatch; no sibling fallback',label,name)
   parent=q(read(label+'-parent',child+0x90,8));assert parent==int(current['nativeTransform'],16),('Source candidate parent mismatch',label,hex(parent))
   ch=read(label+'-child-pointer-count',child+0x70,0x14);count=struct.unpack_from('<I',ch,0x10)[0];assert count<=4096
   current={'sourceCandidateChildIndex':index,'nativeName':name,'nativeTransform':hex(child),'nativeGameObject':hex(go),'parentTransform':hex(parent),'childPointer':hex(q(ch)),'childCount':count};edges.append(current)
  result['terrainLeaf']={'path':edges,'qualification':'Only two source-derived child candidates tested. Exact names/parents required; no sibling fallback. Native metadata matching is not full mesh byte identity or whole-map identity.'}
  cc=struct.unpack('<Q',read('terrain-leaf-component-count',go+0x40,8))[0];assert 1<cc<=64,('Component count rejected',cc)
  cp=q(read('terrain-leaf-component-vector',go+0x30,8));component=read('terrain-leaf-source-component1',cp+16,16);mf=q(component,8);mfvt=q(read('terrain-leaf-meshfilter-vtable',mf,8));assert mfvt==a.unity_base+0x1c2cc58,('Candidate component not source native MeshFilter',hex(mfvt))
  ident=struct.unpack('<i',read('terrain-leaf-sharedmesh-id',mf+0x38,4))[0];assert ident!=0,'Selected MeshFilter sharedMeshID iszero'
  result['terrainLeaf']['meshFilter']={'nativePointer':hex(mf),'nativeVtable':hex(mfvt),'sourceComponentIndex':1,'observedComponentCount':cc,'sharedMeshSignedInstanceID':ident}
  table=q(read('terrain-leaf-object-map-cell',a.unity_base+0x1d868a0,8));h=read('terrain-leaf-object-map-header',table,24);base=q(h);indexMask=struct.unpack_from('<Q',h,8)[0];shift=struct.unpack_from('<b',h,16)[0];assert 0<=shift<64 and 0<indexMask<=0xffffffff,('Object map bounds rejected',indexMask,shift)
  hashed=((ident&0xffffffffffffffff)*0x9e3779b97f4a7c15)&0xffffffffffffffff;ix=hashed>>shift;assert ix<=indexMask
  probes=[];found=None;seen=set()
  for trial in range(64):
   assert ix not in seen,('Object map cycle',ix);seen.add(ix);group=base+(ix>>3)*0x88;slot=ix&7;control=read('terrain-leaf-object-control-'+str(trial),group+slot,1)[0];probe={'index':ix,'control':control};probes.append(probe)
   if control>=128:break
   key=struct.unpack('<i',read('terrain-leaf-object-key-'+str(trial),group+slot*16+8,4))[0];probe['key']=key
   if key==ident:found=q(read('terrain-leaf-object-value',group+slot*16+16,8));break
   deltaIndex=control&127
   if deltaIndex==0:break
   dbytes=read('terrain-leaf-object-delta-'+str(trial),a.unity_base+0x2c9b90+deltaIndex*8,8);assert dbytes==source('libunity',0x2c9b90+deltaIndex*8,8);delta=struct.unpack('<Q',dbytes)[0];ix=(ix+delta)&indexMask
  result['terrainLeaf']['exactObjectLookup']={'table':hex(table),'base':hex(base),'mask':indexMask,'shift':shift,'signedInstanceID':ident,'probes':probes,'nativeMesh':hex(found)if found else None,'scan':False};assert found,'Exact resident object lookupmiss; no native fallback or object scan'
  mvt=q(read('terrain-leaf-native-mesh-vtable',found,8));assert mvt==a.unity_base+0x1c57108,('Resolved object not source native Mesh',hex(mvt))
  namefn=q(read('terrain-leaf-native-mesh-name-function',mvt+0x50,8));assert namefn==a.unity_base+0xc3d818;code=read('terrain-leaf-native-mesh-name-code',namefn,8);assert code==source('libunity',0xc3d818,8)
  name=cstring('terrain-leaf-native-mesh-name',q(read('terrain-leaf-native-mesh-name-field',found+0x30,8)));data=q(read('terrain-leaf-native-mesh-data-field',found+0x38,8));vertices=struct.unpack('<I',read('terrain-leaf-native-mesh-vertex-count',data+0x78,4))[0];submeshes=struct.unpack('<I',read('terrain-leaf-native-mesh-submesh-count',data+0xd8,4))[0];assert vertices<=10000000 and submeshes<=1000
  result['terrainLeaf']['loadedMeshMetadata']={'nativePointer':hex(found),'nativeVtable':hex(mvt),'name':name,'vertexCount':vertices,'subMeshCount':submeshes,'matchesRetainedLowCandidate':name=='PGD_M_MYHDLair_01_lod2_low'and vertices==1935 and submeshes==1,'matchesRetainedHighCandidate':name=='PGD_M_MYHDLair_01_high'and vertices==3257 and submeshes==1,'meshByteIdentityProved':False,'entireMapIdentityProved':False}
 if a.terrain_render_inputs:
  leaf=result['terrainLeaf'];go=int(leaf['path'][-1]['nativeGameObject'],16);amount=struct.unpack('<Q',read('terrain-renderer-component-count',go+0x40,8))[0];assert 2<amount<=64,('Renderer component count rejected',amount)
  cp=q(read('terrain-renderer-component-vector',go+0x30,8));rr=q(read('terrain-renderer-component2',cp+32,16),8);rvt=q(read('terrain-renderer-vtable',rr,8));assert rvt==a.unity_base+0x1c2c690,('Candidate component not strict source MeshRenderer',hex(rvt))
  pairs=read('terrain-renderer-material-vfuncs',rvt+0x110,16);assert q(pairs)==a.unity_base+0xd662fc and q(pairs,8)==a.unity_base+0xd66304
  enabledfn=q(read('terrain-renderer-enabled-vfunc',rvt+0xd0,8));assert enabledfn==a.unity_base+0xd65e10
  count=struct.unpack('<I',read('terrain-renderer-material-count',rr+0x1f0,4))[0];assert count<=16,('Material count exceeds finite bound',count)
  enabled=read('terrain-renderer-enabled-byte',rr+0x26c,1)[0]&1;indices=list(struct.unpack('<2H',read('terrain-renderer-lightmap-indices',rr+0x1b4,4)));st=list(struct.unpack('<8f',read('terrain-renderer-lightmap-st',rr+0x194,32)))
  ri={'nativeMeshRenderer':hex(rr),'nativeVtable':hex(rvt),'sourceComponentIndex':2,'materialCount':count,'enabled':bool(enabled),'lightmapSelectors':[{'selector':i,'rawIndex':indices[i],'sourceGetterIndex':-1 if indices[i]==65535 else indices[i],'scaleOffset':st[i*4:i*4+4]}for i in range(2)],'qualification':'Current typed sameleaf Renderer CPU fields. Selector0/1 meanings are not renamed without managed caller proof; no active draw, texture/lightmap texture or GPU state inferred.'};leaf['renderInputs']=ri
  if count:
   materialIds=q(read('terrain-renderer-material-id-array',rr+0x1e0,8));ident=struct.unpack('<i',read('terrain-renderer-material0-id',materialIds,4))[0];ri['material0']={'signedInstanceID':ident};assert ident!=0,'First sharedMaterialID iszero; no fallback Material inferred'
   table=q(read('terrain-material-object-map-cell',a.unity_base+0x1d868a0,8));h=read('terrain-material-object-map-header',table,24);base=q(h);indexMask=struct.unpack_from('<Q',h,8)[0];shift=struct.unpack_from('<b',h,16)[0];assert 0<=shift<64 and 0<indexMask<=0xffffffff
   hashed=((ident&0xffffffffffffffff)*0x9e3779b97f4a7c15)&0xffffffffffffffff;ix=hashed>>shift;assert ix<=indexMask;probes=[];seen=set();found=None
   for trial in range(64):
    assert ix not in seen,('Material object-map cycle',ix);seen.add(ix);group=base+(ix>>3)*0x88;slot=ix&7;control=read('terrain-material-object-control-'+str(trial),group+slot,1)[0];probe={'index':ix,'control':control};probes.append(probe)
    if control>=128:break
    key=struct.unpack('<i',read('terrain-material-object-key-'+str(trial),group+slot*16+8,4))[0];probe['key']=key
    if key==ident:found=q(read('terrain-material-object-value',group+slot*16+16,8));break
    deltaIndex=control&127
    if deltaIndex==0:break
    db=read('terrain-material-object-delta-'+str(trial),a.unity_base+0x2c9b90+deltaIndex*8,8);assert db==source('libunity',0x2c9b90+deltaIndex*8,8);ix=(ix+struct.unpack('<Q',db)[0])&indexMask
   ri['material0']['exactObjectLookup']={'table':hex(table),'mask':indexMask,'shift':shift,'probes':probes,'nativePointer':hex(found)if found else None,'scan':False};assert found,'Exact firstMaterial resident lookupmiss; no native fallback or scan'
   vt=q(read('terrain-material-vtable',found,8));assert vt==a.unity_base+0x1c4e8a0,('Resolved firstMaterial is not strict source Material',hex(vt));namefn=q(read('terrain-material-name-function',vt+0x50,8));assert namefn==a.unity_base+0xc3d818
   code=read('terrain-material-name-code',namefn,8);assert code==source('libunity',0xc3d818,8);name=cstring('terrain-material-name',q(read('terrain-material-name-field',found+0x30,8)));fields=read('terrain-material-shader-queue-fields',found+0x38,8);shaderId,rawQueue=struct.unpack('<ii',fields)
   ri['material0'].update({'nativePointer':hex(found),'nativeVtable':hex(vt),'name':name,'shaderSignedInstanceID':shaderId,'rawRenderQueueOverride':rawQueue,'shaderResolved':False,'texturesResolved':False,'qualification':'Typed current native Material identity/name plus source fields only. Negative raw queue requires Shader fallback before effective queue can be stated. ShaderID, texture bindings, property overrides and active draw remain separate.'})
 if a.terrain_shader_texture:
  mat=result['terrainLeaf']['renderInputs']['material0'];mp=int(mat['nativePointer'],16)
  def exact_native_id(label,ident):
   assert ident!=0,('Zero selected instanceID',label)
   table=q(read(label+'-map-cell',a.unity_base+0x1d868a0,8));h=read(label+'-map-header',table,24);base=q(h);maskIndex=struct.unpack_from('<Q',h,8)[0];shift=struct.unpack_from('<b',h,16)[0];assert 0<=shift<64 and 0<maskIndex<=0xffffffff
   ix=(((ident&0xffffffffffffffff)*0x9e3779b97f4a7c15)&0xffffffffffffffff)>>shift;assert ix<=maskIndex;probes=[];seen=set();found=None
   for t in range(64):
    assert ix not in seen,('Exact native map cycle',label,ix);seen.add(ix);group=base+(ix>>3)*0x88;slot=ix&7;control=read(label+'-control-'+str(t),group+slot,1)[0];entry={'index':ix,'control':control};probes.append(entry)
    if control>=128:break
    key=struct.unpack('<i',read(label+'-key-'+str(t),group+slot*16+8,4))[0];entry['key']=key
    if key==ident:found=q(read(label+'-value',group+slot*16+16,8));break
    di=control&127
    if di==0:break
    raw=read(label+'-delta-'+str(t),a.unity_base+0x2c9b90+di*8,8);assert raw==source('libunity',0x2c9b90+di*8,8);ix=(ix+struct.unpack('<Q',raw)[0])&maskIndex
   receipt={'signedInstanceID':ident,'nativePointer':hex(found)if found else None,'table':hex(table),'mask':maskIndex,'shift':shift,'probes':probes,'scan':False};assert found,('Selected resident lookup missed; no fallback',label,receipt);return found,receipt
  shader,lookup=exact_native_id('terrain-shader',mat['shaderSignedInstanceID']);vt=q(read('terrain-shader-vtable',shader,8));assert vt==a.unity_base+0x1c57ac8,('Resolved Shader type not admitted',hex(vt))
  pairs=read('terrain-shader-name-function',vt+0x50,8);assert q(pairs)==a.unity_base+0x197b15c;refFn=q(read('terrain-shader-name-record-function',vt+0xa8,8));assert refFn==a.unity_base+0x197feb8
  extra=q(read('terrain-shader-name-override-field',shader+0x90,8));selected=shader+0x40;branch={'overridePointer':hex(extra),'selected':'Shader+40 fallback'}
  if extra:
   raw=read('terrain-shader-override-name-record',extra+0x80,0x21);length=24-raw[0x18] if raw[0x20]==1 else struct.unpack_from('<Q',raw,0x10)[0];branch.update(overrideTag=raw[0x20],sourceNonemptyValue=length)
   if length!=0:selected=extra+0x80;branch['selected']='Shader+90 object+80 nonempty override'
  rec=read('terrain-shader-selected-name-record',selected,0x21);nativeNamePtr=selected if rec[0x20]==1 else q(rec);name=cstring('terrain-shader-name',nativeNamePtr)
  observedShader={'nativePointer':hex(shader),'nativeVtable':hex(vt),'name':name,'nameSourceBranch':branch,'exactObjectLookup':lookup,'activeProgramObserved':False};mat['shader']=observedShader;mat['shaderResolved']=True
  queue=mat['rawRenderQueueOverride']
  if queue<0:
   state=q(read('terrain-shader-state-field',shader+0x38,8));data=q(read('terrain-shader-data-field',state+8,8));queue=struct.unpack('<i',read('terrain-shader-default-queue',data+0x5c,4))[0];observedShader['defaultQueueSource']={'state':hex(state),'data':hex(data),'rawQueue':queue}
  mat['sourceGetterRenderQueue']=queue
  # First capture only the exact stored one-node source _MainTex hypothesis.
  sheet=q(read('terrain-material-sheet-field',mp+0x100,8));valid=read('terrain-material-sheet-valid',sheet+0x1e8,1)[0];cached=q(read('terrain-material-sheet-cached-shader-field',sheet+0x50,8));mat['mainTextureProbe']={'sheetPointer':hex(sheet),'validFlagBit0':bool(valid&1),'cachedShaderDataPointer':hex(cached),'noNativeReconciliationInvoked':True};assert valid&1 and cached,('Texture getter requires native reconciliation; not invoked',valid,hex(cached))
  node=q(read('terrain-material-texenv-root-field',mp+0x50,8));raw=read('terrain-material-texenv-root',node,0x38);assert q(raw)==0 and q(raw,8)==0,('Texture root is not a single-node tree; no scan',hex(q(raw)),hex(q(raw,8)))
  propertyId,subId=struct.unpack_from('<ii',raw,0x1c);assert subId==0,('Texture root subId isnot0',subId)
  registry=q(read('terrain-property-name-registry-cell',a.unity_base+0x1d46388,8));header=read('terrain-property-name-registry-header',registry,0x14);names=q(header);amount=struct.unpack_from('<i',header,0x10)[0];assert 0<=propertyId<amount<=100000
  np=q(read('terrain-maintex-property-name-entry',names+propertyId*8,8));propertyName=cstring('terrain-maintex-property-name',np);assert propertyName=='_MainTex',('Root property not exact _MainTex; no alternate search',propertyName)
  textureId=struct.unpack_from('<i',raw,0x34)[0];texture,textureLookup=exact_native_id('terrain-maintex',textureId);tvt=q(read('terrain-maintex-vtable',texture,8));assert tvt==a.unity_base+0x1c2b1f0,('Resolved texture not strict source Texture2D',hex(tvt))
  namefn=q(read('terrain-maintex-name-function',tvt+0x50,8));assert namefn==a.unity_base+0xc3d818;code=read('terrain-maintex-name-code',namefn,8);assert code==source('libunity',0xc3d818,8);textureName=cstring('terrain-maintex-name',q(read('terrain-maintex-name-field',texture+0x30,8)))
  mat['mainTextureProbe'].update({'rootPointer':hex(node),'rootPropertyID':propertyId,'propertyName':propertyName,'subID':subId,'storedTexEnvScaleOffset':list(struct.unpack_from('<4f',raw,0x24)),'signedTextureInstanceID':textureId,'nativeTexture':hex(texture),'nativeTextureVtable':hex(tvt),'textureName':textureName,'exactObjectLookup':textureLookup,'sourceGetTextureStoredBranchAdmitted':True,'effectiveScaleOffsetGetterEvaluated':False,'textureBytesMatched':False,'activeDrawObserved':False,'qualification':'Valid cached shader gate and single exact _MainTex/sub0 root admit stored texture GetTexture branch. Stored UV vector is source TexEnv data; effective UV getter can use a separate cached descriptor path and is not evaluated. No GPU/draw/texture-byte identity inferred.'});mat['texturesResolved']=True;mat['qualification']='Current typed first Material, resident typed Shader/MainTex, and source queue getter inputs; active GPU program/uniforms, propertyblock precedence, fog and byte identity remain unobserved.'
 if a.terrain_maintex_uv:
  mat=result['terrainLeaf']['renderInputs']['material0'];probe=mat['mainTextureProbe'];sheet=int(probe['sheetPointer'],16);propertyId=probe['rootPropertyID'];valid=read('terrain-uv-cache-valid',sheet+0x1e8,1)[0];cached=q(read('terrain-uv-cache-shader',sheet+0x50,8));assert valid&1 and cached,('UV getter requires native reconciliation; not invoked',valid,hex(cached))
  ranges=read('terrain-uv-texture-range',sheet+0x148,16);start,end=struct.unpack('<QQ',ranges);assert 0<=start<=end<=4096,('UV selected range rejected',start,end);keys=q(read('terrain-uv-keys-field',sheet+0xb0,8));lo=start;hi=end;steps=[]
  while lo<hi:
   mid=lo+(hi-lo)//2;pair=read('terrain-uv-key-'+str(len(steps)),keys+mid*8,8);pid,sub=struct.unpack('<ii',pair);less=(pid<propertyId)if sub==0 else True;steps.append({'index':mid,'propertyID':pid,'subID':sub,'sourceLessThanQuery':less})
   if less:lo=mid+1
   else:hi=mid
  match=False
  if lo<end:
   pair=read('terrain-uv-selected-key',keys+lo*8,8);match=struct.unpack('<ii',pair)==(propertyId,0)
  uv={'propertyName':'_MainTex','propertyID':propertyId,'subID':0,'textureRange':[start,end],'binarySearchSteps':steps,'selectedIndex':lo if match else None,'propertyScan':False,'nativeGetterInvoked':False};probe['effectiveScaleOffsetSource']=uv
  fallback=not match
  if match:
   descriptors=q(read('terrain-uv-descriptors-field',sheet+0xd8,8));values=q(read('terrain-uv-values-field',sheet+0xf8,8));desc=struct.unpack('<Q',read('terrain-uv-texture-descriptor',descriptors+lo*8,8))[0];texBase=struct.unpack('<Q',read('terrain-uv-texture-base',sheet+0x198,8))[0];offset=((desc&0xfffff)+texBase)&0xffffffff;uv.update(textureDescriptorHex=hex(desc),textureBase=texBase,textureEntryOffset=offset)
   if offset&0x80000000:fallback=True;uv['cachedEntryRejectedBySourceSignBit']=True
   else:
    assert offset<=16777216,('UV texture entry exceeds collector byte bound',offset)
    colorIndex=struct.unpack('<i',read('terrain-uv-float4-index',values+offset+0x1c,4))[0];uv['float4DescriptorIndex']=colorIndex
    if colorIndex<0:st=[1.0,1.0,0.0,0.0];uv['branch']='Cached texture entry hasnegative float4 index; source defaults1,1,0,0'
    else:
     assert colorIndex<4096,('UV float4 descriptor index exceeds bound',colorIndex)
     cd=struct.unpack('<Q',read('terrain-uv-float4-descriptor',descriptors+colorIndex*8,8))[0];colorBase=struct.unpack('<Q',read('terrain-uv-float4-base',sheet+0x178,8))[0];co=((cd&0xfffff)+colorBase)&0xffffffff;assert not co&0x80000000 and co<=16777216,('Unadmitted UV float4 offset',co)
     st=list(struct.unpack('<4f',read('terrain-uv-effective-float4',values+co,16)));uv.update(branch='Cached texture descriptor→float4 descriptor→values',float4DescriptorHex=hex(cd),float4Base=colorBase,float4Offset=co)
  if fallback:
   # Prior stage admitted exact single-node_MainTex root, matching source fallback.
   st=probe['storedTexEnvScaleOffset'];uv['branch']='Cached texture key absent/rejected; exact admitted stored TexEnv root'
  uv['scaleOffset']=st;uv['qualification']='Source getter result derived from current stable cached CPU fields; no method/reconciliation invoked. This is not GPU uniform or active draw admission.';probe['effectiveScaleOffsetGetterEvaluated']=True;probe['effectiveScaleOffset']=st;probe['qualification']='Exact resident MainTex selection and effective scale/offset CPU getter source evaluated from guarded stable fields, without invocation/reconciliation. Not an active GPU uniform, draw or texture-byte admission.'
 if a.terrain_selected_properties:
  mat=result['terrainLeaf']['renderInputs']['material0'];mp=int(mat['nativePointer'],16);sheet=int(mat['mainTextureProbe']['sheetPointer'],16);assert read('terrain-properties-cache-valid',sheet+0x1e8,1)[0]&1 and q(read('terrain-properties-cached-shader',sheet+0x50,8))
  selected={'scope':'Selected current material/global CPU getters only; not active GPU uniforms, draw ownership/overrides or fog state.','names':{}};mat['selectedProperties']=selected
  dictionary=q(read('terrain-property-hash-map-cell',a.unity_base+0x1d46380,8));dh=read('terrain-property-hash-map-header',dictionary,12);entries=q(dh);nameMask=struct.unpack_from('<I',dh,8)[0];assert 0<nameMask<=16777216 and nameMask&7==0 and ((nameMask>>3)&((nameMask>>3)+1))==0,('Property hash mask not admitted',nameMask)
  registry=q(read('terrain-selected-name-registry-cell',a.unity_base+0x1d46388,8));rh=read('terrain-selected-name-registry-header',registry,0x14);nameArray=q(rh);nameCount=struct.unpack_from('<i',rh,0x10)[0];assert 0<nameCount<=100000
  def named_id(label,name):
   h=0x811c9dc5
   for v in name.encode('utf-8'):h=((h^v)*0x1000193)&0xffffffff
   wanted=h&0xfffffffc;ix=h&nameMask;step=8;probes=[];seen=set();found=None
   for t in range(64):
    assert ix not in seen,('Property exact hash cycle',name,ix);seen.add(ix);addr=entries+ix*3;actual=struct.unpack('<I',read(label+'-hash-'+str(t),addr,4))[0];row={'indexByteUnits':ix,'storedHash':hex(actual)};probes.append(row)
    if actual==wanted:
     ptr=q(read(label+'-key-field-'+str(t),addr+8,8))
     if ptr:
      text=cstring(label+'-key-'+str(t),ptr);row['name']=text
      if text==name:found=struct.unpack('<i',read(label+'-id',addr+16,4))[0];break
    if actual==0xffffffff:break
    ix=(ix+step)&nameMask;step+=8
   proof={'fnv1a32':hex(h),'maskedHash':hex(wanted),'mapPointer':hex(dictionary),'mask':nameMask,'probes':probes,'propertyID':found,'scan':False};assert found is not None,('Exact selected name absent; no insertion or scan',name,proof);assert 0<=found<nameCount,('Unadmitted encoded/nonresident selected propertyID',name,found)
   inverse=cstring(label+'-inverse-name',q(read(label+'-inverse-field',nameArray+found*8,8)));assert inverse==name,('Property inverse name mismatch',name,inverse);return found,proof
  def query_key(label,owner,rangeOffset,keyField,pid):
   start,end=struct.unpack('<QQ',read(label+'-range',owner+rangeOffset,16));assert 0<=start<=end<=4096,('Selected property range rejected',label,start,end)
   keys=q(read(label+'-keys-field',owner+keyField,8));lo=start;hi=end;steps=[]
   while lo<hi:
    mid=lo+(hi-lo)//2;key,sub=struct.unpack('<ii',read(label+'-key-'+str(len(steps)),keys+mid*8,8));less=(key<pid)if sub==0 else True;steps.append({'index':mid,'propertyID':key,'subID':sub,'sourceLess':less})
    if less:lo=mid+1
    else:hi=mid
   match=lo<end and struct.unpack('<ii',read(label+'-selected-key',keys+lo*8,8))==(pid,0)
   return (lo if match else None),{'range':[start,end],'steps':steps,'selectedIndex':lo if match else None,'scan':False}
  def material_value(label,pid,kind,required):
   index,lookup=query_key(label,sheet,0x118 if kind=='float'else 0x128,0xb0,pid);result={'lookup':lookup,'found':index is not None}
   if index is None:
    assert not required,('Required selected material cache key absent; no fallback/reconciliation',label);return result
   descriptors=q(read(label+'-descriptors-field',sheet+0xd8,8));values=q(read(label+'-values-field',sheet+0xf8,8));desc=struct.unpack('<Q',read(label+'-descriptor',descriptors+index*8,8))[0]
   if kind=='float':base=struct.unpack('<I',read(label+'-value-base',sheet+0x168,4))[0]
   else:base=struct.unpack('<Q',read(label+'-value-base',sheet+0x178,8))[0]
   offset=((desc&0xfffff)+base)&0xffffffff;assert not offset&0x80000000 and offset<=16777216,('Selected material offset not admitted',label,offset)
   raw=read(label+'-value',values+offset,4 if kind=='float'else 16);stored=list(struct.unpack('<f'if kind=='float'else'<4f',raw));flag=bool(desc&(1<<40));mode=None
   if flag:
    graphics=q(read(label+'-color-state-cell',a.unity_base+0x1cea0f0,8))
    if graphics:mode=struct.unpack('<I',read(label+'-color-space-mode',graphics+0x208,4))[0]
   admitted=not flag or mode!=1;result.update(descriptorHex=hex(desc),descriptorFlag40=flag,storedValue=stored[0]if kind=='float'else stored,storedBits=list(struct.unpack('<I'if kind=='float'else'<4I',raw)),valueOffset=offset,engineColorSpaceMode=mode,sourceGetterValueAdmitted=admitted,sourceGetterValue=(stored[0]if kind=='float'else stored)if admitted else None,qualification='CPU stored property andsource getter conversion gate only; mode1/flag40 conversion is not silently approximated and active GPU ownership remains separate.');return result
  ids={}
  for label,name,kind,rootOffset in [('power','_Power','float',0x68),('color','_Color','color',0x98),('exposure','_ExposureColor','color',None)]:
   pid,lookup=named_id('terrain-selected-'+label,name);ids[name]=pid;entry={'propertyID':pid,'nameLookup':lookup};selected['names'][name]=entry
   if rootOffset is not None:
    node=q(read('terrain-selected-'+label+'-stored-root-field',mp+rootOffset,8));raw=read('terrain-selected-'+label+'-stored-root',node,0x28 if kind=='float'else 0x34);assert q(raw)==0 and q(raw,8)==0,('Selected stored property root multi-node; no scan',name);assert struct.unpack_from('<ii',raw,0x1c)==(pid,0),('Selected stored root key mismatch',name)
    entry['storedRoot']={'pointer':hex(node),'materialRootOffset':hex(rootOffset),'value':struct.unpack_from('<f',raw,0x24)[0]if kind=='float'else list(struct.unpack_from('<4f',raw,0x24)),'bothChildrenNull':True}
   entry['material']=material_value('terrain-selected-'+label,pid,kind,rootOffset is not None)
  # _ExposureColor dynamic named ID uses the ordinary global property sheet route.
  pid=ids['_ExposureColor'];assert pid&0xc0000000==0
  globalSheet=q(read('terrain-exposure-global-sheet-cell',a.unity_base+0x1d87550,8));index,lookup=query_key('terrain-exposure-global',globalSheet,0x88,0x10,pid);globalResult={'sheetPointer':hex(globalSheet),'lookup':lookup,'ownership':'Shader.GetGlobalVector ordinary named-ID CPU sheet; doesnot choose render-command/propertyblock precedence.'};selected['names']['_ExposureColor']['globalVector']=globalResult
  useDefault=index is None
  if index is not None:
   descs=q(read('terrain-exposure-global-descriptors-field',globalSheet+0x38,8));desc=struct.unpack('<Q',read('terrain-exposure-global-descriptor',descs+index*8,8))[0];base=struct.unpack('<Q',read('terrain-exposure-global-vector-base',globalSheet+0xd8,8))[0];offset=((desc&0xfffff)+base)&0xffffffff;globalResult.update(descriptorHex=hex(desc),valueOffset=offset)
   if offset&0x80000000:useDefault=True;globalResult['sourceRejectedOffset']=True
   else:
    assert offset<=16777216;values=q(read('terrain-exposure-global-values-field',globalSheet+0x58,8));raw=read('terrain-exposure-global-value',values+offset,16)
  if useDefault:raw=read('terrain-exposure-global-default-value',a.unity_base+0x1d85e20,16)
  globalResult.update(sourceGetterValue=list(struct.unpack('<4f',raw)),storedBits=list(struct.unpack('<4I',raw)),usedSourceDefaultVector=useDefault,activeGpuUniformObserved=False)
 result['status']='observed'
except Exception as ex:result.update(status='stopped-at-uninitialized-or-unvalidated-pointer',lastStage=stage,errorType=type(ex).__name__,error=str(ex)or repr(ex))
stable=True
for n,addr,b in anchors:
 try:
  end=read(n+'-end',addr,len(b),False);same=end==b;stable &=same
  if not same:result.setdefault('changedAnchors',[]).append(n)
 except Exception as ex:stable=False;result.setdefault('anchorErrors',[]).append({'anchor':n,'error':str(ex)or repr(ex)})
result['allUsedAnchorsStable']=stable;result['captures']=receipts
if not stable:result['status']='qualified-changed-or-unreadable-anchor'
(a.output/'loaded-artist-hierarchy.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'status':result['status'],'allUsedAnchorsStable':stable,'lastStage':result.get('lastStage'),'nodes':len(result['nodes']),'output':str(a.output/'loaded-artist-hierarchy.json')}))
