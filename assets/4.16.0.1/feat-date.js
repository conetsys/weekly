/* 📅 날짜 칸 — 글자로 바로 입력 + 달력 (12/18 의견함 · 생산관리팀: "날짜를 달력에서만 고를 수 있어 불편")
   📐 사업관리(#projPage) · 📈 S&M(#smPage) 의 input[type=date|month] 를 그린 뒤 저절로 바꿈(MutationObserver).
   원래 칸은 hidden 으로 남김(id · data-* · 값 그대로) → 원래 처리(change · input)가 그대로 돎.
   앞에 글자 칸 + 달력 단추. 입력 예: 20261218 · 261218 · 2026-12-18 · 26.12.18 · 12/18 · 1218(올해) · 오늘.
   Enter · Tab · 칸을 벗어나면 반영, Esc = 되돌리기, 알 수 없는 날짜는 빨갛게(저장 안 함).
   달력 모양은 12/15 S&M 달력(sm.js smDP)을 옮겨 온 것 — 이름은 wkd 로 시작 */
const WKD_WD=["일","월","화","수","목","금","토"],WKD_SCOPE="#projPage,#smPage";
const wkdP2=n=>String(n).padStart(2,"0");
function wkdFmt(v,t,sh){v=String(v||"");if(t==="month"){const m=v.match(/^(\d{4})-(\d\d)$/);return m?`${m[1]}년 ${+m[2]}월`:""}
  const m=v.match(/^(\d{4})-(\d\d)-(\d\d)$/);if(!m)return "";const wd=WKD_WD[new Date(+m[1],+m[2]-1,+m[3]).getDay()];return sh?`${m[1].slice(2)}.${m[2]}.${m[3]}`:`${m[1]}. ${m[2]}. ${m[3]} (${wd})`}
// 글자 → "YYYY-MM-DD" / "YYYY-MM" · ""(비움) · null(알 수 없음)
function wkdParse(s,t){s=String(s||"").trim();if(!s)return "";const Y=+todayKey.slice(0,4),yy=y=>y<100?2000+y:y;
  if(/^(오늘|today)$/i.test(s))return t==="month"?todayKey.slice(0,7):todayKey;
  s=s.replace(/\s*\(.\)\s*$/,"");                                                   // 보이는 모양(… (금)) 그대로 둔 경우
  let y,m,d;const dig=s.replace(/\s/g,"");
  if(t==="month"){
    if(/^\d{6}$/.test(dig)){y=+dig.slice(0,4);m=+dig.slice(4)}else if(/^\d{4}$/.test(dig)&&+dig.slice(2)<=12&&+dig.slice(2)>=1){y=yy(+dig.slice(0,2));m=+dig.slice(2)}
    else{const P=s.split(/[.\-/\s년월]+/).filter(Boolean);if(P.length===2){y=yy(+P[0]);m=+P[1]}else if(P.length===1&&/^\d{1,2}$/.test(P[0])){y=Y;m=+P[0]}else return null}
    if(!(y>=1990&&y<=2100&&m>=1&&m<=12))return null;return `${y}-${wkdP2(m)}`}
  if(/^\d{8}$/.test(dig)){y=+dig.slice(0,4);m=+dig.slice(4,6);d=+dig.slice(6)}
  else if(/^\d{6}$/.test(dig)){y=2000+ +dig.slice(0,2);m=+dig.slice(2,4);d=+dig.slice(4)}
  else if(/^\d{4}$/.test(dig)){y=Y;m=+dig.slice(0,2);d=+dig.slice(2)}
  else{const P=s.split(/[.\-/\s년월일]+/).filter(Boolean);if(!P.every(x=>/^\d+$/.test(x)))return null;
    if(P.length===3){y=yy(+P[0]);m=+P[1];d=+P[2]}else if(P.length===2){y=Y;m=+P[0];d=+P[1]}else return null}
  const dt=new Date(y,m-1,d);if(!(y>=1990&&y<=2100)||dt.getFullYear()!==y||dt.getMonth()!==m-1||dt.getDate()!==d)return null;
  return `${y}-${wkdP2(m)}-${wkdP2(d)}`}
// 칸 바꾸기
function wkDateify(root){if(!root||!root.querySelectorAll)return;
  const L=[...root.querySelectorAll('input[type=date],input[type=month]')];if(root.matches&&root.matches('input[type=date],input[type=month]'))L.push(root);
  L.forEach(i=>{if(i.dataset.nowkd!=null||!i.closest(WKD_SCOPE))return;const t=i.type;i.type="hidden";i.dataset.wkdt=t;
    const w=document.createElement("span");w.className="wkd";const x=document.createElement("input");x.type="text";x.className=("wkd-t "+(i.className||"")).trim();x.autocomplete="off";x.spellcheck=false;x.inputMode="numeric";
    const sh=!!i.closest("#pjTree");if(sh)w.dataset.sh="1";x.value=wkdFmt(i.value,t,sh);x.placeholder=t==="month"?"예 2026-07":"예 20261218";const al=i.getAttribute("aria-label")||i.getAttribute("title")||(t==="month"?"월":"날짜");x.setAttribute("aria-label",al+" (숫자로 입력 · 예 20261218)");
    x.title=(i.title?i.title+" — ":"")+(t==="month"?"예: 202607 · 26.7 · 7(올해)":"예: 20261218 · 26.12.18 · 12/18(올해) · 오늘");if(i.disabled)x.disabled=true;if(i.readOnly)x.readOnly=true;if(i.required)x.required=true;
    const b=document.createElement("button");b.type="button";b.className="wkd-b";b.tabIndex=-1;b.setAttribute("aria-label",(t==="month"?"월":"날짜")+" 고르기 (달력)");b.title="달력에서 고르기";if(i.disabled||i.readOnly)b.disabled=true;
    w.appendChild(x);w.appendChild(b);i.parentNode.insertBefore(w,i);w._inp=i;x._wkd=w})}
function wkdSet(w,v){const i=w._inp,x=w.firstChild;x.classList.remove("bad");x.removeAttribute("aria-invalid");x.value=wkdFmt(v,i.dataset.wkdt,w.dataset.sh);
  if(i.value===v)return;i.value=v;i.dispatchEvent(new Event("input",{bubbles:true}));i.dispatchEvent(new Event("change",{bubbles:true}))}
function wkdCommit(x){const w=x._wkd;if(!w||!w._inp||!w.isConnected)return true;const i=w._inp,v=wkdParse(x.value,i.dataset.wkdt);
  if(v===null){x.classList.add("bad");x.setAttribute("aria-invalid","true");try{toast(i.dataset.wkdt==="month"?"월을 알 수 없습니다 — 예: 202607, 26.7":"날짜를 알 수 없습니다 — 예: 20261218, 26.12.18, 12/18")}catch(_){}return false}
  if(v===""&&i.required){x.value=wkdFmt(i.value,i.dataset.wkdt,w.dataset.sh);return true}
  wkdSet(w,v);return true}
// 칸에 들어오면 전체 선택 → 바로 새로 치면 바뀜 (마우스로 누를 때 선택이 풀리지 않게 첫 mouseup 은 막음)
document.addEventListener("focusin",e=>{const x=e.target;if(x&&x._wkd&&!x.readOnly){try{x.select()}catch(_){}x._wkdF=true}});
document.addEventListener("mouseup",e=>{const x=e.target;if(x&&x._wkd&&x._wkdF){x._wkdF=false;e.preventDefault()}});
document.addEventListener("input",e=>{const x=e.target;if(x&&x._wkd){x._wkdF=false;x.classList.remove("bad")}});
document.addEventListener("focusout",e=>{const x=e.target;if(x&&x._wkd)wkdCommit(x)},true);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&$("wkdP")){e.stopPropagation();e.preventDefault();wkdClose();return}
  const x=e.target;if(!x||!x._wkd||e.isComposing||e.keyCode===229)return;
  if(e.key==="Enter"){if(!wkdCommit(x)){e.preventDefault();e.stopPropagation()}return}             // 반영한 뒤 원래 Enter 처리(저장 · 다음 칸)는 그대로
  if(e.key==="Escape"){const w=x._wkd,i=w._inp;x.value=wkdFmt(i.value,i.dataset.wkdt,w.dataset.sh);x.classList.remove("bad");e.stopPropagation();return}
  if(e.key==="ArrowDown"&&e.altKey){e.preventDefault();wkdOpen(x._wkd)}},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".wkd-b");if(!b||b.disabled)return;e.preventDefault();e.stopPropagation();const w=b.parentNode;if(W_DP&&W_DP.w===w){wkdClose();return}wkdOpen(w)},true);
// 달력
let W_DP=null;
function wkdOpen(w){wkdClose();const i=w._inp,t=i.dataset.wkdt,v0=wkdParse(w.firstChild.value,t),v=(v0||i.value||(t==="month"?todayKey.slice(0,7):todayKey));
  W_DP={w,t,y:+v.slice(0,4),m:+v.slice(5,7)-1};const p=document.createElement("div");p.id="wkdP";p.className="wkd-p";p.setAttribute("role","dialog");p.setAttribute("aria-label",t==="month"?"월 고르기":"날짜 고르기");document.body.appendChild(p);
  p.addEventListener("click",wkdPick);p.addEventListener("mousedown",e=>{e.stopPropagation();e.preventDefault()});wkdPaint();setTimeout(()=>document.addEventListener("mousedown",wkdOut),0)}
function wkdOut(e){if(!e.target.closest("#wkdP")&&!(e.target.closest&&e.target.closest(".wkd-b")))wkdClose()}
function wkdClose(){const p=$("wkdP");if(p)p.remove();document.removeEventListener("mousedown",wkdOut);W_DP=null}
function wkdPaint(){const D=W_DP,p=$("wkdP");if(!D||!p)return;const cur=D.w._inp.value,ymd=(y,m,d)=>`${y}-${wkdP2(m+1)}-${wkdP2(d)}`;let h="";
  if(D.t==="month"){const mb=m=>{const v=`${D.y}-${wkdP2(m)}`;return `<button type="button" class="dpm${v===cur?" sel":""}${v===todayKey.slice(0,7)?" today":""}" data-dpv="${v}">${m}월</button>`};
    h=`<div class="dph"><button type="button" data-dpn="-12" aria-label="이전 해">‹</button><b>${D.y}년</b><button type="button" data-dpn="12" aria-label="다음 해">›</button></div>
      <div class="dphalf"><small>상반기</small><div>${[1,2,3,4,5,6].map(mb).join("")}</div><small>하반기</small><div>${[7,8,9,10,11,12].map(mb).join("")}</div></div>
      <div class="dpf"><button type="button" data-dpv="${todayKey.slice(0,7)}">이번 달</button><span></span>${D.w.firstChild.required?"":`<button type="button" data-dpv="" class="clr">지우기</button>`}</div>`}
  else{const first=new Date(D.y,D.m,1).getDay(),days=new Date(D.y,D.m+1,0).getDate(),cells=[];for(let i=0;i<first;i++)cells.push("<span></span>");
    for(let d=1;d<=days;d++){const v=ymd(D.y,D.m,d),wd=(first+d-1)%7;cells.push(`<button type="button" class="dpd${v===cur?" sel":""}${v===todayKey?" today":""}${wd===0?" sun":wd===6?" sat":""}" data-dpv="${v}">${d}</button>`)}
    const t=parseKey(todayKey),nw=new Date(t);nw.setDate(nw.getDate()+7);const me=new Date(t.getFullYear(),t.getMonth()+1,0);
    h=`<div class="dph"><button type="button" data-dpn="-1" aria-label="이전 달">‹</button><b>${D.y}년 ${D.m+1}월</b><button type="button" data-dpn="1" aria-label="다음 달">›</button></div>
      <div class="dpw">${WKD_WD.map((x,i)=>`<span class="${i===0?"sun":i===6?"sat":""}">${x}</span>`).join("")}</div><div class="dpg">${cells.join("")}</div>
      <div class="dpf"><button type="button" data-dpv="${todayKey}">오늘</button><button type="button" data-dpv="${keyOf(nw)}">1주 뒤</button><button type="button" data-dpv="${keyOf(me)}">이번 달 말</button><span></span>${D.w.firstChild.required?"":`<button type="button" data-dpv="" class="clr">지우기</button>`}</div>`}
  p.innerHTML=h;const r=D.w.getBoundingClientRect(),W=p.offsetWidth||296,H=p.offsetHeight||330;let top=r.bottom+4,left=Math.min(r.left,window.innerWidth-W-8);if(top+H>window.innerHeight-8&&r.top-H-4>8)top=r.top-H-4;p.style.top=Math.max(8,top)+"px";p.style.left=Math.max(8,left)+"px"}
function wkdPick(e){e.stopPropagation();const D=W_DP;if(!D)return;const n=e.target.closest("[data-dpn]");if(n){const k=+n.dataset.dpn;if(Math.abs(k)===12)D.y+=k/12;else{D.m+=k;if(D.m<0){D.m=11;D.y--}if(D.m>11){D.m=0;D.y++}}wkdPaint();return}
  const b=e.target.closest("[data-dpv]");if(!b)return;const w=D.w,x=w.firstChild;wkdClose();wkdSet(w,b.dataset.dpv);try{if(x.isConnected)x.focus()}catch(_){}}
// 그린 뒤 저절로
(()=>{const run=n=>{try{wkDateify(n)}catch(e){wkFeatErr("date",e)}};
  const mo=new MutationObserver(M=>{for(const m of M)for(const n of m.addedNodes)if(n.nodeType===1&&(n.closest(WKD_SCOPE)||n.querySelector&&n.querySelector(WKD_SCOPE)))run(n)});
  const go=()=>{mo.observe(document.body,{childList:true,subtree:true});document.querySelectorAll(WKD_SCOPE).forEach(run)};
  if(document.body)go();else document.addEventListener("DOMContentLoaded",go)})();
window.addEventListener("resize",()=>{if(W_DP)wkdClose()});

// ---------- 📅 기간 달력 (v4.15.1 · 12/29 사용자: "출장 계획서 날짜를 달력 하나 펴서 기간을") ----------
// wkRange(단추, {from,to,title}, cb(from,to)) — 두 달을 나란히, 처음 누른 날 = 시작, 다음 누른 날 = 끝 (같은 날 두 번 = 당일)
let W_RG=null;
const wkRgFmt=v=>{if(!v)return "";const d=parseKey(v);return `${v.slice(2,4)}.${v.slice(5,7)}.${v.slice(8,10)} (${WKD_WD[d.getDay()]})`};
const wkRgDays=(a,b)=>a&&b?Math.round((parseKey(b)-parseKey(a))/864e5)+1:0;
function wkRangeLabel(f,t){if(!f)return "";t=t||f;const n=wkRgDays(f,t),same=f.slice(0,4)===t.slice(0,4),thisY=same&&f.slice(0,4)===todayKey.slice(0,4),S=v=>wkRgFmt(v).slice(3);
  return `${thisY?S(f):wkRgFmt(f)}${t!==f?` ~ ${same?S(t):wkRgFmt(t)}`:""} · ${n>1?`${n-1}박 ${n}일`:"당일"}`}
function wkRange(btn,o,cb){wkRgClose();o=o||{};const v=o.from||todayKey;W_RG={btn,cb,f:o.from||"",t:o.to||"",pick:0,hov:"",y:+v.slice(0,4),m:+v.slice(5,7)-1,title:o.title||"기간 고르기"};
  const p=document.createElement("div");p.id="wkRg";p.className="wkd-p wkd-rg";p.setAttribute("role","dialog");p.setAttribute("aria-label",W_RG.title);document.body.appendChild(p);
  p.addEventListener("click",wkRgClick);p.addEventListener("mouseover",e=>{const b=e.target.closest("[data-rgv]");if(W_RG&&W_RG.pick===1&&b&&b.dataset.rgv!==W_RG.hov){W_RG.hov=b.dataset.rgv;wkRgPaint()}});
  p.addEventListener("mousedown",e=>{e.stopPropagation();e.preventDefault()});wkRgPaint();setTimeout(()=>document.addEventListener("mousedown",wkRgOut),0)}
function wkRgOut(e){if(!e.target.closest("#wkRg")&&!(W_RG&&W_RG.btn.contains(e.target)))wkRgClose()}
function wkRgClose(){const p=$("wkRg");if(p)p.remove();document.removeEventListener("mousedown",wkRgOut);W_RG=null}
function wkRgMonth(y,m){const D=W_RG,first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),c=[];for(let i=0;i<first;i++)c.push("<span></span>");
  const lo=D.f,hi=D.pick===1?(D.hov||D.f):(D.t||D.f),[a,b]=lo&&hi&&hi<lo?[hi,lo]:[lo,hi];
  for(let d=1;d<=days;d++){const v=`${y}-${wkdP2(m+1)}-${wkdP2(d)}`,wd=(first+d-1)%7,ins=a&&b&&v>a&&v<b,cls=["dpd",v===todayKey?"today":"",wd===0?"sun":wd===6?"sat":"",ins?"in":"",v===a?"sel s":"",v===b?"sel e":""].filter(Boolean).join(" ");
    c.push(`<button type="button" class="${cls}" data-rgv="${v}">${d}</button>`)}
  return `<div class="rgm"><b class="rgt">${y}년 ${m+1}월</b><div class="dpw">${WKD_WD.map((x,i)=>`<span class="${i===0?"sun":i===6?"sat":""}">${x}</span>`).join("")}</div><div class="dpg">${c.join("")}</div></div>`}
function wkRgPaint(){const D=W_RG,p=$("wkRg");if(!D||!p)return;const two=window.innerWidth>=640,y2=D.m===11?D.y+1:D.y,m2=(D.m+1)%12;
  const sum=D.f?wkRangeLabel(D.f,D.pick===1?"":D.t):"";
  p.classList.toggle("two",two);
  p.innerHTML=`<div class="dph"><button type="button" data-rgn="-1" aria-label="이전 달">‹</button><b>${esc(D.title)}</b><button type="button" data-rgn="1" aria-label="다음 달">›</button></div>
    <div class="rgms">${wkRgMonth(D.y,D.m)}${two?wkRgMonth(y2,m2):""}</div>
    <div class="rgsum">${D.pick===1?`<b>${wkRgFmt(D.f)}</b> 부터 — <span class="dim">끝나는 날을 누르세요 (같은 날을 한 번 더 누르면 당일)</span>`:sum?`<b>${esc(sum)}</b>`:`<span class="dim">시작하는 날을 누르세요</span>`}</div>
    <div class="dpf"><button type="button" data-rgq="0">당일</button><button type="button" data-rgq="1">1박 2일</button><button type="button" data-rgq="2">2박 3일</button><span></span><button type="button" class="rgok" data-rgok="1"${D.f&&D.pick!==1?"":" disabled"}>확인</button></div>`;
  const r=D.btn.getBoundingClientRect(),W=p.offsetWidth||296,H=p.offsetHeight||360;let top=r.bottom+4,left=Math.min(r.left,window.innerWidth-W-8);if(top+H>window.innerHeight-8&&r.top-H-4>8)top=r.top-H-4;p.style.top=Math.max(8,top)+"px";p.style.left=Math.max(8,left)+"px"}
function wkRgDone(){const D=W_RG;if(!D||!D.f)return;const f=D.f,t=D.t||D.f,cb=D.cb;wkRgClose();try{cb(f,t)}catch(e){wkFeatErr("date",e)}}
function wkRgClick(e){e.stopPropagation();const D=W_RG;if(!D)return;
  const n=e.target.closest("[data-rgn]");if(n){D.m+=+n.dataset.rgn;if(D.m<0){D.m=11;D.y--}if(D.m>11){D.m=0;D.y++}wkRgPaint();return}
  const q=e.target.closest("[data-rgq]");if(q){const s=D.f||todayKey,d=parseKey(s);d.setDate(d.getDate()+(+q.dataset.rgq));D.f=s;D.t=keyOf(d);D.pick=0;wkRgPaint();return}
  if(e.target.closest("[data-rgok]")){wkRgDone();return}
  const b=e.target.closest("[data-rgv]");if(!b)return;const v=b.dataset.rgv;
  if(D.pick!==1){D.f=v;D.t="";D.pick=1;D.hov=v;wkRgPaint();return}
  if(v<D.f){D.t=D.f;D.f=v}else D.t=v;D.pick=0;wkRgPaint();setTimeout(wkRgDone,180)}
window.addEventListener("resize",()=>{if(W_RG)wkRgClose()});
wkFeat("date",{wkDateify,wkdParse,wkRange,wkRangeLabel});
