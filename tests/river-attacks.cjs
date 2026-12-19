const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[1280,720,false],[844,390,false],[390,844,true]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/pit-'+name+width+'.jpg'})
      }
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          if(this.id==='world'&&name.startsWith('webgl'))return null
          return get.call(this,name,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.draw(ctx,left,top',`
          window.view={flat:!!flat,t:game.time,action:models.get(window.boss)?.last,ready:!!fx.tyrant,
            layers:skillScene.children.filter(m=>m.visible&&m.material?.map?.image?.src?.includes('/tyrant-'))
              .map(m=>[m.name,m.material.map.offset.toArray(),m.material.opacity,m.geometry.index.count]),
            height:models.get(game.player)?.position.y,reduced:reduced.matches,rims:[],hits:0}
          radar.draw(ctx,left,top`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{riverTick}=await import('./river.js')
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/danger-rim.png'))view.rims.push(args[2])
          if(image.src?.endsWith('/danger-hit.png'))view.hits++
          return draw.call(this,image,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=600
          for(const b of this.bosses)riverTick(this,b,0)
          window.begin=(index,slam=false)=>{
            window.boss=game.bosses[index]
            game.time+=10
            game.input.camera={...boss.spawn}
            Object.assign(game.player,boss.spawn,{x:boss.x-3,hp:20000,max:20000})
            Object.assign(boss,{aggro:game.player,special:game.time+(slam?5:0),slam:game.time+(slam?0:11)})
            riverTick(game,boss,0)
          }
          window.advance=age=>{
            game.time=boss.spellAt+age
            riverTick(game,boss,0)
          }
          begin(0)
          advance(.3)
        }
      })
      await press('.confirm button')
      const frame=async action=>{
        await p.waitForFunction(action=>window.view&&window.game&&view.t===game.time&&view.action===action&&view.rims.length,action)
        return p.evaluate(()=>view)
      }
      const sweep=await frame('Spell1')
      assert.equal(sweep.flat,canvas)
      assert.ok(Math.abs(sweep.rims[0]/sweep.rims[1]-2)<.001)
      await capture('sweep')
      await p.evaluate(()=>advance(.65))
      assert.equal((await frame('Spell1')).hits,1)
      await p.waitForSelector('#buffs [data-effect=pitSunder]')
      const info=p.locator('#effectInfo')
      const effect='#buffs [data-effect=pitSunder]'
      let end,reading
      if(!touch){
        await p.keyboard.press('F3')
        end=()=>p.keyboard.press('Escape')
      }else if(browser.browserType().name()==='chromium'){
        const cdp=await p.context().newCDPSession(p)
        const {x,y,width,height}=await p.locator(effect).boundingBox()
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]})
        end=()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        // WebKit taps release immediately. Read the tooltip on touch down.
        await p.evaluate(()=>document.addEventListener('pointerdown',()=>{
          const el=document.querySelector('#effectInfo')
          window.tip={text:el.innerText,box:el.getBoundingClientRect().toJSON()}
        },{once:true}))
        await p.tap(effect)
        reading=await p.evaluate(()=>tip)
      }
      if(!reading){
        await info.waitFor()
        reading={text:await info.innerText(),box:await info.boundingBox()}
        await capture('penalty')
        await end()
      }
      assert.match(reading.text,/Shadow Overlord/)
      assert.match(reading.text,/20%/)
      if(touch)assert.match(reading.text,/Lift to close/)
      const {box}=reading
      assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height)
      await info.waitFor({state:'hidden'})
      await p.evaluate(()=>{begin(1);advance(.25)})
      await p.waitForFunction(()=>view.ready)
      assert.equal((await frame('Spell2')).rims.length,2)
      await p.evaluate(()=>advance(.55))
      const start=await frame('Spell2')
      assert.equal(start.hits,1)
      assert.deepEqual(start.layers.map(a=>a[0]).sort(),['p_Drak','p_glow'])
      await p.evaluate(()=>advance(.7))
      const arcs=(await frame('Spell2')).layers.filter(a=>a[0]==='xiaolong_quanquan')
      assert.equal(arcs.length,2)
      assert.ok(arcs.every(a=>a[2]>0&&a[3]===312))
      assert.notDeepEqual(arcs[0][1],arcs[1][1])
      await capture('lightning')
      await p.evaluate(()=>advance(.85))
      const roar=await frame('Spell2')
      assert.equal(roar.hits,0)
      assert.ok(Math.abs(roar.rims[1]/roar.rims[0]-.7)<.001)
      await capture('roar')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>view.reduced)
      assert.equal((await frame('Spell2')).rims.length,1)
      await p.evaluate(()=>advance(1.05))
      assert.equal((await frame('Spell2')).hits,1)
      assert.deepEqual(await p.evaluate(()=>view.layers),[])
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>!view.reduced)
      await p.evaluate(()=>{Object.assign(game.player,game.player.spawn);advance(1.15)})
      await p.waitForFunction(()=>view.t===game.time)
      assert.equal(await p.evaluate(()=>view.rims.length+view.hits),0)
      assert.deepEqual(await p.evaluate(()=>view.layers),[])
      await p.evaluate(()=>{begin(1,true);advance(1.09)})
      const slam=await frame('Spell1')
      assert.equal(slam.layers.filter(a=>a[0]==='xiaolong_quanquan').length,2)
      await capture('strike')
      await p.evaluate(()=>{begin(0,true);advance(.8)})
      const before=await frame('Spell2')
      await p.evaluate(()=>advance(1))
      await frame('Spell2')
      await p.evaluate(()=>advance(1.2))
      assert.ok((await frame('Spell2')).height>before.height)
      await capture('airborne')
      assert.deepEqual(errors,[])
      console.log(width,height,canvas?'Canvas':'WebGL','river attacks, penalties, vision and reduced motion OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
