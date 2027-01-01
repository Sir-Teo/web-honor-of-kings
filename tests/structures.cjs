const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const atlas=await fetch('assets/bars.json').then(r=>r.json())
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        const proto=CanvasRenderingContext2D.prototype
        const {fillText,ellipse,drawImage}=proto
        proto.drawImage=function(img,...args){
          if(img.src?.endsWith('/bars.png')){
            for(const key of ['bl_icon_organ_enemy','Battle_Defense_Shield_Scale_Red']){
              if(atlas[key].every((v,i)=>args[i]===v))window[key]=(window[key]||0)+1
            }
          }
          if(img.src?.endsWith('/defense-charge-red.png')&&window.impacted&&this.globalAlpha>.7){
            window.charged=true
            window.freeze=true
          }
          if(img.dataset?.particle==='tower-hit-glow')window.impacted=true
          return drawImage.call(this,img,...args)
        }
        proto.fillText=function(label,...args){
          if(label==='Tower shot incoming')window.incoming=true
          if(String(label).startsWith('Tower · Next'))window.warning=label
          return fillText.call(this,label,...args)
        }
        proto.ellipse=function(x,y,r,...args){
          if(window.track&&x>innerWidth+100&&x-r<innerWidth)window.edgeRing=true
          return ellipse.call(this,x,y,r,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this;this.bot=()=>{};this.wave=Infinity
            const d=this.defenses.find(x=>x.team&&x.tier===3&&x.lane===1)
            Object.assign(this.player,{x:d.x-6,y:d.y+6,hp:50000,max:50000})
            d.hp=d.max*.5;d.plates=2
            this.bases[1].hp-=5000
          }
          if(!window.freeze)tick.call(this,dt)
          if(!window.launched&&this.shots.some(s=>s.v===this.player)){
            window.launched=true
            window.freeze=true
          }
        }
      })
      await press('.confirm button')
      await p.waitForSelector('#score b')
      await p.waitForFunction(()=>game.defenses.some(d=>d.focus===game.player)&&game.shots.some(s=>s.v===game.player))
      await p.waitForFunction(()=>window.incoming&&window.warning)
      await p.waitForFunction(()=>window.bl_icon_organ_enemy&&window.Battle_Defense_Shield_Scale_Red)
      assert.equal(await p.textContent('.towerPenalty'),'Damage dealt −25%')
      await p.evaluate(()=>{
        const d=game.defenses.find(d=>d.focus===game.player)
        Object.assign(game.heroes[1],{x:d.x,y:d.y})
      })
      await p.waitForFunction(()=>document.querySelector('.towerPenalty')?.textContent.includes('28.75%'))
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.innerText('.pauseMenu dl')
      assert.match(stats,/−28.75% damage dealt/)
      assert.match(stats,/Tower targeting you\s*Next ×1\.6/)
      assert.match(stats,/Before reductions\s*816/)
      assert.match(stats,/In flight\s*Tower shot incoming/)
      await press('#resume')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/siege'+width+'.jpg'})
      await p.evaluate(()=>{
        const d=game.defenses.find(d=>d.focus===game.player)
        window.startX=game.player.x
        game.player.x=d.x-d.range-8
        window.incoming=window.warning=null
      })
      await p.waitForFunction(()=>window.incoming)
      await p.waitForSelector('.towerPenalty',{state:'detached'})
      assert.equal(await p.evaluate(()=>window.warning),null)
      await p.evaluate(()=>{game.player.x=window.startX;window.freeze=false})
      await p.waitForFunction(()=>window.warning&&window.charged&&window.impacted)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/charge'+width+'.jpg'})
      await p.evaluate(()=>{
        window.freeze=true
        window.d=game.defenses.find(d=>d.focus===game.player)
        const scale=innerWidth<innerHeight?Math.max(innerWidth/23,innerHeight/46):Math.max(innerWidth/45,innerHeight/27)
        Object.assign(game.player,{x:d.x-d.range+.2,y:d.y})
        game.input.camera={x:d.x-(innerWidth/2+104)/scale,y:d.y}
        d.chain=4
        window.warning=null
        window.track=true
      })
      await p.waitForFunction(()=>window.edgeRing&&window.warning?.startsWith('Tower · Next ×3.0 · '))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/edgeSiege'+width+'.jpg'})
      await p.evaluate(()=>{
        d.stun=game.time+2
        d.shield=450;d.decayAt=game.time+1
        window.warning=null
        window.edgeRing=false
      })
      await p.waitForFunction(()=>window.edgeRing)
      assert.equal(await p.evaluate(()=>window.warning),null)
      await p.evaluate(()=>{game.input.camera=null;window.freeze=false})
      await press('#score')
      await press('[data-panel="2"]')
      const table=p.locator('.structure-report')
      await table.scrollIntoViewIfNeeded()
      assert.match(await table.innerText(),/2 in range · −28.75% damage/)
      assert.match(await table.innerText(),/50% \/ 100% \/ 100%/)
      assert.match(await table.innerText(),/\+55 HP\/s/)
      assert.match(await table.innerText(),/200 armor · 200 magic defense/)
      assert.match(await table.innerText(),/3750 \/ 7500 HP/)
      assert.equal(await table.locator('.structureHP').count(),8)
      assert.deepEqual(await table.locator('.structureReward').allTextContents(),['50g · 120 XP','62g · 132 XP','50g · 120 XP'])
      assert.equal(await table.locator('.structurePlate').innerText(),'+450 shield')
      assert.ok(await table.evaluate(e=>e.getBoundingClientRect().right<=innerWidth&&e.scrollWidth<=e.clientWidth+1))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/defenses'+width+'.jpg'})
      const call=async label=>{
        const button=p.locator('.structure-report [aria-label^="'+label+'"]')
        await button.scrollIntoViewIfNeeded()
        if(hasTouch)await button.tap()
        else{await button.focus();await p.keyboard.press('Enter')}
        await p.waitForFunction(name=>game.call?.label===name,label)
        await p.waitForSelector('.structure-report',{state:'hidden'})
      }
      const objectives=async()=>{
        await press('#score')
        await press('[data-panel="2"]')
        await table.scrollIntoViewIfNeeded()
      }
      assert.equal(await table.locator('button').count(),6)
      assert.equal(await table.locator('img[src$="guard-red.png"]').count(),3)
      await call('Attack Mid Lane outer tower')
      assert.ok(await p.evaluate(()=>game.call.objective.team===1&&game.call.type==='attack'))
      await p.evaluate(()=>{
        game.call.objective.hp=0
        game.call.ready=game.time
        const inner=game.defenses.find(d=>d.team===1&&d.lane===1&&d.tier===2)
        game.add(0,'minion',inner,5000,0,2).skin='warrior0'
      })
      await objectives()
      assert.equal(await table.locator('[aria-label="Attack Mid Lane inner tower"] img[src$="signal-attack.png"]').count(),1)
      await call('Defend Farm Lane outer tower')
      assert.ok(await p.evaluate(()=>game.call.objective.team===0&&game.call.type==='gather'))
      await p.evaluate(()=>{
        game.call.ready=game.time
        for(const d of game.defenses)if(d.team===1&&d.lane===1)d.hp=0
      })
      await objectives()
      await call('Attack crystal')
      assert.ok(await p.evaluate(()=>game.call.objective===game.bases[1]))

      assert.deepEqual(errors,[])
      await p.close()
      console.log('Defenses passed',width,height)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
