import {fullSight,sightTeam} from './vision.js'
import {spiritEye} from './spirit-eye.js'
import {bodyFactory,motion,animate,registerVariation} from './models.js'
import {spiritInSight,spiritVisible,spiritIcon,spiritContact,spiritDestination,dispelDuration,touchRadius} from './vision-spirit.js'

const duration=clip=>(clip.rows.length-1)/clip.rate

// The Visioncupbig controller is shared with the Teleportation Sprite.
// The endpoint is a brush, so only animate an exit the team could see.
export async function spiritModels(game,scene,models){
  const names=['Rise','Rise_idle','Run','Idle3','Dead','Rise_Out']
  const [make,...data]=await Promise.all([bodyFactory('sprite',game.settings.quality==='high'),
    ...names.map(name=>motion('sprite',name))])
  const clips=Object.fromEntries(names.map((k,i)=>[k,data[i]]))
  return (visible,reduced,ending)=>{
    const t=game.time
    for(const s of game.spirits){
      let body=models.get(s)
      const exit=s.dispelled?'Dead':'Rise_Out'
      const leaving=s.state==='cooldown'&&!reduced&&t>=s.ended&&t-s.ended<duration(clips[exit])&&
        (fullSight(game)||body?.visible&&(game.visionTeam==null||spiritInSight(game,s,game.visionTeam)))
      if(ending!=null||!visible(s)||!leaving&&!spiritVisible(game,s,game.player.team)){
        if(body)body.visible=false
        continue
      }
      if(!body){
        body=make()
        body.name='PVPMonster_Visioncupbig_Blue'
        body.scale.multiplyScalar(2)
        for(const c of data)registerVariation(body,clips.Idle3,c)
        models.set(s,body)
        scene.add(body)
      }
      const age=t-s.appeared
      const name=leaving?exit:s.state==='running'?'Run':s.state==='watching'?'Idle3':
        !reduced&&age<duration(clips.Rise)?'Rise':'Rise_idle'
      const elapsed=leaving?t-s.ended:name==='Run'?t-s.start:name==='Idle3'?t-s.arrived:
        name==='Rise'?age:Math.max(0,age-duration(clips.Rise))
      body.visible=true
      body.last=name
      body.position.set(s.x,.08+(name.startsWith('Rise')?2*.29829:0),s.y)
      body.rotation.y=s.yaw
      animate(body,clips[name],reduced?0:elapsed,false,leaving||name==='Rise'||name==='Run')
    }
  }
}

export function spiritMarkers(game,ctx,screen,ring,icons,tex,ground=screen,height=()=>ctx.canvas.height){
  let eye,loading
  const {player}=game
  function placement(spirit,s){
    const focus=game.input.spectator??player
    const [x,y]=screen(spirit),[px,py]=screen(focus)
    const size=Math.max(30,1.4*s)
    // In the contact circle the hero's brush status sits directly over
    // the spirit. Move the marker and its hit area below both actors.
    const below=focus.hp&&Math.abs(px-x)<64&&Math.abs(py-y)<2*s
    const top=below?Math.max(y,py)+1.55*s:y-1.75*s-size
    const pad=spirit.state==='watching'&&spirit.team===player.team?4:0
    // On short screens a low marker would land under Recall or a spell.
    // Keep the connector, marker and tap target together beside the actor.
    if(below&&top+size+18>height()-82){
      const side=x>px+8?1:-1
      const left=px+side*Math.max(92,Math.abs(x-px)+size)
      const cy=Math.min(py,y)-.65*s
      return {x:left,y,size,top:cy-size/2,labelY:cy-size/2-4,anchor:x}
    }
    return {x,y,size,top,labelY:below?top+size+15+pad:top-3-pad}
  }
  function draw(s,reduced){
    const team=player.team
    for(const spirit of game.spirits){
      if(!spiritVisible(game,spirit,team))continue
      const {x,y,size,top,labelY,anchor}=placement(spirit,s)
      if(x<0||y<0||x>ctx.canvas.width||y>ctx.canvas.height)continue
      const ally=spirit.team===team,icon=icons[spiritIcon(spirit,team)]
      const target=spiritDestination(spirit,sightTeam(game))
      const contact=spiritContact(game,spirit)
      const color=ally?'#85ffca':'#ff8876'
      ctx.save()
      if(target)ring(...ground(target),s*touchRadius,color,1.8)
      if(anchor!=null){
        ctx.strokeStyle=color+'ad'
        ctx.lineWidth=1.5
        ctx.beginPath()
        ctx.moveTo(anchor,y)
        ctx.lineTo(x,top+size/2)
        ctx.stroke()
      }
      if(target||contact){
        ctx.fillStyle='#051528e6'
        ctx.strokeStyle=contact?'#9cabb3':color
        ctx.lineWidth=1.5
        ctx.beginPath()
        ctx.arc(x,top+size/2,size/2,0,2*Math.PI)
        ctx.fill()
        ctx.stroke()
      }
      if(ally&&spirit.state==='watching'&&eye){
        eye(ctx,x,top+size/2,size,game.time-spirit.arrived,reduced)
      }else{
        if(ally&&!loading)loading=spiritEye(tex).then(draw=>{eye=draw;game.onReplayAsset?.()}).catch(console.warn)
        // The eye has a much wider transparent margin than the wake icon.
        const width=spirit.state==='ready'?size*.88:size*1.5
        if(icon.naturalWidth)ctx.drawImage(icon,x-width/2,top+(size-width)/2,width,width)
      }
      if(contact){
        const end=-Math.PI/2+2*Math.PI*Math.min(1,(game.time-contact.start)/dispelDuration)
        ctx.beginPath()
        ctx.arc(x,top+size/2,size/2,-Math.PI/2,end)
        ctx.strokeStyle='#fff6af';ctx.lineWidth=3;ctx.stroke()
      }
      const hover=game.input.spiritHover===spirit
      const label=contact?'Driving away':hover&&target?(ally?'Right-click to wake':'Right-click to drive away'):
        spirit.team!==sightTeam(game)&&!fullSight(game)?'':spirit.state==='ready'?'Vision Spirit':spirit.state==='watching'?Math.ceil(spirit.until-game.time)+'s':''
      if(label){
        ctx.font='bold 13px HoK';ctx.fillStyle=color;ctx.textAlign='center'
        ctx.shadowColor='#001423';ctx.shadowBlur=4
        ctx.fillText(label,x,labelY)
      }
      ctx.restore()
    }
  }
  function pick(x,y,s,touch){
    for(const spirit of game.spirits){
      if(!spiritDestination(spirit,player.team)||!spiritVisible(game,spirit,player.team))continue
      const {x:px,top,size}=placement(spirit,s)
      if(Math.hypot(px-x,top+size/2-y)<=Math.max(touch?22:0,size/2+2))return spirit
    }
  }
  return {draw,pick}
}
