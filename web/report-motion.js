import {reportMotion} from './assets/report-motion.js'

// Apply the two panel clips to the same responsive scoreboard. The live
// scoreboard never waits for an entrance, even on its first opening.
export function revealReport(root,history){
  if(!root.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const clip=history?reportMotion.history:reportMotion.results
  const animations=[]
  function play(element,frames,delay=0){
    if(!element)return
    const duration=(frames.length-1)*1000/60
    animations.push(element.animate(frames,{duration,delay:delay*1000/60,fill:'backwards'}))
  }
  const fade=values=>values.map(opacity=>({opacity}))
  const header=fade(clip.score)
  if(clip.rise){
    // The APK title and both scores travel together. The browser header
    // uses a 100-unit design height and includes their decoration.
    clip.rise.forEach((y,i)=>{
      header[i]={opacity:clip.score[i]??1,transform:`translateY(${-y}%)`}
    })
  }
  play(root.querySelector('header'),header)
  play(root.querySelector('nav'),fade(clip.tabs))
  play(root.querySelector('footer'),fade(clip.buttons))
  const badge=clip.mvp.map((opacity,i)=>({
    opacity,
    transform:clip.scale?`scale(${clip.scale[i]})`:`translateY(${-(clip.badgeY[i]+.5)/24*100}%)`
  }))
  for(const team of root.querySelectorAll('.board')){
    play(team.querySelector('header'),fade(clip.menu))
    team.querySelectorAll('[data-player]').forEach((row,i)=>{
      const values=clip.rows[i]
      if(!values)return
      play(row,fade(values))
      // The two independent badge clips start as the row becomes visible.
      const start=values.findIndex(v=>v>0)-1
      play(row.querySelector('.laneBadge'),fade(clip.lane),start)
      play(row.querySelector('.mvp'),badge,start)
    })
  }
  // Preserve the first key or tap, including an immediate tab change.
  function finish(){
    animations.forEach(a=>a.cancel())
    root.removeEventListener('pointerdown',finish,true)
    root.removeEventListener('keydown',finish,true)
  }
  root.addEventListener('pointerdown',finish,true)
  root.addEventListener('keydown',finish,true)
}
