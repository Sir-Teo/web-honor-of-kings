"""Import-safe original function33 child-category overwrite controls.

Import performs no source reads, emulation, collection or generated writes.
"""


def run_fixtures() -> dict:
    from pathlib import Path
    import sys,ast,json,struct,hashlib
    ROOT=Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools/extraction'))
    seed=ROOT/'tools/extraction/build_native_equipment_healing_proc.py';src=seed.read_text();env={'__file__':str(seed),'__name__':'proc_category_audit'}
    exec(compile(src.split('\nfixtures =')[0],str(seed),'exec'),env)
    p=json.loads((ROOT/'public/reference/native-equipment/sparkforged-program.json').read_bytes())
    selected=[r for r in p['rows'] if r['combineId'] in[911350,911355,911359]]
    table=(ROOT.parent/'hok-reference/volume-0/d87f9dff4a929959.bin').read_bytes()
    assert hashlib.sha256(table).hexdigest()==p['sourceTable']['sha256']
    for r in selected:
     raw=bytes.fromhex(r['rowBytesHex']);assert table[r['byteOffset']:r['byteOffset']+1048]==raw and hashlib.sha256(raw).hexdigest()==r['rowSha256']
     env['rows'][r['combineId']]={'functions':[{'parameters':r['functions'][0]['parameters']}]}
    node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');s=ast.get_source_segment(src,node)
    s=s.replace('def fixture(','def audit_fixture(',1).replace('target_type=0):','target_type=0,origin=0,parentCategory=2,useMode=0):')
    s=s.replace('v.stub(0x4ae8a30,lambda m:None)','v.code(0x2f9083c,16);v.slot(0x4ae8a30,0x2f9083c)')
    s=s.replace('v.q(context+0x48,execution)','v.q(context+0x48,execution);v.w(execution+0xc8,parentCategory);v.w(execution+0x220,useMode);v.w(execution+0x224,1135);v.w(payload+0xf8,origin)')
    s=s.replace('v.q(new_context+0x1b0,metadata);','v.w(new_context+0xc0,useMode);v.q(new_context+0x1b0,metadata);')
    s=s.replace('requests = []','''requests = []
    v.stub(0x4aec170,lambda m:None)
    childUses=[]
    afterInit=[]
    from unicorn import UC_HOOK_CODE
    def observe(u,a,n,_):
        if a==0x2e98130:afterInit.append(dict(use54=v.read(new_context+0x54),useC8=v.read(new_context+0xc8)))
    v.u.hook_add(UC_HOOK_CODE,observe)''')
    s=s.replace('recipient_ptr = m.u.reg_read(UC_ARM64_REG_X1)','''childUses.append(dict(use54=v.read(new_context+0x54),useC8=v.read(new_context+0xc8),useModeC0=v.read(new_context+0xc0),parentExecutionC8=v.read(execution+0xc8),hurtF8=v.read(payload+0xf8),hurt178=v.read(payload+0x178)))
        recipient_ptr = m.u.reg_read(UC_ARM64_REG_X1)''')
    s=s.replace('holderLookups=holder_lookups,requests=requests,returnedDamage=returned)','holderLookups=holder_lookups,requests=requests,returnedDamage=returned,afterInitializer=afterInit,childUses=childUses)')
    exec(compile(s,str(seed),'exec'),env)
    from build_native_equipment_proc_selector import fixture as categorycopy
    fs=[]
    for root in[911350,911355,911359]:
     for origin in[0,3]:
      for mode in[0,1,4]:
       f=env['audit_fixture'](root,0,origin=origin,useMode=mode)
       use=f['childUses'][0];assert f['afterInitializer'][0]['use54']==16
       expected=2 if mode in[1,4]else origin
       assert use['use54']==expected
       c=categorycopy(use['use54']);assert c['hurt178']==expected
       fs.append(dict(root=root,origin=origin,useMode=mode,consumer=f,categoryCopy=c))
    sha=lambda b:hashlib.sha256(b).hexdigest()
    regions=[(0x2e97a20,0xd44),(0x2f9083c,16),(0x2f9084c,0x18),(0x2f8edb4,0x30),(0x2f8f288,0x30),(0x412e5a8,0x20),(0x412ef4c,0x3c)]
    proof=dict(schemaVersion=1,targetCalls=0,nativeImage=env['manifest'],fixtures=fs,
     dependencies=[dict(path=str(q.relative_to(ROOT)),sha256=sha(q.read_bytes()))for q in[seed,ROOT/'tools/extraction/build_native_equipment_proc_selector.py',ROOT/'public/reference/native-equipment/sparkforged-program.json',ROOT/'public/reference/native-equipment/sparkforged-packets.json']],
     sourceRows=[dict(combineId=r['combineId'],byteOffset=r['byteOffset'],rowSha256=r['rowSha256'],rowBytesHex=r['rowBytesHex'])for r in selected],
     definitionSha256=sha(s.encode()),
     relocations=[dict(slotRva=hex(slot),targetRva=hex(env['rel'][slot]))for slot in[0x4ae8a30]],
     code=[dict(rva=hex(a),length=n,sha256=sha(env['data'](a,n)),bytesHex=env['data'](a,n).hex(),assembly=env['dis'](a,n))for a,n in regions],
     contract=['Whole33 calls original2F9083C which sets freshUse54=16; later original2E98398 overwrites54 before recorded child dispatch.',
     'ParentExecution220 copies to childUseC0 at2E981F4/F8. Mode1/4 selects parentExecutionC8 at2E98380..88; other modes select incomingHurtF8 savedsp68. Native childUseC8 separately receives parentExecution224 item identity; do not equate it with category.',
     'Existing original category-copy fixture starts from resultingUse54; copies through executionC8, childExecutionC8, HurtF8 and presentaux28=-1 toHurt178. It supplies aux=-1; selected911358 exactaux row is authenticated by existing sparkforged-packets dependency.'],
     endpoints=['Same explicit actor/Buff/bucket, literal selected root parameter and request-recording boundaries as healing-proc fixture; prepared parentExecutionC8=2 distinguishes branches,220 modevaries,224=1135.',
     'Original2F9083C executes instead of its previous inert stub; after-initializer observations occur at2E98130 without changing registers/state.',
     'Child allocation returns prepared Use object; metadata writes/services and request acceptance remain existing bounded endpoints. No child Action is admitted.',
     'Existing proc-selector category-copy fixture supplies finalUse54, presentaux28=-1 and neutral globals; it does not execute actual accepted child creation.'],
     limits=['No live process, target calls, emulator access or runtime edits.',
     'Origin0 plus parentC8=0 stayscategory0. This audit does not universally establish hero ingress categories or remove Hurt suppressionflag1.',
     'Alternate mutating callbacks/aux overrides and full accepted-child lifecycle remain outside the prepared endpoint contract.'])
    return proof
