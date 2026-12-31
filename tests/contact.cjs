const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,hero,key,age,count,flat] of [
      [844,390,'standard','Arthur','lizard',.04,2,false],
      [740,320,'eco','Arthur','lizard',.04,2,true],
      [740,320,'eco','Arthur','boar',.04,1,true],
      [1280,720,'high','Arthur','piglet',.04,1,false],
      [844,390,'standard','Garuda','feather',.04,1,false],
      [844,390,'standard','Arthur','sword',.04,1,false],
      [568,320,'eco','Arthur','valiant',.12,1,true],
      [1280,720,'high','Lian Po','punch',.14,1,false],
      [740,320,'eco','Wang Zhaojun','ice-low',.05,2,false],
      [390,844,'standard','Cai Yan','song',.09,2,true],
      [844,390,'high','Gao Changgong','dagger',.055,1,true]
    ]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const errors=[],loaded=new Set()
      page.on('pageerror',e=>errors.push(e.stack))
      page.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(r.url().includes('/assets/contact-'))loaded.add(r.url().split('/').pop())
      })
      page.setDefaultTimeout(10000)
      const press=s=>touch?page.tap(s):page.click(s)
      await page.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){
            return this.id==='world'&&t.startsWith('webgl')?null:get.call(this,t,...args)
          }
        }
      },{quality,flat})
      // The initial preview can finish loading after another hero is chosen.
      // Start on the intended hero to check the exact set of requested maps.
      await page.route('**/main.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('home(heroes[0])',
          `home(heroes.find(h=>h.name===${JSON.stringify(hero)}))`)
        await route.fulfill({response,body})
      })
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.draw(ctx,left,top',
          'window.stage=skillScene;window.frameAt=game.time;window.groups=fx;window.cpu=!!flat;radar.draw(ctx,left,top')
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+hero+'")')
      await page.evaluate(async key=>{
        const {Match}=await import('./game.js')
        const {contactLayers}=await import('./contact.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          const u=this.player,v=this.heroes[5]
          Object.assign(u,{x:50,y:50})
          Object.assign(v,{x:53,y:50,hp:10000,max:10000,shield:0})
          const layers=contactLayers(this.settings.quality)
          const keys=[...this.heroes.map(h=>h.hero.id),'lane2','lane3','lizard','boar','piglet','venom']
          if(keys.includes(166))keys.push('valiant')
          window.needed=[...new Set(keys.flatMap(id=>layers[id]||[]).map(l=>l.map+'.png').filter(n=>n.startsWith('contact-')))]
          // Other effects reuse impact sprites. Count their requests too.
          if(keys.includes(166)&&this.settings.quality==='eco')needed.push('contact-hammer.png')
          if(keys.includes(174)&&this.settings.quality==='eco'&&!needed.includes('contact-punch.png'))needed.push('contact-punch.png')
          if(keys.includes(142)&&!needed.includes('contact-bolt.png'))needed.push('contact-bolt.png')
          if(key==='valiant')u.charge=10
          const rangedCamp=['lizard','boar','piglet'].includes(key)
          if(rangedCamp){
            const camp=this.camps.find(c=>c.buff===key)
            this.time=30
            this.golem(camp,0)
            Object.assign(u,{x:camp.x+(key==='lizard'?5:key==='piglet'?-4:4),y:camp.y})
            camp.aggro=u
            this.golem(camp,0)
            this.time=camp.monsterStrike.at
            this.golem(camp,0)
          }else this.attack(u,v)
          window.advanceHit=()=>{
            for(let i=0;i<60&&!this.fx.some(f=>f.kind==='contact');i++)tick.call(this,1/60)
            window.hit=game.fx.find(f=>f.kind==='contact')
          }
          window.bursts=(name=key==='piglet'?'boar':key)=>stage.children.filter(s=>s.name==='hit-contact-'+name&&s.visible)
          if(key==='boar'||key==='piglet')for(let i=0;i<3;i++)tick.call(this,1/30)
          if(!rangedCamp)advanceHit()
        }
      },key)
      await press('.confirm button')
      if(key==='boar'||key==='piglet'){
        await page.waitForFunction(()=>window.stage&&stage.getObjectByName('ms_CPmj_WF_dxl_46')?.visible)
        const model=await page.evaluate(()=>{
          const mesh=stage.getObjectByName('ms_CPmj_WF_dxl_46')
          return {scale:mesh.scale.toArray(),source:mesh.material.map.image.src,hits:bursts().length}
        })
        assert.deepEqual(model.scale,key==='boar'?[2.16,2.16,2.7]:[1.62,1.62,1.76])
        assert.match(model.source,/boar-body.png$/)
        assert.equal(model.hits,0)
        assert.ok(await page.evaluate(()=>game.shots.some(s=>s.quill&&s.travel>1)))
        if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+key+'-flight.jpg'})
        await page.evaluate(()=>advanceHit())
        await page.waitForFunction(()=>!stage.getObjectByName('ms_CPmj_WF_dxl_46').visible)
      }
      if(key==='lizard'){
        await page.waitForFunction(()=>window.stage&&window.bursts&&bursts('venom').length===1)
        assert.ok(await page.evaluate(()=>!bursts().length&&bursts('venom')[0].position.y>0))
        await page.evaluate(()=>advanceHit())
        await page.waitForFunction(()=>!bursts('venom').length)
      }
      // Canvas streams the spell groups independently of the impact pool.
      await page.waitForFunction(()=>window.hit&&window.groups?.contacts?.ready.has(game.player.hero.id)&&
        game.heroes.every(u=>u.hero.id===166?groups.arthur:u.hero.id===142?groups.fire:u.hero.id===174?groups.yu:true))
      assert.equal(await page.evaluate(()=>cpu),flat)
      assert.deepEqual([...loaded].sort(),(await page.evaluate(()=>needed)).sort())
      const seek=async(offset,n)=>{
        await page.evaluate(t=>game.time=hit.start+t,offset)
        await page.waitForFunction(n=>frameAt===game.time&&bursts().length===n,n)
      }
      if(hero==='Lian Po')await seek(.075,0)
      if(hero==='Cai Yan')await seek(.04,1)
      await seek(age,count)
      const expectedSize={boar:1.572818,piglet:1.441750,feather:2.178346}[key]
      if(expectedSize){
        const [x,y]=await page.evaluate(()=>bursts()[0].scale.toArray())
        assert.ok(Math.abs(x-expectedSize)<1e-5&&x===y,`${key} size ${x} × ${y}`)
      }
      const alpha=await page.evaluate(()=>bursts()[0].material.opacity)
      assert.ok(alpha>0)
      if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'contact'+width+'.jpg'})
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.waitForFunction(a=>bursts().length&&bursts()[0].material.opacity<a,alpha)
      if(key==='ice-low')assert.equal(await page.evaluate(()=>bursts().length),1)
      await page.emulateMedia({reducedMotion:'no-preference'})
      await seek(.5,0)
      await seek(age,count)
      assert.equal(await page.evaluate(key=>stage.children.filter(s=>s.name==='hit-contact-'+key).length,key==='piglet'?'boar':key),count)
      await page.evaluate(()=>hit.p={x:96,y:4})
      await seek(age+.001,0)
      if(hero==='Lian Po'){
        // Lose both of Lian Po's layers and only the ring for Liu Shan.
        // Only Lian Po should need the ordinary melee fallback.
        // A fresh context prevents an already decoded image bypassing the failed request.
        const probe=await browser.newPage()
        await probe.goto(page.url())
        await probe.route('**/assets/contact-punch*.png',r=>r.abort())
        await probe.route('**/assets/contact-mech-ring.png',r=>r.abort())
        const remaining=await probe.evaluate(async()=>{
          const {contactPools}=await import('./contact-effects.js')
          const {Scene}=await import('./lib/three.module.min.js')
          const scene=new Scene()
          const pool=await contactPools(scene,[105,114,106],'high')
          for(const id of [105,114,106])pool.draw(id,.13,0,0,0,1,false)
          pool.finish()
          return [[...pool.ready],scene.children.filter(o=>o.visible).map(o=>o.name).sort()]
        })
        await probe.close()
        assert.deepEqual(remaining,[[114,106],['hit-contact-fan','hit-contact-mech']])
      }
      assert.deepEqual(errors,[])
      console.log(width,quality,hero,flat?'Canvas':'WebGL','contact timing, textures, motion, reuse and culling passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
