import {healingEffects} from './healing-effects.js'
import {sanctuaryEffects} from './sanctuary-effects.js'
import {recallEffects} from './recall-effects.js'
import {spawnEffects} from './spawn-effects.js'
import {golemBuffs} from './golem-buffs.js'
import {laneCoins} from './lane-coins.js'
import {portalEffects} from './portal-effects.js'
import {smiteEffects} from './smite-effects.js'
import {purifyEffects} from './purify-effects.js'
import {buffEffects} from './buff-effects.js'
import {areaEffects,areaSpells} from './area-effects.js'
import {campEffects} from './camp-effects.js'
import {tyrantEffects} from './tyrant-effects.js'
import {lightningEffects} from './lightning.js'
import {skyEffects} from './sky-effects.js'
import {frostItemEffects} from './frost-items.js'
import {roamAura} from './roam-aura.js'
import {mirrorEffects} from './mirror-effects.js'
import {rallyEffects} from './rally-effects.js'
import {starburstEffects} from './starburst-effects.js'
import {needsRescue,rescueEffects} from './rescue-effects.js'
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
import {towerShots} from './tower-shots.js'
import {battleContacts} from './contact-effects.js'

// Each group owns its effect pool for both teams, including mirror matches.
// Items can inflict freeze or lightning even without a matching hero.
const groups=[
  ['tyrant',tyrantEffects],
  ['camps',campEffects],
  ['contacts',battleContacts],
  ['echo',echoEffects,537],['divine',divineEffects,537,110],
  ['ranged',rangedEffects,109,184,118,112],['lightning',lightningEffects],
  ['garuda',garudaEffects,110],['bow',bowEffects,169],['yu',yuEffects,174],
  ['hammer',wuyanEffects,117],['mech',mechEffects,114],['qiao',qiaoEffects,106],
  ['daji',dajiSpells,109],['song',songEffects,184],['time',timeEffects,118],
  ['gao',gaoEffects,153],['dian',dianEffects,129],['halberd',halberdEffects,123],
  ['wukong',wukongEffects,167],['arthur',arthurEffects,166],['slam',slamModels,105],
  ['kaizer',kaizerEffects,193],['spear',spearModels,538],['fire',flameModels,142],
  ['winter',winterEffects,152],['luban',lubanEffects,112],['lane',laneShots],['towers',towerShots]
]

// Effects consume projected shots and the same actor positions as the field.
// The simulation alone has no display-only objects such as the flying fan.
export function battleSkills(scene,game,camera,canvas,{point:displayPoint,flight},elevation=()=>0){
  const fx={},ids=game.heroes.map(u=>u.hero.id)
  const queue=groups.filter(([key,,...owners])=>key==='winter'||!owners.length||owners.some(id=>ids.includes(id)))
  // Spawn and fountain trails are visible immediately. Load them first
  // on Canvas, then the local hero's effects and equipped common skill.
  let buffData
  const buffs=()=>buffData??=fetch('assets/buff-spells.json').then(r=>r.json())
  const opening=[['spawn',spawnEffects],['buffs',()=>buffEffects(scene,game,camera,displayPoint,buffs())]]
  const shared=[['healing',()=>healingEffects(scene,game,camera,displayPoint)],
    ['recall',recallEffects],['portal',portalEffects],['coins',laneCoins],
    ['crystals',()=>golemBuffs(scene,game,displayPoint)],['sanctuary',sanctuaryEffects]]
  const spells=new Set(game.heroes.map(u=>u.common))
  if(spells.has('cleanse'))shared.push(['cleanse',()=>purifyEffects(scene,game,camera,buffs())])
  if(spells.has('smite'))shared.push(['smite',smiteEffects])
  if(areaSpells.some(key=>spells.has(key)))shared.push(['area',areaEffects])
  queue.unshift(...opening)
  queue.push(...shared)
  async function load([name,create]){
    fx[name]=await create(scene,game,camera,canvas)
  }
  // The WebGL loading screen accounts for all of these jobs. Canvas can
  // start play immediately with the sprite fallback and load two at a time.
  function preload(){
    return queue.map(group=>['lightning','tyrant','camps','crystals','towers','cleanse'].includes(group[0])?load(group).catch(console.warn):load(group))
  }
  function stream(disposed){
    const {common,hero}=game.player
    const priority=group=>{
      if(opening.includes(group))return 0
      if(group.includes(hero.id))return 1
      const key=group[0]
      if(key==='healing'||key==='recall'||key===common||
          key==='area'&&areaSpells.includes(common)||key==='portal'&&common==='teleport')return 2
      return 3
    }
    queue.sort((a,b)=>priority(a)-priority(b))
    async function next(){
      while(queue.length&&!disposed())await load(queue.shift()).catch(console.warn)
    }
    return Promise.all([next(),next()])
  }
  let loadingStarburst=false
  let loadingFrost=false,loadingAura=false,loadingMirror=false,loadingRally=false,loadingRescue=false,loadingSky=false
  function draw(hidden,visible,models,reduced,aspect){
    // Preload with the basic gem so the upgraded aura can play immediately.
    // Replays carry the recipient's entry time without reconstructing gear.
    if(!loadingAura&&game.heroes.some(u=>u.roam||u.sharedAura)){
      loadingAura=true
      load(['roamAura',roamAura]).catch(console.warn)
    }
    fx.roamAura?.(hidden,visible,displayPoint,reduced)
    if(!loadingMirror&&game.heroes.some(u=>u.roam?.skill?.name==='Mirror Domain'||u.mirrorEnd>game.time||u.mirrorRevealedUntil>game.time)){
      loadingMirror=true
      load(['mirror',mirrorEffects]).then(()=>game.onReplayAsset?.()).catch(console.warn)
    }
    fx.mirror?.(hidden,visible,displayPoint,reduced,flight.time)
    if(!loadingRally&&game.heroes.some(u=>u.roam?.skill?.name==='Rally'||u.rallyUntil>game.time)){
      loadingRally=true
      load(['rally',rallyEffects]).then(()=>game.onReplayAsset?.()).catch(console.warn)
    }
    fx.rally?.(hidden,visible,displayPoint,reduced,flight.time)
    if(!loadingRescue&&needsRescue(game)){
      loadingRescue=true
      load(['rescue',rescueEffects]).then(()=>game.onReplayAsset?.()).catch(console.warn)
    }
    fx.rescue?.(hidden,visible,displayPoint,reduced,elevation)
    if(!loadingStarburst&&game.heroes.some(u=>u.roam?.skill?.name==='Starburst'||u.link||u.starPulse)){
      loadingStarburst=true
      load(['starburst',starburstEffects]).then(()=>game.onReplayAsset?.()).catch(console.warn)
    }
    fx.starburst?.(hidden,visible,displayPoint,reduced,elevation)
    // These items aren't equipped at spawn. Keep the existing field
    // fallback while their mobile tier loads or if the download fails.
    if(!loadingFrost&&(game.heroes.some(u=>u.defenseItems?.has(13310)||u.defenseItems?.has(1336))||
      game.replay&&game.fx.some(f=>f.frostItem||f.kind==='frostFlight'))){
      loadingFrost=true
      load(['frostItems',frostItemEffects]).then(()=>game.onReplayAsset?.()).catch(console.warn)
    }
    if(!loadingSky&&!reduced&&game.heroes.some(u=>u.weapons?.has(11311)||u.weapons?.has(1157)||u.skyUntil>game.time)){
      loadingSky=true
      load(['sky',skyEffects]).then(()=>game.onReplayAsset?.()).catch(console.warn)
    }
    fx.sky?.(hidden,visible,displayPoint,reduced,flight.time)
    fx.frostItems?.(hidden,visible,models,reduced,flight.time)
    fx.luban?.(visible,flight,reduced)
    fx.winter?.(hidden,visible,reduced,flight,displayPoint)
    fx.bow?.(visible,flight,reduced)
    fx.ranged?.(visible,aspect,flight)
    fx.echo?.(hidden,visible,reduced,flight)
    fx.divine?.(visible,flight.time,fx.echo?.wish)
    fx.lightning?.(visible,reduced,flight)
    fx.tyrant?.(visible,reduced,hidden)
    fx.camps?.(visible,reduced,hidden)
    fx.garuda?.(hidden,visible,reduced,displayPoint,flight)
    fx.yu?.(hidden,visible,displayPoint,flight,fx.contacts?.ready,reduced)
    fx.hammer?.(hidden,visible,reduced,models,displayPoint,flight.time)
    fx.mech?.(hidden,visible,displayPoint,flight.time,reduced,models)
    fx.qiao?.(hidden,visible,reduced,displayPoint,flight)
    fx.daji?.(hidden,visible,reduced,displayPoint,flight)
    fx.song?.(hidden,visible,displayPoint,reduced,flight)
    fx.time?.(hidden,visible,displayPoint,reduced,flight)
    fx.gao?.(hidden,visible,displayPoint,reduced,flight)
    fx.dian?.(hidden,visible,models,displayPoint,reduced,flight.time)
    fx.halberd?.(hidden,visible,models,reduced,displayPoint,flight.time)
    fx.wukong?.(hidden,visible,models,reduced,displayPoint,flight.time)
    fx.arthur?.(hidden,visible,displayPoint,flight.time,reduced)
    fx.slam?.(hidden,visible,displayPoint,flight.time,models,reduced)
    fx.kaizer?.(hidden,visible,displayPoint,flight.time,reduced)
    fx.spear?.(displayPoint,flight.time,hidden,visible,reduced,flight.travelTime)
    fx.fire?.(hidden,visible,flight,reduced)
    fx.lane?.(visible,flight)
    fx.towers?.(visible,flight,reduced)
    fx.contacts?.draw(visible,reduced,flight)
    fx.smite?.(visible,reduced)
    fx.crystals?.(hidden,visible,reduced)
    fx.buffs?.(hidden,visible,reduced)
    fx.cleanse?.(hidden,visible,displayPoint,reduced,elevation)
    fx.area?.(visible,reduced,hidden,displayPoint,elevation)
    fx.healing?.(hidden,visible,reduced)
    fx.portal?.(hidden,visible,reduced)
    fx.coins?.(visible,reduced)
    fx.sanctuary?.(visible,reduced)
    fx.spawn?.(hidden,visible,reduced,flight.time)
    fx.recall?.(hidden,visible,reduced)
  }
  return {preload,stream,draw,fx}
}
