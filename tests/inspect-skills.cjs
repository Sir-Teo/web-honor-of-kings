const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function main(){
  const browser=await launch()
  try{
    for(const [width,height,hero] of [[1280,720,'Wukong'],[640,320,'Wang Zhaojun'],[320,568,'Gao Changgong']]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(9000)
      const key=k=>p.keyboard.press(k)
      const hidden=()=>p.waitForSelector('#skillTip',{state:'hidden'})
      const inspect=async control=>{
        await p.waitForSelector(control+'[aria-describedby=skillTip]')
        const el=p.locator('#skillTip')
        const box=await el.boundingBox()
        assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height,
          JSON.stringify({hero,control,box}))
        assert.equal(await p.locator('[aria-describedby=skillTip]').count(),1)
        const text=await el.innerText()
        assert.doesNotMatch(text,/undefined|NaN|Infinity/)
        return text
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.tap('#play')
      await p.tap('.roster button:has-text("'+hero+'")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){
          if(!window.game){
            window.game=this
            this.settings.auto=false
            this.wave=Infinity
            this.bot=this.defend=()=>{}
            Object.assign(this.player,{x:50,y:50,level:5,ranks:[2,1,1],points:1})
          }
          tick.call(this,dt)
        }
      })
      await p.tap('.confirm button')
      await p.waitForSelector('#score b')
      await p.mouse.move(width/2,height/2)
      await p.waitForSelector('.desktop #attack')
      await p.hover('#attack')
      const passive=await inspect('#attack')
      assert.match(passive,/Passive .*Space.*F4/s)
      assert.match(await p.getAttribute('#skillTip img','src'),/-passive.png$/)
      await p.mouse.move(width/2,height/2)
      await hidden()
      await p.hover('.spell.s0')
      const hovered=await inspect('.spell.s0')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/inspect-tags-'+width+'.jpg'})
      await key('F4')
      await p.mouse.move(width/2,height/2)
      await p.waitForFunction(()=>document.querySelector('#skillTip').innerText.includes('Browse skills'))
      assert.ok((await inspect('.spell.s0')).startsWith(hovered))
      await key('F4')
      await hidden()
      await p.keyboard.down('d')
      await p.waitForFunction(()=>game.input.move.x===1)
      const now=await p.evaluate(()=>game.time)
      await key('F4')
      assert.match(await inspect('#attack'),/Browse skills/)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/inspect-'+width+'.jpg'})
      for(const s of ['.spell.s0','.spell.s1','.spell.s2',...(hero==='Gao Changgong'?['#shadow']:[]),'#common','#recovery','#recall','#attack']){
        await key('ArrowRight')
        const tip=await inspect(s)
        assert.match(tip,/Esc Close/)
        if(hero==='Wang Zhaojun'&&s.startsWith('.spell'))
          assert.ok(tip.includes('After '+[.3,1.2,.7][Number(s.at(-1))]+'s'),tip)
      }
      await key('ArrowLeft')
      await inspect('#recall')
      await key('Escape')
      await hidden()
      assert.ok(await p.evaluate(t=>game.time>t&&game.input.move.x===1&&!game.input.aiming&&
        game.player.points===1&&game.player.cd.every(v=>!v),now))
      await p.keyboard.up('d')
      assert.ok(await p.isHidden('dialog'))
      await key('F3')
      await p.waitForSelector('#effectInfo')
      await key('F4')
      await inspect('#attack')
      assert.ok(await p.isHidden('#effectInfo'))
      await key('F3')
      await hidden()
      await key('Escape')
      await key('F4')
      await inspect('#attack')
      await p.keyboard.down('q')
      await hidden()
      await p.waitForFunction(()=>game.input.aiming)
      await key('Escape')
      await p.keyboard.up('q')
      await key('F4')
      await inspect('#attack')
      await p.touchscreen.tap(Math.floor(width/2),Math.floor(height/2))
      await hidden()
      await p.waitForSelector('#stick:visible')
      assert.equal(await p.locator('[aria-describedby=skillTip]').count(),0)
      assert.deepEqual(errors,[])
      console.log(width,height,hero,'hover, keyboard browsing, casting and touch OK')
      await p.close()
    }
    const page=await browser.newPage()
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    for(const [width,height] of [[568,320],[740,320],[320,568],[820,420],[1280,720]]){
      await page.setViewportSize({width,height})
      for(const touch of [false,true])assert.deepEqual(await page.evaluate(checkTooltips,touch),[])
    }
    // Short portrait phones and tablets have less room between the
    // minimap and the controls than the desktop keyboard dock.
    for(const [width,height] of [[320,480],[360,640],[390,844],[600,800]]){
      await page.setViewportSize({width,height})
      assert.deepEqual(await page.evaluate(checkTooltips,true),[])
    }
    console.log('All heroes fit five shared and four additional touch viewport sizes')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

// Exercise every text length at small sizes, including the extra upgrade row.
async function checkTooltips(touch){
  const {heroes}=await import('./heroes.js')
  const {Match}=await import('./game.js')
  const {combatMarkup}=await import('./touch-layout.js')
  const {skillTip}=await import('./skill-tip.js')
  const main=document.querySelector('main')
  main.className=touch?'battle':'battle desktop'
  await document.fonts.ready
  const failures=[]
  for(const h of heroes){
    const g=new Match(h,{arcana:{},advanced:true}),u=g.player
    Object.assign(u,{level:8,ranks:[3,2,1],points:2})
    main.innerHTML='<div id="battleControls"><div id="dock">'+combatMarkup(h,u.common,true)+'</div></div>'
    const $=s=>main.querySelector(s)
    const casts=[...main.querySelectorAll('.spell'),$('#common')]
    casts.forEach((b,i)=>b.setAttribute('aria-keyshortcuts','QERG'[i]))
    const upgrades=[...main.querySelectorAll('.upgrade')]
    for(const b of upgrades)b.hidden=false
    const tip=skillTip(g,$('#dock'),casts,upgrades,$('#shadow'),$('#attack'))
    const slots=['passive',0,1,2,...(h.id===153?['shadow']:[]),3,'recovery','recall']
    for(const slot of slots){
      const start=performance.now()
      if(touch){
        tip.hold(slot,start)
        if(tip.held(start+999)||!tip.held(start+1000)||!$('#skillTip').hidden)
          failures.push([h.name,slot,'one-second hold between frames'])
      }
      else tip.key(slot==='passive'?'f4':'arrowright')
      tip.update(performance.now()+1300,true)
      if(touch){
        const move=ms=>tip.blocksAim({type:'pointermove',timeStamp:start+ms})
        if(!move(-1)||move(999)||!move(1000)||!tip.blocksAim({type:'pointerup',timeStamp:start+999}))
          failures.push([h.name,slot,'inspection after a delayed draw'])
      }
      const el=$('#skillTip'),r=el.getBoundingClientRect()
      if(touch&&innerWidth<innerHeight){
        for(const key of ['#recall','#recovery','#common']){
          const row=$(key).getBoundingClientRect()
          if(r.bottom>row.top-6)failures.push([h.name,slot,key,r.bottom,row.top])
        }
      }
      const tags=el.querySelectorAll('.skillTags em')
      if(slot!=='passive'&&(!tags.length||tags.length>3))failures.push([h.name,slot,'effect tags'])
      if(!getComputedStyle(el).borderImageSource.includes('skill-panel.png')||
        tags.length&&!getComputedStyle(tags[0]).borderImageSource.includes('skill-tag.png'))
        failures.push([h.name,slot,'missing battle atlas art'])
      if(!r.width||r.x<0||r.y<0||r.right>innerWidth+.1||r.bottom>innerHeight+.1||el.scrollWidth>el.clientWidth+1)
        failures.push([h.name,$('#skillTip b').textContent,r.x,r.y,r.right,r.bottom])
    }
  }
  return failures
}
