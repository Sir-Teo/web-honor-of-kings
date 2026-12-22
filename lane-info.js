export const positions=[
  ['Clash Lane','clash',12,23,'Ranged minions give extra XP before 4:00. Contest the Teleportation Sprite.'],
  ['Jungle','jungle',30,43,'Start at the Azure Golem. Camps spawn at 0:30.'],
  ['Mid Lane','mid',50,50,'Clear the middle wave and rotate to the river.'],
  ['Roaming','roam',57,72,'Join your Farm Lane ally and help nearby teammates.'],
  ['Farm Lane','farm',83,83,'Ranged minions give extra gold before 4:00. Contest the Fire Falcon.']
]
export function laneSymbol(name,selected=false){
  const [,key]=positions.find(([lane])=>lane===name)
  return 'assets/select-'+key+(selected?'-gold':'')+'.png'
}
