const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000,eco=quality==='eco'
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[],downloads=[]
      p.setDefaultTimeout(12000)
      p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(r.url().includes('/assets/frost-'))downloads.push(r.url().split('/').pop())
      })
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
          window.parts=skillScene.children.filter(o=>o.visible&&/^(Frost_|ms_CPgt_sxw_117_s1|yuanxuanze_van_01)/.test(o.name))
          window.names=parts.map(o=>o.name)
          window.ready=!!fx.frostItems
        }`)
        await route.fulfill({response,body})
      })
      const snap=async name=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'gear-'+name+'-'+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {purchase,indexOf}=await import('./equipment.js')
        const {armSword,weaponHit,weaponRoll}=await import('./weapons.js')
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          this.wave=Infinity;this.time=20;this.bot=()=>{};this.defend=()=>{}
          window.hero=Object.assign(this.player,{x:50,y:50,gold:50000})
          window.enemy=Object.assign(this.heroes[5],{x:54,y:50,max:10000,hp:10000,invulnerable:0})
          window.buy=(u,id)=>{u.gold=50000;if(!purchase(u,indexOf(id)))throw Error('purchase failed')}
          window.arm=u=>armSword(u,g.time)
          window.hit=()=>weaponHit(g,hero,enemy,weaponRoll(hero,g.time))
          window.step=dt=>tick.call(g,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g&&window.names)
      assert.deepEqual(downloads,[])
      await p.evaluate(()=>{buy(hero,13310);arm(hero);g.time+=.26})
      await p.waitForFunction(()=>window.ready&&names.includes('Frost_star'))
      assert.equal(await p.evaluate(()=>names.includes('Frost_aura')),!eco)
      assert.equal(downloads.includes('frost-wave.png'),!eco)
      assert.ok(downloads.includes(eco?'frost-items-eco.json':'frost-items.json'))
      await snap('charge')
      await p.evaluate(()=>{hit();g.time+=.12})
      await p.waitForFunction(()=>names.includes('Frost_flash')&&!names.includes('Frost_star'))
      assert.equal(await p.evaluate(()=>names.filter(n=>n==='Frost_ice').length),eco?0:6)
      if(!eco){
        const info=await p.evaluate(()=>{
          const wave=parts.find(o=>o.name==='ms_CPgt_sxw_117_s1')
          return [wave.position.x,wave.position.z,wave.scale.x*.4,wave.material.map.offset.y]
        })
        assert.deepEqual(info.slice(0,2),[54,50])
        assert.ok(info[2]>2.5&&info[2]<=3.01)
        await p.evaluate(()=>g.time+=.08)
        await p.waitForFunction(v=>parts.find(o=>o.name==='ms_CPgt_sxw_117_s1')?.material.map.offset.y!==v,info[3])
      }
      await snap('hit')
      await p.evaluate(()=>{
        g.time+=1
        buy(hero,1336)
        hero.shield=0
        g.hurt(enemy,hero,hero.hp*.15,false,true)
        step(.01)
        g.time+=.21
      })
      await p.waitForFunction(()=>names.includes('yuanxuanze_van_01')&&!names.includes('Frost_flash'))
      const [radius,lines]=await p.evaluate(()=>[parts.find(o=>o.name==='yuanxuanze_van_01').scale.x*93/128,names.filter(n=>n==='Frost_line').length])
      assert.ok(Math.abs(radius-5)<.4,radius)
      assert.equal(lines,eco?0:10)
      await snap('shock')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>!names.includes('Frost_line')&&names.includes('yuanxuanze_van_01'))
      await p.evaluate(()=>{g.time+=1;buy(enemy,13310);arm(enemy);g.time+=.25})
      await p.waitForFunction(()=>names.includes('Frost_star')&&!names.includes('yuanxuanze_van_01'))
      await p.evaluate(()=>{enemy.revealed=0;enemy.hiddenUntil=g.time+1})
      await p.waitForFunction(()=>!names.length)
      await p.evaluate(()=>{enemy.hiddenUntil=0;arm(hero);g.time+=.25})
      await p.waitForFunction(()=>names.filter(n=>n==='Frost_star').length===2)
      await p.evaluate(()=>{g.time+=5})
      await p.waitForFunction(()=>!names.length)
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
