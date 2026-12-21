const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[844,390,true],[390,844,false]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality:'eco'}))
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('const skillScene=renderer?scene:new T.Scene()',
          'const skillScene=window.fxScene=renderer?scene:new T.Scene();window.webgl=!!renderer;window.actors=models')
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Hou Yi")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          g.bot=g.defend=()=>{}
          g.wave=Infinity
          g.time=30
          const u=g.player,e=g.heroes[5]
          Object.assign(u,{x:45,y:50,ranks:[1,1,1]})
          Object.assign(e,{hero:u.hero,x:51,y:50,ranks:[1,1,1],mana:500})
          if(!g.cast(e,1,{x:-1,y:0,distance:6}))throw Error('enemy cast failed')
          if(!g.cast(u,1,{x:1,y:0,distance:6}))throw Error('ally cast failed')
          window.advance=n=>{for(let i=0;i<n;i++)tick.call(g,1/30)}
          window.parts=name=>fxScene.children.filter(m=>m.visible&&m.name===name)
          window.zones=()=>parts('yuanxuanze_van_01').filter(m=>m.material.map.image.src.endsWith('/bow-zone.png'))
          advance(15)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.zones?.().length===6)
      await p.waitForFunction(()=>actors.get(g.heroes[5])?.visible)
      assert.equal(await p.evaluate(()=>webgl),!flat)
      const snap=label=>process.env.BOW_CAPTURE&&p.screenshot({path:process.env.BOW_CAPTURE+label+width+'.jpg'})
      const check=()=>p.evaluate(()=>[45,51].map(x=>zones().filter(m=>m.position.x===x)
        .map(m=>({radius:m.scale.x*113/128,green:m.material.color.g})).sort((a,b)=>b.radius-a.radius)))
      const [enemy,ally]=await check()
      assert.equal(enemy.length,3)
      assert.ok(enemy[0].green<ally[0].green*.2)
      for(const team of [enemy,ally]){
        assert.equal(team[0].radius,3)
        assert.ok(team.some(o=>o.radius===1.5))
      }
      await snap('warnings')
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.waitForFunction(()=>zones().length===4)
      await p.evaluate(()=>advance(11))
      await p.waitForFunction(()=>!zones().length&&parts('zhu_van_01').length===2)
      assert.equal(await p.evaluate(()=>parts('houyi_van_01').length),0)
      await p.emulateMedia({reducedMotion:'no-preference'})
      await p.waitForFunction(()=>parts('houyi_van_01').length===2)
      assert.ok(await p.evaluate(()=>parts('houyi_van_01').every(m=>m.scale.y===44)))
      await snap('impacts')
      await p.evaluate(()=>advance(16))
      await p.waitForFunction(()=>!parts('houyi_van_01').length&&!parts('zhu_van_01').length)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,flat?'Canvas':'WebGL','two teams, reduced motion and cleanup passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
