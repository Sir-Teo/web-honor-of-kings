const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Freeze a real 5v5 field to exercise an enemy outside the Practice duel.
async function check(browser,width,height){
  const touch=width<1000,canvas=width===568
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(14000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const ctx=CanvasRenderingContext2D.prototype,{fillText,clearRect}=ctx
    ctx.clearRect=function(...args){
      if(this.canvas===window.warningLayer)window.warning=null
      return clearRect.apply(this,args)
    }
    ctx.fillText=function(text,x,y,...args){
      if(/^Reflect · /.test(text)){
        const width=this.measureText(text).width
        window.warningLayer=this.canvas
        window.warning={text,left:x-width/2,right:x+width/2,bottom:y}
      }
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#play')
    await press('.roster button:has-text("Hou Yi")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {startCountersiege}=await import('./countersiege.js')
      const {purchase,indexOf}=await import('./equipment.js')
      const {useActive}=await import('./active-items.js')
      const tick=Match.prototype.tick
      Match.prototype.tick=function(){
        if(window.game)return
        window.game=this
        window.step=()=>tick.call(this,1/30)
        this.time=120
        this.defend=this.bot=()=>{}
        this.wave=Infinity
        this.settings.autoAttack=true
        const u=this.player
        Object.assign(u,{x:50,y:50,gold:50000,roamClock:1200})
        if(!purchase(u,indexOf(1156))||!useActive(this,u))throw Error('Sunpool unavailable')
        // Random drafts can include an idle Earth or ice shield that
        // fully absorbs the extra shot. Keep both test targets unshielded.
        const [v,second]=this.heroes.slice(5).filter(h=>![117,152,105].includes(h.hero.id))
        Object.assign(v,{x:55,y:49,revealed:130})
        Object.assign(second,{x:55,y:52,revealed:130,shield:0})
        startCountersiege(this,second)
        window.wearer=second
        this.lockHero(v)
      }
    })
    await press('.confirm button')
    await p.waitForFunction(()=>window.warning?.text.endsWith(' HP · Sunpool'))
    const shown=await p.evaluate(()=>warning)
    assert.ok(shown.left>0&&shown.right<width&&shown.bottom<height)
    if(!touch){
      // Last Hit has no minion nearby. The portrait remains selected, but
      // that hero cannot trigger a reflected hit from this command.
      await p.keyboard.down('z')
      await p.waitForFunction(()=>game.input.attackMode==='minion'&&!window.warning)
      assert.ok(await p.evaluate(()=>game.lockedHero()&&!game.attackTarget()))
      await p.keyboard.up('z')
      await p.waitForFunction(()=>window.warning?.text.endsWith(' HP · Sunpool'))
    }
    // Start outside Sunpool. A runner can still reach its radius before
    // impact, and a turn away should clear the warning immediately.
    await p.evaluate(()=>{
      const v=game.lockedHero()
      Object.assign(game.player,{x:46,y:50,hp:3})
      Object.assign(v,{x:52,y:50})
      Object.assign(wearer,{x:52,y:55})
      wearer.observed={x:52,y:55,life:wearer.life,at:game.time,dx:0,dy:-1,speed:4.5}
      game.settings.leadAim=false
      game.walkSpeed=()=>4.5
      game.bot=e=>{if(e===wearer)game.walk(e,{x:0,y:-1},1/30)}
    })
    await p.waitForFunction(()=>!window.warning)
    await p.evaluate(()=>game.settings.leadAim=true)
    await p.waitForFunction(()=>window.warning?.text==='Reflect · Self KO · Sunpool')
    await p.evaluate(()=>wearer.observed.dy=1)
    await p.waitForFunction(()=>!window.warning)
    await p.evaluate(()=>wearer.observed.dy=-1)
    await p.waitForFunction(()=>window.warning?.text==='Reflect · Self KO · Sunpool')
    if(process.env.CAPTURE)await p.screenshot({path:'.work/reflect-spread-'+width+'.jpg'})
    assert.ok(await p.evaluate(()=>{
      game.playerActions(1/30)
      return !game.shots.length&&!game.player.lastStrike
    }))
    await p.evaluate(()=>{wearer.revealed=0;wearer.hiddenUntil=130})
    await p.waitForFunction(()=>!window.warning)
    await p.evaluate(()=>{wearer.hiddenUntil=0;wearer.revealed=130;game.player.hp=game.player.max})
    await p.waitForFunction(()=>window.warning?.text.endsWith(' HP · Sunpool'))
    const amount=await p.evaluate(()=>Number(warning.text.match(/~(\d+)/)[1]))
    const hpLost=await p.evaluate(()=>{
      const u=game.player,before=u.hp
      game.settings.autoAttack=false
      Object.assign(game.input,{attack:true,attackPressed:true,attackMode:'basic'})
      step()
      Object.assign(game.input,{attack:false,attackPressed:false,attackMode:null})
      for(let i=0;i<21;i++)step()
      return Math.round(before-u.hp)
    })
    assert.equal(hpLost,amount)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','Moving Sunpool warning, auto hold, stealth and returned HP OK')
  }catch(e){
    if(process.env.CAPTURE)await p.screenshot({path:'.work/spread-error'+width+'.jpg'})
    throw e
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[320,568],[568,320],[844,390]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
