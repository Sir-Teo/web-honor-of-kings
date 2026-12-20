const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat,reduced] of [[1280,720,'high',false,false],[740,320,'eco',false,false],
      [390,844,'standard',true,false],[844,390,'standard',true,true]]){
      const errors=[],touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(11000)
      const press=s=>touch?p.tap(s):p.click(s)
      const snap=async label=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'enchant-'+width+'-'+label+'.jpg'})
      }
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
        window.enchantLayers=scene=>{
          const names=[]
          scene.traverseVisible(m=>{
            if(['ms_CPmj_pmq_019','ms_CPmj_pmq_019_Mid','ms_CPmj_lzq_163'].includes(m.name))names.push(m.name)
          })
          return names.sort()
        }
      },{quality,flat})
      for(const file of ['client','field'])await p.route('**/'+file+'.js',async route=>{
        const response=await route.fetch()
        let body=await response.text()
        if(file==='client')body=body.replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(pick.id===123&&model.showSkill)window.draft={names:enchantLayers(model),attack:!!attacking}
        `)
        else body=body.replace('radar.draw(ctx,left,top',`
          if(fx.halberd)window.battle={time:game.time,flat:!!flat,names:enchantLayers(skillScene)}
          radar.draw(ctx,left,top`)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Lu Bu")')
      await p.waitForFunction(()=>window.draft)
      assert.deepEqual(await p.evaluate(()=>draft.names),[])
      if(touch)await press('.skills .passive')
      else await p.keyboard.press('p')
      await p.waitForFunction(()=>draft.names.length===1)
      const blade='ms_CPmj_pmq_019'
      assert.deepEqual(await p.evaluate(()=>draft.names),[blade])
      await snap('menu')
      if(touch)await press('.stage canvas')
      else await p.keyboard.press('Space')
      await p.waitForFunction(()=>draft.attack&&draft.names.length===1)
      await press('.skills button:first-child')
      await p.waitForFunction(()=>!draft.attack)
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
          Object.assign(this.heroes[5],{x:55,y:50,hp:20000,max:20000})
          window.advance=n=>{for(let j=0;j<n;j++)tick.call(game,1/30)}
          this.cast(this.player,0,{x:1,y:0})
          advance(16)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game&&window.battle&&battle.time===game.time)
      assert.equal(await p.evaluate(()=>battle.flat),flat)
      const step=async(n,expected)=>{
        await p.evaluate(n=>advance(n),n)
        await p.waitForFunction(()=>battle.time===game.time)
        assert.deepEqual(await p.evaluate(()=>battle.names),expected.sort(),width+' frame '+n)
      }
      await step(0,[])
      const flash=[blade,blade+'_Mid']
      if(quality!=='eco')flash.push('ms_CPmj_lzq_163')
      await step(4,reduced?[blade]:flash)
      await snap('hit')
      await step(30,[blade])
      await snap('steady')
      await step(210,[])
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,quality,'halberd enchantment passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
