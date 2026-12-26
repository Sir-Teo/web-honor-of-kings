const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

// Compare the same touch targets before and after defeat. Changing the
// insets without a resize also exercises the safe-area observer.
const layouts=[
  [320,260],[390,320],[420,340,32],[450,320],[466,320],[500,320,22],
  [540,320,32],[568,320],[568,320,32],[580,320],[600,320,46],[660,320,44],
  [688,320,54],[740,320,44,21],[844,390],[844,390,47,21],[844,440,47],
  [320,390],[320,568],[320,568,16],[320,568,32],[320,640,24],[360,720,32],
  [375,540],[390,844],[390,844,0,34,47],[601,830,32],[768,1024]
]
async function measure(page,phase){
  const rows=[]
  for(const [width,height,inset=0,bottom=0,top=0] of layouts){
    await page.setViewportSize({width,height})
    await page.evaluate(([i,b,t])=>{
      const style=document.documentElement.style
      style.setProperty('--safe-insets',t+'px '+i+'px '+b+'px')
      style.setProperty('--safe-width','calc(100vw - '+2*i+'px)')
      style.setProperty('--safe-height','calc(100dvh - '+(b+t)+'px)')
      return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))))
    },[inset,bottom,top])
    const state=await page.evaluate(([inset,bottom,top,reviving])=>{
      const boxes={},issues=[]
      const controls='#mini,#expandMap,#shop,#quick,#quickAlt,#recall,#recovery,#common,#combat button,#directSignals button'
      const targets='#score,#pause,#allies button,#portraits button,#buffs [data-effect]'
      const watching=reviving?'#status>span':'#status,#deathRecap,#spawnRoute,#spectate,#scoreMessage'
      const all=[...document.querySelectorAll([controls,targets,watching].join(','))]
      const entries=all.map(el=>[el,el.getBoundingClientRect()]).filter(([,r])=>r.width&&r.height)
      const name=el=>el.id||el.dataset.effect||el.parentNode.id+'.'+[...el.parentNode.children].indexOf(el)
      for(const [el,r] of entries){
        if(el.matches(controls))continue
        const key=name(el)
        if(r.x<inset-.1||r.y<top-.1||r.right>innerWidth-inset+.1||r.bottom>innerHeight-bottom+.1)issues.push(key+' out of bounds')
        if(!el.matches('#scoreMessage,#status,#status>span')&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          issues.push(key+' blocked')
        for(const [other,b] of entries){
          if(el.contains(other)||other.contains(el))continue
          // Circular targets in the arc can share bounding-box corners.
          if(el.matches('#portraits button')&&other.matches('#portraits button,#combat button')){
            const distance=Math.hypot(r.x+r.width/2-b.x-b.width/2,r.y+r.height/2-b.y-b.height/2)
            if(distance>=(r.width+b.width)/2-.5)continue
          }
          if(Math.min(r.right,b.right)-Math.max(r.x,b.x)>.5&&Math.min(r.bottom,b.bottom)-Math.max(r.y,b.y)>.5)
            issues.push(key+' overlaps '+name(other))
        }
        boxes[key]=[r.x,r.y,r.width,r.height]
      }
      return {boxes,issues}
    },[inset,bottom,top,phase==='revive'])
    const label=[phase,width,height,inset,bottom,top].join(' ')
    assert.deepEqual(state.issues,[],label)
    for(const id of ['score','pause','allies.0','allies.3','azure'])assert.ok(state.boxes[id],label+' '+id)
    if(phase==='revive')assert.ok(state.boxes['status.0'],label)
    else if(phase!=='live')for(const id of ['status','spectate','watchNext','deathRecap','spawnRoute'])assert.ok(state.boxes[id],label+' '+id)
    if(phase==='report')assert.ok(state.boxes.scoreMessage,label)
    rows.push(state.boxes)
  }
  return rows
}

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#play')
    await page.evaluate(async()=>{
      const {Match}=await import('./game.js')
      // Hold the clock while rotating through layouts. Keep all five
      // enemy targets and enough effects to exercise the pager.
      Match.prototype.tick=function(){
        if(window.game)return
        const g=window.game=this
        g.time=179
        Object.assign(g.player,{x:50,y:50,gold:3000,azure:210,crimson:220,reign:270,primalUntil:240})
        for(const u of g.heroes.slice(5))Object.assign(u,{x:53,y:50,revealed:300})
      }
    })
    await page.tap('.confirm button')
    await page.waitForSelector('#buffs [data-effect=azure]')
    const live=await measure(page,'live')
    await page.evaluate(()=>{
      game.hurt(game.heroes[5],game.player,1e6)
      Object.assign(game.player,{deadUntil:240,azure:210,crimson:220,reign:270,primalUntil:240})
    })
    await page.waitForSelector('#watchNext')
    const dead=await measure(page,'dead')
    await page.tap('#spectate')
    await page.waitForSelector('#spectate[data-mode=auto]')
    const auto=await measure(page,'auto')
    await page.tap('#watchNext')
    await page.waitForSelector('#spectate[data-mode=manual]')
    await page.evaluate(()=>{
      game.scoreMessage={text:'Keep fighting! We can turn this around.',image:'assets/cheer-punch.png',until:200}
    })
    await page.waitForSelector('#scoreMessage')
    const report=await measure(page,'report')
    for(const [i,size] of layouts.entries()){
      for(const key of ['score','pause','allies.0','allies.1','allies.2','allies.3','azure','more']){
        assert.deepEqual(dead[i][key],live[i][key],size+' shifted '+key+' on defeat')
      }
      for(const [key,box] of Object.entries(dead[i])){
        assert.deepEqual(auto[i][key],box,size+' shifted '+key+' in auto view')
        assert.deepEqual(report[i][key],box,size+' shifted '+key+' while watching')
      }
    }
    // A long revival warning must fit beside the skill buttons even on
    // the narrowest landscape screens with a simulated camera cutout.
    await page.evaluate(()=>{
      const p=game.player
      game.scoreMessage=null
      p.sanctuary={x:p.x,y:p.y,hp:3000}
      p.deadUntil=game.time+1.3
      Object.assign(game.heroes[1],{x:48,y:50})
    })
    await page.waitForSelector('.reviving #status>span:has-text("5 visible enemies")')
    await measure(page,'revive')
    assert.deepEqual(errors,[])
    console.log(layouts.length+' touch layouts passed through defeat, spectating, team reports and revival')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
