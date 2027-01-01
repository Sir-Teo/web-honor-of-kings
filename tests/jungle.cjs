const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      if(width===390)await p.emulateMedia({reducedMotion:'reduce'})
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          "window.blade=scene.getObjectByName('chengjiedaomesh_xjj_01');window.clock=game.time;renderer.render(scene,camera)")
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="smite"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.time=30
            this.bot=()=>{}
            this.wave=Infinity
            window.pack=this.camps.find(c=>c.buff==='boar').wild.pack
            Object.assign(this.player,pack[0].spawn)
          }
          const fx=this.fx.find(f=>f.kind==='smite')
          if(fx&&this.time-fx.start>=window.hold)return
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.pack?.every(c=>c.hp>0))
      await p.evaluate(()=>{
        // Weaken the boar into level-one Smite range through its armor.
        game.hurt(game.player,pack[0],1300)
        if(pack[0].hp>1500)throw Error('Boar still outside level-one Smite range')
        window.hold=.04
      })
      if(hasTouch)await press('#common')
      else await p.keyboard.press('g')
      await p.waitForFunction(()=>!pack[0].hp&&pack[1].aggro===game.player)
      assert.ok(await p.evaluate(()=>game.player.gold>=347&&pack[0].defeat.visible))
      const sample=async time=>{
        await p.evaluate(t=>window.hold=t,time)
        await p.waitForFunction(()=>window.blade?.visible&&clock===game.time&&
          clock-game.fx.find(f=>f.kind==='smite').start>=hold)
        return p.evaluate(()=>[blade.position.y,blade.material.opacity])
      }
      const [top,opaque]=await sample(.04)
      const [landed,fading]=await sample(.23)
      assert.ok(width===390?top===landed:top>landed+1)
      assert.ok(opaque>fading)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/blade'+width+'.jpg'})
      const [,end]=await sample(.65)
      assert.ok(end<fading*.4)
      await p.evaluate(()=>window.hold=Infinity)
      await p.waitForFunction(()=>!blade.visible)
      await p.evaluate(()=>{
        for(const u of pack.slice(1))game.hurt(game.player,u,u.hp,false,true)
        game.time=pack[0].deadUntil
      })
      await p.waitForFunction(()=>pack.every(c=>c.hp>0&&!c.defeat))
      assert.deepEqual(errors,[])
      console.log(width,height,'boar pack Smite, shared aggression, defeat and respawn OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
