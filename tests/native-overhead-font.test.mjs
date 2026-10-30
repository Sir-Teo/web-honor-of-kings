import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const output=await build({entryPoints:['src/native-overhead-font.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
const proof=JSON.parse(await readFile('public/reference/native-hud-overhead/font-resolution.json','utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
test('exact Common TitleFont binding reuses the previously exported source font',async()=>{
 const c=api.NATIVE_OVERHEAD_FONT;
 assert.equal(hash(await readFile('public'+c.url)),c.fontSha256);
 assert.equal(hash(await readFile('public'+c.bindingUrl)),c.bindingSha256);
 assert.equal(proof.font.source.fileKey,'449866bb5672ec1d');assert.equal(proof.registryKey,'74b96ada06cc456a');
 assert.equal(proof.enum.find(x=>x.value===1).name,'TitleFont');
 assert.deepEqual(proof.anchorEnum.map(x=>[x.name,x.value]),[['Left',0],['Middle',1],['Right',2]]);
 assert.equal(c.anchor.name,'Middle');assert.equal(c.anchor.verticalReferenceGlyph,')');
});
test('source non-smart30 em scales through source orthographic camera without imposing ink height',()=>{
 assert.equal(api.nativeOverheadFontSize(1080),30);assert.equal(api.nativeOverheadFontSize(720),20);
 assert.equal(proof.scale.meshHeightAtSourceOrtho,30*100/1080);
 assert.equal(api.NATIVE_OVERHEAD_FONT.useSmartFontSize,false);
 assert.ok(api.NATIVE_OVERHEAD_FONT.limits.some(x=>x.includes('glyph')));
});
