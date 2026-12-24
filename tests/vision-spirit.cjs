const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const assert=require('node:assert/strict')
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,index,flat] of [[1280,720,0,false],[844,390,1,false],[390,844,0,true]]){
      const hasTouch=width<1280
      const p=await browser.newPage({viewport:{width,height},hasTouch,reducedMotion:'no-preference'})
      p.setDefaultTimeout(11000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(!hasTouch)await p.addInitScript(()=>localStorage.setItem('hok.preferences',JSON.stringify({quality:'high'})))
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/field.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('for(const drop of game.dew){',`
          window.at=t
          window.pose=spirit=>{
            const b=models.get(spirit)
            return b?.visible&&(!flat||flat.actors.drawn.has(spirit))?b.last:null
          }
          for(const drop of game.dew){`)
        await route.fulfill({response,body})
      })
      const finger=hasTouch&&await sendTouch(p)
      const press=sel=>hasTouch?p.tap(sel):p.click(sel)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async index=>{
        const {Match}=await import('./game.js')
        const {tickSpirits}=await import('./vision-spirit.js')
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillText
        window.labels={}
        proto.fillText=function(text,x,y,...args){
          if(this.canvas.id==='overlay'&&['Visible','Driving away'].includes(text)){
            labels[text]=this.getTransform().transformPoint({x,y}).y
          }
          return fill.call(this,text,x,y,...args)
        }
        window.marks={}
        proto.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img instanceof HTMLCanvasElement&&img.width===96&&img.height===64){
            const data=img.getContext('2d').getImageData(0,0,img.width,img.height).data
            marks.eye=data.reduce((sum,c,i)=>sum+(i%4===3?c:0),0)
          }
          if(img.src?.match(/map-(spirit|watch)-/)){
            const key=this.canvas.id+'-'+img.src.split('/map-').pop().split('.')[0]
            marks[key]=[args[0]+args[2]/2,args[1]+args[3]/2]
          }
          return draw.call(this,img,...args)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          window.advance=t=>{window.marks={};this.time=t;tickSpirits(this)}
          window.s=this.spirits[index]
          window.red=this.spirits[index+2]
          window.hero=this.player
          window.travel=p=>Object.assign(hero,{x:p.x,y:p.y})
          for(const d of this.defenses)if(!d.team&&d.lane===s.lane&&d.tier>=2)d.hp=0
          travel(index?{x:s.x-4,y:s.y-2}:{x:s.x+3,y:s.y-2})
          advance(380)
        }
      },index)
      await press('.confirm button')
      const capture=async label=>{
        await p.waitForFunction(()=>document.querySelector('#score time')?.textContent===
          [Math.floor(game.time/60),Math.floor(game.time%60)].map(n=>String(n).padStart(2,'0')).join(':'))
        if(process.env.CAPTURE)await p.screenshot({path:'.work/spirit-'+label+width+'.jpg'})
      }
      await p.waitForFunction(()=>window.game&&window.pose&&pose(s)==='Rise')
      await p.evaluate(()=>advance(382))
      await p.waitForFunction(()=>at===382&&pose(s)==='Rise_idle'&&marks['mini-watch-blue']&&marks['overlay-watch-blue'])
      if(!hasTouch){
        const hit=await p.evaluate(()=>marks['overlay-watch-blue'])
        await p.mouse.move(...hit)
        await p.waitForFunction(()=>game.input.spiritHover===s)
        await capture('ready')
        await p.mouse.click(...hit,{button:'right'})
        assert.deepEqual(await p.evaluate(()=>game.input.order.goal),await p.evaluate(()=>s.trigger))
        await p.keyboard.press('x')
        const b=await p.locator('#mini').boundingBox()
        const [x,y]=await p.evaluate(()=>marks['mini-watch-blue'])
        await p.mouse.click(b.x+b.width*x/240,b.y+b.height*y/240,{button:'right'})
        assert.deepEqual(await p.evaluate(()=>game.input.order.goal),await p.evaluate(()=>s.trigger))
        await p.keyboard.press('x')
      }else{
        await capture('ready')
        const hit=await p.evaluate(()=>marks['overlay-watch-blue'])
        const [x,y]=hit
        await finger('touchStart',{id:1,x,y})
        await finger('touchCancel')
        assert.ok(!await p.evaluate(()=>game.input.order))
        await finger('touchStart',{id:2,x,y})
        await finger('touchMove',{id:2,x:x+42,y:y+24})
        await finger('touchMove',{id:2,x,y})
        await finger('touchEnd')
        assert.ok(!await p.evaluate(()=>game.input.order))
        await p.waitForFunction(()=>!game.input.camera)
        await p.touchscreen.tap(...hit)
        assert.deepEqual(await p.evaluate(()=>game.input.order?.goal),await p.evaluate(()=>s.trigger))
        await p.evaluate(()=>game.input.order=null)
      }
      await p.evaluate(()=>{travel(s.trigger);advance(383);advance(385)})
      await p.waitForFunction(()=>at===385&&pose(s)==='Run'&&marks['mini-spirit-blue'])
      await capture('run')
      await p.evaluate(()=>{advance(388.1);travel({x:s.x-3,y:s.y+4})})
      await p.waitForFunction(()=>at===388.1&&pose(s)==='Idle3'&&marks.eye>1000)
      const opening=await p.evaluate(()=>marks.eye)
      await p.evaluate(()=>advance(389))
      await p.waitForFunction(()=>at===389&&pose(s)==='Idle3'&&marks.eye>1000)
      assert.ok(await p.evaluate(()=>marks.eye)>opening*3)
      await capture('watch')
      await press('#score')
      await press('[data-panel="2"]')
      const badge=p.locator('.structure-report .visionSpirit')
      await badge.scrollIntoViewIfNeeded()
      assert.match(await badge.innerText(),/Watching · 54s/)
      assert.ok(await badge.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      await capture('report')
      await press('#resume')
      await p.evaluate(()=>advance(443.1))
      await p.waitForFunction(()=>at===443.1&&pose(s)==='Rise_Out')
      assert.equal(await p.evaluate(()=>marks['mini-spirit-blue']),undefined)
      await p.evaluate(()=>{
        red.tower.hp=0
        Object.assign(game.heroes[5],red.trigger)
        advance(445);advance(451)
        travel(red.path[1])
        game.scout(hero,red,8,5)
      })
      await p.waitForFunction(()=>at===451)
      assert.equal(await p.evaluate(()=>pose(red)||marks['mini-spirit-red']),undefined)
      await p.evaluate(()=>{travel(red);advance(452);advance(452.75)})
      await p.waitForFunction(()=>at===452.75&&pose(red)==='Idle3'&&marks['mini-spirit-red'])
      await capture('contact')
      assert.ok(await p.evaluate(()=>labels['Driving away']-labels.Visible>35))
      if(hasTouch){
        const hit=await p.evaluate(()=>marks['overlay-spirit-red'])
        await finger('touchStart',{id:3,x:hit[0],y:hit[1]})
        await p.evaluate(()=>travel(red.path[1]))
        await finger('touchEnd')
        assert.ok(!await p.evaluate(()=>game.input.order))
        await p.evaluate(()=>travel(red))
        await p.waitForFunction(()=>pose(red)==='Idle3')
        await p.touchscreen.tap(...hit)
        assert.deepEqual(await p.evaluate(()=>game.input.order?.goal),await p.evaluate(()=>({x:red.x,y:red.y})))
      }
      const gold=await p.evaluate(()=>hero.gold)
      await p.evaluate(()=>advance(453.5))
      await p.waitForFunction(()=>at===453.5&&pose(red)==='Dead')
      assert.equal(await p.evaluate(()=>hero.gold),gold+1)
      await p.evaluate(()=>advance(457))
      await p.waitForFunction(()=>at===457&&!pose(red))
      await p.emulateMedia({reducedMotion:'reduce'})
      await p.evaluate(()=>{travel(s.spawn);hero.x+=3;advance(503)})
      await p.waitForFunction(()=>at===503&&pose(s)==='Rise_idle')
      await p.evaluate(()=>{travel(s.trigger);advance(504);advance(510);travel({x:s.x-3,y:s.y+4})})
      await p.waitForFunction(()=>at===510&&marks.eye>1000)
      const still=await p.evaluate(()=>marks.eye)
      assert.ok(still>opening*3)
      await p.evaluate(()=>advance(511))
      await p.waitForFunction(()=>at===511&&marks.eye)
      assert.equal(await p.evaluate(()=>marks.eye),still)
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL','Vision Spirit activation, fog, travel, contact, removal and return OK')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
