import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const j=JSON.parse(fs.readFileSync('public/reference/native-roster/streamed-acquisition.json'));
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
test('bounded publisher ranges retain native validation and a separate version namespace',()=>{
 assert.equal(j.resourceVersion,'12.1.1.7');assert.equal(j.installedApkVersion,'12.1.1.6');assert.equal(j.packages.length,9);
 assert.equal(j.downloadedRangeBytes,16555588);assert.equal(j.decodedQtsPairBytes,20905984);
 for(const p of j.packages){assert.equal(p.acquisition.resourceVersion,'12.1.1.7');for(const f of p.acquisition.files){assert.equal(f.md5Verified,true);assert.equal(f.range[1]-f.range[0]+1,f.entry.compressed);assert.ok(f.range[1]<f.index.archiveBytes);assert.ok(f.url.startsWith('https://download.sgameglobal.com/dolphin/'));}assert.ok(p.specialErrors.every(e=>e.key==='559ff297e7ad2be1'));}
 for(const f of Object.values(j.sourceFiles)){assert.ok(f.path.includes('/official-resources-12.1.1.7/'));assert.equal(hash(f.path),f.sha256);if(!f.apk6FilePresent)assert.equal(f.byteEqualToRetainedApk6,null);}
});
test('exact registry file and path IDs resolve to actual higher-LOD objects',()=>{
 assert.equal(j.models.length,5);
 for(const m of j.models){assert.equal(m.rootObject.type,'GameObject');assert.equal(m.rootObject.fileKey,m.apk6RegistryJoin.fileKey);assert.equal(m.rootObject.pathId,m.apk6RegistryJoin.pathId);}
 const angela=j.models.find(m=>m.heroId===142&&m.packageId===6014203);assert.equal(angela.rootObject.name,'14200_CaiWenJi_LOD1');assert.equal(angela.objectCounts.AnimationClip,17);assert.equal(angela.objectCounts.Mesh,1);assert.equal(angela.objectCounts.Texture2D,2);assert.equal(angela.missingPublisher7References.length,1);assert.equal(angela.missingPublisher7References[0].fileKey,'c80007369abf3adf');
 assert.ok(j.models.every(m=>m.publisher7GraphComplete===false));for(const m of j.models)assert.ok(m.streams.every(s=>s.publisher7ExtentValid));
});
test('each extra payload has an exact header membership dependency join',()=>{
 assert.deepEqual(j.dependencyPackageHeaderJoins.map(p=>p.packageId),[6014207,6014208,6016601,1600]);
 for(const p of j.dependencyPackageHeaderJoins){assert.ok(p.reachableKeys.length>0);assert.equal(p.headerSha256,p.receipt.sha256);assert.equal(p.receipt.md5Verified,true);}
});
test('package-zero absence and partial VFS policy never imply version fallback',()=>{
 const zero=JSON.parse(fs.readFileSync('public/reference/native-roster/base-package-zero-query.json'));
 assert.deepEqual(zero.queries.map(q=>q.name),['0/0.db','0/0_0.db']);
 assert.ok(zero.queries.every(q=>!q.listed&&!q.networkRequestMade&&q.entry===null));
 const v=JSON.parse(fs.readFileSync('public/reference/native-roster/vfs-overlay-policy.json'));
 assert.equal(v.admission.crossVersionBaseFallback,false);assert.equal(v.packageZeroQuery.sha256,hash('public/reference/native-roster/base-package-zero-query.json'));
 assert.equal(v.sourceStrings.find(s=>s.rva==='0x418c7').text,'primePackage->GetCurPackageHash() == overridePackage->GetBasePackageHash()');
 assert.ok(v.sourceCodeRanges.find(r=>r.label==='get-base-version-stub').instructions.some(i=>i.mnemonic==='mov'&&i.operands==='w0, wzr'));
});

test('metadata and native mount install prime and override in the actual lookup slots',()=>{
 const v=JSON.parse(fs.readFileSync('public/reference/native-roster/vfs-overlay-policy.json'));
 const e=v.metadata.usageEnums.find(e=>e.name==='E_QTSF_PACKAGE_USAGE');
 assert.deepEqual(e.fields.map(f=>[f.name,f.value]),[['QTSF_PACKAGE_USAGE_PRIME',0],['QTSF_PACKAGE_USAGE_OVERRIDE',1]]);
 const override=v.sourceCodeRanges.find(r=>r.label==='mount-override-install-and-check');
 assert.ok(override.instructions.some(i=>i.rva==='0x21992c'&&i.mnemonic==='bl'&&i.operands==='#0x24caa8'));
 assert.ok(override.instructions.some(i=>i.rva==='0x219a04'&&i.mnemonic==='str'&&i.operands==='x22, [x21, #8]'));
 const prime=v.sourceCodeRanges.find(r=>r.label==='mount-prime-install-and-check');
 assert.ok(prime.instructions.some(i=>i.rva==='0x219b6c'&&i.mnemonic==='str'&&i.operands==='x23, [x22]'));
 assert.equal(v.admission.crossVersionBaseFallback,false);
});
test('source metadata hash words install into the fields used by compatibility checks',()=>{
 const v=JSON.parse(fs.readFileSync('public/reference/native-roster/vfs-overlay-policy.json'));
 const base=v.packageHeaders.find(h=>h.packageId===0);
 assert.equal(base.versionNamespace,'12.1.1.6');assert.equal(base.headerFormat,10);
 assert.equal(base.currentPackageHash,'0xf71ea506c4b85e22');assert.equal(base.basePackageHash,'0xf71ea506c4b85e22');
 assert.equal(hash(base.path),base.sha256);
 assert.equal(v.packageHeaders.filter(h=>h.versionNamespace==='12.1.1.7').length,9);
 assert.ok(v.packageHeaders.filter(h=>h.versionNamespace==='12.1.1.7').every(h=>h.packageId!==0));
 const r=v.sourceCodeRanges.find(r=>r.label==='package-header-decode-target');
 assert.ok(r.instructions.some(i=>i.rva==='0x210138'&&i.mnemonic==='add'&&i.operands==='x0, x19, #0x40'));
 assert.equal(v.admission.crossVersionBaseFallback,false);
});
