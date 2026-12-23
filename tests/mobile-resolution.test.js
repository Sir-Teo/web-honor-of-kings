import test from 'node:test'
import assert from 'node:assert/strict'
import {mobileResolution} from '../web/mobile-resolution.js'

function display(quality,canvas=false){
  const resolution=mobileResolution(quality,canvas)
  let now=0
  resolution.sample(now)
  return (frames,dt)=>{
    const changes=[]
    for(let i=0;i<frames;i++){
      const scale=resolution.sample(now+=dt)
      if(scale!=null)changes.push(scale)
    }
    return changes
  }
}

test('Canvas can spread routine poses after a costly draw, excluding idle time and stale measurements',()=>{
  for(const canvas of [true,false]){
    const r=mobileResolution('standard',canvas)
    r.sample(0)
    r.painted(21)
    assert.equal(r.busyDraw(50),false)
    r.sample(50)
    r.painted(73)
    assert.equal(r.busyDraw(72),false)
    assert.equal(r.busyDraw(84),canvas)
    assert.equal(r.busyDraw(300),false)
    r.reset(84)
    assert.equal(r.busyDraw(120),false)
  }
})

test('mobile rendering tolerates isolated stalls, a suspended tab and normal 60–120 Hz frames',()=>{
  const run=display('standard')
  for(const dt of [8,11,16.67]){
    assert.deepEqual(run(120,dt),[])
    assert.deepEqual(run(1,170),[])
    assert.deepEqual(run(20,34),[])
    assert.deepEqual(run(1,8000),[])
  }
})

test('sustained slow frames reduce resolution in bounded steps and restore it gradually',()=>{
  for(const quality of ['standard','high','eco']){
    const run=display(quality)
    const scales=quality==='high'?[.875,.75]:[.8,2/3]
    assert.deepEqual(run(30,33),[])
    assert.deepEqual(run(200,33),scales)
    assert.deepEqual(run(240,16),[])
    assert.deepEqual(run(400,16),[scales[0],1])
    assert.deepEqual(run(500,16),[])
  }
})

test('severe sustained misses step down early without counting stalls across recovery or suspension',()=>{
  const run=display('standard')
  for(const gap of [16,8000]){
    assert.deepEqual(run(7,50),[])
    assert.deepEqual(run(1,gap),[])
  }
  assert.deepEqual(run(7,50),[])
  assert.deepEqual(run(1,50),[.8])
  // The first frame after resizing establishes a new baseline.
  assert.deepEqual(run(8,50),[])
  assert.deepEqual(run(1,50),[2/3])
  assert.deepEqual(run(200,50),[])
  assert.deepEqual(run(600,16),[.8,1])
})

test('Canvas sheds work within four very slow frames, then samples the new scale independently',()=>{
  for(const quality of ['standard','high','eco']){
    const run=display(quality,true)
    const [first,second]=quality==='high'?[.875,.75]:[.8,2/3]
    assert.deepEqual(run(3,60),[])
    assert.deepEqual(run(1,60),[first])
    // Re-establish the clock, then exercise a slower but less severe fight.
    assert.deepEqual(run(1,60),[])
    assert.deepEqual(run(7,40),[])
    assert.deepEqual(run(1,40),[second])
    assert.deepEqual(run(180,60),[])
    assert.deepEqual(run(600,16),[first,1])
  }
})

test('Canvas recognizes sustained overload despite brief dips below 40 ms',()=>{
  const canvas=display('standard',true),webgl=display('standard')
  for(const run of [canvas,webgl]){
    for(const dt of [60,50,42,30,33,57,44])assert.deepEqual(run(1,dt),[])
  }
  assert.deepEqual(canvas(1,45),[.8])
  assert.deepEqual(webgl(1,45),[])
})

test('late touch delivery and three slow Canvas frames skip one detail level, then recover gradually',()=>{
  for(const quality of ['standard','high','eco']){
    const controller=mobileResolution(quality,true)
    const [first,second]=quality==='high'?[.875,.75]:[.8,2/3]
    for(const t of [0,45,90])assert.equal(controller.sample(t),undefined)
    controller.touch(50,90)
    assert.equal(controller.sample(135),second)
    const recovery=[]
    for(let i=1;i<=600;i++){
      const scale=controller.sample(135+16*i)
      if(scale!=null)recovery.push([i,scale])
    }
    // Each step starts with a baseline, then six 750 ms windows.
    const step=1+6*Math.ceil(750/16)
    assert.deepEqual(recovery,[[step,first],[step*2,1]])
  }
})

test('a touch waiting two ticks speeds up Canvas relief only during consecutive overruns',()=>{
  function trial({quality='standard',canvas=true,first=40,second=55,wait=70,age=0,reset=false}={}){
    const controller=mobileResolution(quality,canvas)
    let now=0
    controller.sample(now)
    // Put the first overrun in the last slot of the circular history.
    for(let i=0;i<15;i++)controller.sample(now+=16)
    assert.equal(controller.sample(now+=first),undefined)
    controller.touch(now-age-wait,now-age)
    if(reset)controller.reset(now)
    return controller.sample(now+second)
  }
  for(const quality of ['standard','eco','high']){
    assert.equal(trial({quality}),quality==='high' ? .75 : 2/3)
  }
  assert.equal(trial({canvas:false}),undefined)
  assert.equal(trial({age:144}),2/3)
  assert.equal(trial({age:145}),undefined)
  assert.equal(trial({reset:true}),undefined)
  for(const wait of [-1,40,66,250,500])assert.equal(trial({wait}),undefined)
  for(const gap of [16,1000/30,35,250]){
    assert.equal(trial({first:gap}),undefined)
    assert.equal(trial({second:gap}),undefined)
  }
})

test('Canvas requires recent input lag from the current viewing session',()=>{
  for(const stamp of [501,541,290]){
    const controller=mobileResolution('standard',true)
    for(const t of [405,450,495])controller.sample(t)
    controller.touch(stamp,540)
    assert.equal(controller.sample(540),undefined)
    assert.equal(controller.sample(585),.8)
  }
  const controller=mobileResolution('standard',true)
  // Even a real delay expires after 200 ms. A fast frame also breaks
  // the run of consecutive misses, and a resize forgets the prior lag.
  controller.sample(0)
  controller.sample(40)
  controller.touch(0,40)
  for(const t of [60,80,105,150,195,240])assert.equal(controller.sample(t),undefined)
  controller.reset(240)
  controller.touch(240,300)
  for(const t of [300,360,376,421])assert.equal(controller.sample(t),undefined)
  controller.touch(360,421)
  controller.reset(421)
  for(const t of [466,511,556])assert.equal(controller.sample(t),undefined)
  assert.equal(controller.sample(601),.8)
})

test('a delayed combat drag catches uneven Canvas overload without reacting to a single hitch',()=>{
  function trial({quality='standard',canvas=true,wait=30,age=0,drag=true,gaps=[49,33,41],reset=false}={}){
    const controller=mobileResolution(quality,canvas)
    let now=0
    controller.sample(now)
    // The intervening frame wraps to slot zero in the timing history.
    for(let i=0;i<15;i++)controller.sample(now+=16)
    for(const dt of gaps.slice(0,-1))assert.equal(controller.sample(now+=dt),undefined)
    controller.touch(now-age-wait,now-age,drag)
    if(reset)controller.reset(now)
    return controller.sample(now+gaps.at(-1))
  }
  assert.equal(trial(),2/3)
  assert.equal(trial({quality:'high',gaps:[38,42]}),.75)
  assert.equal(trial({quality:'eco',wait:25,age:158}),2/3)
  assert.equal(trial({age:159}),undefined)
  assert.equal(trial({reset:true}),undefined)
  assert.equal(trial({drag:false}),undefined)
  assert.equal(trial({canvas:false}),undefined)
  for(const wait of [-1,0,24,250,3000])assert.equal(trial({wait}),undefined)
  for(const gaps of [[36,33,43],[39,25,60],[39,16,60],[80,33,33],[33,33,200],[33,180,33],[50,250,50]])
    assert.equal(trial({gaps}),undefined)
})

test('Canvas recognizes an abrupt slowdown during a drag only after a smooth baseline',()=>{
  function run(frames,baseline,first,second,drag=true){
    const controller=mobileResolution('standard',true)
    let now=0
    controller.sample(now)
    for(let i=0;i<frames;i++)assert.equal(controller.sample(now+=baseline),undefined)
    assert.equal(controller.sample(now+=first),undefined)
    controller.touch(now-30,now,drag)
    return controller.sample(now+second)
  }
  assert.equal(run(15,16,30,37),2/3)
  assert.equal(run(14,16,30,37),undefined)
  assert.equal(run(15,16,30,37,false),undefined)
  assert.equal(run(15,16,30,36),undefined)
  assert.equal(run(15,16,25,60),undefined)
  assert.equal(run(15,16,33,35),undefined)
  assert.equal(run(15,21,30,50),undefined)
  assert.equal(run(12,33,33,120),undefined)
})

test('two busy Canvas draws can delay a turn even when neither frame exceeds 35 ms',()=>{
  function turn({canvas=true,quality='standard',drag=true,wait=30,frames=15,baseline=16,
    first=28,second=34,a=23,b=29,reset=false,age=0}={}){
    const controller=mobileResolution(quality,canvas)
    let now=0
    controller.sample(now)
    for(let i=0;i<frames;i++){
      controller.painted(now+8)
      assert.equal(controller.sample(now+=baseline),undefined)
    }
    if(a!=null)controller.painted(now+a)
    assert.equal(controller.sample(now+=first),undefined)
    controller.touch(now-age-wait,now-age,drag)
    if(reset)controller.reset(now)
    if(b!=null)controller.painted(now+b)
    return controller.sample(now+second)
  }
  assert.equal(turn(),2/3)
  // Recorded steering intervals. The second draw ends before the
  // interval pair has consumed two full simulation ticks.
  assert.equal(turn({first:27.3,second:37.7,a:22.4,b:28.2}),2/3)
  assert.equal(turn({quality:'high',frames:16}),.75)
  assert.equal(turn({quality:'eco',frames:33,age:165}),2/3)
  // Idle time, one expensive frame, a late timer, and a missing
  // completion must never be counted as two busy battlefield draws.
  for(const options of [{a:8,b:12},{a:21},{b:21},{a:29},{b:35},{a:null},{b:null},
    {first:25},{second:25,b:22},{frames:14},{baseline:21},{reset:true},{second:250},
    {drag:false},{canvas:false},{wait:24},{wait:250},{age:166}]){
    assert.equal(turn(options),undefined,JSON.stringify(options))
  }
})

test('an isolated long paint or a paused view cannot supply the time for a Canvas reduction',()=>{
  const run=display('standard',true)
  for(const gap of [16,250,5000]){
    assert.deepEqual(run(3,225),[])
    assert.deepEqual(run(1,gap),[])
    assert.deepEqual(run(1,55),[])
    assert.deepEqual(run(20,16),[])
  }
  for(let i=0;i<6;i++){
    assert.deepEqual(run(1,150),[])
    assert.deepEqual(run(3,16),[])
  }
})

test('Canvas reacts to sustained uneven frame times before a full slow window',()=>{
  for(const quality of ['standard','high','eco']){
    const webgl=display(quality),canvas=display(quality,true)
    const scales=quality==='high'?[.875,.75]:[.8,2/3]
    for(const scale of scales){
      // Clear prior timings, then miss 12 of 16 frames without any
      // individual draw reaching the separate 40 ms severe threshold.
      for(const run of [webgl,canvas]){
        assert.deepEqual(run(1,4000),[])
        for(let i=0;i<4;i++){
          assert.deepEqual(run(1,16),[])
          assert.deepEqual(run(i===3?2:3,33),[])
        }
      }
      assert.deepEqual(webgl(1,33),[])
      assert.deepEqual(canvas(1,33),[scale])
    }
    assert.deepEqual(canvas(240,16),[])
    assert.deepEqual(canvas(400,16),[scales[0],1])
  }
})

test('Canvas ignores brief bursts, isolated long draws and time before suspension',()=>{
  const run=display('standard',true)
  assert.deepEqual(run(11,35),[])
  assert.deepEqual(run(1,5000),[])
  assert.deepEqual(run(5,35),[])
  assert.deepEqual(run(1,185),[])
  assert.deepEqual(run(80,16),[])
  // Even with enough samples, wait at least 400 ms before switching.
  assert.deepEqual(run(1,5000),[])
  assert.deepEqual(run(4,12),[])
  assert.deepEqual(run(14,26),[])
  assert.deepEqual(run(1,26),[.8])
})

test('Canvas detects a slow fight across a window boundary and drops older misses',()=>{
  const run=display('standard',true)
  assert.deepEqual(run(38,16),[])
  // The first five slow frames finish the normal 750 ms window.
  assert.deepEqual(run(5,33),[])
  assert.deepEqual(run(4,16),[])
  assert.deepEqual(run(6,33),[])
  assert.deepEqual(run(1,33),[.8])
  assert.deepEqual(run(1,16),[])
  assert.deepEqual(run(10,33),[])
  assert.deepEqual(run(12,16),[])
  assert.deepEqual(run(8,33),[])
})

test('WebGL reacts to delayed input during uneven slow frames and recovers one step at a time',()=>{
  for(const quality of ['standard','high']){
    const controller=mobileResolution(quality)
    const scales=quality==='standard'?[.8,2/3]:[.875,.75]
    let now=0
    for(const expected of scales){
      controller.sample(now)
      const gaps=[48,36,51,31,46,29,53,34]
      for(const dt of gaps.slice(0,-1))assert.equal(controller.sample(now+=dt),undefined)
      controller.touch(now-60,now)
      assert.equal(controller.sample(now+=gaps.at(-1)),expected)
      // A resize starts a new frame history and forgets the late event.
      for(const dt of gaps)assert.equal(controller.sample(now+=dt),undefined)
    }
    const recovery=[]
    for(let i=0;i<600;i++){
      const scale=controller.sample(now+=16)
      if(scale)recovery.push(scale)
    }
    assert.deepEqual(recovery,[scales[0],1])
  }
})

test('WebGL keeps detail for one hitch, steady 30 fps, expired lag and a fresh viewport',()=>{
  function trial(gaps,wait,age=0,reset=false){
    const controller=mobileResolution('standard')
    let now=0
    controller.sample(now)
    for(const dt of gaps.slice(0,-1))assert.equal(controller.sample(now+=dt),undefined)
    controller.touch(now-age-wait,now-age)
    if(reset)controller.reset(now)
    return controller.sample(now+gaps.at(-1))
  }
  const slow=[50,34,50,34,50,34,50,34]
  for(const wait of [-1,0,39,250,1000])assert.equal(trial(slow,wait),undefined)
  assert.equal(trial(slow,40,166),undefined)
  assert.equal(trial(slow,40,0,true),undefined)
  assert.equal(trial(slow,40,165),.8)
  assert.equal(trial([230,33,33,33,33,33,33,33],60),undefined)
  assert.equal(trial([60,60,60,60,60,16,16,16],60),undefined)
  assert.equal(trial(Array(8).fill(1000/30),60),undefined)
  assert.equal(trial([60,60,60,60,60,60,60,300],60),undefined)
})

test('a device below 4 fps drops to the lowest detail while separate suspensions never do',()=>{
  for(const canvas of [false,true]){
    assert.deepEqual(display('standard',canvas)(8,400),[2/3])
    assert.deepEqual(display('high',canvas)(3,250),[.75])
    const paused=display('standard',canvas)
    for(let i=0;i<6;i++){
      assert.deepEqual(paused(2,400),[])
      assert.deepEqual(paused(1,16),[])
    }
    assert.deepEqual(display('standard',canvas)(8,5000),[])
  }
})
