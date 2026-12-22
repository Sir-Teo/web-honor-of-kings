const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('camera.lookAt(cx,0,cy)','camera.lookAt(cx,0,cy);window.center={x:cx,y:cy,s}')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await press('[aria-controls=optionsLayout]')
      await p.locator('[name=panSpeed]').press('End')
      assert.equal(await p.inputValue('[name=panSpeed]'),'1')
      await press('[name=followSkills]')
      await press('.settings .gold')
      await press('#play')
      await press('.roster button:has-text("Hou Yi")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      const origin=await p.evaluate(()=>window.center)
      const x=width/2,y=height/2,dx=Math.round(width*.14)
      const client=await p.context().newCDPSession(p)
      const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
      async function point(selector,id){
        const box=await p.locator(selector).boundingBox()
        return {x:box.x+box.width/2,y:box.y+box.height/2,id}
      }
      if(hasTouch){
        const stick=await point('#stick',1)
        const field={x,y,id:2}
        await touch('touchStart',[stick])
        await touch('touchStart',[stick,field])
        stick.y-=30;field.x-=dx
        await touch('touchMove',[stick,field])
        await p.waitForFunction(()=>game.input.camera&&game.input.move.y<0)
      }else{
        await p.mouse.move(x,y)
        await p.mouse.down({button:'middle'})
        await p.mouse.move(x-dx,y)
      }
      await p.waitForFunction(()=>center.x>53)
      const moved=await p.evaluate(()=>center.x)
      assert.ok(Math.abs(moved-origin.x-dx/origin.s*1.65)<.1)
      if(hasTouch)await touch('touchEnd',[])
      else await p.mouse.up({button:'middle'})
      await p.waitForFunction(()=>!game.input.camera&&Math.abs(center.x-game.player.x)<.01)
      assert.ok(await p.evaluate(()=>!game.input.attack&&!game.player.attackAt&&!game.input.order))
      if(hasTouch){
        const arrow=await point('.spell.s2',3)
        await touch('touchStart',[arrow])
        arrow.x-=95
        await touch('touchMove',[arrow])
      }else{
        await p.keyboard.down('Alt')
        await p.mouse.move(x,y)
        await p.mouse.down()
        await p.mouse.move(x+dx,y)
        await p.waitForFunction(()=>center.x<45&&!game.input.attack)
        await p.mouse.up()
        await p.keyboard.up('Alt')
        await p.mouse.move(x-dx,y)
        await p.keyboard.down('r')
      }
      await p.waitForFunction(()=>center.x<46&&game.input.preview?.x<-.98)
      await p.waitForTimeout(300)
      const aim=await p.evaluate(()=>({dir:game.input.preview,cx:center.x}))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/aim-pan'+width+'.jpg'})
      if(hasTouch)await touch('touchEnd',[])
      else await p.keyboard.up('r')
      await p.waitForFunction(()=>game.sunArrows.length)
      assert.ok(await p.evaluate(d=>Math.abs(game.sunArrows[0].dx-d)<.001,aim.dir.x))
      await p.waitForFunction(()=>Math.abs(center.x-game.player.x)<.02)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Camera drag, aim and release OK',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
