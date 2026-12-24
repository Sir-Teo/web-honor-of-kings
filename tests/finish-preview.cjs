const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const common of ['execute','smite'])for(const [width,height,canvas] of [[844,390,false],[320,568,true],[390,844,false],[1280,720,false]]){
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
      await press('[name=holdSkillInfo]')
      await press('.settings .gold')
      await press('#play')
      await press('.roster button:has-text("Wuyan")')
      await press('#commonPick')
      await press('[data-common="'+common+'"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {purchase,indexOf}=await import('./equipment.js')
        const atlas=await fetch('assets/bars.json').then(r=>r.json())
        const [sx,sy]=atlas.Battle_redHp_deductionHigh
        // Hold the clock still while health, visibility and defenses change.
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=60
          const u=this.player
          Object.assign(u,{x:50,y:50,level:15,boots:1423})
          if(u.common==='smite'){
            u.level=1
            if(!purchase(u,indexOf(1511)))throw Error('No Hunting Knife')
          }
          window.v=Object.assign(this.heroes[5],{x:54,y:50,max:2000,hp:500,shield:0,veil:800})
          window.other=this.heroes[6]
        }
        const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect,fill=proto.fillText,draw=proto.drawImage
        window.marks=[]
        window.shading=[]
        proto.clearRect=function(...args){
          if(this.canvas.id==='overlay'){window.marks=[];window.shading=[]}
          return clear.apply(this,args)
        }
        proto.fillText=function(text,x,y,...args){
          if(this.canvas.id==='overlay'&&this.textBaseline==='middle'&&
             /^(KO|KO possible|Shielded|Destiny|Revive|\d+ HP left|Reflect · .+)$/.test(text))
            marks.push({text,x,y,w:this.measureText(text).width+10})
          return fill.call(this,text,x,y,...args)
        }
        proto.drawImage=function(img,...args){
          if(this.canvas.id==='overlay'&&img.src?.endsWith('/bars.png')&&args[0]===sx&&args[1]===sy)
            shading.push(args[6])
          return draw.call(this,img,...args)
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.game?.player)
      const button=p.locator('#common')
      const {down,up}=await skillGesture(p,button,hasTouch)
      const expectMark=async text=>{
        await p.waitForFunction(text=>marks.length===1&&marks[0].text===text&&shading.length===1,text)
        const m=await p.evaluate(()=>marks[0])
        assert.ok(m.x>m.w/2&&m.x<width-m.w/2&&m.y>9&&m.y<height-9)
        const detail=await button.getAttribute('aria-description')
        assert.ok(detail.includes(text==='KO'?'Lethal':text),detail)
        assert.equal(await button.evaluate(b=>b.classList.contains('empowered')),text==='KO')
      }
      await down()
      await expectMark(common==='execute'?'260 HP left':'300 HP left')
      await p.evaluate(()=>{
        window.saved=game.player.hp
        game.player.hp=35
        Object.assign(v,{hp:160,iceArmor:true,counterUntil:63})
      })
      const reflect=async text=>{
        await p.waitForFunction(text=>marks.length===2&&marks.some(m=>m.text===text)&&
          document.querySelector('#common.reflect'),text)
        const detail=await button.getAttribute('aria-description')
        assert.ok(detail.includes(text),detail)
        assert.equal(await button.evaluate(b=>b.classList.contains('empowered')),false)
        const [a,b]=await p.evaluate(()=>marks)
        assert.ok(Math.abs(a.y-b.y)>15||Math.abs(a.x-b.x)>(a.w+b.w)/2)
      }
      await reflect('Reflect · KO risk')
      assert.match(await button.getAttribute('aria-description'),/KO possible · Ice Armor/)
      assert.equal(await p.evaluate(()=>shading.length),common==='execute'?1:0)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/reflect-'+common+width+'.jpg'})
      await p.evaluate(()=>v.iceReady=80)
      await reflect('Reflect · Self KO')
      await p.evaluate(()=>game.settings.shotWarnings=false)
      await expectMark('KO')
      await p.evaluate(()=>{game.settings.shotWarnings=true;v.hiddenUntil=70})
      await p.waitForFunction(()=>!marks.length&&!document.querySelector('#common.reflect'))
      assert.ok(!(await button.getAttribute('aria-description'))?.includes('Reflect'))
      await p.evaluate(()=>{
        game.player.hp=saved
        Object.assign(v,{hp:100,shield:500,shieldUntil:66,hiddenUntil:0,counterUntil:0,iceArmor:false})
      })
      await expectMark('Shielded')
      await p.evaluate(()=>{v.shield=0;v.weapons=new Set([1127]);v.defenseItems=new Set([1337])})
      await expectMark('Destiny')
      await p.evaluate(()=>v.curtainReady=100)
      await expectMark('Revive')
      await p.evaluate(()=>v.hiddenUntil=100)
      await p.waitForFunction(()=>marks.length===0&&shading.length===0)
      assert.ok(!(await button.getAttribute('aria-description'))?.includes('Revive'))
      await p.evaluate(()=>{v.hiddenUntil=0;v.revives=2})
      await expectMark('KO')
      if(common==='execute'){
        assert.match(await button.getAttribute('aria-description'),/4\.8s on kill/)
        await p.evaluate(()=>Object.assign(other,{x:46,y:50,hp:100,max:2000,shield:0}))
        await p.waitForFunction(()=>marks.length===2&&marks.every(m=>m.text==='KO')&&shading.length===2)
        assert.match(await button.getAttribute('aria-description'),/2 heroes/)
        await p.evaluate(()=>other.hp=500)
        await p.waitForFunction(()=>marks.some(m=>m.text.endsWith(' HP left')))
      }
      if(process.env.CAPTURE)await p.screenshot({path:'.work/finish-'+common+width+'.jpg'})
      await up()
      await p.waitForFunction(()=>!v.hp&&marks.length===0&&shading.length===0)
      if(common==='execute')assert.equal(await p.evaluate(()=>+game.player.commonDuration.toFixed(2)),4.8)
      assert.ok(!(await button.getAttribute('aria-description'))?.includes('Lethal'))
      assert.deepEqual(errors,[])
      console.log(common,width,height,'aim, absorb, protection, fog and finish passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
