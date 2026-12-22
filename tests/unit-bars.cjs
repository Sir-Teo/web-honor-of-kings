const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,flat] of [[1280,720,false],[844,390,false],[320,568,false],[740,320,true],[390,844,true]]){
      const hasTouch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch})
      p.setDefaultTimeout(14000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      if(flat)await p.addInitScript(()=>{
        const get=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type.startsWith('webgl')?null:get.call(this,type,...args)
        }
      })
      await p.route('**/health.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('function clearBars(){','$& window.boxes=targets')
        await route.fulfill({response,body})
      })
      const press=s=>hasTouch?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Arthur")')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js')
        Match.prototype.tick=function(){
          if(window.g)return
          const g=window.g=this
          g.time=90
          const ally=g.heroes[1],enemy=g.heroes[5]
          Object.assign(g.player,{x:50,y:50})
          Object.assign(ally,{x:47.2,y:50})
          Object.assign(enemy,{x:52.5,y:50,revealed:100})
          const tower=g.defenses.find(u=>u.team===1&&u.tier===3)
          Object.assign(tower,{x:49,y:51.9})
          window.group={player:g.player,ally,enemy,tower}
          const wave=[[-2,-1.6],[-1,-1.4],[.2,-1.68],[1.2,-1.65],[1.4,-1.7],[2.3,-1.6]]
          for(const [i,[dx,dy]] of wave.entries()){
            const m=g.add(+(i>=3),'minion',{x:50+dx,y:50+dy},1200,10,1)
            group['m'+i]=Object.assign(m,{skin:'warrior1',hp:850})
          }
        }
      })
      await press('.confirm button')
      await p.waitForFunction(()=>window.g&&window.boxes?.some(b=>b.u===g.player)&&document.querySelector('#buffs span'))
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const inspect=()=>p.evaluate(()=>{
        const intersects=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5&&
          Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5
        const bars=[],issues=[]
        const controls=[...document.querySelectorAll('#mini,#score,#pause,#buffs span,#combat button,#stick,#shop,#portraits button,#quick,#quickAlt,#recall,#common')]
          .filter(el=>el.getClientRects().length).map(el=>[el.id||el.className,el.getBoundingClientRect()])
        for(const [key,u] of Object.entries(group)){
          const b=boxes.find(r=>r.u===u)
          if(!b){issues.push('Missing '+key);continue}
          if(b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight)issues.push('Clipped '+key)
          for(const [name,r] of bars.concat(controls))if(intersects(b,r))issues.push(key+' over '+name)
          bars.push([key,b])
        }
        const target=boxes.find(r=>r.u===group.m4)
        return {issues,x:(target?.left+target?.right)/2,y:(target?.top+target?.bottom)/2}
      })
      const check=await inspect()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/unit-bars-'+width+'.jpg',quality:94})
      assert.deepEqual(check.issues,[],width+'px')
      if(!hasTouch){
        await p.mouse.move(check.x,check.y)
        await p.waitForFunction(()=>g.input.hover===group.m4)
        await p.mouse.click(check.x,check.y,{button:'right'})
        await p.waitForFunction(()=>g.input.order?.target===group.m4)
        await p.keyboard.press('x')
        await p.mouse.move(10,150)
      }
      await p.evaluate(()=>{
        const positions=[[0,0],[-3,-1.9],[-5,-3],[3,-1.9],[6,-3],[-6,3],[-3,1.9],[0,2.5],[3,1.9],[6,3]]
        g.settings.heroNames='all'
        for(const [i,[x,y]] of positions.entries()){
          const u=g.heroes[i]
          Object.assign(u,{x:50+x,y:50+y,revealed:100})
          if(!Object.values(group).includes(u))group['hero'+i]=u
        }
      })
      await p.waitForFunction(()=>boxes.filter(b=>b.u.hero).length===10)
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const team=await inspect()
      if(process.env.CAPTURE)await p.screenshot({path:'.work/team-bars-'+width+'.jpg',quality:94})
      assert.deepEqual(team.issues,[],width+'px full team fight')
      assert.deepEqual(errors,[])
      console.log(width,height,flat?'Canvas':'WebGL','skirmish and team fight with a wave and tower clear')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
