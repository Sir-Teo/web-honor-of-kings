const {observeBars}=require('./bar-anchors.cjs')
// Resolve separate desktop commands between two actual draws.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(12000)
    await observeBars(page)
    await page.route('**/battle.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        if(!window.advance){
          ${require('./virtual-input.cjs')}
          window.game=g
          window.view=view
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          Object.assign(g.settings,{autoAttack:false,target:'near',portraits:true})
          Object.assign(g.player,{x:50,y:50})
          window.near=Object.assign(g.heroes[5],{x:48,y:50,revealed:100})
          window.far=Object.assign(g.heroes[6],{x:54,y:50,revealed:100})
          window.advance=n=>frame(last+n*1000/tickRate)
        }`)
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.click('#play')
    await page.click('.roster button:has-text("Hou Yi")')
    await page.click('.confirm button')
    await page.waitForSelector('#score time')
    const advance=n=>page.evaluate(n=>advance(n),n)
    await advance(3)
    const at=n=>page.evaluate(n=>window.at=n,n)
    const ready=async(delay=0)=>{
      const [a,b]=await page.evaluate(delay=>{
        game.lockTarget(null)
        Object.assign(game.player,{next:game.time+delay,busy:0,lastStrike:null})
        window.at=.25
        return [near,far].map(u=>[bars.get(u).x,bars.get(u).y])
      },delay)
      await page.mouse.move(...b)
      return [a,b]
    }
    const hit=()=>page.evaluate(()=>{
      const target=game.player.lastStrike?.target
      return target===near?'near':target===far?'far':null
    })
    const results={}
    for(const key of ['mouse','Space','Shift+Space']){
      const [a,b]=await ready()
      if(key==='mouse')await page.mouse.click(...b)
      else await page.keyboard.press(key)
      await at(1.5)
      await page.mouse.move(...a)
      await advance(2)
      results[key]=await hit()
      assert.ok(await page.evaluate(()=>game.input.hover===near),'hover should already follow the cursor')
    }
    // Outside the 150 ms buffer, no target has been reserved. The
    // seventh tick readies a held attack, before the cursor moves.
    const [next]=await ready(.22)
    await page.keyboard.down('Space')
    await at(7.5)
    await page.mouse.move(...next)
    await advance(8)
    results.hold=await hit()
    await page.evaluate(()=>game.player.next=game.player.busy=0)
    await advance(1)
    assert.equal(await hit(),'near')
    await at(.1)
    await page.keyboard.up('Space')
    await advance(1)
    // A later explicit lock must not retroactively change a previous swing.
    for(const key of ['cycle','shiftClick']){
      const [a]=await ready()
      await page.keyboard.press('Space')
      await at(1.5)
      if(key==='cycle')await page.keyboard.press('l')
      else{
        await page.keyboard.down('Shift')
        await page.mouse.click(...a)
        await page.keyboard.up('Shift')
      }
      await advance(2)
      results[key]=await hit()
      assert.ok(await page.evaluate(()=>game.lockedHero()===near))
    }
    assert.deepEqual(results,{mouse:'far',Space:'far','Shift+Space':'far',hold:'far',cycle:'far',shiftClick:'far'})
    // The last visible bar belongs to a specific opponent. A click on
    // it must not turn into a chase on empty ground or an attack on near.
    const capture=async(name,action)=>{
      const label=page.locator('#status.pursuitEnded span')
      assert.equal(await label.textContent(),'Target lost · '+action+' canceled')
      assert.ok(await page.isHidden('#targetInfo'))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/target-loss-'+name+'-1280.png'})
    }
    for(const button of ['right','left']){
      const [,b]=await ready()
      await page.evaluate(()=>{
        game.until=0
        game.later(null,.01,()=>Object.assign(far,{revealed:0,hiddenUntil:game.time+2}))
      })
      if(button==='right')await at(1.5)
      await page.mouse.click(...b,{button})
      await advance(3)
      assert.ok(await page.evaluate(()=>!game.canFocus(far)&&game.canFocus(near)&&
        !game.input.order&&!game.input.bufferedAttack&&!game.player.lastStrike))
      await capture(button,button==='right'?'Chase':'Attack')
      await page.evaluate(()=>Object.assign(far,{revealed:100,hiddenUntil:0}))
      await advance(3)
      assert.equal(await hit(),null)
    }
    // A different command can already have advanced the match without
    // redrawing. The nearer body beneath the old one is still selectable
    // for a hover, but neither click may switch to it on this draw.
    await page.evaluate(()=>{near.x=far.x})
    await advance(3)
    await ready()
    const overlapping=await page.evaluate(()=>{
      const c=view.cameraCenter(),xy=view.cameraSpan.project(far.x-c.x,far.y-c.y,1)
      const first=view.pickEnemy(...xy)
      first.life++
      if(!view.pickEnemy(...xy)||view.pickEnemy(...xy)===first)throw Error('expected overlapping bodies')
      return xy
    })
    await page.mouse.click(...overlapping,{button:'right'})
    assert.ok(await page.evaluate(()=>!game.input.order))
    await page.mouse.click(...overlapping)
    await advance(2)
    assert.equal(await hit(),null)
    await page.evaluate(()=>{near.x=48})
    await advance(3)
    // A rejected chase leaves an earlier walk intact. Ctrl still orders
    // an attack-move over the exact same part of the field.
    const [,point]=await ready()
    await page.evaluate(()=>{
      game.order({x:45,y:50})
      window.previous=game.input.order
      far.life++
    })
    await page.mouse.click(...point,{button:'right'})
    assert.ok(await page.evaluate(()=>previous&&game.input.order===previous))
    await page.keyboard.down('Control')
    await page.mouse.click(...point,{button:'right'})
    await page.keyboard.up('Control')
    assert.ok(await page.evaluate(()=>game.input.order?.attackMove&&!game.input.order.target))
    await page.keyboard.press('x')
    await advance(2)
    // When the actor respawns, the old body must not retain hover
    // priority. The normal nearest-enemy preference takes over.
    await ready()
    await page.keyboard.press('Space')
    await page.evaluate(()=>far.life++)
    await advance(1)
    assert.equal(await hit(),'near')
    // A command can advance the simulation before another frame paints.
    // Body and bar must both follow the last draw and reject a new life.
    assert.deepEqual(await page.evaluate(()=>{
      const c=view.cameraCenter(),body=view.cameraSpan.project(far.x-c.x,far.y-c.y,1)
      const picks=()=>[view.pickEnemy(...body)===far,view.pickEnemy(bars.get(far).x,bars.get(far).y)===far]
      const drawn=picks()
      far.x+=3
      const moved=picks()
      far.life++
      return [drawn,moved,picks()]
    }),[[true,true],[true,true],[false,false]])
    assert.deepEqual(errors,[])
    console.log('Attack targets across cursor, held input and lock changes passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
