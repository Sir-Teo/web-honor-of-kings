const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function run(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [hero,skill,slot,shots] of [
      ['Luban No.7','Shark Cannon',1,'rockets'],['Cai Yan','Earworm',1,'notes'],['Sun Bin','Time Bomb',0,'timeShots']
    ])for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(9000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("'+hero+'")')
      await p.evaluate(async shots=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.defend=()=>{}
            this.wave=Infinity
            const think=this.bot.bind(this)
            window.enemy=this.heroes[5]
            this.bot=(u,t)=>{if(u===enemy)think(u,t)}
            Object.assign(this.player,{x:shots==='rockets'?34:shots==='timeShots'?39:36,y:50,ranks:[1,1,1],level:4})
            // A full center-line escape requires 800 effective movement points.
            // 1,055 raw is the start of the 800-point hard cap.
            Object.assign(enemy,{x:50,y:50,range:22,busy:100,commonReady:100,speed:10.55,nextShop:Infinity})
            if(this.walkSpeed(enemy)!==8)throw Error('Expected maximum walking speed')
            // A teammate supplies sight on the release point beyond personal vision.
            Object.assign(this.heroes[6],{x:39,y:44})
            window.motion=[]
          }
          if(window.finished)return
          tick.call(this,dt)
          const r=this[shots][0]
          if(r){
            motion.push([this.time,r.x,r.y,enemy.y])
            if(r.x>enemy.x+1)window.finished=true
          }else if(motion.length)window.finished=true
        }
      },shots)
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(hasTouch){
        const b=await p.locator('.spell.s'+slot).boundingBox()
        const cdp=await p.context().newCDPSession(p)
        const start={x:b.x+b.width/2,y:b.y+b.height/2,id:1}
        for(const [type,touchPoints] of [['touchStart',[start]],['touchMove',[{...start,x:start.x+38}]],['touchEnd',[]]])
          await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      }else{
        await p.mouse.move(930,360)
        await p.keyboard.press('qe'[slot])
      }
      await p.waitForFunction(()=>window.finished)
      const frames=await p.evaluate(()=>motion)
      const start=frames[0][0]
      assert.ok(frames.every(([t,,y,bot])=>Math.abs(y-50)<.01&&(t-start>=.149||bot===50)))
      // Time Bomb has a one-unit half-width plus the bot's 0.15 margin.
      const clearance=shots==='timeShots'?1.15:1.5
      assert.ok(Math.abs(frames.at(-1)[3]-50)>clearance,JSON.stringify(frames))
      assert.ok(await p.evaluate(()=>!enemy.bomb&&!(enemy.stun>game.time)&&enemy.hp===enemy.max))
      assert.deepEqual(errors,[])
      console.log(width,height,'Bot evaded',skill,'after a visible release')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
