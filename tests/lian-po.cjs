const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const hasTouch of [true,false]){
      const p=await browser.newPage({hasTouch,viewport:hasTouch?{width:844,height:390}:{width:1280,height:720}})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.locator('.roster button').nth(3)[hasTouch?'tap':'click']()
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.g=this
            this.wave=Infinity;this.bot=()=>{};this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],cd:[8,0,0]})
            Object.assign(this.heroes[5],{x:54,y:50,hp:9000,max:9000})
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await cast(1)
      await p.waitForFunction(()=>g.player.magma&&g.player.cd[0]===0&&actor.last==="Spell2_Suit")
      if(!hasTouch)await p.mouse.move(720,360)
      await cast(2)
      await p.waitForFunction(()=>g.player.tremor?.stage===1)
      const start=await p.evaluate(()=>g.player.y)
      const client=await p.context().newCDPSession(p)
      if(hasTouch){
        const {x,y,width,height}=await p.locator('#stick').boundingBox()
        await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+.8*height}]})
      }else await p.keyboard.down('s')
      await p.waitForFunction(start=>g.player.y>start+.5&&g.player.tremor?.stage===2,start)
      if(hasTouch)await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      else await p.keyboard.up('s')
      await p.waitForFunction(()=>g.heroes[5].launchedUntil>g.time&&!g.player.tremor)
      assert.deepEqual(errors,[])
      console.log(hasTouch?'Touch':'Keyboard','Magma reset, Tremor steering and launch OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
