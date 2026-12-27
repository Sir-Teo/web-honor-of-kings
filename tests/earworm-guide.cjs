const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,canvas] of [[844,390,false],[320,568,true],[390,844,false],[1280,720,false]]){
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
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#settings')
      await press('[aria-controls=optionsSkills]')
      assert.equal(await p.isChecked('[name=groupAim]'),false)
      await press('[name=groupAim]')
      await press('[name=holdSkillInfo]')
      await press('.settings .gold')
      await p.reload()
      await press('#play')
      await press('.roster button:has-text("Cai Yan")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=50
          this.bot=this.defend=()=>{}
          this.wave=Infinity
          this.settings.target='absolute'
          Object.assign(this.player,{x:41,y:50,ranks:[1,1,1],level:4})
          window.a=Object.assign(this.heroes[5],{x:51,y:50,hp:6000,max:10000,exposed:100})
          window.b=Object.assign(this.heroes[6],{x:48,y:54,hp:9000,max:10000,exposed:100})
          for(const x of [44,45])this.add(1,'minion',{x,y:50},6000,0,0).skin='warrior1'
          window.front=this.units.find(e=>e.kind==='minion'&&e.x===44)
          window.contacts=[]
          const effect=this.effect.bind(this)
          this.effect=(kind,u,...args)=>{
            if(kind==='earworm')contacts.push(u===a?'a':u===b?'b':'creep')
            return effect(kind,u,...args)
          }
          window.advance=()=>{for(let i=0;i<54;i++)tick.call(this,1/30)}
        }
        const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText
        window.pills=[]
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay')window.pills=[]
          return clear.apply(this,args)
        }
        proto.fillText=function(text,x,y,...args){
          if(this.canvas.id==='overlay'&&this.textBaseline==='middle'&&
            (this.fillStyle==='#ffda72'||this.fillStyle==='#97ffea')&&/^[1-6](·[1-6])?( · (KO|Immune))?$/.test(text))
            pills.push({text,x,y,width:this.measureText(text).width+10})
          return fill.call(this,text,x,y,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.player)
      assert.ok(await p.evaluate(()=>game.settings.groupAim))
      const {down,move,up}=await skillGesture(p,p.locator('.spell.s1'),hasTouch)
      const aimed=()=>p.waitForFunction(()=>game.input.autoAim&&game.input.preview?.y>.4&&
        pills.some(m=>m.text==='1·3')&&pills.some(m=>m.text==='2·4'))
      await down()
      await aimed()
      await p.waitForTimeout(220)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/note-guide-'+width+'.jpg'})
      const markers=await p.evaluate(()=>pills)
      const controls=await p.evaluate(()=>[...document.querySelectorAll('#portraits button,#combat button,#stick,#mini')].map(el=>el.getBoundingClientRect().toJSON()).filter(b=>b.width))
      for(const [i,m] of markers.entries()){
        assert.ok(!controls.some(b=>m.x-m.width/2<b.right&&m.x+m.width/2>b.left&&m.y-9<b.bottom&&m.y+9>b.top))
        assert.ok(m.x>=m.width/2&&m.x<=width-m.width/2&&m.y>9&&m.y<height-9)
        for(const n of markers.slice(0,i))assert.ok(Math.abs(n.x-m.x)>=(n.width+m.width)/2||Math.abs(m.y-n.y)>=18)
      }
      await p.evaluate(()=>b.hiddenUntil=100)
      await p.waitForFunction(()=>game.input.preview?.y===0&&pills.some(m=>m.text==='1·3')&&pills.length===3)
      await p.evaluate(()=>front.hp=1)
      await p.waitForFunction(()=>pills.some(m=>m.text==='1 · KO'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/note-ko-'+width+'.jpg'})
      await p.evaluate(()=>front.teleportGuards=1)
      await p.waitForFunction(()=>pills.some(m=>m.text==='1·3 · Immune'))
      assert.ok(await p.evaluate(()=>front.hp===1&&!game.notes.length))
      await p.evaluate(()=>{front.hp=6000;front.teleportGuards=0;b.hiddenUntil=0})
      await aimed()
      await move(-40)
      await p.waitForFunction(()=>game.input.preview?.x<-.9&&!pills.length)
      await move(0)
      await aimed()
      await up()
      await p.waitForFunction(()=>game.notes.length>0)
      assert.deepEqual(await p.evaluate(()=>{advance();return contacts}),['b','a'])
      await p.waitForFunction(()=>!pills.length)
      assert.deepEqual(errors,[])
      console.log(width,height,'Earworm sequence, visibility, manual aim and two hero impacts passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
