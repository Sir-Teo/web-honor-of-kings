import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/native-shop-tier-policy.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const proof=JSON.parse(await readFile('public/reference/native-equipment-layout/tier-policy.json','utf8'));
const profile=JSON.parse(await readFile('public/reference/native-equipment/profile.json','utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
test('policy binds actual source list/template geometry and native title keys',async()=>{
 const p=api.nativeShopTierPolicy;
 assert.equal(sha(await readFile('public'+p.proofUrl)),p.proofSha256);
 assert.equal(sha(await readFile('public/reference/native-equipment-layout/layout.json')),p.sourceLayoutSha256);
 assert.deepEqual(p.regularCategory.titles.map(x=>x.key),['Equip_Title_chuji','Equip_Title_zhongji','Equip_Title_gaoji']);
 assert.deepEqual(p.regularCategory.titles.map(x=>x.english),['Basic','Intermediate','Advanced']);
 assert.deepEqual(p.regularCategory.aidCategoryOverride.titles.map(x=>x.english),['Basic','Advanced','Enchanted']);
 assert.equal(sha(await readFile('public'+p.titleLocalizationSource.url)),p.titleLocalizationSource.sha256);
 assert.equal(proof.sourceGroups.length,5);
 for(const group of proof.sourceGroups){assert.deepEqual(group.template.sourceLocalSize,{x:94,y:92});assert.equal(group.list.listComponent,undefined);assert.equal(group.listComponent.data.m_elementSpacing.y,6);}
});
test('real category rows group by native bLevel and compare bShowID, preserving tie boundary',()=>{
 const rows=profile.rows.filter(r=>r.matchesDefaultCategoryListAdmission&&((r.raw.wUsageMask>>>1)&1));
 const groups=api.groupNativeShopTiers(rows);
 assert.deepEqual(groups.map(x=>x.length),[7,14,14]);
 groups.forEach((g,i)=>{assert.ok(g.every(r=>r.raw.bLevel===i+1));for(let n=1;n<g.length;n++)assert.ok(g[n-1].raw.bShowID<=g[n].raw.bShowID);});
 assert.equal(api.nativeShopShowIdCompare(rows[0],rows[0]),1);
 assert.throws(()=>api.nativeShopTierIndex({id:1,raw:{bLevel:4}}));
});
test('source width yields seven columns and stacked tight native extents; empty groups hide',()=>{
 const actual=api.layoutNativeShopTiers([7,14,14],proof.content.sourceLocalSize.x);
 assert.equal(actual.columns,7);assert.deepEqual(actual.groups.map(x=>x.height),[92,190,190]);
 assert.deepEqual(actual.groups.map(x=>x.top),[0,92,282]);assert.equal(actual.contentHeight,492);
 const hidden=api.layoutNativeShopTiers([1,0,8],proof.content.sourceLocalSize.x);
 assert.equal(hidden.groups[1].visible,false);assert.equal(hidden.groups[1].height,0);assert.equal(hidden.groups[2].top,92);
 const narrow=api.layoutNativeShopTiers([7,0,0],600);assert.equal(narrow.columns,3);assert.equal(narrow.groups[0].height,288);
 assert.throws(()=>api.layoutNativeShopTiers([1,2,3],249));
});
