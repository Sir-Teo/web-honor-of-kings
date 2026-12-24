import{a as R,c as fe,e as de}from"./chunk-R4GMJGSX.js";import{b as J}from"./chunk-MXUSRCT3.js";import{$,B as oe,C as V,D as _,F as ie,G as Y,P as q,T as se,W as ce,Y as le,d as N,k as U,l as ee,n as te,o as H,r as re,s as ne,w as K,y as ae,z as O}from"./chunk-6TNL77M4.js";import{L as Z}from"./chunk-CS747M3U.js";function ue(r,a){a.wrapS=a.wrapT=U,r.addEventListener("dispose",()=>a.dispose());let e={value:-1},c={value:new Float32Array(36)},o={value:0},d=r.onBeforeCompile;r.onBeforeCompile=i=>{d(i),Object.assign(i.uniforms,{waterTime:e,waterRings:c,ringCount:o,waterNormal:{value:a}}),i.vertexShader=`varying vec2 riverPoint;
`+i.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      riverPoint=(modelMatrix*vec4(position,1.0)).xz;
    `),i.fragmentShader=`
      varying vec2 riverPoint;
      uniform float waterTime;
      uniform sampler2D waterNormal;
      uniform vec3 waterRings[12];
      uniform int ringCount;
    `+i.fragmentShader.replace("#include <map_fragment>",`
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
    `)};let n=[];return(i,s,g,p,f)=>{if(e.value=f?-1:i,o.value=0,f){n.length=0;return}for(let t=n.length-1;t>=0;t--){let l=n[t];(i-l.at>=1||i<l.at||g.has(l.hero)||l.hero.life!==l.life||!p(l))&&n.splice(t,1)}for(let t of s){if(!t.moving||g.has(t)||!p(t)||Math.abs(t.x-t.y)>12||Math.abs(t.x+t.y-100)<5||t.x+t.y<30||t.x+t.y>170||t.leap||t.nimbus||t.halberd||t.launchedUntil>i||t.rising>i||[110,118,184].includes(t.hero.id))continue;let l=n.findLast(h=>h.hero===t);l&&(i-l.at<.26||Math.hypot(t.x-l.x,t.y-l.y)<1)||(n.length>=12&&n.shift(),n.push({hero:t,life:t.life,x:t.x,y:t.y,at:i}))}for(let t of n){let l=o.value++*3;c.value[l]=t.x,c.value[l+1]=t.y,c.value[l+2]=i-t.at}}}var me=144,j=1.5,Q=1.5;function pe(r,a,e){for(let c=0;c<r.length;c++){let{normal:{x:o,y:d,z:n},constant:i}=r[c];if(o*a[o<0?e:e+3]+d*a[d<0?e+1:e+4]+n*a[n<0?e+2:e+5]+i<0)return!1}return!0}function Te(r,a,e){let c=r.attributes.position.array,o=r.index.array,d=new ae,n=new K,{min:i,max:s}=d,g=[],p=[];for(let m=0;m<o.length;){let b=m,y=Math.min(b+me,o.length);for(g.push(b),d.makeEmpty();m<y&&(n.fromArray(c,o[m]*3),!(m!==b&&(n.x<i.x-j||n.x>s.x+j||n.z<i.z-j||n.z>s.z+j)));m+=3)d.expandByPoint(n),d.expandByPoint(n.fromArray(c,o[m+1]*3)),d.expandByPoint(n.fromArray(c,o[m+2]*3));a&&d.expandByScalar(a),i.toArray(p,p.length),s.toArray(p,p.length)}let f=g.length,t=new Float32Array(p),l=new Uint8Array(f).fill(1);g.push(o.length);let h=new _(o.slice(),1).setUsage(ne);return r.setIndex(h),(m,b)=>{let y=f,S=0;for(let u=0;u<f;u++){let x=!m||pe(m.planes,t,u*6)||b&&pe(b.planes,t,u*6)?1:0;x!==l[u]?(l[u]=x,y===f&&(y=u)):y===f&&x&&(S+=g[u+1]-g[u])}if(y===f)return;let T=S;for(let u=y;u<f;u++)if(l[u]){let x=g[u];for(;u+1<f&&l[u+1];)u++;let F=g[u+1];h.array.set(o.subarray(x,F),T),T+=F-x}if(r.setDrawRange(0,T),e&&(e.visible=T>0),T>S){let u=Math.min(S,h.updateRanges[0]?.start??S);h.clearUpdateRanges(),h.addUpdateRange(u,T-u),h.needsUpdate=!0}}}function ge(){let r=new se,a=new K,e=new O,c=new O,o=!1;function d(n){if(!n){let i=o;return o=!1,i}if(o&&a.distanceToSquared(n.position)<=Q*Q&&e.equals(n.projectionMatrix))return!1;o=!0,a.copy(n.position),e.copy(n.projectionMatrix),n.updateMatrixWorld(),r.setFromProjectionMatrix(c.multiplyMatrices(e,n.matrixWorldInverse));for(let i of r.planes)i.constant+=Q;return!0}return{frustum:r,update:d}}function he(){let r=[],a=ge(),e=ge();function c(d,n=0,i){d.index.count>=me*8&&r.push(Te(d,n,i))}function o(d,n){let i=a.update(d),s=e.update(n);if(!(!i&&!s))for(let g of r)g(d&&a.frustum,n&&e.frustum)}return{add:c,update:o}}var ve=new Uint8Array([255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,134,134,134,134,134,134,255,255,255,255,255,255,255,255,255,134,96,75,75,75,75,96,134,255,255,255,255,255,255,255,134,96,75,75,75,75,75,75,96,134,255,255,255,255,255,134,96,75,75,75,75,75,75,75,75,96,134,255,255,255,255,134,75,75,75,75,75,75,75,75,75,75,134,255,255,255,255,134,75,75,75,75,75,75,75,75,75,75,134,255,255,255,255,134,75,75,75,75,75,75,75,75,75,75,134,255,255,255,255,134,75,75,75,75,75,75,75,75,75,75,134,255,255,255,255,134,96,75,75,75,75,75,75,75,75,96,134,255,255,255,255,255,134,96,75,75,75,75,75,75,96,134,255,255,255,255,255,255,255,134,96,75,75,75,75,96,134,255,255,255,255,255,255,255,255,255,134,134,134,134,134,134,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255]),we=new Uint8Array([169,106,153,90,165,102,149,86,43,231,27,216,39,228,24,212,137,75,184,122,133,71,180,118,12,200,59,247,8,196,55,243,161,98,145,82,173,110,157,94,34,224,20,208,47,235,30,220,129,66,177,114,141,78,188,126,3,192,50,239,16,204,63,251]);var Me={grass:1,tree:.5,canopy:.5};var Ne={density:12,span:112,zero:64,precision:32},Se=[.43,.48,.59];async function xe(r){let a=await new $().loadAsync(R+r+".webp");return a.colorSpace=re,a}async function G(r,a){let e=await fetch(R+r,{signal:a});if(!e.ok)throw Error("Missing terrain "+r);return r.endsWith(".json")?e.json():e.arrayBuffer()}var be=`
  uniform float windTime;
  vec2 gust(vec2 p){
    float phase=dot(p,vec2(.39,.16))-windTime*1.8;
    float strength=.55+.45*sin(phase*.47+sin(p.y*.31-windTime*.6));
    return vec2(1.,.41)*strength*(.45+.55*sin(phase));
  }
`;function Ce(r,a){r.onBeforeCompile=e=>{e.uniforms.windTime=a,e.vertexShader=be+e.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      if(windTime>=0.0){
        float crown=smoothstep(.55,4.8,position.y);
        transformed.xz+=gust(position.xz)*(.16*crown);
      }
    `)}}async function Ae(r){let[{profiles:a,sections:e},c]=await Promise.all([G("canopy.json",r),G("canopy.bin",r).then(p=>new Uint8Array(p))]),o=e.reduce((p,f)=>p+f[1],0),d=e.reduce((p,f)=>p+f[1]*f[2],0);if(d+o/2!==c.length)throw Error("Invalid tree weights");let n=new Int16Array(o*4),i=new Uint8Array(o*2),s=0,g=0;for(let[p,f,t,l,h,m,b]of e){let{frequency:y,phase:S}=a[p];for(let T=0;T<f;T++,s++){let u=t?c[g+T]/255:1,x=t===2?c[g+f+T]/255:1;n[4*s]=Math.round(h*x*32767),n[4*s+1]=Math.round(m*x*32767),n[4*s+2]=Math.round(b*x*32767),n[4*s+3]=Math.round((l+u*S*3.14)*128),i[2*s]=y*100,i[2*s+1]=c[d+(s>>1)]>>(s&1)*4&15}g+=t*f}return s=0,(p,f)=>{let t=s+f;p.setAttribute("branchWind",new _(n.subarray(s*4,t*4),4)),p.setAttribute("leafMotion",new _(i.subarray(s*2,t*2),2)),s=t}}function _e(r,a){r.onBeforeCompile=e=>{e.uniforms.windTime=a,e.vertexShader=`
      uniform float windTime;
      attribute vec4 branchWind;
      attribute vec2 leafMotion;
      varying vec3 treeLight;
    `+e.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      // The APK uses red for phase, not bend strength. These meshes
      // lack the normals for edge flutter and disable branch bending.
      if(windTime>=0.0){
        float t=windTime*(leafMotion.x*.01)+branchWind.w/128.;
        vec3 waves=cos(t*vec3(1.,.375,.05));
        transformed+=branchWind.xyz*(dot(waves,vec3(.333))/32767.);
      }
      float light=leafMotion.y/15.;
      treeLight=mix(vec3(.55,.68,.79),vec3(1.65,2.08,1.38),light);
    `),e.fragmentShader=`varying vec3 treeLight;
`+e.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      diffuseColor.rgb*=treeLight;
    `)}}function ke(r,a){let e=new q(ve,16,16,H);e.magFilter=e.minFilter=te;let c=new q(we,8,8,H);c.wrapS=c.wrapT=U,e.needsUpdate=c.needsUpdate=!0,r.addEventListener("dispose",()=>{e.dispose(),c.dispose()});let o={value:new Float32Array(20)},d={value:0},n={value:0},i=`
    uniform vec2 heroCenters[10];
    varying vec2 grassPoint;
  `;return r.onBeforeCompile=s=>{Object.assign(s.uniforms,{windTime:a,heroCenters:o,heroCount:d,brushCount:n,grassCoverage:{value:e},grassDither:{value:c}}),s.vertexShader=be+i+`
      attribute vec2 grassMask;
      uniform int heroCount;
    `+s.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      float tip=windTime<0.0?0.0:grassMask.y;
      float flutter=sin(dot(position.xz,vec2(1.35,.9))-windTime*2.2);
      vec2 bend=.13*gust(position.xz)+vec2(.045,.018)*flutter*(1.+grassMask.x);
      for(int i=0;i<10;i++){
        if(i>=heroCount)break;
        vec2 delta=position.xz-heroCenters[i];
        bend+=delta*(1.0-smoothstep(0.1,2.0,dot(delta,delta)));
      }
      bend*=inversesqrt(1.0+dot(bend,bend)*2.0);
      transformed.xz+=tip*bend;
      transformed.y-=tip*dot(bend,bend);
      grassPoint=transformed.xz;
    `),s.fragmentShader=i+`
      uniform int brushCount;
      uniform sampler2D grassCoverage;
      uniform sampler2D grassDither;
    `+s.fragmentShader.replace("#include <alphatest_fragment>",`
      #include <alphatest_fragment>
      if(brushCount>0){
        vec2 nearest=vec2(2.0);
        for(int i=0;i<10;i++){
          if(i>=brushCount)break;
          vec2 delta=grassPoint-heroCenters[i];
          if(dot(delta,delta)<dot(nearest,nearest))nearest=delta;
        }
        float coverage=texture2D(grassCoverage,nearest/3.6+0.5).r;
        if(coverage<texture2D(grassDither,gl_FragCoord.xy/8.0).r)discard;
      }
    `)},(s,g,p,f)=>{let t=0,l=o.value.length;for(let h of s){if(t===l)break;if(g.has(h)||!p(h))continue;let m=Z(h);if(f&&!m)continue;let b=m?t:l-2;m?t+=2:l-=2,o.value[b]=h.x,o.value[b+1]=h.y}o.value.copyWithin(t,l),n.value=t/2,d.value=f?0:(t+o.value.length-l)/2}}function Be(r){r.onBeforeCompile=a=>{let e=`varying vec3 gatePoint;
`;a.vertexShader=e+a.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      gatePoint=position;
    `),a.fragmentShader=e+a.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      vec3 face=cross(dFdx(gatePoint),dFdy(gatePoint));
      float sun=max(0.0,dot(normalize(face),normalize(vec3(-24.,60.,14.))));
      diffuseColor.rgb*=vec3(.16,.19,.25)+vec3(.45,.44,.4)*sun;
    `)}}function Pe(r){let a=r.onBeforeCompile;r.onBeforeCompile=e=>{a.call(r,e),e.vertexShader=e.vertexShader.replace("#include <beginnormal_vertex>","vec3 objectNormal=vec3(0.0,1.0,0.0);"),e.fragmentShader=e.fragmentShader.replace("#include <shadowmap_pars_fragment>",`
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
    `).replace("#include <opaque_fragment>",`
      float occlusion=1.0-getShadowMask();
      outgoingLight=diffuseColor.rgb*mix(vec3(1.0),vec3(${Se.join(",")}),occlusion);
      #include <opaque_fragment>
    `)}}function De(r,a){let e=G("scene.json",a);return Promise.all([xe("sky"),e,de(R+"scene.bin",e,a),r!=="eco"&&G("grass.bin",a),r!=="eco"&&new $().loadAsync(R+"water-normal.webp"),r==="high"&&Ae(a).catch(()=>null),e.then(async c=>(a?.throwIfAborted(),Promise.all(Array.from(fe(c,r),async o=>[o,await xe(o)]))))])}async function He(r,a,e,c=!1,o,d=De(e,o)){let[n,i,s,g,p,f,t]=await d;o?.throwIfAborted();let l=c?le:V,h=new l({map:a,side:N});h.onBeforeCompile=v=>{v.fragmentShader=v.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      if (max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b) < 0.004) discard;
    `)},r.background=new oe(1190967);let m={value:-1},b=p&&ue(h,p);n.wrapS=n.wrapT=ee,n.repeat.set(7,7);let y=new Y(new ce(420,420),new V({map:n}));y.rotation.x=-Math.PI/2;let S=60,T=Math.sqrt(1-J**2)/J;y.position.set(50,-S,41.5-(S-10)*T),y.name="Horizon",r.add(y);let u=new Map([["ground",h]]);for(let[v,w]of t)w.wrapS=w.wrapT=U,u.set(v,new l({map:w,side:N,alphaTest:.4}));let x=new Map,F=he(),z=0,I=0,X;for(let{key:v,count:w,indices:k,name:A}of i){let D=v==="ground",W=D?16384:2048,B=new Int16Array(s,z,w*5),L=new Float32Array(w*3),E=new Float32Array(w*2);for(let M=0;M<w;M++)L[M*3]=50+B[M*5]/(256*1.11),L[M*3+1]=B[M*5+1]/(256*1.11)-(D?.04:0),L[M*3+2]=50-B[M*5+2]/(256*1.11),E[M*2]=B[M*5+3]/W,E[M*2+1]=B[M*5+4]/W;z+=w*10;let P=new ie;P.setAttribute("position",new _(L,3)),P.setAttribute("uv",new _(E,2)),P.setIndex(new _(new Uint16Array(s,z,k).slice(),1)),z+=k*2;let C=new Y(P,u.get(v));/MYHD(Tree_|Foliage)/.test(A)&&(C.material.alphaTest=.23),g&&A.includes("InteractiveGrass")?(P.setAttribute("grassMask",new _(new Uint8Array(g,I,w*2),2,!0)),I+=w*2,X??=ke(C.material,m),x.set(v,"grass")):e!=="eco"&&A.startsWith("PGD_railRed_01_04_")?(Be(C.material),x.set(v,"gate")):f&&A.includes("MYHDTree_")?(f(P,w),_e(C.material,m),x.set(v,"tree")):e==="high"&&/MYHD(Tree_|Foliage)/.test(A)&&(Ce(C.material,m),x.set(v,"canopy")),C.matrixAutoUpdate=!1,F.add(P,Me[x.get(v)],C),C.receiveShadow=c,C.name=A,r.add(C)}if(c)for(let[v,w]of u){Pe(w);let k=v==="ground"?"river":x.get(v)||"prop";w.customProgramCacheKey=()=>k}if(g&&I!==g.byteLength)throw Error("Invalid grass masks");if(z!==s.byteLength)throw Error("Invalid terrain buffers");return(v,w,k,A,D,W,B)=>{F.update(W,B),b&&(m.value=D?-1:v,X?.(w,k,A,D),b(v,w,k,A,D))}}export{Ne as a,Se as b,xe as c,De as d,He as e};
