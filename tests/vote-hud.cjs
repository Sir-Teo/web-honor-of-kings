// Reproduce a tower warning during an ally vote with all five enemy
// portraits, both item offers, a reward and a teammate report visible.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    const errors=[]
    p.setDefaultTimeout(10000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await p.tap('#play')
    await p.tap('.roster button:has-text("Arthur")')
    await p.evaluate(async()=>{
      const {Match}=await import('./game.js')
      const {considerSurrender}=await import('./surrender.js')
      const {rewardNotice}=await import('./teamfight.js')
      Match.prototype.tick=function(){
        if(window.showVote)return
        this.time=425
        this.score=[0,17]
        this.settings.autoBuy=false
        Object.assign(this.player,{x:50,y:50,gold:575,preorder:1124,azure:450,crimson:450})
        for(const e of this.heroes.slice(5))Object.assign(e,{x:51,y:50,revealed:450})
        this.defenses.find(d=>!d.team&&d.tier===3).underAttackUntil=450
        this.scoreMessage={text:'Keep fighting! We can turn this around.',until:450}
        rewardNotice(this,'Perfect crowd control',120,this.heroes[5].hero,10)
        if(!considerSurrender(this,0))throw Error('Expected a vote')
        const proposal=this.vote
        proposal.initiator='Wang Zhaojun'
        window.showEnemies=visible=>{
          for(const e of this.heroes.slice(5))e.x=visible?51:90
        }
        window.showVote=visible=>{this.vote=visible?proposal:null}
      }
    })
    await p.tap('.confirm button')
    for(const selector of ['#quickAlt','#defendAlert','#status.rewardNotice','#scoreMessage','#vote.question'])
      await p.waitForSelector(selector)
    await p.waitForFunction(()=>document.querySelectorAll('#portraits button:not([hidden])').length===5)
    const sizes=[
      [375,300],[390,320],[432,320],[460,320],[480,320],[540,320],[568,320],[570,390],
      [580,320],[625,300],[645,290],[680,360],[740,320],[844,390],[932,430],
      [540,310],[540,310,32,32,16],[568,320,32,32,12],
      [466,260],[539,260,32,32,16],[540,260,32,32,16],[680,290,32,32,16],
      [568,290,32,0,12],[740,310,40,40,20],[844,282,48,48,21],[844,270,59,59,21],
      [320,520],[320,568],[390,640],[390,844],[432,925],[768,1024],[768,600],[832,560],[1024,768]
    ]
    for(const [width,height,left=0,right=0,bottom=0] of sizes){
      await p.setViewportSize({width,height})
      await p.evaluate(({left,right,bottom})=>{
        const style=document.documentElement.style
        style.setProperty('--safe-insets',`0px ${right}px ${bottom}px ${left}px`)
        style.setProperty('--safe-width',`calc(100vw - ${left+right}px)`)
        style.setProperty('--safe-height',`calc(100dvh - ${bottom}px)`)
        showVote(true)
      },{left,right,bottom})
      let anchor,warning
      for(const [visible,targets] of [[true,true],[false,true],[false,false]]){
        await p.evaluate(([vote,targets])=>{showVote(vote);showEnemies(targets)},[visible,targets])
        await p.waitForFunction(n=>document.querySelectorAll('#portraits button:not([hidden])').length===n,targets?5:0)
        await p.waitForFunction(visible=>document.querySelector('#vote').hidden!==visible,visible)
        const result=await p.evaluate(async visible=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          const problems=[]
          const box=el=>el.getBoundingClientRect()
          const name=el=>el.id||el.dataset.vote||el.className||el.parentElement.id
          const controls=document.querySelectorAll('#mini,#shop,#quick,#quickAlt,#allies,#score,#pause,#buffs [data-effect],'+
            '#portraits button,#directSignals button,#combat button,#stick,#recall,#recovery,#common,#status>span,#scoreMessage')
          const alert=document.querySelector('#defendAlert'),vote=document.querySelector('#vote')
          const safe=box(document.querySelector('#battleControls'))
          const panels=visible?[vote,alert]:[alert]
          for(const el of panels){
            const a=box(el)
            if(!a.width||a.left<safe.left-1||a.right>safe.right+1||a.top<safe.top||a.bottom>safe.bottom)
              problems.push(name(el)+' out of bounds')
            for(const other of [...controls,alert]){
              if(el===other)continue
              const b=box(other)
              if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)
                problems.push(name(el)+' overlaps '+name(other))
            }
          }
          const buttons=document.querySelectorAll('#vote button:not([hidden]),#quick,#quickAlt,#portraits button,#defendAlert')
          for(const el of buttons){
            const r=box(el)
            if(!r.width)continue
            if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push('blocked '+name(el))
          }
          if(visible){
            const count=vote.querySelector('small:last-child')
            if(!count.textContent.includes('1/4')||count.scrollWidth>count.clientWidth+1)problems.push('vote count')
          }
          const r=box(document.querySelector('#status>span'))
          return {problems,warning:[box(alert).x,box(alert).y],anchor:[r.left+r.width/2,r.top]}
        },visible)
        const label=width+'×'+height+' vote '+visible
        assert.deepEqual(result.problems,[],label+' '+result.problems)
        if(width>height||!visible){
          warning??=result.warning
          assert.deepEqual(result.warning,warning,label+' shifted the tower warning')
        }
        anchor??=result.anchor
        assert.deepEqual(result.anchor,anchor,label+' shifted the caption')
      }
    }
    assert.deepEqual(errors,[])
    console.log(sizes.length,'touch layouts keep votes, warnings, portraits and Quick Buy clear of each other')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
