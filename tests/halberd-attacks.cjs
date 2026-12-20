const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const errors=[],maps=new Set()
      p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(r.url().includes('assets/halberd-attack-'))maps.add(r.url().split('/').pop())
      })
      p.setDefaultTimeout(9000)
      const press=s=>touch?p.tap(s):p.click(s)
      const snap=async label=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'lu-'+width+'-'+label+'.jpg'})
      }
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
        window.strips=scene=>{
          const labels=[]
          scene.traverseVisible(o=>{if(o.name?.startsWith('LuBu_'))labels.push(o.name.slice(5))})
          return labels.sort()
        }
      },{quality,flat})
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000','let t=window.sample??(now-played)/1000')
          .replace('renderer.render(scene,camera)',`
            renderer.render(scene,camera)
            if(model.showSkill&&pick.id===123)window.state={index:attacking?attackIndex:null,t,
              flat:!renderer.isWebGLRenderer,names:strips(model)}`)
        await route.fulfill({response,body})
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('radar.draw(ctx,left,top',`
          if(fx.halberd)window.fieldState={time:game.time,names:strips(skillScene),flat:!!flat}
          radar.draw(ctx,left,top`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Lu Bu")')
      await p.waitForFunction(()=>window.state)
      assert.equal(await p.evaluate(()=>state.flat),flat)
      assert.equal(maps.size,quality==='eco'?8:9)
      const normal=['edge','trail']
      const layers=[normal,normal,quality==='eco'?['core','point']:['core','point','shadow'],['heavy-edge','heavy-trail']]
      for(const [i,frame] of [9,10,9,9].entries()){
        await p.evaluate(()=>window.sample=.07)
        if(touch)await press('.stage canvas')
        else await p.keyboard.press('Space')
        await p.waitForFunction(i=>state.index===i,i)
        assert.deepEqual(await p.evaluate(()=>state.names),[])
        await p.evaluate(f=>window.sample=f/30,frame)
        await p.waitForFunction(()=>Math.abs(state.t-sample)<.0001)
        assert.deepEqual(await p.evaluate(()=>state.names),layers[i])
        await snap('menu'+i)
        await p.evaluate(()=>window.sample=.85)
        await p.waitForFunction(()=>state.t>.8&&!state.names.length)
      }
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const advance=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          const u=this.player,v=this.heroes[5]
          Object.assign(u,{x:50,y:50,bonus:{crit:0}})
          Object.assign(v,{x:53,y:50,hp:20000,max:20000,shield:0})
          window.swing=i=>{
            this.time+=1.1
            u.bonus.crit=i===3?100:0
            this.attack(u,v)
            const hp=v.hp
            advance.call(this,this.shots[0].meleeAt-this.time+.001)
            return [u.action,v.hp<hp]
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game&&window.fieldState)
      assert.equal(await p.evaluate(()=>fieldState.flat),flat)
      for(let i=0;i<4;i++){
        assert.deepEqual(await p.evaluate(i=>swing(i),i),['Atk'+(i+1),true])
        await p.waitForFunction(()=>fieldState.time===game.time)
        assert.deepEqual(await p.evaluate(()=>fieldState.names),layers[i])
        await snap('battle'+i)
      }
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>!fieldState.names.length)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>fieldState.names.length)
      await p.evaluate(()=>game.player.stun=game.time+1)
      await p.waitForFunction(()=>!fieldState.names.length)
      assert.deepEqual(errors,[])
      console.log(width,quality,flat?'Canvas':'WebGL','4 previews and 4 confirmed attacks, stun and reduced motion passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
