const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[390,844],[740,320]]){
      const touch=width!==1280,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.draw(ctx,left,top',
          'window.stage=skillScene;window.contacts=fx.contacts;radar.draw(ctx,left,top')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        window.flashes=[]
        proto.drawImage=function(image,...args){
          if(image.src?.includes('melee-'))flashes.push(image.src.split('/').pop())
          return draw.call(this,image,...args)
        }
        window.advance=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          window.u=this.player
          // Avoid random defensive passives like Cai Yan's recovery song
          // or a shield from Wang Zhaojun or Wuyan when asserting actual HP loss.
          const foes=this.heroes.slice(5).filter(h=>![117,152,184].includes(h.hero.id))
          window.v=foes[0]
          window.side=foes[1]
          Object.assign(side,{x:51.8,y:49,hp:5000,max:5000,shield:0})
          Object.assign(u,{x:50,y:50,bonus:{crit:0}})
          Object.assign(v,{x:53,y:50,hp:5000,max:5000,shield:0})
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game&&window.contacts?.ready.has(166))
      for(const kind of ['miss','hit','crit','fallback']){
        await p.evaluate(kind=>{
          flashes.length=0
          game.time+=1
          if(kind==='fallback')contacts.ready.delete(166)
          v.x=53
          v.hp=side.hp=5000
          u.bonus.crit=kind==='crit'?100:0
          window.before=v.hp
          window.sideBefore=side.hp
          game.attack(u,v)
          advance.call(game,game.shots[0].meleeAt-game.time-.005)
        },kind)
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
        assert.ok(await p.evaluate(()=>v.hp===before&&side.hp===sideBefore&&!flashes.length))
        await p.evaluate(kind=>{
          if(kind==='miss')v.x+=5
          advance.call(game,.045)
        },kind)
        if(kind==='miss'){
          assert.ok(await p.evaluate(()=>v.hp===before&&side.hp===sideBefore&&!game.fx.some(f=>f.kind==='melee')))
        }else{
          if(kind==='hit'){
            // Arthur uses the APK impact prefab when the atlas is ready.
            await p.evaluate(()=>game.time+=.04)
            await p.waitForFunction(()=>new Set(stage.children.filter(s=>s.visible&&s.name==='hit-contact-sword'&&s.material.opacity>0).map(s=>s.position.x.toFixed(1))).size>=2)
            assert.deepEqual(await p.evaluate(()=>flashes),[])
          }else{
            await p.waitForFunction(file=>flashes.includes(file),kind==='crit'?'melee-crit.png':'melee-hit.png')
          }
          assert.ok(await p.evaluate(()=>v.hp<before&&side.hp<sideBefore))
          if(process.env.CAPTURE)await p.screenshot({path:'.work/melee-'+kind+width+'.jpg'})
        }
      }
      await press('#pause')
      await press('.pauseMenu nav button:last-child')
      const tip=p.locator('.keyList>div').filter({hasText:'Melee attack'})
      assert.match(await tip.innerText(),/defender under their tower/)
      assert.ok(await tip.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
      assert.deepEqual(errors,[])
      console.log(width,height,'Melee windup, dash escape, impact and critical flash OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
