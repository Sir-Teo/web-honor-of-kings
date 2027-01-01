const parts=require('../web/assets/wuyan.json')
const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[360,780,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const cast=i=>hasTouch?press('.spell.s'+i):p.keyboard.press('qer'[i])
      await require('./watch-actor.cjs')(p)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Wuyan")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=this.defend=()=>{};this.wave=Infinity
            Object.assign(this.player,{x:50,y:50,level:4,ranks:[2,1,1]})
            Object.assign(this.heroes[5],{x:54,y:50,hp:10000,max:10000})
          }
          if(!window.freeze)tick.call(this,dt)
          if(this.player.hurricane?.count===4&&window.capture)window.freeze=true
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      if(!hasTouch)await p.mouse.move(width*.6,height*.5)
      const check=(keys,shown=true)=>p.waitForFunction(([names,shown])=>
        names.every(name=>window.world?.getObjectByName(name)?.visible===shown),
        [keys.map(key=>parts[key].name),shown])
      await cast(1)
      await check(['warning','rim'])
      await p.waitForFunction(()=>game.heroes[5].hp<10000)
      await check(['shock'])
      await check(['warning','rim'],false)
      await p.evaluate(()=>window.capture=true)
      await cast(2)
      await p.waitForFunction(()=>window.freeze&&actor.last==='Spell3'&&document.querySelector('#buffs').textContent.includes('+30%'))
      await check(['ground','sweep','head'])
      const buffs=await p.innerText('#buffs')
      assert.match(buffs,/Earth shield [1-9]/)
      assert.match(buffs,/Spin shield [1-9]/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/wuyan'+width+'.jpg'})
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      assert.match(await p.innerText('.abilityList'),/shield per stack/)
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.innerText('.pauseMenu dl')
      assert.match(stats,/Spin shield/)
      assert.match(stats,/4 \/ 4 stacks/)
      assert.match(stats,/Refill in [0-9.]+s/)
      await press('#resume')
      if(!hasTouch)await p.mouse.move(width*.6,height*.5)
      await cast(0)
      await p.waitForFunction(()=>actor.last==='Spell3_1')
      await check(['dash'])
      await p.evaluate(()=>window.capture=window.freeze=false)
      await p.waitForFunction(()=>game.player.hurricane&&game.player.x>53&&actor.last==='Spell3')
      await p.waitForFunction(()=>actor.last==='Spell3_2')
      await p.waitForSelector('#attack.empowered')
      assert.equal(await p.evaluate(()=>game.player.hurricane),null)
      await check(Object.keys(parts),false)
      await press('#attack')
      await p.waitForFunction(()=>!game.player.hammer)
      assert.deepEqual(errors,[])
      await p.close()
      console.log('Wuyan hammer combo passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
