import {dist} from './kits.js'

export function setupRiver(g){
  g.vanguards=[0,0]
  g.bosses=['overlord','tyrant'].map((buff,i)=>{
    const spawn=i?{x:67,y:71}:{x:33,y:29}
    const b=g.add(2,'boss',spawn,16000,320,11)
    return Object.assign(b,{spawn,buff,boss:true,hp:0,deadUntil:240,interval:1.6,indomitable:Infinity})
  })
}
export function bossName(b){
  return b.buff==='tyrant'?(b.dark?'Dark Tyrant':'Tyrant'):(b.dark?'Shadow Overlord':'Overlord')
}

export function riverTick(g,b,dt){
  const t=g.time
  if(t>=600&&!b.dark){
    b.life++;b.hp=0;b.dark=true;b.deadUntil=600
  }
  if(!b.hp){
    if(t<b.deadUntil)return
    b.max=b.dark?32000:16000
    b.atk=b.dark?520:320
    Object.assign(b,b.spawn,{hp:b.max,aggro:null,slam:0,busy:0,next:0,action:'Idle',burn:null})
    if(b===g.bosses[0])g.notice(b.dark?'Shadow Overlord and Dark Tyrant have arrived':'Overlord and Tyrant have arrived')
  }
  if(!b.aggro?.hp||dist(b,b.aggro)>b.range){
    b.aggro=g.heroes.find(u=>u.hp&&dist(u,b)<=b.range&&u.camp===b)
    if(!b.aggro){
      b.hp=Math.min(b.max,b.hp+dt*b.max*.1)
      b.slam=0
      return
    }
  }
  const enemy=b.aggro
  if(!b.slam)b.slam=t+11
  if(t>=b.slam){
    b.slam=t+12
    g.cue(b,b.buff+'-slam')
    b.action='Spell1';b.busy=t+1.6
    const center={x:enemy.x,y:enemy.y}
    g.effect('ring',center,center,'#db92ff',1,5)
    g.later(b,1,()=>{
      for(const v of g.heroes)if(v.hp&&dist(v,center)<=5){
        g.hurt(b,v,1.8*b.atk)
        if(!(v.indomitable>g.time))v.stun=g.time+.8
      }
    })
  }else g.attack(b,enemy)
}

export function claimBoss(g,u,b){
  b.aggro=null;b.deadUntil=g.time+(b.dark?210:240)
  const tyrant=b.buff==='tyrant'
  for(const h of g.heroes)if(h.team===u.team){
    h.gold+=b.dark?120:70;h.xp+=b.dark?200:110
    if(tyrant){h.reign=g.time+90;h.boltReady=0;h.darkReign=b.dark}
  }
  if(!tyrant)g.vanguards[u.team]=2
  g.notice((u.team?'Red':'Blue')+' defeated '+bossName(b)+(tyrant?' · Reign':' · 2 Vanguard waves'))
}
export function lightning(g,u,v){
  if(!(u.reign>g.time)||u.boltReady>g.time||v.kind==='tower'||v.kind==='base')return
  u.boltReady=g.time+3
  g.cue(u,'reign')
  const struck=new Set()
  let source=u
  for(let i=0;i<3&&v;i++){
    struck.add(v)
    g.effect('line',source,v,'#e0b4ff',.32,.45)
    if(v.hp)g.hurt(u,v,(20+10*u.level)*(v.hero?1:3)*(u.darkReign?1.5:1),true)
    source=v
    v=g.enemies(u,5,source).filter(e=>!struck.has(e)&&(e.hero||e.kind==='minion'||e.buff))
      .sort((a,b)=>dist(source,a)-dist(source,b))[0]
  }
}
