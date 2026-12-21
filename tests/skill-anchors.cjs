const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({hasTouch:true,isMobile:true})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.evaluate(async()=>{
      const {heroes}=await import('./heroes.js')
      const {combatMarkup,stickMarkup}=await import('./touch-layout.js')
      const overlay=document.createElement('section')
      overlay.className='battle layoutBattle'
      overlay.style.cssText='position:fixed;inset:0;z-index:10000'
      overlay.innerHTML='<div id="battleControls">'+stickMarkup+
        combatMarkup(heroes.find(h=>h.id===153),'flash',true)+'</div>'
      document.body.append(overlay)
      overlay.querySelectorAll('.upgrade').forEach(b=>{b.hidden=false;b.style.pointerEvents='auto'})
    })
    for(const [width,height] of [[320,568],[390,844],[568,320],[740,320],[844,390],[1024,768],[1280,720]]){
      await page.setViewportSize({width,height})
      const result=await page.evaluate(async()=>{
        const {skillAnchors:{attack,skills,diameter}}=await import('./assets/skill-anchors.js')
        const root=document.querySelector('.layoutBattle')
        const issues=[],buttons=[]
        function measure(name){
          const el=root.querySelector(name),box=el.getBoundingClientRect()
          const x=box.x+box.width/2,y=box.y+box.height/2,r=box.width/2
          if(box.left<0||box.right>innerWidth||box.bottom>innerHeight||box.top<0)issues.push('clipped '+name)
          if(!el.contains(document.elementFromPoint(x,y)))issues.push('covered '+name)
          for(const b of buttons){
            const gap=Math.hypot(b.x-x,b.y-y)-b.r-r
            if(gap<-.1)issues.push([b.name,name,gap])
          }
          buttons.push({x,y,r,name})
          return {x,y,r}
        }
        const a=measure('#attack')
        for(const name of ['#attackTower','#lastHit','#shadow'])measure(name)
        for(const [i,{center,learn}] of skills.entries()){
          const s=measure('.spell.s'+i),u=measure('.upgrade.s'+i)
          const unit=2*s.r/diameter
          if(Math.hypot(s.x-a.x-(center[0]-attack[0])*unit,s.y-a.y+(center[1]-attack[1])*unit)>.1)
            issues.push('skill '+i)
          if(Math.hypot(u.x-s.x-learn[0]*unit,u.y-s.y+learn[1]*unit)>.1)issues.push('learn '+i)
        }
        return {issues,buttons}
      })
      assert.deepEqual(result.issues,[],JSON.stringify({width,height,...result}))
      console.log(width,height,'skill and upgrade centers, auxiliary spacing and hit testing passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
