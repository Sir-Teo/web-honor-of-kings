import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {createServer as createHttpServer} from 'node:http';
import {createServer} from 'vite';
import {launchTestBrowser} from './browser-test-session.mjs';
import {checkMatchControls} from './browser-match-checks.mjs';
import {checkSparkforgedChain} from './browser-sparkforged-checks.mjs';
import {checkSparkforgedVisual} from './browser-sparkforged-visual-checks.mjs';
import {checkSparkforgedLive} from './browser-sparkforged-live-checks.mjs';

const {values}=parseArgs({options:{hero:{type:'string'},url:{type:'string'},chrome:{type:'string'},headed:{type:'boolean',default:false},out:{type:'string'},match:{type:'boolean',default:false},sparkforged:{type:'boolean',default:false},'sparkforged-visual':{type:'boolean',default:false},'sparkforged-live':{type:'boolean',default:false}}});
assert.ok([values.match,values.sparkforged,values['sparkforged-visual'],values['sparkforged-live']].filter(Boolean).length<=1,'Choose one browser scenario');
const heroes=values.hero?[values.hero]:['arthur','angela','hou-yi'];
assert.ok(heroes.every(hero=>['arthur','angela','hou-yi'].includes(hero)),'Unknown hero');
const root=fileURLToPath(new URL('../',import.meta.url)),out=resolve(values.out??resolve(root,values.match?'artifacts/browser/match-smoke.json':values.sparkforged?'artifacts/browser/sparkforged-chain.json':values['sparkforged-visual']?'artifacts/browser/sparkforged-visual.json':values['sparkforged-live']?'artifacts/browser/sparkforged-live.json':'artifacts/browser/touch-smoke.json'));
await mkdir(dirname(out),{recursive:true});
const started=performance.now(),results=[];
let server,http,browser,launch,cleanup,failure;
const abort=new AbortController();
const closeServer=async()=>{await server?.close();if(http?.listening)await new Promise((resolve,reject)=>http.close(error=>error?reject(error):resolve()));};
const stop=async()=>{abort.abort();await launch?.then(browser=>browser.close(),()=>{});await browser?.close();await closeServer();process.exit(130);};
process.once('SIGINT',stop);process.once('SIGTERM',stop);

const receipt=page=>page.evaluate(()=>JSON.parse(document.querySelector('#report').dataset.receipt));
const click=(page,id)=>page.evaluate(id=>document.getElementById(id).click(),id);
async function openLab(hero){
  const url=new URL('tools/interaction/attack-input-scene.html',values.url.endsWith('/')?values.url:values.url+'/');
  url.search=new URLSearchParams({touch:'',hero}).toString();
  const page=await browser.page({url:url.href});
  try{
    await page.waitFor(`${hero} touch lab ready`,hero=>{
      const encoded=document.querySelector('#report')?.dataset.receipt;
      return !!encoded&&JSON.parse(encoded).hero===hero;
    },hero);
    await page.evaluate(()=>document.querySelector('#touch-controls').scrollIntoView({block:'start'}));
    return page;
  }catch(error){await page.close();throw error;}
}
const points=page=>page.evaluate(()=>Object.fromEntries([
  ['joystick','#touch-joystick .joystick-ring'],['skill','[data-skill]'],['attack','#touch-attack'],
].map(([name,selector])=>{const r=document.querySelector(selector).getBoundingClientRect();return[name,{x:r.left+r.width/2,y:r.top+r.height/2}];})));
function cleanPage(page){
  assert.deepEqual(page.errors,[],'Unexpected browser errors');
  assert.deepEqual(page.requests.filter(url=>/\.(?:png|jpe?g|webp|mesh|bin)(?:\?|$)/i.test(url)),[],'The input lab should not load graphics assets');
}

try{
  if(!values.url){
    // Vite treats port0 as its default port. Own the ephemeral HTTP listener
    // directly so a user's existing dev server never participates in this run.
    http=createHttpServer();
    await new Promise((resolve,reject)=>{http.once('error',reject);http.listen(0,'127.0.0.1',resolve);});
    const port=http.address().port;
    server=await createServer({root,logLevel:'error',clearScreen:false,server:{middlewareMode:true,hmr:{server:http,clientPort:port}}});
    http.on('request',server.middlewares);values.url=`http://127.0.0.1:${port}${server.config.base}`;
  }
  browser=await(launch=launchTestBrowser({executable:values.chrome,headed:values.headed,signal:abort.signal}));
  const probe=await browser.page();
  try{
    const payload={text:['quotes\'"','\n',String.fromCharCode(96),'$'+'(literal)'].join(' | ')};
    assert.deepEqual(await probe.evaluate(value=>value,payload),payload);
    await assert.rejects(probe.evaluate(()=>{throw new Error('expected evaluation probe');}),/expected evaluation probe/);
    await assert.rejects(probe.call('Runtime.evaluate',{expression:'new Promise(()=>{})',awaitPromise:true},50),/response timed out/);
    assert.throws(()=>probe.touch('touchEnd',[{id:1,x:0,y:0}]),/empty point list/);
  }finally{await probe.close();}
  if(values.match)await checkMatchControls(browser,values.url,heroes,results);
  else if(values.sparkforged)await checkSparkforgedChain(browser,values.url,heroes,results,dirname(out));
  else if(values['sparkforged-visual'])await checkSparkforgedVisual(browser,values.url,results,dirname(out));
  else if(values['sparkforged-live'])await checkSparkforgedLive(browser,values.url,results,dirname(out));
  else for(const hero of heroes){
    let page=await openLab(hero);
    try{
      const p=await points(page),move={id:1,x:p.joystick.x+30,y:p.joystick.y},skill={id:2,x:p.skill.x,y:p.skill.y};
      await page.touch('touchStart',[{id:1,...p.joystick}]);await page.touch('touchMove',[move]);
      const origin=(await receipt(page)).touch.position;await click(page,'step');
      assert.notDeepEqual((await receipt(page)).touch.position,origin,'Held joystick must move Game');
      await page.touch('touchStart',[move,skill]);await page.touch('touchMove',[move,{...skill,x:skill.x+20,y:skill.y-10}]);
      let state=await receipt(page);assert.ok(state.touch.joystickActive&&state.touch.skillActive&&state.touch.preview);assert.ok(state.touch.move.x>0);
      assert.deepEqual(state.skillResults,[]);
      await page.touch('touchEnd');await click(page,'step');state=await receipt(page);
      assert.equal(state.touch.joystickActive,false);assert.equal(state.touch.skillActive,false);assert.equal(state.touch.preview,null);
      assert.deepEqual(state.touch.move,{x:0,y:0});assert.deepEqual(state.skillResults,[{index:0,accepted:true}]);cleanPage(page);
      results.push({hero,case:'movement-and-skill-release',touch:state.touch,skillResults:state.skillResults});
    }finally{await page.close();}
    page=await openLab(hero);
    try{
      const p=await points(page),move={id:1,x:p.joystick.x+30,y:p.joystick.y},attack={id:2,...p.attack},skill={id:3,...p.skill};
      await page.touch('touchStart',[{id:1,...p.joystick}]);await page.touch('touchMove',[move]);
      await page.touch('touchStart',[move,attack]);await page.touch('touchStart',[move,attack,skill]);
      let state=await receipt(page);assert.ok(state.touch.joystickActive&&state.touch.skillActive);
      await click(page,'pause');state=await receipt(page);assert.equal(state.paused,true);
      assert.equal(state.touch.joystickActive,false);assert.equal(state.touch.skillActive,false);assert.deepEqual(state.touch.move,{x:0,y:0});
      await page.touch('touchEnd');await click(page,'pause');await click(page,'step');state=await receipt(page);
      assert.deepEqual(state.inputs,[]);assert.deepEqual(state.skillResults,[]);assert.equal(state.input.attack,false);
      const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,
        heights:[...document.querySelectorAll('button')].filter(e=>!e.closest('[hidden]')).map(e=>e.getBoundingClientRect().height)}));
      assert.equal(layout.width,390);assert.equal(layout.scroll,390);assert.ok(layout.heights.every(height=>height>=44));cleanPage(page);
      results.push({hero,case:'pause-clears-three-controls',touch:state.touch,layout});
    }finally{await page.close();}
  }
}catch(error){failure=error.stack??String(error);cleanup=error.browserCleanup;process.exitCode=1;}
finally{
  try{cleanup=(await browser?.close())??cleanup;}catch(error){failure??=error.stack;process.exitCode=1;}
  await closeServer();process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);
  const report={scope:values.match?'Owned desktop Chrome match screen; CDP keyboard with controlled RAF, real Game, graphics loading/rendering stubbed. No phone/GPU benchmark.':values.sparkforged?'Owned desktop Chrome390px simulation lab; real CDP touch, catalog transactions, current Game attacks, replay and rewind. Diagnostic canvas, no native graphics/phone benchmark.':values['sparkforged-visual']?'Owned desktop Chrome source beam inspector; actual WebGL material, atlas/framebuffer pixels and prepared native mesh fixtures at1024px/390px. No native display or phone/GPU benchmark.':values['sparkforged-live']?'Owned desktop Chrome Game to NativeBattlefield source beam WebGL checks; scene map/model/overhead loading omitted, browser fallback actor roots, no native display or phone benchmark.':'Owned desktop Chrome input lab; CDP touch starts/moves/all-finger end; manual Game steps. No phone/GPU benchmark.',
    results,cleanup,origin:values.url,ownedServerClosed:http?!http.listening:null,wallMs:performance.now()-started,failure:failure??null};
  await mkdir(dirname(out),{recursive:true});await writeFile(out,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({cases:results.length,wallMs:Math.round(report.wallMs),cleanup,out,failure:failure??null}));
}
