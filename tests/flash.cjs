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
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.wave=Infinity;this.bot=()=>{}
            this.settings.holdSkillInfo=false
            Object.assign(this.player,{x:45.25,y:35,face:{x:1,y:0}})
          }
          const blink=this.fx.find(f=>f.kind==='flash')
          if(!blink||this.time-blink.start<window.hold)tick.call(this,dt)
        }
        window.hold=.02
        window.stars=new Set()
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')){
            if(image.src?.endsWith('/aim-zone.png'))window.marker=args[0]+args[2]/2
            if(image.src?.endsWith('/aim-arrow.png'))window.reach=args[2]
            if(image.src?.endsWith('/flash-star.png')){
              if(window.lit!==game.time)stars.clear()
              window.lit=game.time
              stars.add(args[2])
            }
          }
          return draw.call(this,image,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.time>.1)
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      if(hasTouch){
        const b=await p.locator('#common').boundingBox()
        await touch('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2})
      }else{
        await p.mouse.move(width/2+120,height/2)
        await p.keyboard.down('g')
      }
      await p.waitForFunction(()=>window.marker&&window.reach)
      const [marker,reach]=await p.evaluate(()=>[window.marker,window.reach])
      assert.ok(Math.abs(marker-3.75)<.001&&Math.abs(reach-marker)<.001)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/flash-aim'+width+'.jpg'})
      if(hasTouch)await touch('touchEnd')
      else await p.keyboard.up('g')
      await p.waitForFunction(()=>window.lit===game.time&&game.time-game.fx.find(f=>f.kind==='flash').start>=hold)
      assert.equal(await p.evaluate(()=>stars.size),1)
      await p.evaluate(()=>window.hold=.1)
      await p.waitForFunction(()=>window.lit===game.time&&stars.size===2&&game.time-game.fx.find(f=>f.kind==='flash').start>=hold)
      const anchors=await p.evaluate(()=>game.fx.filter(f=>f.kind==='flash').map(f=>f.p.x))
      assert.deepEqual(anchors,[45.25,49])
      assert.equal(await p.evaluate(()=>game.player.x),49)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/flash'+width+'.jpg'})
      await p.evaluate(()=>window.hold=Infinity)
      await p.waitForFunction(()=>!game.fx.some(f=>f.kind==='flash'))
      await p.evaluate(()=>{
        Object.assign(game.player,{x:49.5,y:36,face:{x:1,y:0},commonReady:0})
        window.marker=null;window.reach=null
      })
      await p.waitForTimeout(250)
      if(hasTouch){
        const b=await p.locator('#common').boundingBox()
        await touch('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2})
      }else await p.keyboard.down('g')
      await p.waitForFunction(()=>window.marker===0)
      assert.equal(await p.evaluate(()=>window.reach),null)
      assert.match(await p.innerText(hasTouch?'#status span':'#castHint'),/No room to Flash/)
      assert.match(await p.getAttribute('#common','aria-description'),/No room to Flash/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/blocked-flash-'+width+'.jpg'})
      if(hasTouch)await touch('touchEnd')
      else await p.keyboard.up('g')
      await p.waitForFunction(()=>!document.querySelector('#common').dataset.terrainHint)
      await p.waitForFunction(()=>game.message==='No room to Flash')
      assert.deepEqual(await p.evaluate(()=>[game.player.x,game.player.commonReady]),[49.5,0])
      assert.deepEqual(errors,[])
      console.log(width,height,'Flash marker, landing, light anchors and fade OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
