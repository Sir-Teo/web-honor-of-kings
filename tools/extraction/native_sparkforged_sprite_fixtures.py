"""Import-safe original NcSpriteAnimation mode0 frame/UV controls.

Only run_fixtures reads retained sources and runs offline host Unicorn. No target
calls, collection, output writes or native engine geometry are performed.
"""


def run_fixtures() -> dict:
    from pathlib import Path
    import hashlib
    import json
    import sqlite3
    import struct
    import sys
    from elftools.elf.elffile import ELFFile
    from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM
    from unicorn import Uc, UC_ARCH_ARM64, UC_MODE_ARM, UC_HOOK_CODE
    from unicorn.arm64_const import UC_ARM64_REG_X0, UC_ARM64_REG_X1, UC_ARM64_REG_W0, UC_ARM64_REG_W1, UC_ARM64_REG_SP, UC_ARM64_REG_LR, UC_ARM64_REG_S0, UC_ARM64_REG_S1

    root = Path(__file__).resolve().parents[2]
    ref = root.parent / 'hok-reference'
    recovered = ref / 'recovered'
    sha = lambda b: hashlib.sha256(b).hexdigest()
    image = recovered / 'libil2cpp-valid.so'
    raw = image.read_bytes()
    assert sha(raw) == 'b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86'
    with image.open('rb') as stream:
        elf = ELFFile(stream)
        segments = [(s['p_vaddr'], s['p_offset'], s['p_filesz']) for s in elf.iter_segments() if s['p_type'] == 'PT_LOAD']
    def data(address, length):
        va, offset, _ = next(s for s in segments if s[0] <= address and address + length <= s[0] + s[2])
        return raw[offset + address - va:offset + address - va + length]
    decoder = Cs(CS_ARCH_ARM64, CS_MODE_ARM)
    method_path = recovered / 'native-method-map.sqlite'
    methods = sqlite3.connect('file:' + str(method_path) + '?mode=ro', uri=True)
    wanted = {'OnGet': 0x7eaed54, 'ResetLocalValue': 0x7eaeee4, 'Update': 0x7eaef60,
              'SetEnable': 0x7eae848, 'SetIndex': 0x7eafbc0, 'UpdateEndAnimation': 0x7eafaf4}
    method_rows = []
    for name, address in wanted.items():
        row = methods.execute("SELECT module,type_name,name,method_index,token,rva FROM methods WHERE type_name='NcSpriteAnimation' AND name=?", (name,)).fetchone()
        assert row and row[0] == 'Scripts.Plugins.dll' and row[-1] == address
        method_rows.append(dict(zip(['module', 'type', 'name', 'methodIndex', 'token', 'rva'], row)))
    metadata = recovered / 'global-metadata-o0.dat'
    metadata_raw = metadata.read_bytes()
    assert sha(metadata_raw) == 'e3603340d4eeb0bbdfa168209cc195f15937382c7811251373381d904f30b204'
    so, sn = struct.unpack_from('<II', metadata_raw, 24)
    strings = metadata_raw[so:so + sn]
    text = lambda i: strings[i:strings.index(0, i)].decode()
    to, _ = struct.unpack_from('<II', metadata_raw, 160)
    fo, _ = struct.unpack_from('<II', metadata_raw, 96)
    typ = struct.unpack_from('<8I8i8H2I', metadata_raw, to + 12510 * 88)
    assert text(typ[0]) == 'NcSpriteAnimation' and text(typ[1]) == ''
    fields = [text(struct.unpack_from('<IiI', metadata_raw, fo + 12 * i)[0]) for i in range(typ[8], typ[8] + typ[18])]
    assert fields[:14] == ['m_TextureType','m_PlayMode','m_fDelayTime','m_nStartFrame','m_nFrameCount','m_nSelectFrame','m_bLoop','m_nLoopStartFrame','m_nLoopFrameCount','m_nLoopingCount','m_bAutoDestruct','m_fFps','m_nTilingX','m_nTilingY']

    sys.path.insert(0, str(root / 'tools/extraction'))
    import UnityPy
    from inventory_unity_volume import enable_volume_variant, load_packaged_type_trees, attach_packaged_type_trees
    enable_volume_variant()
    prefab = ref / 'volume-0/583fdd004af1743c.bin'
    assert sha(prefab.read_bytes()) == '1afb453f6f3893edb513a9802737056d88a6910ea814b434109a4d73739aa657'
    trees = load_packaged_type_trees(ref / 'volume-0/7e9a5d098c1ae3fa.bin')
    asset = UnityPy.load(str(prefab)); attach_packaged_type_trees(asset, trees)
    component = next(iter(asset.files.values())).objects[-3860309702037303956]
    source = component.read_typetree()
    prefab_objects=next(iter(asset.files.values())).objects
    assert all(o.type.name!='MeshFilter'for o in prefab_objects.values())
    source_component_types=[o.type.name for o in prefab_objects.values()if o.read_typetree().get('m_GameObject',{}).get('m_PathID')==source['m_GameObject']['m_PathID']]
    assert sorted(source_component_types)==['LineRenderer','MonoBehaviour','Transform']
    assert component.serialized_type.old_type_hash.hex() == '19a7dbe04316f0db5e154a2ac79ab76e'
    assert [source[k] for k in ['m_TextureType','m_PlayMode','m_fDelayTime','m_nStartFrame','m_nFrameCount','m_bLoop','m_bAutoDestruct','m_fFps','m_nTilingX','m_nTilingY']] == [0,0,struct.unpack('<f',struct.pack('<f',.03))[0],0,6,0,0,16,2,3]

    code_regions = [(0x7eaed54,0x178),(0x7eaeee4,0x6c),(0x7eaef60,0x3c0),(0x7eae848,0xc8),(0x7eafbc0,0x32c),(0x7eafaf4,0xcc),(0x7eb05a4,0x6bc),(0x7d75bb0,0xa8),(0x7d781b4,0x5c),(0x7d77fec,0xc8),(0x7d780b4,0x10),(0x7d77db4,0x34),(0x7d782e8,8)]
    pointer_path = recovered / 'runtime-pointer-slots.sqlite'
    pointers = sqlite3.connect('file:' + str(pointer_path) + '?mode=ro', uri=True)
    links = {0xead3220:0x7eaeee4,0xead31d8:0x7eae848,0xead3260:0x7eafbc0,0xead3258:0x7eafaf4,0xeac6320:0x7d75bb0,0xeac6480:0x7d780b4,0xeac6450:0x7d77db4,0xeac6478:0x7d77fec,0xeac64a0:0x7d781b4}
    for slot, target in links.items():
        assert pointers.execute('SELECT target_rva FROM slots WHERE slot_rva=?',(slot,)).fetchone() == (target,)

    class Machine:
        def __init__(self,native_timer=False):
            self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set();self.stubs={};self.events=[];self.mesh_results=[];self.mesh_queries=0
            self.ensure(0x100000,4096);self.ensure(0x200000,0x10000);self.ensure(0x300000,0x10000)
            self.u.hook_add(UC_HOOK_CODE,self.hook)
            for address,length in code_regions:self.write(address,data(address,length))
            self.write(0x15d787e,data(0x15d787e,5));self.write(0x15beab8,data(0x15beab8,8))
            for address in [0xf758b74,0xf758b70,0xf758b80,0xf758b88,0xf758d64,0xf758b94,0xf756138]:self.write(address,b'\x01')
            self.q(0xed59e20,0x201000);self.w(0x2010e0,1);self.q(0xed5ad68,0x205000);self.w(0x2050e0,1);self.q(0xf1737a0,0x205100)
            for slot,target in links.items():self.q(slot,target)
            self.now=1.;self.elapsed=0.;self.reset=False
            self.stub(0xec335b0,lambda: self.reg(UC_ARM64_REG_W0,int(self.u.reg_read(UC_ARM64_REG_X0)==self.u.reg_read(UC_ARM64_REG_X1))))
            self.stub(0xec335b8,lambda: self.reg(UC_ARM64_REG_W0,int(self.u.reg_read(UC_ARM64_REG_X0)!=self.u.reg_read(UC_ARM64_REG_X1))))
            self.stub(0xeac6368,lambda:self.reg_float(UC_ARM64_REG_S0,self.now))
            def reset_timer():
                self.events.append(dict(kind='startTimer'));self.elapsed=0.;self.reset=True
            self.stub(0xeac6320,reset_timer)
            self.stub(0xeac6480,lambda:self.reg_float(UC_ARM64_REG_S0,self.elapsed))
            self.stub(0xec2dc58,lambda:self.events.append(dict(kind='rendererEnabled',value=bool(self.u.reg_read(UC_ARM64_REG_W1)))))
            self.q(0xead3290,0x7eb05a4)
            self.stub(0xec32c60,lambda:self.reg(UC_ARM64_REG_X0,0x206000))
            self.stub(0xecb1948,lambda:self.reg(UC_ARM64_REG_X0,0x205100))
            def absent_component():
                self.mesh_queries+=1;self.reg(UC_ARM64_REG_X0,0)
            self.stub(0xec32ed8,absent_component)
            self.stub(0xec2dd90,lambda:self.reg(UC_ARM64_REG_X0,0x204000))
            self.stub(0xec2e550,lambda:self.events.append(dict(kind='textureOffset',value=[self.float_reg(UC_ARM64_REG_S0),self.float_reg(UC_ARM64_REG_S1)])))
            self.stub(0xec2e560,lambda:self.events.append(dict(kind='textureScale',value=[self.float_reg(UC_ARM64_REG_S0),self.float_reg(UC_ARM64_REG_S1)])))
            self.stub(0xeac63c0,lambda:None)
            self.stub(0xeac6348,lambda:self.events.append(dict(kind='endAnimationCallback')))
            self.obj=0x200000
            for off,value in [(0x58,0),(0x5c,0),(0x64,0),(0x68,6),(0x88,2),(0x8c,3)]:self.w(self.obj+off,value)
            self.write(self.obj+0x60,struct.pack('<f',source['m_fDelayTime']));self.write(self.obj+0x84,struct.pack('<f',16.))
            self.q(self.obj+0xd8,0x202000);self.q(self.obj+0x38,0x203000)
            if native_timer:
                for slot,target in{0xeac6320:0x7d75bb0,0xeac6480:0x7d780b4,0xeac6450:0x7d77db4,0xeac6478:0x7d77fec,0xeac64a0:0x7d781b4}.items():
                    self.q(slot,target)
                self.stub(0xec34318,lambda:self.reg_float(UC_ARM64_REG_S0,self.now))
                self.q(0x203000,0x207000);self.write(0x207136,b'\x80');self.q(0x207178,0x7d782e8);self.write(0x203018,struct.pack('<f',1.))
        def ensure(self,a,n):
            for page in range(a&~4095,(a+n+4095)&~4095,4096):
                if page not in self.pages:self.u.mem_map(page,4096);self.pages.add(page)
        def write(self,a,b):self.ensure(a,len(b));self.u.mem_write(a,b)
        def q(self,a,n):self.write(a,struct.pack('<Q',n))
        def w(self,a,n):self.write(a,struct.pack('<I',n&0xffffffff))
        def i(self,a):return struct.unpack('<i',self.u.mem_read(a,4))[0]
        def reg(self,r,n):self.u.reg_write(r,n)
        def reg_float(self,r,n):self.reg(r,struct.unpack('<I',struct.pack('<f',n))[0])
        def float_reg(self,r):return struct.unpack('<f',struct.pack('<I',self.u.reg_read(r)))[0]
        def stub(self,slot,fn):
            address=0x100010+len(self.stubs)*16;self.write(address,bytes.fromhex('c0035fd6'));self.q(slot,address);self.stubs[address]=fn
        def hook(self,u,a,n,_):
            if a in self.stubs:self.stubs[a]()
            if a==0x7eafd78:self.mesh_results.append(self.u.reg_read(UC_ARM64_REG_W0))
        def run(self,a,index=0):
            self.reg(UC_ARM64_REG_X0,self.obj);self.reg(UC_ARM64_REG_W1,index);self.reg(UC_ARM64_REG_SP,0x30ff00);self.reg(UC_ARM64_REG_LR,0x100000);self.u.emu_start(a,0x100000,count=30000)
        def snapshot(self):
            return dict(enabled=bool(self.u.mem_read(self.obj+0xfa,1)[0]),delay=struct.unpack('<f',self.u.mem_read(self.obj+0x60,4))[0],lastIndex=self.i(self.obj+0xe4),lastSequence=self.i(self.obj+0xe8))

    uv=[]
    for index in range(6):
        v=Machine();v.run(0x7eaeee4);v.events=[];v.run(0x7eafbc0,index)
        offset=next(e['value']for e in v.events if e['kind']=='textureOffset')
        scale=next(e['value']for e in v.events if e['kind']=='textureScale')
        assert scale==[.5,struct.unpack('<f',struct.pack('<f',1/3))[0]]
        assert offset==[[0.,0.6666666269302368],[.5,0.6666666269302368],[0.,0.333333283662796],[.5,0.333333283662796],[0.,-5.960464477539063e-08],[.5,-5.960464477539063e-08]][index]
        assert v.snapshot()['lastIndex']==index
        uv.append(dict(index=index,offset=offset,scale=scale,events=v.events,after=v.snapshot(),meshUvResults=v.mesh_results,absentMeshQueries=v.mesh_queries))
    delay=[]
    for now in[1.029,1.03,1.031]:
        v=Machine();v.run(0x7eaed54);initial=v.events[:];v.events=[];v.now=now;v.elapsed=.25;v.run(0x7eaef60)
        delay.append(dict(now=now,initialization=initial,events=v.events,after=v.snapshot()))
    assert not delay[0]['events'] and delay[0]['after']['lastIndex']==-999
    assert all(any(e['kind']=='startTimer'for e in f['events'])and f['after']['lastIndex']==0 for f in delay[1:])
    sequence=[]
    v=Machine();v.run(0x7eaed54);v.now=1.03;v.run(0x7eaef60)
    for elapsed in[0.,.062499996,.0625,.125,.1875,.25,.3125,.37499997,.375,.5]:
        v.events=[];v.now=2.;v.elapsed=elapsed;v.run(0x7eaef60)
        sequence.append(dict(timerElapsed=elapsed,events=v.events,after=v.snapshot()))
    assert [f['after']['lastIndex']for f in sequence]==[0,0,1,2,3,4,5,5,5,5]
    assert sequence[-2]['after']['enabled']is False and sequence[-1]['events']==[]
    assert any(e['kind']=='endAnimationCallback'for e in sequence[-2]['events'])
    endpoint_methods=[]
    for slot in[0xeac6320,0xeac6480,0xeac6368,0xead3290,0xec2dd90,0xec2e550,0xec2e560,0xeac63c0,0xeac6348,0xec2dc58,0xec335b0,0xec335b8,0xec32c60,0xec32ed8,0xeac6450,0xeac6478,0xeac64a0,0xec34318]:
        target=pointers.execute('SELECT target_rva FROM slots WHERE slot_rva=?',(slot,)).fetchone()[0]
        identity=methods.execute('SELECT module,type_name,name,method_index FROM methods WHERE rva=?',(target,)).fetchone()
        assert identity
        endpoint_methods.append(dict(slotRva=hex(slot),targetRva=hex(target),module=identity[0],type=identity[1],method=identity[2],methodIndex=identity[3]))
    jumps=[]
    for elapsed in[.3125,.375,.5]:
        v=Machine();v.run(0x7eaed54);v.now=1.03;v.run(0x7eaef60)
        v.events=[];v.now=2.;v.elapsed=elapsed;v.run(0x7eaef60)
        jumps.append(dict(timerElapsed=elapsed,events=v.events,after=v.snapshot()))
    assert [f['after']['lastIndex']for f in jumps]==[5,0,0]
    assert [f['after']['enabled']for f in jumps]==[True,False,False]
    mesh_predicates=[dict(index=f['index'],returnValues=f['meshUvResults'],absentMeshQueries=f['absentMeshQueries'])for f in uv]
    assert all(f['returnValues']==[0]and f['absentMeshQueries']==1 for f in mesh_predicates)
    native_timers=[]
    for now in[1.,1.0625,1.375]:
        v=Machine(native_timer=True);v.now=1.;v.run(0x7d75bb0)
        timer=0x203000
        start=dict(enabled=bool(v.u.mem_read(timer+8,1)[0]),previous=struct.unpack('<f',v.u.mem_read(timer+0xc,4))[0],elapsed=struct.unpack('<f',v.u.mem_read(timer+0x10,4))[0])
        v.now=now;v.reg(UC_ARM64_REG_X0,timer);v.reg(UC_ARM64_REG_SP,0x30ff00);v.reg(UC_ARM64_REG_LR,0x100000);v.u.emu_start(0x7d780b4,0x100000,count=30000)
        elapsed=v.float_reg(UC_ARM64_REG_S0)
        assert elapsed>=(now-1.) and elapsed-(now-1.)<.000002
        native_timers.append(dict(engineTime=now,start=start,elapsed=elapsed))
    methods.close();pointers.close()
    return dict(schemaVersion=1,targetCalls=0,source=dict(il2cppPath=str(image),il2cppSha256=sha(raw),metadataPath=str(metadata),metadataSha256=sha(metadata_raw),methodMapPath=str(method_path),methodMapSha256=sha(method_path.read_bytes()),pointerSlotsPath=str(pointer_path),pointerSlotsSha256=sha(pointer_path.read_bytes())),
                asset=dict(path=str(prefab),sha256=sha(prefab.read_bytes()),componentPathId=str(component.path_id),oldTypeHash=component.serialized_type.old_type_hash.hex(),gameObjectComponentTypes=source_component_types,selectedFields={k:source[k]for k in ['m_TextureType','m_PlayMode','m_fDelayTime','m_nStartFrame','m_nFrameCount','m_bLoop','m_bAutoDestruct','m_fFps','m_nTilingX','m_nTilingY']}),metadataTypeIndex=12510,ownFields=fields,methods=method_rows,
                uvFixtures=uv,delayFixtures=delay,timerSequence=sequence,jumpFixtures=jumps,meshUvPredicateFixtures=mesh_predicates,nativeTimerFixtures=native_timers,endpointMethods=endpoint_methods,
                code=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in decoder.disasm(data(a,n),a)])for a,n in code_regions],
                literalReceipts=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in[(0x15d787e,5),(0x15beab8,8)]],relocations=[dict(slotRva=hex(s),targetRva=hex(a))for s,a in links.items()],
                endpoints=['Prepared original NcSpriteAnimation object/renderer/timer/material handles; static type initialization already admitted.', 'NcEffectBehaviour.GetEngineTime and NcTimerTool.GetTime are explicit float32 clock inputs. NcEffectAniBehaviour.InitAnimationTimer records and supplies elapsed0; no wall-clock progression inferred.', 'Object equality/inequality supplied for prepared null/non-null handles. Whole UpdateMeshUVsByTileTexture executes; original selected prefab has no MeshFilter, and GameObject.GetComponent returns its source-backed absent result. Type-handle conversion/get_gameObject remain supplied leaves.', 'Renderer enable, material getters/texture setters and OnEndAnimation are recording endpoints. AddRuntimeMaterial ownership registration is inert.', 'Original OnGet, ResetLocalValue, Update, SetIndex, SetEnable, UpdateEndAnimation and MeshUV predicate execute. OnGet uses a prepared existing renderer; OnCreate/allocations are not called. MeshFilter GetComponent lookup uses authenticated prefab absence.'],
                limits=['Conditional mode0/textureType0/nonloop6frame,2x3/FPS16/delay.03 source subset. Full enabled component scheduling and timer reset/lifetime ownership remain caller admissions.', 'The source-backed absent-MeshFilter predicate is executed, but the nonnull mesh UV mutation path, LineRenderer ribbon/tessellation/camera geometry and GPU publication are not executed.', 'Additional nativeTimerFixtures execute original existing-timer InitAnimationTimer→NcTimerTool.Start→UpdateTimer and GetTime with supplied Unity Time.get_time and original GetTimeScale=1. Start includes native −1e−6 previous-time bias, so elapsed begins slightly positive; main timerSequence remains explicit clock-input controls, not a joint native timeline.', 'These source methods/registered addresses authenticate original retained revision only; no active native prefab instance, current virtual-context remap or current device/GPU result is observed.'])
