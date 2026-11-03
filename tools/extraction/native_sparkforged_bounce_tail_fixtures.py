"""Import-safe complete original Bounce arrival/retarget/return controls.

Import performs no reads, emulation, collection or generated writes.
"""


def run_fixtures() -> dict:
    from pathlib import Path
    import json,hashlib
    ROOT=Path(__file__).resolve().parents[2]
    import ast,textwrap
    base=ROOT/'tools/extraction/native_sparkforged_bounce_step_fixtures.py'
    source=base.read_text();tree=ast.parse(source)
    outer=next(n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name=='run_fixtures')
    case_node=next(n for n in outer.body if isinstance(n,ast.FunctionDef)and n.name=='case')
    prefix=ast.Module(body=outer.body[:outer.body.index(case_node)],type_ignores=[])
    prepared={'__file__':str(base),'__name__':'sparkforged_tail_setup'}
    exec(compile(ast.fix_missing_locations(prefix),str(base),'exec'),prepared)
    s=textwrap.dedent(''.join(source.splitlines(True)[case_node.lineno-1:case_node.end_lineno]))
    s=s.replace('def case(delta,start=(0,0,0),dest=(3000,0,0),old=0):','def case(delta,start=(0,0,0),dest=(3000,0,0),old=0,count=1,nextValid=True):')
    s=s.replace('v.w(e+0x130,30000);','v.w(e+0x114,count-1);v.q(e+0x80,target);v.w(e+0x88,7);\n v.w(e+0x130,30000);')
    s=s.replace('(0x2eded58,0x178)]','(0x2eded58,0x178),(0x2eda728,0xc0)]')
    s=s.replace('stops=[]','''stops=[]
 v.q(action+0x1d0,0x211000);v.q(0x49b0070,0x212000);v.q(0x212000,0x12345678)
 v.stub(0x4acff78,lambda m:m.reg(UC_ARM64_REG_X0,0x213000));v.q(0x213000,0)
 def direct(a,fn):v.ensure(a,4);v.u.mem_write(a,bytes.fromhex('c0035fd6'));v.stubs[a]=(hex(a),fn)
 def copy(m):
  a=m.u.reg_read(UC_ARM64_REG_X0);b=m.u.reg_read(UC_ARM64_REG_X1);m.u.mem_write(a,bytes(m.u.mem_read(b,24)))
 direct(0x220a9e4,copy);direct(0x2d2d5f8,lambda m:None);direct(0x2a4c720,lambda m:events.append(dict(kind='namedTargetPublication')))
 def selector(m):
  out=m.u.reg_read(UC_ARM64_REG_X8);obj=0x210000 if nextValid else 0
  v.q(out,obj);v.w(out+8,7 if obj else 0);v.q(out+16,0x7000000000000000)
  if obj:v.w(obj+0xc,7);v.w(obj+8,100)
  v.u.mem_write(e+0x80,bytes(v.u.mem_read(out,24)))
  events.append(dict(kind='selector',valid=nextValid))
 v.stub(0x4adf8a8,selector)''')
    s=s.replace('if a in[0x2ede584,0x2ede08c]:stops.append(hex(a));u.emu_stop()','if a==0x2ede584:stops.append(hex(a))')
    s=s.replace("remaining=list(struct.unpack('<iii',v.u.mem_read(e+0x11c,12))))", "remaining=list(struct.unpack('<iii',v.u.mem_read(e+0x11c,12))),countAfter=v.read(e+0x114),destAfter=hex(struct.unpack('<Q',v.u.mem_read(e+0x38,8))[0]),cache80After=hex(struct.unpack('<Q',v.u.mem_read(e+0x80,8))[0]),stop118=bool(v.u.mem_read(e+0x118,1)[0]),continue178=bool(v.u.mem_read(e+0x178,1)[0]),wait144=v.read(e+0x144),positionAfter=list(struct.unpack('<iii',v.u.mem_read(mc+0x90,12))))")
    from unicorn.arm64_const import UC_ARM64_REG_X8
    prepared['UC_ARM64_REG_X8']=UC_ARM64_REG_X8
    e=prepared;exec(compile(s,str(base),'exec'),e)
    fs=[e['case'](1000,count=n,nextValid=valid)for n in[1,2,3]for valid in[False,True]]
    for f in fs:
     assert f['positionAfter']==[3000,0,0] and f['lastTime']==1000
     assert len([x for x in f['events']if x['kind']=='arrivalReceiver'])==1
     assert len([x for x in f['events']if x['kind']=='selector'])==int(f['countAfter']<3)
     assert f['stop118']==(f['countAfter']==3)
    regions=[(0x2edd294,0x1724),(0x2eda728,0xc0),(0x2edc8b0,0x80)]
    proof=dict(schemaVersion=1,targetCalls=0,nativeImage=e['manifest'],dependencies=[dict(path=str(base.relative_to(ROOT)),sha256=hashlib.sha256(base.read_bytes()).hexdigest())],fixtures=fs,definitionSha256=hashlib.sha256(s.encode()).hexdigest(),code=[dict(rva=hex(a),length=n,sha256=hashlib.sha256(e['data'](a,n)).hexdigest(),bytesHex=e['data'](a,n).hex(),assembly=e['dis'](a,n))for a,n in regions],endpoints=['Reuse selected literal template and original scalar/reach/normalize/count code from step helper; rootinputs valid mover/destination/attacker.', 'Next selector returns prepared valid or empty handle and models cache80 according to separately whole-tested selector; selector scene enumeration is not rerun in these caller fixtures.', 'Reference assignment copies24 bytes. Named variable publication and reference cleanup are explicit inert endpoints. Common publication variable getter returns empty.', 'Position getter/setter, zero gravity and optional height query remain step helper endpoints. Arrival receiver records count.'],limits=['Whole motion executes through native return; native arithmetic/arrival fixtures are reused. Selector endpoint supplies valid/empty and models cache80 update from separately whole-tested selector.', 'Handle-copy/named-variable publication/refcleanup endpoints explicit; absent common publication variable returns empty.', 'No leftover travel loop exists; only one arrival receiver call even delta1000 reaches3000 with large travel excess. Empty next-target caller tail with wait144=0 does not itself set118; next Process validates missingdestination separately.'])
    return proof
