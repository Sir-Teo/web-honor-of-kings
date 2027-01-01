const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')
const atlas=require('../web/assets/bars.json')

async function run(){
  const browser=await launch()
  try{
    for(const flat of [false,true]){
      const p=await browser.newPage({viewport:flat?{width:844,height:390}:{width:1280,height:720},
        hasTouch:true,reducedMotion:flat?'reduce':'no-preference'})
      const errors=[]
      p.setDefaultTimeout(15000)
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await p.addInitScript(({flat,atlas})=>{
        if(flat){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.startsWith('webgl')?null:get.call(this,type,...args)
          }
        }
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        window.calls=[]
        const fill=proto.fillText
        proto.fillText=function(label,...args){
          if(this.canvas.dataset.layer==='overlay'&&['Hidden','Visible','Near reset · 3500','Ally Smite · 1500','Ally Smite · 600'].includes(label))calls.push(label)
          return fill.call(this,label,...args)
        }
        proto.drawImage=function(image,...args){
          if(this.canvas.dataset.layer==='overlay'){
            if(image.src?.endsWith('/cudgel-mark.png'))calls.push('stack')
            if(image.src?.endsWith('/bars.png')){
              const matches=name=>atlas[name].every((v,i)=>v===args[i])
              if(args[7]===2&&matches('Battle_whiteHp'))calls.push('white')
              if(args[7]===2&&matches('Battle_YellowShieldHp'))calls.push('gold')
              const [x,y,w,h]=atlas.Battle_Img_DurationTimeBar
              if(args[0]===x&&args[1]===y&&args[3]===h&&args[6]>30)
                calls.push('duration'+Math.round(100*args[2]/w))
              if(matches('Battle_Hp_recovery'))calls.push('heal')
              if(matches('Battle_SoulFore_ChiRe'))calls.push('shield')
              if(matches('Battle_EnemyInGrass'))calls.push('edge')
            }
          }
          return draw.call(this,image,...args)
        }
      },{flat,atlas})
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),{heroes}=await import('./heroes.js')
        const {beginRecording,captureFrame}=await import('./map-recording.js')
        const {recordMatch}=await import('./history.js')
        const order=[153,167,537,118]
        const pool=order.map(id=>heroes.find(h=>h.id===id)).concat(heroes.filter(h=>!order.includes(h.id)))
        const g=new Match(pool[0],{},null,pool),p=g.player,v=g.heroes[6],ally=g.heroes[1]
        Object.assign(p,{x:50,y:50,common:'flash'})
        Object.assign(v,{x:54,y:50})
        Object.assign(ally,{x:46,y:50,hp:2000,common:'smite'})
        beginRecording(g)
        for(let i=1;i<=270;i++){
          g.time=i/30
          if(i===30){
            v.dagger={owner:p,until:4}
            ally.mark={owner:v,until:5,left:3}
            ally.rising=2.5
            ally.resolve=4
            ally.flux={until:3,damage:1200}
            ally.magicItems=new Set([1227])
          }
          if(i===60){ally.rising=0;v.dagger.triggered=true;ally.mark.left--;ally.resolve=6}
          if(i===90){ally.flux=null;ally.mark.left--;ally.manaShieldReady=93}
          if(i===120){v.dagger=null;ally.mark.left--}
          if(i===135){
            Object.assign(v,{x:44.25,y:43})
            Object.assign(p,{x:46,y:43})
          }
          if(i===150)g.attack(v,p)
          if(i===180){
            const b=g.bosses[0]
            b.hp=3500
            Object.assign(p,{x:b.x-5,y:b.y})
            Object.assign(ally,{x:b.x-3,y:b.y+1})
          }
          if(i===210)ally.primalUntil=97
          if(i===240)ally.commonReady=38
          if(i===246){
            const b=g.bosses[0]
            b.aggro=p
            p.x=b.x-10.5
          }
          if(i===261)g.bosses[0].aggro=null
          captureFrame(g)
        }
        g.winner=0
        recordMatch(g)
      })
      await p.waitForTimeout(250)
      await p.reload()
      await p.tap('#history')
      await p.tap('.matchRow')
      await p.tap('[data-panel="5"]')
      const seek=t=>p.locator('.trackTools input').evaluate((slider,t)=>{
        window.calls=[]
        slider.value=t
        slider.dispatchEvent(new Event('input'))
        return calls.sort()
      },t)
      await seek(1.5)
      await p.tap('.trackView')
      await p.waitForSelector('.trackView[aria-pressed=true]')
      await p.waitForFunction(()=>calls.includes('stack')&&calls.includes('gold'))
      for(const [time,names] of [[2.5,'white stack stack heal shield'],[3.2,'white stack'],[4.1,''],[1.5,'gold stack stack stack heal shield duration67'],[0,'']]){
        assert.deepEqual(await seek(time),names?names.split(' ').sort():[],'time '+time)
        if(time===1.5&&process.env.BOW_CAPTURE)
          await p.screenshot({path:process.env.BOW_CAPTURE+'bar-replay'+Number(flat)+'.jpg'})
      }
      assert.deepEqual(await seek(5.2),[])
      await p.tap('[data-track="6"]')
      assert.deepEqual(await seek(5.2),['Visible','edge'])
      assert.deepEqual(await seek(4.7),['Hidden','edge'])
      if(process.env.BOW_CAPTURE)
        await p.screenshot({path:process.env.BOW_CAPTURE+'cover-replay'+Number(flat)+'.jpg'})
      assert.deepEqual(await seek(4.3),[])
      await p.tap('[data-track="0"]')
      for(const [time,expected] of [[6.5,1500],[8.4,0],[7.5,600],[5.8,0],[6.9,1500]]){
        const ally=(await seek(time)).filter(label=>label.startsWith('Ally Smite'))
        assert.deepEqual(ally,expected?['Ally Smite · '+expected]:[],'Smite at '+time)
      }
      if(process.env.BOW_CAPTURE)
        await p.screenshot({path:process.env.BOW_CAPTURE+'smite-replay'+Number(flat)+'.jpg'})
      for(const t of [8.4,8.8,8.1,8.5]){
        const labels=await seek(t)
        assert.equal(labels.includes('Near reset · 3500'),t>=8.2&&t<8.7,'reset warning at '+t)
      }
      if(process.env.BOW_CAPTURE)
        await p.screenshot({path:process.env.BOW_CAPTURE+'reset-replay'+Number(flat)+'.jpg'})
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
