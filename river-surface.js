import {RepeatWrapping} from './lib/three.module.min.js'

// Center_texA includes the riverbed, bridge and banks in a single image.
// Use the blue-green channel separation inside the two river reaches to
// displace only submerged texels, preserving the original painted detail.
export function riverSurface(material,normal){
  normal.wrapS=normal.wrapT=RepeatWrapping
  material.addEventListener('dispose',()=>normal.dispose())
  const clock={value:-1},rings={value:new Float32Array(36)},count={value:0}
  const clip=material.onBeforeCompile
  material.onBeforeCompile=shader=>{
    clip(shader)
    Object.assign(shader.uniforms,{waterTime:clock,waterRings:rings,ringCount:count,waterNormal:{value:normal}})
    shader.vertexShader='varying vec2 riverPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      riverPoint=(modelMatrix*vec4(position,1.0)).xz;
    `)
    shader.fragmentShader=`
      varying vec2 riverPoint;
      uniform float waterTime;
      uniform sampler2D waterNormal;
      uniform vec3 waterRings[12];
      uniform int ringCount;
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=riverPoint;
      float along=p.x+p.y;
      float across=p.x-p.y;
      vec3 bed=diffuseColor.rgb;
      // Derivatives must be sampled before the shoreline branch.
      vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv);
      vec2 dx=dFdx(p),dy=dFdy(p);
      float water=smoothstep(0.012,0.038,min(bed.g,bed.b)-bed.r)
        *smoothstep(0.65,0.93,bed.b/max(bed.g,0.001))
        *(1.0-smoothstep(0.14,0.21,bed.b));
      if(waterTime>=0.0 && water>0.0 && abs(across)<12.0 &&
         along>30.0 && along<170.0 && abs(along-100.0)>5.0){
        float t=waterTime;
        // Drift two scales of BakedWaterNoise downstream, transposing the
        // second layer's axes and normal components together.
        vec2 swell=textureGrad(waterNormal,p/13.0-t*vec2(.038,.027),dx/13.0,dy/13.0).rg;
        vec2 chop=textureGrad(waterNormal,p.yx/6.0-t*vec2(.041,.019),dx.yx/6.0,dy.yx/6.0).gr;
        vec2 slope=(swell-.5)*3.0+(chop-.5)*1.7;
        vec2 wave=clamp(slope*16.0,-1.0,1.0);
        float crest=0.0;
        for(int i=0;i<12;i++){
          if(i>=ringCount)break;
          vec2 delta=p-waterRings[i].xy;
          float d=length(delta);
          float age=waterRings[i].z;
          float edge=d-(0.32+age*2.7)+0.065*(wave.x+wave.y);
          float weight=(1.0-smoothstep(0.0,0.30,abs(edge)))*(1.0-age);
          slope+=delta/max(d,0.01)*weight*sin(9.0*edge)*0.13;
          crest+=weight*weight*(0.6+0.4*wave.x);
        }
        vec3 shifted=textureGrad(map,vMapUv+slope*vec2(0.00996,-0.00996),du,dv).rgb;
        shifted=clamp(shifted,bed*0.5,bed*1.55);
        float facing=dot(slope,vec2(-.6,-.8));
        // Keep specular flashes off the desaturated edges of bank stones.
        float glint=smoothstep(.065,.132,facing)*smoothstep(.36,.68,1.0-bed.r/max(bed.b,.001));
        vec3 lit=shifted*(1.0+2.2*facing)+glint*vec3(.045,.080,.095);
        diffuseColor.rgb=mix(bed,lit+min(crest,1.0)*vec3(0.025,bed.g*1.65,bed.b*1.7),water);
      }
    `)
  }
  const wakes=[]
  return (t,heroes,hidden,visible,reduced)=>{
    clock.value=reduced?-1:t
    count.value=0
    if(reduced){wakes.length=0;return}
    for(let i=wakes.length-1;i>=0;i--){
      const w=wakes[i]
      if(t-w.at>=1||t<w.at||hidden.has(w.hero)||w.hero.life!==w.life||!visible(w))wakes.splice(i,1)
    }
    for(const h of heroes){
      if(!h.moving||hidden.has(h)||!visible(h)||Math.abs(h.x-h.y)>12||
        Math.abs(h.x+h.y-100)<5||h.x+h.y<30||h.x+h.y>170)continue
      if(h.leap||h.nimbus||h.halberd||h.launchedUntil>t||h.rising>t||[110,118,184].includes(h.hero.id))continue
      const last=wakes.findLast(w=>w.hero===h)
      if(last&&(t-last.at<.26||Math.hypot(h.x-last.x,h.y-last.y)<1))continue
      if(wakes.length>=12)wakes.shift()
      wakes.push({hero:h,life:h.life,x:h.x,y:h.y,at:t})
    }
    for(const w of wakes){
      const i=count.value++*3
      rings.value[i]=w.x
      rings.value[i+1]=w.y
      rings.value[i+2]=t-w.at
    }
  }
}
