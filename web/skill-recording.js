// Keep only presentation data. A live cast can hold a target, collision
// history and callbacks that close over the entire simulation.
const point=p=>({x:p.x,y:p.y})
const start=s=>({start:s.start})
const spin=s=>({...start(s),face:point(s.face)})
const double=s=>({...point(s),...start(s),v:point(s.v),execute:s.execute})
const skills={
  105:{magma:s=>({...point(s),end:s.end}),tremor:start},
  114:{mechJump:s=>({...point(s),...start(s)}),mechSpin:spin,claw:spin},
  117:{
    hammerDash:s=>({dir:point(s.dir),end:s.end,duration:s.duration}),
    quake:s=>({...start(s),center:point(s.center),end:s.end}),hurricane:spin
  },
  123:{
    halberd:s=>({...start(s),to:point(s.to)}),
    halberdSlash:s=>({at:s.at,dir:point(s.dir),sweep:!!s.sweep}),
    arena:s=>({until:s.until,center:point(s.center),defense:s.defense})
  },
  129:{dianMotion:s=>({start:point(s.start),from:s.from,until:s.until})},
  153:{double:s=>({...double(s),contact:s.contact}),strike:s=>({origin:point(s.origin),launch:s.launch,width:s.width})},
  166:{chargeDash:s=>({wave:start(s.wave)}),excalibur:start},
  167:{
    double,leap:start,
    nimbus:s=>({...start(s),launch:s.launch,duration:s.duration,jumps:s.jumps.map(j=>({...j}))})
  },
  174:{
    oak:s=>({...start(s),rate:s.rate,v:point(s.v),release:s.release}),
    vault:s=>({...start(s),impact:s.impact&&point(s.impact)})
  },
  193:{tempestDash:s=>({end:s.end})},
  537:{
    lightningDash:s=>({start:point(s.start)}),
    thunderCast:s=>({at:s.at,follow:s.follow,action:s.action,yaw:s.yaw,legacy:s.legacy,length:s.length,
      origin:s.origin&&point(s.origin)})
  },
  538:{star:s=>s.preview?{...start(s),flurryAt:s.flurryAt,dir:point(s.dir),preview:true}:null}
}
const tracks=Object.fromEntries(Object.entries(skills).map(([id,rows])=>[id,Object.entries(rows)]))

export function watchSkills(record,u,t,cache,channel){
  const keys=tracks[u.hero.id]
  if(!keys)return
  for(const [key,copy] of keys){
    const s=u[key]
    // Consort Yu marks the contact on her existing vault before returning.
    if(cache[key]===s&&(key!=='vault'||cache.vaultHit===s?.impact))continue
    cache[key]=s
    if(key==='vault')cache.vaultHit=s?.impact
    channel(record,key,s?copy(s):null,t)
  }
}

// These skills cover more ground per tick than the blink rejection
// threshold. Record the landing tick too, including interrupted movement.
export function skillTravel(u){
  return !!(u.sweepDash||u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||u.tempestDash||
    u.staffDash||u.leap||u.nimbus||u.strike||u.hammerDash||u.halberd||u.vault||u.tremor||u.star?.preview)
}
