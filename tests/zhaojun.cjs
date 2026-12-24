const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[320,568,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      await p.addInitScript(quality=>localStorage.setItem('hok.preferences',JSON.stringify({quality})),
        width===320?'eco':width===844?'standard':'high')
      p.on('pageerror',e=>errors.push(e.message))
      if(process.env.CANVAS==='1')await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      await require('./watch-cast-areas.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:nth-child(10)')
      await p.evaluate(async()=>{
        const {Scene}=await import('./lib/three.module.min.js')
        const add=Scene.prototype.add
        Scene.prototype.add=function(...objects){
          if(objects.some(m=>m.name==='Bingzhui_CPxs_kx_001'||m.name==='fangpian_van_03'))window.stage=this
          return add.apply(this,objects)
        }
        window.countIce=name=>stage.children.filter(m=>m.name===name&&m.visible).length
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,hits:2,level:4,ranks:[2,1,1]})
            window.target=this.heroes[5]
            Object.assign(target,{x:55,y:50,hp:20000,max:20000})
            window.step=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
          }
          if(!window.freezeTime)tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForSelector('#attack.empowered')
      const session=hasTouch&&browser.browserType().name()==='chromium'&&await p.context().newCDPSession(p)
      if(hasTouch){
        const box=await p.locator('.spell.s2').boundingBox()
        const x=box.x+box.width/2,y=box.y+box.height/2
        if(session)await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
        else{
          // Playwright exposes tap but no held touch on WebKit.
          await p.mouse.move(x,y)
          await p.mouse.down()
        }
      }
      else{
        await p.mouse.move(770,360)
        await p.keyboard.down('r')
      }
      await p.waitForFunction(()=>castMarks().length===2)
      assert.ok(await p.evaluate(()=>Math.abs(castMarks()[0].x)<.001&&castMarks()[0].r===5))
      assert.ok(await p.evaluate(()=>castMarks()[1].x>4&&castMarks()[1].r===5))
      if(process.env.ICE_CAPTURE)await p.screenshot({path:process.env.ICE_CAPTURE+width+'aim.jpg'})
      await p.evaluate(()=>game.hurt(target,game.player,game.player.shield,false,true))
      await p.waitForFunction(()=>castMarks().length===1&&castMarks()[0].r===5)
      if(session)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else if(hasTouch)await p.mouse.up()
      else await p.keyboard.up('r')
      await p.waitForFunction(()=>game.fx.some(f=>f.kind==='winter'&&f.pulse>=0)&&game.heroes[5].frostEnd>game.time)
      await p.evaluate(()=>{
        window.freezeTime=true
        const storm=game.fx.find(f=>f.kind==='winter')
        while((game.time-storm.start)%.5<.36||(game.time-storm.start)%.5>.41)step(1)
      })
      const snap=async tag=>{
        if(process.env.ICE_CAPTURE)await p.screenshot({path:process.env.ICE_CAPTURE+width+tag+'.jpg'})
      }
      await p.waitForFunction(()=>window.stage&&countIce('Bingzhui_CPxs_kx_001')===1)
      await p.waitForFunction(()=>countIce('Feng_CPxs_kx_001')>=2)
      assert.equal(await p.evaluate(()=>countIce('Hanqi_CPxs_zl_002')),1)
      await snap('storm')
      await p.evaluate(()=>{
        game.player.busy=0
        game.attack(game.player,target)
        step(1)
      })
      for(const n of [1,2,3]){
        if(n>1)await p.evaluate(dt=>step(dt),n===2?2:3)
        await p.waitForFunction(n=>countIce('fangpian_van_03')===n,n)
      }
      await p.waitForFunction(()=>countIce('WinterSpark')===1)
      assert.equal(await p.evaluate(()=>countIce('Ice_bo_03')),Number(width!==320))
      await snap('attack')
      assert.equal(await p.evaluate(()=>game.player.hits),3)
      await p.evaluate(()=>{
        step(156)
        game.cast(game.player,1,{x:1,y:0,distance:5})
        step(12)
      })
      await p.waitForFunction(()=>countIce('Hanqi_CPxs_zl_003')===1&&!countIce('Feng_CPxs_kx_001'))
      assert.equal(await p.evaluate(()=>countIce('WinterSpark')+countIce('Ice_bo_03')),0)
      await snap('warning')
      await p.evaluate(()=>{
        const pt={x:49,y:50}
        window.other=game.effect('prison',pt,pt,'#97e9ff',.9,2.5)
        other.team=target.team
        other.start-=.08
        window.rims=()=>stage.children.filter(m=>m.visible&&m.name==='xuanzeyuanhuan_van_01'&&m.material.map?.image.src.endsWith('winter-rim.png'))
      })
      await p.waitForFunction(()=>rims().length===2)
      assert.ok(await p.evaluate(()=>{
        const spirals=stage.children.filter(m=>m.visible&&m.name==='Hanqi_CPxs_zl_003')
        return spirals.length===2&&spirals[0].material.map.offset.x!==spirals[1].material.map.offset.x&&
          rims().every(m=>m.material.color.getHex()===0xff0000)&&rims()[0].scale.x===5&&rims()[1].scale.x>5
      }))
      await snap('enemy')
      await p.evaluate(()=>other.start-=.24)
      await p.waitForFunction(()=>rims().length===1)
      await snap('danger')
      await p.evaluate(()=>game.fx.splice(game.fx.indexOf(other),1))
      await p.evaluate(()=>step(26))
      await p.waitForFunction(()=>!rims().length)
      await p.waitForFunction(()=>target.frozen>game.time&&countIce('Bingzhui_CPxs_kx_001')===5)
      await p.waitForFunction(()=>countIce('baodian_CPxs_kx_001')===1&&countIce('magic_CPxs_kx_018')===1)
      assert.equal(await p.evaluate(()=>countIce('fangpian_van_03')),0)
      assert.deepEqual(await p.evaluate(()=>['Hanqi_CPxs_zl_003','Hanqi_CPxs_kx_001'].map(countIce)),[0,1])
      const mark=()=>p.evaluate(()=>stage.children.find(m=>m.visible&&m.name==='Ice_xjj_02')?.scale.x)
      const startWidth=await mark()
      assert.ok(startWidth>0&&startWidth<4)
      assert.equal(await p.evaluate(()=>countIce('paokou_van_01')),Number(width!==320))
      await snap('prison')
      await p.evaluate(()=>step(8))
      await p.waitForFunction(()=>stage.children.some(m=>m.visible&&m.name==='Ice_xjj_02'&&m.scale.x===4))
      assert.equal(await p.evaluate(()=>countIce('paokou_van_01')),0)
      assert.equal(await mark(),4)
      await snap('frozen')
      await p.evaluate(()=>{target.common='cleanse';game.useCommon(target)})
      await p.waitForFunction(()=>countIce('Bingzhui_CPxs_kx_001')===0)
      assert.equal(await p.evaluate(()=>countIce('Ice_xjj_02')),0)
      // Purify removes the ice on the target. The area hit stays at the cast point.
      assert.equal(await p.evaluate(()=>countIce('Hanqi_CPxs_kx_001')),1)
      await p.evaluate(()=>{
        step(20)
        game.cast(game.player,0,{x:1,y:0,distance:5})
        step(14)
      })
      await p.waitForFunction(()=>countIce('Hanqi_CPxs_zl_004')===1)
      assert.deepEqual(await p.evaluate(()=>['baodian_CPxs_kx_001','Hanqi_CPxs_kx_001','magic_CPxs_kx_018'].map(countIce)),[0,0,1])
      await snap('burst')
      await p.evaluate(()=>step(18))
      await p.waitForFunction(()=>countIce('Ice_bo_02')===1&&!countIce('Glow_CPxs_kx_035'))
      await p.evaluate(()=>{step(24);game.effect('frost',target,target,'#aff8ff',.5,3)})
      await p.waitForFunction(()=>!countIce('Hanqi_CPxs_zl_004')&&!countIce('Ice_bo_02'))
      const badge=p.locator('#buffs .frozenHeart')
      const capacity=await p.evaluate(()=>Math.ceil(game.player.shield))
      assert.match(await badge.innerText(),new RegExp('Shield '+capacity))
      await p.evaluate(()=>{
        game.hurt(target,game.player,100,false,true)
        step(3)
      })
      await p.waitForFunction(()=>document.querySelector('.frozenHeart')?.innerText.includes('· 5s'))
      assert.match(await badge.innerText(),new RegExp('Shield '+(capacity-100)))
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      assert.match(await p.innerText('.abilityList article:first-child'),new RegExp(capacity+' shield · [0-9]+ burst damage'))
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await p.innerText('.pauseMenu dl'),new RegExp((capacity-100)+' shield · 5s to refresh'))
      await press('#resume')
      await p.evaluate(()=>{
        game.hurt(target,game.player,game.player.shield,false,true)
        step(3)
      })
      const ring='xuanzeyuanhuan_van_06',flash='fangpian_van_01'
      await p.waitForFunction(names=>names.every(n=>countIce(n)===1),[ring,flash])
      await badge.filter({hasText:'Shield in 5s'}).waitFor()
      await snap('shatter')
      await p.evaluate(()=>step(8))
      await p.waitForFunction(names=>names.every(n=>!countIce(n)),[ring,flash])
      await p.evaluate(()=>step(142))
      await p.waitForFunction(n=>document.querySelector('.frozenHeart')?.innerText.includes('Shield '+n),capacity)
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.evaluate(()=>{
        game.hurt(target,game.player,game.player.shield,false,true)
        step(3)
      })
      await p.waitForFunction(()=>document.querySelector('.frozenHeart')?.innerText.includes('Shield in'))
      assert.deepEqual(await p.evaluate(names=>names.map(countIce),[ring,flash]),[0,0])
      await p.evaluate(()=>window.freezeTime=false)
      await p.waitForFunction(()=>!document.querySelector('#attack').classList.contains('empowered'))
      assert.deepEqual(errors,[])
      console.log(width,height,'Winter Is Here and icicles OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
