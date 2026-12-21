const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const cases=[[1280,720]]
    if(browser.browserType().name()==='chromium')cases.push([740,320],[390,844])
    for(const [width,height] of cases){
      const touch=width<1000,p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('targets.forEach((e,i)=>ring',
          'window.ordered=targets;targets.forEach((e,i)=>ring')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Consort Yu")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            this.settings.autoAttack=false
            Object.assign(this.player,{x:50,y:50})
            Object.assign(this.heroes[5],{x:58,y:50})
            Object.assign(this.heroes[6],{x:50,y:43,revealed:100})
          }
          const a=this.player.oak
          if(a&&!this.player.commonReady&&this.time-a.start>.25)return
          if(window.fired&&this.heroes[5].hp<this.heroes[5].max)return
          tick.call(this,dt)
          if(this.oakBolts.length){
            const {origin,v,release}=this.oakBolts[0]
            window.fired={origin,v,release}
          }
        }
        const draw=CanvasRenderingContext2D.prototype.drawImage
        CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
          if(img.src?.endsWith('aim-line.png')&&window.g?.player.oak){
            const {a,b,c,d,e,f}=this.getTransform()
            window.line={a,b,c,d,e,f}
          }
          return draw.call(this,img,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g?.time>.1)
      const cdp=touch&&await p.context().newCDPSession(p)
      async function drag(selector,dx,dy){
        const b=await p.locator(selector).boundingBox()
        const x=b.x+b.width/2,y=b.y+b.height/2
        const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
        await send('touchStart',{x,y})
        await send('touchMove',{x:x+dx,y:y+dy})
        return ()=>send('touchEnd')
      }
      if(touch){
        const release=await drag('.spell.s0',0,-35)
        await release()
      }else{
        await p.mouse.move(width/2,height/2-90)
        await p.keyboard.press('q')
      }
      await p.waitForFunction(()=>g.player.oak&&g.time-g.player.oak.start>.25&&window.line&&ordered[0]===g.heroes[6])
      const before=await p.evaluate(()=>({line,release:g.player.oak.release}))
      let release
      if(touch)release=await drag('#common',36,0)
      else{
        await p.mouse.move(width/2+110,height/2)
        await p.keyboard.down('g')
        release=()=>p.keyboard.up('g')
      }
      await p.waitForFunction(()=>ordered[0]===g.heroes[5]&&g.input.preview?.x>.99)
      const after=await p.evaluate(()=>({line,x:g.player.x,dir:g.player.oak.v}))
      assert.equal(after.x,50)
      assert.ok(after.dir.y<-.99&&after.line.c>0&&Math.abs(after.line.d)<.04)
      assert.ok(Math.abs((after.line.e-before.line.e)/after.line.c-4)<.05)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/oak-flash'+width+'.jpg'})
      await release()
      await p.waitForFunction(()=>window.fired&&g.heroes[5].hp<g.heroes[5].max)
      const shot=await p.evaluate(()=>fired)
      assert.equal(shot.release,before.release)
      assert.ok(shot.v.x>.99&&Math.hypot(shot.origin.x-54,shot.origin.y-50)<.04)
      assert.deepEqual(errors,[])
      console.log(width,height,'Oak Bolt line, target, launch time and hit OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
