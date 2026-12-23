import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bombDigit,clockParts,fluxHand,overheadTimer} from '../web/sun-clock.js'
import {placeBars} from '../web/health.js'

const data=JSON.parse(readFileSync(new URL('../web/assets/sun-clocks.json',import.meta.url)))
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' vs '+b)
const rad=Math.PI/180
function parts(t,{field=true,low=false,enemy=false,reduced=false}={}){
  const layers={}
  clockParts(data,t,field,low,enemy,reduced,(key,scale,y,yaw,alpha,rgb)=>{
    layers[key]={scale,y,yaw,alpha,rgb}
  })
  return layers
}

test('Time Bomb follows the sheet curve and holds the size until the final step',()=>{
  const digit=t=>bombDigit(data.digits,t)
  assert.deepEqual([0,.95,.96,1.96,1.99,2.99].map(t=>digit(t).digit),[3,3,2,2,1,1])
  assert.equal(digit(-.01),undefined)
  assert.equal(digit(3),undefined)
  near(digit(1.4).scale,digit(1.99).scale)
  near(digit(1.995).scale,digit(2.004).scale)
  assert.ok(digit(2.005).scale>1.6)
  assert.deepEqual(bombDigit(data.digits,1,true),{digit:2,u:1,v:0,scale:1,alpha:1})
  assert.deepEqual(Object.keys(parts(1,{field:false})),['timer'])
  assert.deepEqual(parts(3,{field:false}),{})
})

for(const low of [false,true]){
  test('Time Lapse tracks both hands and only warns opponents, eco='+low,()=>{
    const a=parts(1,{low}),b=parts(4.95,{low,enemy:true})
    near(a.hour.yaw,-82*rad)
    near(a.minute.yaw,-162*rad)
    near(b.hour.yaw,-89.9*rad)
    near(b.minute.yaw,-(90+4.95*72)*rad)
    assert.ok(!a.warning&&b.warning.alpha>.95)
    assert.ok(!a.tip)
    assert.equal(!!b.tip,!low)
    assert.equal(!!a.band,!low)
    assert.deepEqual(parts(5,{low,enemy:true}),{})
    const steady=parts(4.95,{low,reduced:true})
    assert.equal(steady.tip,undefined)
    near(steady.hour.yaw,b.hour.yaw)
    near(steady.dial.yaw,parts(1,{low,reduced:true}).dial.yaw)
  })
  test('Time Flux rotates for exactly the rewind window, eco='+low,()=>{
    near(fluxHand(data,1,false,low).angle,177*rad)
    assert.equal(fluxHand(data,2,false,low),undefined)
    assert.deepEqual(fluxHand(data,1,true,low).rgb,[255,0,0])
    assert.equal(fluxHand(data,1,false,low).rgb[2],255)
  })
}

test('A bomb keeps a stable place above HP and takes precedence over Time Flux',()=>{
  const u={kind:'hero',hero:{id:118},hp:600,bomb:{until:6},flux:{until:7}}
  const bar=t=>{
    const b={x:160,y:15,width:90,u,timer:overheadTimer(u,t,90)}
    placeBars([b],u,t,[],false,{left:0,right:300,bottom:35,width:300})
    return b
  }
  const early=bar(5),late=bar(5.8)
  assert.ok(early.timer.bomb&&early.timerTop>early.timer.height)
  assert.equal(early.y,late.y)
  assert.equal(bar(6).timer.bomb,false)
  assert.equal(bar(7).timer,undefined)
})
