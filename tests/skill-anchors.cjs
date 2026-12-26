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
      const {enemyPortraits}=await import('./portraits.js')
      const overlay=document.createElement('section')
      overlay.className='battle layoutBattle'
      overlay.style.cssText='position:fixed;inset:0;z-index:10000'
      overlay.innerHTML='<div id="battleControls"><div id="portraits"></div>'+stickMarkup+
        combatMarkup(heroes.find(h=>h.id===153),'flash',true)+'</div>'
      document.body.append(overlay)
      const enemies=heroes.slice(0,5).map(hero=>({hero,team:1,hp:80,max:100}))
      const portraits=enemyPortraits(overlay.querySelector('#portraits'),{
        heroes:enemies,player:{team:0,hp:100},settings:{},lockedHero:()=>null,portraitVisible:()=>true,
        canTapAttack:()=>false,time:0
      })
      portraits.update(false)
      overlay.querySelectorAll('.upgrade').forEach(b=>{b.hidden=false;b.style.pointerEvents='auto'})
    })
    for(const [width,height] of [[320,568],[390,844],[390,390],[568,320],[740,320],[844,390],[1024,768],[1280,720]]){
      await page.setViewportSize({width,height})
      const result=await page.evaluate(async()=>{
        const {skillAnchors:{attack,skills,diameter}}=await import('./assets/skill-anchors.js')
        const {attackButtons}=await import('./assets/attack-buttons.js')
        const {skillLearn}=await import('./assets/skill-controls.js')
        const {portraitAnchors}=await import('./assets/portrait-anchors.js')
        const root=document.querySelector('.layoutBattle')
        const issues=[],buttons=[]
        const controls=root.querySelector('#battleControls')
        controls.classList.remove('portraitArc')
        root.querySelector('#shadow').hidden=false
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
        const tower=measure('#attackTower'),minion=measure('#lastHit')
        measure('#shadow')
        const unit=2*a.r/(attackButtons.basic.size*attackButtons.basic.scale)
        for(const [mode,actual] of Object.entries({basic:a,minion,tower})){
          const {center,size,scale,offset}=attackButtons[mode]
          if(Math.hypot(actual.x-a.x-(center[0]-attack[0])*unit,actual.y-a.y+(center[1]-attack[1])*unit)>.1)
            issues.push('attack center '+mode)
          if(Math.abs(2*actual.r-size*scale*unit)>.1)issues.push('attack size '+mode)
          const face=root.querySelector(({basic:'#attack',minion:'#lastHit',tower:'#attackTower'})[mode]+' b').getBoundingClientRect()
          if(Math.abs(face.left+face.width/2-actual.x-offset[0]*unit*scale)>.1)issues.push('attack art '+mode)
        }
        for(const [i,{center,learn}] of skills.entries()){
          const s=measure('.spell.s'+i),u=measure('.upgrade.s'+i)
          const unit=2*s.r/diameter
          if(Math.abs(2*a.r-attackButtons.basic.size*attackButtons.basic.scale*unit)>.1)issues.push('attack scale')
          if(Math.hypot(s.x-a.x-(center[0]-attack[0])*unit,s.y-a.y+(center[1]-attack[1])*unit)>.1)
            issues.push('skill '+i)
          if(Math.abs(2*u.r-skillLearn.size*unit)>.1)issues.push('learn size '+i)
          const style=getComputedStyle(root.querySelector('.upgrade.s'+i))
          const face=parseFloat(style.backgroundSize)*2*u.r/100
          if(Math.abs(face-skillLearn.face*unit)>.1)issues.push('learn icon '+i)
          const [dx,dy]=style.backgroundPosition.split(' ').map(v=>(parseFloat(v)/100-.5)*(2*u.r-face))
          if(Math.hypot(dx-skillLearn.offset[0]*unit,dy+skillLearn.offset[1]*unit)>.1)issues.push('learn inset '+i)
          if(Math.hypot(u.x-s.x-learn[0]*unit,u.y-s.y+learn[1]*unit)>.1)issues.push('learn '+i)
        }
        // A square viewport uses portrait controls with a horizontal
        // enemy row. Shadow and the chat button both need clearance.
        if(innerWidth===innerHeight){
          const chat=document.createElement('button')
          chat.id='shareSkill'
          controls.append(chat)
          measure('#shareSkill')
        }else{
          root.querySelector('#shadow').hidden=true
          buttons.splice(buttons.findIndex(b=>b.name==='#shadow'),1)
          controls.classList.add('portraitArc')
        }
        const learn=buttons.find(b=>b.name==='.upgrade.s1')
        const clearance=learn.r+Math.max(14,portraitAnchors.size*unit/2)
        const dx=Math.max(0,clearance-42*unit),dy=Math.max(0,clearance-57*unit)
        for(const [i,[x,y]] of portraitAnchors.centers.entries()){
          const b=measure('#portraits button:nth-child('+(i+1)+')')
          if(innerWidth<innerHeight*1.5)continue
          if(Math.hypot(b.x-a.x+dx-(x-attack[0])*unit,b.y-a.y+dy+(y-attack[1])*unit)>.1)
            issues.push('portrait center '+i)
          if(Math.abs(2*b.r-Math.max(28,portraitAnchors.size*unit))>.1)issues.push('portrait size '+i)
        }
        controls.querySelector('#shareSkill')?.remove()
        return {issues,buttons}
      })
      assert.deepEqual(result.issues,[],JSON.stringify({width,height,...result}))
      console.log(width,height,'attack, skill, portrait and upgrade centers, auxiliary spacing and hit testing passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
