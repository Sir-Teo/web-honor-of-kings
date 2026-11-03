"""Bounded original Beam recipient/command controls. No import-time reads or writes."""

def run_fixtures() -> dict:
    from pathlib import Path
    import hashlib, struct, sys
    root = Path(__file__).resolve().parents[2]
    sys.path.insert(0, str(root / 'tools/extraction'))
    import build_native_critical_hit as core
    from unicorn import arm64_const as registers
    UC_ARM64_REG_X0 = registers.UC_ARM64_REG_X0
    UC_ARM64_REG_X1 = registers.UC_ARM64_REG_X1
    UC_ARM64_REG_X2 = registers.UC_ARM64_REG_X2
    UC_ARM64_REG_X3 = registers.UC_ARM64_REG_X3
    UC_ARM64_REG_W1 = registers.UC_ARM64_REG_W1
    UC_ARM64_REG_W2 = registers.UC_ARM64_REG_W2
    UC_ARM64_REG_W3 = registers.UC_ARM64_REG_W3
    sha = lambda b: hashlib.sha256(b).hexdigest()
    def run(raw, mode=2, target=True, hidden=False, suppress=False):
     v=core.VM();calls=[];reg=lambda r:v.u.reg_read(r)
     def direct(a,fn):v.ensure(a,4);v.u.mem_write(a,bytes.fromhex('c0035fd6'));v.stubs[a]=(hex(a),fn)
     for a,n in [(0x39104a0,0x660),(0x3ed2ed8,0x104),(0x3ed2fdc,0x94)]:v.code(a,n)
     for s in [0x4bc0e80,0x4bc0e88]:v.slot(s,core.rel[s])
     self_,payload,params,src,dst,sref,tref=range(0x200000,0x207000,0x1000)
     glob,manager,world,bucket,arr,owner,detail,identity=range(0x207000,0x20f000,0x1000)
     v.q(0x49afff0,glob);v.q(0x4b83a58,glob);v.q(glob,world);v.q(world,manager);v.q(manager+0x2c8,bucket);v.q(bucket+8,arr);v.q(arr,owner)
     v.q(self_+0x10,detail);v.q(detail+0x18,identity);v.q(identity+0x50,0x20f000);v.w(0x20f010,1000000000)
     v.q(owner+0x10,identity);v.u.mem_write(owner+0x28,bytes([hidden]));v.w(identity+0x74,99)
     # source event/action identity for metadata initializer
     v.q(detail+0x10,0x210000);v.w(0x2100b8,17)
     def handle(at,obj):v.q(at,obj);v.w(at+8,7);v.w(obj+0xc,7);v.w(obj+8,100)
     handle(sref,src);handle(tref,dst if target else 0)
     v.q(self_+0x28,src);v.w(self_+0x30,7)
     if target:v.q(self_+0x40,dst);v.w(self_+0x48,7)
     v.q(payload+0x18,sref);v.q(payload+0x20,tref);v.q(payload+0x28,params);v.q(payload+8,0x12345678);v.q(payload+0x10,0x211000);v.u.mem_write(0x211000,bytes.fromhex('11111111222222223333333344444444'));v.w(payload,123)
     v.u.mem_write(params,raw)
     # native actor ID-indexed wrapper arrays: slots use IDs0/1 below threshold
     v.w(src+0x30,1000000000);v.w(dst+0x30,1000000000)
     for actor,pos,component in [(src,(111,222,333),0x212000),(dst,(444,555,666),0x213000)]:
      v.q(actor+0x250,component);v.q(component,0x214000);v.q(0x214090,0x100e00)
      v.u.mem_write(component+0x100,struct.pack('<3i',*pos))
     direct(0x100e00,lambda m:m.reg(UC_ARM64_REG_X0,reg(UC_ARM64_REG_X0)+0x100))
     for s in [0x4b59238,0x4b59248]:v.stub(s,lambda m:None)
     v.stub(0x4b59708,lambda m:m.reg(UC_ARM64_REG_X0,0x215000));v.q(0x215000,0x216000);v.w(0x215008,7);v.w(0x21600c,7);v.u.mem_write(0x216010,b'\x01')
     def init(m):calls.append(dict(endpoint='generic AGE info initializer2363D54',before=bytes(v.u.mem_read(reg(UC_ARM64_REG_X0),256)).hex(),resourceWords=[reg(UC_ARM64_REG_X1),reg(UC_ARM64_REG_X2)],event=reg(UC_ARM64_REG_X3)))
     v.stub(0x4a53138,init)
     v.stub(0x4b59da0,lambda m:None)
     v.u.mem_write(self_+0x58,bytes(range(17)))
     v.u.mem_write(manager+0x315,bytes([suppress]));v.u.mem_write(world+0x315,bytes([suppress]))
     v.q(0x49b1268,0x217000);v.q(0x217000,0x218000);v.q(0x218000,0x219000);v.q(0x219000,0x21d000);v.q(0x21d010,0x100e10)
     direct(0x100e10,lambda m:calls.append(dict(endpoint='native graphics queue commit')))
     v.stub(0x4bd70a0,lambda m:m.reg(UC_ARM64_REG_X0,0x21a000))
     v.q(0x49b1800,0x21b000);v.q(0x21b000,0x21c000)
     def enqueue(m):calls.append(dict(endpoint='command journal',command=reg(UC_ARM64_REG_W1),payloadHex=bytes(v.u.mem_read(reg(UC_ARM64_REG_X2),reg(UC_ARM64_REG_W3))).hex(),size=reg(UC_ARM64_REG_W3)))
     v.stub(0x4aa19d8,enqueue);v.stub(0x4aa1a08,lambda m:calls.append(dict(endpoint='command journal scalar',family=reg(UC_ARM64_REG_W1),sequence=reg(UC_ARM64_REG_W2))))
     v.reg(UC_ARM64_REG_X0,self_);v.reg(UC_ARM64_REG_W1,mode);v.reg(UC_ARM64_REG_X2,payload);v.start(0x39104a0)
     return dict(mode=mode,targetValid=target,hidden=hidden,queueSuppressed=suppress,calls=calls,queueHex=bytes(v.u.mem_read(0x21a000,260 if mode==2 else 8)).hex())

    # Instrument the existing unchanged whole Enter fixture at its queue endpoint.
    base = core.VM
    captured = []
    class ProducerVM(base):
        def stub(self, slot, fn):
            if slot == 0x4baafc0:
                original = fn
                def fn(m):
                    if m.u.reg_read(UC_ARM64_REG_W2) == 2:
                        p = m.u.reg_read(UC_ARM64_REG_X3)
                        q = struct.unpack('<Q', m.u.mem_read(p + 0x28, 8))[0]
                        captured.append(bytes(m.u.mem_read(q, 256)))
                    original(m)
            return super().stub(slot, fn)
    core.VM = ProducerVM
    try:
        from native_sparkforged_beam_fixtures import run_fixtures as producer
        upstream = producer()
    finally:
        core.VM = base
    assert len(captured) == 2 and captured[0] == captured[1]
    raw = captured[0]
    assert struct.unpack_from('<3i', raw, 0x64) == struct.unpack_from('<3i', raw, 0x70) == (0, 1500, 0)
    controls = [run(raw), run(raw, mode=1), run(raw, target=False), run(raw, suppress=True), run(raw, mode=1, suppress=True), run(raw, mode=3)]
    requests = [c for c in controls[0]['calls'] if c['endpoint'] == 'command journal']
    assert len(requests) == 1 and requests[0]['command'] == 452 and requests[0]['size'] == 256
    out = bytes.fromhex(requests[0]['payloadHex'])
    assert out[0x64:0x7c] == raw[0x64:0x7c]
    assert struct.unpack_from('<3i', out, 0x84) == (111, 222, 333)
    assert struct.unpack_from('<3i', out, 0x90) == (444, 555, 666)
    assert controls[1]['queueHex'] == 'c50100007b000000'
    assert not any(c['endpoint'].startswith('command journal') for c in controls[2]['calls'])
    assert not any(c['endpoint'].startswith('command journal') for c in controls[3]['calls'] + controls[4]['calls'] + controls[5]['calls'])
    # Registry index is descriptor+1C, distinct from attribute key57.
    import json
    descriptorPath=root.parent/'hok-reference/android-runtime/movement-native-class-name-page-0x7373ca0000.bin'
    descriptorPage=descriptorPath.read_bytes();descriptorReceipt=json.loads(descriptorPath.with_suffix('.bin.json').read_bytes())
    assert len(descriptorPage)==descriptorReceipt['length']==65536
    assert sha(descriptorPage)==descriptorReceipt['sha256']=='141a037b68989fb74f1de87c49c022a9594cdff8c180abbef85a2c5993532c0c'
    descriptorAddress=0x7373ca69d0;descriptorOffset=descriptorAddress-int(descriptorReceipt['address'],16)
    descriptorBytes=descriptorPage[descriptorOffset:descriptorOffset+0x168]
    descriptorHash,registryIndex=struct.unpack_from('<II',descriptorBytes,0x18)
    assert descriptorHash==0x97a84c8a and registryIndex==2082
    retainedDescriptor=dict(path=str(descriptorPath),pageSha256=sha(descriptorPage),receipt=descriptorReceipt,address=hex(descriptorAddress),sliceOffset=descriptorOffset,bytesHex=descriptorBytes.hex(),typeHash=hex(descriptorHash),registryIndexOffset='0x1c',registryIndex=registryIndex,qualification='Historical PID3236 descriptor value; no current registry-index/table observation. The separate descriptor attribute key57 is not this field.')
    # Original table writer with descriptor/factory lookup endpoints only.
    registry = core.VM()
    registry.code(0x3910b0c,0x3c); registry.code(0x3cdc2fc,0x24)
    registry.slot(0x4baaf68,0x3cdc2fc)
    registry.stub(0x4ab59a0,lambda m:m.reg(UC_ARM64_REG_X0,0x200000))
    registry.stub(0x4b59d30,lambda m:m.reg(UC_ARM64_REG_X0,0x201000))
    registry.w(0x20001c,registryIndex);registry.q(0x4c01658,0x202000)
    registry.start(0x3910b0c)
    entry=bytes(registry.u.mem_read(0x202000+registryIndex*24,24))
    assert struct.unpack_from('<QQB',entry)==(0x200000,0x201000,0)
    typedRegistration=dict(typeIndex=registryIndex,registryIndex=registryIndex,descriptorAttributeKey=57,retainedDescriptor=retainedDescriptor,stride=24,entryBytesHex=entry.hex(),flag=0,descriptorEndpoint='2AFCAF4 via4AB59A0',factoryEndpoint='3910388 via4B59D30',identityLiteralRva='0x1049648',identityLiteral=core.data(0x1049648,100).split(b'\0')[0].decode())
    from elftools.elf.elffile import ELFFile
    from capstone import Cs, CS_ARCH_ARM64, CS_MODE_ARM
    ilpath=root.parent/'hok-reference/recovered/libil2cpp-valid.so'
    ilraw=ilpath.read_bytes()
    assert sha(ilraw)=='b862fcfcd3732eba0bb6e7a7f442d8a175b80524bcccf1193906d13abc6daa86'
    with ilpath.open('rb') as f:
        elf=ELFFile(f);segments=[(x['p_vaddr'],x['p_offset'],x['p_filesz'])for x in elf.iter_segments()if x['p_type']=='PT_LOAD']
    def ilbytes(a,n):
        v,o,z=next(x for x in segments if x[0]<=a and a+n<=x[0]+x[2]);return ilraw[o+a-v:o+a-v+n]
    decoder=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
    import json
    cellpath=root.parent/'hok-reference/android-runtime/soullevel-managed-callback-usage-window.bin'
    cellraw=cellpath.read_bytes();cellreceipt=json.loads(cellpath.with_suffix('.bin.json').read_bytes())
    assert len(cellraw)==cellreceipt['length']==16384 and sha(cellraw)==cellreceipt['sha256']=='aaae843a03589cf52c5b726cbb96f46dd6ee8bf44e073df412f14a38541be592'
    assert int(cellreceipt['address'],16)-0x714e820000==0xf253000
    cellValues=[struct.unpack_from('<Q',cellraw,o)[0]for o in [0xc00,0xc08]]
    assert cellValues==[0xb4000075c147cf00,0xb4000075c147cf58]
    managedCellEvidence=dict(path=str(cellpath),sha256=sha(cellraw),receipt=cellreceipt,sourceBaseRva='0xf253000',cells=[dict(rva=hex(0xf253000+o),sliceOffset=hex(o),taggedPointer=hex(v),untaggedHistoricalPointee=hex(v&0x00ffffffffffffff))for o,v in zip([0xc00,0xc08],cellValues)],qualification='These initialized cells are retained in historical PID3236; their exact MethodInfo pointee bytes are absent in bounded retained-receipt coverage. No current address reuse or callback identity inferred.')
    # Fresh read-only metadata capture; no current process/device interaction here.
    import sqlite3
    bindingDir=root.parent/'hok-reference/recovered/sparkforged-beam-binding-1103/pass-_1413k3a'
    collectionRaw=(bindingDir/'collection.json').read_bytes()
    collection=json.loads(collectionRaw)
    assert collection['result']=='bound' and collection['versionName']=='12.1.1.6'
    assert collection['readonly'] and collection['noSnapshotSave'] and not collection['uiInput'] and collection['targetHelperCalls']==0
    assert collection['emulatorExited'] and collection['exitCode']==0
    pid=collection['pid'];base=int(collection['il2cppBase'],16)
    mapsBefore=(bindingDir/'maps-before.txt').read_bytes();mapsEnd=(bindingDir/'maps-end.txt').read_bytes()
    def mappedRows(rawmaps):
        rows=[]
        for line in rawmaps.decode().splitlines():
            f=line.split(None,5);lo,hi=[int(v,16)for v in f[0].split('-')]
            rows.append((lo,hi,f[1],int(f[2],16),f[5]if len(f)>5 else '',line))
        return rows
    beforeRows=mappedRows(mapsBefore);endRows=mappedRows(mapsEnd)
    assert [r[0]for r in beforeRows if r[3]==0 and r[4].endswith('/libil2cpp.so')]==[base]
    assert base in [r[0]for r in endRows if r[3]==0 and r[4].endswith('/libil2cpp.so')]
    for rows in [beforeRows,endRows]:
        assert [r[0]-0x349d000 for r in rows if 'x'in r[2] and r[4].endswith('/libil2cpp.so')]==[base]
    captures=[]
    def capture(name):
        path=bindingDir/(name+'.bin');b=path.read_bytes();receipt=json.loads(path.with_suffix('.bin.json').read_bytes())
        assert len(b)==receipt['length'] and sha(b)==receipt['sha256'] and receipt['pid']==pid
        assert collection['startedUtc']<=receipt['timeUtc']<=collection['finishedUtc']
        assert receipt['package']==collection['package'] and receipt['serial']==collection['serial']
        a=int(receipt['address'],16)
        beforeAdmission=any(lo<=a and a+len(b)<=hi and 'r'in perm for lo,hi,perm,*rest in beforeRows)
        if name.startswith('cells') or name.startswith('code'):assert beforeAdmission
        assert any(lo<=a and a+len(b)<=hi and 'r'in perm for lo,hi,perm,*rest in endRows)
        captures.append(dict(name=name,path=str(path),bytesHex=b.hex(),receipt=receipt,beforeMapsCover=beforeAdmission,endMapsCover=True))
        return b,receipt
    cellObservations=[]
    for i in range(4):
        b,r=capture(f'cells-{i:02d}');assert int(r['address'],16)==base+0xf253c00 and len(b)==16
        assert collection['observations'][i]['rawHex']==b.hex()
        cellObservations.append(list(struct.unpack('<2Q',b)))
    finalCells,r=capture('cells-end');assert int(r['address'],16)==base+0xf253c00 and finalCells.hex()==collection['observations'][3]['rawHex']
    assert cellObservations[0]==[0,0]
    expectedEncoded=[0x60066057,0x60066059]
    assert cellObservations[1]==cellObservations[2]==expectedEncoded
    methodMapPath=root.parent/'hok-reference/recovered/native-method-map.sqlite'
    database=sqlite3.connect('file:'+str(methodMapPath)+'?mode=ro',uri=True)
    database.row_factory=sqlite3.Row
    methods=[]
    for i,(rva,name,token,cellRva) in enumerate([(0x5d39a9c,'MoveBeamDurationEnter',100668138,0xf253c00),(0x5d39bac,'MoveBeamDurationLeave',100668139,0xf253c08)]):
        header,receipt=capture(f'method-{i}-header');end,endReceipt=capture(f'method-{i}-header-end');nameBytes,nameReceipt=capture(f'method-{i}-name')
        ptr=struct.unpack_from('<Q',finalCells,i*8)[0]&0x00ffffffffffffff
        assert ptr==int(receipt['address'],16)==int(endReceipt['address'],16) and len(header)==len(end)==0x58 and header==end
        codeptr=struct.unpack_from('<Q',header,0)[0]&0x00ffffffffffffff
        nameptr=struct.unpack_from('<Q',header,0x18)[0]&0x00ffffffffffffff
        assert codeptr-base==rva and nameptr==int(nameReceipt['address'],16)
        assert nameBytes.split(b'\0',1)[0].decode()==name and struct.unpack_from('<I',header,0x48)[0]==token
        row=dict(database.execute('select * from methods where rva=? and name=? and token=?',(rva,name,token)).fetchone())
        assert row['type_name']=='SGWCore' and row['module']=='Scripts.GameCore.dll'
        assert (expectedEncoded[i]&0x1fffffff)>>1==row['method_index']
        methods.append(dict(cellRva=hex(cellRva),methodRva=hex(rva),name=name,token=token,methodInfoOffsetBindings=dict(codePointer='0x0',namePointer='0x18',token='0x48'),headerRepeatedEqual=True,sourceMapRow=row,encodedUsage=hex(expectedEncoded[i])))
    database.close()
    for rva in [0x5d39a9c,0x5d39bac,0x5cff36c]:
        b,r=capture(f'code-{rva:x}');assert int(r['address'],16)==base+rva and len(b)==64 and b==ilbytes(rva,64)
    bundle=bindingDir/'rea-evidence-bundle.json'
    currentBindingCapture=dict(path=str(bindingDir),collection=dict(path=str(bindingDir/'collection.json'),sha256=sha(collectionRaw),value=collection),il2cppBase=hex(base),pid=pid,maps=[dict(path=str(bindingDir/n),sha256=sha(b),relevantLibraryMappings=[r[-1]for r in mappedRows(b)if r[4].endswith('/libil2cpp.so')])for n,b in [('maps-before.txt',mapsBefore),('maps-end.txt',mapsEnd)]],captures=captures,methods=methods,reaBundle=dict(path=str(bundle),sha256=sha(bundle.read_bytes()),evidenceId='ev_5e1058b2c94b3e4c38c2324581a5bbd54ad3b764315c41e48adf5d90e72fba23'),sourceMap=dict(path=str(methodMapPath),sha256=sha(methodMapPath.read_bytes()),qualification='Original retained method-map rows; runtime_address columns are historical and are never used to compute fresh addresses. Fresh bindings use validated ASLR base plus source RVA.'),admitted='Original MoveBeam descriptor registry index2082 recipient emits452/453; original SGW cctor assigns those arrayindices from exactMethodInfo cells, freshly bound to SGWCore.MoveBeamDurationEnter/Leave.',limits=['Fresh PID1483/lifetime addresses are capture-only; no historicalpointer reused for current reads.','Only3 selected64-byte codeprefixes equalretainedILsource; notfullcurrentmodule/functionidentity. Cctor452/453assignment remains originalsource-backed beyond these prefixes.','Finalcells/MethodInfoheaders repeated stable. Names/codeprefixes single reads; no atomic snapshot or repeatqualification for those bytes.','No active journal dispatch, managed entry invocation, resource success or render/GPU acceptance observed.'])
    managedWindows=[('SGWCore.MoveBeamDurationEnter',0x5d39a9c,0x110),('SGC.MoveBeamDurationEnter',0x611774c,0x6c),('AGEWrapHelper.MoveBeamDurationEnter',0x5c1ec88,0x17c),('wrapper Init copies Info256',0x5c508c8,0x2bc),('GetPosition',0x5c52e7c,0x390),('RenderBeam',0x5c53638,0x484),('VInt3.op_Explicit',0x7c4b188,0x2c),('VInt3.get_vec3',0x7c4bcb0,0x30),('selected flag getters',0x4eba484,0x138),('SGWCore cctor commands452/453',0x5cff36c,0x88),('SGC.MoveBeamDurationLeave',0x61177b8,0x6c),('AGEWrapHelper.MoveBeamDurationLeave',0x5c1ee04,0x80)]
    managedCode=[dict(name=n,rva=hex(a),length=l,sha256=sha(ilbytes(a,l)),bytesHex=ilbytes(a,l).hex(),assembly=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in decoder.disasm(ilbytes(a,l),a)])for n,a,l in managedWindows]
    windows = [('AGE MoveBeam descriptor',0x2afcaf4,0x22c),('descriptor factory getter',0x3910388,0x98),('descriptor factory operations',0x3910420,0x80),('whole recipient mode handler',0x39104a0,0x660),('recipient handler thunk',0x3910b00,12),('whole typed recipient registration',0x3910b0c,0x3c),('recipient constructor',0x3910b48,0xb0),('whole registry write',0x3cdc2fc,0x24),('whole command452 producer',0x3ed2ed8,0x104),('whole command453 producer',0x3ed2fdc,0x94),('generic AGE header preparer endpoint',0x2363d54,0x168),('generic AGE header writer',0x2363bec,0x168),('recipient metadata refresh endpoint',0x3910e80,0x170)]
    slots = [0x4ab59a0,0x4b59d30,0x4baaf68,0x4b59d58,0x4b59d78,0x4b59d90,0x4b59da0,0x4bc0e80,0x4bc0e88,0x4a53138,0x4bd70a0,0x4aa19d8,0x4aa1a08]
    return dict(schemaVersion=1,authority='Offline original ARM64 source with explicit native endpoints; no target calls.',nativeImage=core.manifest,producer=dict(helper='tools/extraction/native_sparkforged_beam_fixtures.py',helperSha256=sha((root/'tools/extraction/native_sparkforged_beam_fixtures.py').read_bytes()),selectedSource=upstream['selectedSource'],full256BytesHex=raw.hex(),qualification='Whole existing Enter executed; request read extended from historical240 to256 bytes. Original historical proof remains unchanged. Fixture stack initializes unspecified tail bytes; no authored-field meaning assigned to padding.'),controls=controls,typedRegistration=typedRegistration,managedImage=dict(path=str(ilpath),sha256=sha(ilraw)),managedCode=managedCode,managedCellEvidence=managedCellEvidence,currentBindingCapture=currentBindingCapture,joins=dict(eventType=registryIndex,registryIndex=registryIndex,descriptorAttributeKey=57,descriptorGetter='0x2afcaf4',registration='0x3910b0c',registryWriter='0x3cdc2fc',factoryGetter='0x3910388',factoryFinalVtable='0x48fe518',virtual48='0x3910b00→0x39104a0',enterCommand=452,leaveCommand=453,property6=dict(nativeInfoOffset='0x64',wrapperOffset='0x8c',managedName='bindPosOffset'),property7=dict(nativeInfoOffset='0x70',wrapperOffset='0x98',managedName='bindDestOffet'),selectedProperty14=dict(nativeInfoOffset='0xe9',managedGetter='0x4eba4bc',managedName='bHideWhenTargetInvisible'),sourcePosition=dict(nativeInfoOffset='0x84',wrapperOffset='0xac'),targetPosition=dict(nativeInfoOffset='0x90',wrapperOffset='0xb8')),code=[dict(name=n,rva=hex(a),length=l,sha256=sha(core.data(a,l)),bytesHex=core.data(a,l).hex(),assembly=core.dis(a,l))for n,a,l in windows],relocations=[dict(slot=hex(a),target=hex(core.rel[a]))for a in slots],endpoints=dict(genericAgeHeader='2363D54 record-only; does not patch generic0..0x37 header. Resource words/event token recorded. The native original header writer2363BEC is retained separately; no role IDs/header acceptance claimed.',actorPosition='Synthetic native component virtual90 returns explicit raw VInt3; entire caller writes Info84/90.',metadataRefresh='3910E80 endpoint: prepared17 bytes at recipient58..68 copied into InfoC4..D4.',actorRelationship='Native add/remove relationship endpoints record-only.',queue='Original452/453 producers execute; request allocator, journal enqueue and commit are endpoints. Native global315 suppression is exercised; active command consumption/GPU acceptance absent.',fallbackMode='Mode3 original early-return. Other unsupported modes untested.'),limits=['Native GameCore controls remain source-revision bound; fresh IL2CPP PID/metadata identity is qualified separately. No active command/render acceptance.', 'Historical initialized cells alone lackedpointees; freshcurrentBindingCapture closesselectedMethodInfo identities. Actual command dispatch/managedentry invocation and rendering remain unobserved.', 'The .001 conversion/TransformPoint and managed LineRenderer setter route are separately retained in ignored service ledger, conditional on managed entry/resource success.', 'Native event Leave emits453; actual scheduling, cancellation/death/visibility/current LOD and loaded-resource gates remain separate.'])
