import {wheelControls} from '../web/assets/wheel-controls.js'
import {skillPress,skillRecast,utilityControl,skillCursor,skillLearn,skillControlSources} from '../web/assets/skill-controls.js'
import {heroes} from '../web/heroes.js'
import {commonSkills} from '../web/common.js'
import {unaimedSkill} from '../web/aim.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {restoreSettings} from '../web/settings.js'
import {cancelCaption,minimapWheel,wheelDrag,wheelRadius,wheelPercent,wheelOrigin,wheelStart,skillTapRadius,sizeAimBuffer,movedFromPress,cancelGuard,cancelDelay} from '../web/skill-wheel.js'

test('battle skill presentation and cursor correspond to the 12.1.1.10 panels',()=>{
  assert.deepEqual(skillPress,{holdMs:1000,pressed:.85,frames:5,rate:60})
  assert.deepEqual(utilityControl,{face:76,frame:88,sweep:78})
  assert.deepEqual(skillRecast,{face:78,diameter:111})
  assert.deepEqual(skillCursor,{height:640,size:210,thumb:71,cancel:114,right:105,top:138,
    edge:[168,70],normal:[43,194,255],active:[255,43,43]})
  assert.deepEqual(wheelControls.autoAdd,{title:'Auto-Add Skill Points',regular:false,beginner:true})
  const {spark,swirl,...learn}=skillLearn
  assert.deepEqual(learn,{size:76,face:60,offset:[-.3,2.2],radii:[25.793,42.429],
    pulse:{life:2,spin:-90,width:[15.111123,9.894181],
      opacity:[[0,0],[.414282,.568627],[.580957,.670588],[1,0]]}})
  assert.deepEqual([spark.radius,spark.speed,spark.burst,spark.rate,spark.life],[7,-3,3,5,2])
  assert.deepEqual(spark.width,[[0,1.5,0,0],[.979462,0,0,0]])
  assert.deepEqual([swirl.limit,swirl.burst,swirl.rate,swirl.life,swirl.spin],[2,1,2,2,-180])
  assert.deepEqual(swirl.width,[[0,11.926056,0,0],[1,18.010515,0,0]])
  assert.equal(Object.keys(skillControlSources).length,24)
  for(const digest of Object.values(skillControlSources))assert.match(digest,/^[0-9a-f]{64}$/)
})

test('queued ground placements leave the nearer half of Cancel clear without moving the tap circle',()=>{
  const box=Object.freeze({left:199.95,top:241,width:53.75,height:53.75})
  const radius=1.4*320/23
  assert.equal(cancelCaption(box,[243,293],radius),'top')
  const vault=2*320/23
  assert.equal(cancelCaption(box,[275,282],vault,[237,255]),'bottom')
  assert.equal(cancelCaption(box,[248,282],vault,[237,255]),'top')
  // Staff takes Wukong straight down through the center of Cancel.
  assert.equal(cancelCaption(box,[230,294],vault,[230,255]),'icon')
  assert.equal(cancelCaption(box,[230,294],vault,[180,255]),'top')
  assert.equal(cancelCaption(box,[230,294],vault,[230,279]),'top')
  assert.equal(cancelCaption(box,[230,264],vault,[230,255]),'bottom')
  // A lower-left contact puts the top-left × under the current pose.
  assert.equal(cancelCaption(box,[202,292],radius,[202,255]),'icon')
  assert.equal(cancelCaption(box,[202,292],radius,[191,255]),'top')
  // Burst Ram's projected contact sits just below the center of Cancel.
  assert.equal(cancelCaption(box,[230,275],radius),'top')
  assert.equal(cancelCaption(box,[243,251],radius),'bottom')
  assert.equal(cancelCaption(box,[258,305],radius),undefined)
  assert.equal(cancelCaption({left:714,top:58,width:67,height:67},[534,245],1.4*844/45),undefined)
})

test('cancel protection measures uninterrupted time inside the zone',()=>{
  const guard=cancelGuard(99)
  assert.equal(guard.state(0),'')
  guard.move(true,0)
  guard.move(true,75)
  assert.equal(guard.state(98.9),'waiting')
  assert.equal(guard.state(99),'active')
  guard.move(false,110)
  assert.equal(guard.state(111),'')
  guard.move(true,112)
  guard.move(false,140)
  guard.move(true,180)
  assert.equal(guard.state(211),'waiting')
  assert.equal(guard.state(279),'active')
})
test('cancel protection is instant for off, missing and corrupt settings',()=>{
  for(const value of [0,undefined,null,-1,201,Infinity,'150',0.5]){
    const guard=cancelGuard(value)
    guard.move(true,0)
    assert.equal(guard.state(0),'active')
  }
  assert.equal(cancelDelay(200),200)
})

test('the Cancel meter follows sample times and restarts only after leaving the zone',()=>{
  const guard=cancelGuard(200)
  assert.equal(guard.progress(300),0)
  guard.move(true,350)
  assert.equal(guard.progress(349),0)
  guard.move(true,420)
  assert.equal(guard.progress(450),.5)
  assert.equal(guard.progress(550),1)
  assert.equal(guard.progress(500),.75)
  guard.move(false,560)
  assert.equal(guard.progress(590),0)
  guard.move(true,600)
  assert.equal(guard.progress(650),.25)
  const instant=cancelGuard(0)
  instant.move(true,200)
  assert.equal(instant.progress(200),1)
})

test('hero origin and radius overrides inherit independently',()=>{
  const settings={wheelOrigin:'fixed',skillWheel:'quick',aimByHero:{
    166:{origin:'finger'},152:{mode:'precise'},112:{origin:'invalid'}
  }}
  assert.equal(wheelOrigin(settings,166),'finger')
  assert.equal(wheelPercent(settings,166),78)
  assert.equal(wheelOrigin(settings,152),'fixed')
  assert.equal(wheelOrigin(settings,112),'fixed')
  assert.equal(wheelOrigin({},166),'finger')
})
test('a press near the edge can still tap to cast from either wheel position',()=>{
  const rect={left:100,top:80,width:60,height:60}
  for(const mode of ['fixed','finger']){
    const start=wheelStart({clientX:153,clientY:114},rect,mode)
    assert.deepEqual([start.x,start.y],mode==='fixed'?[130,110]:[153,114])
    assert.equal(movedFromPress({clientX:152,clientY:115},start),false)
    assert.equal(movedFromPress({clientX:140,clientY:114},start),true)
  }
})

test('the two tap circles and manual aim share the configured radius and fractional origin',()=>{
  const props=new Map(),flags=new Set()
  const wheel={style:{setProperty:(k,v)=>props.set(k,parseFloat(v))},
    classList:{toggle:(k,v)=>v?flags.add(k):flags.delete(k),remove:k=>flags.delete(k)}}
  const rect={left:100,top:90,width:50,height:50}
  for(const mode of ['fixed','finger'])for(const buffer of [3,5,5.6,8]){
    const start=wheelStart({clientX:147.5,clientY:111.75},rect,mode)
    flags.add('tapAim')
    sizeAimBuffer(wheel,skillTapRadius(buffer),start)
    const radius=props.get('--tap-size')/2
    assert.equal(radius,buffer*2)
    assert.equal(flags.has('tapAim'),false)
    assert.equal(flags.has('offsetTap'),mode==='fixed')
    assert.equal(start.x+props.get('--tap-x'),start.startX)
    assert.equal(start.y+props.get('--tap-y'),start.startY)
    for(const delta of [-.01,.01]){
      const d=radius+delta
      assert.equal(movedFromPress({clientX:start.x-d,clientY:start.y},start,buffer),delta>0)
      assert.equal(movedFromPress({clientX:start.startX+d,clientY:start.startY},start,buffer),delta>0)
    }
  }
})

test('touch wheel presets retain their original reach and mouse drags stay independent',()=>{
  for(const [skillWheel,expected] of [['quick',78],['normal',110],['precise',155],['custom',135]]){
    const settings={skillWheel,skillRadius:135}
    assert.equal(wheelRadius(settings,166,50,true),expected/2)
    assert.equal(wheelRadius(settings,166,50,false),55)
  }
})
test('hero wheels override global sensitivity and inherit it again when cleared',()=>{
  const settings={skillWheel:'custom',skillRadius:122,aimByHero:{
    166:{mode:'custom',radius:65},152:{mode:'precise'},112:{mode:'custom',radius:175}
  }}
  assert.equal(wheelPercent(settings,166),65)
  assert.equal(wheelPercent(settings,152),155)
  assert.equal(wheelPercent(settings,112),175)
  assert.equal(wheelPercent(settings,105),122)
  delete settings.aimByHero[166]
  assert.equal(wheelPercent(settings,166),122)
})
test('bad local storage never produces an invalid skill radius',()=>{
  const settings={skillWheel:'quick',aimByHero:{166:{mode:'constructor'},152:null}}
  for(const id of [166,152])assert.equal(wheelPercent(settings,id),78)
  for(const radius of [0,64,176,NaN,'80',null]){
    settings.aimByHero[166]={mode:'custom',radius}
    assert.equal(wheelPercent(settings,166),110)
  }
  assert.equal(wheelPercent({},166),110)
})

test('touch press skips aimed, targeted and charged skills on every hero',()=>{
  assert.deepEqual(wheelControls.touchCast,['press','release'])
  assert.deepEqual(wheelControls.noTarget,['cancel','move'])
  assert.deepEqual(wheelControls.dashDirections,['target','move'])
  const slots={105:[1],106:[2],109:[2],110:[1],114:[0,2],117:[2],118:[1],129:[0,1],
    153:[0],166:[1],167:[0,2],169:[0],174:[1],184:[0,2],193:[2],537:[2]}
  for(const hero of heroes){
    assert.deepEqual([0,1,2].filter(i=>unaimedSkill(hero,i)),slots[hero.id]||[],hero.name)
    for(const key of Object.keys(commonSkills)){
      assert.equal(unaimedSkill(hero,3,key),!['smite','flash','teleport'].includes(key),hero.name+' '+key)
    }
  }
})

test('minimap sensitivity follows the recommended APK skills and restores valid choices',()=>{
  assert.deepEqual(wheelControls.minimapAim.skills,{112:[2],137:['ultimate'],169:['ultimate'],179:[3,'ultimate']})
  assert.deepEqual(wheelControls.minimapAim.labels,{stable:'New Version',direct:'Old Version'})
  assert.equal(restoreSettings({minimapAim:'outdated'}).minimapAim,'stable')
  assert.equal(restoreSettings({minimapAim:'direct'}).minimapAim,'direct')
  const enabled=[]
  for(const hero of heroes)for(let i=0;i<hero.skills.length;i++){
    if(minimapWheel(hero,i,'stable'))enabled.push([hero.id,i])
    assert.equal(minimapWheel(hero,i,'direct'),undefined)
  }
  assert.deepEqual(enabled.sort(),[[112,1],[169,2]])
})

test('fine corrections keep the radius, do not drift and work in either contact order',()=>{
  const hero=heroes.find(h=>h.id===169)
  for(const first of [true,false])for(const sign of [-1,1]){
    const move=minimapWheel(hero,2,'stable')
    const start=wheelDrag(-55,0,60,true)
    assert.deepEqual(move(start,first),start)
    const finger=wheelDrag(-60,2*sign,60,true)
    const adjusted=move(finger,true)
    assert.ok(adjusted.y*sign>.6&&adjusted.y*sign<.7)
    assert.equal(adjusted.fraction,1)
    assert.ok(Math.abs(Math.hypot(adjusted.x,adjusted.y)-60)<1e-9)
    for(let i=0;i<90;i++)assert.deepEqual(move(finger,true),adjusted)
    assert.deepEqual(move(finger,false),adjusted)
    const reverse=wheelDrag(60,0,60,true)
    assert.equal(move(reverse,false),reverse)
    assert.equal(move(wheelDrag(0,0,60,true),false).fraction,0)
    assert.equal(move(finger,false),finger)
  }
})

test('a single thumb retains direct steering, and entering Cancel resets the adjustment',()=>{
  const move=minimapWheel(heroes.find(h=>h.id===112),1,'stable')
  for(let i=0;i<20;i++){
    const input=wheelDrag(45,i,60,true)
    assert.equal(move(input,false),input)
  }
  const edge=wheelDrag(100,0,60,true)
  assert.ok(move(edge,true).cancel)
  const raw=wheelDrag(50,-1,60,true)
  assert.deepEqual(move(raw,true),raw)
  assert.ok(move(wheelDrag(50,0,60,true),true).y<0)
  const over=wheelDrag(50,1,60,false,5,45)
  assert.equal(move(over,true),over)
  assert.deepEqual(move(raw,true),raw)
})

test('fine aim survives a protected Cancel crossing until the hold actually finishes',()=>{
  const hero=heroes.find(h=>h.id===169)
  for(const edge of [true,false])for(const hold of [98,99]){
    const adjust=minimapWheel(hero,2,'stable'),guard=cancelGuard(99)
    function move(x,y,t,over=false){
      const raw=wheelDrag(x,y,60,edge,over?0:100,40)
      const wasActive=guard.state(t)==='active'
      guard.move(raw.cancel,t)
      return adjust(raw,true,{wasActive,active:guard.state(t)==='active'})
    }
    move(-60,0,0)
    const aimed=move(-60,2,10)
    const pending=move(-90,3,20,true)
    assert.ok(Math.abs(aimed.y-pending.y)<1e-9)
    // No sample is delivered between entering and leaving Cancel.
    const returned=move(-60,2,20+hold)
    if(hold===98)assert.deepEqual(returned,aimed)
    else assert.deepEqual(returned,wheelDrag(-60,2,60,edge,100,40))
  }
})
