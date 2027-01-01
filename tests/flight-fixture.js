import {nimbusTime,rideNimbus} from '../web/wukong.js'

// Set the remaining Recall time to bring the rider through a specific
// point on a known tick. Use the normal cast and acceleration.
export function lateFlight(u,departure,ticks=9){
  const seconds=ticks/30
  const distance=Math.hypot(u.x-u.spawn.x,u.y-u.spawn.y)
  u.recall=departure+seconds*nimbusTime(distance)/nimbusTime(seconds*32)
  if(!rideNimbus(u,departure))throw Error('Expected Nimbus')
}

// A controlled crossing for collision tests with exact hit ticks. Keep
// the rider still until departure, then cover 32 units per second. This
// isolates contact order and very fast interceptions from Recall tuning.
// Real casts and trajectory checks use rideNimbus directly.
export function linearFlight(u,departure,speed=32){
  const {x,y,spawn}=u
  const duration=Math.hypot(x-spawn.x,y-spawn.y)/speed
  u.nimbus={x,y,start:departure,duration,ramp:0,launch:1/30,jumps:[],safe:{x,y}}
  u.recall=departure+duration
  u.face={x:(spawn.x-x)/(speed*duration),y:(spawn.y-y)/(speed*duration)}
  return u.nimbus
}

// The test server exposes web/ as the site root. Share the same setup
// with browser scenarios without including test code in the game build.
export async function serveFlightFixture(page){
  const {readFile}=await import('node:fs/promises')
  const body=(await readFile(new URL(import.meta.url),'utf8')).replace('../web/wukong.js','./wukong.js')
  await page.route('**/flight-fixture.js',route=>route.fulfill({contentType:'text/javascript',body}))
}
