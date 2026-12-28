const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

// Hold the first frame still so a cloud can cross the bolt and wave
// exactly one tick apart. Keep the real match, HUD and renderer.
async function check(browser,width,height){
  const canvas=width===568
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  p.setDefaultTimeout(30000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const ctx=CanvasRenderingContext2D.prototype,{fillText}=ctx
    ctx.fillText=function(text,x,y,...args){
      if(window.labels&&(/^Reflect · /.test(text)||text==='2 · Wave'||text==='2'))
        window.labels.push({text,x,y})
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  await p.route('**/game.js',async route=>{
    const response=await route.fetch()
    const teams=[[537,169,110,112,118],[167,109,153,105,142]]
    const body=(await response.text()).replace('matchTeams(pick,pool)',
      JSON.stringify(teams)+'.map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
    await route.fulfill({response,body})
  })
  await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.paint){
        window.game=g
        g.bot=g.defend=()=>{}
        g.wave=Infinity
        g.time=120
        window.paint=()=>{window.labels=[];frame(last);return window.labels}
      }`)
    await route.fulfill({response,body})
  })
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Devara")')
    await p.tap('.confirm button')
    await p.waitForFunction(()=>!!window.paint)
    await p.evaluate(async()=>{
      const {rideNimbus}=await import('./wukong.js')
      const {startCountersiege}=await import('./countersiege.js')
      const g=game,u=g.player,v=g.heroes[5]
      g.walkSpeed=()=>4.5
      Object.assign(g.settings,{leadAim:false,autoAttack:false,shotWarnings:true})
      Object.assign(u,{x:52,y:50,baseSpeed:0,thunderHit:125,legacyUntil:125,nextShop:Infinity})
      const m=Object.assign(g.heroes[6],{x:57,y:50,stun:126,revealed:130})
      Object.assign(v,{x:57,y:51,hp:6000,max:6000,shield:0,revealed:130,nextShop:Infinity})
      g.lockHero(m)
      startCountersiege(g,v)
      window.fly=(y,elapsed)=>{
        Object.assign(v,{x:57,y,recall:126})
        rideNimbus(v,120-elapsed)
        return paint()
      }
    })
    const cdp=await p.context().newCDPSession(p)
    const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const center=async(selector,id)=>{
      const b=await p.locator(selector).boundingBox()
      return {id,x:b.x+b.width/2,y:b.y+b.height/2}
    }
    const stick=await center('#stick',1),move={...stick,y:stick.y-40}
    await touch('touchStart',stick)
    await touch('touchMove',move)
    await touch('touchStart',move,await center('#attack',2))
    const both=await p.evaluate(()=>fly(55,.4))
    assert.ok(await p.evaluate(()=>game.input.attack&&game.input.move.y<0))
    assert.ok(both.some(m=>m.text==='2 · Wave'),JSON.stringify(both))
    const single=await p.evaluate(()=>fly(53,.25))
    const warning=single.find(m=>m.text.endsWith(' HP · Echo'))
    assert.ok(warning&&single.some(m=>m.text==='2')&&!single.some(m=>m.text==='2 · Wave'),JSON.stringify(single))
    assert.ok(warning.x>0&&warning.x<width&&warning.y>0&&warning.y<height)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/thunder-guide-'+width+'.jpg'})
    const hidden=await p.evaluate(()=>{
      Object.assign(game.heroes[5],{revealed:0,hiddenUntil:130})
      return paint()
    })
    assert.ok(!hidden.some(m=>m.text.startsWith('Reflect')))
    const result=await p.evaluate(()=>{
      const g=game,u=g.player,v=g.heroes[5]
      Object.assign(v,{revealed:130,hiddenUntil:0})
      const hp=u.hp
      g.tick(1/30)
      Object.assign(g.input,{attack:false,attackPressed:false,attackMode:null})
      for(let i=1;i<22;i++)g.tick(1/30)
      return {loss:Math.round(hp-u.hp),grounded:!v.nimbus}
    })
    assert.deepEqual(result,{loss:Number(warning.text.match(/~(\d+)/)[1]),grounded:true})
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','Legacy labels, stealth, Nimbus landing and reflection OK')
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launchChrome()
  try{
    for(const size of [[568,320],[844,390],[320,568]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
