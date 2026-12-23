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
      p.setDefaultTimeout(8000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await press('[name=portraits]')
      if(hasTouch)await press('[name=preciseAttack]')
      await press('.settings .gold')
      await press('#play')
      await press('.roster button:has-text("Hou Yi")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50})
            window.foe=Object.assign(this.heroes[5],{x:54,y:50})
            window.creep=Object.assign(this.add(1,'minion',{x:43,y:50},5000,10,2),{skin:'wizard1',stun:100})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForFunction(()=>window.game&&game.time>.2)
      let touch,start,move,stick
      if(hasTouch){
        const cdp=await p.context().newCDPSession(p)
        touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        const b=await p.locator('#attack').boundingBox()
        start={x:b.x+b.width/2,y:b.y+b.height/2,id:2}
        move={...start,x:start.x-b.width*.68*7/16}
        const s=await p.locator('#stick').boundingBox()
        stick={x:s.x+s.width/2,y:s.y+s.height/2,id:1}
        await touch('touchStart',start)
        await touch('touchMove',move)
        await p.waitForFunction(()=>game.input.precision?.target===creep)
        await touch('touchCancel')
        await p.waitForFunction(()=>!game.input.precision&&!game.input.attack)
        assert.ok(await p.evaluate(()=>!game.lockedTarget()&&!game.player.attackAt))
        await touch('touchStart',stick)
        await touch('touchStart',stick,start)
        await touch('touchMove',stick,move)
        await p.waitForFunction(()=>game.input.precision?.target===creep)
        assert.ok(await p.isVisible('#skillWheel'))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/precise'+width+'.jpg'})
        stick.y-=15
        await touch('touchMove',stick,move)
        await p.waitForFunction(()=>game.player.y<49.9&&game.input.precision?.target===creep)
        await touch('touchEnd',move)
        await touch('touchEnd')
      }else{
        const scale=Math.max(width/45,height/27)
        await p.keyboard.down('Shift')
        await p.mouse.click(width/2-7*scale,height/2-.4*scale)
        await p.keyboard.up('Shift')
        await p.waitForFunction(()=>game.lockedTarget()===creep)
        await p.keyboard.press('Space')
      }
      await p.waitForFunction(()=>game.lockedTarget()===creep&&creep.hp<creep.max)
      assert.ok(await p.evaluate(()=>foe.hp===foe.max&&!game.lockedHero()))
      if(hasTouch){
        await touch('touchStart',start)
        await touch('touchMove',{...start,y:start.y-42})
        await p.waitForFunction(()=>game.input.precision?.y<0&&!game.input.precision.target)
        await touch('touchEnd')
        await p.waitForFunction(()=>!game.input.lock&&!game.input.precision)
        await touch('touchStart',start)
        await p.waitForFunction(()=>foe.hp<foe.max)
        const skill=await p.locator('.spell.s1').boundingBox()
        const finger={x:skill.x+skill.width/2,y:skill.y+skill.height/2,id:3}
        await touch('touchStart',start,finger)
        await touch('touchMove',start,{...finger,x:finger.x-22})
        await p.waitForFunction(()=>game.input.aiming&&game.input.attack&&game.input.preview)
        await touch('touchCancel')
        await p.waitForFunction(()=>!game.input.aiming&&!game.input.attack)
        assert.equal(await p.isVisible('#skillWheel'),false)
        // Reverse the order. Aim a skill while steering, then press
        // Attack with a third finger and move it across the drag zone.
        const home={...stick,y:stick.y+15},east={...home,x:home.x+23}
        const aim={...finger,x:finger.x-28}
        await p.evaluate(()=>{
          const u=game.player
          Object.assign(foe,{x:u.x+4,y:u.y,hp:10000,max:10000,revealed:100})
          game.lockTarget(foe)
          const cast=game.cast.bind(game)
          window.placements=[]
          game.cast=(actor,i,...args)=>{
            const used=cast(actor,i,...args)
            if(used&&actor===u&&i===1)placements.push(u.afterglow.center.x-u.x)
            return used
          }
        })
        await touch('touchStart',home)
        await touch('touchMove',east)
        await touch('touchStart',east,finger)
        await touch('touchMove',east,aim)
        await p.waitForFunction(()=>game.input.aiming&&game.input.move.x>.9&&game.input.preview?.x<0)
        const cursor=()=>p.locator('#skillWheel img').evaluate(b=>b.style.transform)
        const before=await cursor()
        const attackAt=await p.evaluate(()=>game.player.attackAt)
        await touch('touchStart',east,aim,start)
        await touch('touchMove',east,aim,move)
        await p.waitForFunction(t=>game.input.attack&&game.player.attackAt>t&&game.player.lastStrike?.target===foe,attackAt)
        assert.ok(await p.evaluate(()=>game.input.aiming&&!game.input.precision&&game.input.move.x>.9&&game.lockedTarget()===foe))
        await touch('touchEnd',move)
        await p.waitForFunction(()=>game.input.aiming&&!game.input.attack)
        assert.equal(await cursor(),before)
        assert.ok(await p.isVisible('#skillWheel'))
        await touch('touchEnd',aim)
        await p.waitForFunction(()=>!game.input.aiming&&game.player.cd[1]>game.time&&game.input.move.x>.9)
        await touch('touchEnd')
        await p.waitForFunction(()=>!game.input.move.x&&!game.input.move.y)
        const placements=await p.evaluate(()=>window.placements)
        assert.equal(placements.length,1)
        assert.ok(placements[0]<0,'Afterglow should land on the left, opposite the attack target')
      }else{
        await p.keyboard.press('x')
        await p.waitForFunction(()=>!game.input.lock)
      }
      assert.deepEqual(errors,[])
      console.log(width,'Precise attack OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
