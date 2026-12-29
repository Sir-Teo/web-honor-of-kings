const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(45000)
  await page.addInitScript(()=>{
    const c=CanvasRenderingContext2D.prototype,paint=c.fillText
    window.badges=[]
    c.fillText=function(text,x,y,...args){
      if(/^(Stun · )?\d+ hits? · −\d+ HP$/.test(text))
        badges.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
      return paint.call(this,text,x,y,...args)
    }
  })
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',
      '$&;window.drawn=flat.actors.drawn').replace('if(flame){','window.held=flame;$&')
    await route.fulfill({response,body})
  })
  await page.route('**/game.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      '[[pick.id,117,105,169,184],[166,193,123,167,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await page.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.step){
        ${require('./virtual-input.cjs')}
        window.game=g
        window.step=(n=0)=>{nextHud=0;frame(last+n*1000/tickRate)}
        Object.assign(g.settings,{holdSkillInfo:false,leadAim:true,autoBuy:false,autoAttack:false,edgeCancel:false,skillIndicator:"precise"})
        g.time=20
        g.wave=Infinity
        g.bot=g.defend=()=>{}
        Object.assign(p,{x:46,y:44,level:4,ranks:[1,1,1],silence:20.4})
        window.foe=Object.assign(g.heroes[5],{x:52,y:44,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
      }`)
    await route.fulfill({response,body})
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await page.tap('#play')
  await page.tap('.roster button:has-text("Angela")')
  await page.tap('.confirm button')
  await page.waitForFunction(()=>!!window.step)
  await page.evaluate(()=>step())
  if(process.env.CAPTURE)await page.waitForFunction(()=>{
    step()
    return drawn.has(game.player)&&drawn.has(foe)
  })
  const session=await page.context().newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  async function center(selector,id){
    const b=await page.locator(selector).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const stick=await center('#stick',1)
  const south={...stick,y:stick.y+33},east={...stick,x:stick.x+33}
  async function guide(tag,count){
    const {labels,center,turn}=await page.evaluate(()=>{
      badges=[]
      step()
      return {labels:badges,center:held.origin.y,turn:held.aim.y}
    })
    assert.equal(labels.length,Number(count>0),tag+JSON.stringify(labels))
    for(const {text,x,y,half} of labels){
      assert.ok(text.includes(count+(count===1?' hit · ':' hits · ')),text)
      assert.ok(x>=half&&x<=width-half&&y>9&&y<height-9)
    }
    if(process.env.CAPTURE)await page.screenshot({path:'.work/flame-steer-'+tag+'-'+width+'.png'})
    return {center,turn,text:labels[0]?.text}
  }
  for(const slot of [0,1,2]){
    const press=await center('.spell.s'+slot,2),aim={...press,x:press.x+32}
    await send('touchStart',stick)
    await send('touchMove',south)
    await send('touchStart',south,press)
    await send('touchMove',south,aim)
    await page.waitForFunction(()=>game.input.move.y>.9&&!document.querySelector('#cancelCast').hidden)
    const miss=await guide('out-'+slot,0)
    assert.ok(miss.center>45)
    if(slot===2)assert.ok(Math.abs(miss.turn-Math.sin(9*Math.PI/30))<1e-7)
    await send('touchMove',east,aim)
    await page.waitForFunction(()=>game.input.move.x>.9)
    const hit=await guide('in-'+slot,[5,6,12][slot])
    assert.equal(hit.center,44)
    assert.equal(hit.turn,0)
    if(slot!==2){
      await send('touchCancel')
      await page.evaluate(()=>step())
      continue
    }
    // Turn through the target on the opening pulse, keeping the
    // movement thumb down when the beam thumb lifts.
    await page.evaluate(()=>{
      // Count actual damage at impact. Arthur can regenerate before
      // the end of the channel.
      window.impacts=[]
      const hurt=game.hurt.bind(game)
      game.hurt=(u,e,...args)=>{
        const hp=e.hp,result=hurt(u,e,...args)
        if(u===game.player&&e===foe)impacts.push(hp-e.hp)
        return result
      }
      game.player.silence=game.time
      const a=8*Math.PI/30
      Object.assign(foe,{x:46+6*Math.cos(a),y:44+6*Math.sin(a)})
    })
    await send('touchMove',south,aim)
    await page.waitForFunction(()=>game.input.move.y>.9)
    const pulse=await guide('pulse',1)
    await send('touchEnd',aim)
    const losses=await page.evaluate(()=>{
      for(let i=0;i<17;i++)step(6)
      return impacts.map(Math.round)
    })
    assert.equal(losses.length,1)
    assert.ok(pulse.text.includes('−'+losses[0]+' HP'),pulse.text+' vs '+losses)
    await send('touchEnd')
    console.log(width,height,'Angela queue, steering and first pulse passed',pulse.text)
  }
  // The lane is clear now, but Kaizer will dash through it. Keep the
  // simulation still until the Cinder release so all three drags use
  // the same crossing, including when ordinary walk lead is disabled.
  await page.evaluate(()=>{
    step(1)
    // The movement thumb was still down when the previous channel
    // ended. Restore the caster before measuring the first beam edge.
    Object.assign(game.player,{x:46,y:44})
    Object.assign(foe,{x:80,y:70})
    window.foe=Object.assign(game.heroes[6],{x:52,y:40.5,ranks:[1,1,1],revealed:50,hp:5000,max:5000})
    game.player.cd.fill(0)
    game.settings.leadAim=false
    impacts.length=0
    if(!game.cast(foe,1,{x:0,y:1}))throw Error('Blade Tempest unavailable')
    step()
  })
  if(process.env.CAPTURE)await page.waitForFunction(()=>{
    step()
    return drawn.has(foe)
  })
  for(const slot of [0,2,1]){
    const press=await center('.spell.s'+slot,1),aim={...press,x:press.x+32}
    await send('touchStart',press)
    await send('touchMove',aim)
    await page.waitForFunction(()=>!document.querySelector('#cancelCast').hidden)
    const crossing=await guide('tempest-'+slot,[5,6,12][slot])
    assert.equal(crossing.turn,0)
    if(slot!==1){
      await send('touchCancel')
      await page.evaluate(()=>step())
      continue
    }
    assert.match(crossing.text,/^Stun · /)
    await send('touchEnd')
    const hits=await page.evaluate(()=>{
      for(let n=0;n<17;n++)step(6)
      return impacts
    })
    assert.equal(hits.length,6)
    const damage=Math.round(hits.reduce((a,b)=>a+b,0))
    assert.ok(crossing.text.includes('−'+damage+' HP'),crossing.text+' vs '+damage)
    console.log(width,height,'Angela vs Blade Tempest passed',crossing.text)
  }
  assert.deepEqual(errors,[])
  await page.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:true})
  try{
    await check(browser,320,568)
    await check(browser,844,390)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
