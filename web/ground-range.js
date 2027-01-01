import {heroSkillStats} from './assets/hero-skill-stats.js'

// Center placement is independent of the effect radius and movement speed.
export const groundReach=(id,slot)=>heroSkillStats.heroes[id][slot].placement/1000
