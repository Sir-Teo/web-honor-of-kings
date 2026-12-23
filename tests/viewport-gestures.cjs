// A mobile browser can expand and collapse its toolbars while both thumbs
// remain down. Use actual captured contacts and resize the live game view.
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,mode){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:2})
  const errors=[]
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>errors.push(e.message))
  const cdp=await p.context().newCDPSession(p)
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  const point=async(sel,id)=>{
    const b=await p.locator(sel).boundingBox()
    return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  await p.addInitScript(mode=>{
    const touchLayouts={portrait:{all:{stick:{x:.21,y:.79,size:85}}}}
    localStorage.setItem('hok.preferences',JSON.stringify({touchLayouts,stickMode:mode,holdSkillInfo:false}))
  },mode)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await p.tap('#play')
  await p.tap('.roster button:has-text("Arthur")')
  await p.evaluate(async()=>{
    const {Match}=await import('./game.js'),tick=Match.prototype.tick
    Match.prototype.tick=function(dt){
      if(!window.g){
        window.g=this
        this.bot=this.defend=()=>{}
        this.wave=Infinity
        Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],level:4})
        window.casts=[]
        const cast=this.cast.bind(this)
        this.cast=(...args)=>{
          if(args[0]===this.player)casts.push(args[1])
          return cast(...args)
        }
      }
      tick.call(this,dt)
    }
  })
  await p.tap('.confirm button')
  await p.waitForFunction(()=>window.g?.time>.3)
  assert.equal(await p.evaluate(()=>g.settings.stickMode),mode)
  const stick=await point('#stick',1),skill=await point('.spell.s1',2)
  const right={...stick,x:stick.x+50},left={...stick,x:stick.x-32},aim={...skill,x:skill.x-25}
  await send('touchStart',stick)
  await send('touchMove',right)
  await send('touchStart',right,skill)
  await send('touchMove',right,aim)
  await p.waitForFunction(()=>g.input.move.x>.9&&g.input.aiming&&!document.querySelector('#skillWheel').hidden)
  const original=await p.locator('#stick').boundingBox()
  const resize=async(w,h)=>{
    await p.setViewportSize({width:w,height:h})
    await p.waitForFunction(([w,h])=>overlay.clientWidth===w&&overlay.clientHeight===h,[w,h])
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  }
  for(const h of [height+56,height+32]){
    await resize(width,h)
    const current=await p.locator('#stick').boundingBox()
    for(const key of ['x','y','width','height'])assert.ok(Math.abs(current[key]-original[key])<.1,key)
    assert.ok(await p.evaluate(()=>g.input.move.x>.9&&g.input.aiming&&g.input.preview&&!casts.length))
  }
  await send('touchMove',left,aim)
  await p.waitForFunction(()=>g.input.move.x<-.9)
  await send('touchEnd',aim)
  await p.waitForFunction(()=>g.player.whirlUntil>g.time&&g.input.move.x<-.9)
  await send('touchEnd')
  await p.waitForFunction(()=>!g.input.move.x&&!g.input.aiming)
  assert.deepEqual(await p.evaluate(()=>casts),[1])
  const settled=await point('#stick',1)
  assert.ok(settled.y>stick.y+5,'stick returns to the new layout after release')
  // A held attack has no joystick to keep it alive. A rotation should
  // still clear it and the ensuing physical lift must not fire it again.
  const attack=await point('#attack',1)
  await send('touchStart',attack)
  await p.waitForFunction(()=>g.input.attack)
  await resize(width,height)
  assert.ok(await p.evaluate(()=>g.input.attack))
  await resize(height,width)
  await p.waitForFunction(()=>!g.input.attack)
  await send('touchEnd')
  assert.ok(await p.evaluate(()=>!g.input.attack&&!g.input.move.x&&!g.input.aiming))
  assert.deepEqual(errors,[])
  console.log(width,height,mode,'steering, aim, release, attack and rotation OK')
  await p.close()
}
async function run(){
  const browser=await launchChrome()
  try{
    for(const [w,h,mode] of [[740,320,'fixed'],[390,844,'follow'],[320,568,'visual']])await check(browser,w,h,mode)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
