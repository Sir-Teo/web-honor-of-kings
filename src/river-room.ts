import type {Game} from './game';
import {pickHero} from './river-roster';
import type {Point} from './types';
import {watchLabel} from './river-watch';
import {teamFrame,localFrame,type LocalFrame} from './river-sync';
import {drawLaneMap} from './lane-map';
import './river-room.css';

type Command=Parameters<Game['companionCommand']>[0];
const socket=()=>new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/river-room');

export function mountHost(game:Game,root:HTMLElement,signal:AbortSignal,terrain:()=>HTMLCanvasElement|undefined){
  const button=root.querySelector<HTMLButtonElement>('.invite-action')!;
  const status=root.querySelector<HTMLElement>('.invite-status')!;
  const panel=root.querySelector<HTMLElement>('.invite-links')!;
  const links=[...panel.querySelectorAll('input')];
  const seats=game.watch!.seats;
  let ws:WebSocket|undefined,sequence=0,sendTerrain=false,sentPause=false;
  function disconnect(){
    const old=ws;ws=undefined;old?.close();
    for(const slot of seats.keys())game.setCompanion(false,slot);
    panel.hidden=true;
    links.forEach(link=>link.value='');
    button.textContent='Host 5v5';status.textContent='';
  }
  function update(){
    if(!seats.size||ws?.readyState!==WebSocket.OPEN||ws.bufferedAmount>131072)return;
    if(!sendTerrain && game.isPaused && sentPause)return;
    const ground=sendTerrain?terrain()?.toDataURL('image/jpeg',.72):undefined;
    for(const team of ['blue','red'] as const){
      const data=teamFrame(game,team);
      if(!data)continue;
      ws.send(JSON.stringify({type:'state',team,sequence:sequence++,data,ground}));
    }
    sentPause=game.isPaused;
    sendTerrain=false;
  }
  const timer=window.setInterval(update,125);
  signal.addEventListener('abort',()=>{clearInterval(timer);disconnect();},{once:true});
  links.forEach((link,i)=>link.onclick=async()=>{
    link.select();
    try{await navigator.clipboard.writeText(link.value);status.textContent=(i?'Red':'Blue')+' link copied · Resume to play';}
    catch{status.textContent='Copy the selected link to invite a player.';}
  });
  button.onclick=()=>{
    if(ws){disconnect();return;}
    const client=ws=socket();
    status.textContent='Opening a room…';button.textContent='Close room';
    client.onopen=()=>client.send(JSON.stringify({type:'create',match:true}));
    client.onclose=()=>{
      if(client!==ws)return;
      disconnect();status.textContent='Room unavailable. Use the development or preview server.';
    };
    client.onmessage=event=>{
      if(client!==ws)return;
      const msg=JSON.parse(event.data);
      if(msg.type==='created'){
        links.forEach((link,i)=>link.value=location.origin+location.pathname+'#join='+(i?msg.redKey:msg.key));
        panel.hidden=false;
        status.textContent='Tap a team link to copy · Blue 1/5 · Red 0/5';
      }else if(msg.type==='joined'||msg.type==='left'){
        game.setCompanion(msg.type==='joined',msg.slot);
        sendTerrain=true;
        const blue=[...seats.values()].filter(s=>s.team==='blue').length;
        status.textContent=(msg.type==='left'?'Bot resumed':'Player joined')+' · Blue '+(blue+1)+'/5 · Red '+(seats.size-blue)+'/5';
      }else if(msg.type==='command' && msg.command){
        game.companionCommand(msg.command,msg.slot);
      }
    };
  };
}

export function mountCompanion(root:HTMLElement,key:string) {
  root.innerHTML=`<main class="companion">
    <section><canvas width="880" height="880" aria-label="Tap to move your hero"></canvas></section>
    <div class="guest-world" hidden></div>
    <aside>
      <header><span>RIVER WATCH</span><button class="guest-switch" disabled>3D view</button><a href="${location.pathname}">Leave</a></header>
      <h1>Connecting…</h1>
      <div class="guest-vitals"><img alt=""><div><strong></strong><progress max="1" value="0"></progress><span></span></div></div>
      <div class="guest-site"></div>
      <p>Tap to move or use WASD. Your green hero attacks automatically. Drag a skill onto a target to aim.</p>
      <div class="guest-controls">${['Q','E','R'].map((k,i)=>`<button data-cast="${i}"><img alt=""/><b>${k}</b></button>`).join('')}<button class="guest-stop">Hold</button></div>
      <button class="guest-retry" hidden>Reconnect</button>
    </aside></main>`;
  const q=<T extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<T>(s)!;
  const chart=q<HTMLCanvasElement>('canvas'),ctx=chart.getContext('2d',{alpha:false,willReadFrequently:true})!;
  const terrain=new Image();
  const skills=[...root.querySelectorAll<HTMLButtonElement>('[data-cast]')];
  const ws=socket();
  let received=-1,sequence=0,current:LocalFrame|undefined,slot=0;
  const send=(command:Command)=>{
    if(ws.readyState===WebSocket.OPEN && current && !current.winner && !current.paused)
      ws.send(JSON.stringify({type:'command',sequence:sequence++,command}));
  };
  const world=q('.guest-world');
  const switcher=q<HTMLButtonElement>('.guest-switch');
  let view:Awaited<ReturnType<typeof import('./river-view')['mountRiverView']>>|undefined;
  function toggleWorld(active:boolean){
    world.hidden=!active;
    q('.companion').classList.toggle('in-world',active);
    switcher.textContent=active?'Map view':'3D view';
    requestDraw();
  }
  switcher.onclick=async()=>{
    if(view){toggleWorld(world.hidden);return;}
    switcher.disabled=true;switcher.textContent='Loading…';
    try{
      const mod=await import('./river-view');
      view=await mod.mountRiverView(world,point=>send({kind:'move',point}));
      if(ws.readyState!==WebSocket.OPEN){view.dispose();return;}
      toggleWorld(true);
    }catch{switcher.textContent='Retry 3D';}
    finally{switcher.disabled=false;}
  };
  ws.onopen=()=>ws.send(JSON.stringify({type:'join',key}));
  let drawRequest=0;
  ws.onclose=event=>{
    if(current?.winner){draw();return;}
    toggleWorld(false);view?.dispose();
    switcher.disabled=true;
    cancelAnimationFrame(drawRequest);
    q('h1').textContent=event.code===1008?'Room full or expired':'Connection closed';
    q('.guest-retry').hidden=false;
  };
  q('.guest-retry').onclick=()=>location.reload();
  ws.onmessage=event=>{
    const msg=JSON.parse(event.data);
    if(msg.type==='joined'){slot=msg.slot;q('h1').textContent='Waiting for host…';return;}
    if(msg.type!=='state' || msg.sequence<=received || !msg.data?.map?.watch)return;
    received=msg.sequence;
    if(!terrain.src && typeof msg.ground==='string' && msg.ground.startsWith('data:image/jpeg;base64,')) {
      terrain.onload=requestDraw;
      terrain.src=msg.ground;
    }
    const next=localFrame(msg.data,slot);
    if(!next)return;
    if(!current)switcher.disabled=false;
    current=next;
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
    const hero=pickHero(data.heroId), watch=data.map.watch;
    if(!world.hidden)view?.update(data);
    q('header span').textContent=data.team.toUpperCase()+' · '+(watch.humans.length+1)+'/10';
    const size=Math.min(1000,Math.ceil(chart.clientWidth*devicePixelRatio));
    if (size!==chart.width) chart.width=chart.height=size;
    ctx.fillStyle='#102e3e';ctx.fillRect(0,0,size,size);
    if(terrain.naturalWidth)ctx.drawImage(terrain,.0525*size,.0525*size,.895*size,.895*size);
    drawLaneMap(ctx,data.map,null,'mid');
    q('h1').textContent=data.winner?(data.winner===data.team?'Victory':'Defeat'):data.paused?'Host paused':
      data.respawn>0?'Respawn · '+Math.ceil(data.respawn)+'s':data.score.join('  –  ')+'   ·   '+Math.floor(data.seconds/60)+':'+String(Math.floor(data.seconds)%60).padStart(2,'0');
    q('.guest-vitals strong').textContent=hero.name+' · Lv '+data.level+' · '+data.items+'/6 items';
    q<HTMLProgressElement>('progress').value=data.hp/data.maxHp;
    q('.guest-vitals span').textContent=Math.ceil(data.hp)+' / '+data.maxHp+' HP · '+Math.floor(data.map.player.mana??0)+' MP';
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
  function aim(x:number,y:number){
    if(!current)return;
    const r=chart.getBoundingClientRect();
    if(x<r.left||x>r.right||y<r.top||y>r.bottom)return world.hidden?undefined:view?.point(x,y);
    const norm=(v:number)=>Math.max(0,Math.min(1,(400*v-21)/358));
    return {x:norm((x-r.left)/r.width)*current.map.world.width,y:norm((y-r.top)/r.height)*current.map.world.height};
  }
  chart.onclick=e=>{
    const point=aim(e.clientX,e.clientY);
    if(point)send({kind:'move',point});
  };
  let pointer:Point|undefined;
  window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')pointer=aim(e.clientX,e.clientY);});
  skills.forEach((b,slot)=>{
    b.onpointerdown=e=>{if(!b.disabled)b.setPointerCapture(e.pointerId);};
    b.onpointerup=e=>{
      if(!b.hasPointerCapture(e.pointerId)||b.disabled)return;
      const r=b.getBoundingClientRect();
      const tap=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
      const target=tap?undefined:aim(e.clientX,e.clientY);
      if(tap||target)send({kind:'cast',slot,aim:target});
    };
    b.onclick=e=>{if(!e.detail)send({kind:'cast',slot,aim:pointer});};
  });
  const held=new Set<string>();
  function steer(){
    if(!held.size||!current)return;
    const x=Number(held.has('d'))-Number(held.has('a')),y=Number(held.has('s'))-Number(held.has('w'));
    const {player,world}=current.map;
    send({kind:'move',point:{x:Math.max(0,Math.min(world.width,player.pos.x+115*x)),y:Math.max(0,Math.min(world.height,player.pos.y+77*y))}});
  }
  const timer=window.setInterval(steer,150);
  function stop(){held.clear();send({kind:'stop'});}
  q('.guest-stop').onclick=stop;
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    const key=e.key.toLowerCase(),i=['q','e','r'].indexOf(key);
    if(i>=0)skills[i].click();
    if(['w','a','s','d'].includes(key)){held.add(key);steer();}
    if(key===' ')stop();
  });
  window.addEventListener('keyup',e=>{if(held.delete(e.key.toLowerCase())&&!held.size)stop();});
  window.addEventListener('blur',()=>{if(held.size)stop();});
  window.addEventListener('pagehide',()=>{clearInterval(timer);view?.dispose();ws.close();},{once:true});
}
