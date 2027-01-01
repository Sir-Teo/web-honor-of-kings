const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[844,390,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000,errors=[],downloads=[]
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const press=s=>touch?p.tap(s):p.click(s)
      p.setDefaultTimeout(15000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(/spark-(line|impact)\.png$/.test(r.url()))downloads.push(r.url().split('/').pop())
      })
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality,autoAttack:false}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
      },{quality,flat})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('skills.draw(hidden,visible,models,reduced.matches,aspect)',`{
          skills.draw(hidden,visible,models,reduced.matches,aspect)
          window.column=skillScene.getObjectByName('Storm strike')
          window.forks=skillScene.getObjectByName('Storm forks')
          window.link=skillScene.getObjectByName('Spark link')
          window.flash=skillScene.getObjectByName('Spark flash')
          window.burst=skillScene.getObjectByName('Spark impact')
          window.reignHits=skillScene.children.filter(o=>o.name==='Reign hit'&&o.visible).length
          window.ready=!!fx.lightning&&!!fx.tyrant
        }`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {purchase,indexOf}=await import('./equipment.js')
        const {weaponHit,weaponRoll}=await import('./weapons.js')
        const {shieldTotal}=await import('./kits.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.wave=Infinity;this.time=20;this.bot=()=>{};this.defend=()=>{}
          const hero=Object.assign(this.player,{x:50,y:50,gold:50000})
          const [enemy,other]=this.heroes.slice(5)
          for(const [i,u] of [enemy,other].entries())
            Object.assign(u,{x:52+4*i,y:50,max:10000,hp:10000,invulnerable:0,revealed:30})
          window.buy=()=>purchase(hero,indexOf(1135))
          window.hit=()=>{hero.sparks=2;weaponHit(g,hero,enemy,weaponRoll(hero,g.time))}
          // Random drafts can include an ice shield. Count absorption
          // as well as HP, and still require the hit on the exact tick.
          window.step=n=>{while(n-->0)tick.call(g,1/30);return other.hp+shieldTotal(other,g.time)}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g&&window.ready)
      assert.equal(downloads.length,0)
      assert.ok(await p.evaluate(()=>buy()))
      await p.waitForFunction(()=>window.link&&window.flash)
      const eco=quality==='eco'
      assert.deepEqual(downloads.sort(),eco?['spark-line.png']:['spark-impact.png','spark-line.png'])
      const before=await p.evaluate(()=>{hit();return step(1)})
      assert.equal(await p.evaluate(()=>step(2)),before)
      await p.waitForFunction(()=>link.visible&&flash.visible&&link.geometry.attributes.uv.getX(0)===.5)
      assert.ok(await p.evaluate(()=>step(1))<before)
      await p.evaluate(()=>step(1))
      await p.waitForFunction(()=>link.geometry.drawRange.count===24&&flash.geometry.drawRange.count===12)
      assert.equal(await p.evaluate(()=>burst?.geometry.drawRange.count),eco?undefined:18)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/spark-'+width+'.jpg'})
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>!flash.visible&&!burst?.visible&&link.visible&&link.geometry.attributes.uv.getX(0)===0)
      await p.evaluate(()=>step(16))
      await p.waitForFunction(()=>!link.visible&&!flash.visible)
      // Reign has its own shorter link lifetime, actor attachments,
      // cooldown and a flash only in the higher quality tier.
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.evaluate(()=>Object.assign(g.player,{reign:g.time+90,darkReign:true,boltReady:0}))
      const tile=p.locator('#buffs [data-effect=reign]')
      await p.waitForFunction(()=>document.querySelector('#buffs [data-effect=reign]')?.textContent.includes('Bolt ready'))
      await p.evaluate(()=>{g.hurt(g.player,g.heroes[5],10);step(3)})
      await p.waitForFunction(()=>document.querySelector('#buffs [data-effect=reign]')?.textContent.includes('Bolt in 3.0s'))
      assert.match(await tile.getAttribute('aria-label'),/Dark Tyrant.*Reign.*Bolt in/)
      if(!eco)await p.waitForFunction(()=>reignHits===2)
      else assert.equal(await p.evaluate(()=>reignHits),0)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/reign-'+width+'.jpg'})
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>!reignHits)
      await p.evaluate(()=>step(9))
      assert.equal(await p.evaluate(()=>g.fx.some(f=>f.reign)),false)
      await p.evaluate(()=>step(79))
      await p.waitForFunction(()=>document.querySelector('#buffs [data-effect=reign]')?.textContent.includes('Bolt ready'))
      // Storm uses Spark's sheet vertically over each contact, even on
      // Eco. Its ground sparks continue after the main strike has gone.
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.evaluate(async()=>{
        const {awaken}=await import('./awakening.js')
        awaken(g.player,g.time)
        window.centers=g.heroes.slice(5,7).map(u=>u.x)
        step(5)
      })
      await p.waitForFunction(()=>column?.visible&&forks?.visible)
      assert.equal(downloads.filter(s=>s==='spark-line.png').length,1)
      assert.deepEqual(await p.evaluate(()=>{
        const {geometry}=column,attr=geometry.attributes.position
        return [geometry.drawRange.count,...centers.map((x,i)=>
          Math.abs((attr.getX(4*i)+attr.getX(4*i+3))/2-x)<.01&&attr.getY(4*i+1)-attr.getY(4*i)>9)]
      }),[12,true,true])
      if(process.env.CAPTURE)await p.screenshot({path:'.work/awakening-hit-'+width+'.jpg'})
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>column.visible&&!forks.visible)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.evaluate(()=>step(7))
      await p.waitForFunction(()=>!column.visible&&forks.visible)
      await p.evaluate(()=>step(20))
      await p.waitForFunction(()=>!column.visible&&!forks.visible)
      // Minions hold the lock, but automatic Storm will transfer it on
      // this cooldown. No manual attack needs to be selected.
      await p.evaluate(()=>{
        const d=g.defenses.find(v=>v.team!==g.player.team&&v.tier===3&&v.lane===1)
        Object.assign(g.player,{x:d.x-6,y:d.y+6,stormBolt:g.time+.3})
        Object.assign(g.heroes[5],{x:d.x-4,y:d.y+4,revealed:g.time+1})
        d.focus=Object.assign(g.add(g.player.team,'minion',{x:d.x-6,y:d.y},5000,1,1),
          {lane:1,step:5,speed:0,skin:'warrior'+g.player.team,next:100})
        d.next=g.time+.5
        const proto=CanvasRenderingContext2D.prototype,draw=proto.fillText
        proto.fillText=function(label,...args){
          if(String(label).startsWith('Storm · Tower fires in'))window.forecast=label
          if(/^Storm(?: ×\d+)? · [0-9]/.test(label))window.incomingStorm=label
          return draw.call(this,label,...args)
        }
        step(1)
      })
      await p.waitForFunction(()=>window.forecast)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/awakening-cover-'+width+'.jpg'})
      assert.match(await p.evaluate(()=>window.forecast),/0.5s/)
      // Both casters discharge together. A single shield absorbs both
      // strikes and changing its value updates the warning on the next tick.
      await p.evaluate(async()=>{
        const {awaken}=await import('./awakening.js')
        Object.assign(g.player,{x:50,y:50,hp:100,max:10000,stormUntil:0,stormShield:0,
          combatUntil:g.time+5,shield:0,invulnerable:0})
        for(const [i,u] of g.heroes.slice(5,7).entries()){
          Object.assign(u,{x:56-11*i,y:50,revealed:g.time+5})
          awaken(u,g.time)
          u.stormBolt=g.time+.5
        }
        step(1)
      })
      await p.waitForFunction(()=>window.incomingStorm?.includes('Lethal'))
      assert.match(await p.evaluate(()=>incomingStorm),/^Storm ×2 · 0.5s · Lethal$/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/blitz-'+width+'.jpg'})
      await p.evaluate(()=>{Object.assign(g.player,{shield:500,shieldUntil:g.time+1});step(1)})
      await p.waitForFunction(()=>window.incomingStorm?.endsWith('Shielded'))
      assert.equal(await p.evaluate(()=>{step(13);return g.player.shield}),100)
      assert.deepEqual(errors,[])
      console.log('Spark, Reign and Awakening timing, links, cooldown and reduced motion',width,quality,flat?'canvas':'')
      await p.close()
    }
  }finally{await browser.close()}
}

main().catch(e=>{console.error(e);process.exitCode=1})
