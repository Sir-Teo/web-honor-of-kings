const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [touch,name,expected,boots] of [
      [false,'Arthur',4.0425,4.3575],[true,'Arthur',4.0425,4.3575],
      [false,'Xiao Qiao',4.015,4.345],[true,'Xiao Qiao',4.015,4.345],
      [false,'Angela',3.96,4.29],[true,'Angela',3.96,4.29],
      [false,'Hou Yi',4.07,4.4],[true,'Consort Yu',3.959,4.28],[true,'Luban No.7',4.07,4.4]
    ]){
      const viewport=touch?{width:844,height:390}:{width:1280,height:720}
      const p=await browser.newPage({viewport,hasTouch:touch})
      p.setDefaultTimeout(25000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            Object.assign(g.player,{x:46,y:50})
            window.game=g
            window.advance=seconds=>frame(last+seconds*1000)
          }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const press=s=>touch?p.tap(s):p.click(s)
      await press('#play')
      if(boots)await press('.roster button:has-text("'+name+'")')
      await press('.confirm button')
      await p.waitForSelector('#score time')
      let send
      const tap=touch&&process.env.WEBKIT==='1'
      await p.evaluate(()=>{
        window.stepSecond=()=>{
          window.steering=game.input.move
          advance(.55)
          for(let i=0;i<9;i++)advance(.05)
        }
      })
      if(tap){
        // WebKit offers taps but no CDP drag. Run one second between
        // native touch-down on the right of the fixed stick and release.
        const stick=p.locator('#stick'),b=await stick.boundingBox()
        await stick.evaluate(el=>el.addEventListener('pointerdown',()=>stepSecond(),{once:true}))
        await p.touchscreen.tap(b.x+b.width*.8,b.y+b.height/2)
      }else if(touch){
        const cdp=await p.context().newCDPSession(p)
        const b=await p.locator('#stick').boundingBox()
        send=(type,dx=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:
          [{x:b.x+b.width/2+dx,y:b.y+b.height/2,id:1}]})
        await send('touchStart')
        await send('touchMove',40)
      }else await p.keyboard.down('d')
      if(!tap)await p.evaluate(()=>stepSecond())
      const [t,dx,dy,speed,heading]=await p.evaluate(()=>{
        return [game.time,game.player.x-46,game.player.y-50,game.player.speed,window.steering]
      })
      assert.ok(Math.abs(t-1)<1e-6)
      assert.ok(Math.abs(speed-expected)<.001,name+' equipped speed '+speed)
      // Touch taps can round the stick center to a device pixel. Verify
      // direction separately so lateral drift cannot masquerade as lost speed.
      const distance=Math.hypot(dx,dy)
      assert.ok(dx>0&&Math.abs(dy)<(tap?.03:1e-5)*dx,JSON.stringify({dx,dy}))
      assert.ok(Math.abs(distance-speed)<.001,distance+' vs '+speed)
      if(touch){
        assert.ok(Math.abs(dx-speed*heading.x)<1e-6)
        assert.ok(Math.abs(dy-speed*heading.y)<1e-6)
      }
      if(send){
        await send('touchMove',41)
        await send('touchEnd')
      }
      else if(!touch)await p.keyboard.up('d')
      const check=async (sec,gold)=>assert.deepEqual(await p.evaluate(()=>[
        document.querySelector('#score time').textContent,document.querySelector('#shop b').textContent
      ]),[sec,String(gold)])
      await check('00:01',300)
      await p.evaluate(()=>{for(let i=0;i<112;i++)advance(.25)})
      await check('00:29',300)
      assert.ok(await p.evaluate(([dx,dy])=>Math.hypot(game.player.x-46-dx,game.player.y-50-dy),[dx,dy])<1e-6,'drift after release')
      await p.evaluate(()=>{for(let i=0;i<4;i++)advance(.25)})
      await check('00:30',303)
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Stats")')
      assert.match(await p.innerText('.pauseMenu dl'),/Income in 1s\s*\+3g · \+2 XP/)
      assert.equal(await p.evaluate(()=>game.player.xp),2)
      await p.evaluate(()=>advance(30))
      assert.ok(Math.abs(await p.evaluate(()=>game.time)-30)<1e-6)
      await press('#resume')
      await p.evaluate(()=>{for(let i=0;i<4;i++)advance(.25)})
      await check('00:31',306)
      await p.evaluate(()=>{for(let i=0;i<116;i++)advance(.25)})
      await check('01:00',393)
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Stats")')
      const xp=p.locator('.pauseMenu dl div').filter({has:p.locator('dt',{hasText:/^XP$/})})
      assert.equal(await xp.locator('dd').innerText(),'63 / 160')
      const income=p.locator('.pauseMenu dl div').filter({has:p.locator('dt',{hasText:'Income in 1s'})})
      assert.equal(await income.locator('dd').innerText(),'+3g · +3 XP')
      await press('#resume')
      if(boots){
        assert.match(await p.getAttribute('#quick','aria-label'),/Boots of Speed for 250/)
        await press('#quick')
        await p.evaluate(()=>advance(.05))
        await check('01:00',143)
        assert.ok(Math.abs(await p.evaluate(()=>game.walkSpeed(game.player))-boots)<.001)
      }
      if(name==='Xiao Qiao'){
        // With Boots, 395 flat points, 10% Hunt and 25% Encouraging
        // Thoughts give 533.25 raw points, or 526.6 after the soft cap.
        const speeds=await p.evaluate(()=>{
          const u=game.player
          u.level=4
          u.ranks=[2,1,1]
          if(!game.cast(u,2))throw Error('Meteor Storm failed')
          const sample=n=>{
            while(n--)advance(1/30)
            return +game.walkSpeed(u).toFixed(3)
          }
          return [sample(1),sample(1),sample(179),sample(1)]
        })
        assert.deepEqual(speeds,[boots,5.266,5.266,boots])
      }
      if(name==='Arthur'){
        // A leader can be on either side and outside vision. Show just
        // the player's rate and verify it changes the next five seconds.
        for(const [gap,rate] of [[0,0],[1,10],[2,40]]){
          const gain=await p.evaluate(gap=>{
            game.heroes[gap===1?1:9].level=1+gap
            const xp=game.player.xp
            for(let i=0;i<20;i++)advance(.25)
            return game.player.xp-xp
          },gap)
          assert.ok(Math.abs(gain-15*(1+rate/100))<1e-6)
          await press('#pause')
          await press('.pauseMenu nav button:has-text("Stats")')
          const status=p.locator('.pauseMenu dl div').filter({hasText:'Catch-up XP'})
          if(rate)assert.equal(await status.locator('dd').innerText(),'+'+rate+'%')
          else assert.equal(await status.count(),0)
          await press('#resume')
        }
        const elapsed=await p.evaluate(()=>{
          const start=game.time
          for(let i=0;i<30;i++)advance(1/3)
          return game.time-start
        })
        assert.ok(Math.abs(elapsed-10)<1e-6,'three frames per second for 10s ran '+elapsed+'s')
        await check('01:25',218)
        // Render four frames every three seconds. The
        // old pre-batch cap lost almost a quarter of this active interval.
        const stalled=await p.evaluate(()=>{
          const start=game.time
          for(let i=0;i<20;i++)advance(.75)
          for(let i=0;i<3;i++)advance(0)
          return game.time-start
        })
        assert.ok(Math.abs(stalled-15)<1e-6,'20 slow draws ran '+stalled+'s')
        await check('01:40',263)
        // Press and release entirely between simulation ticks. The next
        // frame owes six ticks, but a short movement should consume one.
        const nudge=async()=>{
          if(!touch)return p.keyboard.press('d')
          const box=await p.locator('#stick').boundingBox()
          await p.touchscreen.tap(box.x+box.width*.8,box.y+box.height/2)
        }
        const travel=()=>p.evaluate(()=>{
          const {x,y}=game.player
          advance(.2)
          return Math.hypot(game.player.x-x,game.player.y-y)
        })
        await nudge()
        const step=await travel()
        assert.ok(Math.abs(step-boots/30)<.001,'short movement traveled '+step)
        assert.equal(await travel(),0)
        await nudge()
        await press('#pause')
        await press('#resume')
        assert.equal(await travel(),0)
      }
      assert.deepEqual(errors,[])
      console.log(name,touch?'joystick':'keyboard',distance,'units in one second, passive gold and pause passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
