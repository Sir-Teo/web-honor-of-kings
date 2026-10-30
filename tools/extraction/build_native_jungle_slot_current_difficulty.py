"""Slot raw getter current-context lookup, distinct from static builder fallback."""
import json
from build_native_hou_yi_s2_slow import ROOT,data,sha
from native_jungle_slot_lookup_fixture import fixture
from native_source_thunk import source_relocations
fs=[fixture(currentDifficulty=d,present=p)for d,p in [(1,True),(5,True),(5,False),(0,False),(-1,False)]]
for f in fs:assert len(f['lookupKeys'])==1 and f['levelReferenceCount']==5
r=source_relocations();ranges=[(0x2a1cd10,0x70),(0x37951a8,0xb4),(0x379513c,0x6c),(0x36a53d0,8)]
p=dict(schemaVersion=1,authority='Whole original descriptor/current-context raw getters with prepared raw table lookup; no actual selected provider/type/current monster claim.',fixtures=fs,code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)))for a,n in ranges],slots=[dict(rva=hex(a),originalTargetRva=hex(r[a][1]))for a in [0x4b42968,0x4b42960,0x4b370f8,0x4bd6488]],contract=dict(currentDifficulty='37951a8 loads source context4C through36a53d0, always passes it to379513c; zero rereads context without falling back1.',actorMetaDifficulty='Not read by this descriptor/getter route.',key='uint64((uint32(cfgId)<<32)+int32(currentDifficulty)); ADD signed extended, not bitwise OR.',missing='One prepared table lookup; null produces zero descriptor, no retry1.',contrast='Static builder2a1c060+wrapper3795274 uses ActorMeta byte2C and explicit missing-row retry1. It must not substitute for this slot path.'),limits=['Actual original ActorType/provider selection into2a1cd10 and actual current context remain providers.','Raw table4bd6488 lookup is recorded/prepared; table access/overrides/default source row selection are not executed here.','No context installation, event clock or AGE activation is inferred from a descriptor.'])
o=ROOT/'public/reference/native-entities/jungle-slot-current-difficulty.json';o.write_text(json.dumps(p,indent=2)+'\n');d=sha(o.read_bytes());print(d)
(ROOT/'src/native-jungle-slot-current-difficulty-profile.ts').write_text('export const NATIVE_JUNGLE_SLOT_CURRENT_DIFFICULTY_SOURCE = '+json.dumps(dict(url='/reference/native-entities/jungle-slot-current-difficulty.json',sha256=d))+' as const;\n')
