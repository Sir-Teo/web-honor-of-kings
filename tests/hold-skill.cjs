const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hero] of [[740,320,'Arthur'],[320,568,'Arthur'],[844,390,'Ying']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const cdp=await p.context().newCDPSession(p)
      const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      const center=async(selector,id=1)=>{
        const {x,y,width,height}=await p.locator(selector).boundingBox()
        return {id,x:x+width/2,y:y+height/2}
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("'+hero+'")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.wave=Infinity
            this.bot=this.defend=()=>{}
            this.settings.auto=false
            Object.assign(this.player,{x:50,y:50,ranks:[1,1,0],points:2,level:4})
          }
          tick.call(this,dt)
        }
      })
      await p.tap('.confirm button')
      await p.waitForSelector('#score b')
      const one=await center('.spell.s0'),two=await center('.spell.s1')
      if(hero==='Ying'){
        await touch('touchStart',two)
        await p.waitForFunction(()=>game.player.chargingAt!=null&&game.time-game.player.chargingAt>1.5)
        assert.ok(await p.isHidden('#skillTip'))
        await touch('touchEnd')
        await p.waitForFunction(()=>game.player.cd[1]>game.time)
        console.log(width,'charged release OK')
      }else{
        const three=await center('.spell.s2')
        await touch('touchStart',three)
        await p.waitForSelector('#skillTip')
        assert.match(await p.textContent('#skillTip'),/Might of Excalibur.*Available.*Rank 1/s)
        assert.equal(await p.evaluate(()=>game.input.preview),null)
        await touch('touchMove',{...three,x:three.x-32})
        await touch('touchEnd')
        await p.waitForSelector('#skillTip',{state:'hidden'})
        assert.equal(await p.evaluate(()=>game.player.ranks[2]),0)
        const stick=await center('#stick')
        const move={...stick,x:stick.x+38}
        const held={...one,id:2}
        await touch('touchStart',stick)
        await touch('touchMove',move)
        await touch('touchStart',move,held)
        await p.waitForSelector('#skillTip')
        const tip=await p.locator('#skillTip').boundingBox()
        if(process.env.CAPTURE)await p.screenshot({path:'.work/skill-hold-'+width+'.jpg'})
        assert.ok(tip.x>=0&&tip.y>=0&&tip.x+tip.width<=width&&tip.y+tip.height<=height,JSON.stringify(tip))
        if(width<height)assert.ok(tip.y+tip.height<=(await p.locator('#recovery').boundingBox()).y-6)
        assert.match(await p.textContent('#skillTip'),/Valiant Charge.*Rank 1.*Upgrade.*Rank 2.*Lift to close/s)
        assert.ok(await p.evaluate(()=>game.player.x>50&&game.input.move.x>0))
        await touch('touchEnd',held)
        await p.waitForSelector('#skillTip',{state:'hidden'})
        assert.ok(await p.evaluate(()=>game.input.move.x>0&&!game.player.cd[0]))
        // Read a utility with the free thumb without spending its cooldown.
        const recovery=await center('#recovery',2),recall=await center('#recall')
        await p.evaluate(()=>game.player.hp=game.player.max/2)
        await touch('touchStart',move,recovery)
        await p.waitForSelector('#recovery[aria-describedby=skillTip]')
        assert.match(await p.textContent('#skillTip'),/Recovery.*Est\. \d+ HP.*Lift to close/s)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/recovery-hold-'+width+'.png'})
        await touch('touchEnd',recovery)
        assert.ok(await p.evaluate(()=>game.input.move.x>0&&!game.player.recoveryReady))
        await touch('touchEnd')
        await touch('touchStart',recall)
        await p.waitForSelector('#recall[aria-describedby=skillTip]')
        assert.match(await p.textContent('#skillTip'),/7s channel/)
        await touch('touchEnd')
        assert.ok(await p.isHidden('#skillTip'))
        assert.equal(await p.evaluate(()=>game.player.recall),0)
        await touch('touchStart',one)
        await touch('touchMove',{...one,x:one.x-30})
        await p.waitForSelector('#skillWheel')
        await p.waitForTimeout(1450)
        assert.ok(await p.isHidden('#skillTip'))
        await touch('touchEnd')
        await p.waitForFunction(()=>game.player.cd[0]>game.time)
        await p.tap('#pause')
        await p.tap('.pauseMenu nav button:nth-child(3)')
        await p.tap('button[aria-controls=optionsSkills]')
        await p.uncheck('[name=holdSkillInfo]')
        await p.tap('#resume')
        assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).holdSkillInfo),false)
        await touch('touchStart',two)
        await p.waitForTimeout(1450)
        assert.ok(await p.isHidden('#skillTip'))
        await touch('touchEnd')
        await p.waitForFunction(()=>game.player.cd[1]>game.time)
        await p.evaluate(()=>game.player.hp=game.player.max/2)
        await touch('touchStart',recovery)
        await p.waitForTimeout(1200)
        assert.ok(await p.isHidden('#skillTip'))
        await touch('touchEnd')
        await p.waitForFunction(()=>game.player.recoveryReady>game.time)
        console.log(width,'inspect, upgrade safety, utilities, movement, drag and toggle OK')
      }
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
