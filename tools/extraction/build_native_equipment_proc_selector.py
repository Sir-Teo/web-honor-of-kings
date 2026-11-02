#!/usr/bin/env python3
"""Original Hurt178 category producer: source slot/category plus row override."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2]
base=ROOT/'tools/extraction/build_native_critical_hit.py';source=base.read_text();env={'__file__':str(base),'__name__':'hurt_category_setup'}
exec(compile(source[:source.index("if __name__=='__main__':")],str(base),'exec'),env)
from unicorn.arm64_const import *
sha=lambda b:hashlib.sha256(b).hexdigest()

def fixture(category,override=-1,hasAux=True,globalFallback=-1):
 v=env['VM']();execution,handle,use,context,hurt,combine,aux=range(0x200000,0x207000,0x1000)
 v.code(0x2f9084c,0x18);v.reg(UC_ARM64_REG_X0,use);v.reg(UC_ARM64_REG_W1,category);v.start(0x2f9084c)
 v.q(0x4aac108,0);v.q(0x4addec8,0);v.code(0x2f8edbc,0x1c);v.q(handle,use);v.reg(UC_ARM64_REG_X0,execution);v.reg(UC_ARM64_REG_X1,handle)
 v.start(0x2f8edbc,0x2f8edd8)
 child=0x207000;v.q(0x4ac5308,0);v.code(0x2f8f290,0x1c);v.q(handle,execution);v.reg(UC_ARM64_REG_X0,child);v.reg(UC_ARM64_REG_X1,handle);v.start(0x2f8f290,0x2f8f2ac)
 v.code(0x412e5a8,0x20);v.q(context+0x30,child);v.reg(UC_ARM64_REG_X20,context);v.reg(UC_ARM64_REG_X19,hurt);v.reg(UC_ARM64_REG_W29,0)
 v.start(0x412e5a8,0x412e5c8)
 v.code(0x412ef4c,0x3c);v.q(context+0x168,combine);v.q(combine+0xd0,aux if hasAux else 0);v.w(aux+0x28,override);v.w(0x4c01f48,globalFallback)
 v.start(0x412ef4c,0x412ef88)
 return dict(input=dict(useContext54=category,auxPresent=hasAux,aux28=override,globalFallback=globalFallback),executionC8=v.read(execution+0xc8),childExecutionC8=v.read(child+0xc8),hurtF8=v.read(hurt+0xf8),hurt178=v.read(hurt+0x178))

if __name__=='__main__':
 table=env['REF']/'volume-0/2d0b780ddf900601.bin';raw=table.read_bytes();assert sha(raw)=='b81c2ecd4fef499db9c3e374caa3ec4dbff6c3a62155734bde65b59ffa92d88b'
 profilePaths=[ROOT/'src/browser-physical-lifesteal-profile.ts',ROOT/'src/browser-magical-lifesteal-profile.ts']
 profiles=[json.loads(p.read_text().split(' = ',1)[1].rsplit(' as const',1)[0].rstrip(';\n'))for p in profilePaths]
 ids=sorted({166200,169300}|{int(k)for p in profiles for k in p['coefficients']})
 rows=[]
 for cid in ids:
  hits=[i for i in range((len(raw)-152)//84)if struct.unpack_from('<I',raw,152+i*84)[0]==cid];assert len(hits)==1
  i=hits[0];off=152+i*84;row=raw[off:off+84];value=struct.unpack_from('<i',row,0x28)[0]
  assert -1<=value<=31
  rows.append(dict(combineId=cid,rowIndex=i,byteOffset=off,rowSha256=sha(row),rowBytesHex=row.hex(),categoryOverride28=value))
 fixtures=[fixture(*args)for args in [(0,),(1,),(2,),(3,),(4,),(16,),(0,12),(1,12),(3,-1,False,-1),(3,-1,False,0)]]
 assert all(f['executionC8']==f['childExecutionC8']==f['hurtF8']for f in fixtures)
 assert [f['hurt178']for f in fixtures]==[0,1,2,3,4,16,12,12,3,0]
 deps=[]
 for folder,name in [('native-combat','angela-passive-parent-defaults.json'),('native-entities','jungle-born-request-prepare.json'),('native-combat','basic-projectile-action-rate.json')]:
  path=ROOT/'public/reference'/folder/name
  assert path.exists()
  deps.append(dict(url='/reference/'+folder+'/'+name,sha256=sha(path.read_bytes())))
 ranges=[('UseContext54 to executionC8',0x2f8edb4,0x30),('child execution clone preservesC8',0x2f8f288,0x30),('executionC8 to HurtF8',0x412e5a8,0x20),('auxiliary category override or origin fallback to Hurt178',0x412ef4c,0x3c),('mark category16 initializer',0x2f9083c,0x10),('slot/category initializer',0x2f9084c,0x18)]
 manifest=env['manifest'];proof=dict(schemaVersion=1,authority='Retained exact source auxiliary rows and original ARM64 category copy/override execution on host. No target calls or new capture.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),dependencies=deps,source1259=dict(key=table.stem,sha256=sha(raw),bodyOffset=152,stride=84,selected=rows),fixtures=fixtures,code=[dict(name=n,rva=hex(a),length=l,sha256=sha(env['data'](a,l)),bytesHex=env['data'](a,l).hex(),assembly=env['dis'](a,l))for n,a,l in ranges],contract=dict(producer='2F8EDCC..D4 copies originating UseContext54 into executionC8. 412E5A8..C4 copies executionC8 into HurtF8. 412EF4C..84 selects aux1259+28 unless -1, then HurtF8; absent aux instead uses global4C01F48, whose -1 selects HurtF8 and any other value selects0.',inheritance='2F8F2A0..A8 preserves executionC8 for child contexts. This is originating source category, not current damage FC, current skill slot, or a classification inferred from damage amount.',selectedRows='169030 and169050 explicitly override category12. The other25 selected auxiliary rows retain originating category with-1. Thus these two extra packets cannot be treated as ordinary category0 merely because physical.',knownProducers='Existing positive slot initializer2F9084C writes supplied slot/category intoUseContext54 andUseContextC8. Mark initializer2F9083C explicitly writes16. Existing ordinary request evidence calls54 slotID; execution category can remain originating root through child contexts.',maskImplication='For explicit originating category0, mask1 matches andmask30 doesnot. Categories1..4 matchmask30 andnotmask1. Explicit category12/16 matchneither. These implications are conditional on actual originating category and belong to the separately proven fn33 consumer.',admission='Browser may supply an explicit source category0 or selected skill category1..4 as product policy; these fixtures do not observe or universally prove native hero request ingress values.'),limits=['Basic opcode/controller ingress to selectedUseContext54 remains open in the existing basic-projectile action-rate proof; isolated zero caller is not universal input proof.','No blanket current hero basic/skill/companion assignment established by category names. Retained mark16 and explicit auxiliary12 are positive distinct producers.','Auxiliary installer/row selection is inherited from existing combine proofs; no alternate overlays or runtime row replacement admitted.','Source category may be overwritten by alternate initialization or callbacks; no full lifecycle or native hit observed.','Function33 caller/phase/w7, childtarget/action delivery and actual modifier activation remain separately owned.'])
 producerPath=ROOT/'public/reference/native-equipment/healing-reduction.json';producer=json.loads(producerPath.read_bytes());masks={}
 for row in producer['table79']['rows']:
  if row['id'] in [911300,911302]:
   fn=next(f for f in row['functions'] if f['type']==33);masks[row['id']]=fn['parameters'][1]
 assert masks=={911300:1,911302:30}
 proof['rootMaskSource']=dict(url='/reference/native-equipment/healing-reduction.json',sha256=sha(producerPath.read_bytes()),masks=masks)
 proof['sourceProfileInputs']=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in profilePaths]
 out=ROOT/'public/reference/native-equipment/proc-selector.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());profile=ROOT/'src/browser-equipment-proc-profile.ts'
 profile.write_text('// Generated by tools/extraction/build_native_equipment_proc_selector.py.\nexport const BROWSER_EQUIPMENT_PROC_PROFILE: {\n  readonly proofUrl: string;\n  readonly proofSha256: string;\n  readonly categoryOverrides: Readonly<Partial<Record<number, number>>>;\n  readonly rootMasks: Readonly<Partial<Record<number, number>>>;\n} = '+json.dumps(dict(proofUrl='/reference/native-equipment/proc-selector.json',proofSha256=digest,categoryOverrides={r['combineId']:r['categoryOverride28']for r in rows},rootMasks=masks),indent=2)+';\n')
 print(json.dumps(dict(proof=str(out),sha256=digest,fixtures=len(fixtures),rows=len(rows),overrides={r['combineId']:r['categoryOverride28']for r in rows if r['categoryOverride28']!=-1})))
