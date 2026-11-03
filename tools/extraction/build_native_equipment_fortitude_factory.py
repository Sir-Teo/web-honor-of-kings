#!/usr/bin/env python3
"""Captured complete factory hierarchy gives an unfiltered attribute-key superset.

No native execution, external-vtable inference or new collection. Original
filters only remove entries from this superset, so absence119 proves fallback
for this stable registry snapshot and canonical null default prototype.
"""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2]
seed=ROOT/'tools/extraction/build_native_critical_hit.py';env={'__file__':str(seed)}
exec(compile(seed.read_text().split("if __name__=='__main__':")[0],str(seed),'exec'),env)
data,dis,rel,manifest=[env[k]for k in ['data','dis','rel','manifest']]
sha=lambda b:hashlib.sha256(b).hexdigest();mask=(1<<56)-1
session_path=ROOT/'artifacts/task-artifacts/fortitude-native-session.json'
session=json.loads(session_path.read_bytes());base=int(session['nativeBase'],16)
assert session['nativeOnDiskSha256']==manifest['sourceSha256']
assert session['cleanup']==dict(emulatorExited=True,ownedAvdRemoved=True,sourceImageStatsUnchanged=True,nativeMemoryWrites=False,accountSignIn=False)
captures={c['name']:c for c in session['captures']};stable={c['name']:c for c in session['stableUsedReads']}
used={}
def read(name):
    capture=captures[name];path=Path(capture['path']);raw=path.read_bytes();end=stable[name]
    assert len(raw)==capture['bytes'] and sha(raw)==capture['sha256']==end['sha256'] and end['stable']
    assert Path(end['endPath']).read_bytes()==raw
    receipt_path=path.with_suffix('.bin.json');receipt=json.loads(receipt_path.read_bytes())
    assert receipt['sha256']==sha(raw)
    if capture.get('address'):assert int(receipt['address'],16)==int(capture['address'],16)
    if capture.get('rva'):assert int(receipt['address'],16)-base==int(capture['rva'],16)
    if name.startswith(('factory-desc-','factory-attr-')):assert int(receipt['address'],16)==int(name.rsplit('-',1)[1],16)
    used[name]=dict(name=name,receipt=receipt,sha256=sha(raw),bytesHex=raw.hex(),endPath=end['endPath'],stable=True)
    return raw
root_cache=read('buff-ability-class-cache');root=struct.unpack('<Q',root_cache)[0]&mask
assert len(root_cache)==8 and root
child_cache=struct.unpack('<Q',read('buff-ability-child-cache'))[0]&mask
pending=[root];seen=set();tree=[];attributes=[]
while pending:
    address=pending.pop()
    assert address not in seen and len(seen)<64
    seen.add(address);raw=read('factory-desc-'+hex(address));assert len(raw)==0x168
    n,flags=struct.unpack_from('<II',raw,8)
    name=(read('factory-name-'+hex(address))if flags>=2 else raw[16:16+n]).decode()
    assert len(name.encode())==n
    count=struct.unpack_from('<I',raw,0x4c)[0];assert count<=64
    children=list(struct.unpack('<'+'Q'*count,read('factory-children-'+hex(address))))if count else[]
    children=[a&mask for a in children];assert len(set(children))==len(children) and all(children)
    packed=struct.unpack_from('<I',raw,0x110)[0];local_count=packed&0x7fff
    # Every class in this particular complete tree uses the inline local array.
    assert packed>>30==0 and 0x114+8*local_count<=len(raw)
    local=[]
    for i in range(local_count):
        pointer=struct.unpack_from('<Q',raw,0x114+8*i)[0]&mask
        attr=read('factory-attr-'+hex(pointer));assert len(attr)==16
        key=struct.unpack_from('<I',attr,12)[0]
        local.append(dict(address=hex(pointer),rawKeyC=key,rawVtable=hex(struct.unpack_from('<Q',attr)[0])))
        attributes.append(dict(owner=name,descriptor=hex(address),**local[-1]))
    tree.append(dict(descriptor=hex(address),name=name,childArrayPointer=hex(struct.unpack_from('<Q',raw,0x30)[0]&mask),children=[hex(c)for c in children],packedLocalAttributeCount=hex(packed),localAttributes=local))
    pending.extend(children)
assert len(tree)==13 and len(attributes)==11
assert next(c for c in tree if int(c['descriptor'],16)==root)['children']==[hex(child_cache)]
keys=sorted(a['rawKeyC']for a in attributes)
assert keys==sorted([71,49,278,98,277,266,251,216,199,198,260]) and 119 not in keys
prototype=read('factory-default-handle');assert struct.unpack('<QQQ',prototype)==(0,0,0x7000000000000000)
factory_cache=read('factory-instance-cache');assert struct.unpack('<Q',factory_cache)[0]==0
for c in session['codeIdentity']:
    raw=read(c['name']);assert raw==data(int(c['rva'],16),len(raw)) and c['matchesRetainedExecutable']
links={0x4acb0f8:0x2cb8d34,0x4a536d8:0x236c644,0x4b9f280:0x3c51cdc,0x4b9f270:0x3c51bf4,0x4ab8fb8:0x2b3ee08,0x4b6d400:0x39d5f00,0x49e3b30:0x3a6f53c,0x4b767f8:0x3a6f528,0x4a01fa0:0x2cb9090,0x4737be8+0x68:0x2cb8f38,0x4737be8+0x70:0x2cb8f50,0x4acb130:0x2cb8e98,0x4acb140:0x2cb8f44,0x4acb150:0x2cb8f4c}
assert all(rel[a]==b for a,b in links.items())
regions=[('Factory initialization and unmodified attr+C key',0x2b3ecb8,0x11c),('Recursive descendant filter',0x3c51cdc,0x11c),('Local attribute identity lookup',0x3c51bf4,0xe8),('Factory lookup/miss/default prototype',0x2b3ee08,0x17c),('Unit creation and generic fallback',0x280e10c,0x1e8),('Generic unit pooled factory',0x39d5f00,0xac),('Ctor placement wrapper',0x3a6f53c,12),('Ctor pair thunk',0x3a6f528,0x14),('Generic constructor entry wrapper',0x2cb9090,4),('Generic BuffAbilityObj constructor',0x2cb8fb4,0x9c),('Generic context/function binding',0x2cb8e98,0xa0),('Generic binding trampoline and Buff handle getter',0x2cb8f38,0x24),('Default unit enter callback',0x2cb8f4c,16)]
# Explicit source branch assertions make the superset argument auditable.
assert '3c51c70: tbz w21, #0, #0x3c51cb8'in dis(0x3c51bf4,0xe8)
assert '2b3ed58: mov w2, wzr'in dis(0x2b3ecb8,0x11c)
assert '2b3ed60: ldr w8, [x0, #0xc]'in dis(0x2b3ecb8,0x11c)
assert dis(0x2cb8f44,8)==['2cb8f44: add x0, x0, #0x58','2cb8f48: ret ']
entry_path=ROOT/'public/reference/native-equipment/fortitude-entry.json'
proof=dict(schemaVersion=1,authority='Complete stable captured BuffAbilityObj descendant graph and all local attributes analyzed against original native factory filters; original generic fallback constructor/binding/accessor. No native calls or new collection by this builder.',nativeImage=dict(sourceSha256=manifest['sourceSha256'],derivedSha256=manifest['derivedSha256']),
    dependencies=[dict(path=str(entry_path.relative_to(ROOT)),sha256=sha(entry_path.read_bytes()))],snapshot=dict(sourceSession=str(session_path.relative_to(ROOT)),sourceSessionSha256=sha(session_path.read_bytes()),captureDirectory=session['directory'],nativeBase=session['nativeBase'],nativeOnDiskSha256=session['nativeOnDiskSha256'],cleanup=session['cleanup'],factoryCacheRva='0x4d6ec90',factoryCacheNull=True,defaultPrototypeRva='0x4d6db58',defaultPrototypeCanonicalNull=True,rootDescriptor=hex(root),soleChildDescriptor=hex(child_cache),usedRangeCount=len(used),usedBytes=sum(len(bytes.fromhex(c['bytesHex']))for c in used.values())),tree=tree,unfilteredLocalAttributeSuperset=attributes,unfilteredFull32Keys=keys,captures=list(used.values()),relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex(),assembly=dis(a,n))for name,a,n in regions],
    conclusion=dict(selectedKey=119,typedFactoryCanAdmit119FromThisSnapshot=False,selectedFallback='SGSkill::BuffAbilityObj',fallbackVtableRva='0x4737be8'),
    contract=dict(superset='Factory initialization collects descendants from BuffAbilityObj with skip-abstract=true and inherited-attributes=false. Local lookup returns one of the original attribute pointers unchanged. The factory reads that object+C as full32 key. All11 local attributes across all13 recursively reached descriptors have keys other than119 BEFORE either abstract/type filter. Removing candidates cannot introduce119.',
        default='Captured factory instance cache isnull, so no already-built map overrides exist in this snapshot. Captured default prototype handle iscanonicalnull. On key119 miss,2B3EE08 returns that null handle;280E10C therefore takes generic39D5F00 allocation.',
        generic='39D5F00→49E3B30=3A6F53C→4B767F8=3A6F528→4A01FA0=2CB9090→2CB8FB4 constructs generic object withVT4737BE8. Virtual68→2CB8E98 stores functionIndex50 and retains supplied Buff handle58. Virtual70→2CB8F4C isRET.4ACB140→2CB8F44 returns address obj+58 unchanged.280E10C then appends that object to holder vector10.',
        externalTypes='No external descriptor/attribute vtable identity, type predicate result or abstract status is inferred. The key superset eliminates the need to classify those objects.',
        admission='This is the original factory evaluated against the captured stable metadata graph and null default prototype. Browser promotion must retain unchanged registry/original binding/no optional prototype replacement admissions; this is not an observed119 allocation.'),
    limits=['Future class registration, registry mutation, side effects that change metadata during type/abstract checks, runtime prototype replacement and patched factory bindings are excluded.','The retained snapshot is a readonly owned-clone lifetime; no account sign-in, target writes or native function calls occurred, and cleanup/source-image checks are retained.','Static source proves generic constructor/binding/accessor semantics; pool allocation/vector storage are not jointly executed here.','No Game edits; original consumer fixtures keep their synthetic actor/bucket ownership scope.'])
out=ROOT/'public/reference/native-equipment/fortitude-factory.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),classes=len(tree),attributes=len(attributes),captures=len(used))))
