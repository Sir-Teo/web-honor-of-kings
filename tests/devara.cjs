const dash=require('../web/assets/thunderblaze.json')
const echo=require('../web/assets/echo.json')
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      await press('.skills button[title="Millennium Echo"]')
      await p.waitForSelector('.skills img[src$="537-0-legacy.png"]')
      const clip=p.waitForResponse(r=>r.url().endsWith('/legacy-spell2.json'))
      await press('.skills button[title="Divine Judgment"]')
      await clip
      const attack=p.waitForResponse(r=>r.url().endsWith('/legacy-atk1.json'))
      await press('.stage')
      await attack
      await p.waitForSelector('.skills img[src$="537-1-legacy.png"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:38,level:4,ranks:[2,1,1]})
            // Judgment pushes a target at 5 to 7.9, just inside Legacy's 8-unit reach.
            Object.assign(this.heroes[5],{x:55,y:50,hp:10000,max:10000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(window.echoPhase==='dash'&&this.player.lightningDash&&this.time-this.player.lightningDash.at>.14)window.freeze=true
          if(window.echoPhase==='rise'&&this.player.rising>this.time&&this.player.rising-this.time<.8)window.freeze=true
          if(window.echoPhase==='land'&&this.fx.some(f=>f.echo&&this.time-f.start>.15))window.freeze=true
          if(window.capture&&this.judgments[0]?.detonate)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(!hasTouch)await p.mouse.move(width*.6,height*.5)
      await p.waitForFunction(()=>window.actor?.last==='Idle')
      const session=await p.context().newCDPSession(p)
      const stick=hasTouch&&await p.locator('#stick').boundingBox()
      const steer=async down=>{
        if(!hasTouch)return down?p.keyboard.down('d'):p.keyboard.up('d')
        const point={x:stick.x+stick.width/2+20,y:stick.y+stick.height/2,id:1}
        await session.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?[point]:[]})
      }
      await steer(true)
      await p.waitForFunction(()=>actor.last==='Idle_Run')
      await p.waitForFunction(()=>actor.last==='Run')
      await steer(false)
      await p.waitForFunction(()=>actor.last==='Run_Idle')
      const checkDash=async key=>{
        await p.evaluate(()=>{window.echoPhase='dash';game.player.cd[0]=0})
        await cast(0)
        await p.waitForFunction(()=>window.freeze)
        await p.waitForFunction(name=>world.children.some(m=>m.visible&&m.name===name),dash[key].name)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/'+key+width+'.jpg'})
        await p.evaluate(()=>{window.freeze=false;window.echoPhase=null})
        await p.waitForFunction(name=>!world.children.some(m=>m.visible&&m.name===name),dash[key].name)
      }
      await checkDash('trace')
      await p.waitForFunction(()=>actor.last==='Spell1_Idle')
      await steer(true)
      await p.waitForFunction(()=>['Spell1_Run','Idle_Run'].includes(actor.last))
      await steer(false)
      await p.evaluate(()=>Object.assign(game.player,{x:50,y:50}))
      const parts=async(keys,visible)=>p.waitForFunction(([names,visible])=>
        names.every(name=>world.children.some(m=>m.name===name&&m.visible===visible)),
        [keys.map(key=>echo[key].name),visible])
      const rising=['rise','rim','weapon'],landing=['lightning','spread','cracks']
      await p.evaluate(()=>window.echoPhase='rise')
      await cast(2)
      await p.waitForFunction(()=>window.freeze)
      await parts(rising,true)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/echo-rise'+width+'.jpg'})
      await p.evaluate(()=>{window.freeze=false;window.echoPhase='land'})
      await p.waitForFunction(()=>window.freeze)
      await parts(rising,false)
      await parts([...landing,'aura'],true)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/echo-land'+width+'.jpg'})
      await p.evaluate(()=>{window.freeze=false;window.echoPhase=null})
      await p.waitForSelector('.legacyUntil')
      await p.waitForFunction(()=>actor.last==='Spell3'&&actor.transformed.visible)
      await p.evaluate(()=>window.capture=true)
      await cast(1)
      await p.waitForFunction(()=>window.freeze&&actor.transformed.visible)
      await parts(landing,false)
      await parts(['aura'],true)
      await p.waitForSelector('#attack.empowered')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/devara'+width+'.jpg'})
      await p.evaluate(()=>window.capture=window.freeze=false)
      await p.waitForFunction(()=>actor.last==='Spell2_1'&&actor.transformed.visible)
      await p.waitForFunction(()=>!game.judgments.length&&game.player.busy<game.time)
      assert.deepEqual(await p.evaluate(()=>[game.attackReach(),game.attackTarget()===game.heroes[5]]),[8,true])
      if(hasTouch)await press('#attack')
      else await p.keyboard.press('Space')
      await p.waitForSelector('.spell.s1.extra')
      assert.equal(await p.evaluate(()=>game.player.resolve),6)
      await cast(1)
      await p.waitForFunction(()=>game.player.resolve===0)
      await p.waitForFunction(()=>game.player.busy<game.time)
      await checkDash('legacyTrace')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.innerText('.pauseMenu dl'),/Thunder Resolve/)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Devara transformation and free cast passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
