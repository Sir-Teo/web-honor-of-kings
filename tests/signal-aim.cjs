const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')

async function run(){
  const browser=await launchChrome({canvas:true})
  try{
    for(const [width,height,mobile] of [[320,568,true],[740,320,true],[1280,720,false]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
      p.setDefaultTimeout(16000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>mobile?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      // Change vision and target identity between real down/up events.
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.time=1
          window.enemy=g.heroes[5]
          Object.assign(g.player,{x:45,y:50})
          Object.assign(enemy,{x:51,y:50,revealed:10})
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.g)
      const map=p.locator('#signalMap canvas'),caption=p.locator('#signalMap small')
      const open=async()=>{
        if(mobile)await press('#expandMap')
        else await p.keyboard.press('m')
        await map.waitFor()
      }
      const center=async s=>{
        const b=await p.locator(s).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:2}
      }
      const touch=mobile&&await sendTouch(p)
      const start=async pos=>{
        if(mobile)return touch('touchStart',pos)
        await p.mouse.move(pos.x,pos.y)
        await p.mouse.down()
      }
      const move=pos=>mobile?touch('touchMove',pos):p.mouse.move(pos.x,pos.y)
      const end=()=>mobile?touch('touchEnd'):p.mouse.up()
      const waitText=text=>p.waitForFunction(t=>document.querySelector('#signalMap small').textContent.includes(t),text)
      await open()
      const box=await map.boundingBox()
      const at=(x,y,b=box)=>({x:b.x+x*b.width/100,y:b.y+y*b.height/100,id:2})
      await start(at(51,50))
      const name=await p.evaluate(()=>enemy.hero.name)
      await waitText('Attack '+name)
      const after=await map.boundingBox()
      assert.ok(Math.abs(after.y-box.y)<1&&Math.abs(after.x-box.x)<1,'preview moved map')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/signal-aim-'+width+'.png'})
      await p.evaluate(()=>{
        enemy.x=64
        Object.assign(g.heroes[6],{x:51,y:50,revealed:10})
      })
      await waitText('Target changed')
      assert.ok(!await caption.getAttribute('data-preview'))
      await end()
      assert.ok(await map.isVisible())
      await waitText('Signal canceled')
      assert.ok(await p.evaluate(()=>!g.call&&!g.signalReport))
      await start(at(51,50))
      await p.evaluate(()=>g.heroes[6].x=65)
      await waitText('Target changed')
      await move(at(43,43))
      await waitText('Check the brush')
      await move({x:box.x+box.width+6,y:box.y+30,id:2})
      await waitText('Release to cancel')
      await end()
      assert.ok(await p.evaluate(()=>!g.call))
      await start(at(43,43))
      await end()
      await map.waitFor({state:'hidden'})
      assert.ok(await p.evaluate(()=>g.call.brushWarning))
      await p.evaluate(()=>{g.time+=1.1;enemy.x=51})
      await open()
      await start(await center('[data-call=retreat]'))
      await move(at(51,50))
      await waitText('Retreat')
      await p.evaluate(()=>enemy.x=66)
      await end()
      await map.waitFor({state:'hidden'})
      assert.ok(await p.evaluate(()=>g.call.type==='retreat'&&Math.abs(g.call.x-51)<1&&!g.call.heroTarget))
      if(mobile){
        await p.evaluate(()=>{g.time+=1.1;enemy.x=51})
        const plus=await center('#expandMap'),mini=await p.locator('#mini').boundingBox()
        const stick={...await center('#stick'),id:1}
        stick.x+=24
        await touch('touchStart',stick)
        await touch('touchStart',stick,plus)
        const spot=at(51,50,mini)
        await touch('touchMove',stick,spot)
        await p.waitForFunction(()=>document.querySelector('#quickSignals small').textContent==='Attack '+enemy.hero.name)
        await p.evaluate(()=>enemy.x=66)
        await p.waitForFunction(()=>document.querySelector('#quickSignals small').textContent.includes('Target changed'))
        await touch('touchEnd',spot)
        assert.ok(await p.evaluate(()=>g.call.type==='retreat'&&g.input.move.x>.9))
        // A secondary pointer has no native click. It can still drag on
        // the full map and issue one command without dropping the stick.
        await touch('touchStart',stick,plus)
        await touch('touchEnd',plus)
        await map.waitFor()
        const brush=at(43,43)
        await touch('touchStart',stick,at(51,50))
        await touch('touchMove',stick,brush)
        await waitText('Check the brush')
        await touch('touchEnd',brush)
        await map.waitFor({state:'hidden'})
        assert.ok(await p.evaluate(()=>g.call.brushWarning&&g.input.move.x>.9))
        await touch('touchEnd')
      }
      assert.deepEqual(errors,[])
      console.log(width,'preview, target changes, slide, cancel, explicit call and input ownership passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
