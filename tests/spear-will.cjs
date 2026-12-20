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
      await p.evaluate(()=>{step(15);cast(2);step(29)})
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
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'Ying three forms, opposing player, concealment and consumption passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
