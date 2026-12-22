import {heroes,draftPool} from './heroes.js'
import {assigned} from './lanes.js'

// Blue picks once, then the sides alternate pairs until Red's last pick.
// Team zero is always the human's team once the match loads.
const order=[0,1,1,0,0,1,1,0,0,1]
const backup={
  'Clash Lane':['Fighter','Tank','Assassin'],
  'Jungle':['Assassin','Fighter'],
  'Mid Lane':['Mage','Marksman','Support'],
  'Roaming':['Support','Tank','Fighter'],
  'Farm Lane':['Marksman','Mage']
}
const prefer=(pool,lane)=>pool.find(h=>h.lane===lane)||
  backup[lane].map(role=>pool.find(h=>h.role===role)).find(Boolean)||pool[0]

export class BanPick{
  constructor({pick,fixedLane,pool=draftPool(),opposition=draftPool(),wanted=[],banPresets=[],autoBan=false}){
    this.pools=[pool,opposition]
    this.preferred=pick
    this.wanted=wanted
    this.banPresets=banPresets
    this.autoBan=autoBan
    this.fixedLane=fixedLane
    this.seat=2
    this.first=0
    this.phase='intent'
    this.bans=[[],[]]
    this.picks=[[],[]]
    this.turn=0
    this.requested=null
    this.suggestedBan=null
    this.resetPositions()
  }
  resetPositions(){
    this.lanes=this.pools.map(pool=>[...new Set(pool.map(h=>h.lane))])
    const lane=this.fixedLane||this.preferred.lane,side=this.lanes[0]
    side.splice(side.indexOf(lane),1)
    side.splice(this.seat,0,lane)
  }
  plan(hero,seat=this.seat,first=this.first){
    if(this.phase!=='intent'||!heroes.includes(hero)||!Number.isInteger(seat)||seat<0||seat>4||![0,1].includes(first))return false
    this.preferred=hero
    this.seat=seat
    this.first=first
    this.resetPositions()
    if(this.requested!==hero||!this.canRequest)this.requested=null
    return true
  }
  // Blue picks solo, then in pairs. Red has its solo pick at the end.
  // Two allies picking in the same pair cannot get ahead of an opponent
  // by trading places.
  round(slot){return Math.floor((slot+1-this.first)/2)}
  get canRequest(){
    return (this.phase==='intent'||this.waiting)&&this.round(this.picks[0].length)<this.round(this.seat)
  }
  requestHelp(hero){
    if(!this.canRequest||!this.remaining.includes(hero)||this.phase==='intent'&&hero!==this.preferred)return false
    this.requested=hero
    return true
  }
  helpRequests(selected){
    const requests=new Map()
    if(!this.mine)return requests
    const free=this.remaining
    for(let slot=this.seat+1;slot<5;slot++){
      if(this.round(slot)===this.round(this.seat))continue
      const lane=this.lanes[0][slot]
      const hero=this.pools[0].find(h=>h.lane===lane&&h!==selected&&h!==this.preferred&&free.includes(h))
      if(hero)requests.set(slot,hero)
    }
    return requests
  }
  helpAlly(slot,selected){
    const hero=this.helpRequests(selected).get(slot)
    if(!hero)return false
    return this.#helpPick(slot,hero)
  }
  #helpPick(slot,hero){
    const lanes=this.lanes[0],earlier=this.picks[0].length
    const before=lanes[earlier]
    lanes[earlier]=lanes[slot]
    lanes[slot]=before
    this.seat=this.seat===earlier?slot:earlier
    this.requested=null
    return this.pick(hero)
  }
  get lane(){return this.lanes[0][this.seat]}
  get player(){return this.picks[0][this.seat]}
  get team(){return this.phase==='pick'?order[this.turn]^this.first:null}
  get mine(){return this.team===0&&this.picks[0].length===this.seat}
  get waiting(){return this.phase==='pick'&&!this.mine}
  get seconds(){return this.phase==='ban'?20:this.mine?30:0}
  get remaining(){
    const taken=new Set([...this.bans.flat(),...this.picks.flat()].map(h=>h.id))
    return heroes.filter(h=>!taken.has(h.id))
  }
  start(){
    if(this.phase!=='intent')return false
    this.phase='ban'
    return true
  }
  get timeoutBan(){
    if(this.phase!=='ban'||!this.autoBan)return
    return this.banPresets.find(h=>h!==this.preferred&&!this.wanted.includes(h))
  }
  // Two allies can ask the player to spend their ban. They only know
  // their own lane and the player's preferences, never the enemy pool.
  get banRequests(){
    const requests=new Map()
    if(this.phase!=='ban')return requests
    for(const [slot,lane] of this.lanes[0].entries()){
      if(slot===this.seat)continue
      const options=this.pools[0].filter(h=>h.lane===lane&&h!==this.preferred&&
        h!==this.suggestedBan&&!this.wanted.includes(h))
      // Leave the bot's first choice open whenever there is an alternative.
      const hero=options[1]||options[0]
      if(hero)requests.set(slot,hero)
      if(requests.size===2)break
    }
    return requests
  }
  suggestBan(hero){
    if(this.phase!=='ban'||hero!==null&&(!heroes.includes(hero)||hero===this.preferred))return false
    this.suggestedBan=hero
    return true
  }
  helpBan(slot){
    const hero=this.banRequests.get(slot)
    return !!hero&&this.ban(hero)
  }
  ban(hero){
    if(this.phase!=='ban'||hero!=null&&(!heroes.includes(hero)||hero===this.preferred))return false
    if(hero)this.bans[0].push(hero)
    // Keep at least two natural choices per position in this APK's small
    // roster. Allies respect the declared intent. Enemies cannot see it.
    for(let n=0;n<3;n++)for(const side of [this.first,1-this.first]){
      if(this.bans[side].length>n)continue
      const free=this.remaining
      const eligible=this.pools[side].filter(h=>free.includes(h)&&(side||h!==this.preferred)&&
        free.filter(v=>v.lane===h.lane).length>2)
      const spare=side?null:eligible.find(h=>!this.wanted.includes(h))
      const request=!side&&eligible.includes(this.suggestedBan)?this.suggestedBan:null
      this.bans[side].push(request||spare||eligible[0])
    }
    this.suggestedBan=null
    this.phase='pick'
    if(!this.remaining.includes(this.requested))this.requested=null
    return true
  }
  suggestion(){
    if(this.phase!=='pick')return
    const team=this.team,free=this.remaining
    const pool=this.pools[team].filter(h=>free.includes(h))
    const lane=this.lanes[team][this.picks[team].length]
    if(this.mine&&free.includes(this.preferred))return this.preferred
    if(this.mine){
      const next=this.wanted.find(h=>h.lane===lane&&free.includes(h))
      if(next)return next
    }
    // Avoid consuming a teammate's lane pool to fill an off-role vacancy.
    // In the ordinary case the first condition supplies a natural laner.
    const missing=side=>this.lanes[side].slice(this.picks[side].length)
    const needs=[...missing(0),...missing(1)]
    const spare=pool.filter(h=>free.filter(v=>v.lane===h.lane).length>needs.filter(l=>l===h.lane).length)
    const natural=pool.filter(h=>h.lane===lane)
    const choices=natural.length?natural:spare.length?spare:pool
    const reserve=team===0&&!this.player&&!this.mine
    return prefer(reserve?choices.filter(h=>h!==this.preferred):choices,lane)||prefer(choices,lane)
  }
  pick(hero){
    if(this.phase!=='pick'||!this.remaining.includes(hero))return false
    const team=this.team,side=this.picks[team]
    side.push(assigned(hero,this.lanes[team][side.length]))
    if(++this.turn===order.length)this.phase='ready'
    if(hero===this.requested||!this.canRequest)this.requested=null
    return true
  }
  // A fast-forward always stops at the human's decision.
  advance(skip=false){
    if(!this.waiting)return false
    do{
      if(!this.team&&this.requested)this.#helpPick(this.seat,this.requested)
      else this.pick(this.suggestion())
    }while(skip&&this.waiting)
    return true
  }
  tradePreview(slot,kind='heroes'){
    if(this.phase!=='ready'||!Number.isInteger(slot)||slot===this.seat)return
    const ally=this.picks[0][slot],me=this.player
    if(!ally||kind!=='heroes'&&kind!=='lanes')return
    const take=(hero,lane)=>assigned(heroes.find(h=>h.id===hero.id),lane)
    return kind==='lanes'?[take(me,ally.lane),take(ally,me.lane)]:
      [take(ally,me.lane),take(me,ally.lane)]
  }
  exchange(slot,kind='heroes'){
    const pair=this.tradePreview(slot,kind)
    if(!pair)return false
    // A lane trade is local to this lineup. Preserve both draft seats
    // and the lane preferences saved before matchmaking.
    const [me,ally]=pair
    this.picks[0][this.seat]=me
    this.picks[0][slot]=ally
    this.lanes[0][this.seat]=me.lane
    this.lanes[0][slot]=ally.lane
    return true
  }
  lineup(){
    if(this.phase!=='ready')return
    // matchTeams reads the first hero in each position as an ally and
    // puts the human first. Only supply the ten locked assignments.
    return {pick:this.player,pool:this.picks.flat()}
  }
}
