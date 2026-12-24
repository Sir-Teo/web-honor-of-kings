const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const reduced=width===320,errors=[]
      if(reduced)await p.emulateMedia({reducedMotion:'reduce'})
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',
          'window.world=scene;window.clock=game.time;renderer.render(scene,camera)')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="heal"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        window.count=name=>world.children.filter(m=>m.name===name&&m.visible).length
        window.cross='jiaxue_van_01_High'
        window.hold='heal'
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            for(const [i,x] of [50,45,55,60].entries())Object.assign(this.heroes[i],{x,y:50,hp:1000,max:4000,vanguardAt:5})
            this.heroes[2].wounded=5
            this.settings.avatarGold=true
          }
          const pulse=this.fx.find(f=>f.kind==='healing'&&f.source===hold)
          if(!pulse||this.time-pulse.start<.28)tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>.05)
      const client=await p.context().newCDPSession(p)
      if(hasTouch){
        const b=await p.locator('#common').boundingBox()
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]})
      }else await p.keyboard.down('g')
      const covered='#allies .teammate[data-coverage=Heal]'
      await p.waitForFunction(s=>document.querySelectorAll(s).length===2,covered)
      assert.deepEqual(await p.locator('#allies .allyGain').allTextContents(),['+600','+300','',''])
      assert.ok(await p.locator(covered+' .avatarGold').first().isHidden())
      if(process.env.CAPTURE)await p.screenshot({path:'.work/healing-aim'+width+'.jpg'})
      if(hasTouch)await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.keyboard.up('g')
      await p.waitForFunction(()=>count(cross)===3&&clock===game.time&&game.time-game.fx.find(f=>f.source==='heal').start>=.28)
      await p.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('+15% speed'))
      assert.equal(await p.locator(covered).count(),0)
      assert.deepEqual(await p.evaluate(()=>game.heroes.slice(0,4).map(u=>u.hp)),[1600,1600,1300,1000])
      assert.ok(await p.locator('#allies .avatarGold').first().isVisible())
      assert.equal(await p.evaluate(()=>count('LX_CPxs_zcw_002')),reduced?0:3)
      assert.equal(await p.evaluate(()=>count('xuanzeyuanhuan_van_01')),3)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/healing'+width+'.jpg'})
      await p.evaluate(()=>game.heroes[1].x=47)
      await p.waitForFunction(()=>world.children.some(m=>m.name===cross&&m.visible&&m.position.x>48&&m.position.x<49))
      await p.evaluate(()=>window.hold='recovery')
      await p.waitForFunction(()=>count(cross)===0)
      if(hasTouch)await press('#recovery')
      else await p.keyboard.press('h')
      await p.waitForFunction(()=>count(cross)===1&&game.player.recoverUntil>game.time)
      await p.evaluate(()=>game.hurt(game.heroes[5],game.player,10))
      await p.waitForFunction(()=>count(cross)===0&&game.player.recoverUntil===0)
      assert.deepEqual(errors,[])
      console.log(width,height,'Heal recipients, movement and interrupted Recovery OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
