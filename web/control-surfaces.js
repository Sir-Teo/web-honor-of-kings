// Use the original rig, UVs and diffuse map. Only the controlled model gets
// these uniforms, even when the underlying textures are shared between actors.
function install(body,texture){
  const surface={value:texture},amount={value:0}
  body.traverse(part=>{
    if(!part.isSkinnedMesh||!part.material.map)return
    const material=part.material,lighting=material.onBeforeCompile
    const program=material.customProgramCacheKey()+'-control'
    material.customProgramCacheKey=()=>program
    material.onBeforeCompile=(shader,renderer)=>{
      lighting.call(material,shader,renderer)
      shader.uniforms.controlMap=surface
      shader.uniforms.controlAmount=amount
      shader.fragmentShader=`
        uniform sampler2D controlMap;
        uniform float controlAmount;
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        if(controlAmount>0.0){
          vec3 mineral=texture2D(controlMap,vMapUv).rgb;
          float lightness=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
          vec3 detail=mineral*(.62+1.45*lightness);
          diffuseColor.rgb=mix(diffuseColor.rgb,detail,controlAmount);
        }
      `)
    }
    material.needsUpdate=true
  })
  return {surface,amount}
}

export function releaseSurface(body){
  if(body.control)body.control.amount.value=0
}

export function holdSurface(body,u,t,maps){
  const stone=u.petrifiedUntil>t
  const map=u.hp&&!(u.moonUntil>t)&&(stone?maps.stone:u.frozen>t&&maps.ice)
  if(!map){releaseSurface(body);return false}
  const control=body.control??=install(body,map)
  control.surface.value=map
  // Hero_Hurt_Shihua stores an effect factor of 0.85.
  control.amount.value=stone?.85:1
  // On first sight, sample a valid pose before holding it. Never retain
  // a recycled minion's death or a monster's previous life.
  return !!body.last&&body.last!=='Dead'&&body.last!=='Dead_Suit'
}
