const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async key=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/speed-'+key+width+'.jpg'})
  }
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("Angela")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
  })
  await press('.practicePicker .gold')
  await p.waitForFunction(()=>window.game?.time>0)
  const controls=async()=>{
    if(touch)await press('#training')
    else await p.keyboard.press('7')
    await p.waitForSelector('.practiceSpeed')
  }
  const choose=async index=>{
    if(touch)await press('.practiceSpeed [aria-keyshortcuts="'+index+'"]')
    else await p.keyboard.press(String(index))
    assert.equal(await p.getAttribute('.practiceSpeed [aria-pressed=true]','aria-keyshortcuts'),String(index))
  }
  const step=()=>touch?press('#practiceStep'):p.keyboard.press('.')
  const time=()=>p.evaluate(()=>game.time)
  await controls()
  assert.equal(await p.getAttribute('.practiceSpeed [aria-pressed=true]','aria-keyshortcuts'),'4')
  await choose(1)
  await capture('menu')
  assert.ok(await p.evaluate(()=>document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1))
  const frozen=await time()
  await press('#resume')
  await p.waitForSelector('#practiceStep:visible')
  await capture('step')
  await p.waitForTimeout(250)
  close(await time(),frozen)
  if(touch)await press('.spell.s0')
  else await p.keyboard.press('q')
  close(await time(),frozen)
  assert.ok(await p.evaluate(()=>game.fireballs.length===5&&!game.fireballs.some(b=>b.launched)))
  for(let i=0;i<5;i++)await step()
  close(await time(),frozen+5/30)
  assert.ok(await p.evaluate(()=>!game.fireballs.some(b=>b.launched)))
  await step()
  assert.ok(await p.evaluate(()=>game.fireballs.every(b=>b.launched)))
  for(let i=0;i<6;i++)await step()
  await capture('volley')
  const impact=await p.evaluate(()=>{
    for(let n=0;n<22;n++){
      if(game.practice.combo?.hits===5)return n
      document.querySelector('#practiceStep').click()
    }
  })
  assert.ok(impact>0)
  close(await time(),frozen+(12+impact)/30)
  assert.ok(await p.evaluate(()=>game.practice.combo.hits===5))
  await p.waitForSelector('#training small:not(:empty)')
  await capture('hit')
  if(touch){
    const send=await sendTouch(p)
    const center=async(selector,id)=>{
      const box=await p.locator(selector).boundingBox()
      return {x:box.x+box.width/2,y:box.y+box.height/2,id}
    }
    const stick=await center('#stick',1),button=await center('#practiceStep',2)
    const from=await time(),distance=await p.evaluate(()=>game.player.runDistance||0)
    await send('touchStart',stick)
    stick.x+=32
    await send('touchMove',stick)
    await p.waitForFunction(()=>game.input.move.x>.9)
    await send('touchStart',stick,button)
    await send('touchEnd',button)
    await send('touchEnd')
    await p.waitForFunction(t=>game.time>t,from)
    close(await time(),from+1/30)
    assert.ok(await p.evaluate(x=>game.player.runDistance>x,distance))
  }
  await controls()
  await choose(2)
  await press('#resume')
  await p.waitForSelector('#practiceStep',{state:'hidden'})
  await capture('slow')
  for(const [index,rate] of [[2,.25],[3,.5],[5,2],[4,1]]){
    if(index!==2){await controls();await choose(index);await press('#resume')}
    const {actual,expected}=await p.evaluate(async rate=>{
      const draw=()=>new Promise(resolve=>requestAnimationFrame(now=>resolve({now,t:game.time})))
      const start=await draw()
      let end
      do{end=await draw()}while(end.now-start.now<430)
      return {actual:(end.t-start.t)*30,expected:rate*(end.now-start.now)*30/1000}
    },rate)
    assert.ok(Math.abs(actual-expected)<1.01,rate+'× '+actual+' vs '+expected)
  }
  assert.equal(await p.textContent('#training b'),'')
  await controls()
  await choose(1)
  await press('#comboToggle')
  await press('.skillCombos .gold')
  await p.waitForSelector('#comboHud:visible')
  await p.waitForSelector('#practiceStep:visible')
  // The variable-length combo can be wider than four teammate portraits.
  await p.evaluate(()=>{game.player.blaze=2;game.player.blazeUntil=game.time+10})
  await p.waitForSelector('#buffs [data-effect]')
  await p.waitForFunction(()=>{
    const controls=document.querySelector('#allies').getBoundingClientRect()
    const effect=document.querySelector('#buffs [data-effect]').getBoundingClientRect()
    return controls.right<=effect.left||controls.bottom<=effect.top||effect.bottom<=controls.top
  })
  await capture('combo')
  assert.ok(await p.evaluate(()=>{
    const buttons=['#training','#practiceStep','#comboHud'].map(s=>document.querySelector(s).getBoundingClientRect())
    return buttons.every(({left,right,top,bottom},i)=>{
      const hit=document.elementFromPoint((left+right)/2,(top+bottom)/2)?.closest('button')
      return hit?.id===['training','practiceStep','comboHud'][i]&&(!i||left>=buttons[i-1].right)
    })
  }))
  assert.deepEqual(errors,[])
  await p.close()
  console.log(width,height,'practice speed, step and volley OK')
}
// One draw includes a short movement tap, a complete attack press and
// a command whose timestamp must settle the preceding simulation steps.
async function checkInputs(browser){
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(16000)
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.drawTicks){
        ${require('./virtual-input.cjs')}
        const tick=g.tick.bind(g)
        window.game=g
        window.samples=[]
        g.tick=dt=>{
          window.samples.push([g.input.move.x>.9,!!g.input.attackPressed])
          tick(dt)
        }
        window.drawTicks=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  await p.goto(url)
  await p.click('#solo')
  await p.click('.roster button:has-text("Angela")')
  await p.click('#practice')
  await p.click('.opponents [value="166"]')
  await p.click('.practicePicker .gold')
  await p.waitForFunction(()=>!!window.drawTicks)
  for(const [index,rate] of [[2,.25],[3,.5],[5,2],[4,1]]){
    await p.keyboard.press('7')
    await p.keyboard.press(String(index))
    await p.click('#resume')
    const before=await p.evaluate(()=>{samples.length=0;return game.time})
    const at=n=>p.evaluate(t=>window.at=t,n/rate)
    await at(1.2)
    await p.keyboard.down('d')
    await at(1.6)
    await p.keyboard.up('d')
    await at(2.4)
    await p.keyboard.press('Space')
    await at(4.2)
    await p.keyboard.press('x')
    close(await p.evaluate(()=>game.time),before+4/30)
    await at(0)
    const trace=await p.evaluate(n=>{drawTicks(n);return samples},6.75/rate)
    assert.deepEqual(trace,Array.from({length:6},(_,i)=>[i===1,i===2]),rate+'× taps')
    close(await p.evaluate(()=>game.time),before+6/30)
  }
  // A pending fractional tick must never carry into a manual step.
  await p.keyboard.press('7')
  await p.keyboard.press('1')
  await p.click('#resume')
  await p.evaluate(()=>{samples.length=0;drawTicks(120)})
  await p.keyboard.press('d')
  await p.keyboard.press('Space')
  await p.keyboard.press('.')
  await p.keyboard.press('.')
  assert.deepEqual(await p.evaluate(()=>samples),[[true,true],[false,false]])
  assert.deepEqual(errors,[])
  console.log('Scaled timestamps, delayed draws, step taps OK')
  await p.close()
}

async function run(){
  const browser=await launch()
  try{
    await checkInputs(browser)
    for(const size of [[1280,720],[320,568],[568,320],[390,844],[844,390]])await check(browser,...size)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
