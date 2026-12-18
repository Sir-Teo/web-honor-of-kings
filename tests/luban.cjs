const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
      })
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.fieldScene=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Luban No.7")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:40,y:50,ranks:[1,1,1],level:4})
            Object.assign(this.heroes[5],{x:48,y:50,hp:20000,max:20000})
          }
          if(window.freeze)return
          tick.call(this,dt)
          const bomb=this.bombs.find(b=>b.kind===window.capture)
          if(bomb&&this.time-bomb.release>=(bomb.at-bomb.release)*.45)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
      async function center(selector){
        const b=await p.locator(selector).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:1}
      }
      await p.evaluate(()=>{game.heroes[5].x=73})
      async function aim(index,key){
        if(hasTouch){
          const origin=await center('.spell.s'+index)
          await touch('touchStart',[origin])
          await touch('touchMove',[{...origin,x:origin.x+36}])
        }else{
          await p.mouse.move(950,360)
          await p.keyboard.down(key)
        }
        await p.waitForFunction(()=>game.input.preview?.x>.99)
        if(hasTouch)await touch('touchEnd',[])
        else await p.keyboard.up(key)
      }
      await aim(1,'e')
      await p.waitForFunction(()=>game.rockets.length===1)
      await p.waitForSelector('#attack.empowered')
      assert.match(await p.textContent('#buffs'),/Suppressive Fire/)
      await p.waitForFunction(()=>game.heroes[5].hp<20000&&!game.rockets.length)
      await p.evaluate(()=>{game.heroes[5].x=48})
      await press('#attack')
      await p.waitForFunction(()=>game.player.action==='Atk3')
      await p.waitForFunction(()=>!document.querySelector('#attack.empowered'))
      async function inspect(kind,name){
        await p.waitForFunction(n=>window.freeze&&window.fieldScene.getObjectByName(n)?.visible,name)
        const body=await p.evaluate(n=>{
          const obj=fieldScene.getObjectByName(n)
          return {lights:obj.trail.filter(m=>m.visible).length,height:obj.position.y,vertices:obj.geometry.attributes.position.count,tex:obj.material.map.image.naturalWidth}
        },name)
        assert.equal(body.lights,7)
        assert.equal(body.tex,64)
        assert.equal(body.vertices,kind==='air'?41:80)
        assert.ok(body.height>2.5)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/luban-'+kind+width+'.jpg'})
        if(kind==='grenade'){
          // Keep the camera and the simulation clock fixed. Moving all allied
          // sight away from an enemy projectile must hide its whole trail.
          await p.evaluate(()=>{
            const b=game.bombs[0]
            window.caster=b.u
            b.u=game.heroes[5]
            window.sight=game.units.filter(u=>!u.team).map(u=>[u,u.x,u.y])
            for(const [u] of sight){u.x=5;u.y=95}
            game.input.camera={x:40,y:50}
          })
          await p.waitForFunction(n=>{
            const m=fieldScene.getObjectByName(n)
            return !m.visible&&m.trail.every(l=>!l.visible)
          },name)
          await p.evaluate(()=>game.scout(caster,game.bombs[0].center,12,1))
          await p.waitForFunction(n=>fieldScene.getObjectByName(n).visible,name)
          await p.evaluate(()=>{
            game.bombs[0].u=caster
            for(const [u,x,y] of sight)Object.assign(u,{x,y})
            game.input.camera=null
          })
        }
        await p.evaluate(()=>{window.capture=null;window.freeze=false})
        await p.waitForFunction(n=>{const m=fieldScene.getObjectByName(n);return !m.visible&&m.trail.every(l=>!l.visible)},name)
      }
      await p.evaluate(()=>window.capture='grenade')
      await aim(0,'q')
      await inspect('grenade','gongshuban_a_0001')
      await p.evaluate(()=>window.capture='air')
      await aim(2,'r')
      await inspect('air','paodan_a_0001')
      await p.waitForFunction(()=>game.airships.length===1)
      await p.waitForFunction(()=>game.heroes[5].bombSlow>game.time)
      assert.ok(await p.evaluate(()=>game.scouts.some(a=>a.x>44&&a.range===7)))
      assert.deepEqual(errors,[])
      console.log(width,height,'Shark Cannon, Suppressive Fire, 3D grenade and Air Support OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
