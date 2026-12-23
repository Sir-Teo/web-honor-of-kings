const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const anchors=require('./bar-anchors.cjs')

// Move both teams through the gap between the portrait arc and skills.
// Inspect the painted targets, including the level circles on the left.
async function crowd(pan=false){
  const last=new Map()
  const inside=(x,y,b)=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom
  let checked=0,picks=0,playerJump=0,miss=0,stray=0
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
    stray+=strays.length
    const heroes=boxes.filter(b=>b.u.hero)
    for(const [n,b] of heroes.entries()){
      checked++
      const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2
      const previous=last.get(b.u)
      if(previous){
        const distance=Math.hypot(x-previous.x,y-previous.y)
        if(b.u===g.player)playerJump=Math.max(playerJump,distance)
      }
      last.set(b.u,{x,y})
      // A bar painted later owns the pixels it covers.
      if(g.canFocus(b.u))for(const px of [b.left+3,x,b.right-3])for(const py of [b.top+3,b.bottom-3]){
        if(heroes.slice(n+1).some(r=>inside(px,py,r)))continue
        picks++
        if(pickBar(px,py)!==b.u)miss++
      }
    }
  }
  if(pan)g.input.camera=null
  return {checked,picks,playerJump,miss,stray}
}

async function crossing(){
  const {tower,ally,enemy,player}=group
  const wave=Array.from({length:6},(_,i)=>group['m'+i])
  const start=g.time,original=wave.map(u=>u.y)
  tower.fortifiedUntil=start+4
  tower.stun=start+2
  let last=new Map(),towerJump=0,waveJump=0,picks=0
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
        if(!boxes.slice(boxes.indexOf(b)+1).some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)){
          if(pickBar(x,y)!==u)throw Error('Wrong target for '+name+' at frame '+i)
          picks++
        }
      }
      if(last.has(u)){
        const prev=last.get(u),jump=Math.hypot(x-prev.x,y-prev.y)
        if(u===tower)towerJump=Math.max(towerJump,jump)
        if(wave.includes(u))waveJump=Math.max(waveJump,jump)
      }
      current.set(u,{x,y})
    }
    last=current
  }
  g.time=start
  tower.stun=tower.fortifiedUntil=0
  wave.forEach((u,i)=>u.y=original[i])
  return {towerJump,waveJump,picks}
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
        const body=anchors(await response.text()).replace('function clearBars(){','$& window.boxes=targets;window.pickBar=pickBar')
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
          const wave=[[-2,-1.6],[-1,-1.4],[.2,-1.68],[1.2,-1.65],[1.4,-1.7],[5.4,-1.6]]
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
        const issues=strays.map(name=>'Bar left '+name)
        for(const [key,u] of Object.entries(group)){
          const b=boxes.find(r=>r.u===u)
          if(!b)issues.push('Missing '+key)
          else if(u.hero&&(b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight))issues.push('Clipped '+key)
        }
        // Find a spot on an enemy minion's bar that no later bar covers.
        for(const key of ['m3','m4','m5']){
          const n=boxes.findIndex(r=>r.u===group[key]),b=boxes[n],y=(b?.top+b?.bottom)/2
          for(let x=b?.left+3;x<b?.right-2;x+=3)
            if(!boxes.slice(n+1).some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))return {issues,key,x,y}
        }
        return {issues}
      })
      const check=await inspect()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/unit-bars-'+width+'.jpg',quality:94})
      assert.deepEqual(check.issues,[],width+'px')
      if(hasTouch){
        const stats=await p.evaluate(crossing)
        console.log(width,'moving wave',stats)
        assert.ok(stats.picks>=130)
        assert.ok(stats.towerJump<2&&stats.waveJump<8)
      }else{
        await p.mouse.move(check.x,check.y)
        await p.waitForFunction(key=>g.input.hover===group[key],check.key)
        await p.mouse.click(check.x,check.y,{button:'right'})
        await p.waitForFunction(key=>g.input.order?.target===group[key],check.key)
        await p.keyboard.press('x')
        await p.mouse.move(10,150)
      }
      await p.evaluate(()=>{
        const positions=[[0,0],[-3,-1.9],[-5,-3],[3,-1.9],[6,-3],[-6,3],[-3,1.9],[0,2.5],[3,1.9],[6,3]]
        g.settings.heroNames='all'
        window.strayed?.clear()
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
        assert.ok(stats.picks>1800)
        assert.equal(stats.miss,0)
        assert.equal(stats.stray,0)
        assert.ok(stats.playerJump<30)
      }
      if(hasTouch&&width>height)for(const [w,h] of [[480,320],[390,320],[360,300],[320,260]]){
        await p.setViewportSize({width:w,height:h})
        await p.waitForFunction(w=>document.querySelector('#overlay').clientWidth===w,w)
        const stats=await p.evaluate(crowd)
        console.log(w,h,flat?'Canvas':'WebGL','moving teams',stats)
        assert.equal(stats.checked,1000)
        assert.ok(stats.picks>1000)
        assert.equal(stats.miss,0)
        assert.equal(stats.stray,0)
        // Passing heroes should never move the stationary player's
        // target across the fight, even when effects take their own row.
        assert.ok(stats.playerJump<5)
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
          // Bring one enemy at a time to a spot clear of the controls.
          const point=await p.evaluate(async({i,badge})=>{
            const u=g.heroes[i],spot=b=>[badge?b.left+7:b.right-5,(b.top+b.bottom)/2]
            for(const v of g.heroes)if(v!==g.player)Object.assign(v,{x:10,y:10})
            for(let y=46;y<57;y++)for(let x=44;x<57;x++){
              Object.assign(u,{x,y})
              await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
              const b=boxes.find(b=>b.u===u)
              if(b&&document.elementFromPoint(...spot(b))?.id==='overlay')return spot(b)
            }
            throw Error('No clear spot')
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
      console.log(width,height,flat?'Canvas':'WebGL','skirmish and team fight stay on their units')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
