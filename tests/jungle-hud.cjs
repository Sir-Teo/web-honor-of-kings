const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,hasTouch] of [[1280,720,false],[390,844,true],[844,390,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      p.setDefaultTimeout(10000)
      const press=selector=>hasTouch?p.tap(selector):p.click(selector)
      if(width===390)await p.emulateMedia({reducedMotion:'reduce'})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('#commonPick')
      await press('[data-common="smite"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const bars=await fetch('assets/bars.json').then(r=>r.json())
        const proto=CanvasRenderingContext2D.prototype
        const draw=proto.drawImage,fill=proto.fillText,ellipse=proto.ellipse
        proto.ellipse=function(...args){
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')&&window.camp&&
             Math.abs(args[6]-args[5]-2*Math.acos(camp.sector.cos))<1e-6)window.sectorShown=true
          return ellipse.apply(this,args)
        }
        window.drawn=new Set()
        proto.drawImage=function(image,x,y,...rest){
          if(this.canvas.id==='overlay'&&image.src?.endsWith('/bars.png')){
            if(window.resetBox&&x===bars.Battle_bgHp[0]&&y===bars.Battle_bgHp[1]){
              const [,,dx,dy,w,h]=rest,m=this.getTransform(),b=window.resetBox
              const left=m.e+dx*m.a,top=m.f+dy*m.d
              window.checkedBars++
              if(left<b.right&&left+w*m.a>b.left&&top<b.bottom&&top+h*m.d>b.top)window.overlap=true
            }
            for(const [name,[sx,sy]] of Object.entries(bars))if(x===sx&&y===sy)drawn.add(name)
          }
          return draw.call(this,image,x,y,...rest)
        }
        proto.fillText=function(text,...rest){
          if(this.canvas.id==='overlay')drawn.add(text)
          if(text==='Near reset · 1350'){
            const [x,y]=rest,m=this.getTransform(),half=this.measureText(text).width/2
            window.checkedBars=0
            window.resetBox={left:m.e+(x-half)*m.a,right:m.e+(x+half)*m.a,top:m.f+(y-11)*m.d,bottom:m.f+(y+2)*m.d}
          }
          return fill.call(this,text,...rest)
        }
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=250
          window.camp=this.camps[0]
          this.golem(camp,0)
          Object.assign(this.player,{x:50,y:50,level:1})
          window.archer=this.add(1,'minion',{x:55,y:49},550,85,6)
          Object.assign(archer,{skin:'archer1',lane:1,speed:5})
          window.decoy=this.add(0,'minion',{x:54,y:51},500,65,2)
          Object.assign(decoy,{skin:'warrior0',lane:1,speed:5})
          Object.assign(this.heroes[5],{x:52,y:50})
          window.normalTarget=this.target(archer,8)
          this.attack(this.player,this.heroes[5])
          this.bot(archer,0)
          Object.assign(camp,{spawn:{x:39,y:50},x:47,y:50,hp:1350,aggro:this.player})
          camp.sector={...camp.sector,x:38.5,y:50,dx:1,dy:0}
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>drawn.has('Near reset · 1350')&&document.querySelector('#common.empowered'))
      assert.ok(await p.evaluate(()=>normalTarget===decoy&&archer.windup?.v===game.player))
      assert.ok(await p.evaluate(()=>window.checkedBars>=2&&!window.overlap))
      assert.ok(await p.evaluate(()=>window.sectorShown))
      const seen=()=>p.evaluate(()=>[...drawn])
      for(const key of ['Battle_MinionHatred','Battle_MonsterIcon','Battle_Monster_Escape','Excute_nl_bigmonster','nl_bigmonster_empty'])
        assert.ok((await seen()).includes(key),key)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/leash'+width+'.jpg'})
      await p.evaluate(()=>{
        drawn.clear()
        archer.hp=0
        game.player.x=51.1
        game.golem(camp,0)
      })
      await p.waitForFunction(()=>drawn.has('Resetting')&&!document.querySelector('#common.empowered'))
      for(const key of ['Battle_MinionHatred','Battle_MonsterIcon','Excute_nl_bigmonster'])
        assert.ok(!(await seen()).includes(key),key)
      await p.evaluate(()=>{
        drawn.clear()
        Object.assign(camp,camp.spawn)
        game.golem(camp,0)
        window.boss=game.bosses[0]
        Object.assign(boss,boss.spawn,{hp:601,invulnerable:0})
        Object.assign(game.player,boss.spawn,{x:boss.x+4,primalUntil:260})
      })
      await p.waitForFunction(()=>drawn.has('nl_dragon_empty')&&document.querySelector('#common').textContent==='600')
      assert.ok(!(await seen()).includes('Resetting'))
      assert.ok(!(await seen()).includes('Excute_nl_dragon'))
      await p.evaluate(()=>boss.hp=600)
      await p.waitForFunction(()=>drawn.has('Excute_nl_dragon')&&document.querySelector('#common.empowered'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/smiteboss'+width+'.jpg'})
      await p.evaluate(()=>{game.player.primalEarly=true;boss.hp=750})
      await p.waitForFunction(()=>document.querySelector('#common.empowered')?.textContent==='750')
      await p.evaluate(()=>game.time=261)
      await p.waitForFunction(()=>document.querySelector('#common').textContent==='1500')
      assert.deepEqual(errors,[])
      console.log(width,height,'camp reset, boss bars and live Smite threshold OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
