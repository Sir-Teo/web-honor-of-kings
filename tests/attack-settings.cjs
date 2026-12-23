const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const tab='.pauseMenu nav button:nth-child(3)'
      const pause=()=>hasTouch?press('#pause'):p.keyboard.press('Escape')
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      const slide=p.locator('[name=slideAttack]')
      assert.equal(await slide.isChecked(),false)
      await press('[name=slideAttack]')
      const precise=p.locator('[name=preciseAttack]')
      for(const mode of [1,2,0]){
        await precise.evaluate((el,mode)=>{
          el.value=mode
          el.dispatchEvent(new Event('input',{bubbles:true}))
        },mode)
        assert.equal(await slide.isDisabled(),!!mode)
        assert.ok(await slide.isChecked())
      }
      await press('[name=advanced]')
      assert.ok(await slide.isDisabled())
      assert.equal(await p.getByLabel('Target Lock Display').count(),1)
      await press('[name=portraits]')
      await press('.settings .gold')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50})
            Object.assign(this.heroes[5],{x:52,y:50})
            this.add(1,'minion',{x:49,y:50},4000,10,2).skin='wizard1'
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      assert.equal(await p.locator('.aux').count(),0)
      await pause()
      await press(tab)
      const time=await p.evaluate(()=>game.time)
      await p.locator('[name=target][value=near]').check()
      await press('[name=autoAttack]')
      await p.selectOption('[name=chase]','close')
      await press('[name=advanced]')
      assert.ok(await slide.isEnabled()&&await slide.isChecked())
      assert.equal(await p.getByLabel('Target Lock Display').count(),1)
      await press('[name=portraits]')
      assert.ok(await p.locator('.liveSettings').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/attack-settings'+width+'.jpg'})
      await press('[name=sound]')
      await press('[name=auto]')
      await press('.pauseMenu nav button:last-child')
      assert.match(await p.innerText('.keyList'),/Chase distance/)
      assert.match(await p.innerText('.keyList'),/Attack in range/)
      assert.equal(await p.evaluate(()=>game.time),time)
      await press('#resume')
      assert.ok(await p.locator('#combat.slideAttack').count())
      await p.waitForFunction(()=>game.units.some(m=>m.kind==='minion'&&m.hp<m.max))
      assert.ok(await p.isVisible('#lastHit'))
      assert.ok(await p.isVisible('#attackTower'))
      await press('#portraits button:visible')
      await p.waitForFunction(()=>game.input.lock)
      await p.evaluate(()=>{game.heroes[5].x=54.8})
      if(hasTouch){
        const client=await p.context().newCDPSession(p)
        const {x,y,width,height}=await p.locator('#attack').boundingBox()
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]})
        await p.waitForFunction(()=>game.player.x>50.5)
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        await p.keyboard.down('Space')
        await p.waitForFunction(()=>game.player.x>50.5)
        await p.keyboard.press('x')
        await p.keyboard.up('Space')
        await p.waitForFunction(()=>game.input.autoStopped&&!game.input.lock&&!game.input.attack)
        await p.keyboard.press('Space')
        await p.waitForFunction(()=>!game.input.autoStopped)
        await press('#portraits button:visible')
      }
      await pause()
      await press(tab)
      await press('[name=portraits]')
      await press('[name=advanced]')
      await press('#resume')
      assert.equal(await p.evaluate(()=>game.input.lock),null)
      assert.equal(await p.locator('.aux').count(),0)
      assert.equal(await p.locator('#portraits button:visible').count(),0)
      await p.reload()
      await press('#settings')
      assert.ok(await slide.isDisabled()&&await slide.isChecked())
      assert.equal(await p.inputValue('[name=target]:checked'),'near')
      assert.equal(await p.inputValue('[name=chase]'),'close')
      assert.ok(await p.isChecked('[name=autoAttack]'))
      for(const name of ['auto','sound','advanced','portraits'])assert.equal(await p.isChecked('[name='+name+']'),false)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Live attack settings passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
