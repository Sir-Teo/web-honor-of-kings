import {shockAndAwe,hurricaneHammer} from './wuyan.js'

// Both textures are ETC2 streams from the APK. The rock sheet holds four fragments.
export function hammerEffects(ctx){
  const rocks=new Image(),impact=new Image()
  rocks.src='assets/hammer-rocks.png'
  impact.src='assets/hammer-impact.png'
  function glow(x,y,r,aspect,alpha){
    if(!impact.naturalWidth)return
    ctx.save()
    ctx.globalAlpha=alpha
    ctx.globalCompositeOperation='lighter'
    ctx.drawImage(impact,x-r*2,y-r*2*aspect,4*r,4*r*aspect)
    ctx.restore()
  }
  function rock(x,y,r,turn,i){
    if(!rocks.naturalWidth)return
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(turn)
    ctx.drawImage(rocks,(i%2)*64,(i>>1&1)*64,64,64,-r,-r,r*2,r*2)
    ctx.restore()
  }
  function hero(u,t,screen,s,aspect,ring,layered,reduced){
    if(u.quake){
      const [x,y]=screen(u.quake.center)
      const a=(t-u.quake.start)/shockAndAwe.delay
      ring(x,y,shockAndAwe.width*s,'#ffa75cab',1.5)
      ring(x,y,shockAndAwe.inner*s,'#ffdb92cb',1.5)
      glow(x,y,shockAndAwe.inner*s,aspect,layered?.18:.45+.55*a)
    }
    const spin=u.hurricane
    if(!spin)return
    const [x,y]=screen(u)
    const phase=(t-spin.start)*Math.PI*5+Math.atan2(spin.face.x,spin.face.y)
    glow(x,y,hurricaneHammer.reach*s,aspect,layered?.16:.6)
    ring(x,y,hurricaneHammer.inner*s,'#ffdb926e',1.5)
    if(reduced)return
    // Prop1 passes forward at frames 0, 12, 24, ... of Spell3.
    for(let n=0;n<12;n++){
      const angle=phase-n*.17,r=(2.6+n*.18)*s
      const [cx,cy]=screen(u,1.6-n*.1)
      rock(cx+r*Math.sin(angle),cy+r*Math.cos(angle)*aspect,s*(.28-.013*n),angle*2,n)
    }
  }
  function smash(f,t,screen,s,aspect){
    const a=(t-f.start)/f.duration
    const [x,y]=screen(f.p)
    glow(x,y,f.r*s*(.2+.9*Math.sqrt(a)),aspect,1-a)
    ctx.save()
    ctx.globalAlpha=Math.min(1,(1-a)*4)
    for(let k=0;k<14;k++){
      const angle=k*2.4,r=f.r*s*(.2+a)*(.7+.15*(k%3))
      const [cx,cy]=screen(f.p,4*a*(1-a)*(1+k%4*.45))
      rock(cx+Math.sin(angle)*r,cy+Math.cos(angle)*r*aspect,s*(.16+k%3*.08),angle+a*6,k)
    }
    ctx.restore()
  }
  return {hero,smash}
}
