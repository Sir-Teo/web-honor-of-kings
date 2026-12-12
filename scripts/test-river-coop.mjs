// Real 3D host and a separate guest profile, using the built Pages bundle.
// The preview server supplies the WebSocket relay that static hosting lacks.
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {preview} from 'vite';
import {launchTestBrowser} from './browser-test-session.mjs';

await access('dist-pages/index.html').catch(()=>{throw Error('Run npm run build:pages first');});
const server=await preview({mode:'pages',build:{outDir:'dist-pages'},preview:{host:'127.0.0.1'}});
const viewport={width:844,height:390};
let first,second;

async function until(label,ready,timeout=15000) {
  const deadline=performance.now()+timeout;
  do {
    if (await ready()) return;
    await delay(100);
  } while(performance.now()<deadline);
  throw Error('Timed out waiting for '+label);
}

async function tap(page,selector) {
  const pos=await page.evaluate(selector=>{
    const r=document.querySelector(selector).getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2};
  },selector);
  await page.touch('touchStart',[{...pos,id:1}]);
  await page.touch('touchEnd');
}

try {
  first=await launchTestBrowser();
  second=await launchTestBrowser();
  const host=await first.page({...viewport,url:server.resolvedUrls.local[0]+'?river'});
  await until('River Watch selection',()=>host.evaluate(()=>!!document.querySelector('[data-mode="river"][aria-pressed="true"]')));
  await tap(host,'[data-hero="oriel"]');
  await until('Oriel selected',()=>host.evaluate(()=>document.querySelector('#selected-hero-name')?.textContent==='Oriel'));
  await tap(host,'[data-action="start"]');
  await until('3D match',()=>host.evaluate(()=>{
    const clock=document.querySelector('#match-time');
    return !!clock && clock.textContent!=='00:00' && !document.querySelector('.battlefield-loading');
  }),120000);
  await tap(host,'[data-game-action="pause"]');
  await until('co-op controls',()=>host.evaluate(()=>document.querySelector('.invite-action').offsetWidth>0));
  await tap(host,'.invite-action');
  await until('invite',()=>host.evaluate(()=>!!document.querySelector('.invite input').value));
  const url=await host.evaluate(()=>document.querySelector('.invite input').value);
  const guest=await second.page(viewport);
  let latest,initial;
  guest.protocol.socket.addEventListener('message',({data})=>{
    const event=JSON.parse(data);
    if(event.method!=='Network.webSocketFrameReceived')return;
    const frame=JSON.parse(event.params.response.payloadData);
    if(frame.type==='state'){latest=frame.data;initial??=latest;}
  });
  await guest.call('Page.navigate',{url});
  await until('paused guest',()=>guest.evaluate(()=>document.querySelector('h1')?.textContent==='Host paused'));
  assert.ok(initial.paused);
  assert.equal(initial.team,'blue');
  assert.ok(initial.map.units.some(u=>u.oriel));
  assert.ok(initial.map.units.every(u=>typeof u.animationName==='string'));
  assert.ok(initial.map.units.every(u=>u.team==='blue'||['tower','base'].includes(u.kind)));
  await tap(host,'[data-game-action="resume"]');
  await until('ready ability',()=>guest.evaluate(()=>!document.querySelector('[data-cast="0"]').disabled));
  await tap(guest,'.companion canvas');
  const seatX=state=>state.map.units.find(u=>u.id===state.players[1].id).pos.x;
  await until('remote movement',()=>latest.players[1].destination && seatX(latest)!==seatX(initial));
  await tap(guest,'[data-cast="0"]');
  await until('skill cooldown',()=>latest.players[1].cooldowns[0]>0);
  await tap(guest,'.guest-stop');
  await until('hold',()=>!latest.players[1].destination);
  await tap(host,'[data-game-action="pause"]');
  await until('guest pause',()=>guest.evaluate(()=>document.querySelector('h1').textContent==='Host paused'));
  await tap(guest,'.guest-switch');
  await until('3D guest',()=>guest.evaluate(()=>!!document.querySelector('.in-world canvas.native-battlefield')),120000);
  await tap(host,'[data-game-action="resume"]');
  const start=latest.seconds;
  await until('live 3D guest',()=>latest.seconds>start+.5);
  await tap(guest,'.guest-switch');
  await until('return to map',()=>guest.evaluate(()=>document.querySelector('.guest-world').hidden));
  assert.deepEqual(guest.errors,[]);
  await guest.close();
  await until('bot handoff',()=>host.evaluate(()=>document.querySelector('.invite-status').textContent.includes('Bot resumed')));
  assert.deepEqual(host.errors,[]);
  console.log('Co-op passed with two isolated browsers, including movement, cast, hold and AI handoff.');
} finally {
  await second?.close();
  await first?.close();
  await server.close();
}
