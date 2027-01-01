const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const crossing=process.env.SONG_DASH==='1'
  const browser=await launch()
  try{
    for(const [width,height,canvas] of crossing?[[320,568,true]]:[[844,390,false],[320,568,true],[390,844,false],[1280,720,false]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(13000)
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>hasTouch?p.tap(s):p.click(s)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      if(crossing)await p.route('**/health.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('function clearBars(){','$& window.barBoxes=targets')
        await route.fulfill({response,body})
      })
      if(crossing)await p.route('**/game.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('matchTeams(pick,pool)',
          '[[pick.id,167,105,166,169],[537,112,193,142,109]].map(ids=>ids.map(id=>heroes.find(h=>h.id===id)))')
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await press('[aria-controls=optionsSkills]')
      await press('[name=holdSkillInfo]')
      await press('.settings .gold')
      await press('#play')
      await press('.roster button:has-text("Cai Yan")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=90
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          Object.assign(this.player,{x:50,y:50,ranks:[1,1,1],level:4,magic:100})
          window.ally=Object.assign(this.heroes[1],{x:53,y:50,hp:1200,max:4000,wounded:94,vanguardAt:95})
          window.step=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
        }
        const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.marks=[]
          return clear.apply(this,args)
        }
        proto.fillText=function(text,x,y,...args){
          if(this.canvas.id==='overlay'&&this.textBaseline==='middle'&&
            ['#97ffea','#ffe09c'].includes(this.fillStyle)&&text.startsWith('+'))
            marks.push({text,x,y,width:this.measureText(text).width+10})
          return fill.call(this,text,x,y,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.player)
      if(crossing){
        const portrait='#allies .teammate:first-child'
        await p.evaluate(()=>{
          const proto=CanvasRenderingContext2D.prototype,rect=proto.fillRect,clear=proto.clearRect
          proto.clearRect=function(...args){
            if(this.canvas.id==='overlay')window.pulses=[]
            return clear.apply(this,args)
          }
          proto.fillRect=function(x,y,w,h){
            if(this.canvas.id==='overlay'&&h===4&&w===2&&this.fillStyle==='#ffe389')pulses.push(x)
            return rect.call(this,x,y,w,h)
          }
          game.settings.leadAim=false
          game.player.silence=game.time+5/30
          Object.assign(ally,{x:54.55,empowered:game.time+4,wounded:0})
          game.attack(ally,game.add(1,'minion',{x:51.55,y:50},5000,1,1))
          if(!ally.staffDash)throw Error('Staff did not start')
        })
        const {down,up}=await skillGesture(p,p.locator('.spell.s0'),true)
        await down()
        await p.waitForFunction(()=>marks.some(m=>m.text==='+80'))
        assert.equal(await p.getAttribute(portrait,'data-coverage'),'Hymn')
        assert.match(await p.getAttribute(portrait,'aria-description'),/\+80 HP on first pulse/)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/song-staff-aim-320.png'})
        assert.ok(await p.evaluate(()=>{
          const self=barBoxes.find(b=>b.u===game.player),friend=barBoxes.find(b=>b.u===ally)
          return self.right<friend.left&&friend.right<innerWidth
        }),'Wukong’s level and HP clear the silenced player')
        await up()
        assert.ok(await p.evaluate(()=>!!game.input.bufferedSkill))
        const next=async()=>p.evaluate(async()=>{
          step(1)
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
          const friend=barBoxes.find(b=>b.u===ally),self=barBoxes.find(b=>b.u===game.player)
          const clear=friend.left>self.right||friend.right<self.left||friend.top>self.bottom||friend.bottom<self.top
          return {left:friend.left,right:self.right,queued:!!game.input.bufferedSkill,clear}
        })
        for(let tick=1;tick<=4;tick++){
          const {left,right,queued}=await next()
          if(tick===3&&process.env.CAPTURE)await p.screenshot({path:'.work/song-staff-queue-320.png'})
          assert.ok(queued&&left>right,'ally dial on tick '+tick+' starts at '+left+' beside '+right)
        }
        await p.waitForFunction(()=>marks.some(m=>m.text==='+80')&&game.input.bufferedSkill)
        await p.waitForSelector('#cancelQueued:visible')
        assert.ok(await p.evaluate(()=>{
          const rect=document.querySelector('#cancelQueued').getBoundingClientRect()
          const m=marks.find(mark=>mark.text==='+80')
          return document.querySelector('#cancelCast').classList.contains('overEnemy')&&
            (m.x+m.width/2<=rect.left||m.x-m.width/2>=rect.right||m.y+9<=rect.top||m.y-9>=rect.bottom)
        }),'Cancel leaves the healing target and the +80 estimate visible')
        assert.equal(await p.getAttribute(portrait,'data-coverage'),'Hymn')
        for(let tick=5;tick<=6;tick++){
          const {queued,clear}=await next()
          assert.ok(!queued&&clear,'ally and caster clear one another on release and first pulse, tick '+tick)
        }
        await p.waitForFunction(()=>!marks.length)
        assert.equal(await p.getAttribute(portrait,'data-coverage'),null)
        await p.waitForFunction(()=>pulses.length===1)
        assert.equal(await p.evaluate(()=>game.player.healing),80)
        const first=await p.evaluate(()=>pulses[0])
        if(process.env.CAPTURE)await p.screenshot({path:'.work/song-staff-pulse-320.png'})
        await p.evaluate(()=>step(14))
        await p.waitForFunction(x=>pulses.length===1&&pulses[0]<x,first)
        assert.equal(await p.evaluate(()=>game.player.healing),160)
        await p.evaluate(()=>step(60))
        await p.waitForFunction(()=>!pulses.length)
        assert.ok(await p.evaluate(()=>game.player.healing===480&&game.player.songEnd>game.time))
        assert.deepEqual(errors,[])
        console.log(width,height,'Staff enters Hymn, portrait, six heals and timer passed')
        await p.close()
        continue
      }
      for(const [slot,text] of [[0,'+8'],[2,'+14']]){
        const {down,up}=await skillGesture(p,p.locator('.spell.s'+slot),hasTouch)
        await down()
        const field=gain=>slot?gain+' HP · +230 DEF':gain
        const description=gain=>gain+' HP'+(slot?' · +230 both defenses':'')+' on first pulse'
        await p.waitForFunction(text=>window.marks?.some(m=>m.text===text),field(text))
        const portrait='#allies .teammate:first-child'
        assert.equal(await p.getAttribute(portrait,'data-coverage'),slot?'Tune':'Hymn')
        assert.equal(await p.textContent(portrait+' .allyGain'),text)
        assert.ok((await p.getAttribute(portrait,'aria-description')).includes(description(text)))
        const mark=await p.evaluate(()=>marks[0])
        assert.ok(mark.x>mark.width/2&&mark.x<width-mark.width/2&&mark.y>9&&mark.y<height-9)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/song-'+slot+'-'+width+'.jpg'})
        // A healing penalty can expire during the queue. Refresh both
        // the field and the portrait while the same finger stays down.
        await p.evaluate(()=>{
          game.player.silence=game.time+.2
          ally.wounded=game.time+.1
        })
        const whole=slot?'+135':'+80'
        await p.waitForFunction(value=>marks.some(m=>m.text===value),field(whole))
        assert.equal(await p.textContent(portrait+' .allyGain'),whole)
        assert.ok((await p.getAttribute(portrait,'aria-description')).includes(description(whole)))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/song-queue-'+slot+'-'+width+'.png'})
        await p.evaluate(()=>{
          game.player.silence=0
          ally.wounded=94
          ally.x=56
        })
        // At full health Tune still grants defense to the caster.
        await p.waitForFunction(tune=>tune?marks.length===1&&marks[0].text==='+230 DEF':!marks.length,slot)
        assert.equal(await p.getAttribute(portrait,'data-coverage'),null)
        assert.equal(await p.getAttribute(portrait,'aria-description'),null)
        await p.evaluate(()=>ally.x=53)
        await p.waitForFunction(value=>marks.length===1&&marks[0].text===value,field(text))
        await up()
        await p.evaluate(()=>step(1))
        await p.waitForFunction(()=>!marks.length)
        assert.equal(await p.getAttribute(portrait,'data-coverage'),null)
        assert.equal(await p.evaluate(()=>game.player.healing),slot?21.5:8)
        await p.waitForFunction(s=>parseFloat(document.querySelector(s).style.getPropertyValue('--ally-heal-fill'))>0,portrait)
      }
      // Play the receiving side in a fresh match. Draft Cai Yan in
      // the allied roaming slot before the models and clips are loaded.
      await p.route('**/heroes.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('  return pool\n}',
          '  return pool.sort((a,b)=>Number(b.id===184)-Number(a.id===184))\n}')
        await route.fulfill({response,body})
      })
      await p.reload()
      await press('#play')
      await press('.roster button:has-text("Hou Yi")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=90
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          Object.assign(this.player,{x:50,y:50,hp:900})
          window.ally=this.heroes.find(h=>h.team===this.player.team&&h.hero.id===184)
          Object.assign(ally,{x:53,y:50,magic:100,ranks:[1,1,1],mana:500})
          if(!this.cast(ally,0)||!this.cast(ally,2))throw Error('No songs')
          tick.call(this,1/30)
        }
      })
      await press('.confirm button')
      const badge='#buffs [data-effect=allySong]'
      await p.waitForSelector(badge)
      assert.match(await p.getAttribute(badge,'aria-label'),/Hymn ×5.*Tune ×9/)
      assert.equal(await p.getAttribute(badge,'data-timer'),'×14')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/song-ally-'+width+'.jpg'})
      await p.evaluate(()=>ally.x=54.5)
      await p.waitForFunction(s=>document.querySelector(s)?.textContent==='Tune ×9',badge)
      await p.evaluate(()=>ally.x=56)
      await p.waitForSelector(badge,{state:'detached'})
      // Bring another injured ally into both circles. Each Tune pulse
      // should move to the ally with the lower HP fraction.
      await p.evaluate(()=>{
        ally.x=53
        const other=game.heroes.find(h=>h.team===ally.team&&h!==ally&&h!==game.player)
        // Keep Arthur's own recovery outside the ten remaining pulses.
        Object.assign(other,{x:50,y:51,max:game.player.max,hp:game.player.hp-50,vanguardAt:95})
      })
      await p.waitForFunction(s=>document.querySelector(s)?.dataset.timer==='×9',badge)
      assert.match(await p.getAttribute(badge,'aria-label'),/Hymn ×5.*Tune ×4/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/song-split-'+width+'.jpg'})
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      const stats=await p.innerText('.pauseMenu dl')
      assert.match(stats,/Hymn on you ×5\s+400 HP expected/)
      assert.match(stats,/Tune on you ×4\s+540 HP expected/)
      assert.deepEqual(errors,[])
      console.log(width,height,'Hymn and Tune predictions, healing and remaining pulses passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
