const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

const staff='jingubang_van_01_High',wave='ms_CPdr_wl_008',blast='baozha_van_01',floor='dimian_baoguang'

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[844,390,false],[390,844,true],[740,320,true]]){
      const touch=width!==1280
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async name=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/cudgel-'+name+width+'.jpg'})
      }
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          return name.includes('webgl')?null:get.call(this,name,...args)
        }
      })
      const trace=async(file,patch)=>p.route('**/'+file+'.js',async route=>{
        const response=await route.fetch()
        await route.fulfill({response,body:patch(await response.text())})
      })
      await trace('client',s=>s.replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
        .replace('renderer.render(scene,camera)','renderer.render(scene,camera);window.stage=model'))
      await trace('field',s=>s.replace('ctx.drawImage(layer,left,top','window.painted=game.time;ctx.drawImage(layer,left,top')
        .replace('radar.draw(ctx,left,top',`
          window.effects=skillScene
          window.clock=game.time
          window.flat=!!flat
          radar.draw(ctx,left,top`))
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wukong")')
      await p.evaluate(()=>window.sample=.256)
      if(touch)await press('.skills button:nth-child(3)')
      else await p.keyboard.press('r')
      await p.waitForFunction(name=>window.stage?.getObjectByName(name)?.visible,staff)
      const size=await p.evaluate(name=>stage.getObjectByName(name).scale.x,staff)
      await capture('preview')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=10
          Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
          Object.assign(this.heroes[5],{x:54,y:50,hp:20000,max:20000,exposed:30})
          this.cast(this.player,2,{x:1,y:0})
          this.defend=this.bot=()=>{}
          tick.call(this,.166)
          this.time=10
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.effects&&window.clock===10)
      assert.equal(await p.evaluate(()=>window.flat),flat)
      const at=async(age,requireStaff=true)=>{
        await p.evaluate(age=>game.time=10.066+age,age)
        await p.waitForFunction(([age,name])=>clock===10.066+age&&(!name||effects.getObjectByName(name)?.visible),[age,requireStaff?staff:null])
        return p.evaluate(()=>effects.children.filter(m=>m.visible).map(m=>({name:m.name,y:m.position.y,size:m.scale.x,alpha:m.material?.opacity})))
      }
      const part=(meshes,name)=>meshes.find(m=>m.name===name)
      assert.ok(!part(await at(.08,false),staff))
      const falling=part(await at(.12),staff)
      assert.ok(falling.y>1&&falling.y<2)
      const impact=await at(.19)
      const planted=part(impact,staff)
      assert.ok(planted.y<0)
      assert.ok(Math.abs(planted.size*.4-size)<1e-5)
      assert.equal(impact.filter(m=>m.name===wave).length,2)
      assert.equal(impact.filter(m=>m.name===blast).length,5)
      assert.ok(part(impact,floor))
      assert.equal(await p.evaluate(()=>game.heroes[5].mark.left),3)
      if(flat)assert.equal(await p.evaluate(()=>window.painted),10.066+.19)
      await capture('hit')
      const fade=await at(.52)
      assert.ok(part(fade,staff).size<planted.size)
      assert.ok(!part(fade,wave)&&!part(fade,blast))
      assert.ok(!part(await at(.71,false),staff))
      await p.emulateMedia({reducedMotion:'reduce'})
      const still=await at(.13)
      assert.equal(part(still,staff).y,planted.y)
      assert.ok(!part(still,wave)&&!part(still,blast))
      assert.ok(!part(await at(1.1,false),floor))
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      const panel=p.locator('.pauseMenu .abilityList')
      assert.match(await panel.innerText(),/empowered damage · \d+ critical/)
      assert.match(await panel.innerText(),/per mark/)
      assert.match(await panel.innerText(),/vs bosses/)
      assert.match(await panel.innerText(),/25–50% more to Overlords and Tyrants/)
      assert.match(await panel.innerText(),/90% speed, fading over 1s/)
      assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await capture('skills')
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL','preview, descent, impact and reduced motion OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
