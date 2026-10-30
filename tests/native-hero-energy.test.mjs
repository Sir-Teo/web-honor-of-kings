import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/native-hero-energy.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {NATIVE_HERO_ENERGY:energy}=await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
test('resource baselines retain exact native row offsets, bytes and explicit energy type',async()=>{
  const source=JSON.parse(await readFile('public/reference/native-hud-overhead/energy-policy.json','utf8'));
  const roster=JSON.parse(await readFile('public/reference/native-roster/roster.json','utf8'));
  for(const id of ['142','166','169']){
    const hero=energy.heroes[id];assert.deepEqual(hero,source.heroes[id]);
    assert.deepEqual(hero.sourceRow,roster.heroes.find(h=>h.id===Number(id)).source);
    const field=hero.fields.find(f=>f.name==='iEnergy');assert.equal(field.rowOffset,512);
    assert.equal(Buffer.from(field.encodedLE,'hex').readInt32LE(),hero.rawFields.iEnergy);
    assert.equal(field.absoluteByteOffset,hero.sourceRow.byteOffset+512);
  }
  assert.deepEqual(Object.fromEntries(Object.entries(energy.heroes).map(([id,h])=>[id,[h.rawFields.dwEnergyType,h.rawFields.iEnergy]])),{'142':[0,640],'166':[1,0],'169':[0,600]});
});
