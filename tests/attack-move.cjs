const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hybrid] of [[1280,720,false],[800,450,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:hybrid})
      const errors=[]
      p.setDefaultTimeout(11000)
      p.on('pageerror',error=>errors.push(error.message))
      await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.click('.roster button:has-text("Hou Yi")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=120
          Object.assign(this.player,{x:50,y:50})
          window.enemy=Object.assign(this.heroes[5],{x:55,y:50})
        }
        window.rangeLayers=()=>world.children.filter(o=>o.visible&&o.name.startsWith('Attack range '))
      })
      await p.click('.confirm button')
      await p.waitForFunction(()=>window.game&&window.world)
      const x=width*.4,y=height*.5
      if(hybrid)await p.evaluate(()=>{
        document.addEventListener('pointermove',()=>{
          window.firstVitals=document.querySelector('#vitals').innerText
        },{once:true})
      })
      await p.mouse.move(x,y)
      if(hybrid)assert.match(await p.evaluate(()=>firstVitals),/Hou Yi[\s\S]+\d+ \/ \d+[\s\S]+\d+ \/ \d+/)
      await p.keyboard.down('Control')
      await p.waitForFunction(()=>game.input.movePreview?.target===enemy&&rangeLayers().length===2&&
        rangeLayers().every(m=>Math.abs(m.scale.x/2.02-game.player.range)<.001)&&
        world.children.some(o=>o.name==='Target precise Character'&&o.visible&&o.position.x===enemy.x))
      assert.ok(await p.evaluate(()=>!game.input.order&&!game.player.lastStrike))
      const hint=p.locator('#castHint')
      assert.ok((await hint.innerText()).includes(await p.evaluate(()=>enemy.hero.name)))
      assert.ok(await hint.evaluate(el=>el.getBoundingClientRect().left>=0&&el.getBoundingClientRect().right<=innerWidth))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/attack-move-'+width+'.jpg'})
      await p.evaluate(()=>{game.player.daybreakUntil=125;game.player.face={x:1,y:0}})
      await p.waitForFunction(()=>rangeLayers().length===2&&rangeLayers().every(m=>
        Math.abs(m.scale.x/2.02-game.player.range-1.25)<.001&&Math.abs(m.rotation.z+Math.PI/2)<.001))
      // Sunpool marks the closest splash target without changing the order.
      await p.evaluate(()=>{
        game.player.sunpool=true
        window.second=Object.assign(game.heroes[6],{x:55,y:53,exposed:140})
        window.splash=()=>world.children.find(o=>o.name==='Sunpool target'&&o.visible)
      })
      await p.waitForFunction(()=>splash()?.position.y===.14&&splash().position.z===second.y&&game.input.movePreview.target===enemy)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/sunpool-'+width+'.jpg'})
      await p.evaluate(()=>{second.exposed=0;second.hiddenUntil=140})
      await p.waitForFunction(()=>!splash())
      await p.evaluate(()=>enemy.hiddenUntil=140)
      await p.waitForFunction(()=>!game.input.movePreview.target&&
        !world.children.some(o=>o.name==='Target precise Character'&&o.visible))
      assert.match(await hint.innerText(),/No target in range/)
      await p.evaluate(()=>enemy.hiddenUntil=0)
      await p.waitForFunction(()=>game.input.movePreview?.target===enemy)
      await p.mouse.click(x,y,{button:'right'})
      await p.keyboard.up('Control')
      await p.waitForFunction(()=>!game.input.movePreview&&game.input.order?.attackMove)
      await p.waitForFunction(()=>!rangeLayers().length&&world.children.some(o=>o.visible&&o.name==='Daybreak radius'))
      assert.equal(await hint.textContent(),'')
      assert.ok(await p.evaluate(()=>{
        game.playerActions(1/30)
        return game.input.focus===enemy
      }))
      await p.keyboard.press('x')
      // Hou Yi opens with Afterglow. A locked skill would spend a point instead of aiming.
      assert.equal(await p.evaluate(()=>game.player.ranks[1]),1)
      await p.keyboard.down('e')
      await p.keyboard.down('Control')
      await p.waitForFunction(()=>game.input.preview&&!game.input.movePreview)
      assert.match(await hint.innerText(),/to cast|Cooling down/)
      await p.mouse.click(x,y,{button:'right'})
      await p.keyboard.up('e')
      await p.waitForFunction(()=>game.input.movePreview&&!game.input.preview)
      if(hybrid){
        await p.touchscreen.tap(x,y)
        await p.waitForSelector('#stick:visible')
        assert.ok(await p.evaluate(()=>!game.input.movePreview&&!game.input.order))
        assert.equal(await hint.textContent(),'')
      }
      await p.keyboard.up('Control')
      assert.deepEqual(errors,[])
      console.log(width,height,'attack range, marker, fog, order and input handoff OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
