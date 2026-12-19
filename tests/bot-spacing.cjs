const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.ally:nth-of-type(2)')
      await press('[data-side="1"][data-lane="Clash Lane"]')
      await press('#botLanes [value="Farm Lane"]')
      await press('[data-bot="169"]')
      await press('#applyTeams')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            const enemy=this.heroes.find(u=>u.team===1&&u.hero.lane==='Clash Lane')
            if(enemy.hero.id!==169)throw Error('Wrong Clash Lane hero')
            const think=this.bot.bind(this)
            this.bot=(u,t)=>{if(u===enemy)think(u,t)}
            this.wave=Infinity
            this.defend=()=>{}
            Object.assign(this.player,{x:53,y:50})
            Object.assign(enemy,{x:50,y:50,cd:[100,100,100],commonReady:100})
            window.result={enemy,damage:0,start:this.player.hp}
          }
          const r=window.result,u=r.enemy
          if(r.done)return
          tick.call(this,dt)
          if(!r.first&&u.swingMotion){
            r.first=u.attackAt
            r.contact=u.swingMotion.contact
            r.due=Math.max(u.next,u.busy)
          }
          if(u.x<50&&!r.step)r.step=this.time
          if(r.first&&u.attackAt>r.first){
            r.done={contact:r.contact,step:r.step,due:r.due,again:u.attackAt,x:u.x,damage:r.start-this.player.hp}
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.result?.done)
      const r=await p.evaluate(()=>result.done)
      assert.ok(r.contact<=r.step&&r.step<r.due,JSON.stringify(r))
      assert.ok(r.again>=r.due&&r.again-r.due<.1)
      assert.ok(r.x<49&&r.damage>0)
      assert.deepEqual(errors,[])
      console.log(width,height,r)
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
