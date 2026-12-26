import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {assigned} from '../web/lanes.js'
import {nextCamp} from '../web/camp-route.js'
import {openingWalk} from '../web/route-stop.js'

function setup(lane='Jungle'){
  const g=new Match(assigned(heroes[0],lane)),p=g.player
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  g.time=40
  for(const c of g.camps)g.golem(c,0)
  const camp=(buff,team=0)=>g.camps.find(c=>c.side===team&&c.buff===buff)
  const kill=(c,u=p)=>g.hurt(u,c,c.hp,false,true)
  const clear=c=>{
    Object.assign(p,c.spawn)
    kill(c)
  }
  return {g,p,camp,kill,clear}
}

test('only the last member of a witnessed first pack offers a walk, regardless of kill order',()=>{
  for(const headFirst of [true,false]){
    const {g,camp,clear}=setup()
    const [head,cub]=camp('cheetah').wild.pack
    clear(headFirst?head:cub)
    assert.equal(nextCamp(g),undefined)
    clear(headFirst?cub:head)
    assert.equal(nextCamp(g),camp('boar'))
    assert.equal(g.input.order,undefined)
    g.time+=9
    assert.equal(nextCamp(g),undefined)
  }
  for(const reason of ['lane','enemy','ally','fog','repeat']){
    const {g,p,camp,kill}=setup(reason==='lane'?'Mid Lane':'Jungle')
    const c=camp('azure',reason==='enemy'?1:0)
    Object.assign(p,c.spawn)
    if(reason==='repeat')c.life++
    if(reason==='fog')g.concealed=()=>true
    kill(c,reason==='ally'?g.heroes[1]:p)
    assert.equal(nextCamp(g),undefined,reason)
  }
})

test('the circuit skips a witnessed clear but never reveals a missing monster in fog',()=>{
  for(const seen of [false,true]){
    const {g,camp,clear,kill}=setup()
    const c=camp('lizard')
    clear(camp('azure'))
    assert.equal(nextCamp(g),c)
    g.concealed=()=>!seen
    kill(c,g.heroes[5])
    assert.equal(nextCamp(g),seen?camp('cheetah'):c)
    g.concealed=()=>false
    assert.equal(nextCamp(g),seen?camp('cheetah'):c)
  }
})

test('new combat cancels the suggestion but a final airborne venom hit preserves it',()=>{
  const {g,p,camp,kill}=setup(),c=camp('lizard')
  Object.assign(p,c.spawn,{x:c.x+5})
  c.aggro=p
  g.golem(c,0)
  g.time=c.monsterStrike.at
  g.golem(c,0)
  assert.ok(g.shots.some(s=>s.venom))
  kill(c)
  const hp=p.hp
  assert.equal(nextCamp(g),camp('cheetah'))
  for(let i=0;i<10;i++)g.tick(1/30)
  assert.ok(p.hp<hp)
  assert.equal(nextCamp(g),camp('cheetah'))
  g.hurt(g.heroes[5],p,1,false,true)
  assert.equal(nextCamp(g),undefined)
})

test('next camp hides in danger and yields to manual targeting and the level four rotation',()=>{
  const {g,p,camp,clear}=setup()
  clear(camp('azure'))
  for(const [object,values] of [[g,{practice:true,replay:true,botPlayer:true,winner:0,time:120}],
    [p,{hp:1,level:4,life:p.life+1}],[g.settings,{lastHitHints:false}],
    [g.input,{order:{},lock:{},movePreview:{},aiming:true,camera:{}}]]){
    for(const [key,value] of Object.entries(values)){
      const old=object[key]
      object[key]=value
      assert.equal(nextCamp(g),undefined,key)
      object[key]=old
      assert.equal(nextCamp(g),camp('lizard'),key)
    }
  }
  const enemy=g.heroes[5]
  Object.assign(enemy,camp('azure').spawn)
  assert.equal(nextCamp(g),undefined)
  g.concealed=v=>v===enemy
  assert.equal(nextCamp(g),camp('lizard'))
  Object.assign(p,camp('lizard').spawn)
  assert.equal(nextCamp(g),undefined)
})

test('an expired, replaced or interrupted suggestion never takes over on release',()=>{
  for(const change of ['new clear','new route','steer','expiry','touch','keyboard']){
    const {g,p,camp,clear,kill}=setup()
    clear(camp('azure'))
    const nodes={strong:{},time:{},svg:{style:{}}},button={hidden:true,querySelector:key=>nodes[key],
      setAttribute(key,value){this[key]=value}}
    const orders={available:()=>false}
    let lift,press,replacement
    const bind=(button,use,read)=>{lift=use;press=read}
    const update=openingWalk(button,g,orders,bind,()=>{
      if(change==='new clear')kill(camp('lizard'),g.heroes[1])
      if(change==='new route'){g.order({x:50,y:50});replacement=g.input.order}
      if(change==='steer')g.input.move.x=1
      if(change==='expiry')g.time+=9
      return true
    },()=>true)
    update(change==='keyboard')
    assert.equal(button.hidden,change==='keyboard')
    assert.match(update.campLabel(),/^Lizard · ~\d+s$/)
    assert.match(button['aria-label'],/^Walk to Lizard, about/)
    const plan=press()
    assert.ok(plan&&!plan.risk&&!g.input.order)
    if(change==='keyboard')update.followCamp({})
    else lift({},plan)
    if(change==='touch'||change==='keyboard'){
      assert.ok(g.input.order.avoid&&!g.input.order.attackMove)
      assert.ok(dist(g.input.order.goal,camp('lizard').spawn)<p.range)
      assert.equal(orders.campPlan,null)
      g.stopAttacks()
      assert.equal(nextCamp(g),undefined)
    }else assert.equal(g.input.order,replacement,change)
  }
})
