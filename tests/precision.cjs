const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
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
