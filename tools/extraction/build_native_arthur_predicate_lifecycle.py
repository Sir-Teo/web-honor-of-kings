"""New proof: upstream A4 predicate Tick publication with original result consumers."""
from pathlib import Path
import json,hashlib,struct
# Reuse only the preparation prefix, never execute/rewrite the released direct proof.
s=Path('tools/extraction/build_native_arthur_direct_track_lifecycle.py').read_text()
exec(s.split('exec(src,globals())')[0],globals())
src=src.replace('def sequence(samples):','def sequence_predicates(samples):')
src=src.replace('(0x2d1f000,0x3000)', '(0x2a99000,0x1000),(0x4ab5000,0x1000),(0x2d1f000,0x3000)')
src=src.replace('for a,n in [(0x2d26e90', 'for a,n in [(0x2d280d0,0x128),(0x2a99f88,0x48),(0x2d26e90')
src=src.replace('ACTIVE=[32,33,34]', 'ACTIVE=[29,30,31,32,33,34]')
src=src.replace('if i in [8,14,17,18]:B(tp+0x6c,1)', 'if i in [29,30,31]:B(tp+0x6c,1)')
src=src.replace('deps=[29,30,31] if i in [32,33] else [31]', 'deps=[12] if i in [29,30,31] else [29,30,31] if i in [32,33] else [31]')
src=src.replace("Q(VT+0xb0,stub(0x204300+i*8,\"enter\"))", "Q(VT+0xb0,stub(0x204300+i*8,\"enter\"));Q(ev+0x18,tr)")
# Original getter/setter use an ordinary prepared indexed table; lookup only is a stub.
src=src.replace(' u.hook_add(UC_HOOK_CODE,hook)', ''' Q(A+0x1b0,0x207000)
 for i in range(35):W(0x207000+i*8,i);W(0x207000+i*8+4,0x100)
 stub(0x4ab5e98,'lookup');Q(VT+0xc8,stub(0x204600,'packed'))
 u.hook_add(UC_HOOK_CODE,hook)''')
src=src.replace("  elif name=='getresult':uc.reg_write(UC_ARM64_REG_W0,results.get(rw(rq(x1)+0x74),0x3000100))", "  elif name=='getresult':uc.reg_write(UC_ARM64_REG_PC,0x2d280d0)")
a=src.index("  elif name=='setresult':");b=src.index("  elif name=='clearactive':",a)
src=src[:a]+'''  elif name=='setresult':uc.reg_write(UC_ARM64_REG_PC,0x2d28134)
  elif name=='lookup':
   W(uc.reg_read(UC_ARM64_REG_X3),rw(x1));uc.reg_write(UC_ARM64_REG_W0,1)
  elif name=='packed':
   i=rw(rq(x0+0x18)+0x74);uc.reg_write(UC_ARM64_REG_W0,0x3000100|int(computed[i]))
'''+src[b:]
src=src.replace("  elif name=='enter':trace.append(['enter',rw(x1-0x50+0x74)])", """  elif name=='enter':
   i=rw(x1-0x50+0x74);trace.append(['enter',i])
   if i in [29,30,31]:uc.reg_write(UC_ARM64_REG_PC,0x2a99f88)""")
src=src.replace('delta,now,predicates=sample;trace.clear()', 'delta,now,move,computed=sample;predicates={12:move};trace.clear()')
src=src.replace('for k,v in predicates.items():results[int(k)]=0x3000100|int(v)', 'W(0x207000+12*8+4,0x3000100|int(move))')
src=src.replace("'predicates':predicates,'trace'", "'move12Result':move,'computed':computed,'published':{str(i):bool(rw(0x207000+i*8+4)&1)for i in [29,30,31]},'trace'")
exec(src,globals())
def values(d=True,t=True):return {29:True,30:t,31:d}
fixtures=[{'name':n,'passes':sequence_predicates(s)}for n,s in [
 ('wait-for-completion',[(66,66,False,values()),(66,726,True,values()),(66,792,False,values(False,False)),(66,858,True,values())]),
 ('first-false-distance-stays-false',[(17,217,True,values(False)),(17,234,True,values(True)),(17,251,False,values(True))]),
 ('zero-start-pending',[(0,0,True,values()),(0,0,False,values()),(17,17,False,values()),(17,34,True,values(False))])]]
# Original registration proves each track gets initial false result word0x100.
def registration():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in[0x2d27000,0x4ab5000,0x100000,0x200000,0x300000]:u.mem_map(p,4096)
 u.mem_write(0x2d27144,data(0x2d27144,0xc0));Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));R=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
 ret=0x100000;append=ret+16;insert=ret+32
 for a in[ret,append,insert]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 Q(0x4ab5f78,append);Q(0x4ab5e48,insert);Q(0x200100,0x200200);W(0x200108,77);W(0x20020c,77);W(0x200208,100);seen=[]
 def hook(c,a,n,_):
  if a==insert:
   x=c.reg_read(UC_ARM64_REG_X1);seen.append({'key':R(x),'packedResult':R(x+4),'value':bool(R(x+4)&1),'valid':bool(R(x+4)&0x100)})
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,0x200100),(UC_ARM64_REG_W2,29),(UC_ARM64_REG_X8,0x200300),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2d27144,ret,count=1000);return seen
initial=registration();assert initial==[{'key':29,'packedResult':256,'value':False,'valid':True}]
sha=lambda b:hashlib.sha256(b).hexdigest();root=Path(__file__).resolve().parents[2]
graphpath=root/'public/reference/native-combat/skill-damage-types.json';g=next(g for g in json.loads(graphpath.read_text())['programs']if g['key']=='028a0b0570c683ff')
ranges=[(0x2d27144,0xc0),(0x2d25324,0x70),(0x2d280d0,0x128),(0x2d26e90,0x2ac),(0x2d202ec,0x4d0),(0x2d1ffe0,0x168),(0x2d1f36c,0x3c4),(0x2d20180,0x140),(0x2d20bcc,0xa4),(0x2a99f88,0x48),(0x2c587d8,0x78),(0x2ab355c,0x14c),(0x283e020,0x94),(0x2c584d0,0x70),(0x2ab3ac0,0x9c),(0x2a99ee0,0xa8)]
proof={'schemaVersion':1,'authority':'Offline unchanged ARM64 persistent conditional Action/Tick and native result getter/setter execution; selected predicate evaluation is an explicit valid prepared packed callback. No target calls or writes.','registrationFixtures':initial,'fixtures':fixtures,'sourceTracks':[t for t in g['tracks']if t['index']in[29,30,31,32,33,34]],'code':[{'rva':hex(a),'length':n,'bytesHex':data(a,n).hex(),'sha256':sha(data(a,n))}for a,n in ranges],'dependencies':[{'url':'/reference/native-combat/'+n,'sha256':sha((root/'public/reference/native-combat'/n).read_bytes())}for n in ['skill-damage-types.json','arthur-direct-track-lifecycle.json','arthur-s1-charged.json']],'limits':['Root148 and effective Action108 delta are explicit caller inputs; length120 fixed1200.','Map lookup/index and registration container insertion are prepared host callbacks; registration pair, native getter/setter and TickBase publication execute unchanged.','Predicate template6c condition-class flag is prepared true, from bound TrackTemplate condition-class classifier283e060..ac; full RTTI inheritance execution is separate. DirectHitTriggerTick6c false.', 'Actual source29/type30/distance31 predicate evaluation is caller supplied; requires successful wrapper publication, valid handles and ordinary unchanged flags. Invalid wrapper early exits are not fabricated as false publication.','Move12 packed result supplied before pass with dirty235=true; native movement/leave remains separate.','No external track reset, stop, reentrant mutations or result-table override.']}
proof['conditionClassBinding']={'baseName':data(0x10837d2,24).split(b'\0')[0].decode(),'baseDescriptorGetter':'slot4ab05f0 ->2a99ee0','FilterTargetType':'descriptor2c584d0..58534 loads same4ab05f0 and registers returned base through descriptorvirtual10','FilterTargetDistance':'descriptor2ab3ac0..3b38 loads same4ab05f0 and registers returned base through descriptorvirtual10','TrackTemplateClassifier':'283e060..ac tests event descriptor inheritance against same base, then sets6c1','executionQualification':'These static descriptor registration paths bind inheritance; fixture6c1 prepared explicitly, not a complete native RTTI constructor run.'}
assert proof['conditionClassBinding']['baseName']=='AGE::TickCondition'
p=root/'public/reference/native-combat/arthur-predicate-lifecycle.json';p.write_text(json.dumps(proof,indent=2)+'\n');(root/'src/native-arthur-predicate-lifecycle-profile.ts').write_text('export const NATIVE_ARTHUR_PREDICATE_LIFECYCLE_SOURCE='+json.dumps({'url':'/reference/native-combat/arthur-predicate-lifecycle.json','sha256':sha(p.read_bytes())})+' as const;\n')
for f in fixtures:print(f['name'],json.dumps(f['passes']))
