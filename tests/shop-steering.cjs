const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height] of [[320,568],[740,320],[1280,720]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(20000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            g.bot=g.defend=()=>{};g.wave=Infinity
            g.settings.autoBuy=false
            window.game=g
            window.advance=()=>frame(last+200)
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.advance)
      await p.evaluate(()=>{
        Object.assign(game.player,{x:50,y:50,gold:9000,level:3,ranks:[1,1,0],points:0})
        game.settings.holdSkillInfo=game.settings.autoAttack=false
        advance()
      })
      const send=touch&&await require('./send-touch.cjs')(p)
      const point=async(s,id)=>{
        const el=p.locator(s)
        await el.scrollIntoViewIfNeeded()
        const b=await el.boundingBox()
        return {id,x:b.x+b.width/2,y:b.y+b.height/2}
      }
      let thumb,origin,skill
      const start=async()=>{
        if(touch){
          origin=await point('#stick',1)
          thumb={...origin,x:origin.x+33}
          await send('touchStart',origin)
          await send('touchMove',thumb)
          await p.waitForFunction(()=>game.input.move.x>.9)
        }else await p.keyboard.down('d')
        await p.evaluate(()=>advance())
      }
      const tap=async s=>{
        if(!touch)return press(s)
        const t=await point(s,3)
        await send('touchStart',thumb,...(skill?[skill]:[]),t)
        await send('touchEnd',t)
      }
      const shop=()=>touch?tap('#shop'):p.keyboard.press('b')
      const lift=()=>touch?send('touchEnd',thumb):p.keyboard.up('d')
      const capture=state=>process.env.CAPTURE&&p.screenshot({path:'.work/shop-steering-'+width+'-'+state+'.png'})
      const label=()=>p.getAttribute('.shopState','aria-label')
      const step=()=>p.evaluate(()=>{
        advance()
        const {player:u,input:i}=game
        return {x:u.x,y:u.y,hp:u.hp,move:i.move,aim:i.aiming,cast:u.whirlUntil>game.time}
      })
      // The same thumb or held movement key survives. A skill hold must end
      // with no cast, even if its pointer comes up over a shop control.
      await start()
      if(touch){
        skill=await point('.spell.s1',2)
        await send('touchStart',thumb,skill)
      }else await p.keyboard.down('e')
      const before=await step()
      assert.ok(before.aim&&before.move.x>.9)
      await shop()
      await p.waitForSelector('dialog[open] .shopState')
      if(touch){
        await send('touchEnd',skill)
        skill=null
      }else await p.keyboard.up('e')
      const after=await step()
      assert.ok(after.x>before.x&&!after.aim&&!after.cast)
      assert.match(await label(),/100% HP · Steering/)
      await tap('.equipment nav button:has-text("Boots")')
      await tap('.goods button[data-buy]:has(img[src$="/1411.png"])')
      assert.equal(await p.locator('.inventory button').count(),1)
      if(width>320)assert.match(await p.innerText('.gearDetail'),/Only one pair of boots/)
      assert.ok((await step()).x>after.x)
      await capture('moving')
      // A payout arriving between press and release must not shift controls.
      const positions=()=>p.locator('#planPreview,#shopPresets,#resume').evaluateAll(buttons=>
        buttons.map(b=>b.getBoundingClientRect().left))
      const prior=await positions()
      await p.evaluate(()=>{game.player.gold=10000;advance()})
      assert.deepEqual(await positions(),prior)
      await tap('#shopPresets')
      await p.waitForSelector('.shopPresets[open]')
      if(touch){
        thumb={...origin,y:origin.y-33}
        await send('touchMove',thumb)
        await p.waitForFunction(()=>game.input.move.y<-.9)
        assert.ok((await step()).y<after.y)
      }else{
        // A new movement key belongs to the modal.
        await p.keyboard.down('w')
        assert.equal((await step()).move.y,0)
      }
      const status='.shopPresets header [data-life]'
      assert.equal(await p.textContent(status),await label())
      await lift()
      await step()
      const still=await step()
      assert.deepEqual(still.move,{x:0,y:0})
      assert.deepEqual(await step(),still)
      if(!touch)await p.keyboard.up('w')
      assert.match(await p.textContent(status),/Level 3/)
      await p.evaluate(()=>{game.hurt(game.heroes[5],game.player,345,false,true);advance()})
      assert.match(await p.textContent(status),/HP · Hit −345/)
      assert.equal(await p.getAttribute(status,'data-life'),'hit')
      await press('.shopPresets header button')
      await p.waitForSelector('.shopPresets',{state:'detached'})
      assert.equal(await p.getAttribute('.shopState','data-life'),'hit')
      await capture('hit')
      await press('#resume')
      await p.waitForSelector('dialog[open]',{state:'hidden'})
      await start()
      // A mouse can open the shop on a touchscreen laptop while a thumb
      // still owns the stick. The purchase must not switch input layouts.
      if(width===740)await p.click('#shop')
      else await shop()
      await p.waitForSelector('dialog[open] .shopState')
      assert.ok((await step()).move.x>.9,'opening shop stopped steering')
      await p.evaluate(()=>{game.hurt(game.heroes[5],game.player,50000,false,true);advance()})
      assert.equal(await p.getAttribute('.shopState','data-life'),'down')
      assert.match(await label(),/s · Respawn/)
      await capture('down')
      await p.evaluate(()=>{game.player.deadUntil=game.time+.15;advance()})
      const alive=await step()
      assert.ok(alive.hp>0)
      assert.deepEqual(alive.move,{x:0,y:0})
      assert.match(await label(),/100% HP · Level/)
      await lift()
      assert.equal(await p.locator('.inventory button').count(),1)
      if(width===740){
        await p.tap('#resume')
        await p.keyboard.down('d')
        assert.ok((await step()).move.x>.9)
        await p.tap('#shop')
        await p.waitForSelector('dialog[open] .shopState')
        assert.ok((await step()).move.x>.9,'touch shop cleared the movement key')
        await p.keyboard.up('d')
        await step()
        assert.deepEqual((await step()).move,{x:0,y:0})
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'steering, skill cancellation, purchase, presets, release, hit and respawn OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
