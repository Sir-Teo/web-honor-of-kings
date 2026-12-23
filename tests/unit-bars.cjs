const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Move both teams through the gap between the portrait arc and skills.
// Inspect the painted targets, including the level circles on the left.
async function crowd(pan=false){
  const controls=[...document.querySelectorAll('#stick,#combat button,#portraits button,#common,#recall,#recovery,#buffs,#pause,#allies,#score,#mini,#expandMap,#shop,#quick,#quickAlt,#directSignals button')]
  const last=new Map()
  let checked=0,covered=0,jumps=0,picks=0,playerJump=0,edgeMiss=0,overlaps=0
  for(let i=-6;i<(pan?180:100);i++){
    g.time+=1/30
    if(pan){
      // A slow figure eight takes the watched bar around both lower
      // corners of the effects strip, then back to its natural anchor.
      const theta=Math.PI*Math.max(0,i)/90
      g.input.camera={x:50+5*Math.sin(theta),y:50+6*Math.sin(2*theta),manualPan:true}
    }else for(const [j,u] of g.heroes.entries()){
      if(!j)continue
      const angle=j*2*Math.PI/9+i*.043,dist=6+3.9*Math.sin(i*.112)
      Object.assign(u,{x:50+dist*Math.cos(angle),y:50+dist*Math.sin(angle),revealed:150})
    }
    await new Promise(requestAnimationFrame)
    if(i<0)continue
    const buttons=controls.map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height)
    const heroes=[]
    for(const b of boxes){
      if(!b.u.hero)continue
      checked++
      const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2
      const previous=last.get(b.u)
      if(previous){
        const distance=Math.hypot(x-previous.x,y-previous.y)
        if(distance>30)jumps++
        if(b.u===g.player)playerJump=Math.max(playerJump,distance)
      }
      last.set(b.u,{x,y})
      if(g.canFocus(b.u)){
        if(pickBar(x,y)===b.u)picks++
        // A centered check can pass with the level badge completely
        // obscured. Sample both ends of the strip near both edges.
        for(const px of [b.left+3,b.right-3])for(const py of [b.top+3,b.bottom-3])
          if(pickBar(px,py)!==b.u)edgeMiss++
      }
      for(const r of heroes){
        const w=Math.min(r.right,b.right)-Math.max(r.left,b.left)
        const h=Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)
        if(w>1&&h>1)overlaps++
      }
      heroes.push(b)
      for(const r of buttons){
        const w=Math.min(r.right,b.right)-Math.max(r.left,b.left)
        const h=Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)
        if(w<3||h<3)continue
        covered++
      }
    }
  }
  if(pan)g.input.camera=null
  return {checked,picks,covered,jumps,playerJump,edgeMiss,overlaps}
}

async function crossing(){
  const {tower,ally,enemy,player}=group
  const wave=Array.from({length:6},(_,i)=>group['m'+i])
  const start=g.time,original=wave.map(u=>u.y)
  tower.fortifiedUntil=start+4
  tower.stun=start+2
  let last=new Map(),towerJump=0,waveJumps=0,picks=0
  for(let i=-10;i<130;i++){
    const theta=Math.max(0,i)*Math.PI/60
    g.time+=1/30
    player.x=50+Math.sin(theta)*1.4
    player.y=50+Math.cos(theta)*1.4
    ally.x=47.2+Math.sin(theta)*1.3
    enemy.y=50+Math.sin(theta)*1.7
    for(const u of wave)u.y=48.4+Math.cos(theta)*1.1
    await new Promise(requestAnimationFrame)
    if(i<0)continue
    const current=new Map()
    for(const [name,u] of Object.entries(group)){
      const b=boxes.find(b=>b.u===u)
      if(!b)throw Error('Missing '+name+' at frame '+i)
      const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2
      if(g.canFocus(u)){
        if(pickBar(x,y)!==u)throw Error('Wrong target for '+name+' at frame '+i)
        picks++
      }
      if(last.has(u)){
        const prev=last.get(u),jump=Math.hypot(x-prev.x,y-prev.y)
        if(u===tower)towerJump=Math.max(towerJump,jump)
        if(wave.includes(u)&&jump>30)waveJumps++
      }
      current.set(u,{x,y})
    }
    last=current
  }
  g.time=start
  tower.stun=tower.fortifiedUntil=0
  wave.forEach((u,i)=>u.y=original[i])
  return {towerJump,waveJumps,picks}
}

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[844,390,false],[320,568,false],[740,320,true],[390,844,true]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(14000)
      const errors=[]
      await p.addInitScript(()=>{
        let seed=83
        Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      })
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/health.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('function clearBars(){','$& window.boxes=targets;window.pickBar=pickBar')
        await route.fulfill({response,body})
      })
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          g.time=90
          const ally=g.heroes[1],enemy=g.heroes[5]
          Object.assign(g.player,{x:50,y:50})
          Object.assign(ally,{x:47.2,y:50})
          Object.assign(enemy,{x:52.5,y:50,revealed:100})
          const tower=g.defenses.find(u=>u.team===1&&u.tier===3)
          Object.assign(tower,{x:49,y:51.9})
          window.group={player:g.player,ally,enemy,tower}
          const wave=[[-2,-1.6],[-1,-1.4],[.2,-1.68],[1.2,-1.65],[1.4,-1.7],[2.3,-1.6]]
          for(const [i,[dx,dy]] of wave.entries()){
            const m=g.add(+(i>=3),'minion',{x:50+dx,y:50+dy},1200,10,1)
            group['m'+i]=Object.assign(m,{skin:'warrior1',hp:850})
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g&&window.boxes?.some(b=>b.u===g.player)&&document.querySelector('#buffs span'))
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const inspect=()=>p.evaluate(()=>{
        const intersects=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&
          Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5
        const bars=[],issues=[]
        const controls=[...document.querySelectorAll('#mini,#score,#pause,#buffs span,#combat button,#stick,#shop,#portraits button,#quick,#quickAlt,#recall,#common')]
          .filter(el=>el.getClientRects().length).map(el=>[el.id||el.className,el.getBoundingClientRect()])
        for(const [key,u] of Object.entries(group)){
          const b=boxes.find(r=>r.u===u)
          if(!b){issues.push('Missing '+key);continue}
          if(b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight)issues.push('Clipped '+key)
          for(const [name,r] of bars.concat(controls))if(intersects(b,r))issues.push(key+' over '+name)
          bars.push([key,b])
        }
        const target=boxes.find(r=>r.u===group.m4)
        return {issues,x:(target?.left+target?.right)/2,y:(target?.top+target?.bottom)/2}
      })
      const check=await inspect()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/unit-bars-'+width+'.jpg',quality:94})
      assert.deepEqual(check.issues,[],width+'px')
      if(hasTouch){
        const stats=await p.evaluate(crossing)
        console.log(width,'moving wave',stats)
        assert.ok(stats.picks>=130)
        assert.ok(stats.towerJump<30)
        assert.ok(stats.waveJumps<40)
      }else{
        await p.mouse.move(check.x,check.y)
        await p.waitForFunction(()=>g.input.hover===group.m4)
        await p.mouse.click(check.x,check.y,{button:'right'})
        await p.waitForFunction(()=>g.input.order?.target===group.m4)
        await p.keyboard.press('x')
        await p.mouse.move(10,150)
      }
      await p.evaluate(()=>{
        const positions=[[0,0],[-3,-1.9],[-5,-3],[3,-1.9],[6,-3],[-6,3],[-3,1.9],[0,2.5],[3,1.9],[6,3]]
        g.settings.heroNames='all'
        for(const [i,[x,y]] of positions.entries()){
          const u=g.heroes[i]
          Object.assign(u,{x:50+x,y:50+y,revealed:160})
          if(!Object.values(group).includes(u))group['hero'+i]=u
        }
      })
      await p.waitForFunction(()=>boxes.filter(b=>b.u.hero).length===10)
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const team=await inspect()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/team-bars-'+width+'.jpg',quality:94})
      assert.deepEqual(team.issues,[],width+'px full team fight')
      if(hasTouch&&width>height)for(const [w,h] of [[740,320],[390,844],[480,320],[390,320],[320,260]]){
        await p.setViewportSize({width:w,height:h})
        await p.waitForFunction(w=>document.querySelector('#overlay').clientWidth===w,w)
        const stats=await p.evaluate(crowd,true)
        console.log(w,h,flat?'Canvas':'WebGL','camera sweep',stats)
        assert.equal(stats.checked,1800)
        assert.equal(stats.picks,900)
        assert.equal(stats.covered,0)
        assert.equal(stats.edgeMiss,0)
        assert.equal(stats.overlaps,0)
        assert.ok(stats.playerJump<30)
        // Hold slow camera pans to the same four-percent jump budget
        // as moving teams, even in the shortest split view.
        assert.ok(stats.jumps<stats.checked*.04,
          w+'px camera sweep had '+stats.jumps+' jumps over 30px')
      }
      if(hasTouch&&width>height)for(const [w,h] of [[480,320],[390,320],[360,300],[320,260]]){
        await p.setViewportSize({width:w,height:h})
        await p.waitForFunction(w=>document.querySelector('#overlay').clientWidth===w,w)
        const stats=await p.evaluate(crowd)
        console.log(w,h,flat?'Canvas':'WebGL','moving teams',stats)
        assert.equal(stats.checked,1000)
        assert.equal(stats.picks,500)
        assert.equal(stats.covered,0)
        assert.equal(stats.edgeMiss,0)
        assert.equal(stats.overlaps,0)
        // Passing heroes should never move the stationary player's
        // target across the fight, even when effects take their own row.
        assert.ok(stats.playerJump<5)
        // Keep large changes under four percent in the normal layout.
        // The shortest split view has fewer clear rows between controls.
        assert.ok(stats.jumps<stats.checked*(h<300 ? .08 : .04))
      }
      // Chrome can send taps near the edge of a button to the button
      // itself. Exercise the browser's hit testing with real touch events
      // at both ends of every enemy bar, including a stunned hero.
      if(hasTouch&&width>height){
        await p.evaluate(()=>{
          g.settings.tapHealthBars=true
          g.heroes[7].stun=g.time+5
          g.heroes[7].stunStart=g.time
          g.heroes[3].levelAt=g.time
        })
        for(const i of [5,6,7,8,9])for(const badge of [true,false]){
          const point=await p.evaluate(async({i,badge})=>{
            await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
            const b=boxes.find(b=>b.u===g.heroes[i])
            const x=badge?b.left+7:b.right-5,y=(b.top+b.bottom)/2
            return [x,y]
          },{i,badge})
          await p.touchscreen.tap(...point)
          const lock=await p.evaluate(()=>[g.heroes.indexOf(g.lockedTarget()),g.input.lock?.source])
          assert.deepEqual(lock,[i,'bar'],JSON.stringify({i,badge,point}))
          // The HP numbers and lock highlight should leave the same
          // point tappable for a second tap to release the target.
          await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
          await p.touchscreen.tap(...point)
          assert.equal(await p.evaluate(()=>g.lockedTarget()===null),true)
        }
      }
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL','skirmish and team fight with a wave and tower clear')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
