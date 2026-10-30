import test from'node:test';import assert from'node:assert/strict';import{build}from'esbuild';import{relocateAssetLiterals}from'../scripts/pages-assets-transform.mjs';
const b=await build({entryPoints:['src/deployment-urls.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const base='/web-honor-of-kings/',origin='https://sir-teo.github.io';
test('Pages resolves root assets/references once while preserving remote, relative and data URLs',()=>{
 for(const path of ['/assets/native/map.png','/reference/native-scene/config.json'])assert.equal(api.deploymentAssetUrl(path,base,origin),base+path.slice(1));
 for(const path of [base+'assets/native/map.png','./textures/a.png','data:image/png;base64,AAA','blob:https://sir-teo.github.io/123','https://other.example/assets/a.png'])assert.equal(api.deploymentAssetUrl(path,base,origin),path);
 assert.equal(api.deploymentAssetUrl(origin+'/assets/a.png?q=1#x',base,origin),origin+base+'assets/a.png?q=1#x');
 assert.equal(api.deploymentAssetUrl('/assets/a.png','/',origin),'/assets/a.png');
});
test('deployment bases cannot switch origins or escape the site path',()=>{
 for(const bad of ['https://other.example/','//other.example/','/../','/a?x','/a#x','/a\\b'])assert.throws(()=>api.normalizeDeploymentBase(bad));
 assert.equal(api.normalizeDeploymentBase('/web-honor-of-kings'),base);
});
test('runtime JSON projection relocates nested image fields and preserves shader code and integrity metadata',()=>{
 const shader='uniform float alpha; // /assets/a.png',sha='123abc';const source={image:'/assets/a.png',nested:[{url:'/reference/a.json',programCode:shader,sha256:sha}]};
 const original=JSON.stringify(source),projected=api.relocateDeploymentReferences(JSON.parse(original),base,origin);
 assert.equal(projected.image,base+'assets/a.png');assert.equal(projected.nested[0].url,base+'reference/a.json');assert.equal(projected.nested[0].programCode,shader);assert.equal(projected.nested[0].sha256,sha);
 assert.equal(source.image,'/assets/a.png','the serialized input stays unchanged');
});
test('Pages compilation relocates actual literal/template URLs rather than embedded native code',()=>{
 const code='const a="/assets/a.png",b=\'/reference/a.json\',c=`/assets/${id}.png`,shader="uniform foo; // /assets/a.png",remote="https://other.example/assets/a.png";';
 const relocated=relocateAssetLiterals(code,base);
 assert.ok(relocated.includes('"'+base+'assets/a.png"'));assert.ok(relocated.includes("'"+base+"reference/a.json'"));assert.ok(relocated.includes('`'+base+'assets/${id}.png`'));
 assert.ok(relocated.includes('shader="uniform foo; // /assets/a.png"'));assert.ok(relocated.includes('remote="https://other.example/assets/a.png"'));assert.equal(relocateAssetLiterals(code,'/'),code);
});
test('DOM insertion projects static HUD image attributes and inline backgrounds exactly once',()=>{
 const html='<img src="/assets/native/utility-icons/HEAL1.png"><a href=\'/reference/a.json\'>Source</a><div style="background:url(/assets/hud.png)"></div><img src="https://other.example/assets/a.png">';
 const projected=api.relocateDeploymentMarkup(html,base);
 assert.ok(projected.includes('src="'+base+'assets/native/utility-icons/HEAL1.png"'));assert.ok(projected.includes("href='"+base+"reference/a.json'"));assert.ok(projected.includes('url('+base+'assets/hud.png)'));
 assert.ok(projected.includes('https://other.example/assets/a.png'));assert.equal(api.relocateDeploymentMarkup(projected,base),projected);assert.equal(api.relocateDeploymentMarkup(html,'/'),html);
});
