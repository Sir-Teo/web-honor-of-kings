const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch,canvas] of [[1280,720,false,false],[844,390,true,false],[390,844,true,true],[740,320,true,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
      page.setDefaultTimeout(10000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?page.tap(s):page.click(s)
      if(canvas)await page.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      // Freeze the presentation clock only. The real input handlers still
      // choose the hero and load each sequence, including the Run2 to Spell1 transition.
      await page.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          if(preview&&skillSlot===window.slot)now=(skillSlot===null?played:skillStart)+window.ms
          let t=(now-played)/1000`).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(preview)window.shown={model,clip:preview,slot:skillSlot,ms:now-skillStart,viewer:viewer.active(),
            attackIndex,axeExtension,blade:model.children.find(m=>m.name==='swing-axe-blade'&&m.visible)}`)
        await route.fulfill({response,body})
      })
      await page.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('for(const b of sorted){',`
          const actor=models.get(player)
          if(actor?.visible&&(!flat||flat.actors.drawn.has(player)))
            window.battlePose={model:actor,clip:actor.clips[actor.last],name:actor.last,time:game.time,canvas:!!flat}
          for(const b of sorted){`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Dian Wei")')
      await page.waitForSelector('#heroActions:visible')
      await page.evaluate(()=>{
        window.sameFrame=({model,clip},frame)=>{
          let offset=0
          return clip.tracks.every(([key,prop])=>{
            const v=model.bones[key][prop],expected=v.clone().fromArray(clip.rows[frame],offset)
            offset+=prop==='quaternion'?4:3
            return prop==='quaternion'?v.angleTo(expected.normalize())<.001:v.distanceTo(expected)<.001
          })
        }
      })
      const cues=[[1,264,7,32],[2,528,14,36],[0,450,5,22]]
      const capture=async name=>{
        if(process.env.CAPTURE)await page.screenshot({path:(process.env.BOW_CAPTURE||'.work/')+name+width+'.jpg'})
      }
      for(const viewer of [false,true]){
        if(viewer)await press('#heroView')
        for(let i=0;i<3;i++){
          await page.evaluate(()=>Object.assign(window,{slot:null,ms:300,shown:null}))
          if(touch)await press(viewer?'.viewActions':'#heroActions')
          else await page.keyboard.press('v')
          const button='[data-action="Atk'+(i+1)+'"]'
          assert.match(await page.innerText(button),/Full Rage/)
          if(touch)await press(button)
          else await page.keyboard.press(await page.getAttribute(button,'aria-keyshortcuts'))
          await page.waitForFunction(i=>window.shown?.attackIndex===i&&shown.axeExtension>2&&shown.blade&&sameFrame(shown,9),i)
          await capture((viewer?'full-view':'full-attack')+i+'-')
        }
        if(touch)await press('.stage canvas')
        else await page.keyboard.press('Space')
        await page.waitForFunction(()=>shown.axeExtension===0&&shown.blade&&sameFrame(shown,9))
        for(const [slot,ms,frame,rows] of cues){
          await page.evaluate(({slot,ms})=>Object.assign(window,{slot,ms,shown:null}),{slot,ms})
          if(touch)await press((viewer?'.viewSkills':'.skills')+' button:nth-child('+(slot+1)+')')
          else await page.keyboard.press('qer'[slot])
          await page.waitForFunction(({slot,ms,viewer,rows})=>window.shown?.slot===slot&&
            shown.viewer===viewer&&Math.abs(shown.ms-ms)<.001&&shown.clip.rows.length===rows,{slot,ms,viewer,rows})
          assert.ok(await page.evaluate(f=>sameFrame(shown,f),frame),'preview '+slot+' frame '+frame)
          await page.waitForFunction(name=>shown.model.children.some(m=>
            m.name===name&&m.visible&&m.material.opacity>.5),
            ['ms_CPmj_pxy_142_s3','ms_CPmj_QX_pmq_082','ms_CPmj_QX_pmq_067'][slot])
          await capture((viewer?'view':'draft')+slot+'-')
        }
      }
      await press('.leaveView')
      await page.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=10;this.bot=this.defend=()=>{};this.wave=Infinity
          const u=this.player,target=this.heroes[5]
          Object.assign(u,{x:50,y:50,level:4,ranks:[2,1,1]})
          Object.assign(target,{x:52,y:50,hp:10000,max:10000})
          window.advance=(slot,dt)=>{
            if(slot===2)target.x=57
            if(slot===0){
              u.outburst=0
              if(!this.cast(u,0,{x:1,y:0}))throw Error('Rush unavailable')
              tick.call(this,.21)
              this.attack(u,target)
            }else if(!this.cast(u,slot,{x:1,y:0}))throw Error('Cast unavailable')
            const hp=target.hp
            for(let t=1;t<Math.floor(dt*30);t++)tick.call(this,1/30)
            if(hp!==target.hp)throw Error('Early hit')
            tick.call(this,dt-(Math.floor(dt*30)-1)/30+1e-9)
            if(slot===2?hp!==target.hp:hp<=target.hp)throw Error('Unexpected impact timing')
            if(slot===2)window.checkLeap=()=>{
              tick.call(this,.065)
              if(hp!==target.hp)throw Error('Early landing hit')
              tick.call(this,.001)
              if(hp<=target.hp)throw Error('Missing landing hit')
            }
          }
        }
      })
      await press('.confirm button')
      await page.waitForFunction(()=>window.game&&window.battlePose)
      for(const [slot,ms,frame] of cues){
        await page.evaluate(([slot,dt])=>advance(slot,dt),[slot,slot===0?.1:ms/1000])
        await page.waitForFunction(()=>battlePose.time===game.time)
        assert.equal(await page.evaluate(()=>battlePose.name),'Spell'+(slot+1))
        assert.equal(await page.evaluate(()=>battlePose.canvas),canvas)
        assert.ok(await page.evaluate(f=>sameFrame(battlePose,f),frame),'battle '+slot+' frame '+frame)
        await capture('battle'+slot+'-')
        if(slot===2)await page.evaluate(()=>checkLeap())
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'Dian Wei selection, viewer and battle match the APK contact frames')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
