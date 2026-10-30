"""Current typed recipient and original conditional numeric message12 rule."""
import json,struct
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
from native_jungle_prepare_state_fixture import fixture
captures=[]
for name,digest,ptdigest in [
 ('current-actor-message-receiver-1029-dv','864cf4b099f8a70bbd9b32e1da5a4ee100aac281d285199ab72854c7b6744a68','32b3be673c310999d69ff77986d5a8753be36beb1943aa38c6211b4f9b99a8e1'),
 ('current-actor-message-table-1029-dw','e4095355a3673ff24568e36bad65ccbfb7e12d5707f2a5ee5f324753a3875656','4582458739e7b59df380c37f343d2740c40ee9632889ce78b83baa710d985ff6'),
 ('current-actor-message-state-1029-dy','77b1853d510ea3a6ad1dd6b3c0adca607ba2d7f62b609ad87bd76c1fd5c0a3af','e0c1063f519f49204bbaeb58dcf5a8be7f95fa4461f2efda477ee5dde918239c')]:
 p=REF/'recovered/arthur-solo'/name;s=(p/'summary.json').read_bytes();pt=(p/'pt-load-addendum.json').read_bytes();assert sha(s)==digest and sha(pt)==ptdigest;j=json.loads(s)
 assert j['stableUsedBytes'] and j['usedMappingsEqual'] and j['selected']['originalSourceEqual']
 for r in j['receipts']:
  f=p/(r['name']+'.bin');assert f.is_file() and sha(f.read_bytes())==r['sha256'] and len(f.read_bytes())==r['length']
 captures.append(dict(directory=str(p),summarySha256=digest,ptLoadSha256=ptdigest,summary=j,ptLoad=json.loads(pt)))
assert captures[-1]['summary']['selected']['message12State']==dict(component='0x0',expectedGeneration=0,stopped='null component')
table=bytes.fromhex(captures[1]['summary']['selected']['messageTableHex']);assert len(table)==108
assert [0x3900f88+4*struct.unpack_from('<H',table,2*(n-1))[0]for n in[1,4,12]]==[0x3900f88,0x3901058,0x3901210]
fs=[fixture(*q)for q in[(1,3),(1,2),(0,2),(0,3),(1,3,False),(1,3,True,False),(2,2)]]
assert [(f['newState'],len(f['callbacks']))for f in fs]==[(2,1),(2,0),(3,1),(3,0),(3,0),(3,0),(3,1)]
ranges=[(0x391df78,0x24),(0x3cdd028,0x1e0),(0x3cdca64,0x58),(0x39174c4,0xb4),(0x3900f40,0x48),(0x3901210,0x14),(0x3902728,0x20),(0x3905d28,0x30),(0x2dcd2d4,0x30),(0x410fa80,0x28)]
proof=dict(schemaVersion=1,authority='Fresh guarded current hero recipient binding plus original conditional message12 numeric-state path; no jungle component/callback meaning claim.',captures=captures,messageTable=dict(rva='0x10fae60',bytesHex=table.hex(),sha256=sha(table)),source=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in ranges],fixtures=fs,facts=['Spawner creator391df78..df98 dispatches message12 byte1 through global49b0378 with THREE pointer loads before actual managerX0.','Current host low virtualObjectID1456 resolves selected recipient virtual48 to3900f40. Actual live jump table selects message12→3901210. This is historical hero169, not a jungle spawn observation.','3905d28 requires nonnull recipient+28 component with matchinggeneration+30.2dcd2d4 follows component+28 object; true lowbit requests state2, false only when currentstate2 requests3.','410fa80 stores statebyte9 and calls object virtual28(old,new) only if changed. Callback is a fixture recorder, not a live invocation.','DY actual selected componenthandle was null/gen0; reader stopped with no fallback actor or object traversal.'],limits=['Current hero null component cannot establish jungle component existence, type, alias, callback semantics or availability effect.','Actual nonmutating callback acceptance is prepared; reentrant callback/reset/teardown effects remain unclosed.','Message1 selects3900f88 but is not interpreted as visibility/hide from its name or producer flag.','No display-delay reveal timer, event44 consumer, born-program dispatch, full camp scheduler or scene match-clock origin admitted.','Passive vector bounds and recipientgeneration guard used by capture are deliberately stronger than native dispatcher. No rejected DU capture admitted.'])
out=ROOT/'public/reference/native-entities/jungle-prepare-state.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
