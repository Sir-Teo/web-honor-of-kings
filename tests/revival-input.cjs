// Hold controls across lethal damage with the real pointer and keyboard
// handlers. The revival tick can fall in the middle of a delayed frame.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,touch] of [[844,390,true],[390,844,true],[1280,720,false]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=g.settings.autoBuy=false
            g.settings.preciseAttack='off'
            Object.assign(p,{x:50,y:50,gold:10000,next:1})
            Object.assign(g.heroes[1],{x:58,y:50})
            Object.assign(g.heroes[5],{x:52,y:50})
            const tick=g.tick.bind(g)
            g.tick=dt=>{
              if(window.lethal){
                window.lethal=false
                g.hurt(g.heroes[5],p,1e6,false,true)
              }
              tick(dt)
            }
            window.advance=steps=>{
              const previous=p.attackAt
              frame(last+steps*1000/tickRate)
              return {alive:!!p.hp,reviving:!!p.sanctuary,x:p.x,move:g.input.move.x,
                attack:g.input.attackMode,swing:p.attackAt!=null&&p.attackAt!==previous,held:basic.classList.contains('held')}
            }
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>touch?p.tap(s):p.click(s)
      await press('#play')
      await press('.confirm button')
      await p.waitForSelector('#score time')
      const advance=n=>p.evaluate(n=>advance(n),n)
      assert.ok(await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        return !!purchase(game.player,indexOf(1337))
      }))
      const cdp=await p.context().newCDPSession(p)
      const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const point=async(sel,id)=>{
        const b=await p.locator(sel).boundingBox()
        return {id,x:b.x+b.width/2,y:b.y+b.height/2}
      }
      async function hold(watch=false){
        if(touch){
          const s=await point('#stick',1),right={...s,x:s.x+35}
          const attack=await point('#attack',2)
          await send('touchStart',s)
          await send('touchMove',right)
          await send('touchStart',right,attack)
          if(watch)await send('touchStart',right,attack,await point('#allies .teammate:first-child',3))
        }else{
          await p.keyboard.down('d')
          await p.keyboard.down('Space')
          if(watch)await p.keyboard.down('7')
        }
      }
      async function release(){
        if(touch)await send('touchEnd')
        else{await p.keyboard.up('d');await p.keyboard.up('Space');await p.keyboard.up('7')}
      }
      const homeCamera=()=>p.evaluate(()=>!game.input.camera&&!game.input.spectator&&
        !document.querySelector('#allies .watching')&&Math.abs(game.audioView.x-game.player.x)<.01)
      await hold(true)
      const held=await advance(1)
      assert.ok(await p.evaluate(()=>game.input.camera===game.heroes[1]&&game.audioView.x===58))
      assert.ok(held.x>50&&held.move>.99&&held.attack==='basic'&&held.held&&!held.swing)
      await p.evaluate(()=>window.lethal=true)
      const idle={move:0,attack:null,held:false,swing:false}
      assert.deepEqual(await advance(2),{...idle,x:held.x,alive:false,reviving:true})
      assert.ok(await homeCamera(),'a held teammate portrait displaced the revival camera')
      assert.match(await p.textContent('#status span'),/Reviving/)
      for(let i=0;i<7;i++)await advance(8)
      assert.deepEqual(await advance(7),{...idle,x:held.x,alive:true,reviving:false})
      assert.ok(await homeCamera(),'an old hold resumed on a new life')
      assert.doesNotMatch(await p.textContent('#status span'),/Reviving/)
      await release()
      assert.deepEqual(await advance(1),{...idle,x:held.x,alive:true,reviving:false})
      await hold()
      const fresh=await advance(1)
      assert.ok(fresh.move>.99&&fresh.attack==='basic'&&fresh.swing)
      await release()

      // Ordinary defeat outside the tick. Contacts started during the
      // countdown must not issue commands on the first fountain step.
      // Draw just before each transition to test the HUD refresh limit.
      await advance(4)
      await p.evaluate(()=>{
        game.hurt(game.heroes[5],game.player,1e6,false,true)
        game.player.deadUntil=game.time+6/30
      })
      assert.equal((await advance(1)).alive,false)
      assert.match(await p.textContent('#status span'),/Respawn in/)
      // Gear commands remain available while the hero can't act.
      await press('#shop')
      await press('.equipment nav button:has-text("Boots")')
      await press('.goods button[data-buy]:has(img[src$="/1411.png"])')
      assert.equal(await p.locator('.inventory button').count(),2)
      await press('#resume')
      await advance(4)
      if(touch){
        assert.ok(await p.isHidden('#stick'))
        await send('touchStart',await point('#attack',2))
      }else await hold()
      const revived=await advance(1)
      assert.doesNotMatch(await p.textContent('#status span'),/Respawn in/)
      if(touch)assert.ok(await p.isVisible('#stick'))
      const spawn=await p.evaluate(()=>game.player.spawn.x)
      assert.deepEqual(revived,{...idle,x:spawn,alive:true,reviving:false})
      await release()
      assert.deepEqual(errors,[])
      console.log(width,height,'defeat, Sage’s Sanctuary, fresh commands and fountain respawn passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
