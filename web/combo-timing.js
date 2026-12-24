// Two actions in the chain are scored separately from input completion.
// The indices refer to the accepted actions, even if their hits arrive
// out of order. Other hits from a previous attempt cannot finish this one.
const pairs={
  142:[[0,1],[0,1],[0,1]],       // Cinders into Barrage or beam
  109:[[0,1],[0,1],[0,1]],       // Charm into wave or hearts
  152:[[0,1],[1,2],[1,3]],       // Chill into Prison, or Prison into attack
  106:[[0,1],null,[0,2]],        // Breeze into fan
  184:[[0,1],[0,2],null],        // Earworm into attack
  169:[null,null,[0,1]]          // Burning Sun Arrow into Afterglow
}

export function timingRule(id,tier){
  const pair=pairs[id]?.[tier]
  if(!pair)return
  const [open,follow]=pair
  const [field,name]=id===152?(tier?['prisonUntil','freeze']:['frostEnd','chill']):
    id===106?['launchedUntil','knockup']:id===109?['charmEnd','charm']:['stun','stun']
  return {open,follow,field,name}
}

export function timingStep(g,d,index){
  if(!index){
    const id=g.player.hero.id,rule=timingRule(id,d.tier)
    if(!rule)return
    d.timing={...rule,key:id+'-'+d.tier,life:g.player.life,windows:new Map(),hits:new Map()}
  }
  const a=d.timing
  if(!a)return
  if(index===a.follow)a.followAt=g.time
  if(index===a.open||index===a.follow)return {attempt:a,opening:index===a.open}
}

function result(a,status,seconds){
  // A volley, returning fan or rebounding note can still connect after
  // a first miss. Save the first successful contact and its exact margin.
  if(a.result?.status==='Timed')return
  a.result={status,seconds}
}

function checkWindow(a,v,w,t){
  // Cap this window at the duration of its own cast, even during another
  // stun. A Purify or an item cleanse can cut that span short.
  if(t<w.end&&(!(v[a.field]>t)||!v.hp||v.life!==w.life||v.retired)){
    w.end=t
    w.cleared=true
  }
}

// Capture the victim's state BEFORE damage can kill, cleanse, or refresh
// chill. Resolve the opener AFTER damage so a cleansed stun earns no credit.
export function comboContact(g,tag,v){
  const {attempt:a,opening}=tag,t=g.time,life=v.life
  if(g.practice?.drill?.timing!==a||a.result?.status==='Timed'||a.life!==g.player.life||
    !g.player.hp||!v.hero||v.team===g.player.team||g.concealed(v,g.player.team))return
  const w=a.windows.get(v)
  if(w)checkWindow(a,v,w,t)
  return (landed,controlEnd)=>{
    if(!landed){a.blocked=true;return}
    if(opening){
      if(a.field==='frostEnd')controlEnd=v.frostEnd
      // Non-stunning ticks in a vortex and the arrow's splash never
      // establish a window. Only the primary impact can do that.
      if(controlEnd==null)return
      if(!v.hp||v.life!==life||!(controlEnd>t)||v.indomitable>t||
          a.field!=='frostEnd'&&!(v.stun>t)){
        a.resisted=true
        return
      }
      if(w?.life===life&&w.end>t&&w.end>=controlEnd)return
      a.windows.set(v,{life,end:controlEnd})
      const early=a.hits.get(v)
      if(early?.life===life&&!a.result)result(a,'Early',t-early.at)
      return
    }
    if(!w){
      a.hits.set(v,{life,at:t})
      return
    }
    if(w.life!==life){
      if(!a.result)result(a,'Reset')
      return
    }
    if(t<w.end)result(a,'Timed',w.end-t)
    else if(!a.result)result(a,w.cleared?'Clear':'Late',t-w.end)
  }
}

// The next-action cue counts down the longest visible opportunity.
// The completed report contains no live entities and survives Repeat.
export function updateTiming(g,d){
  const a=d.timing
  if(!a||a.report?.status==='Timed')return
  const t=g.time
  a.until=0
  if(!a.result||a.result.status!=='Timed'){
    for(const [v,w] of a.windows){
      checkWindow(a,v,w,t)
      if(w.end>t&&!g.concealed(v,g.player.team))a.until=Math.max(a.until,w.end)
    }
  }
  if(d.index!==d.steps.length)return
  let report=a.result
  if(!report){
    // Keep listening for later pulses after the initial feedback.
    const status=t<a.followAt+1.5?'Wait':a.windows.size&&a.hits.size?'Split':
      !a.windows.size&&a.resisted?'Resist':a.blocked?'Block':'Miss'
    if(a.report?.status===status)return
    report={status}
  }
  if(report===a.report)return
  a.report=report
  if(report.status==='Wait')return
  const history=g.practice.timingResults??=new Map()
  history.set(a.key,report)
}
