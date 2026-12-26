import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {minimap} from '../web/minimap.js'

const label=(camp,text)=>[camp.side,camp.buff,text]

// Record the actual minimap labels, ignoring river clocks. The expanded
// canvas doubles its resolution but keeps the same drawing coordinates.
function campMap(t){
  const g=new Match(heroes[0]),labels=[]
  const ctx={
    canvas:{width:240,clientWidth:120},drawImage(){},save(){},restore(){},strokeText(){},
    translate(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}},
    fillText(text,x,y){
      const camp=g.camps.find(c=>x===c.spawn.x*2.4&&y===c.spawn.y*2.4)
      if(camp)labels.push(label(camp,text))
    }
  }
  globalThis.Image=class {}
  globalThis.document={createElement:()=>({dataset:{},getContext:()=>ctx,addEventListener(){}})}
  t.after(()=>{delete globalThis.Image;delete globalThis.document})
  const radar=minimap(ctx,{},g,{},g,null,{key:'jungle',until:0,points:[g.player.spawn]})
  function clocks(expanded){
    ctx.canvas.width=expanded?480:240
    radar.measure()
    radar.draw(ctx,0,0,100,100)
    return labels.splice(0)
  }
  return {g,clocks}
}

test('expanded minimap shows one public opening timer per camp, compact map only imminent buffs',t=>{
  const {g,clocks}=campMap(t)
  const camps=g.camps.filter(c=>!c.wild?.small)
  g.time=14
  assert.deepEqual(clocks(false),[])
  assert.deepEqual(clocks(true),camps.map(c=>label(c,'16')))
  g.time=15
  assert.deepEqual(clocks(false),camps.filter(c=>!c.wild).map(c=>label(c,'15')))
  g.time=899/30
  assert.deepEqual(clocks(true),camps.map(c=>label(c,'1')))
  g.time=30
  assert.deepEqual(clocks(true),[])
})

test('only a witnessed final kill starts the expanded pack clock, even after scouting',t=>{
  const {g,clocks}=campMap(t)
  const [head,cub]=g.camps.find(c=>c.buff==='cheetah').wild.pack
  g.time=30
  for(const witnessed of [true,false]){
    for(const c of [head,cub])g.golem(c,0)
    Object.assign(g.player,head.spawn)
    g.hurt(g.player,head,1e6)
    assert.deepEqual(clocks(true),[])
    if(!witnessed)Object.assign(g.player,g.player.spawn)
    g.hurt(g.heroes[5],cub,1e6)
    assert.equal(head.deadUntil,g.time+head.respawn)
    g.scout(g.player,head.spawn,5,1)
    assert.deepEqual(clocks(true),witnessed?[label(head,'70')]:[])
    g.time=head.deadUntil-1
    assert.deepEqual(clocks(false),[])
    assert.deepEqual(clocks(true),witnessed?[label(head,'1')]:[])
    g.time=head.deadUntil
    assert.deepEqual(clocks(true),[])
  }
})
