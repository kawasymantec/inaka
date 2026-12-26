const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./fitting-O1cbxf-b.js","./ground-Dtm317L-.js","./three-core-BqQSn-NT.js","./three-DVV7RK4k.js","./village-CTFfRaqk.js","./elevation-BhiAKKZ1.js","./hairpin-TC8Vvi2M.js"])))=>i.map(i=>d[i]);
import{W as _,aD as dt,aE as ut,y as S,aF as st,aG as pt,aH as kt,aI as Mt,aJ as gt,aK as it,_ as Lt,aL as xt,aM as At}from"./scenery-B4stQoCc.js";import{m as mt,u as vt,z as Tt,e as Z}from"./sound--DkaDgyy.js";import"./ground-Dtm317L-.js";import"./three-core-BqQSn-NT.js";import"./three-DVV7RK4k.js";import"./village-CTFfRaqk.js";import"./elevation-BhiAKKZ1.js";import"./landmarks-DAdK7mUV.js";const Q=[{name:"藍の朝顔",note:"白磁に濃淡のある藍で朝顔を染め付けました。"},{name:"青磁の波しぶき",note:"青磁の玉に白い波を重ね、銀の雫をひとつ。"},{name:"朱の金魚",note:"水草の間を朱の金魚が泳ぐ色絵のかんざし。"},{name:"藤紫の桔梗",note:"薄紫の桔梗を銀で縁取り、花びらを下げました。"},{name:"瑠璃の花火",note:"深い瑠璃の夜空に金と朱の花火がひらきます。"},{name:"錦の牡丹",note:"紅地に白い牡丹を金彩で描き、絹の房を添えました。"}];function zt({canvas:s,game:d,play:p,finish:j,error:et}){const R=new AbortController,E=(e,r,k)=>e.addEventListener(r,k,{signal:R.signal});let v=null,F=0,a=!0,f=0,L=!1;const x=new Set,B=d.id==="rings",u={x:400,y:B?690:400};function $(e){const r=s.getBoundingClientRect();return u.x=(e.clientX-r.left)*800/r.width,u.y=(e.clientY-r.top)*800/r.height,d.grip?.(u,e,r),[u.x,u.y]}function D(){x.clear();const e=v;v=null,e!==null&&s.hasPointerCapture(e)&&s.releasePointerCapture(e),(e!==null||L)&&d.cancel(),L=!1}const y=d.grip&&s.closest(".fg-game")||s;E(y,"pointerdown",e=>{if(!(a||v!==null||L||e.button!==0)){if(e.target!==s){if(e.pointerType!=="touch"||e.target.closest("button"))return;const r=s.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right+56||e.clientY>r.bottom+56)return}e.preventDefault(),s.focus({preventScroll:!0}),v=e.pointerId,s.setPointerCapture(v),d.down(...$(e))}}),E(s,"pointermove",e=>{a||L||v!==null&&v!==e.pointerId||(e.pointerType==="mouse"||v!==null)&&d.move(...$(e))}),E(s,"pointerup",e=>{a||v!==e.pointerId||(v=null,d.up(...$(e)))});for(const e of["pointercancel","lostpointercapture"])E(s,e,r=>{v===r.pointerId&&D()});E(s,"contextmenu",e=>e.preventDefault());function z(e){if(a||v!==null||e.metaKey||e.ctrlKey||e.altKey)return;const r=e.code;if(r.startsWith("Arrow")){e.preventDefault(),x.add(r),e.repeat||P(.011);return}if(e.target.tagName!=="BUTTON"){if(!e.repeat&&d.key?.(r)){e.preventDefault();return}["Space","Enter"].includes(r)&&(e.preventDefault(),!(e.repeat||L)&&(B&&Object.assign(u,{x:400,y:690}),L=r,d.down(u.x,u.y)))}}function J(e){x.delete(e.code),!a&&L===e.code&&(L=!1,d.up(u.x,u.y))}E(window,"keydown",z),E(window,"keyup",J);const w=e=>Number(x.has("Arrow"+e));function P(e){if(!x.size||v!==null)return;const r=e*(L?208:346),k=(K,I)=>Math.max(16,Math.min(784,K+I*r));u.x=k(u.x,w("Right")-w("Left")),u.y=k(u.y,w("Down")-w("Up")),d.move(u.x,u.y)}function M(e){if(a)return;const r=Math.min(.05,Math.max(0,(e-f)/1e3));f=e;try{P(r);const k=p(r);if(k!==void 0){q(),j(k);return}}catch(k){q(),et(k);return}F=requestAnimationFrame(M)}function o(){a||(a=!0,cancelAnimationFrame(F),D())}function H(){!a||R.signal.aborted||(s.focus({preventScroll:!0}),f=performance.now(),a=!1,F=requestAnimationFrame(M))}function q(){o(),R.abort()}return{pause:o,resume:H,dispose:q}}const St={back:'<path d="m14 5-7 7 7 7"/>',arrow:'<path d="M4 12h16M13 5l7 7-7 7"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',sound:'<path d="M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14"/>',mute:'<path d="M3 9v6h4l5 4V5L7 9zM16 9l6 6M16 15l6-6"/>',pause:'<path stroke-width="3" d="M8 5v14M16 5v14"/>',pin:'<path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13Z"/><circle cx="12" cy="9" r="2.3"/>',ticket:'<path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6zM15 6v1m0 4v2m0 4v1"/>',check:'<path d="m4 13 5 5L20 6"/>'},C=s=>`<svg aria-hidden="true" viewBox="0 0 24 24">${St[s]}</svg>`,N=(s,d="")=>`<img src="./prize/${s}.webp" alt="${d}" draggable="false">`,tt=s=>`<span class="fg-ticket">${C("ticket")} ${s}枚</span>`,m=(s,d,p="")=>`<button type="button" data-go="${s}" class="${p}">${d}</button>`,at=s=>s<0?"未挑戦":"最高 "+s.toLocaleString("ja-JP")+"点";function ht(s,d){return s>=d.threshold[2]?'<em class="fg-seal fg-gold" aria-label="一等">極</em>':s>=0?'<em class="fg-seal">済</em>':""}const Et=s=>s>=0?"＋"+S(s):"−"+S(-s),Ht='<span class="fg-waves" aria-hidden="true"></span>';function Kt({save:s,hero:d,index:p=-1,persist:j,equip:et,guide:R,arrive:E,exit:v,sound:F}){const a=s.fair,f=document.createElement("div");f.className="fairground",f.setAttribute("role","dialog"),f.setAttribute("aria-label","風鈴まつりの縁日"),f.setAttribute("aria-modal","true"),document.body.append(f);const L=new AbortController,x=(t,i,n)=>t.addEventListener(i,n,{signal:L.signal});let B=!1;function u(){B||(B=!0,vt(),Tt(0,!0))}x(f,"pointerdown",u),x(window,"keydown",u);let $=null,D=null,y="",z=a.pin>=0?a.pin:0,J=z,w=null,P=!1,M=0;const o=t=>f.querySelector(t),H=t=>a.best[t],q=(t,i)=>{y=t,f.dataset.view=t,f.innerHTML=i,f.tabIndex=-1,f.focus({preventScroll:!0}),f.scrollTop=0};function e(){return`<div class="fg-purse" aria-label="所持金と引換券"><b>${S(s.money)}</b>${tt(a.tickets)}</div>`}function r(){return`<button type="button" class="fg-round" data-go="audio" aria-label="効果音" aria-pressed="${!mt}">${C(mt?"mute":"sound")}</button>`}function k(t=!1){return`<div class="fg-top">
      ${m(t?"close":"home",C("back")+(t?"里に戻る":"屋台一覧"),"fg-back")}
      <div class="fg-tools">${e()}${r()}</div>
    </div>`}function K(t=""){M++,P=!1,D?.dispose(),D=null;const i=st(a),n=pt(a);q("home",`
      ${k(!0)}
      <div class="fg-hub">
        <div class="fg-heading"><div>伊万里　大川内山</div><h2>風鈴まつり<span>縁日</span></h2></div>
        <div class="fg-cards">${_.map((c,l)=>m("booth-"+l,`
          <div class="fg-art">${N(c.id)}${ht(H(l),c)}</div>
          <div class="fg-label"><strong>${c.name}</strong><span>${S(c.fee)}</span></div>
          <div class="fg-desc">${c.id==="shooting"&&H(l)>=0?"５発":c.stock}<span>${H(l)>=0?at(H(l)):C("arrow")}</span></div>
        `,"fg-card")).join("")}</div>
        <div class="fg-stamps">
          <div class="fg-record"><div><b>${i===4?"縁日名人":"屋台めぐり"}</b><span>${i===4?n:i} / 4</span></div>
          <small>${n===4?"全店一等を達成！":i===4?"全店一等で引換券＋"+kt+"枚":"４店で遊ぶと初回 "+S(Mt)}</small></div>
          ${m("prizes",N("pin"+(a.pin>=0?a.pin:0))+"景品交換所"+C("arrow"),"fg-prizes")}
        </div>
        ${t?`<p class="fg-note" role="status">${t}</p>`:""}
      </div>`)}function I(t,i=""){M++,P=!1,p=t;const n=_[t],c=s.money>=n.fee;q("intro",`
      ${k()}
      <section class="fg-pavilion">
        <div class="fg-poster">${N(n.id)}${ht(H(t),n)}</div>
        <div class="fg-rules">
          <div class="fg-kicker">${n.stock}<i></i>${at(H(t))}</div>
          <h2>${n.name}</h2>
          <p>${n.guide}</p>
          <small>${n.points}</small>
          <small class="fg-keyboard">${n.keys}</small>
          <div class="fg-ranks">
          ${[3,2,1,0].map(l=>`
            <div><b>${dt[l]}</b><span>${l?n.threshold[l-1]+"点〜":"全員"}</span>
            ${tt(gt[l])}<span>${ut(n,l)?"＋"+S(ut(n,l)):""}</span></div>
          `).join("")}
          </div>
          ${i?`<div class="fg-note" role="alert">${i}</div>`:""}
          <div class="fg-actions">
          ${c?m("play",S(n.fee)+" で遊ぶ","fg-main"):`<span class="fg-deficit">参加料 ${S(n.fee)}<br>あと ${S(n.fee-s.money)} 必要です</span>`}
          ${m("trial","無料で練習",c?"":"fg-main")}
          </div>
          <div class="fg-subtext">練習では記録・景品は付きません</div>
          <div class="fg-directions">${m("mark",C("pin")+"地図に印を付ける")}${m("visit","屋台へ移動"+C("arrow"))}</div>
        </div>
      </section>`)}function bt(t){const i=w?.finish(t);if(!i)return;$=w=null;const n=_[p],{tier:c,previous:l,amount:h,bonus:A,master:b,fee:T,practice:g,first:Y}=i;g||j(),Z(c>1||A?"success":"paper",.7);const U=!g&&l>=0&&t>l;q("result",`
      ${k()}
      <section class="fg-result">
        ${Ht}
        <div class="fg-kicker">${n.name}<i></i>${g?"練習の結果":dt[c]}</div>
        <h2>${t.toLocaleString("ja-JP")}<small>点</small></h2>
        <div class="fg-kicker">${U?"自己ベスト更新！":at(H(p))}</div>
        ${g?"<p>練習おつかれさま。<br>本番は最後まで遊ぶと引換券がもらえます。</p>":`
        <div class="fg-wins">
          <div>${b?"縁日名人！ 特典込みの引換券":"引換券"} ${tt("＋"+(gt[c]+b))}</div>
          <div>賞金 <b>${S(h)}</b></div>
          ${A?`<div>四店制覇のお祝い <b>＋${S(A)}</b></div>`:""}
          <div>参加料を引いた収支 <b>${Et(h+A-T)}</b></div>
        </div>
        <div class="fg-recordline">${Y?"新しい印を獲得　":""}${st(a)===4?"全店一等　"+pt(a):"屋台めぐり　"+st(a)} / 4</div>`}
        <div class="fg-actions">${m("home","屋台一覧","fg-main")}${m("again",g?"本番の案内":"もう一度")}</div>
        ${m("prizes","景品交換所へ"+C("arrow"),"fg-link")}
      </section>`)}async function rt(t){if(P||y!=="intro"||$)return;const i=++M,n=_[p];P=!0,vt();const c=o(".fg-actions");c.innerHTML='<div class="fg-loading" role="status">屋台を準備中…</div>';try{let Y=function(W){if(b=W,y==="round"&&(o(".fg-stock").textContent=b.stock,o(".fg-points").textContent=b.score.toLocaleString("ja-JP")+"点",o(".fg-hint").textContent=b.hint,g&&b.colors!==void 0)){for(let G=0;G<4;G++)g.children[G].classList.toggle("caught",!!(b.colors&1<<G));const nt=g.lastElementChild;nt.style.setProperty("--paper",b.paper+"%"),nt.classList.toggle("thin",b.paper<=25),nt.setAttribute("aria-valuenow",b.paper)}};const l=await n.load();if(i!==M)return;const h=document.createElement("canvas");h.width=h.height=Math.min(1216,Math.max(800,Math.round(Math.min(innerHeight,innerWidth)*devicePixelRatio))),h.tabIndex=0,h.setAttribute("aria-label",n.name+"。"+n.guide);const A=h.getContext("2d",{alpha:!1});if(!A)throw Error("2D canvas unavailable");let b,T,g;const U=l.create({practice:t,ctx:A,sound:Z,status:Y,finish:W=>T=W}),ct=h.width/800,ft=W=>{A.save(),A.setTransform(ct,0,0,ct,0,0);try{U.draw(W)}finally{A.restore()}return T};if(ft(0),i!==M)return;if(w=At(s,p,t),!w)return I(p);P=!1,q("round",`
      <div class="fg-game">
        <div class="fg-gamebar">
          <div class="fg-game-info"><b>${n.name}</b>${t?"<em>練習</em>":""}</div>
          <div class="fg-tools">${r()}<button type="button" data-go="pause" class="fg-round" aria-label="一時停止">${C("pause")}</button></div>
        </div>
        <div class="fg-counts"><div class="fg-stock"></div><strong class="fg-points"></strong></div>
        <div class="fg-board"></div>
        <div class="fg-hint" role="status"></div>
        <div class="fg-keyboard">${n.keys}</div>
      </div>`),o(".fg-board").append(h),n.id==="goldfish"&&(o(".fg-game").classList.add("fg-tank"),g=document.createElement("div"),g.className="fg-catch",g.innerHTML='<i>赤</i><i>更</i><i>黒</i><i>金</i><span role="meter" aria-label="紙の強さ" aria-valuemin="0" aria-valuemax="100"></span>',o(".fg-stock").after(g)),Y(b),$=zt({canvas:h,game:{...U,id:n.id},play:ft,finish:bt,error:ot}),t||(j(),Z("coin",.81)),document.hidden?O():$.resume()}catch(l){i===M&&ot(l)}}function ot(t){console.error(t),w?.fail(),$?.dispose(),w=$=null,j(),I(p,"準備ができませんでした。参加料はかかっていません。")}function O(){if(y!=="round")return;$.pause(),y="pause";const t=document.createElement("div");t.className="fg-interrupt",t.innerHTML=`<div class="fg-result">
      <h2>ひと休み</h2>
      <p>${w.fee?"途中でやめると参加料は戻りません。<br>記録と引換券は最後まで遊んだ時に付きます。":"無料練習中です。"}</p>
      <div class="fg-actions">${m("resume","続ける","fg-main")}${m("quit","途中でやめる")}</div>
      </div>`,o(".fg-game").inert=!0,f.append(t),t.querySelector("button").focus({preventScroll:!0})}function lt(){o(".fg-interrupt").remove(),o(".fg-game").inert=!1,y="round",$.resume()}async function $t(){const t=++M;q("prizes",`
      ${k()}
      <section class="fg-pavilion fg-exchange">
        <div class="fg-try" aria-busy="true">${N("pin"+z)}<canvas tabindex="0" aria-label="ハルの試着。左右にドラッグか矢印キーで回転"></canvas><span>左右にドラッグして回転</span></div>
        <div class="fg-rules">
          <div class="fg-kicker">縁日の景品交換所</div>
          <h2>伊万里の玉かんざし</h2>
          <div class="fg-shelf">${Q.map((i,n)=>m("pin-"+n,N("pin"+n)+`<span>${i.name}</span><small></small>`)).join("")}</div>
          <div class="fg-selected" aria-live="polite"></div>
          <div class="fg-actions"></div>
        </div>
      </section>`),V(z);try{const{tryOn:i}=await Lt(async()=>{const{tryOn:n}=await import("./fitting-O1cbxf-b.js");return{tryOn:n}},__vite__mapDeps([0,1,2,3,4,5,6]),import.meta.url);if(t!==M||y!=="prizes")return;D=i(o(".fg-try canvas"),d,J),o(".fg-try img").remove(),o(".fg-try").removeAttribute("aria-busy")}catch(i){console.warn(i),t===M&&(o(".fg-try").innerHTML=N("pin"+z),o(".fg-try").removeAttribute("aria-busy"),V(z))}}function V(t,i="",n=t){z=t,J=n,D?.show(n);const c=o(".fg-try img");c&&(c.src="./prize/pin"+t+".webp");for(let T=0;T<Q.length;T++){const g=o('[data-go="pin-'+T+'"]');g.setAttribute("aria-pressed",t===T),g.querySelector("small").innerHTML=a.pin===T?"着用中":a.pins[T]?"交換済":tt(it[T])}const l=it[t]-a.tickets,h=a.pins[t],A=i||(!h&&l>0?"引換券があと"+l+"枚必要です。":"");o(".fg-selected").innerHTML=`<b>${Q[t].name}</b><span>${A||Q[t].note}</span>`;const b=h?a.pin===t?"はずす":"髪に挿す":it[t]+"枚で交換して挿す";o(".fg-exchange .fg-actions").innerHTML=(l>0&&!h?m("home","引換券を集める","fg-main"):m("equip",b,"fg-main"))+m("close","里に戻る")}function yt(){const t=a.pin===z?-1:z;xt(a,t)&&(j(),et(t),Z("bell3",.75),o(".fg-purse").outerHTML=e(),V(z,t<0?"かんざしをはずしました。":"髪に挿しました。このまま里を歩けます。",t))}function X(t=v){M++,D?.dispose(),L.abort(),f.remove(),t()}function wt(){y==="pause"?lt():y==="round"?O():y==="home"?X():K()}x(f,"click",t=>{const i=t.target.closest("button[data-go]");if(!i)return;const n=i.dataset.go,c=Number(n.split("-")[1]);n.startsWith("booth-")?I(c):n.startsWith("pin-")?V(c):n==="audio"?(F(),i.outerHTML=r(),o(".fg-board canvas")?.focus({preventScroll:!0})):n==="home"?K():n==="close"?X():n==="prizes"?$t():n==="equip"?yt():n==="again"?I(p):n==="trial"||n==="play"?rt(n==="trial"):n==="mark"?X(()=>R(_[p])):n==="visit"?X(()=>E(_[p])):n==="pause"?O():n==="resume"?lt():n==="quit"&&($.dispose(),w.cancel(),$=w=null,K())}),x(window,"keydown",t=>{t.metaKey||t.ctrlKey||t.altKey||t.repeat||(t.code==="Escape"?(t.preventDefault(),wt()):y==="intro"&&t.code==="Enter"&&t.target===f?(t.preventDefault(),s.money>=_[p].fee&&rt(!1)):y==="home"&&/^Digit[1-4]$/.test(t.code)&&I(+t.code.slice(-1)-1))}),x(window,"blur",O),x(document,"visibilitychange",()=>{document.hidden&&(B=!1,O())}),p>=0?I(p):K()}export{Kt as openFair};
