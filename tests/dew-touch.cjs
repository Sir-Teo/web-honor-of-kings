const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const assert=require('node:assert/strict')
const atlas=require('../web/assets/bars.json')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[844,390,false],[320,568,true],[740,320,true],[390,844,false]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      const errors=[]
      page.setDefaultTimeout(14000)
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await page.tap('#play')
      await page.evaluate(async atlas=>{
        const {Match}=await import('./game.js')
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
        proto.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'){
            if(img.src?.endsWith('/skills/dew.png')&&args.length===4){
              const {x,y}=this.getTransform().transformPoint({x:args[0]+args[2]/2,y:args[1]+args[3]/2})
              const box=this.canvas.getBoundingClientRect()
              window.hit=[x*box.width/this.canvas.width,y*box.height/this.canvas.height]
            }
            if(img.src?.endsWith('/bars.png')&&atlas.every((v,i)=>args[i]===v))window.forecast=true
          }
          return draw.call(this,img,...args)
        }
        proto.fillText=function(text,...args){
          if(this.canvas.id==='overlay'&&text.startsWith?.('You · +'))window.ownEstimate=text
          if(this.canvas.id==='overlay'&&window.ally&&text.startsWith?.(ally.hero.name+' · +'))window.shareEstimate=text
          return fill.call(this,text,...args)
        }
        const tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            this.time=65
            window.drop=this.dew[1]
            window.ally=this.heroes[1]
            Object.assign(this.player,{x:drop.x-5,y:drop.y+3,hp:700,mana:0})
            Object.assign(ally,{x:drop.x+4,y:drop.y+2,hp:350,mana:0,roam:{tier:1}})
          }
          if(window.walk&&!(this.player.dewUntil>this.time))tick.call(this,dt)
        }
      },atlas.Battle_Hp_recovery)
      await page.tap('.confirm button')
      await page.waitForFunction(()=>window.hit&&window.game)
      const finger=await sendTouch(page)
      const point=async id=>page.evaluate(id=>({id,x:hit[0],y:hit[1]}),id)
      const capture=async label=>{
        if(process.env.CAPTURE)await page.screenshot({path:'.work/dew-'+label+width+'.jpg'})
      }
      await finger('touchStart',await point(1))
      await page.waitForFunction(()=>window.ownEstimate&&window.shareEstimate&&game.input.dewPress===drop)
      await capture('preview')
      await page.waitForTimeout(380)
      await finger('touchEnd')
      await page.waitForFunction(()=>!game.input.dewPress)
      assert.ok(!await page.evaluate(()=>game.input.order))
      await finger('touchStart',await point(2))
      await finger('touchCancel')
      assert.ok(!await page.evaluate(()=>game.input.order))
      await finger('touchStart',await point(3))
      await page.evaluate(()=>drop.ready=game.time+75)
      await finger('touchEnd')
      assert.ok(!await page.evaluate(()=>game.input.order))
      await page.evaluate(()=>{drop.ready=60;window.hit=null})
      await page.waitForFunction(()=>window.hit)
      await page.touchscreen.tap(...await page.evaluate(()=>hit))
      assert.ok(await page.evaluate(()=>game.input.order?.goal.x===drop.x&&game.input.order?.goal.y===drop.y))
      await page.evaluate(()=>window.walk=true)
      await page.waitForFunction(()=>game.player.dewUntil>game.time&&ally.sharedDewUntil>game.time&&window.forecast)
      await capture('after')
      const cell=page.locator('#buffs [data-effect="dewUntil"]')
      const r=await cell.boundingBox()
      await finger('touchStart',{id:4,x:r.x+r.width/2,y:r.y+r.height/2})
      await page.waitForFunction(()=>document.querySelector('#effectInfo')?.textContent.includes('4 pulses left'))
      assert.match(await page.textContent('#effectInfo'),/Next pulse in 1\.0s/)
      await capture('detail')
      await finger('touchEnd')
      await page.tap('#pause')
      await page.tap('.pauseMenu nav button:nth-child(2)')
      const stats=page.locator('.pauseMenu dl')
      assert.ok(await stats.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      assert.match(await stats.textContent(),/Healing Dew ×4[0-9]+ HP.*expected/)
      await capture('stats')
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL','inspect, cancel, stale pickup, tap, shared healing and bar OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
