import {tyrantEffects} from './tyrant-effects.js'
import {lightningEffects} from './lightning.js'
import {echoEffects} from './echo-effects.js'
import {divineEffects} from './divine-effects.js'
import {rangedEffects} from './ranged-effects.js'
import {wuyanEffects} from './wuyan-effects.js'
import {yuEffects} from './yu-effects.js'
import {mechEffects} from './mech-effects.js'
import {qiaoEffects} from './qiao-effects.js'
import {dajiSpells} from './daji-effects.js'
import {songEffects} from './song-effects.js'
import {timeEffects} from './time-effects.js'
import {gaoEffects} from './gao-effects.js'
import {dianEffects} from './dian-effects.js'
import {halberdEffects} from './halberd-effects.js'
import {wukongEffects} from './wukong-effects.js'
import {garudaEffects} from './garuda-effects.js'
import {bowEffects} from './bow-effects.js'
import {winterEffects} from './winter-effects.js'
import {lubanEffects} from './luban-effects.js'
import {arthurEffects} from './arthur-effects.js'
import {slamModels} from './lian-po-effects.js'
import {kaizerEffects} from './kaizer-effects.js'
import {spearModels} from './spear-effects.js'
import {flameModels} from './flame-models.js'
import {laneShots} from './lane-shots.js'
import {battleContacts} from './contact-effects.js'

// Each group owns its effect pool for both teams, including mirror matches.
// Items can inflict freeze or lightning even without a matching hero.
const groups=[
  ['tyrant',tyrantEffects],
  ['contacts',battleContacts],
  ['echo',echoEffects,537],['divine',divineEffects,537,110],
  ['ranged',rangedEffects,109,184,118,112],['lightning',lightningEffects],
  ['garuda',garudaEffects,110],['bow',bowEffects,169],['yu',yuEffects,174],
  ['hammer',wuyanEffects,117],['mech',mechEffects,114],['qiao',qiaoEffects,106],
  ['daji',dajiSpells,109],['song',songEffects,184],['time',timeEffects,118],
  ['gao',gaoEffects,153],['dian',dianEffects,129],['halberd',halberdEffects,123],
  ['wukong',wukongEffects,167],['arthur',arthurEffects,166],['slam',slamModels,105],
  ['kaizer',kaizerEffects,193],['spear',spearModels,538],['fire',flameModels,142],
  ['winter',winterEffects,152],['luban',lubanEffects,112],['lane',laneShots]
]

export function battleSkills(scene,game,camera,canvas,displayPoint=u=>u,flight=game){
  const fx={},ids=game.heroes.map(u=>u.hero.id)
  const queue=groups.filter(([key,,...owners])=>key==='winter'||!owners.length||owners.some(id=>ids.includes(id)))
  async function load([name,create]){
    fx[name]=await create(scene,game,camera,canvas)
  }
  // The WebGL loading screen accounts for all of these jobs. Canvas can
  // start play immediately with the sprite fallback and load two at a time.
  function preload(){
    return queue.map(group=>['lightning','tyrant'].includes(group[0])?load(group).catch(console.warn):load(group))
  }
  function stream(disposed){
    const priority=group=>group.includes(game.player.hero.id)?0:1
    queue.sort((a,b)=>priority(a)-priority(b))
    async function next(){
      while(queue.length&&!disposed())await load(queue.shift()).catch(console.warn)
    }
    return Promise.all([next(),next()])
  }
  function draw(hidden,visible,models,reduced,aspect){
    fx.luban?.(visible,flight)
    fx.winter?.(hidden,visible,reduced,flight)
    fx.bow?.(visible,flight,reduced)
    fx.ranged?.(visible,aspect,flight)
    fx.echo?.(hidden,visible,reduced)
    fx.divine?.(visible)
    fx.lightning?.(visible,reduced)
    fx.tyrant?.(visible,reduced)
    fx.garuda?.(hidden,visible,reduced,displayPoint)
    fx.yu?.(hidden,visible,displayPoint,flight,fx.contacts?.ready)
    fx.hammer?.(hidden,visible,reduced,models,displayPoint,flight.time)
    fx.mech?.(hidden,visible,displayPoint)
    fx.qiao?.(hidden,visible,reduced,displayPoint)
    fx.daji?.(hidden,visible,reduced,displayPoint,flight)
    fx.song?.(hidden,visible,displayPoint,reduced,flight)
    fx.time?.(hidden,visible,displayPoint,reduced,flight)
    fx.gao?.(hidden,visible,displayPoint,reduced,flight.time)
    fx.dian?.(hidden,visible,models,displayPoint,reduced,flight.time)
    fx.halberd?.(hidden,visible,models,reduced,displayPoint,flight.time)
    fx.wukong?.(hidden,visible,models,reduced,displayPoint,flight.time)
    fx.arthur?.(hidden,visible,displayPoint)
    fx.slam?.(hidden,visible,displayPoint,flight.time,models,reduced)
    fx.kaizer?.(hidden,visible,displayPoint,flight.time)
    fx.spear?.(displayPoint,flight.time,hidden,visible)
    fx.fire?.(hidden,visible,flight)
    fx.lane?.(visible,flight)
    fx.contacts?.draw(visible,reduced)
  }
  return {preload,stream,draw,fx}
}
