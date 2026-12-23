// Keep a single notice on screen through a moving wave and a crossing
// enemy. Inspect the actual painted hit boxes, including after rotation.
const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Several enemies enter, circle the player and retreat beyond the
// minimap while a stun gives way to a level-up and a team message.
async function reinforcements(names){
  const me=g.player,enemies=g.heroes.slice(5)
  const tower=g.defenses.find(d=>!d.team&&d.tier===3)
  const frame=()=>new Promise(requestAnimationFrame)
  const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&
    Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
  g.settings.heroNames=names
  Object.assign(me,{hp:me.max,azure:90,crimson:90,levelAt:0})
  let last,jump=0,picks=0,icons=0
  for(let i=0;i<54;i++){
    const t=g.time+=1/30
    tower.underAttackUntil=i>=8&&i<48?t+1:0
    if(i===10)g.scoreMessage={text:'Keep fighting! We can turn this around.',image:'assets/cheer-punch.png',until:t+1}
    if(i===18)Object.assign(me,{stunStart:t,stun:t+.25,hp:.2*me.max})
    if(i===25)me.levelAt=t
    if(i===36)me.levelAt=0
    let expected=1
    for(const [j,u] of enemies.entries()){
      const present=j===0||i>=j*3&&i<48-j*2
      if(present)expected++
      const angle=i*Math.PI/18+j
      Object.assign(u,{revealed:100,x:present?50+Math.sin(angle)*4:10,y:present?50+Math.cos(angle)*4:10})
    }
    const deadline=performance.now()+1500
    do{await frame()}while(paintTime!==t&&performance.now()<deadline)
    if(paintTime!==t)throw Error('Missing health frame')
    const heroes=boxes.filter(b=>b.u.hero)
    if(heroes.length!==expected)throw Error('Frame '+i+': expected '+expected+' bars, saw '+heroes.length)
    const self=heroes.find(b=>b.u===me)
    // Include the first draws after resize, when stale control positions
    // could send the bar across the screen before it settled.
    if(last)jump=Math.max(jump,Math.hypot(self.left-last.left,self.top-last.top))
    last=self
    if(playerBar.sideIcon)icons++
    if(i<4)continue
    for(const b of heroes){
      if(hudRects.some(r=>overlaps(b,r)))throw Error('HUD covered '+b.u.hero.name+' on frame '+i)
      if(heroes.some(r=>b!==r&&overlaps(b,r)))throw Error('Bars overlap on frame '+i)
      if(!g.canFocus(b.u))continue
      for(const x of [b.left+3,b.right-3])for(const y of [b.top+3,b.bottom-3]){
        if(pickBar(x,y)!==b.u)throw Error('Wrong target on frame '+i)
        picks++
      }
    }
  }
  return {jump,picks,icons}
}

async function run(canvas){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(canvas=>{
      let seed=83
      Math.random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      if(canvas){
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      }
    },canvas)
    await p.route('**/health.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text())
        .replace('function clearBars(){','$& window.boxes=targets;window.pickBar=pickBar')
        .replace('return entries.reverse()', 'window.hudRects=hud;window.paintTime=t;$&')
        .replace('function drawHealth(ctx,b,smiteAim){',
          '$& if(b.u===game.heroes[5])window.tracked=b;if(b.u===game.player)window.playerBar=b')
      await route.fulfill({response,body})
    })
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Arthur")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      Match.prototype.tick=function(){
        if(window.g)return
        const g=window.g=this
        g.time=45
        g.message='Defend Mid Lane high ground tower'
        g.until=90
        Object.assign(g.player,{x:50,y:50})
        Object.assign(g.heroes[5],{x:51,y:50,revealed:100})
        window.wave=Array.from({length:4},(_,i)=>
          Object.assign(g.add(1,'minion',{x:50+i*.3,y:53},1000,0,1),{skin:'warrior1'}))
      }
    })
    await p.tap('.confirm button')
    await p.waitForFunction(()=>window.g&&window.boxes?.some(b=>b.u===g.heroes[5])&&
      document.querySelector('#status span')?.textContent===g.message)
    for(const [width,height,axis='y'] of [[844,390],[740,320],[390,844],[320,568],[844,390,'x'],[740,320,'x']]){
      await p.setViewportSize({width,height})
      await p.waitForFunction(w=>document.querySelector('#overlay').clientWidth===w,width)
      const stats=await p.evaluate(async axis=>{
        const me=g.player,enemy=g.heroes[5],notice=document.querySelector('#status'),effects=document.querySelector('#buffs')
        const tower=g.defenses.find(d=>!d.team&&d.tier===3)
        const alert=()=>document.querySelector('#announcement .teamAlert')
        const frame=()=>new Promise(requestAnimationFrame)
        const tops=new Set(),rows=new Set(),counts=new Set()
        let last,playerJump=0,enemyJump=0,offset=0
        const pos=u=>{
          const b=boxes.find(b=>b.u===u)
          if(!b)throw Error('Missing hero bar')
          return [(b.left+b.right)/2,b.top]
        }
        const jump=([x,y],[a,b])=>Math.hypot(x-a,y-b)
        enemy.x=axis==='x'?50:51
        enemy.y=50
        await frame()
        await frame()
        for(let i=0;i<100;i++){
          enemy[axis]=50-Math.sin(i*Math.PI/25)*(i<50?5:7)
          const warn=i>=18&&i<68
          tower.underAttackUntil=warn?g.time+3:0
          me.azure=i>=10&&i<80?88:0
          me.crimson=i>=32&&i<60?85:0
          for(const u of wave)u.y=50+Math.cos(i*Math.PI/25)*4
          g.time+=1/30
          await frame()
          // DOM effects refresh at 10 Hz, independently of the GPU.
          const expected=Number(!!me.azure)+Number(!!me.crimson)
          const deadline=performance.now()+1000
          while((effects.childElementCount!==expected||!!alert()!==warn)&&performance.now()<deadline)await frame()
          if(!!alert()!==warn)throw Error('Missing tower alert change')
          if(effects.childElementCount!==expected)throw Error('Missing effect change')
          const rect=notice.getBoundingClientRect()
          if(!rect.height||rect.top<0||rect.bottom>innerHeight)throw Error('Notice lost')
          if(warn&&alert().getBoundingClientRect().bottom>rect.top)throw Error('Alert overlaps notice')
          tops.add(Math.round(rect.top))
          counts.add(effects.childElementCount)
          if(effects.childElementCount){
            const row=effects.getBoundingClientRect()
            if(rect.top<row.bottom)throw Error('Effects overlap notice')
            rows.add(Math.round(row.top))
          }
          const next=[pos(me),pos(enemy)]
          const {x,y,layout,width}=tracked
          offset=Math.max(offset,Math.hypot(x-layout.anchorX,y-layout.anchorY)/width)
          if(last){
            playerJump=Math.max(playerJump,jump(next[0],last[0]))
            enemyJump=Math.max(enemyJump,jump(next[1],last[1]))
          }
          last=next
        }
        return {tops:[...tops],rows:[...rows],counts:[...counts],playerJump,enemyJump,offset}
      },axis)
      console.log(width,height,canvas?'Canvas':'WebGL',axis,stats)
      assert.equal(stats.tops.length,1)
      assert.equal(stats.rows.length,1)
      assert.ok(stats.counts.length>=3)
      assert.ok(stats.playerJump<=2)
      assert.ok(stats.enemyJump<=16)
      assert.ok(stats.offset<=(axis==='x'?1:1.5))
      assert.deepEqual(errors,[])
    }
    // A level gain while stunned used to push HP sideways by the
    // width of a hero when the effects row was just above their head.
    if(browser.browserType().name()==='chromium'){
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      for(const width of [568,640]){
        await p.setViewportSize({width,height:320})
        await p.waitForFunction(w=>document.querySelector('#overlay').clientWidth===w,width)
        const r=await p.locator('#stick').boundingBox()
        const stick={x:r.x+r.width/2,y:r.y+r.height/2,id:1}
        await touch('touchStart',stick)
        await touch('touchMove',{...stick,x:stick.x+34})
        await p.waitForFunction(()=>g.input.move.x>.9)
        await p.evaluate(()=>{
          Object.assign(g.player,{hp:g.player.max,levelAt:0,azure:g.time+5,crimson:g.time+5})
        })
        await p.waitForFunction(()=>document.querySelector('#buffs').childElementCount>=2)
        const result=await p.evaluate(async()=>{
          const frame=()=>new Promise(requestAnimationFrame)
          const me=g.player
          const hit=()=>boxes.find(b=>b.u===me)
          const {left,top}=hit()
          let drift=0,small=false
          for(let i=0;i<40;i++){
            if(i===3)Object.assign(me,{hp:.12*me.max,stunStart:g.time,stun:g.time+.3})
            if(i===8)me.levelAt=g.time
            if(i===24)Object.assign(me,{silenceStart:g.time,silence:g.time+.2})
            if(i===35)me.levelAt=0
            g.time+=1/30
            await frame()
            small||=playerBar.levelHeight===30
            drift=Math.max(drift,Math.hypot(hit().left-left,hit().top-top))
          }
          return {drift,small,steering:g.input.move.x>.9}
        })
        await touch('touchEnd')
        console.log(width,canvas?'Canvas':'WebGL','steering through stun and level gain',result)
        assert.ok(result.drift<=2&&result.small&&result.steering)
        assert.deepEqual(errors,[])
      }
    }
    for(const [width,height] of [[568,270],[480,300],[320,260]]){
      await p.setViewportSize({width,height})
      await p.waitForFunction(w=>document.querySelector('#overlay').clientWidth===w,width)
      for(const names of ['off','all']){
        const result=await p.evaluate(reinforcements,names)
        console.log(width,height,canvas?'Canvas':'WebGL',names,'reinforcements',result)
        assert.ok(result.jump<=2)
        assert.ok(result.picks>500&&result.icons>0)
      }
      assert.deepEqual(errors,[])
    }
  }finally{await browser.close()}
}
run(false).then(()=>run(true)).catch(e=>{console.error(e);process.exitCode=1})
