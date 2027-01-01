const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[390,844]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      if(width===390)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.includes('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/battle.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
          if(!window.advance){
            ${require('./virtual-input.cjs')}
            window.game=g
            g.bot=g.defend=()=>{}
            g.wave=Infinity
            g.settings.autoAttack=false
            g.time=60
            window.ying=g.player
            Object.assign(ying,{x:46,y:47,stacks:1,willUntil:65,baseSpeed:0,
              face:{x:1,y:0},next:60+5/30,cd:[67,68,69]})
            window.advance=n=>frame(last+n*1000/tickRate)
          }`)
        await route.fulfill({response,body})
      })
      const press=s=>touch?p.tap(s):p.click(s)
      const attack=()=>touch?press('#attack'):p.keyboard.press('Space')
      const step=n=>p.evaluate(n=>advance(n),n)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Ying")')
      await press('.confirm button')
      await p.waitForFunction(()=>!!window.advance)
      await step(0)
      await attack()
      await step(1)
      assert.equal(await p.getAttribute('#attack','data-timing-hint'),'Peacemaker queued')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/ying-open-'+width+'-'+process.env.WEBKIT+'.jpg'})
      await step(4)
      assert.deepEqual(await p.evaluate(()=>[ying.stacks,ying.shield>0,ying.cd,!!ying.lastStrike]),[0,true,[65.5,66.5,69],false])
      for(let i=0;i<8;i++)await step(5)
      await p.evaluate(()=>{
        Object.assign(ying,{next:game.time,stacks:3,willUntil:game.time+5,face:{x:1,y:0}})
      })
      await attack()
      await step(1)
      assert.deepEqual(await p.evaluate(()=>[ying.action,ying.stacks,!!ying.lastStrike]),['Spell6',0,false])
      for(let i=0;i<6;i++)await step(5)
      await p.evaluate(()=>{
        window.late=game.heroes[5]
        Object.assign(late,{x:ying.x+11.5,y:ying.y,revealed:game.time+5,hp:10000,max:10000})
      })
      await step(5)
      await step(3)
      assert.equal(await p.evaluate(()=>late.hp),10000)
      await step(1)
      assert.ok(await p.evaluate(()=>late.hp<10000))
      assert.deepEqual(errors,[])
      console.log(width,'Peacemaker queue, shield and Wildfire edge hit passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
