const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[844,390]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      const errors=[]
      p.setDefaultTimeout(10000)
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        const {purchase,indexOf}=await import('./equipment.js')
        const {useActive}=await import('./active-items.js')
        const {protectingWinds}=await import('./traits.js')
        const bars=await fetch('./assets/bars.json').then(r=>r.json())
        const rect=bars.Battle_Img_DurationTimeBar
        const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
        proto.drawImage=function(image,...args){
          if(image.src?.endsWith('/bars.png')&&args[7]===3&&rect.every((v,i)=>args[i]===v))
            window.strip=args[6]
          return draw.call(this,image,...args)
        }
        const tick=Match.prototype.tick
        Match.prototype.tick=function(){
          if(window.game)return
          window.game=this
          this.time=80
          const hero=this.player,foe=this.heroes[5]
          Object.assign(hero,{x:50,y:50})
          Object.assign(foe,{x:54,y:50,gold:30000})
          for(const id of [1239,1127])if(!purchase(foe,indexOf(id)))throw Error('Failed to equip '+id)
          if(!useActive(this,foe))throw Error('Failed to use Splendor')
          window.curtain=()=>this.hurt(hero,foe,1e6,false,true)
          window.winds=()=>protectingWinds(this,foe)
          window.advance=n=>{
            this.bot=this.defend=()=>{}
            this.wave=Infinity
            for(let i=0;i<n;i++)tick.call(this,1/30)
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.strip===64)
      const sample=async(time,expected)=>{
        const width=await p.evaluate(async t=>{
          game.time=t
          window.strip=0
          for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
          return strip
        },time)
        assert.ok(Math.abs(width-expected)<.01,'at '+time+' expected '+expected+' got '+width)
      }
      await sample(80.75,32)
      if(process.env.CAPTURE)await p.screenshot({path:'.work/immunity-'+width+'.jpg'})
      await p.evaluate(()=>{game.heroes[5].moonSeenAt=null})
      await sample(81,0)
      await sample(81.5,0)
      const middle=await p.evaluate(()=>{curtain();return (game.time+game.heroes[5].curtainUntil)/2})
      await sample(middle,32)
      await sample(84,0)
      await p.evaluate(()=>winds())
      await sample(84.5,48)
      await sample(86,0)
      // Explicit taps still issue an attack. Only automatic follow-ups
      // wait for the immunity to drop, even with a second enemy in reach.
      await p.evaluate(()=>{
        const foe=game.heroes[5]
        Object.assign(foe,{hp:foe.max,x:52})
        game.settings.autoAttack=game.settings.portraits=true
        game.player.next=0
        winds()
      })
      await press('#portraits button:visible')
      await p.waitForFunction(()=>game.input.lock)
      const tapped=await p.evaluate(()=>{
        const [foe,other]=game.heroes.slice(5)
        advance(1)
        const first=game.player.attackAt
        Object.assign(other,{x:51,y:50})
        advance(58)
        const held=game.player.attackAt===first&&game.lockedHero()===foe
        advance(1)
        return [first>86,held,game.player.attackAt===foe.immune,game.player.lastStrike?.target===foe]
      })
      assert.deepEqual(tapped,[true,true,true,true])
      assert.deepEqual(errors,[])
      console.log(width,height,'protection timers OK')
      await p.close()
    }
  }finally{await browser.close()}
}

run().catch(e=>{console.error(e);process.exitCode=1})
