"""Join bounded current wrapper/storage/cells with original empty489 dispatch."""
import json,struct
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
from native_global_event_489_fixture import wrapper_constructor,empty_dispatch,DISPATCH_RANGES,DISPATCH_CELLS

captures=[]
summaries=[]
for name in ['current-event-manager-489-header-1029-gm','current-event-notify-dispatch-cells-1029-gp']:
    folder=REF/'recovered/arthur-solo'/name
    s=json.loads((folder/'summary.json').read_text())
    assert s['stableUsedBytes'] and s['usedMappingsEqual'] and not s['changedRanges'] and not s['frameRunning48']
    files=[]
    for r in s['receipts']:
        p=folder/(r['name']+'.bin');b=p.read_bytes();assert len(b)==r['length'] and sha(b)==r['sha256']
        if not r['name'].endswith('-end'):assert b==(folder/(r['name']+'-end.bin')).read_bytes()
        files.append(dict(path=str(p),bytes=len(b),sha256=sha(b)))
    profile=s['eventManagerProfile'];assert profile['arrayEqualsThis48'] and profile['count40']==616
    assert profile['firstTargetRVA']=='0x39b1a68' and profile['firstTargetSourceEqual']
    header=(folder/'EventManager-event489-record-header.bin').read_bytes()
    assert header.hex()==profile['event489']['rawHex']
    captures.append(dict(summary=dict(path=str(folder/'summary.json'),sha256=sha((folder/'summary.json').read_bytes())),
        identity={k:s[k]for k in ['pid','root','host','hostGeneration','hero','frame5c','logical80']},
        wholeMapsEqual=s['mapsEqual'],usedMappingsEqual=s['usedMappingsEqual'],files=files,currentManager=profile))
    summaries.append(s)
assert captures[0]['identity']==captures[1]['identity']
gp=REF/'recovered/arthur-solo/current-event-notify-dispatch-cells-1029-gp'
bias=int(summaries[1]['bias'],16)
bindings=[]
for cell,(target,_) in zip(DISPATCH_CELLS,DISPATCH_RANGES):
    b=(gp/('EventNotify-installed-cell-'+hex(cell)+'.bin')).read_bytes()
    assert struct.unpack('<Q',b)[0]&0x00ffffffffffffff==bias+target
    bindings.append(dict(cellRva=hex(cell),currentTargetRva=hex(target),rawHex=b.hex()))
header=(gp/'EventManager-event489-record-header.bin').read_bytes()
constructor=wrapper_constructor();dispatch=empty_dispatch(header)
assert dispatch['calls']==[hex(a)for a,_ in DISPATCH_RANGES]
assert dispatch['writes']==[dict(offset=64,size=2,value=1),dict(offset=64,size=2,value=0)]
base=ROOT/'public/reference/native-combat/global-event-storage.json'
assert sha(base.read_bytes())=='cc9c5d25e1b92689fd2422d336c6461efc87906530939a9d4510ed37a27f0df6'
proof=dict(schemaVersion=1,authority='Sequential bounded paired current passive observations plus original offline wrapper construction and complete empty-event dispatch. No target event invocation.',
 sourceVersion='Official Android12.1.1.6/revision5193994 source; qualified patched practice runtime captures',
 dependency=dict(url='/reference/native-combat/global-event-storage.json',sha256=sha(base.read_bytes())),
 captures=captures,installedBindings=bindings,wrapperConstructorFixture=constructor,emptyDispatchFixture=dispatch,
 source=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())for a,n in [(0x39b1a24,0x30),(0x39b1a68,0x2c)]+DISPATCH_RANGES],
 fixtureProgram=dict(path='tools/extraction/native_global_event_489_fixture.py',sha256=sha((ROOT/'tools/extraction/native_global_event_489_fixture.py').read_bytes())),
 findings=['Current heap vptr first method39b1a68 is the source wrapper destructor whose normal path tails base3931c48. It is not the literal base vtable address.',
   'Original wrapper constructor39b1a24 calls616-record3931b60 before installing4900a30, whose first method is39b1a68. Current data=this+48/count616 independently match the inherited layout.',
   'Fresh current event489 record has null main/once pointers and zero counts/capacities/dispatch flags. Six installed dispatch cells match the original source bodies.',
   'Complete original Notify plus actual main/mask/once/cleanup functions on that exact header performs no callback and restores the header; depth40 writes1 then0.',
   'This closes the selected empty Start-notification boundary, not historical constructor execution or the entire born-action lifecycle.'],
 admission=dict(currentInheritedStorageLayout=True,currentEmpty489Record=True,currentSourceDispatchSelectors=True,
    wholeOriginalEmptyDispatch=True,nativeEventInvoked=False,normalCampBornLifecycleComplete=False),
 contract=dict(eventId=489,recordHeaderExact=True,initialDepth40=0,pendingMutationFlagsZero=True,
    noConcurrentObserverRegistration=True,dispatchProviders='All dispatch subroutines original; no callback recorder or stub is used because both lists are empty.',
    constructorRegistrationObserver='Separate original wrapper-construction fixture retains the prior explicit nonmutating recorder.'),
 limits=['Current captures are sequential paired observations at the same paused frame, not an atomic whole-session or historical-startup record.',
   'Unrelated whole-process mappings changed; only declared used mappings and used bytes are stable.',
   'The inherited current layout and destructor identity do not prove which historical constructor/factory executed or why the vtable lives in heap storage.',
   'Nonempty listener lists, nonzero initial depth/mutation flags, observer registration during dispatch and other events require separate behavior.',
   'No Action allocation/bind/start, native reset, call, hook, write or input occurred.'])
out=ROOT/'public/reference/native-combat/global-event489-empty.json'
out.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),observerCallbacks=0,installedCells=len(bindings))))
