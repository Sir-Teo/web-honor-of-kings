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
        const ctx=CanvasRenderingContext2D.prototype,{fillText}=ctx
        ctx.fillText=function(text,...args){
          if(/^Frost Shock · /.test(text))window.frostHint=text
          return fillText.call(this,text,...args)
        }
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
      },{quality,flat})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('skills.draw(hidden,visible,models,reduced.matches,aspect)',`{
          skills.draw(hidden,visible,models,reduced.matches,aspect)
          window.parts=skillScene.children.filter(o=>o.visible&&/^(Frost_|Stone_CPmj_WF_zmj_|ms_CPgt_sxw_117_s1|yuanxuanze_van_01|xuanzeyuanhuan_van_01)/.test(o.name))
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
          window.hit=(u=hero,v=enemy)=>weaponHit(g,u,v,weaponRoll(u,g.time))
          window.step=dt=>tick.call(g,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g&&window.names)
      // Kaizer also loads the wave texture, including on Eco.
      assert.deepEqual(downloads.filter(file=>file!=='frost-wave.png'),[])
      await p.evaluate(()=>{buy(hero,13310);arm(hero);g.time+=.26})
      await p.waitForFunction(()=>window.ready&&names.includes('Frost_star'))
      if(!eco)assert.equal(await p.evaluate(()=>names.filter(n=>n==='Frost_aura').length),2)
      else assert.equal(await p.evaluate(()=>names.includes('Frost_aura')),false)
      assert.equal(downloads.includes('frost-mask.png'),!eco)
      if(!eco)assert.ok(downloads.includes('frost-wave.png'))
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
      assert.equal(await p.evaluate(()=>names.includes('Frost_snow')),false)
      await snap('hit')
      await p.evaluate(()=>{
        g.time+=1
        buy(hero,1336)
        hero.shield=0
        g.hurt(enemy,hero,hero.hp*.15,false,true)
        for(let i=0;i<4;i++)step(1/30)
      })
      const ice='Stone_CPmj_WF_zmj_002'
      await p.waitForFunction(key=>names.includes(key),ice)
      const shot=await p.evaluate(key=>{
        const mesh=parts.find(o=>o.name===key)
        return [mesh.position.x,mesh.position.z,mesh.scale.x,names.includes('Stone_CPmj_WF_zmj_001')]
      },ice)
      assert.ok(shot[0]>51.9&&shot[0]<52.2&&shot[1]>50&&shot[1]<50.2)
      assert.deepEqual(shot.slice(2),[3,!eco])
      await snap('flight')
      await p.evaluate(()=>{for(let i=0;i<10;i++)step(1/30)})
      await p.waitForFunction(()=>names.includes('yuanxuanze_van_01')&&!names.includes('Frost_flash'))
      const [radius,lines]=await p.evaluate(()=>[parts.find(o=>o.name==='yuanxuanze_van_01').scale.x*93/128,names.filter(n=>n==='Frost_line').length])
      assert.ok(Math.abs(radius-3)<.25,radius)
      assert.equal(await p.evaluate(()=>parts.find(o=>o.name==='yuanxuanze_van_01').position.x),54)
      assert.ok(await p.evaluate(key=>!names.includes(key),ice))
      assert.equal(lines,eco?0:10)
      await snap('shock')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>!names.includes('Frost_line')&&names.includes('yuanxuanze_van_01'))
      await p.evaluate(()=>{g.time+=1;buy(enemy,13310);arm(enemy);g.time+=.25})
      await p.waitForFunction(()=>names.includes('Frost_star')&&!names.includes('yuanxuanze_van_01'))
      await p.evaluate(()=>{enemy.revealed=0;enemy.hiddenUntil=g.time+1})
      await p.waitForFunction(()=>!names.length)
      await p.evaluate(()=>{enemy.hiddenUntil=0;arm(hero);g.time+=.25})
      await p.waitForFunction(()=>names.filter(n=>n==='Frost_star').length===4)
      const hands=await p.evaluate(()=>parts.filter(m=>m.name==='Frost_star').map(m=>m.position.toArray()))
      assert.equal(new Set(hands.map(v=>v.join(','))).size,4)
      await p.evaluate(()=>g.time=hero.master.start+2)
      await p.waitForFunction(()=>!names.length)
      assert.ok(await p.evaluate(()=>hero.master.until>g.time&&enemy.master.until>g.time))
      await p.evaluate(()=>{hit(enemy,hero);window.markAt=g.time;g.time+=.8})
      const rim='xuanzeyuanhuan_van_01'
      await p.waitForFunction(key=>names.includes(key)&&names.includes('Frost_snow')&&!names.includes('Frost_flash'),rim)
      assert.equal(await p.evaluate(()=>names.filter(n=>n==='Frost_snow').length),1)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>names.filter(n=>n==='Frost_snow').length>1)
      await snap('mark')
      await p.evaluate(()=>{hero.x+=1;g.time=markAt+2.8})
      await p.waitForFunction(key=>parts.find(m=>m.name===key)?.material.opacity<.6,rim)
      assert.deepEqual(await p.evaluate(key=>{
        const m=parts.find(m=>m.name===key)
        return [m.position.x,m.position.z,Math.round(m.scale.x*100)]
      },rim),[50,50,585])
      await p.evaluate(()=>{hero.x-=1;g.time=markAt+3})
      await p.waitForFunction(()=>!names.length)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.evaluate(()=>{
        step(1/30)
        buy(enemy,1336)
        enemy.shield=0
        enemy.revealed=g.time+4
        g.hurt(hero,enemy,enemy.hp*.15,false,true)
        step(1/30)
      })
      await p.waitForFunction(()=>window.frostHint)
      assert.equal(await p.evaluate(()=>frostHint),'Frost Shock · 0.23s')
      await snap('danger')
      await p.evaluate(()=>{
        for(let i=0;i<7;i++)step(1/30)
        window.frostHint=null
      })
      await p.waitForFunction(()=>names.includes('yuanxuanze_van_01')&&hero.shockUntil>g.time)
      assert.equal(await p.evaluate(()=>frostHint),null)
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
