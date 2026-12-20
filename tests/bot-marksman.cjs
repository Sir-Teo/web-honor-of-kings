const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,id] of [[1280,720,169],[844,390,112],[390,844,169]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await press('.ally:nth-of-type(2)')
      await press('[data-side="0"][data-lane="Farm Lane"]')
      await press('#botLanes [value="Farm Lane"]')
      if(!await p.isDisabled('[data-bot="'+id+'"]'))await press('[data-bot="'+id+'"]')
      await press('#applyTeams')
      await p.evaluate(async id=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'&&img.src?.endsWith(id===169?'/map-arrow.png':'/map-rocket-blue.png')){
            window.mapX=this.getTransform().e/2.4
          }
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(window.g)return
          window.g=this
          window.h=this.heroes.find(u=>u.team===0&&u.hero.id===id)
          if(!h)throw Error('Missing marksman')
          window.v=this.heroes[5]
          this.time=90
          this.wave=Infinity
          this.defend=()=>{}
          this.settings.autoAttack=false
          Object.assign(h,{x:13,y:50,ranks:[1,1,1],level:4,gold:0})
          Object.assign(this.player,{x:52,y:53})
          Object.assign(v,{x:54,y:50,hp:id===169?v.max:80,exposed:200})
          const think=this.bot.bind(this)
          this.bot=(u,t)=>{if(u===h)think(u,t)}
          window.advance=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
          window.shot=()=>this.sunArrows[0]||this.rockets[0]
        }
      },id)
      await press('.confirm button')
      await p.waitForSelector('#score b',{timeout:30000})
      if(touch)await press('#expandMap')
      else await p.keyboard.press('m')
      await p.waitForSelector('#signalMap canvas')
      const b=await p.locator('#signalMap canvas').boundingBox()
      const point=[b.x+b.width*.54,b.y+b.height*.5]
      if(touch)await p.touchscreen.tap(...point)
      else await p.mouse.click(...point)
      await p.waitForSelector('#signalMap',{state:'hidden'})
      assert.deepEqual(await p.evaluate(()=>[g.call?.heroTarget===v,g.call?.responders.has(h)]),[true,false])
      assert.ok(await p.evaluate(()=>{
        for(let i=0;i<15&&!shot();i++)advance(1)
        return shot()?.drawing&&shot().u===h
      }))
      assert.ok(await p.evaluate(()=>{
        for(let i=0;i<65&&shot()?.x<48;i++)advance(1)
        return !shot()?.drawing&&shot()?.travel>30
      }))
      await p.waitForFunction(()=>window.mapX>46&&mapX<50)
      if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'cross-map'+width+'.jpg'})
      const result=await p.evaluate(()=>{
        advance(10)
        return {stun:v.stun-g.time,kills:h.kills,hp:v.hp,done:!shot()}
      })
      assert.ok(result.done)
      if(id===169)assert.ok(result.stun>2)
      else assert.ok(result.hp===0&&result.kills===1)
      assert.deepEqual(errors,[])
      console.log(width,id,result)
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
