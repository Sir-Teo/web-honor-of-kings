"""Retain a conditional authored operation→installed native sphere route.

This intentionally exports no selected actor radius. Selected program invocation
and the source of its arguments remain separate admission boundaries.
"""
import hashlib
import json
import struct
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
CAP = REF/'android-runtime/field-offsets'
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def main():
    captures = []
    names = ['collision-operation-create-sphere-descriptor-extended','collision-operation-create-sphere-150-pointer',
             'collision-operation-create-sphere-150-code','collision-create-sphere-150-actual-pointer','collision-create-sphere-150-actual-body',
             'collision-sphere-op-constructor-functor-pointer','collision-sphere-op-constructor-functor-body',
             'collision-create-sphere-operation-vtable','collision-sphere-op-execution-pointer','collision-sphere-op-execution-body',
             'collision-sphere-op-shape-helper-pointer','collision-sphere-op-shape-helper-body',
             'collision-sphere-owner-v78-pointer','collision-sphere-owner-v78','collision-sphere-owner-v78-actual-pointer','collision-sphere-owner-v78-actual',
             'collision-sphere-owner-property-setter-pointer','collision-sphere-owner-property-setter-body',
             'collision-operation-set-collision-descriptor-extended','collision-set-collision-150-actual-pointer','collision-set-collision-150-actual-body',
             'collision-set-op-constructor-functor','collision-set-op-vtable','collision-set-op-execution-pointer','collision-set-op-execution-body',
             'collision-set-op-center-global-pointer','collision-set-op-center-data-pointer','collision-set-op-center-data']
    for name in names:
        path = CAP/(name+'.bin')
        receipt = path.with_suffix('.bin.json')
        record = json.loads(receipt.read_text())
        assert len(path.read_bytes()) == record['length'] and sha(path) == record['sha256']
        captures.append({'name':name,'address':record['address'],'length':record['length'],'sha256':sha(path),'receiptSha256':sha(receipt)})
    bias = 0x72faec6000
    def pointer(name):
        return struct.unpack('<Q',(CAP/(name+'.bin')).read_bytes())[0]-bias
    assert pointer('collision-create-sphere-150-actual-pointer') == 0x22283c4
    assert pointer('collision-sphere-op-constructor-functor-pointer') == 0x2228690
    assert pointer('collision-sphere-op-execution-pointer') == 0x2228440
    assert pointer('collision-sphere-op-shape-helper-pointer') == 0x22db67c
    assert pointer('collision-sphere-owner-v78-actual-pointer') == 0x3885330
    assert pointer('collision-sphere-owner-property-setter-pointer') == 0x370ccd4
    assert pointer('collision-set-op-execution-pointer') == 0x32c5514
    set_vtable = (CAP/'collision-set-op-vtable.bin').read_bytes()
    assert struct.unpack_from('<Q',set_vtable,0x100)[0]-bias == 0x32c57c4
    assert pointer('collision-set-op-constructor-functor') == 0x32c5484
    assert struct.unpack('<4i',(CAP/'collision-set-op-center-data.bin').read_bytes())[:3] == (0,0,0)
    vtable = (CAP/'collision-create-sphere-operation-vtable.bin').read_bytes()
    assert struct.unpack_from('<Q',vtable,0x70)[0]-bias == 0x22285a8
    functor = (CAP/'collision-sphere-op-constructor-functor-body.bin').read_bytes()
    assert struct.unpack_from('<I',functor)[0] == 0x17ffffc9 # B22285b4 from2228690
    descriptor = (CAP/'collision-operation-create-sphere-descriptor-extended.bin').read_bytes()
    assert struct.unpack_from('<Q',descriptor,0x150)[0]-bias == 0x22283e4
    assert struct.unpack_from('<Q',descriptor,0x160)[0] == 0
    geometry = ROOT/'public/reference/native-combat/collision-geometry-policy.json'
    route = ROOT/'public/reference/native-combat/collision-resource-route.json'
    g = json.loads(geometry.read_text())
    out = {'schemaVersion':1,'apkSha256':g['apkSha256'],'sourceVersion':'Official Android APK12.1.1.6 retained source; passive code/pointer receipts from documented process lifetime',
           'authority':'Exact registered operation descriptor, actual allocation/constructor/vtable pointers, ARM64 field stores and entity property setter. No target calls or active battle observation.',
           'selectedActorGeometryAdmitted':False,
           'operation':{'name':'CreateCollisionSphere','descriptor':'0x7373c38950',
                        'allocation':'Descriptor+150→22283e4→actual4a42690→22283c4. Allocates40bytes and passes constructor functor49fda10. Descriptor+160 isNULL; that pooled-constructor slot does not apply to this operation.',
                        'constructor':'Functor49fda10→2228690 branches to22285b4; constructor installs vtable4574490 at222861c..28.',
                        'execution':'vtable+70→22285a8→actual4a426b0→2228440; not adjacent trampoline fall-through.',
                        'inputs':{'centerFieldsRaw':[20,24,28],'radiusFieldRaw':32,'unitsQualification':'These are private raw integer operation fields. No selected program argument source, authored unit name or selected actor scaling is inferred from their offsets.'},
                        'writes':'222846c..90 copies center fromoperation+14/+1c toSphere+38/+40 and marksdirty;2228498..ac writesoperation+20 directly toSphere+84 and marksdirty. No diameter division in this operation.',
                        'continuation':'Then optionally invokes shapevirtual1e8 based on a context predicate, sets shapevirtualb8(true), and calls update4b505f8. Later source/runtime geometry modifiers remain possible.'},
           'alternativeOperation':{'name':'SetCollision','descriptor':'0x7373b26290','allocation':'Descriptor+150→32c53f8→actual32c53b8; constructor functor4a0dbe0→32c5484 installs481e108.','execution':'vtable481e108+100→32c57c4→actual4b09e68→32c5514.','actorInput':'Resolves parameter-array entry3 through bound runtime value virtual28 or literal-storage+30 when its bindingIndex==-1; the resulting actor reference supplies ActorRoot+2f0 at32c55b4..cc.','radiusInput':'Resolves parameter-array entry2 in the same runtime-or-literal manner;32c5690 loads its integer and32c5698 stores it directly toSphere+84. Selected parameter values and their producing program remain unknown.','centerInput':'32c55d0..5600 reads XYZ through global49b0038 and writesSphere+38/+40, then marksdirty. Passive retained global value is(0,0,0); fourth packetword1000 is not used by these center stores. This observation alone does not prove global immutability.','continuation':'Requests shapeType2 from22db67c, then enables/updates it. Further event8 and component callbacks follow; their complete geometry lifecycle remains separate.','qualification':'This is a separate authored/runtime operation route. It does not load ActorInfo collision fields at this call and is not proved to be the selected ordinary actor route.'},
           'shapeResolution':{'helperSlot':'0x4a4b988','actualBody':'0x22db67c','requestedShapeType':2,
                              'existingShape':'Reads direct Physics::Entity collision handle+68 whenmode+60 is0, otherwise uses indexed container+80. Valid contained shapevirtuala0 must return requestedtype2; then it returns a retained handle.',
                              'newShape':'For missing/invalid/wrong-type current handle, calls exact VCollisionSphere factory4b6cca8→39cab14, then invokes spherevirtual78 with incoming entity handle.',
                              'qualification':'This helper proves reuse/replacement semantics when called. It does not identify the selected ordinary hero/minion input program.'},
           'installation':{'ownerBinding':'Spherevirtual78→3885518→actual4b50648→3885330.',
                           'propertySetter':'3885370 passesentity+60 and its own reference handle to4b3b640→370ccd4.',
                           'directMode':'Whenproperty.mode!=1,370cd4c..dac stores the shape reference atproperty+8/+10/+18, corresponding toEntity+68/+70/+78, with reference validation/retention.',
                           'indexedMode':'Whenproperty.mode==1, it validates/initializes the indexed source, then updates its selected handle or delegates to4bb95f0. It is not replaced by a direct-mode assumption.',
                           'backReference':'38853c0..5444 also stores the incoming entity reference inshape+18/+20/+28. Shape flag policies follow; they are not relabelled as a selected actor radius multiplier.'},
           'relatedLedgers':[{'path':'/reference/native-combat/collision-geometry-policy.json','sha256':sha(geometry)},
                             {'path':'/reference/native-combat/collision-resource-route.json','sha256':sha(route)}],
           'captures':captures,
           'limits':['Selected BattlePVP_16/ordinary actor event receiver and authored operation invocation remain unbound. Initial static-path captures were at the legal gate with null GameRoot; later tutorial instance observations are retained separately in tutorial-collision-snapshot.json.',
                     'No selected ActorInfo XML field→operation argument, HeroCfg field→operation argument or other selected geometry config is proved.',
                     'This conditional route does not admit XML size.x as selected installed radius, and does not establish search/commit/hit reach.',
                     'Source default sphere fields500 and raw operation inputs are not selected actor values.',
                     'Code/meta identity against retained APK.6 is established elsewhere. Live assets had auto-patch.7; passive source receipts do not imply an unpatched active battle.']}
    destination = ROOT/'public/reference/native-combat/collision-shape-operation.json'
    destination.write_text(json.dumps(out,indent=2)+'\n')
    print('Validated authored sphere operation→entity handle installation; selected actor invocation/arguments remain unbound')
if __name__ == '__main__':
    main()
