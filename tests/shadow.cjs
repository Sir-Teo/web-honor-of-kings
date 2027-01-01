const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hasTouch,lane,flat] of [[1280,720,false,1],[320,568,true,2],[390,844,true,1],[740,320,true,0],[844,390,true,2,true],[360,780,true,0,true]]){
      const reduced=width===360
      const page=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:reduced?'reduce':'no-preference'})
      if(flat)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(9000)
      const press=selector=>hasTouch?page.tap(selector):page.click(selector)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await page.evaluate(async()=>{
        const {Scene}=await import('./lib/three.module.min.js'),add=Scene.prototype.add
        Scene.prototype.add=function(child,...rest){
          if(child.name==='Shadow Overlord summon')window.orbit=child
          return add.call(this,child,...rest)
        }
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=()=>{}
            this.wave=Infinity
            Object.assign(this.player,{x:49,y:51})
            this.time=600
            tick.call(this,dt)
            this.hurt(this.player,this.bosses[0],99999,false,true)
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await page.waitForSelector('#summon')
      await page.waitForFunction(()=>window.orbit?.visible)
      assert.equal(await page.locator('#summon .recommended').count(),1)
      assert.equal(await page.locator('#summon .recommended').getAttribute('data-lane'),'1')
      assert.equal(await page.evaluate(()=>game.input.vanguardPreview.lane),1)
      assert.match(await page.locator('#summon .recommended').getAttribute('aria-label'),/Recommended.*Outer tower in 3.5s/)
      assert.deepEqual(await page.locator('#summon button small').allTextContents(),['5.3s','3.5s','4.9s'])
      await page.waitForSelector('#announcement .objective.blue')
      assert.equal(await page.textContent('#announcement strong'),'Shadow Overlord')
      assert.match(await page.textContent('#announcement small'),/2 Vanguard waves/)
      if(width===320)assert.ok(await page.evaluate(()=>{
        const box=s=>document.querySelector(s).getBoundingClientRect()
        const banner=box('#announcement .objective'),detail=box('#announcement small')
        return box('#summon').bottom<=banner.top&&detail.bottom<=banner.bottom&&detail.right<=banner.right
      }))
      const pose=()=>page.evaluate(()=>orbit.children.find(c=>c.isSkinnedMesh).skeleton.boneMatrices.slice(0,16).join())
      await page.evaluate(()=>{game.player.x+=1})
      await page.waitForFunction(()=>Math.abs(orbit.position.x-game.player.x)<.001&&game.time>600.55)
      const first=await pose(),time=await page.evaluate(()=>game.time)
      await page.waitForFunction(t=>game.time>t+.3,time)
      assert.equal(await pose()===first,reduced)
      for(const b of await page.locator('#summon button').all()){
        assert.ok(await b.evaluate(el=>{
          const r=el.getBoundingClientRect()
          return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        }))
      }
      if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'summon'+width+'.jpg'})
      assert.ok(await page.evaluate(()=>{
        const buff=document.querySelector('#buffs span').getBoundingClientRect()
        return ['#status','#quick','#quickAlt','#summon','#announcement'].every(id=>{
          const r=document.querySelector(id).getBoundingClientRect()
          return r.bottom<=buff.top||r.top>=buff.bottom||r.left>=buff.right||r.right<=buff.left
        })
      }),'Primal Bond is clear of notices, purchases and the summon controls')
      if(process.env.CAPTURE)await page.screenshot({path:'.work/summon'+width+'.jpg'})
      await page.evaluate(()=>{
        const concealed=game.concealed.bind(game)
        game.concealed=(u,team)=>u===game.player||concealed(u,team)
        window.restore=()=>game.concealed=concealed
      })
      await page.waitForFunction(()=>!orbit.visible)
      await page.evaluate(()=>restore())
      await page.waitForFunction(()=>orbit.visible)
      if(!hasTouch){
        await page.hover('#summon [data-lane="2"]')
        await page.waitForFunction(()=>game.input.vanguardPreview?.lane===2)
        await page.mouse.move(560,350)
        await page.waitForFunction(()=>game.input.vanguardPreview?.lane===1)
        await page.evaluate(()=>{for(const t of game.defenses)if(t.team===1&&t.lane===0)t.hp=0})
        await page.waitForFunction(()=>game.input.vanguardPreview?.lane===0)
        const defender=await page.evaluate(()=>{
          const route=game.input.vanguardPreview,enemy=game.heroes[5]
          Object.assign(enemy,route.points[Math.floor(route.points.length/2)],{revealed:game.time+10})
          return enemy.hero.name
        })
        await page.waitForFunction(name=>document.querySelector('#summon [data-lane="0"]').title.includes(name),defender)
        await press('#score')
        await press('[data-panel="2"]')
        assert.match(await page.textContent('.vanguard-report caption'),/Clash recommended.*\s+Open crystal/)
        assert.match(await page.textContent('.vanguard-report .recommended'),/Crystal · 100%/)
        assert.ok((await page.textContent('.vanguard-report .recommended')).includes(defender))
        await press('#resume')
      }
      if(hasTouch)await press('[data-lane="'+lane+'"]')
      else await page.keyboard.press(String(4+lane))
      await page.waitForSelector('#summon',{state:'hidden'})
      await page.waitForFunction(()=>!orbit.visible)
      assert.equal(await page.evaluate(()=>game.paths[0].lane),lane)
      assert.ok(await page.evaluate(()=>!game.input.vanguardPreview))
      await page.evaluate(()=>{
        const point=game.paths[0].points[0]
        Object.assign(game.player,point)
      })
      await page.waitForFunction(()=>document.querySelector('#buffs').textContent.includes('Shadow Path'))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/path'+width+'.jpg'})
      await press('#score')
      await press('[data-panel="2"]')
      assert.match(await page.textContent('.timeline'),/Shadow Vanguard/)
      assert.equal(await page.locator('.vanguard-report').count(),0)
      assert.match(await page.textContent('.river-report'),/Shadow Vanguard summon/)
      await press('#resume')
      assert.deepEqual(errors,[])
      console.log(width,height,'Shadow summon, lane, path and objective log OK')
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
