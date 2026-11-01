"""Fresh U1 ActionTemplate callback flag via inline property discriminators."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
graphPath=ROOT/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(graphPath.read_bytes());program=next(p for p in graph['programs']if p['key']=='f095c06a024f39f9')
sourcePath=REF/'volume-0/f095c06a024f39f9.bin';asset=sourcePath.read_bytes();assert sha(asset)==program['sourceSha256']
properties=[dict(track=t['index'],event=e['index'],name=q['name'],propertyIndex=q['propertyIndex'],recordByteOffset=q['sourceByteOffset'],sourceByteOffset=q['sourceByteOffset']+5,rawHex=q['rawHex'])for t in program['tracks']for e in t['events']for q in e['properties']]
assert len(properties)==454
for q in properties:
 raw=bytes.fromhex(q['rawHex']);assert asset[q['recordByteOffset']]==q['propertyIndex'] and struct.unpack_from('<I',asset,q['recordByteOffset']+1)[0]==len(raw);assert asset[q['sourceByteOffset']:q['sourceByteOffset']+len(raw)]==raw and raw[0]==0
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
  u.mem_write(a,b)
 def q(a,v):put(a,struct.pack('<Q',v))
 def w(a,v):put(a,struct.pack('<I',v&0xffffffff))
 put(0x100000,bytes(0x10000));put(0x200000,bytes(0x10000));put(0x300000,bytes.fromhex('c0035fd6'))
 u.reg_write(UC_ARM64_REG_SP,0x20f000);u.reg_write(UC_ARM64_REG_LR,0x400000)
 return u,put,q,w
defaults=[]
for fill in [0,0xaa,0xff]:
 u,put,q,w=machine();put(0x100000,bytes([fill])*0x100);put(0x283c3b8,data(0x283c3b8,0x68));put(0x1f6be8c,bytes.fromhex('c0035fd6'));u.reg_write(UC_ARM64_REG_X0,0x100000);u.emu_start(0x283c3b8,0x400000,count=1000)
 out=bytes(u.mem_read(0x100068,5));assert out.hex()=='0000010000';defaults.append(dict(fill=fill,fields68Through6cHex=out.hex(),callback6c=False))
# Whole reset, with empty arrays and ordinary inert container/string cleanup endpoints.
u,put,q,w=machine();put(0x283c754,data(0x283c754,0xb0));q(0x4a96040,0x300000);q(0x4a95d00,0x300000);put(0x10006c,b'\1');u.reg_write(UC_ARM64_REG_X0,0x100000);u.emu_start(0x283c754,0x400000,count=1000);assert bytes(u.mem_read(0x10006c,1))==b'\0'
reset=dict(initial6c=1,after6c=0,emptyTrackArray=True)
def property_branch(offset,override=None):
 u,put,q,w=machine();put(0x110000,asset);put(0x283ce58,data(0x283ce58,0x20));put(0x451933c,data(0x451933c,0x24));put(0x4518714,data(0x4518714,0x44));put(0x4546910,bytes.fromhex('c0035fd6'))
 q(0x4bfc210,0x451933c);q(0x4bfc180,0x4518714);q(0x100010,0x110000);w(0x10001c,offset)
 if override is not None:put(0x110000+offset,bytes([override]))
 copies=[];branch=[]
 def hook(c,a,n,_):
  if a==0x4546910:
   size=c.reg_read(UC_ARM64_REG_X2);src=c.reg_read(UC_ARM64_REG_X1);dst=c.reg_read(UC_ARM64_REG_X0);b=bytes(c.mem_read(src,size));c.mem_write(dst,b);copies.append(dict(size=size,sourceOffset=src-0x110000,bytesHex=b.hex()))
  elif a in [0x283cf28,0x283ce78]:branch.append('inline'if a==0x283cf28 else'reference');c.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X19,0x100000);u.reg_write(UC_ARM64_REG_X20,0x101000);u.emu_start(0x283ce58,0x400000,count=1000)
 assert len(copies)==1 and copies[0]['size']==1
 return dict(sourceByteOffset=offset,override=override,read=copies[0],branch=branch[0],readerOffsetAfter=struct.unpack('<I',u.mem_read(0x10001c,4))[0],template6cAfter=u.mem_read(0x10106c,1)[0])
fixtures=[property_branch(q['sourceByteOffset'])for q in properties]
assert all(f['branch']=='inline'and f['template6cAfter']==0 for f in fixtures)
counterfactual=property_branch(properties[0]['sourceByteOffset'],1);assert counterfactual['branch']=='reference'
regions=[('Whole ActionTemplate constructor',0x283c3b8,0x68),('Whole ActionTemplate reset',0x283c754,0xb0),('Header flags mapping',0x283c86c,0x48),('Event property discriminator and reference branches',0x283ce58,0x1d4),('Template6c reference-only setter',0x283cffc,0x30),('Whole native byte reader',0x451933c,0x24),('Whole native raw reader',0x4518714,0x44),('ActionStop optional callback guard',0x2d26444,0x84)]
parser=data(0x283c804,0x8c4);instructions=dis(0x283c804,0x8c4);writes=[x for x in instructions if 'strb'in x and '[x20, #0x6c]'in x];assert writes==['283d01c: strb w8, [x20, #0x6c]']
proof=dict(schemaVersion=1,authority='Exact source454 property discriminators, fresh constructor/reset original-byte fixtures and original native reader/branch fixtures. Bounded parser setter audit; no process access.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies={f:sha((ROOT/f).read_bytes())for f in ['public/reference/native-combat/skill-damage-types.json','public/reference/native-combat/age-track-order.json']},source=dict(path=str(sourcePath),sha256=sha(asset),bytesHex=asset.hex(),programKey=program['key'],flags=program['flags'],properties=properties),pointerJoins={hex(k):hex(rel[k])for k in [0x49fe840,0x4a96158,0x4bfc210,0x4bfc180]},code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],parserAudit=dict(rva='0x283c804',length=len(parser),bytesHex=parser.hex(),sha256=sha(parser),template6cWrites=writes),constructorFixtures=defaults,resetFixture=reset,propertyFixtures=fixtures,counterfactualReference=counterfactual,contract=dict(default='Fresh ActionTemplate ctor283c408 and reset283c7e4 explicitlyclear6c. Headerflags map bit0→68 andbit2→6b; flags0 alone is not a6c proof.',producer='Parser283ce58..74 reads each property reference discriminator through originalbyte/raw readers. Inline0 goes283cf28 ordinaryvalue deserialize→283cdf0, bypassing reference binding/string branch and only parserstoreto6c at283d01c. All454 selectedU1properties areexactinline0 bytes.',selected='Under ordinary fresh unchanged U1 template parse,6c therefore remainsfalse. ActionStop reads Action18 validated resource→10 ActionTemplate→6c; false skips Action218 virtual98 entirely. Selected14230U1 optional stop callback isexcluded by its guard, withoutclassifying the potential218 object.',scope='This closes optional callback only. Action60 functors, nativeSkillend event22b/raw18 and their observers still execute under their independent gates; no blanket naturalstop/no-recovery claim.'),emulation=dict(targetCalls=0,originalConstructors=3,originalReset=1,originalReaderBranches=len(fixtures)+1,prepared=['Constructor instrumentation and reset empty-container/string cleanup are inert endpoints.','Rawreader memcpyPLT performs exact bytescopy; pointer/length/offset update are original native instructions.','Fixtures stop at inline/reference branch destinations; ordinary field-deserializer and reference binding internals are not simulated. Reference1 counterfactual is not authoredU1.']),limits=['Fresh/reused reset default and unchanged source parse required; external template mutation/references/provider overrides not admitted.','No whole resource parser execution or current nativeU1 template snapshot. Setter audit bounded to retained base parser body and its selected inline paths, not universalabsenceofwriters.','No Game or frozen artifacts edited.'])
out=ROOT/'public/reference/native-combat/angela-r-stop-callback-flag.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()),len(fixtures))
