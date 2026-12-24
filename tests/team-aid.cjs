const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[844,390],[390,844]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      const press=selector=>touch?p.tap(selector):p.click(selector)
      p.setDefaultTimeout(12000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const capture=async tag=>{
        if(process.env.CAPTURE)await p.screenshot({path:'.work/aid-'+tag+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="heal"]')
      await p.evaluate(async id=>{
        const {Match}=await import('./game.js'),{purchase,indexOf}=await import('./equipment.js')
        // Hold a tower shot in midair. Commands still go through the
        // ordinary keyboard and pointer paths, without a reaction race.
        Match.prototype.tick=function(){
          if(this.time)return
          window.game=this
          this.time=90
          const [u,h]=this.heroes
          Object.assign(u,{x:50,y:50,gold:3000})
          if(!purchase(u,indexOf(id)))throw Error('No Redemption')
          // The randomly drafted ally may spawn with an innate shield.
          Object.assign(h,{x:55,y:50,hp:.61*h.max,shield:0,spirit:0,enlightenment:0,ranks:[1,1,1]})
          // Suppress spontaneous shield refreshes in this fixed-damage case.
          h.earth=95
          if(h.hero.id===152)h.combatUntil=95
          const d=this.defenses.find(d=>d.team&&d.kind==='tower')
          Object.assign(d,{x:61,y:50,atk:h.max*.39})
          this.attack(d,h)
        }
      },touch?1721:1724)
      await press('.confirm button')
      const who='#allies .teammate:first-child'
      const ready=async (button,skill)=>{
        await p.waitForSelector(button+'[data-aid="'+skill+'"]')
        await p.waitForSelector(who+'[data-aid="'+skill+'"]')
        assert.equal(await p.locator('#battleControls [data-aid]').count(),2)
        assert.match(await p.getAttribute(button,'aria-description'),/Incoming fire/)
        assert.match(await p.getAttribute(who,'aria-label'),new RegExp(skill+' in range'))
        const icon=await p.locator(who+' .allyRing').evaluate(b=>getComputedStyle(b,'::before').backgroundImage)
        assert.ok(icon.includes(skill==='Heal'?'common-heal.png':touch?'1721.png':'1724.png'),icon)
      }
      await ready('#roam','Rescue')
      await capture('shield')
      // Replace the tower shot with a real volley. The same portrait
      // and control should light only during the intersecting flight.
      await p.evaluate(async()=>{
        const {heroes}=await import('./heroes.js')
        const {advanceFire}=await import('./angela.js')
        game.shots[0].done=true
        game.shots[0].u.focus=null
        const mage=game.makeHero(heroes.find(h=>h.id===142),1,0)
        Object.assign(mage,{x:62,y:50,revealed:95})
        if(!game.cast(mage,0,{x:-1,y:0,distance:7}))throw Error('No barrage')
        window.releaseVolley=()=>{
          game.time=game.fireballs[0].release+.1
          advanceFire(game,.1)
        }
      })
      await p.waitForSelector('[data-aid]',{state:'detached'})
      await p.evaluate(()=>releaseVolley())
      await ready('#roam','Rescue')
      await p.evaluate(()=>game.heroes[1].y+=4)
      await p.waitForSelector('[data-aid]',{state:'detached'})
      await p.evaluate(()=>{
        game.heroes[1].y-=4
        game.fireballs.length=0
        game.shots[0].done=false
        game.time=90
      })
      await ready('#roam','Rescue')
      const bounds=await p.locator('#roam').boundingBox()
      await p.evaluate(()=>game.player.stun=91)
      await p.waitForSelector('[data-aid]',{state:'detached'})
      assert.deepEqual(await p.locator('#roam').boundingBox(),bounds)
      await p.evaluate(()=>{game.player.stun=0;game.player.x=46.5})
      await ready('#common','Heal')
      await capture('heal')
      await p.evaluate(()=>game.player.x=50)
      await ready('#roam','Rescue')
      if(touch)await press('#roam')
      else await p.keyboard.press('y')
      await p.waitForSelector('#roam.cool')
      await p.waitForSelector('[data-aid]',{state:'detached'})
      assert.ok(await p.evaluate(()=>game.heroes[1].rescue>0&&game.player.commonReady===0))
      await p.evaluate(()=>{
        const h=game.heroes[1]
        game.shots[0].damage=h.hp+h.rescue+100
      })
      await ready('#common','Heal')
      if(touch)await press('#common')
      else await p.keyboard.press('g')
      await p.waitForSelector('#common.cool')
      await p.waitForSelector('[data-aid]',{state:'detached'})
      assert.ok(await p.evaluate(()=>{
        game.landShot(game.shots[0])
        return game.heroes[1].hp>0&&game.player.healing>0
      }))
      assert.deepEqual(errors,[])
      console.log('Team aid',width,height,'passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
