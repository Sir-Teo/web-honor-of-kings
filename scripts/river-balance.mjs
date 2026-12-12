// Control for the human player's shopping, rotation and movement decisions.
import {loadSimulation,withSeed,heroes} from './simulation.mjs';
const {Game}=await loadSimulation();
const seeds=process.argv.length>2?process.argv.slice(2).map(Number):[42,73];
for(const seed of seeds)for(const hero of [...heroes,"oriel"])withSeed(seed,()=>{
  const g=new Game(hero,'river');
  g.player.player=false;
  const actors=team=>g.units.filter(u=>u.team===team&&u.heroId);
  const teams=['blue','red'];
  for(let i=0;i<1800*1000/66 && !g.matchResult;i++){
    g.updateNativeLogic(66);g.updateNativeActors(66);
  }
  const hud=g.snapshot();
  console.log(JSON.stringify({seed,hero,seconds:Math.round(g.sceneState().time),winner:g.matchResult,captures:g.watch.snapshot().totals,
    kills:[hud.blueKills,hud.redKills],towers:[hud.blueTowers,hud.redTowers],
    items:teams.map(t=>actors(t).map(u=>u.inventory.length)),rosters:teams.map(t=>actors(t).map(u=>u.name))}));
});
