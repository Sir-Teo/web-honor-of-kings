const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[844,390,true],[390,844,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(10000)
      const press=selector=>hasTouch?page.tap(selector):page.click(selector)
      await require('./watch-actor.cjs')(page)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('.roster button:has-text("Lu Bu")')
      await press('#practice')
      await press('.opponents [value="123"]')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const frame=(await fetch('assets/bars.json').then(r=>r.json())).Battle_bgHp
        const proto=CanvasRenderingContext2D.prototype,{drawImage,clearRect}=proto
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.bars=[]
          return clearRect.apply(this,args)
        }
        proto.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img.src?.endsWith('/bars.png')&&frame.every((v,i)=>args[i]===v)){
            const {a,d,e,f}=this.getTransform()
            bars.push({left:e/a+args[4],right:e/a+args[4]+args[6],top:f/d+args[5]})
          }
          return drawImage.call(this,img,...args)
        }
        Match.prototype.tick=function(dt){
          window.game=this
          if(!window.stopped)tick.call(this,dt)
        }
      })
      await press('.practicePicker .gold')
      await page.waitForFunction(()=>window.game?.time>.1&&window.world)
      await page.evaluate(()=>{
        window.stopped=true
        window.layers=name=>world.getObjectsByProperty('name',name).filter(o=>o.visible)
        window.advance=frames=>{
          window.stopped=false
          for(let i=0;i<frames;i++)game.tick(1/30)
          window.stopped=true
        }
        const [left,right]=game.heroes
        Object.assign(left,{x:48,y:50})
        Object.assign(right,{x:52,y:50})
        window.pair=(slot,frames)=>{
          const cast=game.cast(left,slot,{x:1,y:0,distance:3})
          advance(3)
          if(!cast||!game.cast(right,slot,{x:-1,y:0,distance:3}))throw Error('Mirror cast failed')
          advance(frames)
        }
        pair(0,17)
      })
      const check=async(label,ready,inspect)=>{
        await page.waitForFunction(ready)
        if(process.env.CAPTURE)await page.screenshot({path:'.work/lu-mirror-'+label+'-'+width+'.jpg'})
        assert.ok(await page.evaluate(inspect),label+' at '+width)
      }
      await check('trails',()=>layers('daoguang_01').length===2,()=>['daoguang_01','daoguang_05'].every(name=>{
        const [a,b]=layers(name)
        return a&&b&&a.parent.position.x!==b.parent.position.x&&a.parent.rotation.y!==b.parent.rotation.y&&
          a.material.map!==b.material.map&&!a.material.map.offset.equals(b.material.map.offset)
      }))
      await page.evaluate(()=>advance(6))
      await check('enchant',()=>layers('ms_CPmj_pmq_019').length===2,()=>{
        const [a,b]=layers('ms_CPmj_pmq_019')
        return !a.matrixWorld.equals(b.matrixWorld)&&a.material!==b.material&&
          a.material.opacity!==b.material.opacity
      })
      await page.evaluate(()=>{game.heroes[1].enchant=0;advance(12);pair(1,4)})
      await page.waitForFunction(()=>layers('ms_CPmj_pmq_019').length===1)
      await check('shields',()=>layers('qiu_an').length>0,()=>{
        const [a,b]=layers('qiu_an'),[c,d]=layers('ms_CPmj_lzq_101')
        return a&&b&&c&&d&&a.position.x!==b.position.x&&c.position.x!==d.position.x&&
          c.material.map.offset.x!==d.material.map.offset.x
      })
      await page.evaluate(()=>{game.player.shield=0})
      await page.waitForFunction(()=>layers('qiu_an').length===1&&layers('qiu_an')[0].position.x>50)
      const portrait='#portraits [aria-label="Lock Lu Bu"]'
      await press(portrait)
      await page.waitForSelector(portrait+'[aria-pressed=true]')
      await page.evaluate(()=>{advance(18);pair(2,9)})
      await page.waitForFunction(()=>document.querySelector('#buffs [data-effect=leap]')?.textContent==='Takeoff in 0.2s')
      await page.evaluate(()=>advance(8))
      assert.ok(await page.evaluate(()=>game.lockedHero()===game.heroes[1]))
      // Step through both takeoffs so the layout sees the previous
      // ground positions and the staggered arrival of the two heads.
      const flight=async count=>page.evaluate(async count=>{
        const positions=[]
        for(let i=0;i<count;i++){
          advance(1)
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
          positions.push(bars.map(b=>[b.left,b.right,b.top]))
        }
        return positions
      },count)
      const ascent=width===844?await flight(12):await page.evaluate(()=>advance(12))
      await page.waitForSelector(portrait,{state:'hidden'})
      await page.waitForSelector('#buffs [data-effect=leap][data-timer="0.5s"]')
      assert.ok(await page.evaluate(()=>game.heroes.every(h=>h.invulnerable>game.time)&&
        !game.concealed(game.heroes[1],0)&&!game.lockedHero()))
      if(width===844)await page.waitForFunction(()=>{
        const bottom=document.querySelector('#buffs').getBoundingClientRect().bottom
        return bottom>0&&bars.length===2&&bars.every(b=>b.top>bottom)&&
          (bars[0].right<=bars[1].left||bars[1].right<=bars[0].left)
      })
      if(process.env.CAPTURE)await page.screenshot({path:'.work/lu-air-'+width+'.jpg'})
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await page.innerText('.pauseMenu dl'),/Untargetable · Landing in 0.5s/)
      await press('#resume')
      if(width===844){
        const apex=ascent.slice(-6).concat(await flight(10))
        const [enemy,player]=apex[0]
        for(const pair of apex){
          assert.equal(pair.length,2)
          const [a,b]=pair
          assert.ok(a[1]<b[0]&&a[1]<width/2&&b[0]>width/2,JSON.stringify(pair))
          assert.ok(Math.abs(a[0]-enemy[0])<8&&Math.abs(b[0]-player[0])<8,JSON.stringify(pair))
        }
        await page.evaluate(()=>advance(8))
      }else await page.evaluate(()=>advance(18))
      await page.waitForSelector(portrait+'[aria-pressed=false]')
      await page.waitForSelector('#buffs [data-effect=arena]')
      assert.equal(await page.locator('#buffs [data-effect=leap]').count(),0)
      // An invisible arena group still contains a visible mesh of the same name.
      await check('arenas',()=>layers('1231_LvBu_Mid004').filter(o=>o.isGroup).length===2,()=>{
        const [a,b]=layers('1231_LvBu_Mid004').filter(o=>o.isGroup)
        return a&&b&&a.position.x!==b.position.x&&a.children.find(o=>o.isSkinnedMesh).skeleton!==b.children.find(o=>o.isSkinnedMesh).skeleton
      })
      await page.evaluate(()=>advance(152))
      await page.waitForFunction(()=>!layers('1231_LvBu_Mid004').some(o=>o.isGroup)&&!layers('qiu_an').length)
      assert.deepEqual(errors,[])
      console.log(width,height,'Lu Bu Practice mirror trails, shield break and arenas OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
