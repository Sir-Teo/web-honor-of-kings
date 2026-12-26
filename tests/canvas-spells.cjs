const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,mode] of [[844,390,'standard'],[390,844,'high'],[640,320,'eco','reduced'],[320,568,'standard','missing']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:mode==='reduced'?'reduce':'no-preference'})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(quality=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality}))
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      },quality)
      if(mode==='missing')await p.route('**/recall-column.png',r=>r.abort())
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('flat.actors.paint(ctx,models,screen,s,t)',`$&
          window.frame={t,fx,skillScene,drawn:flat.actors.drawn.has(player),fallback:false,paints:0}`)
          .replace('ctx.drawImage(recallRing,','window.frame.fallback=true;ctx.drawImage(recallRing,')
          .replace('const sx=w/layer.width','if(group===skillScene)window.frame.paints++;const sx=w/layer.width')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('#commonPick')
      await p.tap('[data-common="execute"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        window.nodes=name=>frame.skillScene.children.filter(m=>m.visible&&m.name===name)
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this;window.hero=this.player
          this.time=30
          Object.assign(hero,{x:50,y:50})
        }
      })
      await p.tap('.confirm button')
      await p.waitForFunction(()=>window.frame?.drawn&&frame.fx.area&&frame.fx.crystals&&frame.fx.portal&&frame.fx.coins&&frame.fx.sanctuary)
      const shot=async label=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+label+width+'.jpg'})
      }
      const at=async time=>{
        await p.evaluate(t=>g.time=t,time)
        await p.waitForFunction(t=>frame.t===t,time)
      }
      await p.tap('#recall')
      await at(31.2)
      if(mode==='missing'){
        await p.waitForFunction(()=>frame.fallback)
        assert.equal(await p.evaluate(()=>nodes('Recall channel').length),0)
      }else{
        await p.waitForFunction(()=>nodes('Recall channel').length&&frame.paints)
        assert.equal(await p.evaluate(()=>frame.fallback),false)
        assert.equal(await p.evaluate(()=>nodes('Recall channel')[0].getObjectByName('Recall ring').rotation.y===0),mode==='reduced')
      }
      await shot('recall')
      await p.tap('#recall')
      await at(32)
      await p.waitForFunction(()=>!document.querySelector('#status span').textContent.includes('Recalling'))
      assert.equal(await p.evaluate(()=>nodes('Recall channel').length||frame.fallback),false)
      await p.evaluate(()=>Object.assign(hero,{azure:100,crimson:100}))
      await at(35)
      assert.equal(await p.evaluate(()=>frame.skillScene.children.filter(m=>m.visible&&/^MS_(blue|red)longbuff/.test(m.name)).length),quality==='eco'?2:4)
      await shot('buff')
      await p.evaluate(()=>{
        hero.crimson=hero.azure=0
        Object.assign(g.heroes[5],{x:53,y:50,hp:100,revealed:50})
      })
      await p.tap('#common')
      await at(35.18)
      await p.waitForFunction(()=>nodes('daoguang_van_12').length===1&&frame.paints)
      assert.equal(await p.evaluate(()=>nodes('ms_CPgt_zy_628').length),quality==='eco'?1:2)
      await shot('execute')
      await p.evaluate(()=>{g.fx=[]})
      await at(36)
      assert.equal(await p.evaluate(()=>nodes('ms_CPgt_zy_628').length),0)
      assert.deepEqual(errors,[])
      console.log(width,quality,'Recall, cancellation, buffs and Execute passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
