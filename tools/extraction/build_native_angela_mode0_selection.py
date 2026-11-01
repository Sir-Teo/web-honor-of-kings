"""Original mode0 selector with the actual S1/S2 budgets1/32; offline only."""
from pathlib import Path
import ast,hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data,dis
sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(path):return dict(path=path,sha256=sha((ROOT/path).read_bytes()))
oldPath='public/reference/native-combat/hou-yi-s1-extra-query.json';raw=(ROOT/oldPath).read_bytes();assert sha(raw)=='8ea38cb0f01319aae47f1a0c2b1119fb2d5e70be0e52d186cde71afde1cff221';old=json.loads(raw)
jump=bytes.fromhex(old['selectionJump']['hex']);assert jump==bytes.fromhex('001013161d20232b364048')
builder='tools/extraction/build_native_hou_yi_s1_extra_query.py';text=(ROOT/builder).read_text();node=next(n for n in ast.parse(text).body if isinstance(n,ast.FunctionDef)and n.name=='selection_fixture')
source=ast.get_source_segment(text,node);assert 'W(budget,2)'in source;source=source.replace('W(budget,2)','W(budget,BUDGET)')
ns=globals().copy();ns['read']=data;exec(source,ns);fixture=ns['selection_fixture']
cases=[(b,n,s)for b in [1,32]for n,s in [(0,0),(1,0),(2,0),(31,30),(32,31),(33,0),(33,32),(65,0),(65,64),(65535,65534)]]
fixtures=[]
for budget,count,start in cases:
 ns['BUDGET']=budget;f=fixture(count,start);f['budget']=budget;fixtures.append(f)
 expected=list(range(count))if count<=budget else[(start+i)%count for i in range(budget)]
 assert f['selectedIndices']==expected and f['randomRangeCalls']==([]if count<=budget else[count])
auxPath='public/reference/native-combat/angela-auxiliary-mark.json';aux=json.loads((ROOT/auxPath).read_bytes())
s1=[r for r in aux['producerAssociations']if '/s1b'in r['logicalPath'].lower()];assert len(s1)==5
for r in s1:
 props={p['name']:p['value']for p in r['track']['events'][0]['properties']}
 assert props['TargetSkillCombine_1']==142100 and props['TargetSkillCombine_2']==142101 and props['TriggerActorCount']==1
 assert 'SelectMode'not in props
s2Path='public/reference/native-combat/angela-s2-collision-policy.json';s2=json.loads((ROOT/s2Path).read_bytes());tracks=[t for t in s2['source']['tracks']if t['index']in[17,18]]
assert len(tracks)==2
for t in tracks:
 props={p['name']:p['value']for p in t['events'][0]['properties']};assert props['TriggerActorCount']==32 and 'SelectMode'not in props
ranges=[('Complete mode dispatcher',0x37a0330,0x184),('Complete mode0 random/cyclic selection',0x37a080c,0x8c),('Complete selected all-copy path',0x37a0fb4,0x5c),('Source omitted SelectMode initializer',0x3512bf0,0x28)]
code=[dict(label=l,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for l,a,n in ranges]
for c in code:
 prior=next(r for r in old['code']if r['rva']==c['rva']);assert bytes.fromhex(prior['bytesHex']).startswith(bytes.fromhex(c['bytesHex']))
doc=dict(schemaVersion=1,scope='Prepared original shared mode0 candidate selection for Angela S1 budget1 and S2 budget32; source vectors/RNG state and accepted effect dispatch remain external.',
 dependencies=[bind(oldPath),bind(auxPath),bind(s2Path),bind(builder)],generator=bind('tools/extraction/build_native_angela_mode0_selection.py'),source=dict(s1AuxiliaryTracks=s1,s2PoolTracks=tracks),
 selectionJump=old['selectionJump'],code=code,fixtures=fixtures,
 findings=['Omitted SelectMode is constructor0. Positive budgets1/32 use the same source mode0 dispatcher when candidate count exceeds budget.',
  'If count<=budget, all-copy preserves supplied input order and does not request RNG. Otherwise RNG receives full candidate count; the selected ordinary uint16 domain appends budget consecutive indices from the supplied starting index, wrapping.',
  'Selection budget bounds selected records, not accepted HP hits. Per-target repeat/count gates and effect failure do not authorize automatic replacement candidates.'],
 contract=dict(engine='Host Unicorn original ARM64; no native process or target calls',actual='Complete37a0330 dispatcher,37a080c mode0 and37a0fb4 all-copy bodies',
  prepared='Initialized guarded jump bytes from immutable prior proof; supplied vector/count/positive budget; RNG range result and append-recording endpoints; ordinary count<=65535 and budget1/32.'),
 limits=['Candidate enumeration, geometry/filter placement and source vector identity are not recovered by selector fixtures.',
  'Native RNG state/algorithm is not reconstructed. Browser RNG must remain a named policy, never an observed native sample.',
  'Whole component worker, target filters, accepted dispatch and manager/child scheduling remain separate source contracts.',
  'S1 source associates secondary142101 with one accepted component, not an independent auxiliary query. S2 tracks17/18 retain separate clocks/histories.'])
out=ROOT/'public/reference/native-combat/angela-mode0-selection.json';out.write_text(json.dumps(doc,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
