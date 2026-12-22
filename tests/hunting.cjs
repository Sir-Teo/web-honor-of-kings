const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({targetInfo:true})))
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.world=scene;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(7)')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const bars=await (await fetch('./assets/bars.json')).json()
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(img,...args){
          if(img.src?.endsWith('/bars.png')){
            for(const key of ['Excute_bl_killable','Excute_bl_killunable']){
              if(bars[key].every((n,i)=>args[i]===n))window.marker=key
            }
          }
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.time=30;this.bot=()=>{};this.defend=()=>{};this.wave=Infinity
            window.monster=this.camps[0]
            Object.assign(this.player,{x:monster.x-4,y:monster.y,level:6})
            tick.call(this,dt)
            Object.assign(monster,{hp:1700,next:100})
            return
          }
          if(this.player.smiteSpeed>this.time)this.input.move={x:1,y:0}
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#quick')
      assert.match(await p.getAttribute('#quick','aria-label'),/Hunting Knife for 250/)
      if(hasTouch)await press('#quick')
      else await p.keyboard.press('v')
      await p.waitForFunction(()=>game.player.jungle?.tier===1)
      await p.evaluate(()=>game.player.gold=450)
      if(hasTouch)await press('#shop')
      else await p.keyboard.press('b')
      await press('.equipment nav button:last-child')
      assert.equal(await p.locator('.goods [data-buy]').count(),7)
      const blade=p.locator('.goods [data-buy]').filter({hasText:'Relentless Blade'}).first()
      assert.match(await blade.textContent(),/450 gold/)
      if(hasTouch)await blade.tap()
      else await blade.click()
      assert.equal(await p.evaluate(()=>game.player.jungle.tier),2)
      assert.ok(await p.evaluate(()=>document.querySelector('.equipment nav').scrollWidth<=document.querySelector('.equipment').clientWidth))
      await press('#resume')
      await p.waitForFunction(()=>document.querySelector('#common').textContent==='2100')
      // Engines can serialize an opaque color as rgb or rgba.
      assert.equal(await p.locator('#common').evaluate(b=>{
        const ctx=document.createElement('canvas').getContext('2d')
        ctx.fillStyle=getComputedStyle(b).color
        return ctx.fillStyle
      }),'#ffffff')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/smite'+width+'.jpg'})
      if(hasTouch)await press('#common')
      else await p.keyboard.press('g')
      await p.waitForFunction(()=>game.player.hunts===1&&!monster.hp)
      await p.waitForSelector('#common.cool')
      assert.match(await p.textContent('#buffs'),/Hunter 1\/15/)
      await p.evaluate(()=>{
        const u=game.player
        u.commonReady=0
        Object.assign(game.heroes[5],{x:u.x+4,y:u.y,revealed:game.time+100})
        Object.assign(game.camps[1],{x:u.x+2,y:u.y,hp:3000,next:999})
      })
      const portrait='#portraits button:first-child'
      await p.waitForSelector(portrait)
      assert.equal(await p.getAttribute('#common','aria-label'),'Smite Aura')
      const center=async sel=>{
        const {x,y,width,height}=await p.locator(sel).boundingBox()
        return {x:x+width/2,y:y+height/2}
      }
      const end=await center(portrait)
      let release
      if(hasTouch){
        const client=await p.context().newCDPSession(p)
        const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
        await touch('touchStart',await center('#common'))
        await touch('touchMove',end)
        release=()=>touch('touchEnd')
      }else{
        await p.mouse.move(end.x,end.y)
        await p.keyboard.down('g')
        release=()=>p.keyboard.up('g')
      }
      await p.waitForFunction(()=>document.querySelector('#common').textContent==='275')
      await p.waitForFunction(()=>!document.querySelector('#targetInfo').hidden&&
        document.querySelector('.info-portrait img')?.alt===game.heroes[5].hero.name)
      await p.waitForFunction(()=>window.marker==='Excute_bl_killunable')
      assert.equal(await p.locator('#common.empowered').count(),0)
      await p.evaluate(()=>{game.heroes[5].hp=250})
      await p.waitForFunction(()=>window.marker==='Excute_bl_killable')
      assert.equal(await p.locator('#common.empowered').count(),1)
      await p.evaluate(()=>{
        const enemy=game.heroes[5]
        enemy.shield=100
        enemy.shieldUntil=game.time+10
      })
      await p.waitForFunction(()=>window.marker==='Excute_bl_killunable')
      assert.equal(await p.locator('#common.empowered').count(),0)
      await release()
      await p.waitForFunction(()=>game.heroes[5].smiteSlow>game.time&&game.player.smiteSpeed>game.time)
      assert.equal(await p.evaluate(()=>game.camps[1].hp),3000)
      await p.waitForSelector('#buffs .smiteSpeed')
      assert.match(await p.textContent('#buffs .smiteSpeed'),/\+30% speed/)
      await p.waitForFunction(()=>world.getObjectByName('raylang_guanyu_m22')?.visible)
      await press('#score')
      await press('.board .you .identity')
      await press('.heroReport nav button:nth-child(3)')
      assert.match(await p.innerText('.abilityList'),/Smite Aura/)
      assert.match(await p.innerText('.abilityList'),/275 true damage/)
      assert.ok(await p.locator('.abilityList').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      assert.deepEqual(errors,[])
      console.log(width,height,'Jungle quick buy, upgrade, Smite and Reward OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
