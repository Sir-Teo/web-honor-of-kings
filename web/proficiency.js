// Local 5v5 progression. Each successive badge costs 100, 300, 1000, 2000.
const thresholds=[0,100,400,1400,3400]
export const earned=winner=>winner===0?20:10

export function proficiency(total=0){
  const tier=thresholds.filter(min=>total>=min).length
  return {total,tier,next:thresholds[tier],start:thresholds[tier-1]}
}

export function emblem(total,loading=false){
  const {tier,next}=proficiency(total)
  const label='Proficiency '+tier+' · '+total+(next?' / '+next:'')+' points'
  const pennant=loading?',url(assets/proficiency-loading'+(next?'':'-max')+'.png)':''
  return `<i class="proficiency" role="img" aria-label="${label}" title="${label}" style="background-image:url(assets/proficiency-${tier}.png)${pennant}"></i>`
}
