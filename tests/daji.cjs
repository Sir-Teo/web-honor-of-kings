const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(15000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('renderer.render(scene,camera)','window.scene=scene;renderer.render(scene,camera)')
          .replace('if(charm&&target)ring(...screen(anchor(target))','window.predicted=charm&&target;if(charm&&target)ring(...screen(anchor(target))')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Daji")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:42,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[6],{x:39,y:50,revealed:10})
            Object.assign(this.heroes[5],{x:49.5,y:50,hp:8000,max:8000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(window.wave&&this.dajiShots.some(s=>s.i===0&&s.x>46))window.freeze=true
          if(this.heroes[5].stacksMagic===3&&this.dajiShots.filter(s=>s.i===2).length>=2&&window.capture)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForFunction(()=>Array.from(document.querySelectorAll('.spell img')).filter(img=>img.naturalWidth).length===3)
      if(!hasTouch)await p.mouse.move(width*.7,height*.5)
      if(hasTouch){
        const client=await p.context().newCDPSession(p)
        const rect=await p.locator('.spell.s1').boundingBox()
        const x=rect.x+rect.width/2,y=rect.y+rect.height/2
        for(const [type,dx] of [['touchStart',0],['touchMove',36]]){
          await client.send('Input.dispatchTouchEvent',{type,touchPoints:[{x:x+dx,y}]})
        }
        await p.waitForFunction(()=>window.predicted===game.heroes[5])
        await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        await p.keyboard.down('e')
        await p.waitForFunction(()=>window.predicted===game.heroes[5])
        await p.keyboard.up('e')
      }
      await p.waitForFunction(()=>game.heroes[5].stacksMagic===1)
      await p.waitForFunction(()=>scene.getObjectByName('ms_CPgt_wlt_126')?.visible)
      await p.evaluate(()=>{game.heroes[6].x=80;window.capture=true})
      await cast(2)
      await p.waitForFunction(()=>window.freeze&&scene.children.filter(o=>o.visible&&o.name==='ms_CPgt_wlt_124').length>=2)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/hearts'+width+'.jpg'})
      await p.evaluate(()=>window.capture=window.freeze=false)
      await p.waitForFunction(()=>game.heroes[5].stacksMagic===3&&!game.dajiShots.length)
      assert.ok(await p.evaluate(()=>{
        const e=game.heroes[5]
        e.common='cleanse';e.commonReady=0
        return e.stun>game.time&&game.useCommon(e)
      }))
      await p.waitForFunction(()=>!scene.getObjectByName('ms_CPgt_wlt_126').visible)
      const before=await p.evaluate(()=>{window.wave=true;return game.heroes[5].hp})
      await cast(0)
      await p.waitForFunction(()=>window.freeze&&scene.getObjectByName('ms_CPgt_wlt_130')?.visible)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/dajiwave'+width+'.jpg'})
      await p.evaluate(()=>window.wave=window.freeze=false)
      await p.waitForFunction(hp=>game.heroes[5].hp<hp,before)
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      const menu=p.locator('.pauseMenu')
      assert.match(await menu.innerText(),/−44 magic defense per stack/)
      assert.match(await menu.innerText(),/0\.35s windup/)
      assert.match(await menu.innerText(),/0\.53s flight to max range/)
      assert.match(await menu.innerText(),/1\.5s stun/)
      const damage=await p.evaluate(()=>325+.75*(game.player.magic||0))
      assert.ok((await menu.innerText()).includes(Math.round(damage)+' damage per heart'))
      assert.ok((await menu.innerText()).includes(Math.round(damage*.5)+' per repeat hit'))
      assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth))
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Daji combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
