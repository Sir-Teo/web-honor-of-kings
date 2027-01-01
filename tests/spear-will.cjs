const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,quality,flat] of [[1280,720,'high',false],[740,320,'eco',false],[390,844,'standard',true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1000,reducedMotion:flat?'reduce':'no-preference'})
      const errors=[]
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=s=>width<1000?p.tap(s):p.click(s)
      await p.addInitScript(({quality,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality,heroNames:'all'}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,clear=proto.clearRect
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.icons=[]
          return clear.apply(this,args)
        }
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/spear-will.png')&&this.canvas.id==='overlay'){
            const [sx,sy,,,x,y,w,h]=args
            icons.push({form:1+sx/128+2*sy/128,x,y,w,h})
          }
          return draw.call(this,image,...args)
        }
      },{quality,flat})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('.roster button:has-text("Ying")')
      if(width<1000){
        await press('.skills .passive')
        await press('#skillDetails')
      }else{
        await p.keyboard.press('p')
        await p.keyboard.press('d')
      }
      const names=['1 stack · Peacemaker','2 stacks · Devastation','3 stacks · Wildfire']
      const inspect=async selector=>{
        const list=p.locator(selector+' .spearGuide')
        await list.waitFor()
        await list.locator('li span').first().evaluate(async el=>{
          const image=new Image()
          image.src=JSON.parse(getComputedStyle(el).backgroundImage.slice(4,-1))
          await image.decode()
          if(image.width!==256||image.height!==256)throw Error('Unexpected icon sheet')
        })
        assert.deepEqual(await list.locator('strong').allTextContents(),names)
        assert.deepEqual(await list.locator('li span').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).backgroundPosition)),['0% 0%','100% 0%','0% 100%'])
        assert.ok(await list.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
        if(process.env.BOW_CAPTURE)await p.screenshot({path:process.env.BOW_CAPTURE+'guide-'+width+selector+'.jpg'})
      }
      await inspect('.rankScroll')
      const entries=()=>p.locator('.spearLevels tbody td').allTextContents()
      const arcana=await entries()
      assert.equal(arcana.length,12)
      const table=p.locator('.spearLevels')
      assert.ok(await table.evaluate(el=>el.scrollWidth<=el.parentElement.clientWidth+1))
      assert.match(await table.innerText(),/Final heal/)
      assert.ok(arcana.every(x=>Number(x)>0))
      await press('.skillPreview label')
      assert.notDeepEqual(await entries(),arcana)
      await press('.skillPreview header button')
      await press('#practice')
      await press('.opponents [value="538"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.step=n=>{for(let j=0;j<n;j++)tick.call(game,1/30)}
          const [u,e]=this.heroes
          Object.assign(u,{x:50,y:50,ranks:[1,1,1]})
          Object.assign(e,{x:53,y:50,hp:20000,max:20000})
          window.cast=i=>{
            if(!game.cast(u,i,{x:1,y:0}))throw Error('failed '+i)
          }
          cast(0)
          step(7)
        }
      })
      await press('.practicePicker .gold')
      const check=async forms=>{
        await p.waitForFunction(forms=>window.icons&&icons.map(i=>i.form).sort().join()===forms,forms.join())
        for(const {x,y,w,h} of await p.evaluate(()=>icons))
          assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height&&w>=20&&h===w,JSON.stringify({x,y,w,h}))
        if(process.env.BOW_CAPTURE&&forms.length)
          await p.screenshot({path:process.env.BOW_CAPTURE+'will-'+width+'-'+forms.join('')+'.jpg'})
      }
      await check([1])
      await p.evaluate(()=>{step(18);cast(1);step(10)})
      await check([2])
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      const active=p.locator('.skillRows .spearGuide [aria-current]')
      await active.scrollIntoViewIfNeeded()
      await inspect('.skillRows')
      assert.match(await active.innerText(),/Devastation.*Ready[\s\S]*HP at current health.*slows 50% for 0\.5s/)
      await press('#resume')
      await p.evaluate(()=>{step(15);cast(2);step(43)})
      await check([3])
      await p.evaluate(()=>{
        const [u,e]=game.heroes
        Object.assign(u,{x:50,y:50})
        Object.assign(e,{x:53,y:50,stacks:1,willUntil:game.time+4})
      })
      await check([1,3])
      await p.evaluate(()=>Object.assign(game.heroes[1],{x:43,y:43,exposed:0}))
      await check([3])
      await p.evaluate(()=>{
        const target=game.heroes[1]
        Object.assign(target,{x:53,y:50,stacks:0})
        if(!game.canFocus(target))throw Error('Wildfire needs a visible target')
        game.attack(game.player,target)
        step(2)
        if(game.player.action!=='Spell6')throw Error('Expected Wildfire')
      })
      await check([])
      await press('#pause')
      await press('.pauseMenu nav button:has-text("Skills")')
      await p.locator('.skillRows .spearGuide').waitFor()
      assert.equal(await active.count(),0)
      await press('#resume')
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'Ying three forms, opposing player, concealment and consumption passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
