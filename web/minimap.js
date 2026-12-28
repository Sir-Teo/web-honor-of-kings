import {routeOrder,routeOrigin} from './respawn.js'
import {infoControls} from './assets/battle-info.js'
import {spiritVisible,spiritIcon,spiritDestination,spiritContact,watchRadius,dispelDuration} from './vision-spirit.js'
import {visibleCoins} from './roaming.js'
import {nextPit,rallyWindow} from './river.js'
import {arrivingSite} from './river-clock.js'
import {knownCampSeconds} from './jungle.js'
import {primarySignal,raisedSignal} from './signal-recording.js'
import {openingAvailable,openingStops,openingPlan,followOpening} from './lanes.js'
import {commands,signalIcon,specialSignals,visibleTroop} from './signals.js'
import {defeatVisible,fullSight,inSight,sightTeam,teamEffectVisible} from './vision.js'
import {airSupport,supportDistance} from './projectiles.js'
import {lowHealth} from './allies.js'
import {channelForecast,drawArrival} from './portal-preview.js'
import {portalProgress} from './portal.js'
import {defeatFrame,mapPulses,signalFrame} from './map-motion.js'

// Keep the horizontal bearing. Use the space over a stack of health bars
// or just below the marked point. Reserve the largest pulse for the entire
// call so its icon never oscillates across a bar as the sprite grows.
export function signalSlot(x,y,preferred,occupied,w,h){
  if(x<0||x>w||y<0||y>h)return
  for(const r of [19,13]){
    const pad=Math.ceil(r*1.16)+1
    const overlaps=(cy,b)=>x+pad>b.left&&x-pad<b.right&&cy+pad>b.top&&cy-pad<b.bottom
    let above=preferred
    for(let i=0;i<occupied.length;i++){
      const b=occupied.find(b=>overlaps(above,b))
      if(!b)break
      above=b.top-pad
    }
    for(const cy of [above,y+pad+6]){
      if(cy<pad||cy>h-pad||cy<preferred-48||occupied.some(b=>overlaps(cy,b)))continue
      occupied.push({left:x-pad,right:x+pad,top:cy-pad,bottom:cy+pad})
      return {cy,r}
    }
  }
}

// Share the APK icon, wave clock and marker offset with the replay map.
// A paused replay may draw just once, so let it wait for image decoding.
export function signalPainter(ctx,icons,size,reduced,pending){
  const scale=size/100,ratio=size/240,pulses=mapPulses(pending)
  for(const type of [...commands.map(([key])=>key),...specialSignals]){
    const img=new Image()
    img.src='assets/signal-'+type+'.png'
    icons[type]=img
    pending?.push(img.decode())
  }
  function mark(pen,img,x,y,r,alpha){
    pen.save()
    pen.shadowColor='#04152a';pen.shadowBlur=6
    pen.globalAlpha=alpha
    pen.drawImage(img,x-r,y-r,r*2,r*2)
    pen.restore()
  }
  return (call,time,field,screen,bars,occupied,w,h)=>{
    const frame=signalFrame(call,time,reduced?.matches)
    if(!frame)return
    const icon=icons[call.icon??signalIcon(call)]
    const img=icon?.naturalWidth?icon:icons[call.type]
    if(!img?.naturalWidth)return
    const raised=call.raised??raisedSignal(call)
    const mx=call.x*scale,my=call.y*scale+(raised?(call.y*scale<32*ratio?21:-21)*ratio:0)
    const r=(raised?10:15)*ratio
    pulses(ctx,call.type,frame.waves,mx,my,2*r)
    mark(ctx,img,mx,my,r,frame.alpha)
    if(!field)return
    const [x,y]=screen(call)
    const bar=call.heroTarget&&bars.find(b=>b.u===call.heroTarget)
    if(call.heroTarget&&!bar)return
    const fieldY=bar?bar.y-(bar.channel||bar.selection?50:32):y-36
    const slot=signalSlot(x,y,fieldY,occupied,w,h)
    if(!slot)return
    const pulse=reduced?.matches?1:1+.16*Math.sin((time-call.at)*9)
    mark(field,img,x,slot.cy,slot.r*pulse,reduced?.matches?frame.alpha:Math.min(1,2*(call.until-time)))
  }
}

// Replays show the full battlefield. Live enemy exits and all arrivals
// still respect team vision at the destination.
export function portalPainter(ctx,icons,size,game,reduced){
  const {player}=game,scale=size/100
  const visible=p=>fullSight(game)||inSight(game,p,sightTeam(game))
  function entrance({x,y},ready){
    if(!icons.portal.naturalWidth)return
    ctx.save()
    ctx.globalAlpha=ready>game.time?.45:1
    ctx.drawImage(icons.portal,x*scale-10,y*scale-10,20,20)
    ctx.restore()
  }
  function exit(channel){
    const {u,v}=channel,allied=u.team===player.team
    if(!teamEffectVisible(game,u.team,v))return
    const idle=icons.exit,lit=icons['exit-lit']
    if(!idle.naturalWidth||!lit.naturalWidth)return
    const plan=u===player&&channelForecast(game)
    const x=v.x*scale,y=v.y*scale
    const start=-Math.PI/2,end=start+2*Math.PI*portalProgress(channel,game.time)
    ctx.drawImage(idle,x-11,y-11,22,22)
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.arc(x,y,16,start,end)
    ctx.clip()
    ctx.drawImage(lit,x-11,y-11,22,22)
    ctx.restore()
    ctx.beginPath()
    ctx.arc(x,y,12,end,start+2*Math.PI)
    ctx.strokeStyle=allied&&!plan?.defense&&!plan?.lostAt?'#96ffff':'#ff7973'
    ctx.lineWidth=2
    ctx.stroke()
    if(plan)drawArrival(ctx,plan,scale,lit,true)
  }
  function arrival(f){
    const ring=icons[f.portalTeam===player.team?'hp-blue':'hp-red']
    if(!ring.naturalWidth||!visible(f.p))return
    const age=(game.time-f.start)/f.duration
    if(age<0||age>=1)return
    const r=reduced?.matches?18:16+9*age
    ctx.save()
    if(!reduced?.matches)ctx.globalAlpha=1-age
    ctx.drawImage(ring,9,9,66,66,f.p.x*scale-r,f.p.y*scale-r,2*r,2*r)
    ctx.restore()
  }
  return {entrance,exit,arrival}
}

// Keep the atlas registration and flight bearings identical on both maps.
// Only a completed replay has full vision of both sides.
export function flightPainter(ctx,icons,size,game,reduced){
  const scale=size/100,player=game.player
  function projectile(a,rocket){
    const allied=a.u.team===player.team
    if(!teamEffectVisible(game,a.u.team,a))return
    const side=allied?'blue':'red',track=icons['track-'+side]
    const img=rocket?icons['rocket-'+side]:icons.arrow
    if(!img.naturalWidth)return
    ctx.save()
    ctx.translate(a.x*scale,a.y*scale)
    ctx.rotate(Math.atan2(a.dy,a.dx))
    if(track.naturalWidth)ctx.drawImage(track,-26,-4,20,8)
    // The blue rocket points right in the atlas and the red one points up.
    if(rocket&&!allied)ctx.rotate(Math.PI/2)
    if(rocket&&!allied)ctx.drawImage(img,-5,-10,10,20)
    else ctx.drawImage(img,-10,rocket?-5:-6,20,rocket?10:12)
    ctx.restore()
  }
  function stripGuide(x,y,dx,dy,reach,width,hit,pen=ctx,units=scale){
    const distance=reach*units
    if(distance<=0)return
    const strip=icons[hit?'aim-red':'aim-normal']
    pen.save()
    pen.translate(x*units,y*units)
    pen.rotate(Math.atan2(dy,dx))
    const half=width*units
    if(strip.naturalWidth){
      // Extend the straight tail while keeping the flare near the contact.
      const head=Math.min(distance,half*5)
      if(head<distance)pen.drawImage(strip,0,0,12,29,0,-half,distance-head,2*half)
      pen.drawImage(strip,12,0,60,29,distance-head,-half,head,2*half)
    }else{
      pen.beginPath();pen.moveTo(0,0);pen.lineTo(distance,0)
      pen.strokeStyle=hit?'#ff746c':'#ffda82';pen.lineWidth=3;pen.stroke()
    }
    pen.restore()
  }
  function circle(x,y,radius,pen=ctx,units=scale){
    const arc=icons['aim-circle']
    if(!arc.naturalWidth)return
    const r=radius*units
    pen.save()
    pen.translate(x*units,y*units)
    // Map_Skill_Indicator_Circle contains only the lower left quadrant.
    for(let i=0;i<4;i++){
      pen.drawImage(arc,-r,0,r,r)
      pen.rotate(Math.PI/2)
    }
    pen.restore()
  }
  function struck(f){
    const {team,x,y}=f.mapHit
    if(!fullSight(game)&&team!==sightTeam(game)||!icons.struck.naturalWidth)return
    const progress=(game.time-f.start)/f.duration
    if(progress<0||progress>=1)return
    const r=reduced?.matches?17:15+6*progress
    ctx.save()
    ctx.globalAlpha=reduced?.matches ? .6 : Math.min(1,2*(1-progress))
    ctx.drawImage(icons.struck,x*scale-r,y*scale-r,2*r,2*r)
    ctx.restore()
  }
  function support(ship){
    const left=ship.until-game.time
    if(!fullSight(game)&&ship.team!==sightTeam(game)||left<=0)return
    const distance=airSupport.reach-supportDistance(airSupport.duration-left)
    ctx.save()
    ctx.globalAlpha=.8
    circle(ship.x,ship.y,ship.range)
    stripGuide(ship.x,ship.y,ship.dx,ship.dy,distance,1.5,false)
    ctx.restore()
  }
  return {projectile,stripGuide,circle,struck,support}
}

// Map_SupportCoin uses a centered 10 by 10 pixel sprite. The map shows
// only the active holder's own pickups. Markers do not grant vision.
export function coinMarkers(ctx,icon,drops,size){
  if(!drops?.length||!icon.naturalWidth)return
  const scale=size/100
  for(const d of drops)ctx.drawImage(icon,d.x*scale-5,d.y*scale-5,10,10)
}

export function paintShadowPaths(ctx,paths,team,scale){
  for(const path of paths)if(path){
    ctx.save()
    ctx.beginPath()
    for(const point of path.points)ctx.lineTo(point.x*scale,point.y*scale)
    ctx.lineCap=ctx.lineJoin='round'
    ctx.strokeStyle=path.team===team?'#b775ff99':'#ed526999'
    ctx.lineWidth=8*scale;ctx.stroke()
    ctx.restore()
  }
}

// The short forecast ends at the first contact with the defense circle.
// Keep the interior clear so heroes and actual attack signals stay legible.
function pressurePreview(ctx,game,scale){
  const run=game.input.pressure
  if(!run||!run.d.hp||!run.m.hp||run.m.flight||!run.siege&&!visibleTroop(game,run.m))return
  const {d,points,blocker}=run
  if(run.siege&&blocker&&!visibleTroop(game,blocker))return
  ctx.save()
  ctx.beginPath()
  ctx.arc(d.x*scale,d.y*scale,d.range*scale,0,Math.PI*2)
  if(points.length>1){
    ctx.moveTo(points[0].x*scale,points[0].y*scale)
    for(const p of points.slice(1))ctx.lineTo(p.x*scale,p.y*scale)
  }
  ctx.lineWidth=3
  ctx.strokeStyle='#331c32d9'
  ctx.stroke()
  ctx.setLineDash([4,3])
  ctx.lineWidth=1.7
  ctx.strokeStyle=blocker?'#ffb562':run.siege?'#8effe9':run.seconds?'#ffdc8d':'#ff8376'
  ctx.stroke()
  if(blocker){
    // Mark the current enemy, never a projected position in fog.
    const enemy=run.siege?blocker:run.m
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(enemy.x*scale,enemy.y*scale,8,0,Math.PI*2)
    ctx.lineWidth=4
    ctx.strokeStyle='#30131dec'
    ctx.stroke()
    ctx.lineWidth=2
    ctx.strokeStyle='#ffb562'
    ctx.stroke()
  }
  ctx.restore()
}

export function sightMask(size,pad=0){
  const scale=size/100
  const fog=document.createElement('canvas')
  fog.dataset.layer='fog'
  fog.width=fog.height=size+2*pad
  const mask=fog.getContext('2d')
  mask.translate(pad,pad)
  function sightDisc(inner){
    const disc=document.createElement('canvas')
    disc.width=disc.height=96
    const light=disc.getContext('2d')
    const edge=light.createRadialGradient(48,48,inner,48,48,48)
    edge.addColorStop(0,'black');edge.addColorStop(1,'transparent')
    light.fillStyle=edge;light.fillRect(0,0,96,96)
    return disc
  }
  const soft=sightDisc(34),sharp=sightDisc(46)
  let halo,revision
  fog.addEventListener('contextrestored',()=>{revision=undefined})
  function clear(x,y,r){
    mask.drawImage(halo,(x-r)*scale,(y-r)*scale,2*r*scale,2*r*scale)
  }
  function prepare(sight,sharpEdge=false){
    // Multiple draws can share a tick. Keep the mask while the circles
    // and edge style are unchanged, including while the camera pans.
    const disc=sharpEdge?sharp:soft
    if(revision===sight.revision&&halo===disc)return
    revision=sight.revision
    halo=disc
    mask.globalCompositeOperation='source-over'
    mask.fillStyle='#061027';mask.fillRect(-pad,-pad,fog.width,fog.height)
    mask.globalCompositeOperation='destination-out'
    sight.each(clear)
  }
  return {fog,prepare}
}

// A low resolution sight mask is shared by the map and the field overlay.
export function minimap(ctx,ground,game,portraits,flight=game,reduced,guide){
  const size=ctx.canvas.width,scale=size/100
  // At 30° FOV the far corners of a portrait view reach 49 map units.
  // Extend the same sight mask across the scenery, cropping only for radar.
  const pad=Math.ceil(size*.5)
  const {fog,prepare}=sightMask(size,pad)
  const prepareFog=sight=>prepare(sight,game.settings.visionRange)
  const {player}=game
  const badge=new Image()
  badge.src='assets/branch-'+guide.key+'.png'
  const clampBadge=v=>Math.max(14,Math.min(size-14,v*scale))
  const end=guide.points.at(-1),badgeX=clampBadge(end.x),badgeY=clampBadge(end.y)
  const orders={
    available:()=>openingAvailable(game,guide),
    follow:()=>followOpening(game,guide),
    openingPlan:()=>openingPlan(game,guide),
    hit:p=>badge.naturalWidth&&orders.available()&&Math.hypot(p.x*scale-badgeX,p.y*scale-badgeY)<=12,
    destination(p,append,attackMove){
      if(!append&&orders.hit(p)){
        const points=openingStops(game,guide)
        if(points.length)return {points,key:guide,label:'Opening route'}
      }
      if(!attackMove)for(const d of game.dew){
        if(d.tower.hp&&d.tower.team===player.team&&d.ready<=game.time&&
          Math.hypot(p.x-d.x,p.y-d.y)*scale<=4&&inSight(game,d,player.team))
          return {points:[d],key:d,version:d.ready,label:'Healing Dew'}
      }
      if(!attackMove)for(const spirit of game.spirits){
        const goal=spiritDestination(spirit,player.team)
        if(!goal||!spiritVisible(game,spirit,player.team))continue
        const dx=(p.x-spirit.x)*scale,dy=(p.y-spirit.y)*scale
        if(Math.hypot(dx,dy)<=8||spiritContact(game,spirit)&&Math.hypot(dx,dy+28)<=11)
          return {points:[goal],key:spirit,version:spirit.appeared,label:'Vision Spirit'}
      }
      return {points:[p]}
    },
    walk(p,e){
      const {points}=orders.destination(p,e.shiftKey,e.ctrlKey)
      for(const [i,goal] of points.entries())game.order(goal,null,e.shiftKey||i>0,e.ctrlKey)
    }
  }
  function opening(){
    const plan=orders.rallyPlan||orders.campPlan
    if(!plan&&!orders.available())return
    ctx.save()
    ctx.beginPath()
    if(plan){
      const {goal,path}=plan.stops[0]
      ctx.moveTo(plan.from.x*scale,plan.from.y*scale)
      for(let i=path.length-1;i>=0;i--)ctx.lineTo(path[i].x*scale,path[i].y*scale)
      ctx.lineTo(goal.x*scale,goal.y*scale)
      ctx.strokeStyle='#13253b';ctx.lineWidth=5;ctx.stroke()
    }else{
      ctx.globalAlpha=Math.min(1,guide.until-game.time)
      for(const p of guide.points)ctx.lineTo(p.x*scale,p.y*scale)
    }
    ctx.strokeStyle=orders.rallyPlan?'#91ffef':'#ffe192';ctx.lineWidth=3;ctx.lineCap='round'
    ctx.setLineDash([4,8]);ctx.lineDashOffset=reduced?.matches?0:-game.time*22
    ctx.stroke()
    if(plan){
      const {goal}=plan.stops[0]
      ctx.beginPath()
      ctx.setLineDash([])
      ctx.arc(goal.x*scale,goal.y*scale,6,0,2*Math.PI)
      ctx.stroke()
    }
    ctx.restore()
  }
  function walkRoute(order){
    ctx.save()
    ctx.lineCap=ctx.lineJoin='round'
    const color=stop=>stop.attackMove?'#ffb44f':'#8fffea'
    let from=routeOrigin(game)
    function leg(stop,path){
      const {goal}=stop
      ctx.beginPath()
      ctx.moveTo(from.x*scale,from.y*scale)
      // Navigation stores the destination first and pops from the near end.
      for(let i=(path?.length||0)-1;i>=0;i--)ctx.lineTo(path[i].x*scale,path[i].y*scale)
      ctx.lineTo(goal.x*scale,goal.y*scale)
      ctx.strokeStyle='#072337';ctx.lineWidth=5;ctx.stroke()
      ctx.strokeStyle=color(stop);ctx.lineWidth=2.5
      ctx.setLineDash([6,5]);ctx.lineDashOffset=reduced?.matches?0:-game.time*22
      ctx.stroke()
      ctx.setLineDash([])
      from=goal
    }
    leg(order,player.hp?player.route:order.path)
    for(const stop of order.queue)leg(stop,stop.path)
    ctx.fillStyle='#072337'
    function mark(stop,r){
      ctx.beginPath()
      ctx.strokeStyle=color(stop)
      ctx.arc(stop.goal.x*scale,stop.goal.y*scale,r,0,Math.PI*2)
      ctx.fill();ctx.stroke()
    }
    mark(order,5)
    for(const stop of order.queue)mark(stop,3)
    ctx.restore()
  }
  const icons={}
  const structures=['tower','shield','base'].flatMap(k=>[k,'outline-'+k,'dying-'+k])
  const pairs=[...structures,'fallen','rocket','track','troop','spirit','watch','cannon','siege','super','ring','hp']
  const bosses=['overlord','overlord-dark','tyrant','tyrant-dark','storm']
  const sprites=[...bosses,...bosses.map(name=>name+'-down'),'golem','wild','recall','supply','support-coin','danger','arrow','struck',
    'vanguard','shadow','tempest','portal','exit','exit-lit','ring-green','ring-yellow','low-hp','aim-normal','aim-red','aim-circle',
    ...pairs.flatMap(key=>[key+'-blue',key+'-red'])]
  for(const key of sprites){
    const img=new Image()
    img.src='assets/map-'+key+'.png'
    icons[key]=img
  }
  const {entrance,exit,arrival}=portalPainter(ctx,icons,size,game,reduced)
  const paint=signalPainter(ctx,icons,size,reduced)
  function signal(field,screen,bars,occupied,w,h){
    const draw=call=>paint(call,game.time,field,screen,bars,occupied,w,h)
    if(game.replaySignals)return game.replaySignals.forEach(draw)
    const call=primarySignal(game)
    if(call)draw(call)
    if(game.signalReport?.until>game.time)draw(game.signalReport)
  }
  // An objective countdown can repeat for several camps on one draw.
  // Read the CSS size with the rest of the HUD, before combat updates.
  let timerFont
  function measure(){
    timerFont='bold '+Math.min(21,Math.max(13,10*size/ctx.canvas.clientWidth))+'px HoK'
  }
  function countdown(point,seconds,color,icon){
    const expanded=ctx.canvas.width>size
    if(!seconds||!expanded&&seconds>(icon?30:15))return
    const x=point.x*scale,y=point.y*scale
    const label=seconds<100?String(seconds):Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
    ctx.save()
    if(icon?.naturalWidth){
      ctx.drawImage(icon,x-12,y-12,24,24)
    }
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font=expanded?(icon?'bold 11px HoK':'bold 9px HoK'):timerFont
    ctx.lineJoin='round'
    ctx.lineWidth=3
    ctx.strokeStyle='#041129'
    ctx.fillStyle=color
    ctx.strokeText(label,x,y)
    ctx.fillText(label,x,y)
    ctx.restore()
  }
  // Keep the minimap slightly darker than the field. Neither setting
  // changes the visibility test used for targeting or bots.
  const strength=infoControls.visionStrength
  const intensity=()=>(game.settings.visionStrength??strength.preset)/strength.max
  function shade(field,x,y,w,h){
    field.globalAlpha=game.settings.visionRange?.59*intensity():.45
    field.drawImage(fog,x-pad*w/size,y-pad*h/size,w*fog.width/size,h*fog.height/size)
    field.globalAlpha=1
  }
  function draw(field,x,y,w,h){
    const strongEdge=game.settings.visionRange
    shade(field,x,y,w,h)
    ctx.drawImage(ground,0,0,size,size)
    ctx.globalAlpha=strongEdge?.72*intensity():.6;ctx.drawImage(fog,-pad,-pad);ctx.globalAlpha=1
    const order=routeOrder(game)
    if(order?.goal)walkRoute(order)
    else opening()
    if(game.portal.open)entrance(game.sprite.spawn,game.portal.ready)
    paintShadowPaths(ctx,game.paths,player.team,scale)
    pressurePreview(ctx,game,scale)
    const preview=game.input.vanguardPreview
    if(preview&&player.hp&&player.summonUntil>game.time){
      ctx.save()
      ctx.beginPath()
      for(const p of preview.points)ctx.lineTo(p.x*scale,p.y*scale)
      ctx.lineJoin=ctx.lineCap='round'
      ctx.lineWidth=5;ctx.strokeStyle='#31134ec9';ctx.stroke()
      ctx.setLineDash([5,6]);ctx.lineDashOffset=reduced?.matches?0:-game.time*20
      ctx.lineWidth=2.5;ctx.strokeStyle='#ffe3a2';ctx.stroke()
      const end=preview.points.at(-1)
      if(icons.shadow.naturalWidth)ctx.drawImage(icons.shadow,end.x*scale-10,end.y*scale-10,20,20)
      ctx.restore()
    }
    coinMarkers(ctx,icons['support-coin'],visibleCoins(game),size)
    if(icons.supply.naturalWidth)for(const drop of game.dew){
      if(drop.tower.hp&&drop.ready<=game.time&&inSight(game,drop,player.team))
        ctx.drawImage(icons.supply,drop.x*scale-4,drop.y*scale-4,8,8)
    }
    for(const unit of [game.falcon,game.sprite]){
      const pit=nextPit(game,unit)
      if(pit)countdown(unit.spawn,pit.seconds,pit.seconds<=rallyWindow?'#ffed96':'#ffffff')
    }
    // The public opening time applies to every member. Draw just one
    // clock per pack, and keep ordinary camps off the compact radar.
    for(const camp of game.camps){
      if(camp.wild&&(ctx.canvas.width===size||camp.wild.small))continue
      countdown(camp.spawn,knownCampSeconds(game,camp),camp.wild?'#ffe4ad':camp.buff==='azure'?'#80edff':'#ff9f86')
    }
    for(const b of game.bosses)if(b.hp){
      const img=icons[b.buff+(b.dark?'-dark':'')]
      if(img?.naturalWidth){
        const r=b===game.storm?15:12
        ctx.drawImage(img,b.x*scale-r,b.y*scale-r,2*r,2*r)
        continue
      }
      ctx.strokeStyle=b===game.storm?'#8cffff':'#d9a6ff';ctx.lineWidth=b===game.storm?4:2
      ctx.beginPath();ctx.arc(b.x*scale,b.y*scale,7,0,7);ctx.stroke()
    }else{
      const pit=nextPit(game,b)
      if(pit)countdown(arrivingSite(b),pit.seconds,pit.seconds<=rallyWindow?'#ffed96':'#ffffff',icons[pit.icon+'-down'])
    }
    // The next pit is unknown until spawn. Anchor the shared clock
    // to the edge of the map, away from both rally targets.
    const storm=game.storm,seconds=Math.ceil(storm.deadUntil-game.time)
    if(!storm.hp&&storm.training&&seconds>0)countdown(storm.spawn,seconds,'#8cffff',icons['storm-down'])
    else if(!storm.hp&&Number.isFinite(seconds)&&seconds>0&&(game.time>=1200||seconds<=30))
      countdown({x:50,y:14/scale},seconds,'#8cffff',icons['storm-down'])
  }
  const marker=unitMarker(ctx,icons,portraits,game,reduced)
  const {projectile,stripGuide,circle,struck,support}=flightPainter(ctx,icons,size,game,reduced)
  function highlight(target){
    const ring=icons['ring-yellow']
    if(!ring.naturalWidth)return
    ctx.drawImage(ring,9,9,66,66,target.x*scale-18,target.y*scale-18,36,36)
  }
  function shotGuide(ray){
    if(ray){
      stripGuide(ray.origin.x,ray.origin.y,ray.dx,ray.dy,ray.distance,ray.shape.width,!!ray.hit)
      if(ray.hit)highlight(ray.hit.target)
      return
    }
    const {preview,shape,cancel,castError}=game.input
    if(!preview||cancel||castError||shape!==airSupport)return
    const length=Math.hypot(preview.x,preview.y)
    if(!length)return
    const dx=preview.x/length,dy=preview.y/length
    const {offset,reach,width}=airSupport
    const x=player.x+dx*offset,y=player.y+dy*offset
    circle(x,y,width)
    circle(player.x+dx*reach,player.y+dy*reach,width)
    stripGuide(x,y,dx,dy,reach-offset,width,false)
  }
  function blast(impact){
    if(impact)circle(impact.center.x,impact.center.y,impact.radius)
  }
  function fallen(u){
    // Visibility was recorded before death cleared stealth. Scouting
    // this spot later must never reveal an unwitnessed defeat.
    const d=u.defeat
    if(!defeatVisible(game,d)||u.sanctuary||!(u.deadUntil>game.time))return
    const frame=defeatFrame(game.time-d.at,reduced?.matches)
    const img=icons[u.team===player.team?'fallen-blue':'fallen-red']
    if(!frame||!img.naturalWidth)return
    const [alpha,sx,sy]=frame,w=20*sx,h=16*sy
    ctx.save()
    ctx.globalAlpha=alpha
    ctx.drawImage(img,d.x*scale-w/2,d.y*scale-h/2,w,h)
    ctx.restore()
  }
  function frame(cx,cy,w,h,ray,bounds){
    // Place the opening badge above the tower or camp it points to.
    if(orders.available()&&badge.naturalWidth){
      ctx.save()
      ctx.globalAlpha=Math.min(1,guide.until-game.time)
      ctx.drawImage(badge,badgeX-22,badgeY-22,44,44)
      ctx.restore()
    }
    paintSpirits(ctx,icons,game,scale)
    // Follow moving targets. A visible destination reveals no information
    // about the location of an enemy caster.
    if(game.portal.channel)exit(game.portal.channel)
    for(const u of game.heroes)if(u.teleport)exit(u.teleport)
    for(const ship of game.airships)support(ship)
    for(const u of game.heroes)if(!u.hp)fallen(u)
    shotGuide(ray)
    for(const a of flight.sunArrows)projectile(a,false)
    for(const a of flight.rockets)projectile(a,true)
    ctx.strokeStyle='#ffffffac';ctx.lineWidth=1.5
    if(bounds){
      ctx.beginPath()
      for(const p of bounds)ctx.lineTo((cx+p.x)*scale,(cy+p.y)*scale)
      ctx.closePath()
      ctx.stroke()
    }else ctx.strokeRect((cx-w/2)*scale,(cy-h/2)*scale,w*scale,h*scale)
  }
  function aimDetail(field,view,impact){
    const {dx,dy,d}=view
    const start=Math.min(d,14)
    const end=impact?impact.distance-d:14
    stripGuide(-dx*start,-dy*start,dx,dy,start+end,view.width,!!impact,field,1)
    if(impact)circle(impact.center.x-view.x,impact.center.y-view.y,impact.radius,field,1)
  }
  return {spiritHolds:()=>paintSpiritHolds(ctx,icons,game,scale),measure,draw,prepareFog,shade,aimDetail,stripGuide,marker,frame,blast,struck,arrival,signal,orders,icons}
}

// The square map crops both platforms. Keep portraits and selection rings
// visible while preserving their relative order as the team leaves spawn.
export function mapHeroPoint(u,size){
  const spread=Math.abs(u.x-u.y)
  if(spread<=80)return u
  const margin=1300/size,weight=Math.min(1,(spread-80)/10)
  const edge=d=>d+weight*Math.max(0,margin-d+(d+4)*8/(margin+12))
  return u.x<u.y?{x:edge(u.x),y:100-edge(100-u.y)}:{x:100-edge(100-u.x),y:edge(u.y)}
}

// Use the same APK atlas registration, health masks and status markers
// on the live radar and the post-match map.
export function unitMarker(ctx,icons,portraits,game,reduced,size=ctx.canvas.width){
  const player=game.player,scale=size/100
  function defense(u,x,y){
    const allied=u.team===player.team,base=u.kind==='base'
    const key=(base?'base':u.shield>0?'shield':'tower')+(allied?'-blue':'-red')
    const img=icons[key],outline=icons['outline-'+key],dying=icons['dying-'+key]
    if(!img?.naturalWidth)return false
    // All JGS layers share a 50 × 54 cell. Clip through the painted
    // portion only, leaving the atlas padding in place for registration.
    const h=base?22:16,w=h*50/54
    const left=x-w/2,top=y-h/2
    if(u.hp<u.max){
      if(outline.naturalWidth)ctx.drawImage(outline,left,top,w,h)
      ctx.save()
      const cut=top+h*((base?50:52)-(base?44:50)*u.hp/u.max)/54
      ctx.beginPath()
      ctx.rect(left,cut,w,top+h-cut)
      ctx.clip()
      ctx.drawImage(img,left,top,w,h)
      ctx.restore()
      if(u.hp<=u.max*.25&&dying.naturalWidth){
        ctx.save()
        ctx.globalAlpha=reduced?.matches ? .45 : .42+.22*Math.sin(game.time*6)
        ctx.drawImage(dying,left,top,w,h)
        ctx.restore()
      }
    }else{
      ctx.drawImage(img,left,top,w,h)
    }
    if(allied&&u.underAttackUntil>game.time&&icons.danger.naturalWidth){
      const height=reduced?.matches?14:14+2*Math.sin(game.time*10)
      ctx.drawImage(icons.danger,x+(base?9:5),y-height,6,height)
    }
    return true
  }
  function troop(u,x,y,side){
    const type=u.mapType??(u.shadowVanguard?'shadow':u.vanguard?(u.tempest?'tempest':'vanguard'):
      u.siege?(u.super?'siege':'cannon'):u.super?'super':'troop')
    const vanguard=type==='vanguard'||type==='tempest'||type==='shadow'
    const img=icons[vanguard?type:type+'-'+side]
    if(!img.naturalWidth)return false
    const r=type==='shadow'?10:vanguard?8:type==='super'||type==='siege'?6:type==='cannon'?5:3
    ctx.drawImage(img,x-r,y-r,2*r,2*r)
    return true
  }
  function hero(u,x,y,side,color){
    const r=u===player?12:10,outer=r+3
    const ring=icons['ring-'+side]
    const health=icons[u===player?'ring-green':u===game.input.spectator?'ring-yellow':'hp-'+side]
    if(ring.naturalWidth&&health.naturalWidth){
      // The 84px APK rings have a 9px transparent margin.
      ctx.drawImage(ring,9,9,66,66,x-outer,y-outer,outer*2,outer*2)
      ctx.save()
      // Reveal the remaining health clockwise from twelve o'clock.
      if(u.hp<u.max){
        ctx.beginPath()
        ctx.moveTo(x,y)
        ctx.arc(x,y,outer,-Math.PI/2,Math.PI*(2*u.hp/u.max-.5))
        ctx.closePath()
        ctx.clip()
      }
      ctx.drawImage(health,9,9,66,66,x-outer,y-outer,outer*2,outer*2)
      ctx.restore()
    }else{
      ctx.beginPath();ctx.arc(x,y,outer,0,7);ctx.fillStyle=color;ctx.fill()
    }
    const img=portraits[u.hero.id]
    ctx.save()
    ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.clip()
    if(img.naturalWidth)ctx.drawImage(img,0,0,img.naturalWidth,img.naturalWidth,x-r,y-r,r*2,r*2)
    else{ctx.fillStyle=color;ctx.fill()}
    ctx.restore()
    if(u.recall>game.time&&icons.recall.naturalWidth){
      ctx.save();ctx.translate(x,y);ctx.rotate(game.time*3)
      ctx.drawImage(icons.recall,-r*2,-r*2,r*4,r*4)
      ctx.restore()
    }
    // Draw only alongside the visible portrait. Keep the full triangle
    // inside the map even when a hero hugs the edge of the field.
    const mark=icons['low-hp']
    if(mark.naturalWidth&&lowHealth(u)){
      const clamp=v=>Math.max(0,Math.min(size-16,Math.round(v)))
      ctx.drawImage(mark,clamp(x-8),clamp(y+r-10),16,16)
    }
  }
  function marker(u,color){
    if(u.boss)return
    const x=u.x*scale,y=u.y*scale,side=u.team===player.team?'blue':'red'
    if(u.hero){
      const p=mapHeroPoint(u,size)
      return hero(u,p.x*scale,p.y*scale,side,color)
    }
    if(u.kind==='golem'&&icons.golem.naturalWidth){
      ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2)
      ctx.fillStyle='#07182c';ctx.fill()
      ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke()
      ctx.drawImage(icons.golem,x-6,y-6,12,12)
      return
    }
    if(u.kind==='wild'&&!u.sideObjective&&icons.wild.naturalWidth){
      const r=u.wild.small?2.5:4
      // Only the central 12 pixels of the 36-pixel sprite are opaque.
      ctx.drawImage(icons.wild,12,12,12,12,x-r,y-r,2*r,2*r)
      return
    }
    if(u.kind==='minion'&&troop(u,x,y,side))return
    if((u.kind==='base'||u.kind==='tower')&&defense(u,x,y))return
    ctx.beginPath();ctx.arc(x,y,u.kind==='minion'?2:4,0,7);ctx.fillStyle=color;ctx.fill()
  }
  return marker
}

// Draw the survey area only for the team that owns it and for spectators.
// In a live match an opposing marker must not disclose its route through fog.
export function paintSpirits(ctx,icons,game,scale){
  const team=game.player.team
  for(const s of game.spirits){
    if(!spiritVisible(game,s,team))continue
    const img=icons[spiritIcon(s,team)]
    if(!img?.naturalWidth)continue
    const x=s.x*scale,y=s.y*scale,allied=s.team===team
    ctx.save()
    if((s.team===sightTeam(game)||fullSight(game))&&(s.state==='watching'||s.state==='running'||game.input.spiritHover===s)){
      const end=s.path.at(-1)
      ctx.strokeStyle=allied?'#71ebd2':'#ff998d'
      ctx.fillStyle=allied?'rgba(64,239,194,.07)':'rgba(255,115,104,.07)'
      ctx.lineWidth=1.4
      if(s.state!=='watching'){
        ctx.setLineDash([4,3])
        ctx.beginPath()
        ctx.moveTo(s.spawn.x*scale,s.spawn.y*scale)
        for(const p of s.path)ctx.lineTo(p.x*scale,p.y*scale)
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(end.x*scale,end.y*scale,watchRadius*scale,0,2*Math.PI)
      ctx.fill()
      ctx.stroke()
    }
    ctx.drawImage(img,x-9,y-9,18,18)
    ctx.restore()
  }
}

// A hero holding the spirit occupies its exact map position. Put the
// progress badge just beyond the portrait, after painting the heroes.
export function paintSpiritHolds(ctx,icons,game,scale){
  for(const s of game.spirits){
    if(s.state!=='watching')continue
    const contact=spiritContact(game,s)
    if(!contact||!spiritVisible(game,s,game.player.team))continue
    const img=icons[spiritIcon(s,game.player.team)]
    if(!img?.naturalWidth)continue
    const x=s.x*scale,y=s.y*scale-28
    const f=Math.min(1,Math.max(0,(game.time-contact.start)/dispelDuration))
    ctx.save()
    ctx.fillStyle='#06172ae6'
    ctx.beginPath()
    ctx.arc(x,y,11,0,2*Math.PI)
    ctx.fill()
    ctx.drawImage(img,x-9,y-9,18,18)
    ctx.strokeStyle='#fff6af'
    ctx.lineWidth=2
    ctx.beginPath()
    ctx.arc(x,y,10,-Math.PI/2,2*Math.PI*f-Math.PI/2)
    ctx.stroke()
    ctx.restore()
  }
}
