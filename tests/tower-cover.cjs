const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function check(browser,width,height,webgl,handoff=false){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(webgl?45000:20000)
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.advance){
        window.game=g
        g.wave=Infinity
        g.time=60
        g.settings.autoAttack=false
        const run=g.bot.bind(g)
        g.bot=(v,dt)=>{if(v===window.cover)run(v,dt)}
        const pen=CanvasRenderingContext2D.prototype,{fillText,drawImage,stroke}=pen
        pen.stroke=function(...args){
          const style=this.strokeStyle
          if(typeof style==='string'&&/^rgba?\\(255, 180, 80,/.test(style))
            window.amber.push(this.getLineDash())
          return stroke.apply(this,args)
        }
        pen.fillText=function(text,x,y,...args){
          if(/^(Your hero|Fortified|Last minion|Tower fires|Tower shot incoming)/.test(text)){
            const width=Math.min(this.measureText(text).width,args[0]??Infinity)
            const left=x-(this.textAlign==='right'?width:this.textAlign==='center'?width/2:0)
            window.labels.push({text,left,right:left+width,top:y-12,bottom:y+3})
          }
          return fillText.call(this,text,x,y,...args)
        }
        pen.drawImage=function(img,...args){
          if(img.src?.endsWith('/lane-arrow.png'))window.exitArrow=true
          return drawImage.call(this,img,...args)
        }
        window.advance=n=>{
          window.amber=[]
          window.labels=[]
          window.exitArrow=false
          frame(last+n*1000/tickRate)
          return {labels:window.labels,exitArrow:window.exitArrow,amber:window.amber}
        }
      }`)
    await route.fulfill({response,body})
  })
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  if(handoff)await p.evaluate(()=>{window.rand=Math.random;Math.random=()=>.32})
  await press('#play')
  if(handoff){
    await press('.roster button:has-text("Consort Yu")')
    await p.evaluate(()=>{Math.random=window.rand})
  }
  await press('.confirm button')
  await p.waitForFunction(()=>!!window.advance)
  await p.evaluate(async handoff=>{
    const {fortifyStructure}=await import('./attack-speed.js')
    const g=game,u=g.player
    window.tower=g.defenses.find(d=>d.team&&d.tier===3&&d.lane===1)
    const point=gap=>({x:tower.x-gap*Math.SQRT1_2,y:tower.y+gap*Math.SQRT1_2})
    Object.assign(u,point(8.4),{next:100,revealed:100})
    if(handoff){
      const ally=g.heroes.find(h=>!h.team&&h.hero.id===193)
      if(handoff==='lethal'){
        Object.assign(ally,point(5),{hp:100})
        return
      }
      Object.assign(ally,point(tower.range-1),{ranks:[1,1,1]})
      ally.x+=2
      ally.y+=2
      Object.assign(tower,{focus:ally,next:g.time+.3})
      if(!g.cast(ally,1,{x:-Math.SQRT1_2,y:Math.SQRT1_2}))throw Error('Blade Tempest')
      return
    }
    window.cover=Object.assign(g.add(u.team,'minion',point(4),450,20,1.2),{
      lane:1,step:5,skin:'warrior0',speed:3.5,moving:true,next:100
    })
    const foe=g.heroes.find(h=>h.team===tower.team)
    window.turn=dir=>{
      Object.assign(foe,point(4-dir*5),{revealed:100})
      cover.retaliation={attacker:foe,life:foe.life,until:62}
    }
    turn(1)
    fortifyStructure(tower,g.time,2)
  },handoff)
  const step=n=>p.evaluate(n=>advance(n),n)
  const snap=async state=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/tower-cover-'+state+'-'+width+(webgl?'-3d':'')+'.png'})
  }
  const first=await step(1)
  if(handoff){
    const lethal=handoff==='lethal'
    const time=lethal?'1.0s':'0.3s'
    assert.ok(first.labels.some(l=>l.text==='Tower fires at you in '+time&&l.left>=0&&l.right<=width))
    assert.ok(first.exitArrow)
    assert.deepEqual(first.amber,[[10,5],[],[]])
    assert.ok(await p.evaluate(()=>tower.focus.hero.id===193))
    const name=lethal?'lethal':'handoff'
    await snap(name)
    if(lethal){
      await p.evaluate(()=>Object.assign(tower.focus,{shield:2000,shieldUntil:tower.next}))
      const saved=await step(2)
      assert.deepEqual(saved.amber,[])
      assert.ok(!saved.labels.some(l=>l.text.includes('fires at you')))
      await p.evaluate(()=>{tower.focus.shield=0})
      const exposed=await step(4)
      assert.deepEqual(exposed.amber,first.amber)
      assert.ok(exposed.labels.some(l=>l.text==='Tower fires at you in 0.8s'))
      for(let i=0;i<4;i++)await step(6)
    }else{
      await step(4)
      await step(4)
    }
    assert.ok(await p.evaluate(()=>tower.focus===game.player&&game.shots.some(s=>s.u===tower&&s.v===game.player)))
    const fired=await step(1)
    assert.ok(fired.labels.some(l=>l.text==='Tower shot incoming'))
    assert.deepEqual(fired.amber,[])
    await snap(name+'-fired')
    assert.deepEqual(errors,[])
    console.log(width,height,lethal?'Lethal bolt':'Blade Tempest','drops cover before the next tower shot')
    return p.close()
  }
  assert.ok(first.labels.some(l=>l.text==='Last minion · Tower fires in 0.5s'&&l.left>=0&&l.right<=width))
  assert.ok(first.exitArrow)
  // Only the danger perimeter is dashed. The beam and target stay solid.
  assert.deepEqual(first.amber,[[10,5],[],[]])
  await snap('approach')
  const pan=async away=>p.evaluate(away=>{
    game.input.camera=away?{x:9,y:91}:null
    return advance(0)
  },away)
  const remote=await pan(true)
  for(const text of ['Your hero','Last minion','Tower fires in 0.5s'])
    assert.ok(remote.labels.some(l=>l.text===text),text)
  const heading=remote.labels.find(l=>l.text==='Your hero')
  const status=remote.labels.find(l=>l.text==='Last minion')
  assert.ok(heading.right+5<=status.left)
  await snap('away')
  await pan(false)
  // A change in pursuit during the charge can save the last soldier.
  await p.evaluate(()=>turn(-1))
  const chase=await step(2)
  assert.ok(chase.labels.every(l=>l.text.startsWith('Fortified'))&&!chase.exitArrow)
  assert.deepEqual(chase.amber,[])
  await snap('chase')
  assert.ok(!(await pan(true)).labels.some(l=>l.text==='Your hero'))
  await pan(false)
  await p.evaluate(()=>turn(1))
  const back=await step(3)
  assert.ok(back.labels.some(l=>l.text.startsWith('Last minion')))
  assert.deepEqual(back.amber,first.amber)
  await p.evaluate(()=>game.settings.shotWarnings=false)
  const muted=await step(0)
  assert.deepEqual(muted.amber,[])
  assert.ok(!muted.exitArrow&&!muted.labels.some(l=>l.text.startsWith('Last minion')))
  await p.evaluate(()=>game.settings.shotWarnings=true)
  await step(6)
  await step(4)
  assert.ok(await p.evaluate(()=>!cover.hp&&tower.focus===game.player))
  const fired=await step(1)
  assert.ok(fired.labels.some(l=>l.text==='Tower shot incoming'))
  assert.ok(!fired.labels.some(l=>l.text.startsWith('Last minion')))
  assert.deepEqual(fired.amber,[])
  if(width===320){
    // The first hit removes the covering soldier and gives the hero
    // a damage penalty. Both the badge and the tower timer must fit.
    const timer=fired.labels.find(l=>l.text.startsWith('Fortified'))
    const badge=await p.locator('#buffs').boundingBox()
    assert.ok(timer&&badge?.height)
    assert.ok(timer.left>=0&&timer.right<=width)
    assert.ok(timer.top>badge.y+badge.height||timer.bottom<badge.y||
      timer.left>badge.x+badge.width||timer.right<badge.x)
  }
  await snap('fired')
  const incoming=await pan(true)
  assert.ok(incoming.labels.some(l=>l.text==='Your hero'))
  assert.ok(!incoming.labels.some(l=>l.text==='Last minion'))
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas','Moving cover, exit arrow and incoming shot passed')
  await p.close()
}

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    if(!webgl)await check(browser,320,568,false,'lethal')
    if(!webgl)await check(browser,740,320,false,true)
    for(const [width,height] of webgl?[[740,320]]:[[320,568],[740,320],[1280,720]])
      await check(browser,width,height,webgl)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
