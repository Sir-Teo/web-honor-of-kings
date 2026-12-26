const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const [width,height,mode] of [[320,568,'classic'],[740,320,'compact'],[1280,720,'detailed']]){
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
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.advance)
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        const u=game.player
        u.gold=20000
        window.equip=(...ids)=>{
          for(const id of ids)if(!purchase(u,indexOf(id)))throw Error('Unable to equip '+id)
        }
        equip(1421,1129,11211,1111)
        u.bootReady=0
        advance()
      })
      await press('#shop')
      if(mode!=='classic'){
        await press('#shopLayout')
        await press('[data-layout="'+mode+'"]')
      }
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/gear-change-'+width+'-'+label+'.png'})
      }
      const inspect=id=>press(mode==='classic'
        ?'.goods article:has(img[src$="/'+id+'.png"]) [data-recipe]'
        :'.goods [data-look]:has(img[src$="/'+id+'.png"])')
      const buy=mode==='classic'?'#buyPart':'.takeGear'
      const panel=mode==='classic'?'.goods .recipeInfo':'.gearDetail .recipeInfo'
      const delta=()=>p.innerText(panel+' .gearDelta')
      const stats=()=>p.evaluate(()=>{
        const {atk,max,magic,gold,buildLog}=game.player
        return {atk,max,magic,gold,count:buildLog.length}
      })
      const start=await stats()
      await inspect(1159)
      assert.match(await delta(),/Max HP \+150/)
      assert.match(await delta(),/Attack −5/)
      assert.doesNotMatch(await delta(),/Attack speed/)
      assert.deepEqual(await stats(),start)
      await capture('upgrade')
      await press(buy)
      assert.deepEqual(await stats(),{...start,atk:start.atk-5,max:start.max+150,gold:start.gold-155,count:start.count+1})
      assert.equal(await p.locator(panel+' .gearDelta').count(),0)

      // A level changes Arcane Boots' flat pierce during inspection.
      await inspect(1424)
      assert.match(await p.innerText(panel),/Replaces Shadow Boots for free/)
      assert.match(await delta(),/Magic pierce \+60/)
      const button=await p.locator(buy).elementHandle()
      await p.evaluate(()=>{game.player.xp=140;advance()})
      assert.match(await delta(),/Magic pierce \+64\.3/)
      assert.ok(await button.evaluate(b=>b.isConnected))
      await capture('switch')
      await press(buy)
      assert.equal(await p.evaluate(()=>game.player.boots),1424)
      assert.equal((await stats()).gold,start.gold-155)

      await p.evaluate(()=>{equip(1337,1218,1133,1114);advance()})
      const before=await stats()
      await inspect(1221)
      await press(buy)
      const modal='.gearReplace[open]'
      await press(modal+' section button:nth-child(3)')
      const change=await p.innerText(modal+' .gearDelta')
      for(const text of ['Max HP −900','Magic attack +120','Armor −150','Magic defense −150','Cooldown reduction −5%'])
        assert.ok(change.includes(text),change)
      assert.deepEqual(await stats(),before)
      const fits=await p.locator(modal).evaluate(d=>{
        const b=d.querySelector('.gold').getBoundingClientRect()
        return d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1&&b.bottom<=innerHeight
      })
      assert.ok(fits,'Replacement overflow at '+width)
      await capture('trade')
      await press(modal+' .gold')
      assert.deepEqual(await stats(),{...before,max:before.max-900,magic:before.magic+120,
        gold:before.gold+1368-820,count:before.count+2})

      // Only an ally's wallet changes. The buyer has no aura yet, and
      // their first upgrade crosses the threshold while the shop is open.
      await p.evaluate(async()=>{
        const {sell,purchase,indexOf,wealth}=await import('./equipment.js')
        const [u,ally]=game.heroes
        for(const h of [u,ally])while(h.bag.length)sell(h,0)
        u.gold=5000
        ally.gold=4700
        equip(1311)
        if(!purchase(ally,indexOf(1721))||wealth(ally)!==4700)throw Error('Missing roaming ally')
        advance()
      })
      await inspect(1711)
      const old=await stats()
      assert.match(await delta(),/Max HP −300/)
      assert.match(await delta(),/Inactive · An ally has roaming priority/)
      await capture('priority')
      await p.evaluate(()=>{game.heroes[1].gold+=350;advance()})
      assert.deepEqual(await stats(),old)
      assert.match(await delta(),/Max HP \+414/)
      assert.doesNotMatch(await delta(),/Inactive/)
      await press(buy)
      assert.equal((await stats()).max,old.max+414)

      // The longest comparison must leave room for a real tap on a
      // short screen, including when all six slot names span two lines.
      if(width===740){
        await p.setViewportSize({width:568,height:320})
        await p.evaluate(async()=>{
          const {sell}=await import('./equipment.js')
          for(const h of game.heroes.slice(0,2))while(h.bag.length)sell(h,0)
          game.player.gold=20000
          equip(1136,1123,1233,1721,13212,1332)
          advance()
        })
        await inspect(1231)
        await press(buy)
        await press(modal+' section button:first-child')
        assert.equal(await p.locator(modal+' .gearDelta span').count(),8)
        assert.ok(await p.locator(modal).evaluate(d=>{
          const all=[d,...d.querySelectorAll('section,[role=status]')]
          return all.every(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1)
            &&[...d.querySelectorAll('button')].every(el=>{
              const b=el.getBoundingClientRect()
              return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
            })
        }))
        await capture('landscape')
        await press(modal+' footer button:first-child')
        await p.waitForSelector(modal,{state:'hidden'})
      }
      assert.deepEqual(errors,[])
      console.log(width,mode,'upgrade, level, free switch, full bag, trade and roaming matched the preview')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
