"""Retain source global-event inline-array bounds before any current observer traversal."""
import json
from build_native_hou_yi_s2_slow import ROOT,data,sha,lib,manifest
from native_source_thunk import source_relocations
from native_global_event_storage_fixture import fixture,RANGES

bindings=[(0x49f8e90,0x3919a04),(0x4a58680,0x2399cf0),(0x4b5b630,0x3931204),(0x4b5b660,0x3931570)]
for cell,target in bindings:assert source_relocations()[cell]==(1027,target)
fs=[fixture(base,fill)for base,fill in [(0x10000000,0),(0x12000000,0xa5)]]
assert all(f['count']==616 and f['arrayOffset']==72 and f['constructedRecords']==616 and f['vtableRva']=='0x48ff7f8' for f in fs)
proof=dict(schemaVersion=1,authority='Retained original ARM64 derived/base/record constructors, packed-pointer wrapper and storage setter, with a declared nonmutating registration observer. Offline only.',
 sourceVersion='Official Android12.1.1.6/revision5193994',
 sourceBinary=dict(path=str(lib),sha256=manifest['derivedSha256'],binding='Source reader authenticates the retained executable carrier before reading file-backed PT_LOAD bytes.'),
 source=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())for a,n in RANGES+[(0x3931570,0xa0),(0x3931610,0x98),(0x3932954,0x14)]],
 bindings=[dict(cellRva=hex(c),sourceTargetRva=hex(t),relocationType=1027)for c,t in bindings],
 fixtures=fs,fixtureProgram=dict(path='tools/extraction/native_global_event_storage_fixture.py',sha256=sha((ROOT/'tools/extraction/native_global_event_storage_fixture.py').read_bytes())),
 findings=['Derived3931b60 installs addresspoint48ff7f8 and constructs616 inline72-byte records startingthis+48.',
   'It calls original storage setter3931204 with data=this+48 and count616, stored at manager28 and40 respectively.',
   'Notify3931570 indexes data+signedEventID*72 without a bounds check. Clear3931610 separately loops signedmanager40 with the same72 stride.',
   'Common Action start notification3932954 selects event489, within the declared616-record derived profile.',
   'This does not establish that current root3e8 selects this derived constructor or that current event489 observers are empty/nonmutating.'],
 contract=dict(targetCalls=0,actualWholeDerivedConstructor=True,actualWholeBaseConstructor=True,actualWholeRecordConstructor=True,
   actualPackedPointerInitializer=True,actualStorageSetter=True,registrationObserverRecordsOnly=True,
   event489RecordOffset=72+489*72,inlineStorageEndExclusive=72+616*72,observerDispatchExecuted=False),
 limits=['The registration observer is replaced by an explicit nonmutating recorder; its real behavior and lifecycle remain external.',
   'A current capture must independently authenticate manager family, current data pointer and count before applying this bound.',
   'No observer array entries, callback behavior, Action start acceptance or normal camp availability are admitted by storage construction alone.',
   'Padding bytes and packed-pointer obfuscation metadata are not interpreted as additional array capacity.'])
out=ROOT/'public/reference/native-combat/global-event-storage.json'
out.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fs),count=616)))
