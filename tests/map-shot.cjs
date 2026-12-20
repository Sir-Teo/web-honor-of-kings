const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,name,key,slot] of [[1280,720,'Hou Yi','r',2],[800,450,'Luban No.7','e',1],
      [1024,640,'Luban No.7','r',2]]){
      const p=await browser.newPage({viewport:{width,height}})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(7500)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.click('#play')
      await p.click('.roster button:has-text("'+name+'")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=60
          Object.assign(this.player,{x:50,y:50,level:4,ranks:[1,1,1]})
        }
      })
      await p.click('.confirm button')
      await p.waitForFunction(()=>window.game)
      const box=await p.locator('#mini').boundingBox()
      const point=(x,y)=>[box.x+box.width*x/100,box.y+box.height*y/100]
      const setup=mode=>p.evaluate(([mode,i])=>{
        const u=game.player
        game.settings.castByHero={[u.hero.id]:{[i]:mode}}
        u.shotReady=u.cd[i]=0;u.x=u.y=50;u.mana=u.maxMana
        game.sunArrows=[];game.rockets=[];game.airships=[];game.scouts=[]
      },[mode,slot])
      const shots=()=>p.evaluate(()=>game.rockets.concat(game.sunArrows,game.airships).map(s=>[s.dx,s.dy]))
      async function check(x,y){
        const fired=await shots()
        assert.equal(fired.length,1)
        assert.ok(Math.hypot(fired[0][0]-x,fired[0][1]-y)<.04,JSON.stringify(fired))
        assert.ok(await p.evaluate(()=>!game.input.preview&&!game.input.order&&!game.input.camera))
      }
      await setup('release')
      await p.mouse.move(width*.7,height/2)
      await p.keyboard.down(key)
      await p.mouse.move(...point(20,20))
      await p.waitForFunction(()=>game.input.preview?.x<-.65&&game.input.preview.y<-.65)
      assert.match(await p.textContent('#castHint'),/Minimap/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/map-shot'+width+'.jpg'})
      await p.evaluate(()=>game.player.y=20)
      await p.waitForFunction(()=>game.input.preview?.x<-.99)
      await p.keyboard.up(key)
      await check(-1,0)
      await setup('press')
      await p.mouse.move(...point(50,85))
      await p.keyboard.press(key)
      await check(0,1)
      await setup('click')
      await p.keyboard.press(key)
      await p.mouse.click(...point(80,10))
      await check(.6,-.8)
      await setup('release')
      await p.keyboard.down(key)
      await p.mouse.click(...point(30,75),{button:'right'})
      await p.keyboard.up(key)
      assert.deepEqual(await shots(),[])
      assert.ok(await p.evaluate(()=>!game.input.preview&&!game.input.order&&!game.input.camera))
      // Leave the map and resume aiming in camera space.
      await p.keyboard.down(key)
      await p.mouse.move(width*.72,height/2)
      await p.waitForFunction(()=>game.input.preview?.x>.99)
      await p.keyboard.up(key)
      await check(1,0)
      assert.deepEqual(errors,[])
      console.log(name,width,'map release, key press, click, cancel and return to field OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
