const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const watchAreas=require('./watch-cast-areas.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[844,390,false],[320,568,true],[390,844,false],[1280,720,false]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(13000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await watchAreas(p)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await press('[aria-controls=optionsSkills]')
      assert.equal(await p.isChecked('[name=groupAim]'),false)
      await press('[name=groupAim]')
      await press('[name=holdSkillInfo]')
      await press('.settings .gold')
      await p.reload()
      await press('#play')
      await press('.roster button:has-text("Wang Zhaojun")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=50
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1]})
          window.a=Object.assign(this.heroes[5],{x:54,y:48,hp:9000,max:10000,exposed:80})
          window.b=Object.assign(this.heroes[6],{x:54,y:52,hp:10000,max:10000,exposed:80})
          window.advance=()=>{for(let i=0;i<32;i++)tick.call(this,1/30)}
        }
        const draw=CanvasRenderingContext2D.prototype.stroke
        CanvasRenderingContext2D.prototype.stroke=function(...args){
          if(this.strokeStyle==='#a3ffb7'||this.strokeStyle==='#ffda72')window.rings.add(this.strokeStyle)
          return draw.apply(this,args)
        }
        window.rings=new Set()
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.player&&window.castOrigin)
      assert.ok(await p.evaluate(()=>game.settings.groupAim))
      const {down,move,up}=await skillGesture(p,p.locator('.spell.s0'),hasTouch)
      const zone=(x,y)=>p.waitForFunction(([x,y])=>{
        const [m]=castMarks()
        return m&&game.input.autoAim&&Math.hypot(m.x-x,m.y-y)<.01&&Math.abs(m.r-3)<.01
      },[x,y])
      await down()
      await zone(4,0)
      assert.ok(await p.evaluate(()=>rings.has('#ffda72')&&rings.has('#a3ffb7')))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/area-'+width+'.jpg'})
      await p.evaluate(()=>{b.hiddenUntil=80;rings.clear()})
      await zone(4,-2)
      assert.equal(await p.evaluate(()=>rings.has('#a3ffb7')),false)
      await p.evaluate(()=>b.hiddenUntil=0)
      await zone(4,0)
      await move(-40)
      await p.waitForFunction(()=>!game.input.autoAim&&castMarks()[0]?.x<-2)
      await move(0)
      await zone(4,0)
      await up()
      await p.waitForFunction(()=>game.player.iceCast)
      const result=await p.evaluate(()=>{
        advance()
        const {x,y}=game.scouts[0]
        return [x,y,a.hp<9000,b.hp<10000]
      })
      assert.deepEqual(result,[54,50,true,true])
      assert.deepEqual(errors,[])
      console.log(width,height,await p.evaluate(()=>castLayers.length?'WebGL':'Canvas'),'group aim, fog, manual override and two hits passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
