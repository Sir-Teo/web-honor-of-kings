import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const out=await build({entryPoints:['src/native-hud-layout.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const api=await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
const layout=JSON.parse(await readFile('public/reference/native-hud-layout/layout.json','utf8'));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
test('all selected raw ancestor chains reproduce source canonical corners',()=>{
 for(const path of api.HUD_CONTROL_PATHS){const form=layout.forms.find(f=>f.name===path.split('/')[0]);const ref=form.formData.m_referenceResolution;const expected=layout.nodes.find(n=>n.path===path).referenceBounds;const actual=api.solveHudRect(path,{width:ref.x,height:ref.y});actual.corners.forEach((p,i)=>{near(p.x,expected.corners[i].x);near(p.y,expected.corners[i].y);});for(const key of ['x','y','width','height'])near(actual.bounds[key],expected.bounds[key]);}
});
test('multiple aspect ratios preserve anchors and uniform pixel scaling',()=>{
 for(const path of api.HUD_CONTROL_PATHS)for(const [width,height]of [[1136,640],[1280,720],[1920,720],[900,900]]){
  const a=api.solveHudRect(path,{width,height}),b=api.solveHudRect(path,{width:width*2,height:height*2});
  for(const key of ['left','top','width','height'])near(b.cssBounds[key],a.cssBounds[key]*2);
  near(a.cssBounds.top,height-(a.bounds.y+a.bounds.height)*a.scale);
 }
 const skill=api.HUD_CONTROL_PATHS.find(p=>p.endsWith('/SkillBtn1'));const a=api.solveHudRect(skill,{width:1136,height:640}),b=api.solveHudRect(skill,{width:1600,height:640});near(b.bounds.x-a.bounds.x,464);near(b.bounds.y,a.bounds.y);
 const axis=api.HUD_CONTROL_PATHS.find(p=>p==='Form_Battle_Part_Joystick/Joystick/AxisRoot/Axis');const c=api.solveHudRect(axis,{width:1136,height:640}),d=api.solveHudRect(axis,{width:1136,height:900});near(c.scale,d.scale);near(c.bounds.x,d.bounds.x);const chain=Object.values(api.HUD_RAW_NODES);const joy=chain.find(n=>n.path==='Form_Battle_Part_Joystick/Joystick');const axisNode=chain.find(n=>n.path===axis);near(d.bounds.y-c.bounds.y,260*joy.rect.m_AnchorMax.y*axisNode.rect.m_AnchorMin.y);
});
test('source hashes and root assumptions stay explicit',async()=>{
 for(const [file,key]of [['layout.json','layoutSha256'],['controls.json','controlsSha256'],['runtime-policy.json','runtimePolicySha256']])assert.equal(createHash('sha256').update(await readFile(`public/reference/native-hud-layout/${file}`)).digest('hex'),api.HUD_LAYOUT_PROOF[key]);
 assert.ok(api.HUD_LAYOUT_PROOF.limits.some(s=>s.includes('zero size and zero scale')));
 for(const n of Object.values(api.HUD_RAW_NODES))assert.equal(typeof n.source?.pathId??'string','string');
 assert.throws(()=>api.solveHudRect('unknown',{width:1136,height:640}));
});
test('shipped MatchScreen overrides authored match with fit or full-screen fill',()=>{
 for(const [width,height]of [[1920,720],[900,900],[640,1136]]){
  const reference={x:1136,y:640};
  const fit=api.solveHudScale({width,height},reference,false),fill=api.solveHudScale({width,height},reference,true);
  assert.ok(reference.x*fit<=width+1e-7&&reference.y*fit<=height+1e-7);
  assert.ok(reference.x*fill>=width-1e-7&&reference.y*fill>=height-1e-7);
 }
 const axis='Form_Battle_Part_Joystick/Joystick/AxisRoot/Axis';
 const runtime=api.solveHudRect(axis,{width:1920,height:720});
 const authored=api.solveHudRect(axis,{width:1920,height:720},{scaling:'authored'});
 near(runtime.scale,720/640);near(authored.scale,1920/1136);
 assert.notEqual(runtime.cssBounds.width,authored.cssBounds.width);
 assert.throws(()=>api.solveHudScale({width:Infinity,height:720},{x:1136,y:640},false));
});
