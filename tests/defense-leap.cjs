const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const webgl=process.env.WEBGL==='1'
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const sizes=webgl?[[740,320]]:[[320,568],[740,320],[1280,720]]
    for(const [width,height,tempest] of [[740,320,true],...sizes]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
      p.setDefaultTimeout(webgl?45000:15000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/leap-'+(webgl?'3d-':'')+name+'-'+width+'.png'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press(tempest?'.roster button:has-text("Kaizer")':'.roster button:has-text("Lu Bu")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype,{fillText}=proto
        window.labels=new Set()
        proto.fillText=function(label,...args){
          if(this.canvas.id==='overlay')labels.add(label)
          return fillText.call(this,label,...args)
        }
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          const tower=window.tower=g.defenses.find(d=>d.team&&d.lane===1&&d.tier===3)
          g.bot=()=>{}
          g.wave=Infinity
          g.time=60
          g.settings.autoAttack=false
          Object.assign(g.player,{x:tower.x-6,y:tower.y,level:4,ranks:[2,1,1],hp:300})
          window.step=n=>{while(n-->0)tick.call(g,1/30);labels.clear()}
          step(4)
        }
      })
      await press('.confirm button')
      const check=label=>p.waitForFunction(s=>labels.has(s),label)
      await check('Lethal')
      assert.equal(await p.locator('canvas[data-layer="ground"]').count(),Number(webgl))
      if(tempest){
        // Leaving tower range breaks the next lock, but gives this
        // bolt enough travel time to outlast the shield.
        await p.evaluate(()=>{
          Object.assign(g.player,{shield:700,shieldUntil:g.time+.65})
          step(0)
        })
        await check('Shielded')
        await check('~0.6s')
        assert.ok(await p.evaluate(()=>{
          const cast=g.cast(g.player,1,{x:-1,y:0})
          step(0)
          return cast
        }))
        for(const label of ['Leaving tower range','Tower shot incoming','~0.9s','Lethal'])await check(label)
        assert.ok(!await p.evaluate(()=>labels.has('Shielded')))
        await capture('tempest')
        await p.evaluate(()=>step(25))
        await check('~0.03s')
        assert.ok(await p.evaluate(()=>g.player.hp>0&&!tower.focus&&!g.player.shield))
        await p.evaluate(()=>step(1))
        assert.equal(await p.evaluate(()=>g.player.hp),0)
        assert.deepEqual(errors,[])
        console.log(width,height,'Blade Tempest loses tower lock but takes lethal shot after shield expiry')
        await p.close()
        continue
      }
      // Cast on the last safe tick. Both the earlier damage badge and
      // the next lock must disappear before the simulation moves again.
      assert.ok(await p.evaluate(()=>{
        const ok=g.cast(g.player,2,{x:1,y:0,distance:4})
        step(0)
        return ok
      }))
      await check('Takeoff dodges 1 shot')
      await check('0.6s')
      assert.ok(!await p.evaluate(()=>labels.has('Lethal')||[...labels].some(s=>/^Tower · Next/.test(s))))
      await capture('dodge')
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=p.locator('.pauseMenu dl')
      const rows=await stats.evaluate(el=>Object.fromEntries([...el.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])))
      assert.equal(rows['Takeoff in 0.6s'],'Dodges 1 shot')
      assert.equal(rows['Tower targeting you'],'Lock breaks on takeoff')
      assert.ok(!rows['First arrival']&&!rows['Before reductions'])
      assert.ok(await stats.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await capture('stats')
      await press('#resume')
      await p.evaluate(()=>{g.input.camera={x:9,y:91};step(0)})
      await check('Dodge ×1')
      await check('Takeoff in 0.6s')
      await capture('away')
      await p.evaluate(()=>{g.input.camera=null;step(18)})
      await check('Tower fires in 0.9s')
      assert.ok(!await p.evaluate(()=>labels.has('Takeoff dodges 1 shot')||tower.focus||g.shots.length))
      await capture('landing')
      await p.evaluate(()=>step(27))
      await check('Tower shot incoming')
      assert.ok(await p.evaluate(()=>g.player.hp===300&&tower.focus===g.player&&tower.chain===1))
      // Let the sweep finish, then put a new tower shot on the exact
      // conversion tick. The default loadout adds 450 bonus HP.
      const cast=await p.evaluate(()=>{
        const u=g.player,e=g.heroes[5]
        g.shots.length=0
        tower.stun=g.time+10
        step(24)
        Object.assign(u,{x:tower.x-6,y:tower.y,hp:150})
        Object.assign(e,{x:u.x-3,y:u.y})
        Object.assign(tower,{focus:null,next:0,busy:0,chain:0,stun:g.time+.3})
        const ok=g.cast(u,1,{x:-1,y:0})
        Object.assign(e,e.spawn)
        step(9)
        return {ok,shield:u.shield}
      })
      assert.deepEqual(cast,{ok:true,shield:381.5})
      await check('Lethal')
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('382 shield'))
      await capture('soul')
      const tile=p.locator('#buffs [data-effect=soulUntil]')
      const hold=touch&&await skillGesture(p,tile,true)
      if(touch)await hold.down()
      else await tile.hover()
      const detail=p.locator('#effectInfo[data-effect=soulUntil]')
      await detail.waitFor({state:'visible'})
      assert.match(await detail.innerText(),/Shield expires in 3\.8s/)
      assert.match(await detail.innerText(),/Next conversion spends 95 shield for 48 HP/)
      assert.ok(await detail.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1))
      await capture('soul-detail')
      if(touch)await hold.up()
      else await p.mouse.move(width/2,height/2)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const soul=await stats.evaluate(el=>Object.fromEntries([...el.querySelectorAll('dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])))
      assert.equal(soul['First shot'],'Lethal · 0 HP left')
      assert.equal(soul['Next conversion'],'Up to 48 HP in 0.7s')
      assert.equal(soul['Souleater ×4'],'130 HP if untouched')
      assert.ok(await stats.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await capture('soul-stats')
      await press('#resume')
      await p.evaluate(()=>step(21))
      assert.equal(await p.evaluate(()=>g.player.hp),0)
      assert.deepEqual(errors,[])
      console.log(width,height,'takeoff, dodge, stats, camera, landing lock and Souleater passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
