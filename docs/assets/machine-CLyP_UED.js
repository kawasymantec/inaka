import{O as T,q as ue,G as U,b2 as fe,o as It,ak as he,E as Ce,w as et,aM as de,I as st,J as nt,_ as me,v as Qt,aO as Le,b3 as De,aN as Ie,b4 as je,F as Be,x as Pe,s as Vt}from"./ground-BmTruZKf.js";import{g as Ge,bb as _e,bc as jt,bd as $e,be as Jt,bf as Oe,bg as Ee,bh as We,b as Xe}from"./scenery-CQdPn5Lh.js";import{a as Bt,V as I,g as it,bJ as Ye,b as Ze,n as Ne,S as Qe,m as Je,ak as He,an as xe,av as Ke,co as to,aG as eo,a3 as oo,bV as no,F as so,M as ao,c1 as Pt,C as Ht,cF as ro,cx as wt,cG as io,ct as co,cL as Kt,cZ as lo,D as uo,cY as W,cb as fo,cz as ho}from"./three-core-bLj6oXdw.js";import{h as mo,t as xo,a as po}from"./fieldlife-BMdAtpx2.js";import{l as vo,I as go,J as wo}from"./landmarks-BIoI7UPh.js";import{p as yo,s as zo,e as bo}from"./villagers-BETVtWEQ.js";import{s as Mo}from"./hairpin-D8qDcslw.js";function ko(){const n=new Uint8Array(759808);for(const{x:o,z:a,y:r,c,s:l,w:i,d:u,id:g}of Ge){const m=Math.ceil(i+u+5),x=g%4===0?.16:g%4===3?.65:1;for(let f=Math.max(0,Math.floor((a-m)*2));f<Math.min(848,2*(a+m));f++)for(let p=Math.max(0,Math.floor((o+35-m)*2));p<Math.min(448,2*(o+35+m));p++){const d=(p+.5)*.5-35-o,v=(f+.5)*.5-a,y=Math.abs(d*c-v*l),w=d*l+v*c;if(y>i+.4||w<-u||w>4.5)continue;const q=Math.exp(-.382*y*y),b=.6+.23*Math.cos(y*3),h=Math.max(0,1-(y/(i+.38))**8),F=Math.exp(-.235*(w+.45)**2);let z=Math.max(.52*Math.exp(-.54*(w+1.91)**2),(q+.69*b)*F);const k=(p+448*f)*2;z=Math.min(255,Math.floor(x*h*z*181)),z>n[k]&&(n[k]=z,n[k+1]=Math.max(0,Math.min(255,Math.round((r-80)*2.75))))}}const s=new to(n,448,848,eo);return s.magFilter=s.minFilter=oo,s.needsUpdate=!0,s}const Fo=new Bt(0,0,1,0),qo=new I,So=new I,H=new it;let G,N;const Vo=new Ye(-1,1,1,-1,0,1);function pe(){G=new Ze(1,1,{colorSpace:Qe,depthTexture:new Ne(1,1,Je)});const t=new He({depthTest:!1,depthWrite:!1,uniforms:{focus:{value:0},still:{value:G.texture},depth:{value:G.depthTexture},inv:{value:new it},stepUV:{value:new it},nf:{value:new it},twilight:ue.twilight,nightLens:{value:Fo},torchOrigin:{value:qo},torchRay:{value:So},lightField:{value:null},worldFromView:{value:U.matrixWorld}},vertexShader:`
      varying vec2 screenUV;
      void main() {
        screenUV=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,fragmentShader:`
      varying vec2 screenUV;
      uniform sampler2D still,depth,lightField;
      uniform vec2 nf,inv,stepUV;
      uniform float twilight,focus;
      uniform vec4 nightLens;
      uniform vec3 torchOrigin,torchRay;
      uniform mat4 worldFromView;
      float distanceAt(vec2 u){
        return nf.x*nf.y/mix(nf.y,nf.x,texture2D(depth,u).r);
      }
      vec3 filterEdge(vec2 uv, vec3 src){
        // Four half-texel bilinear taps. At a high contrast discontinuity
        // filter along its tangent, never smear a thin line across its width.
        vec2 a=stepUV*.5;
        vec3 luma=vec3(.2126,.7152,.0722);
        float nw=dot(luma,texture2D(still,uv-a).rgb);
        float ne=dot(luma,texture2D(still,uv+vec2(a.x,-a.y)).rgb);
        float se=dot(luma,texture2D(still,uv+a).rgb);
        float sw=dot(luma,texture2D(still,uv+vec2(-a.x,a.y)).rgb);
        vec2 axis=vec2(nw+ne-sw-se,nw+sw-ne-se);
        float edge=max(abs(axis.x),abs(axis.y));
        if(edge<.034) return src;
        vec2 delta=stepUV*vec2(1.,-1.)*axis*(.72/edge);
        vec3 avg=.5*(texture2D(still,uv+delta).rgb+texture2D(still,uv-delta).rgb);
        return mix(src,avg,.61*smoothstep(.034,.19,edge));
      }
      void main(){
        vec2 uv=screenUV;
        vec3 color=filterEdge(uv,texture2D(still,uv).rgb);
        if(focus>0.){
          float z=distanceAt(uv);
          if(z>focus+.36){
            float lens=min(5.,.005/stepUV.y)*smoothstep(.36,5.4,z-focus)/focus;
            vec2 ray2=vec2(1.,0.);
            float wt=1.;
            for(int i=0;i<6;i++){
              ray2=mat2(-.73737,.67549,-.67549,-.73737)*ray2;
              vec2 o=uv+stepUV*ray2*lens*sqrt((float(i)+.5)/6.);
              float contribution=smoothstep(.28,.67,distanceAt(o)-focus);
              color+=texture2D(still,o).rgb*contribution;
              wt+=contribution;
            }
            color/=wt;
          }
        }
        if(twilight>.025 && nightLens.z>.001){
          vec3 ray=mat3(worldFromView)*vec3((2.*uv-1.)*inv,-1.);
          vec3 world=worldFromView[3].xyz+ray*distanceAt(uv);
          if(world.z>10.&&world.z<413.&&world.x> -34.&&world.x<188.){
            vec2 room=texture2D(lightField,(world.xz+vec2(35.,0.))/vec2(224.,424.)).rg;
            float height=world.y-(room.g*255./2.75+80.);
            float fall=(1.-smoothstep(1.27,2.27,abs(height-1.136)))*twilight*twilight;
            color+=(color+.014)*room.r*fall*nightLens.z*vec3(3.33,1.482,.466);
          }
          // Warm bounce from both rows of paper lanterns, the central arch
          // and the six stalls. World-space attenuation also lights passers-by.
          if(twilight>.03&&abs(world.z+11.)<16.&&abs(world.x-52.)<26.){
            vec3 q=world-vec3(52.,100.,-12.);
            float booth=abs(q.x)-7.;
            vec3 s=vec3(booth-4.4*clamp(round(booth/4.4),0.,2.),q.y+.41,q.z+.635);
            float glow=.89/(1.+dot(s,s)*.28);
            vec3 gate=vec3(max(0.,abs(q.x)-3.),q.y-1.,q.z+.7);
            glow+=.65/(1.+dot(gate,gate)*.24);
            vec3 cable=vec3(max(0.,abs(q.x)-15.),q.y-2.6,q.z-2.1);
            glow+=.47/(1.+dot(cable,cable)*.13);
            glow*=twilight*twilight*nightLens.z;
            color+=(color+.016)*glow*vec3(2.9,1.258,.417);
          }
        }
        // A little bounced daylight in dense timber, below the range of
        // bright stone. Reduce the saturation of sunlit summer foliage.
        float y=dot(color,vec3(.2126,.7152,.0722));
        color=mix(vec3(y),color,.89);
        color+=vec3(.005,.0056,.0063)*(1.-smoothstep(.012,.15,y));
        // The lens shares the existing colour/depth pass. Reconstruct a
        // world-space beam so its footprint follows steps and close walls.
        if(nightLens.w>.001){
          float z=distanceAt(uv);
          vec3 ray=mat3(worldFromView)*vec3((2.*uv-1.)*inv,-1.);
          vec3 world=worldFromView[3].xyz+ray*z;
          float dark=nightLens.x;
          float sky=smoothstep(61.,162.,z);
          vec3 moon=mix(color,vec3(y),.29)*vec3(.76,1.02,1.14);
          moon=mix(moon,vec3(.018,.043,.061)+vec3(.037,.047,.056)*y,.81*sky);
          color=mix(color,moon,dark);
          if(nightLens.y>.01){
            vec3 beam=world-torchOrigin;
            float reach=max(.001,length(beam));
            float cone=dot(beam,torchRay)/reach;
            float power=smoothstep(.827,.956,cone)*.42+smoothstep(.932,.997,cone)*.91;
            float gain=power*nightLens.y/(1.+.023*reach*reach);
            color+=(vec3(.049)+color*2.74)*vec3(1.18,1.1,.91)*gain;
            color+=.008*power*nightLens.y*vec3(.71,.89,1.);
          }
          float edge=dot(uv-.5,uv-.5);
          color*=1.-.54*nightLens.w*smoothstep(.06,.54,edge);
        }
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});N=new xe(new Ke(2,2),t),N.frustumCulled=!1}function Ao(t){const e=T.toneMapping;T.toneMapping=no;try{return t()}finally{T.toneMapping=e}}async function rn(t){const e=T.getRenderTarget();try{return G||pe(),T.setRenderTarget(G),T.compileAsync(t,U,It)}finally{T.setRenderTarget(e)}}function cn(){G&&(G.dispose(),N.material.uniforms.lightField.value?.dispose(),N.geometry.dispose(),N.material.dispose(),G=N=null)}function ln(t=0,e=!1,n){G||pe();const s=N.material.uniforms,o=T.getRenderTarget(),a=T.info.autoReset;ue.twilight.value>.025&&!s.lightField.value&&(s.lightField.value=ko()),T.getDrawingBufferSize(H),e&&H.set(8,8),G.setSize(H.x,H.y);const r=U.projectionMatrix.elements;s.inv.value.set(1/r[0],1/r[5]),s.nf.value.set(U.near,U.far),s.stepUV.value.set(1/H.x,1/H.y),s.focus.value=fe(T)?0:t;try{T.setRenderTarget(G),T.render(It,U),n?.part("finish"),T.setRenderTarget(o),T.info.autoReset=!1,Ao(()=>T.render(N,Vo))}finally{T.info.autoReset=a,T.setRenderTarget(o)}}const M=(t,e)=>Math.hypot(t.x-e.x,t.z-e.z);function ve(t,e){let n=t.length;for(;n>0;){let s=n-1>>1;if(t[s].score<=e.score)break;t[n]=t[s],n=s}t[n]=e}function ge(t){let e=t[0],n=t.pop(),s=0;if(t.length){for(;s*2+1<t.length;){let o=s*2+1;if(o+1<t.length&&t[o+1].score<t[o].score&&o++,t[o].score>=n.score)break;t[s]=t[o],s=o}t[s]=n}return e}const Ro=[[0,1],[0,-1],[-1,0],[1,0],[1,1],[1,-1],[-1,-1],[-1,1]];function dt(t,e,n=38e3,s=null,o=!1){const a=[],r=new Map,c=new Set,l=new Map,i={x:t.x,z:t.z,d:0},u=o&&M(t,e)<54,g=(f,p,d)=>(u&&(d=Math.min(d,.36)),nt(f,p,d)||s&&me(f,p,s,d));function m(f,p,d){const v=p*5e3+d,y=Math.sqrt((p-f.x)**2+(d-f.z)**2);if(!y||c.has(v)||r.get(v)<=f.d+y||l.get(v)===1/0)return;if(!l.has(v)){if(g(p,d,.451)){l.set(v,1/0);return}const b=et(p,d),h=b>.57?1:b>-.1?1.19:o?1.39:2.6+Math.min(1.8,-b*.39);l.set(v,h)}const w=f.d+y*l.get(v);if(r.get(v)<=w)return;const q=Math.ceil(y/(u?.09:.24));for(let b=1;b<q;b++){const h=b/q;if(g(f.x+(p-f.x)*h,f.z+(d-f.z)*h,f===i?.333:.426))return}r.set(v,w),ve(a,{x:p,z:d,d:w,parent:f,score:w+M({x:p,z:d},e)*(o?1.48:1.17)})}function x(f){const p=et(f.x,f.z,!0),d=u||p>-1.64&&p<1.12?.5:o&&M(f,e)>6&&et(f.x,f.z)<-2?2:1,v=Math.round(f.x/d)*d,y=Math.round(f.z/d)*d;(f.x!==v||f.z!==y)&&m(f,v,y);for(const[w,q]of Ro)m(f,v+d*w,y+d*q)}for(x(i);a.length&&n-- >0;){const f=ge(a),p=f.x*5e3+f.z;if(!(f.d>r.get(p))){if(c.add(p),M(f,e)<1.65){const d=[];for(let v=f;v.parent;v=v.parent)d.push({x:v.x,z:v.z});return d.reverse()}x(f)}}return[]}const To=[];function Uo(t){const e=new Map,n=[],s=(o,a)=>{const r={x:o,z:a,links:[],w:0};return n.push(r),r};for(const[,o,a,r,,,c]of he){if(t&&(r<3||a==="steps"||a==="track"||a==="footway"||a==="path"))continue;const l=t?a==="service"?1.27:r<5?1.058:1:1;let i;for(let u=1;u<o.length;u++){const[g,m]=o[u-1],[x,f]=o[u],p=x-g,d=f-m,v=Math.hypot(p,d);if(v<.01)continue;const y=Math.ceil(v/(t?2.36:3.15));for(let w=i?1:0;w<=y;w++){const q=w===0||w===y,b=w===y?x:g+p*w/y,h=w===y?f:m+d*w/y;if(b<-789||b>589||h<-1389||h>589){i=null;continue}const F=q?b+" "+h:null;let z=q&&e.get(F);if(z||(z=s(b,h),q&&e.set(F,z)),r>z.w&&(z.w=r,z.nx=d/v,z.nz=-p/v),z.bridge||=c,i&&i!==z){const k={a:i,b:z,bias:l};i.links.push({to:z,link:k}),z.links.push({to:i,link:k})}i=z}}}return n}function we(t,e){return t.open??=e?_t(t.a,t.b):X(t.a,t.b)}function te(t){return t.pinched??=t.links.some(({link:e})=>!we(e,!0))}const ye=1.42;function Gt(t,e){if(t.lanes)return t.lanes;if(t.lanes=[t],t.origin=t,t.offset=0,e&&(te(t)||t.links.some(({to:n})=>te(n)))){const n=Math.min(ye,t.w*.5-.73);for(const s of[-.33,.33,-.67,.67,-1,1]){const o=n*s,a=t.x+o*t.nx,r=t.z+o*t.nz;nt(a,r,.773)||t.lanes.push({x:a,z:r,origin:t,offset:o})}}return t.lanes}function _t(t,e){const n=e.x-t.x,s=e.z-t.z,o=Math.hypot(n,s);if(o<.05)return!0;const a=Math.ceil(o/.39);let r=Qt(t.x,t.z);for(let i=1;i<=a;i++){const u=Qt(t.x+n*i/a,t.z+s*i/a);if(Math.abs(u-r)>.443*o/a)return!1;r=u}const c=de(t.x,t.z,Math.atan2(n,s)),l=Math.ceil(o/2.39);c.d+=o/(2*l);for(let i=0;i<l;i++)if(c.x=t.x+n*(i+.5)/l,c.z=t.z+s*(i+.5)/l,Le(c))return!1;return!0}function X(t,e,n,s=!1){const o=Math.ceil(M(t,e)/.18);for(let a=s?0:1;a<=o;a++){const r=t.x+(e.x-t.x)*a/o,c=t.z+(e.z-t.z)*a/o;if(s&&(st(r-.42,c-.42)!==void 0||st(r+.42,c-.42)!==void 0||st(r-.42,c+.42)!==void 0||st(r+.42,c+.42)!==void 0)||nt(r,c,.353)||n&&me(r,c,n,.35))return!1}return!0}function Co(t,e){const n=M(t,e),s={x:(t.x+e.x)*.5,z:(t.z+e.z)*.5,c:(e.z-t.z)/n,s:(e.x-t.x)/n,w:.35,d:n*.5+.35};for(const o of De){const a=o.w+o.d+s.d+6.5;if(Math.abs(s.x-o.x)>a||Math.abs(s.z-o.z)>a)continue;const r={...o,x:o.x+1.36*o.s,z:o.z+1.36*o.c,w:o.w+2.76,d:o.d+3.96};if(Ie(s,r))return!0}return!1}function Lo(t,e){let n=t;for(let s=0;s<7;s++){if(!nt(e.x,e.z,.451)&&M(t,e)>1.7){const a=dt(t,e,1500);if(!a.length||!X(a.at(-1),e))return;let r=Gt(e,!1)[0];for(let c=a.length-1;c>=0;c--){const l=a[c];l.adjacent=[{to:r,cost:M(l,r)}],r=l}return{to:r,cost:M(t,r)}}if(e.links.length!==2)return;const o=e.links[0].to===n?e.links[1].to:e.links[0].to;n=e,e=o}}function Do(t,e){if(t.adjacent)return t.adjacent;const n=t.adjacent=[];for(const{to:s,link:o}of t.origin.links)for(const a of Gt(s,e)){if(Math.abs(a.offset-t.offset)>1.01&&t.origin.nx*s.nx+t.origin.nz*s.nz>.9)continue;if(!(!t.offset&&!a.offset?we(o,e):a.adjacent?a.adjacent.some(l=>l.to===t):_t(t,a))){if(!e){const l=Lo(t,a);l&&n.push(l)}continue}const c=M(t,a);n.push({to:a,cost:c*o.bias+.39*Math.abs(a.offset)+.81*Math.abs(a.offset-t.offset)})}return n}function Io(t,e){return e.origin.bridge||et(e.x,e.z,!0)>-1.89?!1:!!ze(t,e)}function ze(t,e){const n=M(t,e)||1,s=(e.z-t.z)/n,o=(e.x-t.x)/n;for(const a of[-1,1]){const r=(c,l,i)=>!nt(e.x+a*c*s+o*l,e.z-a*c*o+s*l,i);if(r(1.325,.167,.33)&&r(1.096,.618,.15)&&r(1.43,.794,.15)&&r(1.738,.955,.15))return{x:e.x+a*1.325*s+o*.167,z:e.z-a*1.325*o+s*.167}}return null}function mt(t,e,n,s,o){const a=To[+n]??=Uo(n),r=n&&s<0,c=[],l=new Map,i=[],u=n?27:4.5,g=1.11;let m=1/0,x=1/0;for(const h of a){const F=(h.x-t.x)**2+(h.z-t.z)**2;m=Math.min(m,F),(!r||!h.bridge)&&(x=Math.min(x,(h.x-e.x)**2+(h.z-e.z)**2))}m=Math.sqrt(m),x=Math.sqrt(x);for(const h of a)(h.x-t.x)**2+(h.z-t.z)**2<(m+9)**2&&c.push(...Gt(h,n));c.sort((h,F)=>M(t,h)-M(t,F));const f=(h,F,z)=>{if(F>=(l.get(h)??1/0))return;l.set(h,F);const k=M(h,e);ve(i,{a:h,d:F,gap:k,parent:z,score:F+k*g})},p=!n&&m>=6&&m<=16;let d=!1;for(const h of c){const F=p&&i.length>=4;if(!(!(n?_t(t,h):X(t,h,o,F))||F&&Co(t,h))&&(f(h,M(t,h)*1.37,null),h.origin.w>=3&&(d=!0),i.length>=4&&(n||i.length>=12||!p&&(d||m>6))))break}let v=[];if(!i.length&&!n&&c.length){for(const h of c.slice(0,3))if(v=dt(t,h,4e3,o,!0),v.length&&X(v.at(-1),h,o)){f(h,v.length,null);break}}const y=Math.max(0,x-ye);let w,q=1/0;for(;i.length;){const h=ge(i),{a:F,d:z,gap:k,parent:j}=h;if(z>l.get(F))continue;if(h.score+(u-g)*y>q)break;const V=z+k*u,S=k<x+14||!w||k<w.gap-4;if(V<q&&(!r||S&&Io(j?.a??t,F))&&(q=V,w=h,k<x+(r?1.08:.26)))break;for(const{to:A,cost:R}of Do(F,n))o&&M(F,o)<7&&!X(F,A,o)||f(A,z+R,h)}if(!w)return[];const b=[];for(let h=w;h;h=h.parent)b.push({x:h.a.x,z:h.a.z});if(b.reverse(),!n){v.length||(v=ee(t,b[0]));const h=b.at(-1);M(h,e)>1.65&&(X(h,e,o)?b.push(...ee(h,e),{x:e.x,z:e.z}):b.push(...dt(h,e,7e3,o,!0)))}return v.concat(b)}function ee(t,e){const n=[],s=Math.ceil(M(t,e)/3.4);for(let o=1;o<s;o++)n.push({x:t.x+(e.x-t.x)*o/s,z:t.z+(e.z-t.z)*o/s});return n}const jo=[mo,...xo,po],Ft=he.find(([t])=>t===1219538282)?.[1],Rt={x:-487.6,z:-136.65},Tt={x:-706.17,z:-151.1},yt=(t,e)=>e.reduce((n,s,o)=>n+M(o?e[o-1]:t,s),0);function be(t,e,n){if(M(t,n)>6)return;const s=M(n,Rt)<12;if(!s&&M(n,Tt)>=12)return;const[o,a]=s?Ft[1]:Ft.at(-2),r={x:o,z:a},c=dt(t,r,2200,n,!0);if(!c.length||!X(c.at(-1),r,n))return;const l=mt(r,e,!1,-1,n);if(l.length&&M(l.at(-1),e)<1.65)return[...c,r,...l]}function Bo(t,e,n){if(!n.length)return n;const s=M(t,Rt)<M(t,Tt)?Rt:Tt,o=mt(t,s,!0,-1,null);if(!o.length||M(t,o[0])>4.9||M(o.at(-1),s)>2.4)return n;const a=o.at(-2)??t,r=o.at(-1),c=ze(a,r);if(!c||M(a,r)<.05)return n;const l=de(r.x,r.z,Math.atan2(a.x-r.x,a.z-r.z)),i=n.at(-1),u=mt(i,e,!1,-1,null),g=be(c,e,l);if(!g||!u.length||M(u.at(-1),e)>=1.65)return n;const m=Math.max(0,yt(t,o)-yt(t,n));return yt(i,u)-yt(c,g)>35+m/2.5?o:n}let C;function un(t){return t&&t===C?.target?C.stop:null}function fn(t,e,n=-1,s=null){if(!e)return C=null,[];const o=!s,a=M(t,e),r=n<0&&!!Ft&&jo.some(g=>e.kind===g.kind&&e.x===g.x&&e.z===g.z);if(C&&C.job===n&&C.driving===o&&C.hunt===r&&M(e,C.goal)<(C.target===e?1.4:.01)&&(!s||M(s,C.body)<.2&&Math.abs(C.body.c-s.c)+Math.abs(C.body.s-s.s)<.05)){const{line:g,previous:m}=C;if(C.target=e,M(t,m)<.7)return g;let x=0,f=M(t,m);for(let p=0;p<Math.min(g.length,10);p++){const d=M(t,g[p]);d<f&&(x=p+1,f=d)}if(x&&(C.previous=g[x-1],g.splice(0,x)),f<4.9&&(g.length||o||a<4))return g}let l=[];const i=o&&r&&Ce(t.x,t.z,Ft)<7;if(!i&&(a>=4||o&&et(t.x,t.z,!0)>-1.89)&&(!o&&a<=112&&(l=dt(t,e,38e3,s)),r&&!o&&!l.length&&(l=be(t,e,s)??[]),l.length||(l=mt(t,e,o,n,s)),r&&o&&(l=Bo(t,e,l)),!o&&M(l.at(-1)??t,e)>1.65)){const g=mt(e,t,!1,n,s),m=g.at(-1);m&&M(t,m)<1.65&&X(t,m,s)&&X(g[0],e,s)&&(l=g.reverse(),l.push({x:e.x,z:e.z}))}const u=o&&n<0?l.at(-1)??(a<4||i?{x:t.x,z:t.z}:null):null;return C={target:e,job:n,driving:o,hunt:r,body:s&&{...s},line:l,stop:u,goal:{x:e.x,z:e.z},previous:{x:t.x,z:t.z}},l}const{floor:Y,abs:$,min:qt,max:ot,imul:ct,cos:lt,sin:ut}=Math,Po=2*Math.PI,D=2,Go=51,_o=(t,e)=>t*2e3+e,K=new Map,oe=new so,$o=new ao,Ut=new I(1e5,0,0),Mt=new it,Me=new Pt,Ct={value:0},ke={value:0},J={value:1},Fe={value:new I},qe={value:new I},Se={value:new Bt},Ve={value:new Bt};let ft,kt,Lt,Ae;function at(t,e){let n=ct(t,461845907)^ct(e,133854355);return n=ct(n^n>>>16,73244475),((n^n>>>16)>>>0)/4294967296}function tt(t,e){const n=Y(t),s=Y(e),o=t-n,a=e-s,r=o*o*(3-2*o),c=a*a*(3-2*a);return(1-c)*((1-r)*at(n,s)+r*at(n+1,s))+c*((1-r)*at(n,s+1)+r*at(n+1,s+1))}const zt={},ht={};function Oo(t,e){const n=-et(t,e);let s=1;if(n<.28){if(!je(t,e,zt)||$(zt.across)>.247||zt.margin<.4)return 0;s=.67-.85*$(zt.across)}else{if((Ee(t,e)??(n<.64?1:0))>.171)return 0;n<.93&&(s=.29+(n-.28)*1.09)}return Be(t,e)<.116||st(t,e)||Pe(t,e)>-.264||!We(t,e,ht)||nt(t,e,.08)||$(t-77.95)<7&&$(e-22.65)<7&&ot($(.99827*(t-77.95)-.05872*(e-22.65)),$(.05872*(t-77.95)+.99827*(e-22.65)))<6.7?0:s*(1-.39*ht.grade)}function Eo(t,e){let n=at(t,e)*4294967296|0;const s=()=>((n=ct(n,1664525)+1013904223)>>>0)/4294967296,o=[];let a=-1/0,r=1/0;for(let l=0;l<D*D*Go;l++){const i=D*(t+s()),u=D*(e+s()),g=tt(i*.38,u*.38),m=.42*g+.39*tt(i*1.92+21,u*1.76-18)+.19*tt(i*6,u*6);if(m<.172+s()*.484)continue;const x=Oo(i,u);if(!x)continue;const f=.21+.51*g+.28*tt(u*2.6,i*2.6),p=qt(1,ot(0,.54+.635*s()-1.122*f)),d=tt(i*.213+2,u*.213-31),v=x*(.037+.135*m*m+.07*d*d)*(.64+.78*s()),y=tt(i*.91-3,u*.91+9)>.498+s()*.624,w=Po*s(),q=4.78+5.29*s()**2,b=.78+.63*s();o.push(i,ht.y-.006,u,v,lt(w)*b,ut(w)*b,p,y?-q:q),a=ot(ht.y,a),r=qt(ht.y,r)}return o.length?{box:new fo(new I(t*D-.28,r-.08,e*D-.28),new I((t+1)*D+.28,a+.41,(e+1)*D+.28)),roots:new Float32Array(o)}:{roots:[]}}function ne(t){const e=[],n=[],s=[],o=[],a=[];let r=t?83281372:1363486739;const c=()=>((r=ct(r,1664525)+1013904223)>>>0)/4294967296,l=t?3:9;for(let x=0;x<l;x++){let z=function(j,V,S,A,R=0){e.push(v+p*j+d*V,w*S,y+d*j-p*V),a.push(x+.1),n.push(F.r*A*h,F.g*A*h,F.b*A*h),s.push(p*.38+d*R,1,d*.38-p*R)};const f=x*2.39996+.55*c(),p=lt(f),d=ut(f),v=(c()-.5)*.432,y=(c()-.5)*.432,w=.63+.57*c(),q=.38+.776*c(),b=.023+.028*c(),h=.72+.421*c(),F=t?new Ht(7377724):new Ht(7901756),k=e.length/3;if(!t)z(0,-b,-.126,.147),z(0,b,-.126,.173),z(.254*q,-b*.691,.584,.704,-.31),z(.254*q,b*.691,.584,.813,.31),z(q,0,.946-.28*q+.15*c(),1.381),o.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);else{const j=.27+q*.22;z(0,-.021,-.071,.246),z(0,.021,-.071,.236),z(j,0,.523,.59),o.push(k,k+1,k+2);for(let V=-1;V<=1;V++){const S=e.length/3,A=1.924*V;for(const[R,_,B,L]of[[0,0,0,.583],[.187,-.126,.016,.8],[.19,0,.078,1.1],[.187,.126,.021,.91],[.319,-.059,.09,1.16],[.332,.056,.079,1.14]])z(j+R*lt(A)-_*ut(A),R*ut(A)+_*lt(A),.512+B+.116*R,L,2.6*_);o.push(S,S+1,S+2,S+2,S+3,S,S+1,S+4,S+2,S+2,S+5,S+3,S+2,S+4,S+5)}}}const i=new ro;i.setAttribute("position",new wt(e,3)),i.setAttribute("normal",new wt(s,3)),i.setAttribute("color",new wt(n,3)),i.setAttribute("blade",new wt(a,1)),i.setIndex(o);const u=new io(new Float32Array(8*(t?4096:13948)),8);u.setUsage(co),i.setAttribute("root",new Kt(u,4,0)),i.setAttribute("species",new Kt(u,4,4)),i.instanceCount=0;const g=new lo({vertexColors:!0,side:uo});g.onBeforeCompile=x=>{vo(x),Object.assign(x.uniforms,{meadowTime:Ct,moisture:ke,leftFoot:Fe,rightFoot:qe,truck:Se,cycle:Ve,reach:J,plantFocus:jt}),x.vertexShader=`
    ${$e}
    uniform float meadowTime,moisture,reach;
    uniform vec3 leftFoot,rightFoot;
    uniform vec4 truck,cycle;
    attribute vec4 root,species;
    attribute float blade;
    `+x.vertexShader.replace("#include <beginnormal_vertex>",`
        mat2 turn=mat2(species.xy,vec2(-species.y,species.x));
        vec3 objectNormal=normal;
        objectNormal.xz=turn*normal.xz;
      `).replace("#include <begin_vertex>",`
        vec2 xz=root.xz;
        float dist=distance(cameraPosition.xz,xz);
        float end=abs(species.w)*reach;
        float lod=max(atFeet(xz,dist),1.-smoothstep(end*.55,end,dist));
        // Press only under a planted shoe. Leaves can stand between
        // the feet, and flex back when Haru lifts her heel.
        vec2 dl=xz-leftFoot.xy,dr=xz-rightFoot.xy;
        float l=(1.-smoothstep(.062,.207,length(dl)))*leftFoot.z;
        float r=(1.-smoothstep(.062,.207,length(dr)))*rightFoot.z;
        float stomp=max(l,r);
        vec2 foot=dl*l+dr*r;
        vec2 wheel=mat2(truck.w,truck.z,-truck.z,truck.w)*(xz-truck.xy);
        float tire=(1.-smoothstep(.101,.225,abs(abs(wheel.x)-.648)))*
                   (1.-smoothstep(.16,.344,min(abs(wheel.y+.905),abs(wheel.y-1.017))));
        vec2 hub=mat2(cycle.w,cycle.z,-cycle.z,cycle.w)*(xz-cycle.xy);
        float tread=(1.-smoothstep(.032,.119,abs(hub.x)))*
                    (1.-smoothstep(.057,.181,abs(abs(hub.y)-.528)));
        float bend=max(stomp,max(tire,tread));
        float q=position.y;
        float gust=sin(dot(xz,vec2(.538,.284))-meadowTime*1.86+.79*sin(xz.y*.71-meadowTime*.694));
        float wave=sin(dot(xz,vec2(1.41,-.636))-meadowTime*3.44+.39*sin(xz.x*2.13+meadowTime));
        vec3 variation=fract(vec3(species.yxx)*vec3(13.7,7.142,2.18)+vec3(.073,.591,.477)*blade);
        variation+=dot(variation,variation.zxy+26.7);
        variation=fract(variation.xyz*variation.yzx);
        float scatter=variation.y;
        float height=(.643+.596*scatter)*smoothstep(.04,.25,variation.z);
        vec3 transformed=position;
        transformed.xz=turn*position.xz*(.678+.512*variation.x)+q*q*(vec2(.178,.075)*(.31+.58*gust+.23*wave+.24*scatter));
        transformed.xz+=q*foot*4.79;
        transformed.y=q*height*(1.-.858*bend)-.21*(1.-lod);
        transformed=root.xyz+transformed*(root.w*lod);
        vColor.xyz*=mix(vec3(.69,.861,.746),vec3(1.823,1.034,.923),species.z);
        vColor.xyz*=mix(vec3(.789,.844,.6),vec3(1.27,1.17,.912),variation.x);
        vColor.xyz*=(1.-.18*bend)*(1.-.212*moisture)*(.827+.173*height);
      `),x.fragmentShader=x.fragmentShader.replace("#include <normal_fragment_begin>",`#include <normal_fragment_begin>
normal*=faceDirection;`)};const m=new xe(i,g);return m.layers.set(1),m.frustumCulled=!1,m.receiveShadow=!0,m.name=t?"Wild sorrel":"Summer grasses",It.add(m),{data:u,o:m,g:i}}function Wo(){const t=U.position;Ut.copy(t),Mt.copy(jt.value),Me.copy(U.quaternion),Lt=U.fov,Ae=U.aspect,oe.setFromProjectionMatrix($o.multiplyMatrices(U.projectionMatrix,U.matrixWorldInverse));const e=ot(Jt,10.21*J.value)+.377,n=Y(t.x/D),s=Y(t.z/D),o=Math.ceil(e/D)+1;if(K.size>(o*2+2)**2)for(const a of K.keys()){const r=Math.round(a/2e3),c=a-2e3*r;($(r-n)>o||$(c-s)>o)&&K.delete(a)}ft.g.instanceCount=kt.g.instanceCount=0;for(let a=Y((t.x-e)/D);a<=Y((t.x+e)/D);a++)for(let r=Y((t.z-e)/D);r<=Y((t.z+e)/D);r++){const c=_o(a,r);K.has(c)||K.set(c,Eo(a,r));const{box:l,roots:i}=K.get(c);if(!(!l||!oe.intersectsBox(l)))for(let u=0;u<i.length;u+=8){const g=t.x-i[u],m=t.z-i[u+2],x=i[u+7],f=$(x)*J.value+.375,p=g*g+m*m;if(p>=f*f&&(p>=(Jt+.375)**2||(Mt.x-i[u])**2+(Mt.y-i[u+2])**2>=(Oe+.375)**2))continue;const{data:d,g:v}=x<0?kt:ft;if(v.instanceCount>=d.count)continue;const y=v.instanceCount++*8;for(let w=0;w<8;w++)d.array[y+w]=i[u+w]}}for(const{o:a,data:r,g:c}of[ft,kt])a.visible=c.instanceCount>0,a.visible&&(r.clearUpdateRanges(),r.addUpdateRange(0,c.instanceCount*8),r.needsUpdate=!0)}function se(t,e){if(!e){t.value.z=0;return}t.value.set(e.x-.042*ut(e.yaw),e.z-.042*lt(e.yaw),1-W.smoothstep(e.up,.013,.104))}function hn(t,e,n,s){ft||(ft=ne(!1),kt=ne(!0));const o=qt(.14,ot(0,t-Ct.value));Ct.value=t,ke.value=Xe.wet,se(Fe,e?.[0]),se(qe,e?.[1]),Ve.value.set(s.x,s.z,s.s,s.c),Se.value.set(n.x,n.z,n.s,n.c);const a=_e.value*(fe(T)?.766:1),r=Ut.x>1e4||Lt!==U.fov?a:J.value+qt(o*.39,ot(-o*.39,a-J.value));(Ut.distanceToSquared(U.position)>.065||Mt.distanceToSquared(jt.value)>.065||$(Me.dot(U.quaternion))<.99983||Lt!==U.fov||Ae!==U.aspect||r!==J.value)&&(J.value=r,Wo())}const{sin:Z,cos:$t,abs:St,sqrt:Xo,min:Dt,max:Re,PI:rt}=Math,Yo=new I(0,-1,0),E=new I,xt=new Pt,ae=new Pt,P=new I,Te=new I,At=new I,re=.431,Zo=new I(1,0,0),ie=new I,ce=new I;function No(t,e){const n=t.children[0].geometry,s=n.attributes.position;for(let o=0;o<s.count;o++){const a=-s.getY(o);if(a<=17)continue;const c=7.95+s.getX(o)*e+.24*(a-17),l=(a-17)/6.84;s.setXY(o,e*(c*$t(l)-7.95),-17-c*Z(l))}s.needsUpdate=!0,n.computeVertexNormals()}function Ue(t,e,n,s,o,a){const r=s.length(),c=W.clamp(o.length(),St(n-r)+.01,n+r-.01);o.normalize();const l=(n*n-r*r+c*c)/(2*c);a.addScaledVector(o,-a.dot(o)).normalize(),At.copy(o).multiplyScalar(l).addScaledVector(a,Xo(Re(0,n*n-l*l))),o.multiplyScalar(c).sub(At),t.quaternion.setFromUnitVectors(Yo,At.normalize()),xt.copy(t.quaternion).invert(),e.quaternion.setFromUnitVectors(s.normalize(),o.applyQuaternion(xt).normalize())}function Qo(t,e,n){const{pivot:s,trunk:o,arms:a,elbows:r,hands:c}=t,l=e?.position.y>1.3?.203:.177;for(let i=0;i<2;i++){const u=i?1:-1;if(e){const g=(u===1?rt-.19:.19)+n;P.set(l*$t(g),l*Z(g),0),P.applyAxisAngle(Zo,e.rotation.x).add(e.position)}else P.set(-u*.304,1.114,-1.107);P.sub(s.position),P.set(-P.x,P.y,-P.z).multiplyScalar(1/s.scale.y),P.sub(o.position).applyQuaternion(xt.copy(o.quaternion).invert()).sub(a[i].position),c[i].rotation.set(e?.063:-.173,e?-u*.08:u*1.39,-u*.089),E.set(-u*(e?14.2:16.37),-31,0).applyQuaternion(c[i].quaternion).add(c[i].position),Ue(a[i],r[i],-r[i].position.y,E,P,Te.set(u*.65,-1,.13))}}function le(t,e,n,s,o,a){const{pivot:r,legs:c,knees:l,feet:i}=t,u=e?1:-1;P.set(r.position.x-n,s-r.position.y,r.position.z-o).multiplyScalar(1/r.scale.y).sub(c[e].position),Ue(c[e],l[e],-l[e].position.y,E.copy(i[e].position),P,Te.set(u*.234,0,-1)),xt.copy(c[e].quaternion).multiply(l[e].quaternion).invert(),i[e].rotation.set(a,-u*.091,0),i[e].quaternion.premultiply(xt)}function Jo(t,e,n){const{apron:s,trunk:o,legs:a,knees:r}=t,c=s.geometry.attributes.position;ae.copy(o.quaternion).invert();for(let l=0;l<2;l++)(l?ce:ie).copy(r[l].position).applyQuaternion(a[l].quaternion).add(a[l].position).sub(o.position);for(let l=0;l<c.count/2;l++){const i=l*3,u=e[i],g=e[i+1],m=e[i+2];if(g>33)continue;const x=W.clamp((33-g)/199,0,1),f=u<0?ie:ce,p=W.smoothstep(St(u),71,98);if(n){const v=Re(0,-f.z);E.set(u*(1+.081*x),g+v*.089*x,m-(6+v*.91)*x)}else{const v=Dt(1,.215+x*1.06),y=W.smoothstep(x,.79,1),w=(f.y+38)*v+25-22*v;E.set(u*(1+x*.27),w-18*y-7*p+2*Z(u*.147),-(45+x*133)+p*21)}E.applyQuaternion(ae);const d=W.smoothstep(x,0,n?.61:.31);c.setXYZ(l,u+(E.x-u)*d,g+(E.y-g)*d,m+(E.z-m)*d)}c.needsUpdate=!0,s.geometry.computeVertexNormals()}let bt;function Ho(t,e,n,s,o){const a=bt??yo(0,0,void 0,"haru",!1,void 0,new ho);bt||a.hands.forEach((y,w)=>No(y,w?1:-1)),bt=null,zo(a,null,s);const{pivot:r,trunk:c,head:l,apron:i,knot:u}=a;Mo(l,o);const g=a.young?a.school.addedReach:0,m=e==="cultivator",x=e==="tractor",f=i.geometry.attributes.position.array.slice();r.rotation.y=rt,t.add(r),u.visible=m&&!a.young;let p=0,d=0,v=0;return{seat:r,pose(y,w,q,b,h,F){const z=Z(w*31.8)*(6e-4+71e-5*F),k=Z(w*1.68),j=1-Math.exp(-y*8);v+=((q<-.13?.56:0)-v)*j,d+=(Dt(1,St(q)*2.9)-d)*j,p+=y*q*rt/re;const V=.021*Z(p*2)*d,S=m?.691+g-.016*d+V*.54:x?1.206:1.089,A=m?-1.614:x?-.623:-.341;r.position.set(m?.029*$t(p)*d:0,S-323*r.scale.y+z,A),c.rotation.set(-(m?.232:x?.263:.203)+.008*k-.033*d-.036*F,.067*b+v*.21,-.082*b+(m?V:0),"YXZ"),l.rotation.set((m?-.011:.049)+.02*k+.131*F,-.54*b+v+.021*Z(w*.931),.051*b,"YXZ"),bo(l,w);for(let R=0;R<2;R++){const _=R?1:-1;if(m){const B=W.euclideanModulo(p/rt+.5+R,2),L=B>1?B-1:0,O=(B<1?1-2*B:2*W.smoothstep(L,0,1)-1)*d,pt=Z(rt*L)*d;le(a,R,-_*.111,.048+pt*.071,A+re*.5*O,.09*O-.14*pt)}else{const B=R===0?Dt(1,St(q))*.02:0;le(a,R,-_*(x?.237:.269),x?.815-B:.758,x?-.195:-.036,.131-B*3)}}Qo(a,n,h),a.young?a.school.drape():Jo(a,f,m)},release(){r.removeFromParent(),i.geometry.attributes.position.array.set(f),bt=a}}}function dn(t,e,n=!1,s=-1){const o=go(t,e),{g:a,wheels:r,rotor:c,hitch:l,rack:i,claws:u,steer:g}=o,m=Ho(a,t,g,n,s),x=wo(t,e),f=t==="tractor",p=t==="cultivator",d=f?1.667:1.153,v=p?.171:f?-.773:-.411,{cos:y,sin:w,abs:q,atan:b,tan:h,exp:F,max:z,PI:k}=Math;for(const[L,O]of r)Vt(a,O*.961,O*1.13,L.position.x,L.position.z),L.rotation.order="YXZ";Vt(a,p?1.22:2.11,p?1.54:f?5.38:3.36,0,p?-.031:f?-.36:0),p&&Vt(a,.86,1.041,0,-1.61);let j=0,V=0,S=0,A=0,R=0,_=!1;function B(L,O,pt,Ot){if(_)return;j+=L;const Et=O*L,Wt=1-F(-L*8);V+=(+!!Ot-V)*(1-F(-L*6)),A+=(W.clamp(pt,-.74,.74)-A)*Wt;const Xt=-.715*A;g&&(g.rotation.z=Xt);const Yt=h(A)/d;for(const[Q,vt,gt]of r){const Zt=z(.18,1-Yt*Q.position.x),Nt=gt?b((Q.position.z-v)*Yt/Zt):0;Q.rotation.y=Nt,Q.rotation.x=(Q.rotation.x+Et*Zt/(vt*y(Nt)))%(2*k)}if(c&&(S+=((Ot?8.41+q(O)*2.32:0)-S)*Wt,c.rotation.x=(c.rotation.x+L*S)%(2*k),f?l.rotation.x=.211-.254*V:c.position.y=.223-.087*V),i){R+=Et*V*2*k/.324,l.position.y=.102-.212*V,i.position.x=.082*w(R/11);for(const[Q,vt]of u.entries()){const gt=R+Q%2*k;vt.rotation.x=-.424*V+.414*V*y(gt),vt.position.z=-1.466+.042*V*w(gt)}}m.pose(L,j,O,A,Xt,V)}return B(0,0,0,!1),{g:a,animate:B,seat:m.seat,dispose(){_||(_=!0,m.release(),o.release(),x())}}}export{ln as a,dt as b,dn as c,un as d,So as e,fn as g,hn as m,Fo as n,rn as p,cn as r,qo as t};
