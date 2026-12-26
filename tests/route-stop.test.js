import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {routeStop} from '../web/route-stop.js'

function setup(t){
  const button={setAttribute(){},querySelector:()=>({}),classList:{toggle(){}}}
  globalThis.document={createElement:()=>button}
  t.after(()=>{delete globalThis.document})
  const g=new Match(heroes[0])
  Object.assign(g.player,{x:50,y:50})
  g.order({x:50.05,y:50})
  const stop=routeStop({insertBefore(){}},g,()=>true)
  stop.update(false)
  return {g,stop,press:()=>stop.tap({target:button}),button}
}

test('a visible Stop still consumes the tap when a new order arrives before the next paint',t=>{
  const {g,stop,press,button}=setup(t)
  assert.equal(button.hidden,false)
  assert.equal(stop.tap({target:{}}),undefined)
  g.order({x:52,y:50})
  const replacement=g.input.order
  const tap=press()
  // Without an action the fixed stick immediately steers at the press point.
  assert.ok(tap)
  assert.equal(tap.valid(),false)
  stop.update(false)
  tap.activate()
  assert.equal(g.input.order,replacement)
})

test('a Stop press remains valid when walking into the queued leg',t=>{
  const {g,press,button}=setup(t)
  g.order({x:52,y:50},null,true,true)
  const tap=press()
  g.followOrder(1/30)
  assert.ok(g.input.order.attackMove)
  tap.activate()
  assert.equal(g.input.order,null)
  assert.ok(button.hidden)
})
