const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
async function main(){
  const browser=await launch()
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
      await press('.roster button:has-text("Wukong")')
      await press('#commonPick')
      await press('[data-common="smite"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {advanceCampHeals}=await import('./jungle.js')
        window.fly=n=>{
          while(n-->0){game.time+=1/30;advanceCampHeals(game,1/30)}
        }
        const bars=await fetch('assets/bars.json').then(r=>r.json())
        const {controlled_immunity:[resistX,resistY]}=await fetch('assets/status.json').then(r=>r.json())
        const proto=CanvasRenderingContext2D.prototype
        const draw=proto.drawImage,fill=proto.fillText,ellipse=proto.ellipse
        proto.ellipse=function(...args){
          if((this.canvas.dataset.layer==='ground'||this.canvas.id==='overlay')&&window.camp&&
             Math.abs(args[6]-args[5]-2*Math.acos(camp.sector.cos))<1e-6)window.sectorShown=true
          if(window.lizard&&Math.abs(args[6]-args[5]-2*Math.acos(lizard.sector.cos))<1e-6)drawn.add('lizardSector')
          return ellipse.apply(this,args)
        }
        window.drawn=new Set()
        const gradient=proto.createRadialGradient
        proto.createRadialGradient=function(...args){
          const light=gradient.apply(this,args)
          if(this.canvas.id==='overlay'&&window.game?.campHeals.length){
            const stop=light.addColorStop
            light.addColorStop=function(at,color){
              if(at===.32&&color==='rgb(148,255,193)')drawn.add('campHeal')
              return stop.call(this,at,color)
            }
          }
          return light
        }
        proto.drawImage=function(image,x,y,...rest){
          if(image.src?.endsWith('/status.png')&&x===resistX+19&&y===resistY)drawn.add('resist')
          if(image.src?.endsWith('/lizard-warning.png'))drawn.add('question')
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
        if(!camp.search||camp.returning)throw Error('Missed target retry')
        game.time+=1/30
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
      await p.evaluate(()=>{
        window.lizard=game.camps.find(c=>c.buff==='lizard')
        game.golem(lizard,0)
        game.input.camera={...lizard.spawn}
        Object.assign(game.player,lizard.spawn,{x:lizard.x+6})
        game.hurt(game.player,lizard,10,false,true)
        for(let i=0;i<5;i++){
          game.time+=1/30
          game.golem(lizard,1/30)
        }
        drawn.clear()
      })
      await p.waitForFunction(()=>drawn.has('Battle_EnemyInGrass')&&drawn.has('question')&&
        drawn.has('lizardSector')&&drawn.has('Excute_bl_killunable'))
      assert.ok(await p.evaluate(()=>!lizard.moving&&!lizard.aggro&&!lizard.monsterStrike&&
        lizard.x===lizard.spawn.x&&lizard.y===lizard.spawn.y&&!drawn.has('Battle_MonsterIcon')))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/lizard-warning'+width+'.jpg'})
      await p.evaluate(()=>{
        game.player.x=lizard.x+4
        game.hurt(game.player,lizard,10,false,true)
        game.golem(lizard,1/30)
        game.time+=.1
        drawn.clear()
      })
      await p.waitForFunction(()=>drawn.has('Battle_MonsterIcon'))
      assert.ok(await p.evaluate(()=>lizard.monsterStrike?.v===game.player&&!drawn.has('Battle_EnemyInGrass')&&!drawn.has('question')))
      await p.evaluate(()=>{
        lizard.hp=lizard.max*.15-1
        drawn.clear()
      })
      await p.waitForFunction(()=>drawn.has('Excute_bl_killable')&&drawn.has('Excute_nl_monster'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/lizard-execute'+width+'.jpg'})
      await p.evaluate(()=>{
        game.player.hp=game.player.max-500
        game.hurt(game.player,lizard,lizard.max,false,true)
        fly(6)
      })
      await p.waitForFunction(()=>drawn.has('campHeal'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/lizard-orb'+width+'.jpg'})
      assert.ok(await p.evaluate(()=>{
        const before=game.player.hp
        fly(6)
        return game.player.hp===before+225&&!game.campHeals.length
      }))
      await p.evaluate(()=>{
        window.red=game.camps[1]
        red.deadUntil=game.time
        game.spawnCamp(red)
        game.input.camera={...red.spawn}
        Object.assign(game.player,red.spawn,{x:red.x-3})
        game.hurt(game.player,red,10,false,true)
        game.time+=.5
        drawn.clear()
      })
      await p.waitForFunction(()=>drawn.has('resist')&&drawn.has('Battle_MonsterIcon'))
      if(process.env.CAPTURE)await p.screenshot({path:'.work/golem-resist'+width+'.jpg'})
      await p.evaluate(()=>{game.time=red.indomitable;drawn.clear()})
      await p.waitForFunction(()=>drawn.has('Battle_MonsterIcon'))
      assert.ok(!await p.evaluate(()=>drawn.has('resist')))
      assert.deepEqual(errors,[])
      console.log(width,height,'camp reset, boss bars, pursuit, Advance, Smite, healing and spawn resistance OK')
      await p.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
