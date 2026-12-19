const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(10000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {resurrection}=await (await fetch('./assets/status.json')).json()
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/status.png')&&resurrection.every((v,i)=>args[i]===v))window.reviveBadge=true
          if(image.src?.endsWith('/items/1337.png'))window.marker=true
          return draw.call(this,image,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            window.u=this.player
            Object.assign(u,{x:50,y:50,gold:3000})
          }
          if(window.freeze)return
          tick.call(this,dt)
          if(window.freeze==null&&u.sanctuary&&u.deadUntil-this.time<1.5)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await press('#shop')
      await press('.equipment nav button:has-text("Defense")')
      const item='.goods button[data-buy]:has(img[src$="/1337.png"])'
      assert.match(await p.textContent(item),/Ready · 2\/2/)
      await press(item)
      await press('#resume')
      await p.waitForSelector('#buffs span:has-text("Revive")')
      await p.evaluate(()=>{
        game.lastRecap={hits:[]}
        game.hurt(game.heroes[5],u,1e6,false,true)
      })
      await p.waitForFunction(()=>window.freeze&&window.marker&&window.reviveBadge)
      assert.match(await p.textContent('#status span'),/Reviving/)
      assert.ok(await p.isHidden('#deathRecap'))
      assert.ok(await p.isHidden('#spectate'))
      if(hasTouch)await press('#allies button:first-child')
      else await p.keyboard.press('7')
      assert.ok(await p.evaluate(()=>!game.input.spectator&&!game.input.camera))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/sage-'+width+'.jpg'})
      await p.evaluate(()=>window.freeze=false)
      await p.waitForFunction(()=>u.hp>0&&u.revivedAt)
      assert.ok(await p.evaluate(()=>u.x===50&&u.y===50&&u.deaths===0))
      await p.waitForSelector('#buffs span:has-text("1/2")')
      await p.evaluate(()=>game.hurt(game.heroes[5],u,1e6,false,true))
      await p.waitForSelector('#deathRecap')
      assert.match(await p.textContent('#status span'),/Respawn/)
      // Leave the camera above the river after the player dies. An enemy
      // reviving there must stay hidden until the team gets vision.
      await p.evaluate(async()=>{
        const {purchase,indexOf}=await import('./equipment.js')
        window.enemy=game.heroes[5]
        Object.assign(enemy,{x:50,y:50,gold:3000})
        purchase(enemy,indexOf(1337))
        window.freeze=true
        window.marker=window.reviveBadge=false
        game.hurt(game.heroes[1],enemy,1e6,false,true)
      })
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      assert.ok(await p.evaluate(()=>enemy.sanctuary&&game.concealed(enemy,u.team)&&!window.marker&&!window.reviveBadge))
      await p.evaluate(()=>game.scout(u,enemy,5,2))
      await p.waitForFunction(()=>window.marker&&window.reviveBadge)
      assert.deepEqual(errors,[])
      console.log(width,height,'Sanctuary purchase, revival marker, input and defeat OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
