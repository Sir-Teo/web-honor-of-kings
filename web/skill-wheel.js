const presets={quick:78,normal:110,precise:155}
export const wheelModes=[...Object.keys(presets),'custom']
export const validMode=mode=>wheelModes.includes(mode)
export const radiusPercent=value=>Number.isInteger(value)&&value>=65&&value<=175?value:presets.normal

export function wheelPercent(settings,id){
  const entry=settings.aimByHero?.[id]
  const local=validMode(entry?.mode)
  const mode=local?entry.mode:settings.skillWheel
  if(!validMode(mode))return presets.normal
  return mode==='custom'?radiusPercent(local?entry.radius:settings.skillRadius):presets[mode]
}

export function wheelRadius(settings,id,width,touch){
  return width*(touch?wheelPercent(settings,id):presets.normal)/100
}
