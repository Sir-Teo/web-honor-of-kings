const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launchChrome()
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[320,568,true],[740,320,true],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.setDefaultTimeout(9000)
      const press=s=>hasTouch?p.tap(s):p.click(s)
      const choose=async(mode,names)=>{
        await p.selectOption('[name=cameraElevation]',mode)
        await p.selectOption('[name=heroNames]',names)
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await choose('close','enemy')
      await press('.settings .gold')
      await p.reload()
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        window.labels=new Set()
        const draw=CanvasRenderingContext2D.prototype.strokeText
        CanvasRenderingContext2D.prototype.strokeText=function(text,...args){
          if(this.canvas.id==='overlay'){
            labels.add(text)
            const point=new DOMPoint(args[0],args[1]).matrixTransform(this.getTransform())
            window.nameY??={}
            nameY[text]=point.y*this.canvas.clientHeight/this.canvas.height
          }
          return draw.call(this,text,...args)
        }
        Match.prototype.tick=function(dt){
          if(!this.time){
            window.game=this
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            // Arthur opens with Whirling Strike. Unlock his aimed Q for the zoom check.
            Object.assign(this.player,{x:50,y:50,level:2,ranks:[1,1,0]})
            Object.assign(this.heroes[5],{x:55,y:50})
            Object.assign(this.heroes[6],{x:53,y:47,hiddenUntil:600})
            this.notice('Fight in Mid Lane')
            this.until=30
          }
          tick.call(this,dt)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.audioView&&labels.has(game.heroes[5].hero.name))
      const projection=async m=>p.waitForFunction(({width,height,m})=>{
        const scale=width<height?Math.max(width/23,height/46):Math.max(width/45,height/27)
        return Math.abs(game.audioView.halfWidth-width/2/scale/m)<.001
      },{width,height,m})
      await projection(1.2)
      assert.ok(await p.evaluate(()=>!labels.has(game.player.hero.name)&&!labels.has(game.heroes[6].hero.name)))
      if(!hasTouch){
        await p.mouse.move(782,360)
        await p.keyboard.down('q')
        await p.waitForFunction(()=>Math.abs(game.input.preview?.distance-5/1.2)<.04)
        await p.mouse.wheel(0,-600)
        await projection(1.6)
        await p.keyboard.press('Escape')
        await p.keyboard.up('q')
        await p.mouse.move(640,410)
      }
      const configure=async(mode,names)=>{
        await press('#pause')
        await press('.pauseMenu nav button:nth-child(3)')
        await choose(mode,names)
        await p.evaluate(()=>labels.clear())
        await press('#resume')
      }
      await configure('standard','all')
      await projection(1)
      await p.waitForFunction(()=>labels.has(game.player.hero.name)&&labels.has(game.heroes[5].hero.name))
      assert.ok(await p.evaluate(()=>!labels.has(game.heroes[6].hero.name)))
      await p.waitForFunction(()=>document.querySelector('#status').offsetHeight>0)
      assert.ok(await p.evaluate(()=>{
        const box=document.querySelector('#status').getBoundingClientRect()
        return [game.player,game.heroes[5]].every(u=>{
          const y=nameY[u.hero.name]
          return y<box.top||y-15>box.bottom
        })
      }))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/labels'+width+'.jpg'})
      await configure('close','off')
      await projection(1.2)
      await p.waitForTimeout(120)
      assert.ok(await p.evaluate(()=>!labels.has(game.player.hero.name)&&!labels.has(game.heroes[5].hero.name)))
      if(hasTouch){
        await p.setViewportSize({width:height,height:width})
        await p.waitForFunction(([w,h])=>{
          const scale=w<h?Math.max(w/23,h/46):Math.max(w/45,h/27)
          return Math.abs(game.audioView.halfWidth-w/2/scale/1.2)<.001
        },[height,width])
      }
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,height,'Saved close-up, visible hero names and live camera changes OK')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
