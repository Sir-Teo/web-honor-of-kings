const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[900,500,true],[740,320,false],[390,844,false]]){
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
      const button=p.locator('#cameraMode'),key=p.keyboard,mouse=p.mouse
      const x=width/2,y=height/2
      await p.waitForFunction(()=>window.center&&game.player.x===50)
      if(hasTouch){
        assert.equal(await button.isVisible(),false)
        await key.press('Backquote')
      }else await button.click()
      assert.equal(await button.textContent(),'Free')
      const box=await button.boundingBox()
      for(const sel of ['#allies','#mini','#expandMap']){
        const b=await p.locator(sel).boundingBox()
        assert.ok(box.x>=b.x+b.width||box.x+box.width<=b.x||box.y>=b.y+b.height||box.y+box.height<=b.y,sel)
      }
      await key.down('d')
      await p.waitForFunction(()=>game.player.x>50.4)
      await key.up('d')
      assert.equal(await p.evaluate(()=>center.x),50)
      await key.down('ArrowUp')
      await p.waitForFunction(()=>center.y<49)
      await key.up('ArrowUp')
      await mouse.move(width-2,y)
      await p.waitForFunction(()=>center.x>51)
      await mouse.move(x,y)
      const before=await p.evaluate(()=>center.x)
      await mouse.down({button:'middle'})
      await mouse.move(x+width*.12,y)
      await mouse.up({button:'middle'})
      await p.waitForFunction(v=>!game.input.camera&&center.x<v-1,before)
      // Coalesced last movement. Only pointerup has the final coordinate.
      await mouse.move(x,y)
      await mouse.down({button:'middle'})
      const start=await p.evaluate(()=>{
        window.addEventListener('pointermove',e=>e.stopImmediatePropagation(),{once:true,capture:true})
        return center.x
      })
      await mouse.move(x-width*.1,y)
      await mouse.up({button:'middle'})
      await p.waitForFunction(v=>!game.input.camera&&center.x>v+1,start)
      const saved=await p.evaluate(()=>center)
      await key.down('7')
      await p.waitForFunction(()=>game.input.camera&&center.x!==game.input.freeCamera.x)
      await key.up('7')
      await p.waitForFunction(v=>!game.input.camera&&center.x===v,saved.x)
      assert.deepEqual(await p.evaluate(()=>center),saved)
      const mini=await p.locator('#mini').boundingBox()
      await mouse.click(mini.width*.62,mini.height*.48)
      await p.waitForFunction(()=>!game.input.camera&&center.x>60)
      await mouse.click(x,y,{button:'right'})
      await p.waitForFunction(()=>game.input.order?.goal?.x>56)
      await key.press('Home')
      await p.waitForFunction(()=>!game.input.freeCamera&&Math.abs(center.x-game.player.x)<.01)
      await key.press('Backquote')
      assert.equal(await button.getAttribute('aria-pressed'),'true')
      if(hasTouch){
        await p.touchscreen.tap(x,y)
        assert.equal(await button.isVisible(),false)
      }else await p.evaluate(()=>{game.player.hp=0;game.player.deadUntil=game.time+10})
      await p.waitForFunction(()=>!game.input.freeCamera)
      assert.equal(await button.textContent(),'Follow')
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Free camera and return to follow OK',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
