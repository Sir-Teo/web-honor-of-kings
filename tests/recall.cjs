const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)','window.fieldScene=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.wave=Infinity;this.bot=this.defend=()=>{};this.until=0
            Object.assign(this.player,{x:50,y:50})
            window.layers=name=>window.fieldScene?.children.filter(m=>m.name==='Recall '+name&&m.visible)||[]
          }
          if(!window.freeze)tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const recall=()=>hasTouch?press('#recall'):p.keyboard.press('f')
      await recall()
      await p.waitForFunction(()=>layers('channel').length===1&&game.player.recall-game.time<6.2)
      assert.equal(await p.evaluate(()=>layers('channel')[0].children.length),3)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/recall'+width+'.jpg'})
      await recall()
      await p.waitForFunction(()=>!game.player.recall&&!layers('channel').length)
      await recall()
      await p.waitForFunction(()=>layers('channel').length)
      await p.evaluate(()=>{
        const g=game,u=g.player
        g.time=u.recall-.12
        window.freeze=true
      })
      await p.waitForFunction(()=>layers('channel')[0]?.children[1].material.map.offset.y<.9)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/lift'+width+'.jpg'})
      await p.evaluate(()=>{game.time=game.player.recall;window.freeze=false})
      await p.waitForFunction(()=>layers('arrival').length===1&&!layers('channel').length)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/arrive'+width+'.jpg'})
      await p.waitForFunction(()=>!layers('arrival').length)
      await p.evaluate(()=>{
        const g=game,p=g.player,e=g.heroes[5]
        Object.assign(p,{x:50,y:50})
        Object.assign(e,{x:54,y:50,hiddenUntil:g.time+20})
        g.toggleRecall(e)
        g.toggleRecall(p)
      })
      await p.waitForFunction(()=>game.heroes[5].recall&&layers('channel').length===1)
      await p.evaluate(()=>game.heroes[5].hiddenUntil=0)
      await p.waitForFunction(()=>layers('channel').length===2)
      await p.evaluate(()=>game.hurt(game.player,game.heroes[5],10))
      await p.waitForFunction(()=>layers('channel').length===1&&game.heroes[5].recall===0)
      assert.equal(await p.evaluate(()=>fieldScene.children.filter(m=>m.name==='Recall channel').length),2)
      assert.deepEqual(errors,[])
      console.log(width,'Recall, cancellation, reuse, lift and landing OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
