#!/usr/bin/env python3
"""Bind restored reference radius reads to original five-map Leave recovery."""
from pathlib import Path
import json,hashlib,struct,sys
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'tools/extraction';sha=lambda b:hashlib.sha256(b).hexdigest()
base=D/'build_native_flash_leave_recovery.py';s=base.read_text();ns={'__file__':str(base)};exec(compile(s[:s.index('for radii in [')],str(base),'exec'),ns)
from core_code import data
captureRoot=Path('/Users/teodev/Developer/hok-reference/android-runtime/flash-runtime-1031-p9wu0y6y');capturePath=captureRoot/'recovery-radii-read/capture.json';captureBytes=capturePath.read_bytes();capture=json.loads(captureBytes)
assert capture['usedMappingsStable']and capture['allUsedBytesStable']and capture['recovery']['radiusA']==10000 and capture['recovery']['radiusB']==30000
assert capture['physicsStaticMembers']['generation']==1
receipts=[]
for r in capture['receipts']:
 raw=Path(r['path']).read_bytes();assert len(raw)==r['bytes']and sha(raw)==r['sha256'];receipts.append(dict(**r,bytesHex=raw.hex()))
byName={r['name']:r for r in receipts}
for name,rva in [('initial-recovery-source',0x2389050),('completed-recovery-source',0x23893f0),('forward-query-source',0x237fe1c)]:
 r=byName[name];assert bytes.fromhex(r['bytesHex'])==data(rva,r['bytes']);assert r['bytesHex']==byName[name+'-end']['bytesHex'];r['retainedRva']=hex(rva)
for name in ['recovery-radii','physics-owner','physics-static-members-handle','physics-static-members']:assert byName[name]['bytesHex']==byName[name+'-end']['bytesHex']
radii=struct.unpack('<ii',bytes.fromhex(byName['recovery-radii']['bytesHex']));assert radii==(10000,30000)
physics=bytes.fromhex(byName['physics-static-members']['bytesHex']);handle=bytes.fromhex(byName['physics-static-members-handle']['bytesHex']);assert struct.unpack_from('<I',physics,12)[0]==struct.unpack_from('<I',handle,8)[0]==1
assert struct.unpack_from('<4i',physics,16)==(4000,2000,4000,2000)
assert hex(struct.unpack_from('<Q',handle)[0]&0xffffffffffffff)==capture['physicsStaticMembers']['pointer']
vmReceipts=[]
for name in ['clone-receipt.json','snapshot-hardware-relocation.json']:
 p=captureRoot/name;raw=p.read_bytes();vmReceipts.append(dict(path=str(p),sha256=sha(raw),bytesHex=raw.hex(),receipt=json.loads(raw)))
assert vmReceipts[0]['receipt']['copiedWith']==['cp','-cR']and not vmReceipts[0]['receipt']['configuredColdBoot']
assert len(vmReceipts[1]['receipt']['changes'])==5
pairs=[([0,70,0],[4000,70,0],[1000,0,0]),([-13164,70,77],[-9164,70,77],[1000,0,0]),([-9164,70,77],[-5164,70,77],[1000,0,0]),([-90000,37,-90000],[-95000,37,-95000],[-707,0,-707]),([54000,70,0],[58000,70,0],[1000,0,0]),([-9164,70,77],[-5164,70,77],[0,0,0]),([0,70,0],[300,70,0],[707,0,707]),([0,-70,0],[-2828,-70,-2828],[-707,0,-707]),([58000,70,0],[62000,70,0],[1000,0,0]),([-58000,20,-17000],[-62000,20,-17000],[-1000,0,0]),([-60000,20,-17000],[-56000,20,-17000],[1000,0,0]),([-16813,0,-17192],[-15823,0,-17192],[1000,0,0]),([0,70,0],[0,70,4000],[0,0,1000]),([0,70,0],[0,70,-4000],[0,0,-1000]),([0,70,0],[2828,70,2828],[707,0,707]),([58000,70,58000],[60828,70,60828],[707,0,707]),([-58000,70,-58000],[-60828,70,-60828],[-707,0,-707]),([30000,70,-30000],[26000,70,-30000],[-1000,0,0]),([-30000,70,30000],[-26000,70,30000],[1000,0,0]),([0,70,0],[0,70,0],[0,0,0]),([90000,37,90000],[95000,37,95000],[707,0,707])]
pairs += [([0,70,0],[4000,300,0],[1000,57,0]),([-13164,30,77],[-9164,0,77],[1000,-7,0]),([-9164,30,77],[-5164,70,77],[1000,10,0]),([54000,30,0],[58000,70,0],[1000,10,0]),([0,-70,0],[2828,30,2828],[707,25,707]),([-90000,37,-90000],[-95000,70,-95000],[-707,5,-707]),([0,30,0],[300,70,0],[707,40,707]),([0,70,0],[0,500,0],[0,1000,0]),([90000,37,90000],[95000,70,95000],[707,5,707])]
for c,p,d in pairs:
 for completed in [False,True]:ns['run'](completed,c,p,d,radii)
fixtures=ns['fixtures'];assert len(fixtures)==60
old=json.loads((ROOT/'public/reference/native-combat/flash-leave-recovery.json').read_bytes())
deps=[ROOT/'public/reference/native-combat/flash-leave-recovery.json',ROOT/'public/reference/native-combat/arthur-five-map-core.json',ROOT/'public/reference/native-combat/arthur-primary-projection.json',base,ROOT/capture['collector']['path']]
assert sha((ROOT/capture['collector']['path']).read_bytes())==capture['collector']['sha256']
proof=dict(schemaVersion=1,scope='Original Leave recovery2389050/23893f0 under explicit restored reference profile, captured BSS10000/30000 and initialized Physics4000/2000; actual retained five-map projection.',
 dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],helper=dict(path='src/native-flash-leave-recovery-restored.ts',sha256=sha((ROOT/'src/native-flash-leave-recovery-restored.ts').read_bytes())),
 runtimeBinding=dict(capturePath=str(capturePath),captureSha256=sha(captureBytes),captureBytesHex=captureBytes.hex(),capture=capture,receipts=receipts,vmReceipts=vmReceipts,codeRangesExactlyEqualToRetainedSource=True,completeMapsEqual=capture['completeMapsEqual'],usedMappingsStable=True,allUsedBytesStable=True),
 profile=dict(radiusA=10000,radiusB=30000,extensionRatio=4000,extensionCap=2000,optimizedRatio=4000,optimizedCap=2000,restoredSnapshotOnly=True,freshNativeFlashCastObserved=False),
 code=old['code'],pointerFixups=old['pointerFixups'],sourceGlobalRows=old['globalTable']['rows'],contract=old['contract'],
 emulation=dict(fixtures=fixtures,targetInvocations=0,projectionOutputStubs=0,endpointOutputStubs=0,actualMapCount=5,adapters=['Original source five-map oracle and byte-key scratch container adapter from conditional proof.','Captured BSS10000/30000 and source/captured initialized4000/2000 extension scalars.','Prepared frame0/masks129/0/0 and retained1132vertex/1323node/900cell primary geometry; no endpoint outputs supplied.']),
 limits=['Captured values belong to the restored reference snapshot; selecting this profile is explicit, not universal runtime/version identity.', 'All used mappings and bytes were reread stable; complete process maps differ elsewhere. Reads are sequential, not atomic.', 'Only three captured native code ranges are directly byte-matched to the retained source; no whole-module equality or active Flash slot is claimed.', 'Whole381221c is not executed here; its separate proof supplies completion-dependent recovery/height/fallback/physical-request selection.', 'Inputs and resulting projection coordinates outsideabs100000 remain unsupported. Ordinary navigation rare post-ring paths are not substituted; source full3D normalization executes before horizontal geometry.'],
 generator=dict(path='tools/extraction/build_native_flash_leave_recovery_restored.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-leave-recovery-restored.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
