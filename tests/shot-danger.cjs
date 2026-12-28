const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,id,canvas] of [[1280,720,169,false],[740,320,112,false],[390,844,169,true],[320,568,112,true]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
        reducedMotion:canvas?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(12000)
      if(canvas)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(name,...args){
          return name.startsWith('webgl')?null:get.call(this,name,...args)
        }
      })
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      // Arthur faces the selected marksman in the opposing Farm Lane.
      await p.evaluate(id=>{window.rand=Math.random;Math.random=()=>id===169?.24:.39},id)
      await press('#play')
      await p.waitForSelector('.confirm button')
      await p.evaluate(async id=>{
        Math.random=window.rand
        const {Match}=await import('./game.js')
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=80
          this.bot=this.defend=this.playerActions=()=>{}
          this.wave=Infinity
          window.caster=this.heroes.find(h=>h.team===1&&h.hero.id===id)
          window.me=this.player
          window.ally=this.heroes[1]
          Object.assign(me,{x:50,y:50})
          Object.assign(caster,{x:30,y:50,hiddenUntil:100,ranks:[1,1,1]})
          window.step=n=>{for(let i=0;i<n;i++)tick.call(this,1/30)}
          if(!this.cast(caster,id===169?2:1,{x:1,y:0}))throw Error('Cast failed')
          window.shot=(id===169?this.sunArrows:this.rockets)[0]
          step(id===169?9:6)
        }
        const proto=CanvasRenderingContext2D.prototype,{clearRect,fillText,drawImage}=proto
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.warning={rims:0,strips:0}
          return clearRect.apply(this,args)
        }
        proto.fillText=function(text,x,y,...args){
          if(this.canvas.id==='overlay'&&/^(Cannon|Arrow)( splash)? · \d\.\d{1,2}s$/.test(text))
            Object.assign(warning,{text,x,y,half:this.measureText(text).width/2})
          return fillText.call(this,text,x,y,...args)
        }
        proto.drawImage=function(img,...args){
          if(window.warning&&this.canvas.id!=='mini'){
            if(img.src?.endsWith('map-aim-red.png'))warning.strips++
            if(img.src?.endsWith('danger-rim.png'))warning.rims++
          }
          return drawImage.call(this,img,...args)
        }
      },id)
      await press('.confirm button')
      await p.waitForFunction(()=>window.shot&&!shot.drawing&&window.warning)
      const clear=()=>p.waitForFunction(()=>!warning.text&&!warning.strips&&!warning.rims)
      const check=async splash=>{
        const title=(id===169?'Arrow':'Cannon')+(splash?' splash':'')
        await p.waitForFunction(({title,splash})=>warning.text?.startsWith(title+' · ')&&
          warning.strips>0&&!!warning.rims===splash,{title,splash})
        const {x,y,half}=await p.evaluate(()=>warning)
        assert.ok(x>=half&&x<=width-half&&y>12&&y<=height-7)
        if(process.env.CAPTURE)await p.screenshot({path:'.work/incoming-'+width+'-'+(splash?'splash':'direct')+'.jpg'})
      }
      await clear()
      assert.ok(await p.evaluate(()=>game.concealed(caster,0)))
      await p.evaluate(()=>{for(let i=0;i<25&&shot.x<40;i++)step(1)})
      await check(false)
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(3)')
      await press('[name=shotWarnings]')
      await press('#resume')
      await clear()
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hok.preferences')).shotWarnings),false)
      await p.evaluate(()=>game.settings.shotWarnings=true)
      await check(false)
      // The fixture freezes Match.tick. Ally movement normally advances
      // the simulation before the HUD samples the next interception.
      // A recall due before contact leaves the shot heading for us.
      // An immunity ending on the impact tick restores that cover.
      await p.evaluate(()=>{
        window.warning={}
        Object.assign(ally,{x:46.45,y:50,recall:game.time+.1})
        step(1)
      })
      await check(false)
      assert.ok(await p.evaluate(()=>ally.recall>game.time&&game.concealed(caster,0)))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/recall-danger-'+width+'.jpg'})
      await p.evaluate(()=>{
        Object.assign(ally,{recall:0,invulnerable:Math.round(game.time*30+3)/30})
        step(1)
      })
      await clear()
      assert.ok(await p.evaluate(()=>ally.invulnerable>game.time&&shot.x<ally.x))
      await p.evaluate(()=>{ally.invulnerable=0})
      await p.evaluate(id=>{me.y=52;ally.x=id===169?49:51.5},id)
      await check(true)
      await p.evaluate(()=>me.y=54)
      await clear()
      await p.evaluate(()=>{window.hp=me.hp;step(40)})
      await clear()
      assert.ok(await p.evaluate(()=>ally.hp<ally.max&&me.hp===hp&&!game.rockets.length&&!game.sunArrows.length))
      assert.deepEqual(errors,[])
      console.log(id,width,height,'direct, splash, Recall, immunity, fog, settings and sidestep passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
