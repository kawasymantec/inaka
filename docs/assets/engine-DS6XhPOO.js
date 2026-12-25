import{av as ze,V as T,ck as Ke,bK as Q,B as Oe,an as ee,cp as $e,D as Pe,c9 as qe,P as Ve,bR as Je,cb as Qe,ca as et,cK as tt,bC as at,cz as ot,cL as nt,cm as N,cM as te,cB as rt,$ as st,cN as it,S as Re,a1 as ct,cf as lt,ch as mt,al as ht,am as _,M as ut,ag as ft}from"./three-core-q1PgY9fy.js";import{h as R}from"./elevation-BhiAKKZ1.js";import{o as I}from"./village-CTFfRaqk.js";import{W as dt,S as xe}from"./three-BJk-d0CO.js";const Ae="inaka-picture-v1",ae=["自動","画質優先","軽量"];let M=0;try{const e=Number(localStorage.getItem(Ae));ae[e]&&(M=e)}catch{}let A=0,B=0,O=!1;function Wt(){return"画質　"+ae[M]}function Xt(){M=(M+1)%ae.length,O=!0,A=B=0;try{localStorage.setItem(Ae,String(M))}catch{}}function Be(){const e=[265e4,39e5,79e4][M],t=[Math.min(devicePixelRatio,1.6),Math.min(2,Math.max(1.25,devicePixelRatio)),Math.min(.86,devicePixelRatio)][M];return Math.min(t,Math.sqrt(e/Math.max(1,innerWidth*innerHeight)))}function Yt(e){return M===2||M===0&&e.getPixelRatio()<.8}function Zt(e,t){const a=e.getPixelRatio(),n=Be();let o=a;O?(o=n,O=!1):M===0&&(A=t>.046?A+1:Math.max(0,A-2),B=t<.024?B+1:Math.max(0,B-9),A>=18&&(o=Math.min(n,Math.max(.68,a*.81)),A=0),B>310&&(o=Math.min(n,a*1.1),B=0)),Math.abs(o-a)>.012&&e.setPixelRatio(o)}const je=1136,Ge=430,_e=-112,Te=196,$=844,oe=new ze(je,Ge,120,52),L=oe.attributes.position,we=(e,t)=>Math.exp(-e*e/(t*t));for(let e=0;e<L.count;e++){const t=L.getX(e),a=L.getY(e),n=we(t-15,137)+.39*we(t+255,111),o=.47*Math.sin(t*.077+a*.014)+.26*Math.cos(.139*t-.083*a)+.16*Math.sin(.423*t),r=1-Ke.smoothstep(a,-44,159),c=t*t*13e-5-84*n-75*r+16*o*n,s=1+c/($-143);L.setXYZ(e,_e-t*s,101+(Te+a-101)*s,$+c)}oe.computeVertexNormals();const Fe=`
// Only the tree and granite silhouettes belong to this relief. The sky
// behind them is continuous with the valley, including in reflected rays.
float crestEdge(vec2 uv,vec3 raw){
  float span=abs(uv.x-.5)*2.;
  float sky=smoothstep(.329,.684,raw.b)*smoothstep(.11,.348,raw.g)*smoothstep(.421,.603,uv.y);
  return (1.-sky)*(1.-smoothstep(.424,.833,span))*(1.-smoothstep(.835,.944,uv.y))*smoothstep(0.,.11,uv.y);
}
vec3 ridgeLight(vec3 c,vec3 tint,float cameraZ,float uvY,float rain,float sunrise){
  // Keep the nearer granite warm. Humid air in the lower gullies catches
  // the light even when the sheer upper faces stay clear.
  float gully=1.-smoothstep(.42,.795,uvY);
  float gray=dot(c,vec3(.21,.72,.07));
  float exposed=smoothstep(.044,.21,gray)*(1.-smoothstep(.27,.63,gray));
  float green=smoothstep(.009,.09,c.g-.57*c.r-.43*c.b);
  vec3 sunlit=mix(vec3(1.25,1.151,1.025),vec3(1.1,1.127,.965),green);
  c*=mix(vec3(1.),sunlit,exposed*(1.-rain));
  float mist=.047+.28*smoothstep(26.,1400.,103.-cameraZ)+gully*(.043+sunrise*.063);
  c=mix(c,tint*mix(vec3(.46,.619,.747),vec3(.759,.607,.463),sunrise),mist);
  c=mix(c,tint*vec3(.263,.302,.328)+gray*.32,rain);
  return c;
}
`;function pt(e,t){const a=new Q({map:e,side:Pe,transparent:!0,depthWrite:!1,fog:!1});a.forceSinglePass=!0,a.color=t.material.color,a.onBeforeCompile=o=>{o.uniforms.showers=q.showers,o.uniforms.dawn=q.dawn,o.vertexShader=o.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
gl_Position.z=gl_Position.w*.999985;`),o.fragmentShader=`uniform float showers,dawn;
`+Fe+o.fragmentShader.replace("#include <map_fragment>",`
    #include <map_fragment>
    diffuseColor.a*=crestEdge(vMapUv,diffuseColor.rgb/max(diffuse,vec3(.04)));
    diffuseColor.rgb=ridgeLight(diffuseColor.rgb,diffuse,cameraPosition.z,vMapUv.y,showers,dawn);
  `)};const n=new ee(oe,a);return n.frustumCulled=!1,n.renderOrder=-4,n}const Ht=Fe+`
uniform sampler2D peakMap;
vec3 crest(vec3 base,vec3 cam,vec3 ray){
 if(ray.z<.011)return base;
 vec3 hit=cam+ray*((${$}.-cam.z)/ray.z);
 vec2 uv=vec2(.5)+vec2(${_e}.-hit.x,hit.y-${Te}.)/vec2(${je}.,${Ge}.);
 vec3 c=texture2D(peakMap,clamp(uv,0.,1.)).rgb*uSkyTint;
 return mix(base,ridgeLight(c,uSkyTint,cam.z,uv.y,showers,dawn),crestEdge(uv,c/max(uSkyTint,vec3(.04))));
}`,q={sunRay:{value:new T(.51,.82,.21).normalize()},twilight:{value:0},dawn:{value:0},showers:{value:0},drift:{value:0}},Le=`
uniform float showers;
uniform vec3 sunRay;
uniform float twilight;
uniform float dawn;
vec3 valleySky(sampler2D image,vec3 tint,vec3 ray){
  float up=max(ray.y,0.);
  float u=(atan(ray.x,ray.z)-1.474)*.318309886;
  // Secondary ridges continue behind the crest on both sides of the valley.
  float southern=smoothstep(.46,.92,ray.z);
  float v=(92.-11.*southern+(282.-32.*southern)*ray.y/max(.001,length(ray.xz)))/278.;
  vec2 uv=vec2(u,clamp(v,.002,.998));
  // atan wraps by a whole revolution at due north. Keep the tiny angular
  // derivatives there, instead of sampling the coarsest mip along a meridian.
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=2.*round(dx.x*.5);
  dy.x-=2.*round(dy.x*.5);
  vec3 photograph=textureGrad(image,uv,dx,dy).rgb;
  vec3 high=mix(vec3(.038,.161,.420),vec3(.04,.062,.149),twilight);
  vec3 low=mix(vec3(.414,.679,.944),vec3(.583,.233,.183),twilight);
  vec3 blue=mix(high,low,pow(1.-up,2.14));
  vec3 base=mix(photograph,vec3(.4,.565,.7),.074)*tint;
  // Thin atmospheric haze behind the treeline, lit from the west at dusk.
  float sky=smoothstep(.425,.705,v);
  float cosSun=max(0.,dot(ray,sunRay));
  base+=twilight*sky*(.36+.64*cosSun)*vec3(.255,.075,.022);
  base+=dawn*sky*(.19+.81*cosSun)*vec3(.393,.166,.066);
  base+=dawn*(1.-sky)*tint*vec3(.054,.042,.036)*smoothstep(.096,.47,v);
  // Haze at the bottom of the panorama follows the real valley's
  // illumination. A low eastern sun must not leave the remote treeline
  // brighter and more saturated than the fields in front of it.
  float lowerSlope=1.-smoothstep(-.087,.185,ray.y);
  float humid=1.-smoothstep(.00,.236,ray.y);
  float early=dawn*(.47+.53*cosSun);
  float edgeFog=clamp(.41*lowerSlope+.131*humid+.62*early*humid+.31*twilight*humid,0.,.873);
  vec3 hazeColor=mix(vec3(.171,.254,.308),vec3(.297,.241,.177),dawn);
  hazeColor=mix(hazeColor,vec3(.205,.133,.129),twilight);
  base=mix(base*(1.-.32*lowerSlope),hazeColor,edgeFog*(1.-.45*showers));
  vec3 c=mix(base,blue,smoothstep(.782,1.,v));
  float gray=dot(c,vec3(.2126,.7152,.0722));
  vec3 rainSky=mix(vec3(.19,.226,.251),vec3(.272,.324,.355),sky)*tint;
  return mix(c,rainSky+gray*mix(.49,.256,sky),showers);
}
vec3 sunlight(vec3 c,vec3 ray){
  float mu=clamp(dot(ray,sunRay),0.,1.);
  float halo=.11*pow(mu,7.)+.285*pow(mu,120.)+.62*pow(mu,1240.);
  float disc=smoothstep(.999935,.999972,mu);
  float clear=smoothstep(.195,.36,ray.y)*(1.-showers);
  return c+(halo+disc*1.92)*clear*mix(vec3(1.,.898,.751),vec3(1.,.512,.246),max(twilight,dawn));
}
`,vt=`
uniform float drift;
float randomCell(vec2 uv){
  vec3 a=fract(uv.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float field(vec2 p){
  vec2 cell=floor(p),v=fract(p);
  v=v*v*(3.-2.*v);
  return mix(mix(randomCell(cell),randomCell(cell+vec2(1.,0.)),v.x),
             mix(randomCell(cell+vec2(0.,1.)),randomCell(cell+1.),v.x),v.y);
}
vec3 highCloud(vec3 c,vec3 ray) {
  if(ray.y<.14||ray.y<.38&&showers<.001)return c;
  vec2 p=ray.xz/ray.y*vec2(1.82,4.9)+vec2(6.13+drift,1.417);
  mat2 bend=mat2(1.8,1.3,-1.22,1.74);
  float n=.53*field(p);p=bend*p+n;
  n+=.27*field(p);p=bend*p-n;
  n+=.14*field(p);p=bend*p;
  n+=.06*field(p);
  float clouds=smoothstep(.47,.793,n)*smoothstep(.38,.6,ray.y);
  float thunderhead=smoothstep(.14,.32,ray.y)*showers;
  vec3 light=mix(c,mix(vec3(.89,.933,1.),vec3(.61,.341,.292),twilight),clouds*.39);
  return mix(light,c*mix(1.117,.48,smoothstep(.2,.82,n)),thunderhead);
}
`,Kt=Le;function gt(e){const t=new Q({map:e,side:Oe,fog:!1,depthWrite:!1});t.onBeforeCompile=n=>{Object.assign(n.uniforms,q),n.vertexShader=`varying vec3 atmosphere;
`+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
atmosphere=position;`),n.fragmentShader=`varying vec3 atmosphere;
`+Le+vt+n.fragmentShader.replace("#include <map_fragment>",`
      vec3 ray=normalize(atmosphere);
      diffuseColor.rgb=sunlight(highCloud(valleySky(map,diffuse,ray),ray),ray);
    `)};const a=new ee(new $e(400,36,24),t);return a.renderOrder=3e4,a}const k=1401,Y=Math.ceil(k/16),Z=(e,t,a)=>Math.max(t,Math.min(a,e)),yt=e=>e*e*(3-2*e);function xt(e,t){const a=new Map;for(const[,i,l,m,,,p]of e){if(l==="steps")continue;const f=m<2.5,h=f?1.85:m>5?3.15:2.87,u=m*.5+h;for(let d=1;d<i.length;d++){const[x,w]=i[d-1],[g,v]=i[d],b=g-x,S=v-w,y=b*b+S*S;if(y<.01)continue;const We=Math.max(-799,Math.ceil(Math.min(x,g)-u)),Xe=Math.min(599,Math.max(x,g)+u),Ye=Math.max(-1399,Math.ceil(Math.min(w,v)-u)),Ze=Math.min(599,Math.max(w,v)+u);for(let z=Ye;z<=Ze;z++)for(let P=We;P<=Xe;P++){const ie=Z(((P-x)*b+(z-w)*S)/y,0,1),ce=x+b*ie,le=w+S*ie,X=(ce-P)**2+(le-z)**2;if(X>=u*u)continue;const me=Math.sqrt(X),he=yt(Math.min(1,(u-me)/h)),ue=t(ce,le)-t(P,z),fe=(f?.046:.026)*me,He=Z(ue-Z(ue,-fe,fe),-1.7,1.7),de=he*Math.min(m,5)/(X+.265)*(p?1.5:1),pe=P+800,ve=z+1400,ge=(pe>>4)+(ve>>4)*Y;let G=a.get(ge);G||(G=new Float64Array(512),a.set(ge,G));const ye=((pe&15)+16*(ve&15))*2;G[ye]+=de*He*he,G[ye+1]+=de}}}const n=new Int16Array(k*2001),o=new Uint8Array(350*500);function r(i,l,m){const p=i+800,f=l+1400;if(!(p<=0||p>=1400||f<=0||f>=2e3)){n[p+f*k]+=Math.round(m*1e3);for(let h=p-1>>2;h<=p>>2;h++)for(let u=f-1>>2;u<=f>>2;u++)o[h+u*350]=1}}for(const[i,l]of a){const m=i%Y*16,p=Math.floor(i/Y)*16;for(let f=0;f<512;f+=2){if(!l[f+1])continue;const h=l[f]/l[f+1];if(Math.abs(h)<.018)continue;const u=m+(f>>1&15),d=p+(f>>5);r(u-800,d-1400,h)}}function c(i,l){return o[(i+800>>2)+(l+1400>>2)*350]===1}function s(i,l){const m=t(i,l);if(i<=-800||l<=-1400||i>=600||l>=600||!c(i,l))return m;const p=Math.floor(i),f=Math.floor(l),h=i-p,u=l-f,d=p+800+(f+1400)*k;return m+.001*(h+u<=1?n[d]*(1-h-u)+n[d+1]*h+n[d+k]*u:n[d+k+1]*(h+u-1)+n[d+k]*(1-h)+n[d+1]*(1-u))}return{ground:s,graded:c,adjustGround:r}}const wt=I.roads.flatMap(e=>{const[t,a,n,,o,r,c,s]=e;return s?.sections?.map(([i,l,m])=>[t,a.slice(i,l+1),n,m,o,r,c,s])||[e]}),{ground:U,graded:Ot,adjustGround:$t}=xt(wt,Mt);function Mt(e,t){const a=Math.min(349.9999,Math.max(0,(e+800)*.25)),n=Math.min(499.9999,Math.max(0,(t+1400)*.25)),o=Math.floor(a),r=Math.floor(n),c=a-o,s=n-r,i=o+r*351;return(c+s<=1?R[i]*(1-c-s)+R[i+1]*c+R[i+351]*s:R[i+352]*(c+s-1)+R[i+351]*(1-c)+R[i+1]*(1-s))*.1}function qt(e,t,a){let n=1/0;for(let o=1;o<a.length;o++){let[r,c]=a[o-1],[s,i]=a[o],l=s-r,m=i-c,p=Math.max(0,Math.min(1,((e-r)*l+(t-c)*m)/(l*l+m*m||1)));n=Math.min(n,(e-r-p*l)**2+(t-c-p*m)**2)}return Math.sqrt(n)}const Vt=[...I.roads.find(e=>e[0]===420909935)[1].slice().reverse(),...I.roads.find(e=>e[0]===425640691)[1].slice().reverse(),...I.roads.find(e=>e[0]===161835508)[1].slice().reverse()],E=new Map,bt=(e,t)=>Math.floor(e/8)*1e3+Math.floor(t/8);function Jt(e,t,a,n,o,r){const c={x:e,z:t,c:Math.cos(a),s:Math.sin(a),w:n/2,d:o,y:r},s=n*.5+o+2;for(let i=Math.floor((e-s)/8);i<=Math.floor((e+s)/8);i++)for(let l=Math.floor((t-s)/8);l<=Math.floor((t+s)/8);l++){const m=i*1e3+l;E.has(m)||E.set(m,[]),E.get(m).push(c)}return c}function St(e,t,a=0){const n=E.get(bt(e,t));if(n)for(const o of n){const r=e-o.x,c=t-o.z,s=Math.abs(r*o.c-c*o.s),i=r*o.s+c*o.c;if(s<o.w+a&&i<a&&i>-o.d-a)return o}}function Qt(e,t){const a=St(e,t,.78);if(!a)return U(e,t);const n=e-a.x,o=t-a.z,r=Math.abs(n*a.c-o*a.s),c=n*a.s+o*a.c;return r>a.w||c<-a.d||c>0&&r>1.47?U(e,t):c<.25?a.y:a.y+(U(e,t)-a.y)*Math.min(1,(c-.25)/.5)}const W=new qe,V=new Ve(53.5,1,.05,470),F=new dt({antialias:!0,powerPreference:"high-performance"});V.layers.enable(1);document.body.prepend(F.domElement);function Ie(){F.setPixelRatio(Be()),F.setSize(innerWidth,innerHeight),V.aspect=innerWidth/innerHeight,V.updateProjectionMatrix()}Ie();addEventListener("resize",Ie);F.shadowMap.enabled=!0;F.shadowMap.type=Je;xe.shadowmap_pars_fragment=xe.shadowmap_pars_fragment.replace("return mix( 1.0, shadow, shadowIntensity );",`vec2 margin=min(shadowCoord.xy,1.0-shadowCoord.xy);
   return mix(1.0,shadow,shadowIntensity*smoothstep(.003,.148,min(margin.x,margin.y)));`);const C=new Qe(16772561,2.25),kt=new et(14873599,16767932,1.76);W.add(C,C.target,kt);C.castShadow=!0;C.shadow.mapSize.set(2048,2048);Object.assign(C.shadow.camera,{left:-31,right:31,top:31,bottom:-31,near:1,far:144});C.shadow.normalBias=.032;C.shadow.bias=-32e-5;W.fog=new tt(9745096,.00213);const Ct=Math.PI;let Me=63245;const zt=()=>(Me=Math.imul(1664525,Me)+1013904223>>>0)/4294967296,ea=e=>e[Math.floor(zt()*e.length)];function Pt(e,t=0,a=0,n=0,o=0){let r=new lt;return e.add(r),r.position.set(t,a,n),r.rotation.y=o,r}const ta=(e,t,a=0)=>Pt(W,e,U(e,t),t,a),H=new Map,Rt=new at,At=new ot(1,0),Bt=new nt(1,1);function j(e,t,a,n,o,r,c=1,s=1,i=1){let l=a;a.isMaterial||(H.has(a)||H.set(a,new N({color:a})),l=H.get(a));let m=new ee(t,l);return e.add(m),m.position.set(n,o,r),m.scale.set(c,s,i),m.castShadow=m.receiveShadow=!0,m}const aa=(e,t,a,n,o,r,c,s)=>j(e,Rt,t,a,n,o,r,c,s),oa=(e,t,a,n,o,r,c=r,s=r,i=!1)=>j(e,i?Bt:At,t,a,n,o,r,c,s),jt={};function Gt(e,t,a,n,o,r,c,s=r,i=12){const l=[r/s,i].join();return j(e,jt[l]??=new mt(r/s,1,1,i),t,a,n,o,s,c,s)}function na(e,t,a,n,o,r=7){let c=new T(...a),s=new T(...n),i=c.clone().lerp(s,.5),l=Gt(e,t,...i,o,c.distanceTo(s),o,r);return l.quaternion.setFromUnitVectors(new T(0,1,0),s.sub(c).normalize()),l}const _t=new N({vertexColors:!0});function ra(e,t=!0){e.updateWorldMatrix(!0,!0);const a=e.matrixWorld.clone().invert(),n=[];let o=0,r=0;if(e.traverse(g=>{const v=g.material;!g.isMesh||v.map||v.userData.reflects||!v.isMeshLambertMaterial||v.transparent||v.vertexColors||v.emissive?.getHex()||(o+=g.geometry.attributes.position.count,r+=g.geometry.index?.count??g.geometry.attributes.position.count,n.push(g))}),!n.length)return;const c=o>65534?new Uint32Array(r):new Uint16Array(r),s=new ht,i=new _(new Float32Array(o*3),3),l=new _(new Int16Array(o*3),3,!0),m=new _(new Uint16Array(o*3),3,!0),p=new _(new Uint16Array(o*2),2,!0),f=new ut,h=new ft,u=new T;let d=0,x=0;for(const g of n){const{attributes:v,index:b}=g.geometry,S=g.material.color;if(f.multiplyMatrices(a,g.matrixWorld),h.getNormalMatrix(f),b)for(let y=0;y<b.count;y++)c[x++]=d+b.getX(y);for(let y=0;y<v.position.count;y++,d++)b||(c[x++]=d),u.fromBufferAttribute(v.position,y).applyMatrix4(f),i.setXYZ(d,u.x,u.y,u.z),u.fromBufferAttribute(v.normal,y).applyNormalMatrix(h),l.setXYZ(d,u.x,u.y,u.z),m.setXYZ(d,S.r,S.g,S.b),v.uv&&p.setXY(d,v.uv.getX(y),v.uv.getY(y));g.removeFromParent()}s.setAttribute("position",i),s.setAttribute("normal",l),s.setAttribute("color",m),s.setAttribute("uv",p),s.setIndex(new _(c,1));const w=j(e,s,_t,0,0,0);return w.castShadow=t,w}function Ue(e,t,a){const n=document.createElement("canvas");n.width=e,n.height=t,a(n.getContext("2d"),e,t);let o=new it(n);return o.colorSpace=Re,o.anisotropy=4,o}const K=new Map;function sa(e,t,a,n,o,r,c,s="#203558",i="#fff5db",l=!0){const m=[t,s,i,l].join("|");if(!K.has(m)){let p=Ue(l?128:512,l?512:128,(h,u,d)=>{h.fillStyle=s,h.fillRect(0,0,u,d),h.strokeStyle=i,h.lineWidth=3,h.strokeRect(6,6,u-12,d-12),h.fillStyle=i,h.textAlign="center",h.textBaseline="middle",h.font="bold "+Math.min(88,430/t.length)+'px "Noto Serif CJK JP",serif',l?[...t].forEach((x,w)=>h.fillText(x,u/2,40+(w+.5)*432/t.length)):h.fillText(t,u/2,d/2)});const f=new N({map:p,side:Pe});f.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace("#include <map_fragment>","diffuseColor *= texture2D(map,vec2(gl_FrontFacing?vMapUv.x:1.-vMapUv.x,vMapUv.y));")},K.set(m,f)}return j(e,Ee,K.get(m),a,n,o,r,c,1)}const Tt=Ue(64,64,e=>{let t=e.createRadialGradient(32,32,0,32,32,32);t.addColorStop(0,"rgba(25,18,34,.65)"),t.addColorStop(1,"rgba(22,12,30,0)"),e.fillStyle=t,e.fillRect(0,0,64,64)}),Ee=new ze,Ft=new Q({map:Tt,transparent:!0,depthWrite:!1});function ia(e,t,a,n=0,o=0){let r=j(e,Ee,Ft,n,.034,o,t,a,1);return r.castShadow=!1,r.rotation.x=-Ct/2,r}const ne={ready:!1};te.onStart=()=>{ne.ready=!1};const be=document.getElementById("loadingTrack"),D=document.getElementById("loadingLabel");let De=0,J=0,Se=0;function re(){const e=Math.max(Se,8+67*J+20*De);Se=e,be&&(be.style.width=e+"%"),ne.ready&&J===1&&D&&(D.textContent="窯元通りを描画中…")}function ca(e,t){if(J=e,D&&t&&(D.textContent=t+"…"),re(),!document.hidden)return globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(a=>setTimeout(a,0))}te.onProgress=(e,t,a)=>{De=t/a,re()};te.onLoad=()=>{ne.ready=!0,re()};const Lt=new rt,ke=new Map;function se(e,t=1,a=1,n=16777215){let o=ke.get(e);if(!o){o=new Map,ke.set(e,o);const s=Lt.load("./"+e+".webp",()=>{for(const i of o.values())i.needsUpdate=!0});s.colorSpace=Re,s.wrapS=s.wrapT=ct,s.anisotropy=8,o.set("1/1",s)}const r=t+"/"+a;if(!o.has(r)){const s=o.get("1/1").clone();s.repeat.set(t,a),o.set(r,s)}const c=o.get(r);return new N({map:c,color:n})}const It=se("peak").map,Ne=se("yama",2,1).map;Ne.wrapS=st;const Ce=gt(Ne);W.add(Ce,pt(It,Ce));function la(e,t,a,n=16777215){const o=se(e,1/t,1/a,n);return o.onBeforeCompile=r=>{r.vertexShader=r.vertexShader.replace("#include <uv_vertex>",`
   #include <uv_vertex>
   #ifdef USE_INSTANCING
     mat3 frame=mat3(instanceMatrix);
   #else
     mat3 frame=mat3(modelMatrix);
   #endif
   vec3 stretch=vec3(length(frame[0]),length(frame[1]),length(frame[2]));
   vMapUv*=vec2(abs(normal.x)>.5?stretch.z:stretch.x,
                abs(normal.y)>.5?stretch.z:stretch.y);`)},o}export{se as A,la as B,sa as C,Jt as D,Yt as E,Ot as F,zt as G,ca as H,ea as I,ne as J,Zt as K,C as L,kt as M,Wt as N,Xt as O,q as a,W as b,V as c,Pt as d,aa as e,ra as f,U as g,Gt as h,ta as i,ia as j,$t as k,na as l,j as m,qt as n,Vt as o,Ct as p,St as q,F as r,wt as s,Ue as t,Ce as u,It as v,Kt as w,Ht as x,oa as y,Qt as z};
