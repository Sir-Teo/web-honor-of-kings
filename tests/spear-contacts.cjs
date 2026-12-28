const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

// Freeze the game clock between captures, then step the real attack,
// movement and projectile queues. Keep the touch input and both renderers.
async function check(browser,width,height){
  const canvas=width===568
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
  const errors=[]
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const capture=name=>process.env.CAPTURE?p.screenshot({path:'.work/spear-'+name+width+'.jpg'}):null
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const ctx=CanvasRenderingContext2D.prototype,{fillText}=ctx
    ctx.fillText=function(text,x,y,...args){
      if(window.labels&&/^\d hits?$/.test(text))labels.push({text,x,y})
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  if(!canvas)await require('./watch-actor.cjs')(p)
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
    await p.tap('.roster button:has-text("Ying")')
    await p.tap('.confirm button')
    await p.waitForFunction(()=>!!window.paint)
    await p.evaluate(()=>{
      const g=game,u=g.player,[v,a]=g.heroes.slice(5).filter(e=>![117,152,105].includes(e.hero.id))
      Object.assign(g.settings,{leadAim:true,autoAttack:false})
      g.walkSpeed=()=>5
      g.sample=()=>false
      window.setup=n=>{
        g.time+=5
        const t=g.time
        Object.assign(u,{x:50,y:50,baseSpeed:0,willUntil:t+4,stacks:n,stun:0,next:0,busy:0,lastStrike:null,nextShop:Infinity})
        for(const e of [v,a])Object.assign(e,{x:52,y:50,hp:6000,max:6000,shield:0,revealed:t+5,nextShop:Infinity})
        if(n===3)Object.assign(a,{x:58.5,observed:null})
        else{
          a.y=54.2
          a.observed={x:a.x,y:a.y,life:a.life,at:t,dx:0,dy:-1,speed:5}
        }
        g.bot=e=>{if(e===a&&n!==3)g.walk(a,{x:0,y:-1},1/30)}
        g.lockHero(v)
        paint()
      }
      window.release=()=>{
        g.attack(u,v)
        Object.assign(g.input,{attack:false,attackPressed:false,attackMode:null})
      }
      window.advance=ticks=>{
        for(let i=0;i<ticks;i++)g.tick(1/30)
        return {main:v.hp,extra:a.hp}
      }
      window.conceal=off=>{
        Object.assign(a,{hiddenUntil:off?g.time+4:0,revealed:off?0:g.time+4})
      }
      window.ring=()=>world.children.filter(m=>m.visible&&m.name==='Melee target').length
    })
    const cdp=await p.context().newCDPSession(p)
    const show=async(expected,ring)=>{
      const labels=await p.evaluate(()=>paint())
      assert.deepEqual(labels.map(b=>b.text).sort(),expected,JSON.stringify(labels))
      for(const b of labels)assert.ok(b.x>0&&b.x<width&&b.y>0&&b.y<height)
      if(!canvas)assert.equal(await p.evaluate(()=>window.ring()),ring)
    }
    for(const n of [1,2,3]){
      await p.evaluate(n=>setup(n),n)
      const box=await p.locator('#attack').boundingBox()
      const touch={x:box.x+box.width/2,y:box.y+box.height/2,id:1}
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]})
      await p.evaluate(()=>paint())
      assert.ok(await p.evaluate(()=>game.input.attack))
      const main=['','4 hits','3 hits','1 hit'][n],extra=['','3 hits','2 hits','1 hit'][n]
      await show([extra,main],1)
      await capture('aim'+n+'-')
      await p.evaluate(()=>conceal(true))
      await show([main],0)
      await p.evaluate(()=>conceal(false))
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      const hp=await p.evaluate(n=>{
        release()
        const hp=advance(n===3?30:14)
        if(n===3)game.player.stun=game.time+1
        return hp
      },n)
      assert.ok(hp.main<6000)
      assert.equal(hp.extra<6000,n===1)
      await show(n===3?['1 hit']:[n===2?'1 hit':'2 hits','2 hits'],1)
      await capture('active'+n+'-')
      const end=await p.evaluate(()=>advance(24))
      assert.ok(end.extra<hp.extra)
      await show([],0)
    }
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','Spear Will counts, stealth, late hits and wave after stun OK')
  }catch(e){
    await capture('error-')
    throw e
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launchChrome()
  try{
    for(const size of [[568,320],[320,568],[844,390]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
