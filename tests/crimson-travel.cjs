const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const chromium=browser.browserType().name()==='chromium'
    const cases=[[1280,720,'keyboard']]
    if(chromium)cases.push([740,320,'touch'],[390,844,'touch'])
    for(const [width,height,input] of cases){
      const touch=input==='touch'
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(12000)
      const press=key=>touch?p.tap(key):p.click(key)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const {basicHit}=await import('./weapons.js')
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.settings.autoBuy=this.settings.autoAttack=false
            this.bot=this.defend=()=>{}
            const u=this.player,e=this.heroes[5]
            Object.assign(u,{x:48,y:50})
            Object.assign(e,{x:47,y:50,crimson:70})
            window.measure=stacks=>{
              Object.assign(u,{x:48,y:50,chill:0,burn:null,hp:u.max})
              for(let i=0;i<stacks;i++)basicHit(this,e,u,null,100)
              window.sample={ticks:0,start:this.time}
            }
          }
          const s=window.sample
          if(!s||s.ticks===30||!this.input.move.x)return
          tick.call(this,dt)
          if(++s.ticks===30){
            const {x,y,speed,hero,bonus}=this.player
            Object.assign(s,{distance:Math.hypot(x-48,y-50),elapsed:this.time-s.start,
              expected:((hero.move+(bonus.move||0))*(1+(bonus.swift||0)/100))/100,speed})
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game)
      const cdp=touch&&await p.context().newCDPSession(p)
      if(touch){
        const b=await p.locator('#stick').boundingBox()
        const stick={id:1,x:b.x+b.width/2,y:b.y+b.height/2}
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick]})
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...stick,x:stick.x+35}]})
      }else await p.keyboard.down('d')
      const distances=[]
      for(const stacks of [0,1,2]){
        await p.evaluate(n=>measure(n),stacks)
        await p.waitForFunction(()=>sample.ticks===30)
        const {distance,elapsed,expected,speed}=await p.evaluate(()=>sample)
        assert.ok(Math.abs(elapsed-1)<1e-6)
        assert.ok(Math.abs(expected-speed)<1e-6)
        assert.ok(Math.abs(distance-expected*(1-stacks*.15))<1e-6,JSON.stringify({distance,expected,stacks}))
        if(stacks){
          const label=p.locator('#buffs [data-effect=crimsonSlow]')
          await label.waitFor()
          assert.match(await label.textContent(),new RegExp(15*stacks+'%'))
        }
        if(process.env.CAPTURE&&stacks===2)await p.screenshot({path:'.work/crimson-'+width+'.jpg'})
        distances.push(+distance.toFixed(5))
      }
      if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.keyboard.up('d')
      assert.deepEqual(errors,[])
      console.log(width,height,input,distances)
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
