import{a as W,c as fe,e as de}from"./chunk-R4GMJGSX.js";import{b as J}from"./chunk-I2DIRB5W.js";import{B as ae,D as O,F as oe,G as q,H as A,J as ie,K as V,T as Y,X as se,_ as ce,aa as le,d as N,da as $,k as R,m as ee,o as te,q as H,t as re,v as ne,z as K}from"./chunk-VZUO5AUZ.js";import{H as Z}from"./chunk-DJMUFFYN.js";function ue(t,n){n.wrapS=n.wrapT=R,t.addEventListener("dispose",()=>n.dispose());let e={value:-1},i={value:new Float32Array(36)},a={value:0},s=t.onBeforeCompile;return t.onBeforeCompile=r=>{s(r),Object.assign(r.uniforms,{waterTime:e,waterRings:i,ringCount:a,waterNormal:{value:n}}),r.vertexShader=`varying vec2 riverPoint;
`+r.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      riverPoint=(modelMatrix*vec4(position,1.0)).xz;
    `),r.fragmentShader=`
      varying vec2 riverPoint;
      uniform float waterTime;
      uniform sampler2D waterNormal;
      uniform vec3 waterRings[12];
      uniform int ringCount;
    `+r.fragmentShader.replace("#include <map_fragment>",`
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
          float edge=d-(0.20+sqrt(age)*0.68)+0.065*(wave.x+wave.y);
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
    `)},(r,f,o)=>{e.value=f?-1:r;let u=f||!o?0:Math.min(o.length,i.value.length);a.value=u/3;for(let l=0;l<u;l++)i.value[l]=o[l]}}var me=144,L=1.5,Q=1.5;function pe(t,n,e){for(let i=0;i<t.length;i++){let{normal:{x:a,y:s,z:r},constant:f}=t[i];if(a*n[a<0?e:e+3]+s*n[s<0?e+1:e+4]+r*n[r<0?e+2:e+5]+f<0)return!1}return!0}function Te(t,n,e){let i=t.attributes.position.array,a=t.index.array,s=new ae,r=new K,{min:f,max:o}=s,u=[],l=[];for(let p=0;p<a.length;){let b=p,y=Math.min(b+me,a.length);for(u.push(b),s.makeEmpty();p<y&&(r.fromArray(i,a[p]*3),!(p!==b&&(r.x<f.x-L||r.x>o.x+L||r.z<f.z-L||r.z>o.z+L)));p+=3)s.expandByPoint(r),s.expandByPoint(r.fromArray(i,a[p+1]*3)),s.expandByPoint(r.fromArray(i,a[p+2]*3));n&&s.expandByScalar(n),f.toArray(l,l.length),o.toArray(l,l.length)}let d=u.length,g=new Float32Array(l),x=new Uint8Array(d).fill(1);u.push(a.length);let m=new A(a.slice(),1).setUsage(ne);return t.setIndex(m),(p,b)=>{let y=d,S=0;for(let c=0;c<d;c++){let h=!p||pe(p.planes,g,c*6)||b&&pe(b.planes,g,c*6)?1:0;h!==x[c]?(x[c]=h,y===d&&(y=c)):y===d&&h&&(S+=u[c+1]-u[c])}if(y===d)return;let T=S;for(let c=y;c<d;c++)if(x[c]){let h=u[c];for(;c+1<d&&x[c+1];)c++;let z=u[c+1];m.array.set(a.subarray(h,z),T),T+=z-h}if(t.setDrawRange(0,T),e&&(e.visible=T>0),T>S){let c=Math.min(S,m.updateRanges[0]?.start??S);m.clearUpdateRanges(),m.addUpdateRange(c,T-c),m.needsUpdate=!0}}}function ge(){let t=new se,n=new K,e=new O,i=new O,a=!1;function s(r){if(!r){let f=a;return a=!1,f}if(a&&n.distanceToSquared(r.position)<=Q*Q&&e.equals(r.projectionMatrix))return!1;a=!0,n.copy(r.position),e.copy(r.projectionMatrix),r.updateMatrixWorld(),t.setFromProjectionMatrix(i.multiplyMatrices(e,r.matrixWorldInverse));for(let f of t.planes)f.constant+=Q;return!0}return{frustum:t,update:s}}function ve(){let t=[],n=ge(),e=ge();function i(s,r=0,f){s.index.count>=me*8&&t.push(Te(s,r,f))}function a(s,r){let f=n.update(s),o=e.update(r);if(!(!f&&!o))for(let u of t)u(s&&n.frustum,r&&e.frustum)}return{add:i,update:a}}var he=new Uint8Array([255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,134,134,134,134,134,134,255,255,255,255,255,255,255,255,255,134,96,75,75,75,75,96,134,255,255,255,255,255,255,255,134,96,75,75,75,75,75,75,96,134,255,255,255,255,255,134,96,75,75,75,75,75,75,75,75,96,134,255,255,255,255,134,75,75,75,75,75,75,75,75,75,75,134,255,255,255,255,134,75,75,75,75,75,75,75,75,75,75,134,255,255,255,255,134,75,75,75,75,75,75,75,75,75,75,134,255,255,255,255,134,75,75,75,75,75,75,75,75,75,75,134,255,255,255,255,134,96,75,75,75,75,75,75,75,75,96,134,255,255,255,255,255,134,96,75,75,75,75,75,75,96,134,255,255,255,255,255,255,255,134,96,75,75,75,75,96,134,255,255,255,255,255,255,255,255,255,134,134,134,134,134,134,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255]),we=new Uint8Array([169,106,153,90,165,102,149,86,43,231,27,216,39,228,24,212,137,75,184,122,133,71,180,118,12,200,59,247,8,196,55,243,161,98,145,82,173,110,157,94,34,224,20,208,47,235,30,220,129,66,177,114,141,78,188,126,3,192,50,239,16,204,63,251]);var Me={grass:1,tree:.5,canopy:.5};var Ne={density:12,span:112,zero:64,precision:32},Se=[.43,.48,.59];async function xe(t){let n=await new $().loadAsync(W+t+".webp");return n.colorSpace=re,n}async function G(t,n){let e=await fetch(W+t,{signal:n});if(!e.ok)throw Error("Missing terrain "+t);return t.endsWith(".json")?e.json():e.arrayBuffer()}var be=`
  uniform float windTime;
  vec2 gust(vec2 p){
    float phase=dot(p,vec2(.39,.16))-windTime*1.8;
    float strength=.55+.45*sin(phase*.47+sin(p.y*.31-windTime*.6));
    return vec2(1.,.41)*strength*(.45+.55*sin(phase));
  }
`;function Ce(t,n){t.onBeforeCompile=e=>{e.uniforms.windTime=n,e.vertexShader=be+e.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      if(windTime>=0.0){
        float crown=smoothstep(.55,4.8,position.y);
        transformed.xz+=gust(position.xz)*(.16*crown);
      }
    `)}}async function Ae(t){let[{profiles:n,sections:e},i]=await Promise.all([G("canopy.json",t),G("canopy.bin",t).then(l=>new Uint8Array(l))]),a=e.reduce((l,d)=>l+d[1],0),s=e.reduce((l,d)=>l+d[1]*d[2],0);if(s+a/2!==i.length)throw Error("Invalid tree weights");let r=new Int16Array(a*4),f=new Uint8Array(a*2),o=0,u=0;for(let[l,d,g,x,m,p,b]of e){let{frequency:y,phase:S}=n[l];for(let T=0;T<d;T++,o++){let c=g?i[u+T]/255:1,h=g===2?i[u+d+T]/255:1;r[4*o]=Math.round(m*h*32767),r[4*o+1]=Math.round(p*h*32767),r[4*o+2]=Math.round(b*h*32767),r[4*o+3]=Math.round((x+c*S*3.14)*128),f[2*o]=y*100,f[2*o+1]=i[s+(o>>1)]>>(o&1)*4&15}u+=g*d}return o=0,(l,d)=>{let g=o+d;l.setAttribute("branchWind",new A(r.subarray(o*4,g*4),4)),l.setAttribute("leafMotion",new A(f.subarray(o*2,g*2),2)),o=g}}function _e(t,n){t.onBeforeCompile=e=>{e.uniforms.windTime=n,e.vertexShader=`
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
    `)}}function ke(t,n){let e=new Y(he,16,16,H);e.magFilter=e.minFilter=te;let i=new Y(we,8,8,H);i.wrapS=i.wrapT=R,e.needsUpdate=i.needsUpdate=!0,t.addEventListener("dispose",()=>{e.dispose(),i.dispose()});let a={value:new Float32Array(20)},s={value:0},r={value:0},f=`
    uniform vec2 heroCenters[10];
    varying vec2 grassPoint;
  `;return t.onBeforeCompile=o=>{Object.assign(o.uniforms,{windTime:n,heroCenters:a,heroCount:s,brushCount:r,grassCoverage:{value:e},grassDither:{value:i}}),o.vertexShader=be+f+`
      attribute vec2 grassMask;
      uniform int heroCount;
    `+o.vertexShader.replace("#include <begin_vertex>",`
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
    `),o.fragmentShader=f+`
      uniform int brushCount;
      uniform sampler2D grassCoverage;
      uniform sampler2D grassDither;
    `+o.fragmentShader.replace("#include <alphatest_fragment>",`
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
    `)},(o,u,l,d)=>{let g=0,x=a.value.length;for(let m of o){if(g===x)break;if(u.has(m)||!l(m))continue;let p=Z(m);if(d&&!p)continue;let b=p?g:x-2;p?g+=2:x-=2,a.value[b]=m.x,a.value[b+1]=m.y}a.value.copyWithin(g,x),r.value=g/2,s.value=d?0:(g+a.value.length-x)/2}}function Be(t){t.onBeforeCompile=n=>{let e=`varying vec3 gatePoint;
`;n.vertexShader=e+n.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      gatePoint=position;
    `),n.fragmentShader=e+n.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      vec3 face=cross(dFdx(gatePoint),dFdy(gatePoint));
      float sun=max(0.0,dot(normalize(face),normalize(vec3(-24.,60.,14.))));
      diffuseColor.rgb*=vec3(.16,.19,.25)+vec3(.45,.44,.4)*sun;
    `)}}function Pe(t){let n=t.onBeforeCompile;t.onBeforeCompile=e=>{n.call(t,e),e.vertexShader=e.vertexShader.replace("#include <beginnormal_vertex>","vec3 objectNormal=vec3(0.0,1.0,0.0);"),e.fragmentShader=e.fragmentShader.replace("#include <shadowmap_pars_fragment>",`
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
    `).replace("#include <opaque_fragment>",`
      float occlusion=1.0-getShadowMask();
      outgoingLight=diffuseColor.rgb*mix(vec3(1.0),vec3(${Se.join(",")}),occlusion);
      #include <opaque_fragment>
    `)}}function De(t,n){let e=G("scene.json",n);return Promise.all([xe("sky"),e,de(W+"scene.bin",e,n),t!=="eco"&&G("grass.bin",n),t!=="eco"&&new $().loadAsync(W+"water-normal.webp"),t==="high"&&Ae(n).catch(()=>null),e.then(async i=>(n?.throwIfAborted(),Promise.all(Array.from(fe(i,t),async a=>[a,await xe(a)]))))])}async function He(t,n,e,i=!1,a,s=De(e,a)){let[r,f,o,u,l,d,g]=await s;a?.throwIfAborted();let x=i?le:q,m=new x({map:n,side:N});m.onBeforeCompile=v=>{v.fragmentShader=v.fragmentShader.replace("#include <map_fragment>",`
      #include <map_fragment>
      if (max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b) < 0.004) discard;
    `)},t.background=new oe(1190967);let p={value:-1},b=l&&ue(m,l);r.wrapS=r.wrapT=ee,r.repeat.set(7,7);let y=new V(new ce(420,420),new q({map:r}));y.rotation.x=-Math.PI/2;let S=60,T=Math.sqrt(1-J**2)/J;y.position.set(50,-S,41.5-(S-10)*T),y.name="Horizon",t.add(y);let c=new Map([["ground",m]]);for(let[v,w]of g)w.wrapS=w.wrapT=R,c.set(v,new x({map:w,side:N,alphaTest:.4}));let h=new Map,z=ve(),U=0,I=0,X;for(let{key:v,count:w,indices:P,name:_}of f){let D=v==="ground",j=D?16384:2048,k=new Int16Array(o,U,w*5),F=new Float32Array(w*3),E=new Float32Array(w*2);for(let M=0;M<w;M++)F[M*3]=50+k[M*5]/(256*1.11),F[M*3+1]=k[M*5+1]/(256*1.11)-(D?.04:0),F[M*3+2]=50-k[M*5+2]/(256*1.11),E[M*2]=k[M*5+3]/j,E[M*2+1]=k[M*5+4]/j;U+=w*10;let B=new ie;B.setAttribute("position",new A(F,3)),B.setAttribute("uv",new A(E,2)),B.setIndex(new A(new Uint16Array(o,U,P).slice(),1)),U+=P*2;let C=new V(B,c.get(v));/MYHD(Tree_|Foliage)/.test(_)&&(C.material.alphaTest=.23),u&&_.includes("InteractiveGrass")?(B.setAttribute("grassMask",new A(new Uint8Array(u,I,w*2),2,!0)),I+=w*2,X??=ke(C.material,p),h.set(v,"grass")):e!=="eco"&&_.startsWith("PGD_railRed_01_04_")?(Be(C.material),h.set(v,"gate")):d&&_.includes("MYHDTree_")?(d(B,w),_e(C.material,p),h.set(v,"tree")):e==="high"&&/MYHD(Tree_|Foliage)/.test(_)&&(Ce(C.material,p),h.set(v,"canopy")),C.matrixAutoUpdate=!1,z.add(B,Me[h.get(v)],C),C.receiveShadow=i,C.name=_,t.add(C)}if(i)for(let[v,w]of c){Pe(w);let P=v==="ground"?"river":h.get(v)||"prop";w.customProgramCacheKey=()=>P}if(u&&I!==u.byteLength)throw Error("Invalid grass masks");if(U!==o.byteLength)throw Error("Invalid terrain buffers");return(v,w,P,_,D,j,k,F)=>{z.update(j,k),b&&(p.value=D?-1:v,X?.(w,P,_,D),b(v,D,F))}}export{Ne as a,Se as b,xe as c,De as d,He as e};
