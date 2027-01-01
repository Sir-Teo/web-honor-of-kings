const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[390,844,true]]){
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
        const body=(await response.text())
          .replace('renderer.render(scene,camera)','window.mesh=n=>scene.getObjectByName(n);renderer.render(scene,camera)')
          .replace('const clock=timeGuide(game,flashPoint,e=>hidden.has(e))',
            '$&;window.prediction=clock?.center&&{x:clock.center.x,radius:clock.radius}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Sun Bin")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:40,y:50,ranks:[1,6,1],level:12})
            Object.assign(this.heroes[5],{x:48,y:50,hp:20000,max:20000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(window.holdShot&&this.timeShots.some(s=>!s.drawing))window.freeze=true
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
        if(index!==1){
          await p.waitForFunction(radius=>window.prediction?.x===48&&prediction.radius===radius,index?5:3)
          if(await p.evaluate(()=>!!window.relay)){
            await p.waitForFunction(()=>window.blastLabel)
            if(process.env.SUN_CAPTURE)await p.screenshot({path:process.env.SUN_CAPTURE+width+'blast.jpg'})
          }
          await p.evaluate(()=>window.holdShot=true)
        }
        if(hasTouch)await touch('touchEnd',[])
        else await p.keyboard.up(key)
        if(index!==1){
          await p.waitForFunction(name=>window.freeze&&mesh(name)?.visible,index?'ms_CPgt_yy_02_a':'ms_CPgt_yzw_019')
          await p.evaluate(()=>window.holdShot=window.freeze=false)
        }
      }
      assert.equal(await p.evaluate(()=>game.player.hero.id),118)
      await aim(0,'q')
      await p.waitForFunction(()=>game.heroes[5].bomb&&mesh('sunbin_biao_wjf_002')?.visible)
      if(process.env.SUN_CAPTURE)await p.screenshot({path:process.env.SUN_CAPTURE+width+'.jpg'})
      await aim(1,'e')
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Time Flux'))
      await p.waitForFunction(()=>mesh('helix_ryan_012')?.visible&&mesh('quan_wjf_001')?.visible)
      if(process.env.SUN_CAPTURE)await p.screenshot({path:process.env.SUN_CAPTURE+width+'flux.jpg'})
      await p.evaluate(()=>{
        game.player.bonus.regen=0 // Isolate the rewind from passive Arcana healing.
        game.hurt(game.heroes[5],game.player,500,false,true)
      })
      await p.waitForFunction(()=>!game.player.flux&&!mesh('quan_wjf_001').visible)
      assert.equal(await p.evaluate(()=>game.player.max-game.player.hp),250)
      await p.waitForFunction(()=>!game.heroes[5].bomb&&!mesh('sunbin_biao_wjf_002').visible)
      await aim(2,'r')
      await p.waitForFunction(()=>game.timeFields.length===1)
      assert.ok(await p.evaluate(()=>game.heroes[5].silence>game.time))
      const hp=await p.evaluate(()=>game.heroes[5].hp)
      await p.waitForFunction(()=>mesh('sunbin_biao_wjf_001')?.visible&&mesh('zhizhen_van_02')?.visible)
      const yaw=await p.evaluate(()=>mesh('zhizhen_van_01').rotation.y)
      await p.waitForFunction(y=>mesh('zhizhen_van_01').rotation.y<y-1,yaw)
      if(process.env.SUN_CAPTURE)await p.screenshot({path:process.env.SUN_CAPTURE+width+'field.jpg'})
      await p.waitForFunction(()=>!game.timeFields.length&&!mesh('sunbin_biao_wjf_001').visible&&!mesh('zhizhen_van_01').visible)
      assert.ok(await p.evaluate(hp=>game.heroes[5].hp<hp,hp))
      // The soldier is inside the line. The hero is outside it but
      // inside the immediate explosion, so only blast damage is due.
      await p.evaluate(()=>{
        const e=game.heroes[5],u=game.player
        u.cd[0]=0
        u.mana=u.maxMana
        e.hp=e.max
        e.y=52.5
        window.relay=Object.assign(game.add(e.team,'minion',{x:48,y:50},50,0,0),{skin:'warrior1',lane:1,speed:0})
        const c=CanvasRenderingContext2D.prototype,fill=c.fillText
        c.fillText=function(text,...args){
          if(this.canvas.id==='overlay'&&/^Blast · −[0-9]+ HP$/.test(text))window.blastLabel=text
          return fill.call(this,text,...args)
        }
      })
      const before=await p.evaluate(()=>game.heroes[5].hp)
      await aim(0,'q')
      await p.waitForFunction(()=>window.blastLabel&&!relay.hp&&game.heroes[5].timeSlow>game.time)
      const result=await p.evaluate(()=>[blastLabel,game.heroes[5].hp,!!game.heroes[5].bomb])
      assert.equal(result[0],'Blast · −'+Math.round(before-result[1])+' HP')
      assert.equal(result[2],false)
      assert.deepEqual(errors,[])
      console.log(width,height,'Time Bomb, Time Flux and Time Lapse OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
