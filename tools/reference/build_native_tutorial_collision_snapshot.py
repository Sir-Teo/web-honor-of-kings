"""Validate retained passive tutorial collision observations; never reads a process.

The separate capture scripts use bounded procfs reads. This generator verifies
receipts, class identities, reference generations and the named host-actor route.
"""
import hashlib
import json
import struct
import xml.etree.ElementTree as ET
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
REF = Path('/Users/teodev/Developer/hok-reference')
REC = REF/'recovered'
CAP = REF/'android-runtime/field-offsets'
MASK = 0x00ffffffffffffff
BIAS = 0x72faec6000

def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
    captures = {}
    def capture(name):
        p = CAP/(name+'.bin')
        rpath = p.with_suffix('.bin.json')
        receipt = json.loads(rpath.read_text())
        b = p.read_bytes()
        assert len(b) == receipt['length'] and sha(p) == receipt['sha256']
        assert receipt['pid'] == 3236 and receipt['package'] == 'com.levelinfinite.sgameGlobal.midaspay'
        captures[name] = {'name':name,'address':receipt['address'],'length':len(b),'timeUtc':receipt['timeUtc'],
                          'sha256':sha(p),'receiptSha256':sha(rpath)}
        return b
    root_header = capture('tutorial-collision-root-header')
    assert struct.unpack_from('<Q',root_header,0)[0] & MASK == 0x718ec47000
    subsystems_path = REC/'tutorial-collision-root-subsystem-types.json'
    subsystems = json.loads(subsystems_path.read_text())
    for r in subsystems['reads']:
        capture(r['name'])
    typed = {int(r['fieldOffset'],16):r for r in subsystems['types']}
    assert typed[0x388]['name']=='CActorManager' and typed[0x3d0]['name']=='CPlayerCenter'
    assert struct.unpack_from('<Q',root_header,0x388)[0]&MASK == int(typed[0x388]['pointer'],16)
    manager = capture('tutorial-collision-actual-actor-manager')
    capacity,count = struct.unpack_from('<II',manager,0x48)
    assert 0<count<=capacity<=128
    backing = capture('tutorial-collision-actor-map-backing')
    actor_rows = json.loads((REC/'tutorial-collision-actor-headers.json').read_text())['actors']
    assert len(actor_rows)==count==35
    for row in actor_rows:
        h = capture('tutorial-collision-actor-'+str(row['index'])+'-header')
        raw,gen = struct.unpack_from('<QI',backing,row['index']*24)
        assert raw==int(row['rawPointer'],16) and gen==row['generation']==struct.unpack_from('<I',h,12)[0]
    identities_path = REC/'tutorial-collision-identities.json'
    identities = json.loads(identities_path.read_text())
    for r in identities['reads']:
        capture(r['name'])
    identity_by_vtable = {int(r['vtable'],16):r for r in identities['identities']}
    expected = {'actor':'ActorRoot','entity':'Physics::Entity','shape':'VCollisionSphere','actorinfo':'CActorInfo'}
    hero_sources = json.loads((ROOT/'public/reference/native-actorinfo/hero-actorinfo.json').read_text())
    actors = []
    for hero_id in [169,142]:
        p = REC/('tutorial-installed-collision-values.json' if hero_id==169 else 'tutorial-installed-collision-142-values.json')
        d = json.loads(p.read_text())
        for r in d['reads']:
            capture(r['name'])
        v = d['values']
        a = capture('tutorial-collision-hero'+str(hero_id)+'-actor')
        assert struct.unpack_from('<I',a,0x50)[0]==v['actor']['cfgId']==hero_id
        assert struct.unpack_from('<I',a,0x58)[0]==0
        for obj,offset in [('entity',0x2f0),('actorinfo',0xb0)]:
            raw,gen = struct.unpack_from('<QI',a,offset)
            b = capture('tutorial-collision-hero'+str(hero_id)+'-'+obj)
            assert raw==int(v[obj]['rawPointer'],16) and gen==v[obj]['generation']==struct.unpack_from('<I',b,12)[0]
        for obj in expected:
            b = capture('tutorial-collision-hero'+str(hero_id)+'-'+('actor' if obj=='actor' else obj))
            vt = struct.unpack_from('<Q',b)[0]&MASK
            assert identity_by_vtable[vt]['name']==expected[obj]
        entity = capture('tutorial-collision-hero'+str(hero_id)+'-entity')
        source = capture('tutorial-collision-hero'+str(hero_id)+'-property-source')
        selected = capture('tutorial-collision-hero'+str(hero_id)+'-selected-property-handle')
        shape = capture('tutorial-collision-hero'+str(hero_id)+'-shape')
        assert struct.unpack_from('<I',entity,0x60)[0]==1
        assert struct.unpack_from('<I',source,0x50)[0]==0 # Exact helper chooses index0 when this count is0.
        assert v['entity']['indexedSource']['index']==0
        assert struct.unpack_from('<Q',entity,0x80)[0]==int(v['entity']['indexedSource']['rawPointer'],16)
        assert struct.unpack_from('<I',entity,0x88)[0]==struct.unpack_from('<I',source,12)[0]
        shape_raw,shape_gen = struct.unpack_from('<QI',selected)
        assert shape_raw==int(v['shape']['rawPointer'],16) and shape_gen==struct.unpack_from('<I',shape,12)[0]
        assert struct.unpack_from('<Q',shape,0x18)[0]==int(v['entity']['rawPointer'],16)
        assert struct.unpack_from('<I',shape,0x20)[0]==v['entity']['generation']
        assert v['shape']['radiusRaw']==v['shape']['effectiveRadiusRaw'] and v['shape']['flagsRaw']==0 and v['shape']['ratioRaw']==1
        src = next(x for x in hero_sources['heroes'] if x['heroId']==hero_id)
        xml_path = ROOT/'public/reference/native-actorinfo'/src['xml']
        assert sha(xml_path)==src['sha256']
        xml = ET.fromstring(xml_path.read_bytes())
        center = tuple(int(xml.findtext('iCollisionCenter/'+axis)) for axis in ['x','y','z'])
        size = tuple(int(xml.findtext('iCollisionSize/'+axis)) for axis in ['x','y','z'])
        assert tuple(v['actorinfo']['centerRaw'])==center==tuple(v['shape']['centerLocal'])
        assert tuple(v['actorinfo']['sizeRaw'])==size and size[0]==v['shape']['radiusRaw']
        actors.append({'heroId':hero_id,'host':hero_id==169,'actor':v['actor'],'entity':v['entity'],'shape':v['shape'],
                       'liveActorInfo':v['actorinfo'],'retainedSourceActorInfo':{'path':'/reference/native-actorinfo/'+src['xml'],'sha256':src['sha256']},
                       'comparison':'Live native ActorInfo geometry and installed sphere fields equal the retained XML fields for this tutorial instance. Equality is not proof of the constructor/copy path.'})
    # A named source GetHostActorNode reads root+2c8/context+a8 and calls this exact getter.
    node_proof_path = REC/'tutorial-host-node-proof.json'
    node_proof = json.loads(node_proof_path.read_text())
    for r in node_proof:
        capture(r['name'])
    assert struct.unpack('<Q',capture('tutorial-collision-host-actor-node-actual-execution-pointer'))[0]-BIAS==0x34aba68
    host_context = capture('tutorial-collision-host-context')
    host = capture('tutorial-collision-host-player')
    assert struct.unpack_from('<Q',host_context,0xa8)[0]&MASK==0x71908469e8
    assert struct.unpack_from('<Q',host,0xe0)[0]==int(actors[0]['actor']['rawPointer'],16)
    assert struct.unpack_from('<I',host,0xe8)[0]==actors[0]['actor']['generation']
    assert struct.unpack_from('<Q',host)[0]&MASK in identity_by_vtable
    assert identity_by_vtable[struct.unpack_from('<Q',host)[0]&MASK]['name']=='HostPlayer'
    getter = capture('tutorial-collision-host-actor-getter')
    assert struct.unpack('<Q',capture('tutorial-collision-host-actor-getter-pointer'))[0]-BIAS==0x3da4c30
    assert getter[:8].hex()=='00800391c0035fd6' # ADDx0,x0,e0;RET.
    for name in ['tutorial-collision-actor-chain-root-level0','tutorial-collision-actor-chain-root-level1',
                 'tutorial-collision-host-context-pointer']:
        capture(name)
    source_ledgers = []
    for name in ['collision-geometry-policy.json','collision-resource-route.json','collision-shape-operation.json']:
        p = ROOT/'public/reference/native-combat'/name
        source_ledgers.append({'path':'/reference/native-combat/'+name,'sha256':sha(p)})
    result = {'schemaVersion':1,'authority':'Passive authorized tutorial-instance observation with bounded procfs reads; no target calls, writes, attachment, UI or game actions by this capture task.',
              'context':{'package':'com.levelinfinite.sgameGlobal.midaspay','pid':3236,'retainedApkVersion':'12.1.1.6','retainedApkSha256':hero_sources['apkSha256'],
                         'mode':'Native onboarding tutorial at movement instruction; root user-visible UI context identifies Solarus/Hou Yi at the fountain.',
                         'effectiveAssets':'Native runtime automatically patched assets to.7 earlier; these runtime fields are not claimed to be a pure.6 active battle.',
                         'rootRawPointer':'0xb40000718ec47000','rootPointer':'0x718ec47000','pointerCanonicalization':'Strip only the observed ARM64 top-byte tag:raw &0x00ffffffffffffff. Preserve raw values and handle generations in the ledger.'},
              'hostBinding':{'class':'GetHostActorNode','descriptor':'0x7373a94790','constructor':'34ab8fc→functor4a07fd0→34ab9c8→vtable48975b8',
                             'actualExecution':'vtable+100→4b209f8→34aba68','readChain':'GameRoot+2c8→context+a8→HostPlayer71908469e8; calls4bb2b20→3da4c30 returningHostPlayer+e0.',
                             'rawActorPointer':hex(struct.unpack_from('<Q',host,0xe0)[0]),'actorGeneration':struct.unpack_from('<I',host,0xe8)[0],
                             'remapQualification':'The source node has a conditional alternate actor branch for ActorType4. This host has ActorType0, so that branch does not remap the observed actor.',
                             'hostPlayerIdRaw':struct.unpack_from('<I',host,0xb8)[0],
                             'hostPlayerIdSource':'NamedGetHostPlayerIDNode348a1bc reads this same HostPlayer+b8. Do not infer this from CPlayerCenter field order.'},
              'actorManager':{'rootFieldOffset':0x388,'pointer':typed[0x388]['pointer'],'name':typed[0x388]['name'],'observedHandleVectorOffset':0x30,'observedEntryStride':24,'capacity':capacity,'count':count,
                              'validation':'All35 retained entries passed pointer/generation checks; they share the positively identified ActorRoot vtable. This documents the observed vector, not all manager containers.'},
              'classIdentities':identities['identities'],'actors':actors,'sourceLedgers':source_ledgers,
              'operationBinding':{'status':'unresolved','boundary':'Installed shape/owner/property chain is observed. The initialization event recipient/program and whether ActorInfo, CreateCollisionSphere, SetCollision or another path supplied these fields are not reconstructed from the final state.'},
              'captureTimeSpanUtc':{'first':min(x['timeUtc']for x in captures.values()),'last':max(x['timeUtc']for x in captures.values())},
              'captures':list(captures.values()),'inputSha256':{'identities':sha(identities_path),'subsystemTypes':sha(subsystems_path),'hostNodeProof':sha(node_proof_path)},
              'limits':['These are tutorial instances, not an ordinary BattlePVP_16 match. Do not generalize to Arthur166, all31 selected minions or unobserved actor variants.',
                        'Final-state equality with ActorInfo fields does not prove causal field assignment or that those values cannot change later.',
                        'Reads are sequential and not an atomic snapshot; pointer generations and repeated typed links reduce stale-reference ambiguity.',
                        'Raw radius counts are retained. Coordinate conversion/display-frame policy and browser practice-profile choice remain explicit separate integration decisions.',
                        'GameRoot+3e8 is SGEventCenter, positively identified separately; it must not be labelled CActorManager. The actual actor manager is+388.',
                        'No general source constructor or ordinary runtime admission is inferred from the successful tutorial observation.']}
    destination=ROOT/'public/reference/native-combat/tutorial-collision-snapshot.json'
    destination.write_text(json.dumps(result,indent=2)+'\n')
    print('Validated typed tutorial host169 sphere500 and actor142 sphere400, indexed handles/generations and host source; ordinary-mode causality remains qualified')
if __name__=='__main__':
    main()
