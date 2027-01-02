import{T as x,k as p,o as d,p as g,x as h}from"./chunk-VZUO5AUZ.js";var a={heroes:[105,106,109,112,114,117,118,123,129,142,152,153,166,167,169,174,184,193,538],color:[.11999999731779099,.10000000149011612,.10000000149011612],alpha:.5,width:.04,offset:[.25,.75,.5],cloud:[.7799999713897705,.7799999713897705,.7799999713897705]};var y=[-24,60,14],N={color:[8,19,44],opacity:.54},S=.0045,l=y.map(e=>e/Math.hypot(...y)),f=[1.03,.94,.81],s=[.96,.99,1.08],v=[1.08,1.13,1.19],m=[.7,.69,.76],o=e=>"vec3("+e.map(t=>t.toFixed(8)).join(",")+")";function L(e){let t=this.unitLight||a;e.uniforms.skinOffset={value:t.offset},e.uniforms.skinCloud={value:t.cloud};let r=`varying vec3 vSkinLight;
`;e.vertexShader=r+`uniform vec3 skinOffset;
`+e.vertexShader.replace("#include <skinning_vertex>",`
    #include <skinning_vertex>
    vec3 skinN=mat3(modelMatrix)*objectNormal;
    skinN*=inversesqrt(max(0.000001,dot(skinN,skinN)));
    vec3 offset=skinOffset;
    float level=clamp(offset.y-transformed.x*offset.x,0.0,1.0);
    float weight=mix(offset.z,1.0,level*level);
    float facing=clamp(dot(skinN,${o(l)}),0.0,1.0);
    vec3 vertical=skinN.y>0.0?${o(v)}:${o(m)};
    vSkinLight=mix(${o(s)},vertical,skinN.y*skinN.y)+${o(f)}*(weight*facing);
  `),e.fragmentShader=r+`uniform vec3 skinCloud;
`+e.fragmentShader.replace("#include <map_fragment>",`
    #include <map_fragment>
    diffuseColor.rgb*=skinCloud;
  `).replace("#include <color_fragment>",`
    #include <color_fragment>
    diffuseColor.rgb*=vSkinLight;
  `)}async function z(){let e=await fetch("./assets/hero-matcap.bin");if(!e.ok)throw Error("Missing hero reflection data");let t=await e.arrayBuffer(),r=[],c=0;for(let i=128;i>=1;i>>=1){let u=new Uint8Array(t,c,i*i*4);r.push({data:u,width:i,height:i}),c+=u.length}if(c!==t.byteLength)throw Error("Unexpected hero reflection size");let n=new x(r[0].data,128,128);return n.mipmaps=r,n.wrapS=n.wrapT=p,n.minFilter=g,n.magFilter=d,n.needsUpdate=!0,n}var k=.55;function R(e){let t=this.heroLight;Object.assign(e.uniforms,{heroLight:{value:t.map},heroMatcap:{value:t.cap},heroGlow:{value:t.glow},heroOffset:{value:t.offset},heroSurface:{value:new h(t.gloss,t.metalness)}});let r=`varying vec4 vReflection; varying vec2 vIncident;
`;e.vertexShader=r+`uniform vec3 heroOffset;
`+e.vertexShader.replace("#include <project_vertex>",`
    #include <project_vertex>
    vec3 worldN=normalize(mat3(modelMatrix)*objectNormal);
    vec3 eyeN=mat3(viewMatrix)*worldN;
    vec3 ray=normalize(mvPosition.xyz);
    vec3 projected=cross(ray,eyeN);
    float grazing=1.0-clamp(dot(eyeN,-ray),0.0,1.0);
    float level=clamp(heroOffset.y-transformed.x*heroOffset.x,0.0,1.0);
    float weight=mix(heroOffset.z,1.0,level*level);
    vReflection=vec4(vec2(-projected.y,projected.x)*0.5+0.5,grazing*grazing,weight);
    vIncident=vec2(weight*max(dot(worldN,${o(l)}),0.0),worldN.y*abs(worldN.y));
  `),e.fragmentShader=r+`
    uniform sampler2D heroLight,heroMatcap;
    uniform vec3 heroGlow;
    uniform vec2 heroSurface;
  `+e.fragmentShader.replace("#include <map_fragment>",`
    #include <map_fragment>
    #ifdef FIXED_REFLECTION
      vec3 mask=vec3(1.0);
    #else
      vec3 mask=texture2D(heroLight,vMapUv).rgb;
    #endif
    float rough=1.0+vReflection.w*(mask.r*heroSurface.x-1.0);
    float metal=mask.g*heroSurface.y;
    #ifdef FIXED_REFLECTION
      vec4 env=texture2D(heroMatcap,vReflection.xy).gbar;
    #else
      vec4 env=textureLod(heroMatcap,vReflection.xy,rough*6.0).gbar;
    #endif
    env*=env*50.0;
    vec3 albedo=diffuseColor.rgb;
    vec3 f0=albedo*metal+vec3((1.0-metal)*0.04+vReflection.z*max(0.0,0.532-rough));
    vec3 vertical=vIncident.y>0.0?${o(v)}:${o(m)};
    vec3 ambient=mix(${o(s)},vertical,abs(vIncident.y));
    vec3 sun=${o(f)}*vIncident.x;
    vec3 bounce=ambient*(env.rgb*${k})+sun*(env.a*vReflection.w);
    vec3 diffuse=albedo*(1.0-max(0.0,metal-0.3))*(sun+ambient);
    diffuseColor.rgb=(diffuse+f0*bounce+albedo*heroGlow*mask.b)*${o(a.cloud)};
  `)}var j={rate:30,power:3,gain:1.7000000476837158,multiplier:2.200000047683716,atk:[[.5,0,1,.497,.196,0],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.502,.2,1,.498,.196,.973],[.50185,.18519,1,.498,.196,.88177],[.50148,.14815,1,.498,.196,.66244],[.501,.1,1,.498,.196,.39652],[.50052,.05185,1,.498,.196,.16553],[.50015,.01481,1,.498,.196,.051],[.5,0,1,.498,.196,.01822],[.5,0,1,.498,.196,0]],execute:[[.5,0,1,.497,.196,0],[.5,.1,1,.497,.196,.5],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.2,1,.497,.196,1],[.5,.19141,1,.497,.196,.96571],[.5,.16875,1,.497,.196,.8738],[.5,.13672,1,.497,.196,.74074],[.5,.1,1,.497,.196,.58299],[.5,.06328,1,.497,.196,.41701],[.5,.03125,1,.497,.196,.25926],[.5,.00859,1,.497,.196,.1262],[.5,0,1,.497,.196,.03429],[.5,0,1,.497,.196,0]]};export{a,y as b,N as c,S as d,l as e,f,s as g,v as h,m as i,L as j,z as k,k as l,R as m,j as n};
