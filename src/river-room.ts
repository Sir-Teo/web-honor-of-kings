import type {Game} from './game';
import {getHero} from './heroes';
import type {HeroId} from './heroes';
import type {Point,Team} from './types';
import {watchLabel} from './river-watch';
import {drawLaneMap, type MapScene} from './lane-map';
import './river-room.css';

type Command = Parameters<Game['companionCommand']>[0];
type Frame = {
  map:MapScene; heroId:HeroId; hp:number; maxHp:number; level:number; respawn:number;
  items:number; skills:number[]; cooldowns:number[]; seconds:number; paused:boolean;
  winner:Team|null; score:number[];
};
const socket = () => new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/river-room');

function frame(game:Game): Frame | null {
  const scene=game.sceneState();
  const guest=scene.units.find(u=>u.id===scene.watch?.guestId);
  if (!guest?.heroId) return null;
  const units=scene.units.filter(u=>u.kind!=='monster').map(({pos,team,id,kind,hp,maxHp,dead})=>
    ({pos,team,id,kind,hp,maxHp,dead,player:id===guest.id}));
  const hud=game.snapshot();
  return {
    map:{world:scene.world,units,player:units.find(u=>u.player)!,watch:scene.watch},
    heroId:guest.heroId,hp:guest.hp,maxHp:guest.maxHp,level:guest.level,respawn:guest.respawn,
    items:guest.inventory.length,skills:guest.skillRanks,cooldowns:guest.cooldowns,seconds:Math.floor(scene.time),
    paused:game.isPaused,winner:hud.result,score:[hud.blueKills,hud.redKills],
  };
}

export function mountHost(game:Game, root:HTMLElement, signal:AbortSignal, terrain:()=>HTMLCanvasElement|undefined) {
  const button=root.querySelector<HTMLButtonElement>('.invite-action')!;
  const status=root.querySelector<HTMLElement>('.invite-status')!;
  const link=root.querySelector<HTMLInputElement>('input')!;
  let ws:WebSocket|undefined, sequence=0, received=-1, playing=false;
  function disconnect() {
    const old=ws;ws=undefined;old?.close();
    game.setCompanion(false);playing=false;link.hidden=true;link.value='';
    button.textContent='Host co-op';status.textContent='';
  }
  let sentPause=false;
  function update(first=false) {
    if(!playing || ws?.readyState!==WebSocket.OPEN || ws.bufferedAmount>32768)return;
    if (!first && game.isPaused && sentPause) return;
    const data=frame(game);
    if (!data) return;
    // The map is static. Send its terrain once, never in the update loop.
    const ground=first ? terrain()?.toDataURL('image/jpeg',.72) : undefined;
    const message={type:'state',sequence:sequence++,data};
    const encoded=JSON.stringify({...message,ground});
    ws.send(encoded.length<65000 ? encoded : JSON.stringify(message));
    sentPause=game.isPaused;
  }
  const timer=window.setInterval(update,125);
  signal.addEventListener('abort',()=>{clearInterval(timer);disconnect();},{once:true});
  link.onclick=async()=>{
    link.select();
    try {await navigator.clipboard.writeText(link.value);status.textContent='Link copied · Resume to play';}
    catch {status.textContent='Copy the selected link to invite a teammate.';}
  };
  button.onclick=()=>{
    if(ws){disconnect();return;}
    const client=ws=socket();
    status.textContent='Opening a room…';button.textContent='Close room';
    client.onopen=()=>client.send(JSON.stringify({type:'create'}));
    client.onclose=()=>{
      if(client!==ws)return;
      disconnect();status.textContent='Room unavailable. Use the development or preview server.';
    };
    client.onmessage=event=>{
      if(client!==ws)return;
      const msg=JSON.parse(event.data);
      if(msg.type==='created'){
        link.value=location.origin+location.pathname+'#join='+msg.key;link.hidden=false;
        status.textContent='Tap the link to copy · One teammate';
      }else if(msg.type==='joined'){
        playing=true;received=-1;game.setCompanion(true);update(true);
        status.textContent='Teammate online · Resume to play';
      }else if(msg.type==='left'){
        playing=false;game.setCompanion(false);status.textContent='Teammate left · Bot resumed';
      }else if(playing && msg.type==='command' && msg.sequence>received && msg.command){
        received=msg.sequence;
        game.companionCommand(msg.command);
      }
    };
  };
}

export function mountCompanion(root:HTMLElement,key:string) {
  root.innerHTML=`<main class="companion">
    <section><canvas width="880" height="880" aria-label="Tap to move your hero"></canvas></section>
    <aside>
      <header><span>RIVER WATCH · CO-OP</span><a href="${location.pathname}">Leave</a></header>
      <h1>Connecting…</h1>
      <div class="guest-vitals"><img alt=""><div><strong></strong><progress max="1" value="0"></progress><span></span></div></div>
      <div class="guest-site"></div>
      <p>Tap the map to move. Your green hero attacks automatically. Skills aim at nearby enemies or your destination.</p>
      <div class="guest-controls">${['Q','E','R'].map((k,i)=>`<button data-cast="${i}"><img alt=""/><b>${k}</b></button>`).join('')}<button class="guest-stop">Hold</button></div>
      <button class="guest-retry" hidden>Reconnect</button>
    </aside></main>`;
  const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
  const chart=q<HTMLCanvasElement>('canvas'),ctx=chart.getContext('2d',{alpha:false,willReadFrequently:true})!;
  const terrain=new Image();
  const skills=[...root.querySelectorAll<HTMLButtonElement>('[data-cast]')];
  const ws=socket();
  let received=-1,sequence=0,current:Frame|undefined;
  const send=(command:Command)=>{
    if(ws.readyState===WebSocket.OPEN && current && !current.winner && !current.paused)
      ws.send(JSON.stringify({type:'command',sequence:sequence++,command}));
  };
  ws.onopen=()=>ws.send(JSON.stringify({type:'join',key}));
  let drawRequest=0;
  ws.onclose=event=>{
    cancelAnimationFrame(drawRequest);
    if(current?.winner)return;
    q('h1').textContent=event.code===1008?'Room full or expired':'Connection closed';
    q('.guest-retry').hidden=false;
  };
  q('.guest-retry').onclick=()=>location.reload();
  ws.onmessage=event=>{
    const msg=JSON.parse(event.data);
    if(msg.type==='joined'){q('h1').textContent='Waiting for host…';return;}
    if(msg.type!=='state' || msg.sequence<=received || !msg.data?.map?.watch)return;
    received=msg.sequence;
    if(!terrain.src && typeof msg.ground==='string' && msg.ground.startsWith('data:image/jpeg;base64,')) {
      terrain.onload=requestDraw;
      terrain.src=msg.ground;
    }
    current=msg.data;
    requestDraw();
  };
  // A slow display only needs the most recent snapshot. Queuing draws for
  // every received message otherwise delays both input and network events.
  function requestDraw() {
    if (!drawRequest && ws.readyState===WebSocket.OPEN) drawRequest=requestAnimationFrame(draw);
  }
  window.addEventListener('resize',requestDraw);
  function draw() {
    drawRequest=0;
    if (!current) return;
    const data=current;
    const hero=getHero(data.heroId), watch=data.map.watch!;
    const size=Math.min(1000,Math.ceil(chart.clientWidth*devicePixelRatio));
    if (size!==chart.width) chart.width=chart.height=size;
    ctx.fillStyle='#102e3e';ctx.fillRect(0,0,size,size);
    if(terrain.naturalWidth)ctx.drawImage(terrain,.0525*size,.0525*size,.895*size,.895*size);
    drawLaneMap(ctx,data.map,null,'mid');
    q('h1').textContent=data.winner?(data.winner==='blue'?'Victory':'Defeat'):data.paused?'Host paused':
      data.respawn>0?'Respawn · '+Math.ceil(data.respawn)+'s':data.score.join('  –  ')+'   ·   '+Math.floor(data.seconds/60)+':'+String(data.seconds%60).padStart(2,'0');
    q('.guest-vitals strong').textContent=hero.name+' · Lv '+data.level+' · '+data.items+'/6 items';
    q<HTMLProgressElement>('progress').value=data.hp/data.maxHp;
    q('.guest-vitals span').textContent=Math.ceil(data.hp)+' / '+data.maxHp+' HP';
    q('.guest-site').textContent=watch.site.name+' · '+watchLabel(watch);
    const portrait=q<HTMLImageElement>('.guest-vitals img');
    if(!portrait.src)portrait.src=hero.portrait;
    skills.forEach((b,i)=>{
      const icon=b.querySelector('img')!;
      if(!icon.src)icon.src=hero.skills[i].icon;
      b.title=hero.skills[i].name;
      b.disabled=!data.skills[i] || data.cooldowns[i]>0 || data.paused || data.respawn>0 || !!data.winner;
      b.querySelector('b')!.textContent=!data.skills[i]?'–':data.cooldowns[i]>0?String(Math.ceil(data.cooldowns[i])):['Q','E','R'][i];
    });
  }
  chart.onclick=e=>{
    if (!current) return;
    const r=chart.getBoundingClientRect();
    const norm=(v:number)=>Math.max(0,Math.min(1,(400*v-21)/358));
    const point:Point={x:norm((e.clientX-r.left)/r.width)*current.map.world.width,y:norm((e.clientY-r.top)/r.height)*current.map.world.height};
    send({kind:'move',point});
  };
  skills.forEach((b,slot)=>b.onclick=()=>send({kind:'cast',slot}));
  q('.guest-stop').onclick=()=>send({kind:'stop'});
  window.addEventListener('keydown',e=>{
    if(e.repeat)return;
    const i=['q','e','r'].indexOf(e.key.toLowerCase());
    if(i>=0)skills[i].click();
  });
  window.addEventListener('pagehide',()=>ws.close(),{once:true});
}
