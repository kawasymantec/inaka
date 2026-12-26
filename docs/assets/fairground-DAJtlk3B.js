const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./fitting-BtYgUJFv.js","./landmarks-BYm7XmjB.js","./three-core-C_ZGIQdN.js","./three-CzcMzblR.js","./elevation-BhiAKKZ1.js","./village-CrLPobxv.js","./hairpin-CAwmpQPu.js"])))=>i.map(i=>d[i]);
import{n as j,ae as oe,af as le,y as S,ag as ce,ah as he,ai as de,aj as ee,_ as $e,ak as ye,al as we}from"./scenery-CqZiWUpr.js";import{m as fe,u as ue,l as ke,e as Y}from"./sound-etgnZ4I0.js";import"./landmarks-BYm7XmjB.js";import"./three-core-C_ZGIQdN.js";import"./three-CzcMzblR.js";import"./elevation-BhiAKKZ1.js";import"./village-CrLPobxv.js";const Z=[{name:"藍の朝顔",note:"白磁に濃淡のある藍で朝顔を染め付けました。"},{name:"青磁の波しぶき",note:"青磁の玉に白い波を重ね、銀の雫をひとつ。"},{name:"朱の金魚",note:"水草の間を朱の金魚が泳ぐ色絵のかんざし。"},{name:"藤紫の桔梗",note:"薄紫の桔梗を銀で縁取り、花びらを下げました。"},{name:"瑠璃の花火",note:"深い瑠璃の夜空に金と朱の花火がひらきます。"},{name:"錦の牡丹",note:"紅地に白い牡丹を金彩で描き、絹の房を添えました。"}];function Me({canvas:s,game:v,play:f,finish:_,error:Q}){const O=new AbortController,T=(n,r,w)=>n.addEventListener(r,w,{signal:O.signal});let m=null,F=0,a=!0,l=0,k=!1;const M=new Set,I=v.id==="rings",d={x:400,y:I?690:400};function h(n){const r=s.getBoundingClientRect();return d.x=(n.clientX-r.left)*800/r.width,d.y=(n.clientY-r.top)*800/r.height,[d.x,d.y]}function E(){M.clear();const n=m;m=null,n!==null&&s.hasPointerCapture(n)&&s.releasePointerCapture(n),(n!==null||k)&&v.cancel(),k=!1}T(s,"pointerdown",n=>{a||m!==null||k||n.button!==0||(n.preventDefault(),s.focus({preventScroll:!0}),m=n.pointerId,s.setPointerCapture(m),v.down(...h(n)))}),T(s,"pointermove",n=>{a||k||m!==null&&m!==n.pointerId||(n.pointerType==="mouse"||m!==null)&&v.move(...h(n))}),T(s,"pointerup",n=>{a||m!==n.pointerId||(m=null,v.up(...h(n)))});for(const n of["pointercancel","lostpointercapture"])T(s,n,r=>{m===r.pointerId&&E()});T(s,"contextmenu",n=>n.preventDefault());function $(n){if(a||m!==null||n.metaKey||n.ctrlKey||n.altKey)return;const r=n.code;if(r.startsWith("Arrow")){n.preventDefault(),M.add(r),n.repeat||L(.011);return}if(n.target.tagName!=="BUTTON"){if(!n.repeat&&v.key?.(r)){n.preventDefault();return}["Space","Enter"].includes(r)&&(n.preventDefault(),!(n.repeat||k)&&(I&&Object.assign(d,{x:400,y:690}),k=r,v.down(d.x,d.y)))}}function A(n){M.delete(n.code),!a&&k===n.code&&(k=!1,v.up(d.x,d.y))}T(window,"keydown",$),T(window,"keyup",A);const P=n=>Number(M.has("Arrow"+n));function L(n){if(!M.size||m!==null)return;const r=n*(k?208:346),w=(B,K)=>Math.max(16,Math.min(784,B+K*r));d.x=w(d.x,P("Right")-P("Left")),d.y=w(d.y,P("Down")-P("Up")),v.move(d.x,d.y)}function H(n){if(a)return;const r=Math.min(.05,Math.max(0,(n-l)/1e3));l=n;try{L(r);const w=f(r);if(w!==void 0){z(),_(w);return}}catch(w){z(),Q(w);return}F=requestAnimationFrame(H)}function y(){a||(a=!0,cancelAnimationFrame(F),E())}function o(){!a||O.signal.aborted||(s.focus({preventScroll:!0}),l=performance.now(),a=!1,F=requestAnimationFrame(H))}function z(){y(),O.abort()}return{pause:y,resume:o,dispose:z}}const Le={back:'<path d="m14 5-7 7 7 7"/>',arrow:'<path d="M4 12h16M13 5l7 7-7 7"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',sound:'<path d="M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14"/>',mute:'<path d="M3 9v6h4l5 4V5L7 9zM16 9l6 6M16 15l6-6"/>',pause:'<path stroke-width="3" d="M8 5v14M16 5v14"/>',pin:'<path d="M12 22s7-7 7-13a7 7 0 0 0-14 0c0 6 7 13 7 13Z"/><circle cx="12" cy="9" r="2.3"/>',ticket:'<path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6zM15 6v1m0 4v2m0 4v1"/>',check:'<path d="m4 13 5 5L20 6"/>'},D=s=>`<svg aria-hidden="true" viewBox="0 0 24 24">${Le[s]}</svg>`,R=(s,v="")=>`<img src="./prize/${s}.webp" alt="${v}" draggable="false">`,G=s=>`<span class="fg-ticket">${D("ticket")} ${s}枚</span>`,g=(s,v,f="")=>`<button type="button" data-go="${s}" class="${f}">${v}</button>`,te=s=>s<0?"未挑戦":"最高 "+s.toLocaleString("ja-JP")+"点";function pe(s){return s>=0?'<em class="fg-seal">済</em>':""}const xe=s=>s>=0?"＋"+S(s):"−"+S(-s),Ae='<span class="fg-waves" aria-hidden="true"></span>';function Pe({save:s,hero:v,index:f=-1,persist:_,equip:Q,guide:O,arrive:T,exit:m,sound:F}){const a=s.fair,l=document.createElement("div");l.className="fairground",l.setAttribute("role","dialog"),l.setAttribute("aria-label","風鈴まつりの縁日"),l.setAttribute("aria-modal","true"),document.body.append(l);const k=new AbortController,M=(e,i,t)=>e.addEventListener(i,t,{signal:k.signal});let I=!1;function d(){I||(I=!0,ue(),ke(0,!0))}M(l,"pointerdown",d),M(window,"keydown",d);let h=null,E=null,$="",A=a.pin>=0?a.pin:0,P=A,L=null,H=!1,y=0;const o=e=>l.querySelector(e),z=e=>a.best[e],n=(e,i)=>{$=e,l.dataset.view=e,l.innerHTML=i,l.tabIndex=-1,l.focus({preventScroll:!0}),l.scrollTop=0};function r(){return`<div class="fg-purse" aria-label="所持金と引換券"><b>${S(s.money)}</b>${G(a.tickets)}</div>`}function w(){return`<button type="button" class="fg-round" data-go="audio" aria-label="効果音" aria-pressed="${!fe}">${D(fe?"mute":"sound")}</button>`}function B(e=!1){return`<div class="fg-top">
      ${g(e?"close":"home",D("back")+(e?"里に戻る":"屋台一覧"),"fg-back")}
      <div class="fg-tools">${r()}${w()}</div>
    </div>`}function K(e=""){y++,H=!1,E?.dispose(),E=null;const i=ce(a);n("home",`
      ${B(!0)}
      <div class="fg-hub">
        <div class="fg-heading"><div>伊万里　大川内山</div><h2>風鈴まつり<span>縁日</span></h2></div>
        <div class="fg-cards">${j.map((t,c)=>g("booth-"+c,`
          <div class="fg-art">${R(t.id)}${pe(z(c))}</div>
          <div class="fg-label"><strong>${t.name}</strong><span>${S(t.fee)}</span></div>
          <div class="fg-desc">${t.id==="shooting"&&z(c)>=0?"５発":t.stock}<span>${z(c)>=0?te(z(c)):D("arrow")}</span></div>
        `,"fg-card")).join("")}</div>
        <div class="fg-stamps">
          <div class="fg-record"><div><b>屋台めぐり</b><span>${i} / 4</span></div>
          <small>${i===4?"お祝い金を受け取りました":"４店で遊ぶと初回 "+S(he)}</small></div>
          ${g("prizes",R("pin"+(a.pin>=0?a.pin:0))+"景品交換所"+D("arrow"),"fg-prizes")}
        </div>
        ${e?`<p class="fg-note" role="status">${e}</p>`:""}
      </div>`)}function N(e,i=""){y++,H=!1,f=e;const t=j[e],c=s.money>=t.fee;n("intro",`
      ${B()}
      <section class="fg-pavilion">
        <div class="fg-poster">${R(t.id)}${pe(z(e))}</div>
        <div class="fg-rules">
          <div class="fg-kicker">${t.stock}<i></i>${te(z(e))}</div>
          <h2>${t.name}</h2>
          <p>${t.guide}</p>
          <small>${t.points}</small>
          <small class="fg-keyboard">${t.keys}</small>
          <div class="fg-ranks">
          ${[3,2,1,0].map(u=>`
            <div><b>${oe[u]}</b><span>${u?t.threshold[u-1]+"点〜":"全員"}</span>
            ${G(de[u])}<span>${le(t,u)?"＋"+S(le(t,u)):""}</span></div>
          `).join("")}
          </div>
          ${i?`<div class="fg-note" role="alert">${i}</div>`:""}
          <div class="fg-actions">
          ${c?g("play",S(t.fee)+" で遊ぶ","fg-main"):`<span class="fg-deficit">参加料 ${S(t.fee)}<br>あと ${S(t.fee-s.money)} 必要です</span>`}
          ${g("trial","無料で練習",c?"":"fg-main")}
          </div>
          <div class="fg-subtext">練習では記録・景品は付きません</div>
          <div class="fg-directions">${g("mark",D("pin")+"地図に印を付ける")}${g("visit","屋台へ移動"+D("arrow"))}</div>
        </div>
      </section>`)}function ge(e){const i=L?.finish(e);if(!i)return;h=L=null;const t=j[f],{tier:c,previous:u,amount:b,bonus:x,fee:q,practice:p,first:C}=i;p||_(),Y(c>1||x?"success":"paper",.7);const X=!p&&u>=0&&e>u;n("result",`
      ${B()}
      <section class="fg-result">
        ${Ae}
        <div class="fg-kicker">${t.name}<i></i>${p?"練習の結果":oe[c]}</div>
        <h2>${e.toLocaleString("ja-JP")}<small>点</small></h2>
        <div class="fg-kicker">${X?"自己ベスト更新！":te(z(f))}</div>
        ${p?"<p>練習おつかれさま。<br>本番は最後まで遊ぶと引換券がもらえます。</p>":`
        <div class="fg-wins">
          <div>引換券 ${G("＋"+de[c])}</div>
          <div>賞金 <b>${S(b)}</b></div>
          ${x?`<div>四店制覇のお祝い <b>＋${S(x)}</b></div>`:""}
          <div>参加料を引いた収支 <b>${xe(b+x-q)}</b></div>
        </div>
        <div class="fg-recordline">${C?"新しい印を獲得　":""}屋台めぐり　${ce(a)} / 4</div>`}
        <div class="fg-actions">${g("home","屋台一覧","fg-main")}${g("again",p?"本番の案内":"もう一度")}</div>
        ${g("prizes","景品交換所へ"+D("arrow"),"fg-link")}
      </section>`)}async function ne(e){if(H||$!=="intro"||h)return;const i=++y,t=j[f];H=!0,ue();const c=o(".fg-actions");c.innerHTML='<div class="fg-loading" role="status">屋台を準備中…</div>';try{let C=function(J){q=J,$==="round"&&(o(".fg-stock").textContent=q.stock,o(".fg-points").textContent=q.score.toLocaleString("ja-JP")+"点",o(".fg-hint").textContent=q.hint)};const u=await t.load();if(i!==y)return;const b=document.createElement("canvas");b.width=b.height=Math.min(1216,Math.max(800,Math.round(Math.min(innerHeight,innerWidth)*devicePixelRatio))),b.tabIndex=0,b.setAttribute("aria-label",t.name+"。"+t.guide);const x=b.getContext("2d",{alpha:!1});if(!x)throw Error("2D canvas unavailable");let q,p;const X=u.create({ctx:x,sound:Y,status:C,finish:J=>p=J}),ae=b.width/800,re=J=>{x.save(),x.setTransform(ae,0,0,ae,0,0);try{X.draw(J)}finally{x.restore()}return p};if(re(0),i!==y)return;if(L=we(s,f,e),!L)return N(f);H=!1,n("round",`
      <div class="fg-game">
        <div class="fg-gamebar">
          <div class="fg-game-info"><b>${t.name}</b>${e?"<em>練習</em>":""}</div>
          <div class="fg-tools">${w()}<button type="button" data-go="pause" class="fg-round" aria-label="一時停止">${D("pause")}</button></div>
        </div>
        <div class="fg-counts"><div class="fg-stock"></div><strong class="fg-points"></strong></div>
        <div class="fg-board"></div>
        <div class="fg-hint" role="status"></div>
        <div class="fg-keyboard">${t.keys}</div>
      </div>`),o(".fg-board").append(b),C(q),h=Me({canvas:b,game:{...X,id:t.id},play:re,finish:ge,error:se}),e||(_(),Y("coin",.81)),document.hidden?W():h.resume()}catch(u){i===y&&se(u)}}function se(e){console.error(e),L?.fail(),h?.dispose(),L=h=null,_(),N(f,"準備ができませんでした。参加料はかかっていません。")}function W(){if($!=="round")return;h.pause(),$="pause";const e=document.createElement("div");e.className="fg-interrupt",e.innerHTML=`<div class="fg-result">
      <h2>ひと休み</h2>
      <p>${L.fee?"途中でやめると参加料は戻りません。<br>記録と引換券は最後まで遊んだ時に付きます。":"無料練習中です。"}</p>
      <div class="fg-actions">${g("resume","続ける","fg-main")}${g("quit","途中でやめる")}</div>
      </div>`,o(".fg-game").inert=!0,l.append(e),e.querySelector("button").focus({preventScroll:!0})}function ie(){o(".fg-interrupt").remove(),o(".fg-game").inert=!1,$="round",h.resume()}async function ve(){const e=++y;n("prizes",`
      ${B()}
      <section class="fg-pavilion fg-exchange">
        <div class="fg-try" aria-busy="true">${R("pin"+A)}<canvas tabindex="0" aria-label="ハルの試着。左右にドラッグか矢印キーで回転"></canvas><span>左右にドラッグして回転</span></div>
        <div class="fg-rules">
          <div class="fg-kicker">縁日の景品交換所</div>
          <h2>伊万里の玉かんざし</h2>
          <div class="fg-shelf">${Z.map((i,t)=>g("pin-"+t,R("pin"+t)+`<span>${i.name}</span><small></small>`)).join("")}</div>
          <div class="fg-selected" aria-live="polite"></div>
          <div class="fg-actions"></div>
        </div>
      </section>`),V(A);try{const{tryOn:i}=await $e(async()=>{const{tryOn:t}=await import("./fitting-BtYgUJFv.js");return{tryOn:t}},__vite__mapDeps([0,1,2,3,4,5,6]),import.meta.url);if(e!==y||$!=="prizes")return;E=i(o(".fg-try canvas"),v,P),o(".fg-try img").remove(),o(".fg-try").removeAttribute("aria-busy")}catch(i){console.warn(i),e===y&&(o(".fg-try").innerHTML=R("pin"+A),o(".fg-try").removeAttribute("aria-busy"),V(A))}}function V(e,i="",t=e){A=e,P=t,E?.show(t);const c=o(".fg-try img");c&&(c.src="./prize/pin"+e+".webp");for(let p=0;p<Z.length;p++){const C=o('[data-go="pin-'+p+'"]');C.setAttribute("aria-pressed",e===p),C.querySelector("small").innerHTML=a.pin===p?"着用中":a.pins[p]?"交換済":G(ee[p])}const u=ee[e]-a.tickets,b=a.pins[e],x=i||(!b&&u>0?"引換券があと"+u+"枚必要です。":"");o(".fg-selected").innerHTML=`<b>${Z[e].name}</b><span>${x||Z[e].note}</span>`;const q=b?a.pin===e?"はずす":"髪に挿す":ee[e]+"枚で交換して挿す";o(".fg-exchange .fg-actions").innerHTML=(u>0&&!b?g("home","引換券を集める","fg-main"):g("equip",q,"fg-main"))+g("close","里に戻る")}function me(){const e=a.pin===A?-1:A;ye(a,e)&&(_(),Q(e),Y("bell3",.75),o(".fg-purse").outerHTML=r(),V(A,e<0?"かんざしをはずしました。":"髪に挿しました。このまま里を歩けます。",e))}function U(e=m){y++,E?.dispose(),k.abort(),l.remove(),e()}function be(){$==="pause"?ie():$==="round"?W():$==="home"?U():K()}M(l,"click",e=>{const i=e.target.closest("button[data-go]");if(!i)return;const t=i.dataset.go,c=Number(t.split("-")[1]);t.startsWith("booth-")?N(c):t.startsWith("pin-")?V(c):t==="audio"?(F(),i.outerHTML=w(),o(".fg-board canvas")?.focus({preventScroll:!0})):t==="home"?K():t==="close"?U():t==="prizes"?ve():t==="equip"?me():t==="again"?N(f):t==="trial"||t==="play"?ne(t==="trial"):t==="mark"?U(()=>O(j[f])):t==="visit"?U(()=>T(j[f])):t==="pause"?W():t==="resume"?ie():t==="quit"&&(h.dispose(),L.cancel(),h=L=null,K())}),M(window,"keydown",e=>{e.metaKey||e.ctrlKey||e.altKey||e.repeat||(e.code==="Escape"?(e.preventDefault(),be()):$==="intro"&&e.code==="Enter"&&e.target===l?(e.preventDefault(),s.money>=j[f].fee&&ne(!1)):$==="home"&&/^Digit[1-4]$/.test(e.code)&&N(+e.code.slice(-1)-1))}),M(window,"blur",W),M(document,"visibilitychange",()=>{document.hidden&&(I=!1,W())}),f>=0?N(f):K()}export{Pe as openFair};
