const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./fitting-CEWWfaQF.js","./ground-Bv_59b01.js","./three-core-DQu02hms.js","./three-BUSJ9Tu6.js","./village-CTFfRaqk.js","./elevation-BhiAKKZ1.js","./hairpin-UGTaF9pA.js"])))=>i.map(i=>d[i]);
import{an as _,bg as ft,bh as ut,C as S,bi as st,bj as pt,bk as kt,bl as Mt,V as gt,bm as mt,W as Lt,X as vt,ax as xt,bn as it,_ as At,bo as Tt,D as G,bp as zt}from"./scenery-Dr_XNFXZ.js";import"./ground-Bv_59b01.js";import"./three-core-DQu02hms.js";import"./three-BUSJ9Tu6.js";import"./village-CTFfRaqk.js";import"./elevation-BhiAKKZ1.js";import"./landmarks-CPsakBdt.js";const Q=[{name:"藍の朝顔",note:"白磁に濃淡のある藍で朝顔を染め付けました。"},{name:"青磁の波しぶき",note:"青磁の玉に白い波を重ね、銀の雫をひとつ。"},{name:"朱の金魚",note:"水草の間を朱の金魚が泳ぐ色絵のかんざし。"},{name:"藤紫の桔梗",note:"薄紫の桔梗を銀で縁取り、花びらを下げました。"},{name:"瑠璃の花火",note:"深い瑠璃の夜空に金と朱の花火がひらきます。"},{name:"錦の牡丹",note:"紅地に白い牡丹を金彩で描き、絹の房を添えました。"}];function St({canvas:s,game:u,play:p,finish:B,error:et}){const K=new AbortController,C=(e,r,k)=>e.addEventListener(r,k,{signal:K.signal});let v=null,F=0,a=!0,d=0,L=!1;const x=new Set,I=u.id==="rings",f={x:400,y:I?690:400};function $(e){const r=s.getBoundingClientRect();return f.x=(e.clientX-r.left)*800/r.width,f.y=(e.clientY-r.top)*800/r.height,u.grip?.(f,e,r),[f.x,f.y]}function H(){x.clear();const e=v;v=null,e!==null&&s.hasPointerCapture(e)&&s.releasePointerCapture(e),(e!==null||L)&&u.cancel(),L=!1}const y=u.grip&&s.closest(".fg-game")||s;C(y,"pointerdown",e=>{if(!(a||v!==null||L||e.button!==0)){if(e.target!==s){if(e.pointerType!=="touch"||e.target.closest("button"))return;const r=s.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right+56||e.clientY>r.bottom+56)return}e.preventDefault(),s.focus({preventScroll:!0}),v=e.pointerId,s.setPointerCapture(v),u.down(...$(e))}}),C(s,"pointermove",e=>{a||L||v!==null&&v!==e.pointerId||(e.pointerType==="mouse"||v!==null)&&u.move(...$(e))}),C(s,"pointerup",e=>{a||v!==e.pointerId||(v=null,u.up(...$(e)))});for(const e of["pointercancel","lostpointercapture"])C(s,e,r=>{v===r.pointerId&&H()});C(s,"contextmenu",e=>e.preventDefault());function z(e){if(a||v!==null||e.metaKey||e.ctrlKey||e.altKey)return;const r=e.code;if(r.startsWith("Arrow")){e.preventDefault(),x.add(r),e.repeat||P(.011);return}if(e.target.tagName!=="BUTTON"){if(!e.repeat&&u.key?.(r)){e.preventDefault();return}["Space","Enter"].includes(r)&&(e.preventDefault(),!(e.repeat||L)&&(I&&Object.assign(f,{x:400,y:690}),L=r,u.down(f.x,f.y)))}}function V(e){x.delete(e.code),!a&&L===e.code&&(L=!1,u.up(f.x,f.y))}C(window,"keydown",z),C(window,"keyup",V);const w=e=>Number(x.has("Arrow"+e));function P(e){if(!x.size||v!==null)return;const r=e*(L?208:346),k=(N,j)=>Math.max(16,Math.min(784,N+j*r));f.x=k(f.x,w("Right")-w("Left")),f.y=k(f.y,w("Down")-w("Up")),u.move(f.x,f.y)}function M(e){if(a)return;const r=Math.min(.05,Math.max(0,(e-d)/1e3));d=e;try{P(r);const k=p(r);if(k!==void 0){q(),B(k);return}}catch(k){q(),et(k);return}F=requestAnimationFrame(M)}function o(){a||(a=!0,cancelAnimationFrame(F),H())}function E(){!a||K.signal.aborted||(s.focus({preventScroll:!0}),d=performance.now(),a=!1,F=requestAnimationFrame(M))}function q(){o(),K.abort()}return{pause:o,resume:E,dispose:q}}const Ct={back:'<path d="m14 5-7 7 7 7"/>',arrow:'<path d="M4 12h16M13 5l7 7-7 7"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',sound:'<path d="M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14"/>',mute:'<path d="M3 9v6h4l5 4V5L7 9zM16 9l6 6M16 15l6-6"/>',pause:'<path stroke-width="3" d="M8 5v14M16 5v14"/>',pin:'<path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13Z"/><circle cx="12" cy="9" r="2.3"/>',ticket:'<path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6zM15 6v1m0 4v2m0 4v1"/>',check:'<path d="m4 13 5 5L20 6"/>'},D=s=>`<svg aria-hidden="true" viewBox="0 0 24 24">${Ct[s]}</svg>`,R=(s,u="")=>`<img src="./prize/${s}.webp" alt="${u}" draggable="false">`,tt=s=>`<span class="fg-ticket">${D("ticket")} ${s}枚</span>`,m=(s,u,p="")=>`<button type="button" data-go="${s}" class="${p}">${u}</button>`,at=s=>s<0?"未挑戦":"最高 "+s.toLocaleString("ja-JP")+"点";function bt(s,u){return s>=u.threshold[2]?'<em class="fg-seal fg-gold" aria-label="一等">極</em>':s>=0?'<em class="fg-seal">済</em>':""}const Et=s=>s>=0?"＋"+S(s):"−"+S(-s),qt='<span class="fg-waves" aria-hidden="true"></span>';function Nt({save:s,hero:u,index:p=-1,persist:B,equip:et,guide:K,arrive:C,exit:v,sound:F}){const a=s.fair,d=document.createElement("div");d.className="fairground",d.setAttribute("role","dialog"),d.setAttribute("aria-label","風鈴まつりの縁日"),d.setAttribute("aria-modal","true"),document.body.append(d);const L=new AbortController,x=(t,i,n)=>t.addEventListener(i,n,{signal:L.signal});let I=!1;function f(t){I||t&&Lt(t)||(I=!0,vt(),xt(0,!0))}x(d,"pointerdown",f),x(window,"keydown",f);let $=null,H=null,y="",z=a.pin>=0?a.pin:0,V=z,w=null,P=!1,M=0;const o=t=>d.querySelector(t),E=t=>a.best[t],q=(t,i)=>{y=t,d.dataset.view=t,d.innerHTML=i,d.tabIndex=-1,d.focus({preventScroll:!0}),d.scrollTop=0};function e(){return`<div class="fg-purse" aria-label="所持金と引換券"><b>${S(s.money)}</b>${tt(a.tickets)}</div>`}function r(){return`<button type="button" class="fg-round" data-go="audio" aria-label="効果音" aria-pressed="${!gt}">${D(gt?"mute":"sound")}</button>`}function k(t=!1){return`<div class="fg-top">
      ${m(t?"close":"home",D("back")+(t?"里に戻る":"屋台一覧"),"fg-back")}
      <div class="fg-tools">${e()}${r()}</div>
    </div>`}function N(t=""){M++,P=!1,H?.dispose(),H=null;const i=st(a),n=pt(a);q("home",`
      ${k(!0)}
      <div class="fg-hub">
        <div class="fg-heading"><div>伊万里　大川内山</div><h2>風鈴まつり<span>縁日</span></h2></div>
        <div class="fg-cards">${_.map((c,l)=>m("booth-"+l,`
          <div class="fg-art">${R(c.id)}${bt(E(l),c)}</div>
          <div class="fg-label"><strong>${c.name}</strong><span>${S(c.fee)}</span></div>
          <div class="fg-desc">${c.id==="shooting"&&E(l)>=0?"５発":c.stock}<span>${E(l)>=0?at(E(l)):D("arrow")}</span></div>
        `,"fg-card")).join("")}</div>
        <div class="fg-stamps">
          <div class="fg-record"><div><b>${i===4?"縁日名人":"屋台めぐり"}</b><span>${i===4?n:i} / 4</span></div>
          <small>${n===4?"全店一等を達成！":i===4?"全店一等で引換券＋"+kt+"枚":"４店で遊ぶと初回 "+S(Mt)}</small></div>
          ${m("prizes",R("pin"+(a.pin>=0?a.pin:0))+"景品交換所"+D("arrow"),"fg-prizes")}
        </div>
        ${t?`<p class="fg-note" role="status">${t}</p>`:""}
      </div>`)}function j(t,i=""){M++,P=!1,p=t;const n=_[t],c=s.money>=n.fee;q("intro",`
      ${k()}
      <section class="fg-pavilion">
        <div class="fg-poster">${R(n.id)}${bt(E(t),n)}</div>
        <div class="fg-rules">
          <div class="fg-kicker">${n.stock}<i></i>${at(E(t))}</div>
          <h2>${n.name}</h2>
          <p>${n.guide}</p>
          <small>${n.points}</small>
          <small class="fg-keyboard">${n.keys}</small>
          <div class="fg-ranks">
          ${[3,2,1,0].map(l=>`
            <div><b>${ft[l]}</b><span>${l?n.threshold[l-1]+"点〜":"全員"}</span>
            ${tt(mt[l])}<span>${ut(n,l)?"＋"+S(ut(n,l)):""}</span></div>
          `).join("")}
          </div>
          ${i?`<div class="fg-note" role="alert">${i}</div>`:""}
          <div class="fg-actions">
          ${c?m("play",S(n.fee)+" で遊ぶ","fg-main"):`<span class="fg-deficit">参加料 ${S(n.fee)}<br>あと ${S(n.fee-s.money)} 必要です</span>`}
          ${m("trial","無料で練習",c?"":"fg-main")}
          </div>
          <div class="fg-subtext">練習では記録・景品は付きません</div>
          <div class="fg-directions">${m("mark",D("pin")+"地図に印を付ける")}${m("visit","屋台へ移動"+D("arrow"))}</div>
        </div>
      </section>`)}function ht(t){const i=w?.finish(t);if(!i)return;$=w=null;const n=_[p],{tier:c,previous:l,amount:b,bonus:A,master:h,fee:T,practice:g,first:Y}=i;g||B(),G(c>1||A?"success":"paper",.7);const U=!g&&l>=0&&t>l;q("result",`
      ${k()}
      <section class="fg-result">
        ${qt}
        <div class="fg-kicker">${n.name}<i></i>${g?"練習の結果":ft[c]}</div>
        <h2>${t.toLocaleString("ja-JP")}<small>点</small></h2>
        <div class="fg-kicker">${U?"自己ベスト更新！":at(E(p))}</div>
        ${g?"<p>練習おつかれさま。<br>本番は最後まで遊ぶと引換券がもらえます。</p>":`
        <div class="fg-wins">
          <div>${h?"縁日名人！ 特典込みの引換券":"引換券"} ${tt("＋"+(mt[c]+h))}</div>
          <div>賞金 <b>${S(b)}</b></div>
          ${A?`<div>四店制覇のお祝い <b>＋${S(A)}</b></div>`:""}
          <div>参加料を引いた収支 <b>${Et(b+A-T)}</b></div>
        </div>
        <div class="fg-recordline">${Y?"新しい印を獲得　":""}${st(a)===4?"全店一等　"+pt(a):"屋台めぐり　"+st(a)} / 4</div>`}
        <div class="fg-actions">${m("home","屋台一覧","fg-main")}${m("again",g?"本番の案内":"もう一度")}</div>
        ${m("prizes","景品交換所へ"+D("arrow"),"fg-link")}
      </section>`)}async function rt(t){if(P||y!=="intro"||$)return;const i=++M,n=_[p];P=!0,vt();const c=o(".fg-actions");c.innerHTML='<div class="fg-loading" role="status">屋台を準備中…</div>';try{let Y=function(W){if(h=W,y==="round"&&(o(".fg-stock").textContent=h.stock,o(".fg-points").textContent=h.score.toLocaleString("ja-JP")+"点",o(".fg-hint").textContent=h.hint,g&&h.colors!==void 0)){for(let Z=0;Z<4;Z++)g.children[Z].classList.toggle("caught",!!(h.colors&1<<Z));const nt=g.lastElementChild;nt.style.setProperty("--paper",h.paper+"%"),nt.classList.toggle("thin",h.paper<=25),nt.setAttribute("aria-valuenow",h.paper)}};const l=await n.load();if(i!==M)return;const b=document.createElement("canvas");b.width=b.height=Math.min(1216,Math.max(800,Math.round(Math.min(innerHeight,innerWidth)*devicePixelRatio))),b.tabIndex=0,b.setAttribute("aria-label",n.name+"。"+n.guide);const A=b.getContext("2d",{alpha:!1});if(!A)throw Error("2D canvas unavailable");let h,T,g;const U=l.create({practice:t,ctx:A,sound:G,status:Y,finish:W=>T=W}),ct=b.width/800,dt=W=>{A.save(),A.setTransform(ct,0,0,ct,0,0);try{U.draw(W)}finally{A.restore()}return T};if(dt(0),i!==M)return;if(w=zt(s,p,t),!w)return j(p);P=!1,q("round",`
      <div class="fg-game">
        <div class="fg-gamebar">
          <div class="fg-game-info"><b>${n.name}</b>${t?"<em>練習</em>":""}</div>
          <div class="fg-tools">${r()}<button type="button" data-go="pause" class="fg-round" aria-label="一時停止">${D("pause")}</button></div>
        </div>
        <div class="fg-counts"><div class="fg-stock"></div><strong class="fg-points"></strong></div>
        <div class="fg-board"></div>
        <div class="fg-hint" role="status"></div>
        <div class="fg-keyboard">${n.keys}</div>
      </div>`),o(".fg-board").append(b),n.id==="goldfish"&&(o(".fg-game").classList.add("fg-tank"),g=document.createElement("div"),g.className="fg-catch",g.innerHTML='<i>赤</i><i>更</i><i>黒</i><i>金</i><span role="meter" aria-label="紙の強さ" aria-valuemin="0" aria-valuemax="100"></span>',o(".fg-stock").after(g)),Y(h),$=St({canvas:b,game:{...U,id:n.id},play:dt,finish:ht,error:ot}),t||(B(),G("coin",.81)),document.hidden?O():$.resume()}catch(l){i===M&&ot(l)}}function ot(t){console.error(t),w?.fail(),$?.dispose(),w=$=null,B(),j(p,"準備ができませんでした。参加料はかかっていません。")}function O(){if(y!=="round")return;$.pause(),y="pause";const t=document.createElement("div");t.className="fg-interrupt",t.innerHTML=`<div class="fg-result">
      <h2>ひと休み</h2>
      <p>${w.fee?"途中でやめると参加料は戻りません。<br>記録と引換券は最後まで遊んだ時に付きます。":"無料練習中です。"}</p>
      <div class="fg-actions">${m("resume","続ける","fg-main")}${m("quit","途中でやめる")}</div>
      </div>`,o(".fg-game").inert=!0,d.append(t),t.querySelector("button").focus({preventScroll:!0})}function lt(){o(".fg-interrupt").remove(),o(".fg-game").inert=!1,y="round",$.resume()}async function $t(){const t=++M;q("prizes",`
      ${k()}
      <section class="fg-pavilion fg-exchange">
        <div class="fg-try" aria-busy="true">${R("pin"+z)}<canvas tabindex="0" aria-label="ハルの試着。左右にドラッグか矢印キーで回転"></canvas><span>左右にドラッグして回転</span></div>
        <div class="fg-rules">
          <div class="fg-kicker">縁日の景品交換所</div>
          <h2>伊万里の玉かんざし</h2>
          <div class="fg-shelf">${Q.map((i,n)=>m("pin-"+n,R("pin"+n)+`<span>${i.name}</span><small></small>`)).join("")}</div>
          <div class="fg-selected" aria-live="polite"></div>
          <div class="fg-actions"></div>
        </div>
      </section>`),X(z);try{const{tryOn:i}=await At(async()=>{const{tryOn:n}=await import("./fitting-CEWWfaQF.js");return{tryOn:n}},__vite__mapDeps([0,1,2,3,4,5,6]),import.meta.url);if(t!==M||y!=="prizes")return;H=i(o(".fg-try canvas"),u,V),o(".fg-try img").remove(),o(".fg-try").removeAttribute("aria-busy")}catch(i){console.warn(i),t===M&&(o(".fg-try").innerHTML=R("pin"+z),o(".fg-try").removeAttribute("aria-busy"),X(z))}}function X(t,i="",n=t){z=t,V=n,H?.show(n);const c=o(".fg-try img");c&&(c.src="./prize/pin"+t+".webp");for(let T=0;T<Q.length;T++){const g=o('[data-go="pin-'+T+'"]');g.setAttribute("aria-pressed",t===T),g.querySelector("small").innerHTML=a.pin===T?"着用中":a.pins[T]?"交換済":tt(it[T])}const l=it[t]-a.tickets,b=a.pins[t],A=i||(!b&&l>0?"引換券があと"+l+"枚必要です。":"");o(".fg-selected").innerHTML=`<b>${Q[t].name}</b><span>${A||Q[t].note}</span>`;const h=b?a.pin===t?"はずす":"髪に挿す":it[t]+"枚で交換して挿す";o(".fg-exchange .fg-actions").innerHTML=(l>0&&!b?m("home","引換券を集める","fg-main"):m("equip",h,"fg-main"))+m("close","里に戻る")}function yt(){const t=a.pin===z?-1:z;Tt(a,t)&&(B(),et(t),G("bell3",.75),o(".fg-purse").outerHTML=e(),X(z,t<0?"かんざしをはずしました。":"髪に挿しました。このまま里を歩けます。",t))}function J(t=v){M++,H?.dispose(),L.abort(),d.remove(),t()}function wt(){y==="pause"?lt():y==="round"?O():y==="home"?J():N()}x(d,"click",t=>{const i=t.target.closest("button[data-go]");if(!i)return;const n=i.dataset.go,c=Number(n.split("-")[1]);n.startsWith("booth-")?j(c):n.startsWith("pin-")?X(c):n==="audio"?(F(),f(),i.outerHTML=r(),o(".fg-board canvas")?.focus({preventScroll:!0})):n==="home"?N():n==="close"?J():n==="prizes"?$t():n==="equip"?yt():n==="again"?j(p):n==="trial"||n==="play"?rt(n==="trial"):n==="mark"?J(()=>K(_[p])):n==="visit"?J(()=>C(_[p])):n==="pause"?O():n==="resume"?lt():n==="quit"&&($.dispose(),w.cancel(),$=w=null,N())}),x(window,"keydown",t=>{t.metaKey||t.ctrlKey||t.altKey||t.repeat||(t.code==="Escape"?(t.preventDefault(),wt()):y==="intro"&&t.code==="Enter"&&t.target===d?(t.preventDefault(),s.money>=_[p].fee&&rt(!1)):y==="home"&&/^Digit[1-4]$/.test(t.code)&&j(+t.code.slice(-1)-1))}),x(window,"blur",O),x(document,"visibilitychange",()=>{document.hidden&&(I=!1,O())}),p>=0?j(p):N()}export{Nt as openFair};
