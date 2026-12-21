const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height,ids){
  const touch=width<1000,canvas=process.env.CANVAS==='1'
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(12000)
  if(canvas)await p.addInitScript(()=>{
    localStorage.setItem('hok.preferences',JSON.stringify({quality:'eco'}))
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  const patch=(file,edit)=>p.route('**/'+file,async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:edit(await response.text())})
  })
  await patch('game.js',s=>s.replace('matchTeams(pick,pool)',
    JSON.stringify([ids,[166,105,129,114,153]])+'.map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))'))
  if(canvas)await patch('canvas-actors.js',s=>s.replace('f.ready=pose(body,f)',
    'f.ready=pose(body,f);if(f.ready)body.userData.painted=t'))
  await patch('field.js',s=>s.replace('frames.prepare(remainder,smoothWalk())','frames.prepare(0,false)').replace('radar.draw(ctx,left,top',
    'window.actors=models;window.drawnAt=game.time;radar.draw(ctx,left,top'))
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  const press=s=>touch?p.tap(s):p.click(s)
  await press('#play')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    const {attackRate}=await import('./attack-speed.js')
    const {launches,thunderHands}=await import('./assets/shot-origins.js')
    Match.prototype.tick=function(){
      if(window.game)return
      window.game=this
      this.wave=Infinity;this.time=10
      this.bot=this.defend=()=>{}
      this.input.camera={x:50,y:49}
      this.sample=()=>false
      window.step=()=>tick.call(this,1/30)
      window.team=this.heroes.slice(0,5)
      team.forEach((u,i)=>Object.assign(u,{x:46+2*i,y:48}))
      window.pending=[]
      window.barrage=()=>{
        pending.length=0
        const u=team.find(u=>u.hero.id===112)
        u.next=u.busy=game.time
        u.barrage=true
        const v=this.units.find(v=>v.kind==='minion'&&v.team===1&&v.x===u.x)
        this.attack(u,v)
        const rate=attackRate(u,game.time)
        for(const [i,frame] of [6,24,43].entries())
          pending.push({u,id:112,at:game.time+(.1+i*.5)/rate,frame})
      }
      window.fire=()=>{
        for(const u of team){
          const id=u.hero.id
          u.legacyUntil=id===537?10.005:0
          if(id===174)u.nextBolt=20
          if(id===152)u.hits=2
          if(id===169)u.multi=20
          if(id===118||id===184)u.bonus.crit=100
          u.bonus.speed=150
          const v=this.add(1,'minion',{x:u.x,y:55},20000,0,0)
          v.skin='warrior1'
          this.attack(u,v)
          const index=Number(u.action.slice(-1))-1
          const [frame,last]=id===537?thunderHands[1][index]:launches[id][index]
          const at=u.swingMotion.first??u.swingMotion.contact
          pending.push({u,id,at,frame})
          if(id===174||id===152){
            if(id===152){
              const middle=u.swingMotion.middle
              pending.push({u,id,at:middle,frame:frame+(middle-at)*(last-frame)/(u.busy-10)})
            }
            const delay=u.swingMotion.contact-at
            pending.push({u,id,at:at+delay,frame:frame+delay*(last-frame)/(u.busy-10)})
          }
        }
      }
      window.verify=canvas=>{
        const checked=[]
        for(const {u,id,at,frame} of pending){
          if(at>game.time+1e-8||at<=game.time-1/30+1e-8)continue
          const model=actors.get(u)
          if(!model?.visible||model.last!==u.action)throw Error('attack missing '+id+' '+model?.last)
          if(canvas&&model.userData.painted!==game.time)throw Error('stale Canvas pose '+id)
          if(id===537&&!model.transformed.visible)throw Error('wrong Devara form')
          const clip=(id===537?model.legacyClips:model.clips)[u.action]
          const bones=(model.transformed||model).bones
          const low=Math.floor(frame),f=frame-low
          let offset=0
          for(const [key,prop] of clip.tracks){
            const value=bones[key][prop]
            const a=value.clone().fromArray(clip.rows[low],offset)
            const b=value.clone().fromArray(clip.rows[low+1],offset)
            const diff=prop==='quaternion'?value.angleTo(a.normalize().slerp(b.normalize(),f)):value.distanceTo(a.lerp(b,f))
            if(diff>.0001)throw Error([id,frame,bones[key].name,prop,diff])
            offset+=prop==='quaternion'?4:3
          }
          checked.push(id)
        }
        return checked
      }
    }
  })
  await press('.confirm button')
  await p.waitForFunction(()=>window.team&&window.actors&&team.every(u=>actors.has(u)))
  const steps=await p.evaluate(()=>{
    window.drawnAt=null
    fire()
    return Math.ceil(30*(Math.max(...pending.map(s=>s.at))-game.time))
  })
  assert.ok(steps>0&&steps<=15)
  await p.waitForFunction(()=>drawnAt===game.time)
  const checked=await p.evaluate(c=>verify(c),canvas)
  for(let i=0;i<steps;i++){
    await p.evaluate(()=>step())
    await p.waitForFunction(()=>drawnAt===game.time)
    checked.push(...await p.evaluate(c=>verify(c),canvas))
  }
  assert.deepEqual(checked.sort(),ids.concat(ids.filter(id=>id===174||id===152),ids.filter(id=>id===152)).sort())
  if(ids.includes(112)){
    await p.evaluate(()=>barrage())
    const pulses=[]
    for(let i=0;i<15;i++){
      await p.evaluate(()=>step())
      await p.waitForFunction(()=>drawnAt===game.time)
      pulses.push(...await p.evaluate(c=>verify(c),canvas))
    }
    assert.deepEqual(pulses,[112,112,112])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Low Canvas':'WebGL',checked,'release poses passed')
  await p.close()
}
async function run(){
  const browser=await launch()
  try{
    await check(browser,1280,720,[169,174,152,106,110])
    await check(browser,740,320,[109,184,118,142,112])
    await check(browser,390,844,[537,174,110,152,169])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
