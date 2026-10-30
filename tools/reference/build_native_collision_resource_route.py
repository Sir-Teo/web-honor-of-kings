"""Validate managed resource callbacks and the exact native ActorInfo handle route.

No actor collision dimensions are admitted by this evidence: installing an asset
handle is separate from copying its collision fields into a selected shape.
"""
import hashlib
import json
import sqlite3
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
REC = REF / 'recovered'
CAP = REF / 'android-runtime/field-offsets'
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def main():
    meta_path = REC / 'global-metadata-o0.dat'
    meta = meta_path.read_bytes()
    so = struct.unpack_from('<I', meta, 24)[0]
    fo = struct.unpack_from('<I', meta, 96)[0]
    to = struct.unpack_from('<I', meta, 160)[0]
    def text(index):
        start = so + index
        return meta[start:meta.index(0, start)].decode()
    def fields(type_id, offsets_file):
        row = struct.unpack_from('<8I8i8H2I', meta, to + 88 * type_id)
        offsets = struct.unpack('<' + 'i' * row[18], offsets_file.read_bytes())
        return {'typeId': type_id, 'name': text(row[0]), 'registeredOffsetsSha256': sha(offsets_file),
                'fields': {text(struct.unpack_from('<I', meta, fo + i * 12)[0]): offsets[i-row[8]]
                           for i in range(row[8], row[8]+row[18])}}
    actor = fields(34903, CAP / '34903-offsets.bin')
    packet = fields(29533, CAP / 'collision-managed-29533-offsets.bin')
    linker = fields(42107, CAP / 'collision-managed-42107-offsets.bin')
    assert [actor['fields'][k] for k in ['collisionType','iCollisionCenter','iCollisionSize']] == [192,208,220]
    assert [packet['fields'][k] for k in ['collisionType','iCollisionCenter','iCollisionSize']] == [204,208,220]
    assert linker['fields']['charInfo'] == 1256
    db = sqlite3.connect(REC / 'native-method-map-expanded.sqlite')
    method_rows = []
    for rva, owner, name in [(0x6849778,'ActorLinker','LoadActorInfo'),(0x684e870,'ActorLinker','CreateDebugCollision'),
                             (0x5784360,'ActorInfoParser','DeserializeLogicActorInfo'),
                             (0x4df8964,'SGW','AsyncPreloadActorInfo'),(0x4e04ab0,'SGW','PreloadActorInfo')]:
        row = db.execute('select type_name,name,method_index,token,parameter_count from methods where rva=?',(rva,)).fetchone()
        assert row and row[:2] == (owner,name)
        method_rows.append({'rva':hex(rva),'type':owner,'name':name,'metadataMethodIndex':row[2],'token':hex(row[3]),'parameterCount':row[4]})
    db.close()
    captures = []
    names = ['collision-preload-16-244-dispatch','collision-preload-16-244-stub','collision-preload-16-244-slot',
             'collision-preload-16-244-body','collision-async244-preload-pointer','collision-async244-preload-body',
             'collision-async244-preload-actual-pointer','collision-async244-preload-actual-body',
             'collision-actorinfo-path-handle-load-pointer','collision-actorinfo-path-handle-load-body',
             'collision-actorroot-create-init-pointer','collision-actorroot-create-init-body',
             'collision-actorroot-pre-init-pointer','collision-actorroot-pre-init-body',
             'collision-actorroot-init-components-pointer','collision-actorroot-init-components-body',
             'collision-dispatch-op654-stride16','collision-dispatch-op307-stride16',
             'collision-managed-29533-offsets','collision-managed-42107-offsets',
             'collision-owner-allocator-pointer','collision-owner-allocator','collision-owner-actual-ctor-pointer','collision-owner-actual-ctor',
             'collision-owner-class-getter-pointer','collision-owner-class-getter','collision-owner-class-getter-actual-pointer','collision-owner-class-getter-actual',
             'collision-owner-descriptor-pointer','collision-owner-descriptor','collision-component-event-dispatch-pointer','collision-component-event-dispatch-body']
    for name in names:
        p = CAP / (name+'.bin')
        receipt = p.with_suffix('.bin.json')
        r = json.loads(receipt.read_text())
        assert len(p.read_bytes()) == r['length'] and sha(p) == r['sha256']
        captures.append({'name':name,'address':r['address'],'length':r['length'],'sha256':sha(p),'receiptSha256':sha(receipt)})
    bias = 0x72faec6000
    def pointer(name):
        return struct.unpack('<Q',(CAP/(name+'.bin')).read_bytes())[0] - bias
    assert pointer('collision-dispatch-op654-stride16') == 0x3f15bb0
    assert pointer('collision-dispatch-op307-stride16') == 0x3ee5f28
    assert pointer('collision-preload-16-244-dispatch') == 0x3ed0598
    assert pointer('collision-preload-16-244-slot') == 0x3ed04d4
    assert pointer('collision-async244-preload-pointer') == 0x3f26204
    assert pointer('collision-async244-preload-actual-pointer') == 0x3f3aa2c
    assert pointer('collision-actorinfo-path-handle-load-pointer') == 0x35164f0
    assert pointer('collision-actorroot-create-init-pointer') == 0x38761c0
    analyses = []
    for name in ['collision-managed-resource-callbacks.json','collision-managed-spawn-parser.json','collision-managed-sgw-preload.json',
                 'collision-preload-244-body-correct.json','collision-async244-preload-actual-body.json',
                 'collision-actorinfo-path-handle-load.json','collision-typed-loader-consumers.json',
                 'collision-actorroot-create-init.json','collision-actorroot-init-components.json']:
        p = REC / name
        analyses.append({'file':name,'sha256':sha(p)})
    methods = json.loads((REC/'collision-managed-resource-callbacks.json').read_text())['methods']
    debug = next(m for m in methods if m['rva']=='0x684e870')
    assert debug['assembly'] == ['684e870: ret ']
    out = {'schemaVersion':1,'authority':'Retained APK.6 metadata, registered field/method joins, shipped ARM64 and passive pointer/code reads. No game instance creation or target calls.',
           'sourceMetadataSha256':sha(meta_path),'sourceLibraries':[{'file':'libil2cpp-valid.so','sha256':sha(REC/'libil2cpp-valid.so')},{'file':'gamecore-live-executable/libGameCore-live-code.so','sha256':sha(REC/'gamecore-live-executable/libGameCore-live-code.so'),'passiveManifestSha256':sha(REC/'gamecore-live-executable/manifest.json')}],'managedFields':[{'typeId':a['typeId'],'name':a['name'],'registeredOffsetsSha256':a['registeredOffsetsSha256'],
                    'fields':{k:a['fields'][k] for k in (['charInfo'] if a is linker else ['collisionType','iCollisionCenter','iCollisionSize'])}} for a in [actor,packet,linker]],
           'managedMethods':method_rows,'displayObjectIdentity':{'actorField':'ActorRoot+0x2b0','class':'UnityObject','factorySlot':'0x4b6c218','actualAllocator':'0x39ba1cc','constructor':'0x2fa2afc','vtable':'0x476e468','classGetter':'vtable+18→2fa2910→actual2fa2904→global4c022e8→descriptor7373c12bd0','qualification':'This handle is a display/Unity object. It must not be relabelled as a gameplay collision component or template from the surrounding initialization method name.'},'eventBoundary':{'source':'388093c..960','eventId':4,'routingKey':'ActorRoot+30','dispatcher':'4baafc0→actual3cdd028','payload':'Four pointers: spawn argument, incomingx3, incomingx4, incomingx2 saved in that order at stack0..18. No shape/dimension field copy is made at this call.','dispatchRule':'Key selects an entry of stride24; recipientvirtual48 receives eventId and payload pointer. Selected recipient type/handler remains unbound.'},
           'route':[
               'SGW.AsyncPreloadActorInfo4df8964 writes opcode244 at4df89ec..8a04 and serializes the path. Its return is a preload result, not collision geometry.',
               'Native command table0x72ffc3a6b8 uses stride16. Entry244 is3ed0598; actual indirect slot4bc0c78 is3ed04d4. Body decodes one string via4a53c38, then invokes4bc4a08 and writes a boolean response.',
               '4bc4a08 points to trampoline3f26204; following its actual slot4bc5480 gives3f3aa2c. This converts the path and calls4b24920, positively read as35164f0.',
               '35164f0 gets path-keyed cache root+358+448. On a miss it calls4b24958 and inserts the returned reference handle. This route establishes the native asset handle, not its selected collision fields.',
               'Focused caller2243438 calls this exact loader at22434c4, obtains handle in stack80 and stores it into created actor object+b0 at22435dc..e4. It invokes4b4fe70 at22437d8; actual target38761c0 is read, not guessed by adjacency.',
               '38761c0 invokes pre-init4b50150→387b944, which constructs/installs Physics::Entity at+2f0; it then invokes4b50320→388059c for display/UnityObject initialization and event dispatch. The remaining field-to-selected-shape transfer has not been joined.'
           ],
           'rejectedOrQualifiedRoutes':[
               'ActorLinker.LoadActorInfo6849778 stores managed CActorInfo at registered charInfo+4e8. Focused SpawnActor/Prepare use charInfo animation flags; no collision packet is established by those reads.',
               'ActorLinker.CreateDebugCollision684e870 is exactly RET in the retained library. Its name does not establish construction.',
               'ActorInfoParser.DeserializeLogicActorInfo5784360 builds a CLogicActorInfo animation-information object; the inspected body does not copy collision fields.',
               'stCActorInfo contains collision fields, but its offsetc4 is IgnoreDistance, not collisionType. Candidate serializer references atc4 cannot identify CActorInfo collision consumption; packet-to-native selected shape use remains unbound.',
               'SGW.PreloadActorInfo uses opcode379 through an immediate-buffer route. The asynchronous command table entry379 is not admitted as its handler merely because the numeric opcode matches.'
           ],'captures':captures,'analysisInputs':analyses,
           'limits':['No selected ActorInfo collisionType/center/size assignment into SCollisionComponent or Physics::Entity collision handle is proved.',
                     'No installed radius, mode-wide actor shape selection, active battle instance, or attack reach is admitted by this asset-handle route.',
                     'Managed field offsets and native reflected offsets are separate layouts; do not substitute one for the other.',
                     'Current code/meta were verified against APK.6 elsewhere; live assets had auto-patch.7. Per-capture provenance does not imply an unpatched active battle.']}
    dest = ROOT/'public/reference/native-combat/collision-resource-route.json'
    dest.write_text(json.dumps(out,indent=2)+'\n')
    print('Validated managed layouts and async path→native ActorInfo→actor handle route; collision assignment remains unbound')
if __name__ == '__main__':
    main()
