#!/usr/bin/env python3
"""Bind the typed owner constructor default to original lane update admission."""
from pathlib import Path
from functools import partial
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path[:0]=[str(ROOT/'tools/extraction'),str(REF/'recovered')]
from angela_death_static import read,cs,p as binary
from native_source_thunk import source_relocations,ELF
from native_minion_period_fixture import initialize,CODE,LITERALS
from native_minion_bt_clock_fixture import fixture,CODE as CLOCK_CODE
sha=lambda data:hashlib.sha256(data).hexdigest()
assert sha(binary.read_bytes())=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
folder=ROOT/'public/reference/native-minion-behavior';behavior=json.loads((folder/'profile.json').read_bytes());sessions=[]
def add(key='166001:1',actor_id=31,frames=None,**settings):
 period=settings.get('reuse_override');period=2 if period is None else period
 if frames is None:frames=[dict(frame=i)for i in range(1,33)]
 f=fixture(bytes.fromhex(behavior['actors'][key]['sourceRowBytesHex']),actor_id,frames,outer_period=period,root_initializer=partial(initialize,**settings));f['unitKey']=key
 state=f['initial'].copy();force=False
 for spec,step in zip(frames,f['steps']):
  force=spec.get('force',force);enabled=not spec.get('disabled',False)and spec.get('enabled',True)
  total=(actor_id+spec['frame'])&0xffffffff;selected=(total%period if period else total)==0
  tree=enabled and spec.get('valid',True)and(force or selected)
  assert step['treeCalls']==int(tree)and step['postCalls']==int(enabled)
  expected=[]
  if tree:
   admitted=((state['currentD8']-state['lastE4'])&0xffffffff)>=3
   if admitted:state['admitted105']=True
   expected.append(dict(period=3,result=admitted,state=state.copy()));state['currentD8']=(state['currentD8']+1)&0xffffffff
  assert step['gates']==expected
  if enabled:
   if state['admitted105']:state['lastE4']=state['currentD8'];state['admitted105']=False
   force=False
  assert step['after']==state and step['forceAfter']==force
 sessions.append(f)
for i,key in enumerate(behavior['actors']):add(key,actor_id=31+i)
for index in range(4):
 for root315 in [False,True]:
  for mode in [0,1,2,4]:add(type_index=index,root315=root315,mode=mode)
for root315 in [False,True]:
 for override in [0,1,3,7,0xffffffff]:add(type_index=2,root315=root315,reuse_override=override,frames=[dict(frame=i)for i in [0,0xffffffe0,0xffffffe1,0xffffffe2,0xffffffff,1,2,3,4,5]])
add(frames=[dict(frame=1,force=True),dict(frame=2),dict(frame=3,disabled=True,force=True),dict(frame=4,enabled=False),dict(frame=5,valid=False),dict(frame=6),dict(frame=7)])
relocs=source_relocations();cells=[0x49afff0,0x4b83a58,0x4b83a68,0x4b83a88,0x4b83a98,0x4b6c9c8,0x4bb7558,0x49fce90,0x4a20880,0x4bb75a0,0x4a58680,0x4bfbcf0]
assert relocs[0x4b6c9c8][1]==0x39c60a8 and relocs[0x49fce90][1]==0x3dcbbc8 and relocs[0x4a20880][1]==0x2b907e0
code=[]
for a,n in CODE+CLOCK_CODE+[(0x3dcba30,0x9c),(0x2d0b860,0xc0),(0x3544390,0x48)]:
 raw=read(a,n);code.append(dict(rva=hex(a),length=n,bytesHex=raw.hex(),sha256=sha(raw),instructions=[dict(rva=hex(i.address),op=i.mnemonic,args=i.op_str)for i in cs.disasm(raw,a)]))
paths=[folder/'profile.json',folder/'bt-clock.json',ROOT/'public/reference/native-combat/frame-synchr-schedule.json',ROOT/'public/reference/native-combat/frame-synchr-outer.json']
proof=dict(schemaVersion=1,binarySha256=sha(binary.read_bytes()),relocationImageSha256=sha(ELF.read_bytes()),authority='Original typed root358 binding prefixes, allocator, parent/period constructors and config init compose with original lane ObjAgent update, BaseAgent step, gate and post under declared producers. Constructor default, not a current native configuration capture.',
 dependencies=[dict(url='/'+str(p.relative_to(ROOT/'public')),sha256=sha(p.read_bytes()))for p in paths],dispatch={hex(c):hex(relocs[c][1])for c in cells},
 defaultPeriodRaw=2,selectedPeriodOffset=32,ownerFieldOffset=0x358,inlineConfigOffset=0x46c,code=code,literals=[dict(rva=hex(a),bytesHex=read(a,n).hex(),sha256=sha(read(a,n)))for a,n in LITERALS],
 fixtures=sessions,contract=dict(binding='Original3a97754 selects root315-specific prefix3a97840 or3a97f50. Original39c60a8 indexes owner268 using the prepared metadata index, allocates7b8, invokes49fce90→3dcbbc8 through1f6beec, stores the generation handle, and the root prefix copies it into358. Owner is explicitly prepared as the canonical global root.',
  default='Parent3dcbbc8 initializes inline46c through4a20880→2b907e0. Full original period constructor loads source numeric literals; word20 is2. Original3dcc1c0 config-init body executes with declared dictionary/service producers. Reused typed objects skip construction and preserve an explicit caller override.',
  admission='All31 selected row inputs select period20 in original2d1acd4. The same machine runs their constructor/binding first, then actual actor-ID/frame modulo selection and original D8/gate/post. Frame counter3544390 increments5c before the following logic/micro consumers; existing full counter fixtures independently cover that stage.',
  boundaries='Root initialization stops immediately after its config-init call, at3a97900 or3a98024. This is not a full world bootstrap. Typed metadata index, pool allocation/new flag, zeroed allocation, registration and unrelated member/dictionary/config services are prepared. Config37/c98 and table8d7/65 are empty; no network/settings or initialized class-name parsing is claimed.'),
 limits=['The period2 value is the fresh constructor default; current native overrides and exact birth/resource activation remain unobserved. Reuse tests explicitly retain nondefault values.','The canonical-root identity, metadata index, pool lifetime and service outcomes are fixture admissions. Complete native world creation/registry installation is not replayed.','Only root-binding prefixes run; unrelated later root initialization is not executed.','No full tree runs in these native sessions: virtual78 calls the original gate at declared visits. Game separately supplies its compiled normal Attack_Path.','Forced updates are caller inputs. Source2d0b860 takes an explicit bool and stores107; no force-at-birth default is inferred.','Source file bytes for the type-name literal10dfae8 are not treated as an initialized type name.'])
out=folder/'update-defaults.json';data=(json.dumps(proof,indent=2)+'\n').encode();changed=not out.exists()or out.read_bytes()!=data
if changed:out.write_bytes(data)
print(json.dumps(dict(sessions=len(sessions),updates=sum(len(f['steps'])for f in sessions),sha256=sha(data),bytes=len(data),written=int(changed))))
