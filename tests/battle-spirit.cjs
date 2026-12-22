const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[]
      p.setDefaultTimeout(9000)
      p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
      },{quality,flat})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('skills.draw(hidden,visible,models,reduced.matches,aspect)',`{
          skills.draw(hidden,visible,models,reduced.matches,aspect)
          window.jets=skillScene.children.filter(o=>o.visible&&/^LianPo_(ci|fire|lizi)$/.test(o.name)).map(o=>o.name)
        }`)
        await route.fulfill({response,body})
      })
      const snap=async name=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'spirit-'+name+'-'+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Lian Po")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.wave=Infinity;this.time=10;this.bot=()=>{};this.defend=()=>{}
          window.hero=Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],spirit:0})
          window.enemy=Object.assign(this.heroes[5],{x:52,y:50,max:10000,hp:10000})
          window.step=dt=>tick.call(this,dt)
          // Let each punch reach its actual recovery deadline. Spirit
          // changes attack speed, so a fixed delay can drop the next input.
          window.attack=()=>{
            this.attack(hero,enemy)
            const until=hero.next
            while(this.time+1e-8<until)step(1/30)
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.hero&&document.querySelector('#attack'))
      await p.evaluate(()=>attack())
      const spirit='#buffs [data-effect="spirit"]',heavy='#buffs [data-effect="heavy"]'
      await p.waitForFunction(s=>document.querySelector(s+' img')?.naturalWidth===46,spirit)
      assert.equal(await p.locator(heavy).count(),0)
      await p.evaluate(()=>{hero.spirit=95;attack()})
      await p.waitForSelector('#attack.empowered[aria-label="Attack · Heavy strike"]')
      await p.waitForSelector(heavy)
      assert.match(await p.textContent(spirit),/Attack speed \+30%/)
      await p.evaluate(()=>{
        if(hero.fullSpiritAt==null||hero.heavyAt==null)throw Error('Missing activation time')
        // Both 100 ms and 300 ms loops burst at 2.1 seconds.
        hero.fullSpiritAt=hero.heavyAt=g.time-2.162
      })
      await p.waitForFunction(()=>window.jets?.filter(k=>k==='LianPo_ci').length===2)
      const jets=await p.evaluate(()=>jets)
      assert.equal(jets.includes('LianPo_fire'),quality!=='eco')
      assert.equal(jets.includes('LianPo_lizi'),quality!=='eco')
      await snap('full')
      if(!touch)await p.hover(spirit)
      else await p.tap(spirit)
      if(!touch){
        await p.waitForSelector('#effectInfo:visible')
        assert.match(await p.innerText('#effectInfo'),/Warrior.s Soul/)
        await p.mouse.move(10,400)
      }
      await p.evaluate(()=>{
        g.attack(hero,enemy)
        if(hero.action!=='Atk1_Suit'&&hero.action!=='Atk_Suit')throw Error('Expected heavy punch')
        step(hero.busy-g.time)
      })
      await p.waitForSelector('#attack:not(.empowered)')
      await p.waitForSelector(heavy,{state:'detached'})
      assert.ok(await p.isVisible(spirit))
      await p.evaluate(()=>{hero.combatUntil=g.time;hero.hp-=400;step(.1)})
      await p.waitForFunction(s=>document.querySelector(s)?.textContent==='Damage −18%',spirit)
      await p.waitForFunction(()=>!jets.length)
      await p.evaluate(()=>{for(let i=0;i<9;i++)step(.51)})
      await p.waitForSelector(spirit,{state:'detached'})
      assert.deepEqual(errors,[])
      console.log(width,'Spirit, third hit, healing decay')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
