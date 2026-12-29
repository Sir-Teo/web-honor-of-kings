const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const sounds=require('../web/assets/audio/sources.json')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[390,844],[320,568]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(8500)
      const press=s=>touch?p.tap(s):p.click(s)
      const snap=async name=>{
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+name+width+'.jpg'})
      }
      // The first cue waits for battle assets as well as decoding.
      const heard=id=>p.waitForFunction(n=>cues.some(c=>Math.abs(c-n)<3),
        sounds['announcer-guide-'+id].samples,{timeout:id==='move'?90000:20000})
      await p.addInitScript(()=>{
        window.cues=[]
        const proto=AudioBufferSourceNode.prototype,play=proto.start
        proto.start=function(...args){
          cues.push(Math.round(this.buffer.duration*24000))
          return play.apply(this,args)
        }
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#guide')
      assert.equal(await p.locator('.howTo summary').count(),7)
      await press('.howTo summary:has-text("Team chat")')
      assert.match(await p.textContent('.howTo details[open]'),/share its status/)
      await press('.howTo summary:has-text("Jungle and river objectives")')
      assert.match(await p.textContent('.howTo details[open]'),/Vanguard defeats a minion far from allies, your team shares the gold/)
      assert.ok(await p.locator('.topics').evaluate(o=>o.scrollWidth<=o.clientWidth))
      assert.ok(!await p.isChecked('.howTo input'))
      await press('.howTo label')
      await snap('help')
      await press('.howTo summary:first-of-type >> nth=0')
      const topics=p.locator('.topics')
      assert.ok(await topics.evaluate(o=>o.scrollWidth<=o.clientWidth))
      await press('.howTo button')
      await p.reload()
      await press('#settings')
      assert.ok(await p.isChecked('[name=battleGuide]'))
      await press('form.settings > [type=button]')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=3
          window.me=this.player
          window.tower=this.defenses.find(d=>d.team===1&&d.tier===3&&d.lane===1)
        }
      })
      await press('.confirm button')
      await heard('move')
      const show=async(selector,label)=>{
        await p.waitForSelector(selector+'.lessonTarget')
        const text=await p.textContent('#status span')
        assert.match(text,label)
        const box=await p.locator('#status').boundingBox()
        assert.ok(box.x>=0&&box.x+box.width<=width&&box.y+box.height<height*.5,JSON.stringify(box))
      }
      await show(touch?'#stick':'#keys',touch?/Drag/:/WASD/)
      await snap('guide')
      if(width===320||!touch){
        await p.evaluate(()=>{game.time=12;game.settings.autoBuy=true})
        await heard('clash')
        await show(touch?'#openingWalk':'#mini',touch?/Tap Walk to reach Clash Lane/:/End · Walk to Clash Lane/)
        const map=await p.getAttribute('#mini','aria-label')
        if(touch){
          assert.doesNotMatch(map,/Right-click|Ctrl|Shift|End/)
          const walk=await p.locator('#openingWalk').boundingBox()
          const guide=await p.locator('#status span').boundingBox()
          assert.ok(walk.y>=guide.y+guide.height&&walk.y+walk.height<height/2)
        }else assert.match(map,/press End/)
        await snap('lane')
        if(touch)await press('#openingWalk')
        else await p.keyboard.press('End')
        await p.waitForFunction(()=>game.input.order?.goal&&!document.querySelector('.lessonTarget'))
        assert.doesNotMatch(await p.getAttribute('#mini','aria-label'),/Tap Walk|press End/)
        if(touch)await press('#routeStop')
        else await p.keyboard.press('x')
        await p.waitForFunction(()=>!game.input.order)
      }
      await p.evaluate(()=>{game.time=21;me.x=50;me.y=50;me.hp=me.max*.62})
      await heard('recover')
      await show('#recovery',touch?/Recovery/:/H ·/)
      await snap('heal')
      if(touch)await press('#recovery')
      else await p.keyboard.press('h')
      await p.waitForFunction(()=>me.recoveryReady>game.time&&!document.querySelector('.lessonTarget'))
      await p.evaluate(()=>{game.time=24;me.x=tower.x-3;me.y=tower.y;tower.focus=me})
      await heard('danger')
      await p.waitForFunction(()=>document.querySelector('#status span').textContent.includes('Leave tower'))
      await snap('danger')
      await p.evaluate(()=>{game.time=34;me.x=50;me.y=50;me.hp=me.max;me.points=1;me.level=2;me.autoAt=40})
      await heard('learn')
      await show('.upgrade.s0',touch?/Tap \+/:/^1 ·/)
      if(touch)await press('.upgrade.s0')
      else await p.keyboard.press('1')
      await p.waitForFunction(()=>me.points===0&&!document.querySelector('.lessonTarget'))
      if(width===320){
        // Freeze a real tower bolt aimed at the last soldier. The coach
        // must wait for a replacement instead of highlighting Attack.
        await p.evaluate(()=>{
          game.time=44
          Object.assign(me,{x:tower.x-6,y:tower.y+6})
          const m=game.add(0,'minion',{x:tower.x-6,y:tower.y},470,0,1)
          m.skin='warrior1'
          tower.focus=m
          game.defend(tower)
          if(!game.shots.some(s=>s.v===m))throw Error('Missing tower bolt')
        })
        await heard('wait')
        await p.waitForFunction(()=>document.querySelector('#status span').textContent.includes('Wait for fresh minions'))
        assert.equal(await p.locator('.lessonTarget').count(),0)
        await snap('wait')
        const target=await p.evaluate(()=>{
          game.time=54
          game.add(0,'minion',{x:tower.x-8,y:tower.y},1100,0,1).skin='warrior1'
          return game.settings.advanced?'#attackTower':'#attack'
        })
        await heard('siege')
        await show(target,/Attack the tower/)
        await snap('siege')
      }
      assert.deepEqual(errors,[])
      console.log(width,'menu, saved guide, audio, control hints, danger and cleanup passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
