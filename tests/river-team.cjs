const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(7500)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {organizeRiver}=await import('./river-team.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=265
          const b=this.bosses[0],j=this.heroes.find(u=>!u.team&&u.hero.lane==='Jungle')
          Object.assign(j,{x:b.x+5,y:b.y,camp:b})
          b.hp=b.max
          organizeRiver(this)
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(this.canvas.id==='mini'&&img.src?.includes('signal-attack.png'))window.ping=true
          return draw.call(this,img,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.ping&&document.querySelector('#status span')?.textContent.includes('Attack Overlord'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/team'+width+'.jpg'})
      if(hasTouch)await press('#expandMap')
      else await p.keyboard.press('m')
      await press('[data-call="retreat"]')
      await press('#signalMap canvas')
      await p.waitForFunction(()=>document.querySelector('#status span').textContent==='Retreat!')
      assert.equal(await p.evaluate(()=>game.call.type),'retreat')
      assert.deepEqual(errors,[])
      console.log(width,height,'Allied objective signal and player override OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
