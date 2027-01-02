/* rhy:se — 위쪽 메뉴 (feat-top.js, v4.13.0.1)
   PC 화면 맨 위 검정 줄 하나 = 어디서나 같음: 로고 · 주간 업무 · 협업 ▾ · 결재 ▾ · 회사 ▾ · 찾기(Ctrl K) · 🔔 · 내 이름 ▾
   원래 단추(projBtn · apprBtn · miOrg …)는 그대로 두고 눌러 주기만 함 (▦ 바로가기와 같은 방식) → 이 파일이 고장 나면 예전 머리 그대로.
   휴대폰 화면(wk-mtab)에서는 켜지 않음. 📐 사업관리(/pm/ 따로 화면)에서도 같은 줄 — 다른 메뉴를 누르면 rhy:se 로 돌아가 그 화면을 엶(wk-tn-go).
   새 모듈 단추를 만들면 TN_G 에도 한 줄 (tools/modcheck.py 가 WS_G 와 비교) */
const TN_IC={
 down:'<path d="m6 9 6 6 6-6"/>',reload:'<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 4v5h-5"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
 bell:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
 chat:'<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
 gantt:'<path d="M3 5h8M7 12h10M12 19h9"/><path d="M3 3v18"/>',note:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
 flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 inbox:'<path d="M3 13h5l1.5 3h5L16 13h5"/><path d="M5 5h14l2 8v6H3v-6z"/>',
 plane:'<path d="M10 14 3 11l1.5-1.5 7 1L16 6c1-1 2.5-1.5 3.3-.7S20 8 19 9l-4.5 4.5 1 7L14 22l-3-7z"/>',
 card:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
 calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2"/>',
 mega:'<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
 folder:'<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
 org:'<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
 idc:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.7-2.3 3-2.3s2.5.8 3 2.3M14 10h4M14 13h3"/>',
 ruler:'<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
 doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
 home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
 team:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.6a3.2 3.2 0 0 1 0 6.3M18 14.3c1.8.8 3 2.6 3 4.7"/>',
 share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',dl:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
 phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',key:'<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8.2-8.2M17 6l2 2M15 8l2 2"/>',
 puzzle:'<path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4z"/>',
 book:'<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 19.5V21.5"/>',
 bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.3 1 2.1h5c0-.8.3-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
 idbadge:'<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8 17c.8-1.8 2.3-2.7 4-2.7s3.2.9 4 2.7"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'};
const tnI=(n,s)=>`<svg class="tn-ic" viewBox="0 0 24 24" aria-hidden="true"${s?` style="width:${s}px;height:${s}px"`:""}>${TN_IC[n]||""}</svg>`;
const TN_LOGO='<svg viewBox="0 0 28 28" aria-hidden="true"><rect x=".5" y=".5" width="27" height="27" rx="7" fill="#0A0E0C" stroke="#1F2E25"/><rect x="5" y="5" width="18" height="18" rx="4.5" fill="none" stroke="#2A4A33"/><polyline points="5.5,15 10,15 12.3,9 15.3,20 17.6,12.6 19,15 22.5,15" fill="none" stroke="#5CD878" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/* 묶음: [키, 이름, 설명, [[단추 id | 동작 이름, 아이콘, 이름, 설명, 쪽(page=모듈 화면을 닫고 엶)]]] */
const TN_G=[
 ["team","협업","다른 팀 · 다른 사람과 함께 쓰는 것",[["projBtn","gantt","사업관리","공정 · 일정 · 납기 달력",1],["meetBtn","note","회의록","함께 정한 것 · To-do",1],["chatBtn","chat","채팅 회의","안건 채팅 → 회의록",1],["itsBtn","flag","ITS","이슈 · Action by",1],["salesBtn","chart","영업 (S&M)","수주계획 · 연간 계획 · 매출",1]]],
 ["sign","결재","올리고 · 결재하고 · 정산하는 것",[["apprBtn","inbox","결재함","할 일 · 내 문서 · 참조",1],["@trip","plane","출장 · 외근","계획서 → 보고서",1],["@settle","card","경비 정산","영수증 · 지출 내역",1],["acctBtn","calc","회계","전표 처리 · 경비 분석",1]]],
 ["co","회사","회사 전체가 함께 보는 것",[["miNotice","mega","전체 공지","회사 공지",0],["filesBtn","folder","자료실","소개서 · 매뉴얼",1],["miOrg","org","조직도","누가 어디에",0],["miCard","idc","명함","받은 명함",1],["miFair","ruler","FAIR 성적서","고객품질팀",1]]]];
const TN={on:false,open:null,fq:"",fi:0,tm:null};
const TN_PAGES=["hubPage","projPage","meetPage","chatPage","itsPage","smPage","filesPage","apprPage","expPage","cardPage","reportPage"];
const tnVis=id=>{const b=$(id);return !!b&&!b.hidden};
const tnApOn=()=>{try{return typeof xpOn==="function"&&xpOn()&&tnVis("apprBtn")}catch(_){return false}};
const tnItemOk=id=>id==="@trip"||id==="@settle"?tnApOn():tnVis(id);
const tnBadge=id=>{if(id[0]==="@")return "";const b=$(id);if(!b)return "";const n=b.querySelector(".aln:not([hidden]),.mp-n:not([hidden]),b:not([hidden]),.mdot:not([hidden])");const t=n?n.textContent.trim():"";return t&&t.length<6?t:""};
const tnPM=()=>typeof PM_MODE!=="undefined"&&PM_MODE;
const tnOk=()=>!!st.me&&store.get("wk-top-off")!=="1"&&!document.documentElement.classList.contains("wk-mtab")&&matchMedia("(min-width:721px)").matches;
/* 사업관리(/pm/) 화면에서 다른 곳으로: rhy:se 로 돌아가서 이어서 엶 */
/* ↻ 새로고침 (12/26 사용자) — 화면 전체를 다시 읽어 최신 버전 · 최신 자료를 받음. 주소 뒤에 ?r=시각 을 붙여 사이트의 첫 파일도 새로 받게 하고,
   보던 모듈(사업관리 · 회의록 · ITS · 영업 · 결재 · 출장 · 경비 · 자료실 · 허브)은 다시 열어 줌(wk-tn-go). PC 위쪽 줄 · 휴대폰 '나' 탭 */
const TN_RE={"pj-on":{id:"projBtn"},"meet-on":{id:"meetBtn"},"chat-on":{id:"chatBtn"},"its-on":{id:"itsBtn"},"sm-on":{id:"salesBtn"},"appr-on":{id:"apprBtn"},"files-on":{id:"filesBtn"}};
function tnReload(){const H=document.documentElement.classList;let o=null;
  if(!H.contains("tn-on")){}else if(H.contains("hub-on"))o={hub:1};else if(H.contains("exp-on"))o={exp:(typeof XV!=="undefined"&&XV.tab)||"trip"};else for(const k in TN_RE)if(H.contains(k)){o=TN_RE[k];break}
  try{if(o)sessionStorage.setItem("wk-tn-go",JSON.stringify(o));sessionStorage.setItem("wk-quick","1")}catch(_){}
  const b=document.querySelector("[data-wkreload].tn-re");if(b)b.classList.add("spin");
  try{const u=new URL(location.href);if(u.protocol.startsWith("http")){u.searchParams.set("r",Date.now().toString(36));location.replace(u.toString());return}}catch(_){}
  location.reload()}
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-wkreload]")){e.preventDefault();e.stopPropagation();tnReload()}},true);
function tnCarry(o){try{sessionStorage.setItem("wk-tn-go",JSON.stringify(o));sessionStorage.setItem("wk-quick","1")}catch(_){}if(typeof pmGo==="function")pmGo("app")}
function tnRun(o,k){if(!o)return;if(o.id){if(!tnItemOk(o.id)&&(k||0)<30){setTimeout(()=>tnRun(o,(k||0)+1),300);return}tnGo(o.id,o.pg)}else if(o.hub)hubOpen();else if(o.exp){if(typeof expOpen==="function")expOpen(o.exp)}else if(o.drawer)openDrawer(o.drawer);else if(o.add)openDrawer(null,st.me.name);else if(o.org)tnOrg(o.org);else if(o.click){const b=$(o.click);if(b)b.click()}}
function tnWhere(){const c=document.documentElement.className;if(tnPM())return "team";if(/\bhub-on\b/.test(c))return "hub";
  if(/\b(pj-on|meet-on|chat-on|its-on|sm-on)\b/.test(c))return "team";
  if(/\b(appr-on|exp-on)\b/.test(c))return "sign";
  if(/\bfiles-on\b/.test(c)||tnShown("cardPage"))return "co";
  if(tnShown("adminPanel")||tnShown("guidePage"))return "";
  return "home"}
const tnShown=id=>{const e=$(id);return !!e&&!e.hidden&&e.getClientRects().length>0};
/* 지금 열린 모듈 화면을 닫고 주간 업무로 (각 화면 머리의 rhy:se 로고 단추를 대신 누름) */
/* 지금 열린 모듈 화면을 닫음 (각 화면 머리의 rhy:se 로고 단추를 대신 누름) */
const tnCurPage=()=>TN_PAGES.map($).find(e=>e&&!e.hidden&&e.getClientRects().length>0)||null;
function tnHomeNow(){for(let k=0;k<4;k++){const p=tnCurPage();if(!p)break;const lg=p.querySelector(".wkh-logo,[data-wkhome]");if(lg)lg.click();else break}}
function tnHome(){if(tnPM()){tnCarry({});return}tnSwitch(null,true)}
/* 화면 바꾸기 (v4.13): 위쪽 줄 아래를 바탕색으로 살짝 덮고(0.1초) → 지금 화면 닫고 · 새 화면 열고 → 새 화면이 보이면 덮개를 걷음(0.2초)
   → 모듈 사이를 오갈 때 주간 업무가 번쩍 비치거나 빈 화면이 끊겨 보이지 않음 */
function tnCov(){let c=$("tnCov");if(!c){c=document.createElement("div");c.id="tnCov";c.setAttribute("aria-hidden","true");c.hidden=true;document.body.appendChild(c)}return c}
function tnNvKey(n){return n.dataset.tng||(n.dataset.tnhome?"home":n.dataset.tnhub?"hub":"")}
function tnMark(){const b=$("tnBar");if(!b||TN.swTo==null)return;b.querySelectorAll(".tn-nv").forEach(n=>n.classList.toggle("on",tnNvKey(n)===TN.swTo))}
function tnSwitch(fn,toHome,to){tnClose();const old=tnCurPage();
  /* 12/23: 바꾸는 동안 위쪽 메뉴 초록 줄은 갈 곳에 바로 (예전엔 화면을 닫는 순간 '주간 업무'를 거쳐 갔음) */
  TN.swTo=to!==undefined?to:(toHome?"home":tnWhere());tnMark();
  if(!TN.on||!document.body.animate||matchMedia("(prefers-reduced-motion: reduce)").matches){if(old)tnHomeNow();if(fn)fn();setTimeout(()=>{TN.swTo=null;tnPaint()},60);return}
  if(toHome&&!old){TN.swTo=null;if(fn)fn();return}
  const c=tnCov();c.getAnimations().forEach(x=>x.cancel());c.hidden=false;const t0=performance.now();TN.sw=(TN.sw||0)+1;const me=TN.sw;
  c.animate([{opacity:0},{opacity:1}],{duration:old||!toHome?110:0,easing:"ease-out",fill:"forwards"}).onfinish=()=>{if(me!==TN.sw)return;
    try{if(old)tnHomeNow()}catch(e){console.error(e)}
    setTimeout(()=>{if(me!==TN.sw)return;try{if(fn)fn()}catch(e){console.error(e)}
      const done=()=>{if(me!==TN.sw)return;TN.swTo=null;tnPaint();c.getAnimations().forEach(x=>x.cancel());c.animate([{opacity:1},{opacity:0}],{duration:220,easing:"ease-out",fill:"forwards"}).onfinish=()=>{if(me===TN.sw){c.hidden=true;c.getAnimations().forEach(x=>x.cancel())}}};
      const chk=()=>{if(me!==TN.sw)return;const p=tnCurPage(),ok=toHome?!p:!!p,dt=performance.now()-t0;if((ok&&dt>150)||dt>3500)requestAnimationFrame(()=>requestAnimationFrame(done));else setTimeout(chk,40)};chk()},old?20:0)}}
function tnGo(id,page){tnClose();
  if(tnPM()){if(id==="projBtn"){if(typeof PJ!=="undefined"&&!PJ.open)F("pjOpen");return}tnCarry({id,pg:page});return}
  const run=()=>{if(id==="@trip"){if(typeof expOpen==="function")expOpen("trip");return}if(id==="@settle"){if(typeof expOpen==="function")expOpen("settle");return}
    if(id==="apprBtn"&&typeof apprOpen==="function"){apprOpen("todo");return}
    if(id==="projBtn"){F("pjOpen");return}   // 📐 사업관리도 다른 모듈처럼 이 화면 안에서 엶 (따로 주소 /pm/ 로 다시 읽지 않음)
    const b=$(id);if(b)b.click()};
  if(page)tnSwitch(run,false,(TN_G.find(g=>g[3].some(it=>it[0]===id))||[])[0]||"home");else{run();setTimeout(tnPaint,300)}}
function tnBarHtml(){const me=st.me||{};
  const nav=[`<button type="button" class="tn-nv" data-tnhome="1">주간 업무</button>`].concat(TN_G.map(([k,l])=>`<button type="button" class="tn-nv" data-tng="${k}" aria-haspopup="true" aria-expanded="false">${l}<span class="tn-n mono" hidden></span>${tnI("down",14)}</button>`)).concat([`<button type="button" class="tn-nv tn-hubnv" data-tnhub="1" title="허브 — rhy:se 모든 기능과 자주 쓰는 사이트">${HUB_IC}허브</button>`]).join("");
  return `<button type="button" class="tn-logo" data-tnhome="1" title="rhy:se 주간 업무로">${TN_LOGO}<span>rhy:se</span></button><button type="button" class="tn-ver" data-tnver="1" title="업데이트 기록 보기">v${esc(VSHOW)}</button><nav class="tn-nav" aria-label="메뉴">${nav}</nav><span class="tn-sp"></span><span class="tn-clock mono" aria-hidden="true"></span>`+
   `<button type="button" class="tn-find" data-tnfind="1" title="기능 · 사람 · 사업 · 내 업무 찾기 (Ctrl K)">${tnI("search",16)}<span class="tn-fl">찾기 · 기능 · 사람 · 사업</span><kbd class="mono">Ctrl K</kbd></button>`+
   `<button type="button" class="tn-re" data-wkreload="1" title="새로고침 — 최신 버전 · 최신 자료 받기" aria-label="새로고침">${tnI("reload",18)}</button>`+
   `<button type="button" class="tn-bell" data-tnbell="1" aria-label="알림">${tnI("bell",20)}<b class="tn-bn mono" hidden></b><i class="tn-bd" hidden></i></button><span class="tn-vl"></span>`+
   `<button type="button" class="tn-me" data-tnme="1" aria-haspopup="menu" aria-expanded="false"><span class="tn-av">${esc(String(me.name||"나").slice(0,1))}</span><span class="tn-mn">${esc(me.name||"나")}</span>${tnI("down",14)}<i class="tn-md" hidden></i></button>`}
/* 🎄 크리스마스 (12/23 사용자: "이번 주 토요일까지만") — 위쪽 줄에만 트리 · 눈. 12/27 0시(한국 시각)부터 저절로 사라짐.
   트리를 누르면 눈을 끄고 켬(각자, localStorage wk-xmas-off). 움직임 줄이기 설정이면 눈 없음. */
/* 🕘 날짜 · 시각 (12/26 사용자) — 위쪽 줄 찾기 왼쪽. 분이 바뀔 때마다 고침, 눌러도 아무 일 없음. */
const TN_DOW="일월화수목금토";
function tnClock(){const c=document.querySelector("#tnBar .tn-clock");if(!c)return;const d=new Date(),p=n=>String(n).padStart(2,"0");
  const t=`${d.getMonth()+1}. ${d.getDate()} (${TN_DOW[d.getDay()]})<b>${p(d.getHours())}:${p(d.getMinutes())}</b>`;if(c.innerHTML!==t)c.innerHTML=t}
function tnClockRun(){tnClock();clearTimeout(TN.clk);TN.clk=setTimeout(tnClockRun,60500-Date.now()%60000)}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)tnClockRun()});
const XM_END=Date.parse("2026-12-27T00:00:00+09:00");
function xmOn(){const d=new Date();return d.getMonth()===11&&Date.now()<XM_END}
function xmSnow(){let h="";for(let i=0;i<26;i++){const x=(i*37+11)%100,sz=2+((i*7)%3),dur=5+((i*13)%6),dl=-((i*29)%9),dr=((i*17)%2?1:-1)*(6+(i*5)%10);
    h+=`<i style="left:${x}%;width:${sz}px;height:${sz}px;animation-duration:${dur}s,${(dur/2).toFixed(1)}s;animation-delay:${dl}s,${dl}s;--dr:${dr}px"></i>`}return h}
function xmAdd(b){if(!xmOn()||b.querySelector(".tn-xm"))return;
  const off=store.get("wk-xmas-off")==="1";
  const sn=document.createElement("div");sn.className="tn-snow";sn.setAttribute("aria-hidden","true");sn.hidden=off;sn.innerHTML=xmSnow();b.insertBefore(sn,b.firstChild);
  const t=document.createElement("button");t.type="button";t.className="tn-xm";t.title=off?"메리 크리스마스 — 눌러서 눈 켜기":"메리 크리스마스 — 눌러서 눈 끄기";t.setAttribute("aria-label","메리 크리스마스");
  t.innerHTML=`<svg viewBox="0 0 24 28" width="22" height="26" aria-hidden="true"><path d="M12 2.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="#FFD25A"/><path d="M12 7.5L6.5 14h2.6L4.8 19.5h3L3.5 25h17l-4.3-5.5h3L14.9 14h2.6z" fill="#3FBF5E"/><rect x="10.6" y="25" width="2.8" height="2.6" rx=".6" fill="#8A5A3B"/><circle class="xl a" cx="10" cy="13" r="1.1"/><circle class="xl b" cx="14.6" cy="17.4" r="1.1"/><circle class="xl c" cx="9" cy="20.6" r="1.1"/><circle class="xl a" cx="15.6" cy="22.6" r="1.1"/><circle class="xl b" cx="12.2" cy="23.2" r="1"/></svg>`;
  t.addEventListener("click",e=>{e.stopPropagation();const now=!sn.hidden;sn.hidden=now;const fg=b.querySelector(".tn-fight");if(fg)fg.hidden=now;store.set("wk-xmas-off",now?"1":"");t.title=now?"메리 크리스마스 — 눌러서 눈 켜기":"메리 크리스마스 — 눌러서 눈 끄기"});
  const lg=b.querySelector(".tn-logo");if(lg)lg.insertAdjacentElement("afterend",t);
  /* ⛄ 눈사람 ↔ 졸라맨 눈싸움 (12/23 사용자) — 위쪽 줄 가운데 빈 곳, 4초마다 한 번씩 주고받음. 트리로 눈과 같이 끄고 켬 */
  const sp=b.querySelector(".tn-sp");if(sp&&!sp.querySelector(".tn-fight")){const f=document.createElement("div");f.className="tn-fight";f.setAttribute("aria-hidden","true");f.hidden=off;f.innerHTML=XM_FIGHT;sp.appendChild(f)}}
const XM_FIGHT=`<svg viewBox="0 0 220 50" width="220" height="50">
<path d="M0 47.5h220" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/><path d="M14 47.5q8-5 16 0M150 47.5q12-6 24 0M196 47.5q7-4 14 0" fill="#fff" fill-opacity=".22"/>
<g class="xf-man" stroke="#F4F6F5" stroke-width="2" stroke-linecap="round" fill="none">
 <circle cx="40" cy="14" r="5"/><path d="M40 19v14M40 33l-6 12M40 33l6 12M40 24l-7 6"/>
 <path d="M40 24l7 6"><animateTransform attributeName="transform" type="rotate" dur="4s" repeatCount="indefinite" keyTimes="0;.05;.1;.18;1" values="0 40 24;-150 40 24;-35 40 24;0 40 24;0 40 24"/></path>
 <animateTransform attributeName="transform" type="rotate" dur="4s" repeatCount="indefinite" keyTimes="0;.84;.87;.93;1" values="0 40 45;0 40 45;-14 40 45;0 40 45;0 40 45"/>
</g>
<g class="xf-sm">
 <circle cx="182" cy="37" r="9.5" fill="#fff"/><circle cx="182" cy="23.5" r="7" fill="#fff"/><circle cx="182" cy="12" r="5.2" fill="#fff"/>
 <rect x="177" y="2.6" width="10" height="4.6" rx="1" fill="#0A0E0C" stroke="#5CD878" stroke-width=".8"/><rect x="175.4" y="6.6" width="13.2" height="1.6" rx=".8" fill="#5CD878"/>
 <circle cx="180.2" cy="11.2" r=".9" fill="#0A0E0C"/><circle cx="183.8" cy="11.2" r=".9" fill="#0A0E0C"/><path d="M182 12.6l-6 1.4 6 .9z" fill="#FF8A3D"/>
 <circle cx="182" cy="22" r=".9" fill="#0A0E0C"/><circle cx="182" cy="26" r=".9" fill="#0A0E0C"/>
 <path d="M188.5 22.5l9-5M195 18.6l2.4-3" stroke="#B0805A" stroke-width="1.6" stroke-linecap="round"/>
 <path d="M175.5 22.5l-9-5" stroke="#B0805A" stroke-width="1.6" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" dur="4s" repeatCount="indefinite" keyTimes="0;.55;.6;.66;.72;1" values="0 175.5 22.5;0 175.5 22.5;140 175.5 22.5;30 175.5 22.5;0 175.5 22.5;0 175.5 22.5"/></path>
 <animateTransform attributeName="transform" type="rotate" dur="4s" repeatCount="indefinite" keyTimes="0;.34;.37;.43;1" values="0 182 46;0 182 46;8 182 46;0 182 46;0 182 46"/>
</g>
<circle r="2.6" fill="#fff" opacity="0"><animateMotion dur="4s" repeatCount="indefinite" path="M49 18Q110-10 175 22" keyPoints="0;0;1;1" keyTimes="0;.1;.35;1" calcMode="linear"/><animate attributeName="opacity" dur="4s" repeatCount="indefinite" keyTimes="0;.1;.35;.36;1" values="0;1;1;0;0"/></circle>
<circle r="2.6" fill="#fff" opacity="0"><animateMotion dur="4s" repeatCount="indefinite" path="M168 17Q105-10 43 13" keyPoints="0;0;1;1" keyTimes="0;.6;.85;1" calcMode="linear"/><animate attributeName="opacity" dur="4s" repeatCount="indefinite" keyTimes="0;.6;.85;.86;1" values="0;1;1;0;0"/></circle>
<g fill="#fff"><circle cx="176" cy="22" r="0"><animate attributeName="r" dur="4s" repeatCount="indefinite" keyTimes="0;.35;.42;1" values="0;0;6;6"/><animate attributeName="opacity" dur="4s" repeatCount="indefinite" keyTimes="0;.35;.36;.44;1" values="0;0;.8;0;0"/></circle>
 <circle cx="42" cy="13" r="0"><animate attributeName="r" dur="4s" repeatCount="indefinite" keyTimes="0;.85;.92;1" values="0;0;6;6"/><animate attributeName="opacity" dur="4s" repeatCount="indefinite" keyTimes="0;.85;.86;.94;1" values="0;0;.8;0;0"/></circle></g>
</svg>`;

function tnEnsure(){let b=$("tnBar");
  if(!b){b=document.createElement("div");b.id="tnBar";b.setAttribute("role","banner");document.body.insertBefore(b,document.body.firstChild);b.innerHTML=tnBarHtml();b.addEventListener("click",tnBarClick);xmAdd(b);tnClockRun()}
  /* 주간 업무 화면 머리: 제목 · 팀 · 탭(작성 · 점검 │ 보고서 · 팀 공지) */
  const brand=document.querySelector("header.top .brand");
  if(brand&&!$("tnH1")){const h=document.createElement("h1");h.id="tnH1";h.className="tn-h1";h.textContent="주간 업무";brand.insertBefore(h,brand.firstChild);const t=document.createElement("span");t.id="tnTeam";t.className="tn-team";brand.appendChild(t)}
  const tabs=document.querySelector("header.top .tabs");
  if(tabs&&!$("tnPT")){const d=document.createElement("div");d.id="tnPT";d.className="tn-pt";d.innerHTML=`<button type="button" class="tab" id="tnRep" data-wkclick="reportBtn">보고서</button><button type="button" class="tab" id="tnNtc" data-wkclick="noticeBtn">팀 공지<i class="tn-nd" hidden></i></button>`;tabs.insertAdjacentElement("afterend",d)}
  return b}
function tnPaint(){const on=tnOk(),H=document.documentElement;if(H.classList.contains("tn-on")!==on)H.classList.toggle("tn-on",on);if(on!==TN.on){TN.on=on;if(!on)tnClose()}
  if(!on)return true;const b=tnEnsure();
  if(!tnPM()&&st.loaded&&!TN.carried){TN.carried=1;let o=null;try{o=JSON.parse(sessionStorage.getItem("wk-tn-go")||"null");sessionStorage.removeItem("wk-tn-go")}catch(_){}if(o&&Object.keys(o).length)setTimeout(()=>tnRun(o),500)}
  const w=TN.swTo!=null?TN.swTo:tnWhere();b.querySelectorAll(".tn-nv").forEach(n=>{const k=tnNvKey(n);if(n.dataset.tnhub){n.classList.toggle("on",w==="hub");return}n.classList.toggle("on",k===w);
    if(n.dataset.tng){const g=TN_G.find(x=>x[0]===n.dataset.tng);const vis=g[3].filter(it=>tnItemOk(it[0]));n.hidden=!vis.length;
      const sum=vis.reduce((a,it)=>a+(parseInt(tnBadge(it[0]),10)||0),0),dot=vis.some(it=>tnBadge(it[0])&&!(parseInt(tnBadge(it[0]),10)>0));const nb=n.querySelector(".tn-n");nb.hidden=!sum&&!dot;nb.textContent=sum?String(sum):"";nb.classList.toggle("dot",!sum&&dot)}});
  const an=$("alertN"),ab=$("alertBtn"),bn=b.querySelector(".tn-bn"),bd=b.querySelector(".tn-bd");
  const n=an&&!an.hidden?an.textContent.trim():"";bn.hidden=!n;bn.textContent=n;bd.hidden=!!n||!(($("noticeDot")&&!$("noticeDot").hidden));
  const me=st.me||{},mn=b.querySelector(".tn-mn");if(mn&&mn.textContent!==me.name){mn.textContent=me.name||"나";b.querySelector(".tn-av").textContent=String(me.name||"나").slice(0,1)}
  const md=b.querySelector(".tn-md");if(md)md.hidden=!($("userDot")&&!$("userDot").hidden);
  const tt=$("tnTeam");if(tt){const sw=$("teamSwitch");tt.hidden=!!(sw&&!sw.hidden);tt.textContent=st.team&&typeof teamName==="function"?teamName(st.team):""}
  const rp=$("tnRep");if(rp)rp.hidden=!tnVis("reportBtn");const nd=document.querySelector("#tnNtc .tn-nd");if(nd)nd.hidden=!($("noticeDot")&&!$("noticeDot").hidden);
  if(TN.open&&TN.open!=="me"&&TN.open!=="find")tnDropFill(TN.open);
  if(st.me&&LK.st==="")lkLoad();
  return true}
function tnBarClick(e){const t=e.target;
  if(t.closest("[data-tnver]")){tnClose();if(typeof openVer==="function")openVer();return}   // 버전 = 업데이트 기록 (예전 머리의 버전 표시가 위쪽 줄에선 숨겨져서, 12/26)
  if(t.closest("[data-tnhome]")){tnClose();tnHome();return}
  const g=t.closest("[data-tng]");if(g){e.stopPropagation();TN.open===g.dataset.tng?tnClose():tnDrop(g.dataset.tng,g);return}
  if(t.closest("[data-tnfind]")){tnClose();tnFind();return}
  if(t.closest("[data-tnhub]")){tnClose();hubOpen();return}
  if(t.closest("[data-tnbell]")){tnClose();const ab=$("alertBtn");(ab&&!ab.hidden?ab:$("noticeBtn")).click();return}
  const m=t.closest("[data-tnme]");if(m){e.stopPropagation();TN.open==="me"?tnClose():tnMe(m);return}}
function tnPop(id){let p=$(id);if(!p){p=document.createElement("div");p.id=id;p.className="tn-pop";p.hidden=true;document.body.appendChild(p);p.addEventListener("click",tnPopClick)}return p}
function tnDropFill(k){const g=TN_G.find(x=>x[0]===k);const p=$("tnDrop");if(!g||!p)return;
  const vis=g[3].filter(it=>tnItemOk(it[0]));
  const h=`<div class="tn-ph">${esc(g[2])}</div>`+vis.map(([id,ic,l,s,pg])=>{const n=tnBadge(id);return `<button type="button" class="tn-mi" role="menuitem" data-tngo="${id}" data-tnpg="${pg?1:""}"><span class="tn-mt">${tnI(ic,20)}</span><span class="tn-ml"><b>${esc(l)}</b><small>${esc(s)}</small></span>${n?`<em class="tn-c${/^\d+$/.test(n)?" mono":""}">${esc(n)}</em>`:""}</button>`}).join("")+
   `<div class="tn-pf">${tnI("search",14)}메뉴에 없으면 <b>찾기</b>에 이름을 쳐 보세요 · <kbd class="mono">Ctrl K</kbd></div>`;
  if(p.dataset.h!==h){p.dataset.h=h;p.innerHTML=h}}   // 같으면 다시 그리지 않음 (누르는 중에 단추가 바뀌지 않게)
function tnDrop(k,btn){tnClose();const p=tnPop("tnDrop");TN.open=k;p.dataset.h="";tnDropFill(k);p.hidden=false;btn.classList.add("open");btn.setAttribute("aria-expanded","true");
  const r=btn.getBoundingClientRect();p.style.left=Math.max(8,Math.min(r.left,innerWidth-p.offsetWidth-8))+"px";p.style.top=r.bottom+"px";p.setAttribute("role","menu");
  const f=p.querySelector("[data-tngo]");if(f)f.focus({preventScroll:true})}
function tnMe(btn){tnClose();const p=tnPop("tnMe");TN.open="me";const me=st.me||{};
  const it=(id,ic,l,sub)=>tnVis(id)?`<button type="button" class="tn-ui" role="menuitem" data-tnclick="${id}">${tnI(ic,18)}<span>${esc(l)}</span>${sub?`<small>${esc(sub)}</small>`:""}${tnBadge(id)?`<em class="tn-c2">${esc(tnBadge(id))}</em>`:""}</button>`:"";
  const sec=(t,h)=>h?`<div class="tn-us">${t}</div>${h}`:"";
  const role=me.role==="leader"?wkLeadTitle(me.email,me.team_id):"팀원";
  const a=sec("나",it("miPin","key","비밀번호 바꾸기")+it("miLists","list","내 목록","구분 · 고객사 목록")+it("miExShare","share","내 공유 대상")+it("miExSeen","eye","공유받은 업무")+it("miExport","dl","내 일정 내려받기")+it("miInstall","phone","앱 설치")+it("miPush","bell","푸시 알림","PC · 휴대폰 알림창"));
  const b=sec("도움",it("miMods","puzzle","기능 더하기")+it("miGuide","book","사용법")+it("miBoard","bulb","의견 보내기"));
  const c=sec("관리 · 권한 있을 때만",it("miAddMember","team","팀원 추가")+it("miPinReq","key","비밀번호 초기화 요청")+it("miHR","idbadge","인사 담당 지정")+it("miAdmin","gear",$("miAdmin")?$("miAdmin").textContent.replace(/^[^\s]+\s/,""):"관리"));
  p.innerHTML=`<div class="tn-uh"><span class="tn-av lg">${esc(String(me.name||"나").slice(0,1))}</span><div><b>${esc(me.name||"")}</b><small>${esc(me.team_id&&typeof teamName==="function"?teamName(me.team_id):"")} · ${role}${me.is_admin?" · 운영 관리자":me.is_registrar?" · 인사 담당":""}</small><small class="mono">${esc(me.email||"")}</small></div></div>`+a+b+c+
   `<div class="tn-ul"></div><button type="button" class="tn-ui" role="menuitem" data-tnclick="miLogout">${tnI("logout",18)}<span>로그아웃</span></button>`;
  p.setAttribute("role","menu");p.hidden=false;btn.setAttribute("aria-expanded","true");const r=btn.getBoundingClientRect();p.style.top=(r.bottom+6)+"px";p.style.left=Math.max(8,Math.min(r.right-p.offsetWidth,innerWidth-p.offsetWidth-8))+"px";
  const f=p.querySelector("[data-tnclick]");if(f)f.focus({preventScroll:true})}
function tnPopClick(e){const g=e.target.closest("[data-tngo]");if(g){tnGo(g.dataset.tngo,!!g.dataset.tnpg);return}
  const c=e.target.closest("[data-tnclick]");if(c){const id=c.dataset.tnclick;tnClose();const b=$(id);if(b)b.click();return}}
function tnClose(){["tnDrop","tnMe"].forEach(id=>{const p=$(id);if(p)p.hidden=true});const b=$("tnBar");if(b)b.querySelectorAll("[aria-expanded=true]").forEach(x=>{x.setAttribute("aria-expanded","false");x.classList.remove("open")});
  if(TN.open==="find"){const f=$("tnFind");if(f)f.hidden=true}TN.open=null}
/* 🔍 찾기 (Ctrl K): 기능 · 사업 · 내 업무 · 사람 · 바로 하기 */
function tnFindData(q){q=q.trim().toLowerCase();const out=[];const has=s=>String(s||"").toLowerCase().includes(q);
  const feat=[];TN_G.forEach(([k,gl,,items])=>items.forEach(([id,ic,l,s,pg])=>{if(tnItemOk(id))feat.push({ic,t:l,s,w:gl,go:()=>tnGo(id,pg)})}));
  feat.push({ic:"org",t:"허브",s:"모든 기능 · 회사 링크 · 내 링크",w:"허브",go:()=>{tnClose();hubOpen()}});
  [["reportBtn","doc","보고서","주간 업무 보고서"],["noticeBtn","mega","팀 공지","우리 팀 공지"],["miGuide","book","사용법",""],["miMods","puzzle","기능 더하기",""],["miPin","key","비밀번호 바꾸기",""],["miBoard","bulb","의견 보내기",""],["miAdmin","gear","관리",""]].forEach(([id,ic,l,s])=>{if(tnVis(id))feat.push({ic,t:l,s,w:id==="reportBtn"||id==="noticeBtn"?"주간 업무":"내 메뉴",go:()=>tnAt({click:id})})});
  const quick=[];if(typeof canAddHere==="function"&&canAddHere())quick.push({ic:"plus",t:"업무 추가",s:"이번 주 계획에 한 줄",w:"주간 업무",go:()=>tnAt({add:1})});
  if(tnApOn()){quick.push({ic:"plane",t:"출장 · 외근 계획서 쓰기",s:"결재 올리기까지",w:"결재",go:()=>tnGo("@trip",1)});quick.push({ic:"card",t:"경비 정산",s:"영수증 · 지출 내역",w:"결재",go:()=>tnGo("@settle",1)})}
  if(!q){out.push(["바로 하기",quick]);out.push(["메뉴",feat]);return out}
  out.push(["메뉴",feat.filter(f=>has(f.t)||has(f.s))]);
  const pj=(typeof PJ!=="undefined"&&Array.isArray(PJ.list)?PJ.list:[]).filter(p=>has(p.name)||has(p.data&&p.data.code)||has(p.data&&p.data.customer)).slice(0,6)
    .map(p=>({ic:"gantt",t:p.name,s:[p.data&&p.data.code,p.data&&p.data.customer].filter(Boolean).join(" · "),w:"사업관리",go:()=>{tnClose();if(tnPM())F("pjOpen",p.id);else tnSwitch(()=>F("pjOpen",p.id),false,"team")}}));
  out.push(["사업",pj]);
  const mine=(st.items||[]).filter(it=>typeof isMine==="function"&&isMine(it)).map(it=>{const w=it.weeks||{},ks=Object.keys(w).sort(),last=ks.length?w[ks[ks.length-1]]:null;return {it,last,hay:[it.project,it.part,it.po,it.vendor,it.customer,...ks.map(k=>w[k].task)].join(" ")}})
    .filter(x=>has(x.hay)).slice(0,6).map(({it,last})=>({ic:"home",t:(last&&last.task)||it.project||"업무",s:[it.project,it.customer,last&&last.due?"~"+String(last.due).slice(5).replace("-","/"):""].filter(Boolean).join(" · "),w:"주간 업무",go:()=>tnAt({drawer:it._id})}));
  out.push(["내 업무",mine]);
  const ppl=(st.people||[]).filter(p=>has(p.name)||String(p.email||"").toLowerCase().startsWith(q)).slice(0,5).map(p=>({ic:"user",t:p.name,s:typeof teamName==="function"?teamName(p.team_id):"",w:"조직도",go:()=>tnAt({org:p.name})}));
  ppl.push({ic:"org",t:`조직도에서 '${q}' 찾기`,s:"다른 팀 사람까지",w:"조직도",go:()=>tnAt({org:q})});
  out.push(["바로가기",lkList().filter(l=>has(l.name)||has(l.url)).slice(0,6).map(l=>({ic:"bolt",t:l.name,s:l.url.replace(/^https?:\/\//,"").replace(/\/$/,""),w:l.kind==="co"?"🏢 회사 링크":"내 링크",go:()=>{tnClose();window.open(l.url,"_blank","noopener")}}))]);
  out.push(["사람",ppl]);
  out.push(["바로 하기",quick.filter(f=>has(f.t))]);
  return out}
/* 주간 업무 화면에서 할 일 (다른 모듈 · 사업관리 화면이면 먼저 돌아감) */
function tnAt(o){tnClose();if(tnPM()){tnCarry(o);return}if(tnCurPage())tnSwitch(()=>tnRun(o),true);else tnRun(o)}
function tnOrg(name){tnClose();if(!tnVis("miOrg"))return;$("miOrg").click();setTimeout(()=>{const q=$("ovQ");if(q){q.value=name;q.dispatchEvent(new Event("input",{bubbles:true}))}},350)}
function tnFind(){const f=tnPop("tnFind");f.className="tn-find-ov";TN.open="find";TN.fq="";TN.fi=0;
  f.innerHTML=`<div class="tn-fbox" role="dialog" aria-label="찾기"><div class="tn-fin">${tnI("search",20)}<input id="tnFQ" type="search" autocomplete="off" placeholder="기능 · 사업 이름 · 사업 코드 · 내 업무 · 사람 이름" aria-label="찾기"><kbd class="mono">Esc</kbd></div><div class="tn-fl2" id="tnFL" role="listbox"></div><div class="tn-ff"><span><kbd class="mono">↑↓</kbd> 고르기</span><span><kbd class="mono">Enter</kbd> 열기</span><span class="tn-sp"></span><span>메뉴 이름 · 사업 이름 · 사업 코드 · 사람 이름으로 찾아요</span></div></div>`;
  f.hidden=false;const i=$("tnFQ");i.addEventListener("input",()=>{TN.fq=i.value;TN.fi=0;tnFindPaint()});i.addEventListener("keydown",tnFindKey);
  f.addEventListener("mousedown",e=>{if(e.target===f)tnClose()});tnFindPaint();setTimeout(()=>i.focus(),0)}
function tnFindPaint(){const L=$("tnFL");if(!L)return;const G=tnFindData(TN.fq).filter(g=>g[1].length);TN.flat=[];
  L.innerHTML=G.length?G.map(([t,rows])=>`<div class="tn-fg">${esc(t)}</div>`+rows.map(r=>{const i=TN.flat.length;TN.flat.push(r);return `<button type="button" class="tn-fr${i===TN.fi?" on":""}" data-tnfi="${i}" role="option" aria-selected="${i===TN.fi}"><span class="tn-mt sm">${tnI(r.ic,17)}</span><span class="tn-ft"><b>${esc(r.t)}</b> <small>${esc(r.s||"")}</small></span><span class="tn-fw">${esc(r.w||"")}</span></button>`}).join("")).join("")
    :`<div class="tn-fe">찾는 것이 없어요. 다른 말로 쳐 보세요.</div>`;
  L.onclick=e=>{const b=e.target.closest("[data-tnfi]");if(b){const r=TN.flat[+b.dataset.tnfi];tnClose();r.go()}};
  const on=L.querySelector(".tn-fr.on");if(on)on.scrollIntoView({block:"nearest"})}
function tnFindKey(e){const n=(TN.flat||[]).length;
  if(e.key==="ArrowDown"){e.preventDefault();TN.fi=(TN.fi+1)%Math.max(1,n);tnFindPaint()}
  else if(e.key==="ArrowUp"){e.preventDefault();TN.fi=(TN.fi-1+n)%Math.max(1,n);tnFindPaint()}
  else if(e.key==="Enter"){e.preventDefault();const r=(TN.flat||[])[TN.fi];if(r){tnClose();r.go()}}
  else if(e.key==="Escape"){e.preventDefault();tnClose()}}
document.addEventListener("keydown",e=>{if(!TN.on)return;
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&(e.key==="k"||e.key==="K")){e.preventDefault();TN.open==="find"?tnClose():(tnClose(),tnFind());return}
  if(e.key==="Escape"&&TN.open&&TN.open!=="find"){tnClose()}
  if((e.key==="ArrowDown"||e.key==="ArrowUp")&&TN.open&&TN.open!=="find"){const p=$(TN.open==="me"?"tnMe":"tnDrop");if(!p||p.hidden)return;const L=[...p.querySelectorAll("button")];const i=L.indexOf(document.activeElement);e.preventDefault();const j=e.key==="ArrowDown"?(i+1)%L.length:(i-1+L.length)%L.length;if(L[j])L[j].focus()}});
document.addEventListener("click",e=>{if(!TN.open||TN.open==="find")return;if(e.target.closest("#tnDrop,#tnMe,#tnBar"))return;tnClose()});
addEventListener("resize",()=>{tnClose();tnPaint()});
/* 숫자 · 위치는 다른 기능이 바꾸므로 가볍게 따라감 */
new MutationObserver(()=>{clearTimeout(TN.tm);TN.tm=setTimeout(tnPaint,60)}).observe(document.documentElement,{attributes:true,attributeFilter:["class"]});
setInterval(tnPaint,2500);
wkFeat("top",{tnPaint,tnHome,tnSwitch,lkMobHtml});
/* ── ▦ 바로가기 판 (v4.13 · SQL 52-links) ──────────────────────────────
   회사 링크(🏢, 운영 관리자가 넣음 · 직원은 지우거나 숨길 수 없음) + 내 링크(각자 넣고 · 고치고 · 지움).
   순서는 사람마다 따로(회사 링크 자리도 내 화면에서는 옮길 수 있음). 휴대폰은 '나' 탭 맨 위. 찾기(Ctrl K)에서도 이름으로 엶. */
const LK={st:"",links:[],order:[],edit:false,form:null,tm:null};
const LK_COL=["#2E6BD8","#1A7034","#B26A00","#7A3FB8","#B42318","#0F766E","#475467","#0A0E0C"];
const lkCol=l=>l.color||LK_COL[[...String(l.name||"")].reduce((a,c)=>a+c.charCodeAt(0),0)%LK_COL.length];
const lkAdmin=()=>!!(st.me&&st.me.is_admin);
const lkMine=l=>l.kind==="me"||(l.kind==="co"&&lkAdmin());   // 고치고 지울 수 있는 링크
function lkList(){const by={};LK.links.forEach(l=>by[l.id]=l);const out=[],seen={};
  (LK.order||[]).forEach(id=>{if(by[id]&&!seen[id]){seen[id]=1;out.push(by[id])}});
  LK.links.filter(l=>!seen[l.id]).sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at))).forEach(l=>out.push(l));   // 새 링크는 맨 뒤
  return out}
async function lkLoad(force){if(!st.me||(!force&&(LK.st==="ok"||LK.st==="ing"||LK.st==="off")))return;LK.st="ing";
  try{const r=await api.linksLoad();if(r===null){LK.st="off"}else{LK.links=r.links||[];LK.order=Array.isArray(r.order)?r.order:[];LK.st="ok"}}catch(e){console.warn("바로가기",e);LK.st="err"}
  if(hubOn())tnLkFill();if(typeof MB!=="undefined"&&MB.on&&MB.tab==="me"&&typeof mobRender==="function")mobRender()}
const lkIcon=(l,big)=>`<span class="lk-ic${big?" big":""}" style="--lc:${esc(lkCol(l))}">${esc([...String(l.name||"?").trim()][0]||"?")}${l.kind==="co"?'<i class="lk-co" title="회사 링크">'+tnI("org",10)+'</i>':""}</span>`;
function lkTile(l,i,n){const ed=LK.edit;
  if(!ed)return `<a class="lk-t" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer" draggable="false" data-lkid="${esc(l.id)}" title="${esc(l.name)} — ${esc(l.url)} · 끌어서 순서 바꾸기" data-hubq="${esc((l.name+" "+l.url).toLowerCase())}">${lkIcon(l)}<span class="lk-n">${esc(l.name)}</span><span class="lk-d">${esc(lkHost(l.url))}</span></a>`;
  return `<div class="lk-t ed" data-lkid="${esc(l.id)}" title="끌어서 순서 바꾸기">${lkIcon(l)}<span class="lk-n">${esc(l.name)}</span>
    <span class="lk-ctl"><button type="button" data-lkmv="-1" aria-label="${esc(l.name)} 앞으로"${i===0?" disabled":""}>‹</button>${lkMine(l)?`<button type="button" data-lked aria-label="${esc(l.name)} 고치기">✎</button><button type="button" data-lkdel aria-label="${esc(l.name)} 지우기">✕</button>`:""}<button type="button" data-lkmv="1" aria-label="${esc(l.name)} 뒤로"${i===n-1?" disabled":""}>›</button></span></div>`}
function lkFormHtml(){const f=LK.form;if(!f)return "";const sw=[""].concat(LK_COL).map(c=>`<button type="button" class="lk-sw${(f.color||"")===c?" on":""}" data-lksw="${c}" style="--lc:${c||lkCol({name:f.name||"가"})}" aria-label="${c?"색 "+c:"자동 색"}">${c?"":"A"}</button>`).join("");
  return `<form class="lk-form" data-lkform="1" autocomplete="off"><b>${f.id?"링크 고치기":"링크 추가"}</b>
    ${lkAdmin()&&!f.id?`<div class="lk-kind"><label><input type="radio" name="lkk" value="me"${f.kind!=="co"?" checked":""}> 내 링크</label><label><input type="radio" name="lkk" value="co"${f.kind==="co"?" checked":""}> 🏢 회사 링크 (모든 직원에게)</label></div>`:f.kind==="co"?'<div class="lk-kind dim">🏢 회사 링크 — 모든 직원에게 보여요</div>':""}
    <label>이름<input id="lkName" maxlength="40" value="${esc(f.name||"")}" placeholder="예: 하이웍스" required></label>
    <label>주소<input id="lkUrl" maxlength="1000" value="${esc(f.url||"")}" placeholder="예: office.hiworks.com" required inputmode="url"></label>
    <div class="lk-sws"><span>색</span>${sw}</div><p class="lk-err" id="lkErr" hidden></p>
    <div class="lk-fb"><button type="button" class="btn" data-lkcancel>취소</button><button type="submit" class="btn primary">저장</button></div></form>`}
function tnLkFill(){const p=$("tnLk");if(!p)return;const L=lkList();
  const body=LK.st==="ing"&&!L.length?'<div class="lk-empty">불러오는 중…</div>':LK.st==="err"?'<div class="lk-empty">바로가기를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</div>':
    `<div class="lk-grid${LK.edit?" ed":""}">${L.map((l,i)=>lkTile(l,i,L.length)).join("")}${LK.edit?"":`<button type="button" class="lk-t lk-add" data-lkadd>${'<span class="lk-ic add">'+tnI("plus",20)+'</span>'}<span class="lk-n">추가</span></button>`}</div>`;
  p.innerHTML=`<div class="lk-h"><h2>링크</h2><span class="lk-sub">자주 여는 사이트 · 끌어서 순서를 바꿔요 · ${tnI("org",12)} 회사 링크는 운영 관리자가 정해요</span><span class="tn-sp"></span>${LK.edit?"":`<button type="button" class="btn sm" data-lkadd>${tnI("plus",14)} 링크 추가</button>`}${L.length>1||LK.edit?`<button type="button" class="btn sm${LK.edit?" primary":""}" data-lkedit>${LK.edit?"완료":"순서 · 고치기"}</button>`:""}</div>${body}${lkFormHtml()}`;hubFilter();
  if(LK.form)setTimeout(()=>{const i=$(LK.form.id?"lkName":"lkName");if(i&&document.activeElement.tagName!=="INPUT")i.focus()},0)}
function lkSaveOrder(){clearTimeout(LK.tm);LK.tm=setTimeout(()=>api.linkOrder(LK.order).catch(e=>{console.warn(e);toast("순서를 저장하지 못했어요")}),400)}
function lkMove(id,to){const L=lkList().map(l=>l.id),i=L.indexOf(id);if(i<0)return;L.splice(i,1);L.splice(Math.max(0,Math.min(L.length,to)),0,id);LK.order=L;lkSaveOrder();tnLkFill()}
function lkUrl(v){v=String(v||"").trim();if(!v)return "";if(!/^[a-z][a-z0-9+.-]*:/i.test(v))v="https://"+v;try{const u=new URL(v);return /^https?:$/.test(u.protocol)&&u.hostname.includes(".")?u.href:""}catch(_){return ""}}
async function lkSubmit(){const f=LK.form;if(!f)return;const name=$("lkName").value.trim(),url=lkUrl($("lkUrl").value),er=$("lkErr");
  const k=document.querySelector('input[name="lkk"]:checked');const kind=f.id?f.kind:(k?k.value:"me");
  if(!name||!url){er.hidden=false;er.textContent=!name?"이름을 적어 주세요":"주소를 확인해 주세요 (예: office.hiworks.com)";return}
  const r={id:f.id||(kind+"-"+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),kind,name,url,color:f.color||"",isNew:!f.id};
  try{await api.linkSave(r);if(r.isNew){LK.links.push(Object.assign({owner:kind==="me"?String(st.me.email).toLowerCase():"",created_at:new Date().toISOString()},r));}else Object.assign(LK.links.find(l=>l.id===r.id)||{},{name,url,color:r.color});
    LK.form=null;tnLkFill();toast(r.isNew?(kind==="co"?"🏢 회사 링크를 넣었어요 — 모든 직원에게 보여요":"허브에 넣었어요"):"고쳤어요")}
  catch(e){er.hidden=false;er.textContent="저장하지 못했어요"+(e&&e.code==="not_allowed"?" — 권한이 없어요":"")}}
function lkClick(e){const t=e.target;
  if(t.closest("[data-lkedit]")){LK.edit=!LK.edit;LK.form=null;tnLkFill();return}
  if(t.closest("[data-lkadd]")){LK.form={kind:"me",name:"",url:"",color:""};tnLkFill();return}
  if(t.closest("[data-lkcancel]")){LK.form=null;tnLkFill();return}
  const sw=t.closest("[data-lksw]");if(sw&&LK.form){LK.form.name=$("lkName").value;LK.form.url=$("lkUrl").value;LK.form.color=sw.dataset.lksw;tnLkFill();return}
  const tile=t.closest("[data-lkid]");if(!tile)return;const id=tile.dataset.lkid,l=LK.links.find(x=>x.id===id);if(!l)return;
  const mv=t.closest("[data-lkmv]");if(mv){const L=lkList().map(x=>x.id);lkMove(id,L.indexOf(id)+(+mv.dataset.lkmv));return}
  if(t.closest("[data-lked]")&&lkMine(l)){LK.form={id:l.id,kind:l.kind,name:l.name,url:l.url,color:l.color||""};tnLkFill();return}
  if(t.closest("[data-lkdel]")&&lkMine(l)){if(!lkTwice(t.closest("[data-lkdel]"),l.kind==="co"?"모든 직원에게서 지워요 · 한 번 더":"한 번 더 누르면 지워요"))return;
    api.linkDel(id).then(()=>{LK.links=LK.links.filter(x=>x.id!==id);LK.order=LK.order.filter(x=>x!==id);tnLkFill();toast("지웠어요")}).catch(()=>toast("지우지 못했어요"));return}}
/* '한 번 더' 누르기 (실수로 지우지 않게, 3초 안에) */
function lkTwice(b,msg){if(b.dataset.arm==="1")return true;b.dataset.arm="1";b.title=msg;b.classList.add("arm");toast(msg);setTimeout(()=>{b.dataset.arm="";b.classList.remove("arm")},3000);return false}
document.addEventListener("click",e=>{if(!e.target.closest("#tnLk"))return;lkClick(e)});
document.addEventListener("submit",e=>{if(!e.target.closest("[data-lkform]"))return;e.preventDefault();lkSubmit()});
/* 끌어서 순서 바꾸기 (v4.13 · 마우스는 언제든, 휴대폰 손가락은 [순서 · 고치기] 상태에서) — 옆 칸들이 부드럽게 비켜남 */
const LKD={};
function lkFlip(grid,mutate){const els=[...grid.querySelectorAll(".lk-t")],r0=new Map(els.map(el=>[el,el.getBoundingClientRect()]));mutate();
  els.forEach(el=>{if(el===LKD.t)return;const a=r0.get(el),b=el.getBoundingClientRect(),dx=a.left-b.left,dy=a.top-b.top;if(dx||dy)el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:"none"}],{duration:180,easing:"cubic-bezier(.2,.8,.2,1)"})})}
document.addEventListener("pointerdown",e=>{const t=e.target.closest&&e.target.closest("#tnLk .lk-grid [data-lkid]");if(!t||e.button>0||e.target.closest("button"))return;
  if(e.pointerType==="touch"&&!LK.edit)return;Object.assign(LKD,{t,x:e.clientX,y:e.clientY,on:false,g:null});});
document.addEventListener("pointermove",e=>{if(!LKD.t)return;const dx=e.clientX-LKD.x,dy=e.clientY-LKD.y;
  if(!LKD.on){if(Math.hypot(dx,dy)<6)return;LKD.on=true;const r=LKD.t.getBoundingClientRect();const g=LKD.t.cloneNode(true);g.removeAttribute("data-lkid");g.classList.add("lk-ghost");
    Object.assign(g.style,{left:r.left+"px",top:r.top+"px",width:r.width+"px",height:r.height+"px"});document.body.appendChild(g);LKD.g=g;LKD.ox=LKD.x-r.left;LKD.oy=LKD.y-r.top;LKD.t.classList.add("lk-hole");document.documentElement.classList.add("lk-dragging")}
  e.preventDefault();LKD.g.style.left=(e.clientX-LKD.ox)+"px";LKD.g.style.top=(e.clientY-LKD.oy)+"px";
  const over=document.elementFromPoint(e.clientX,e.clientY),tg=over&&over.closest&&over.closest("#tnLk .lk-grid [data-lkid]");if(!tg||tg===LKD.t)return;
  const grid=tg.parentElement,L=[...grid.querySelectorAll("[data-lkid]")],a=L.indexOf(LKD.t),b=L.indexOf(tg);lkFlip(grid,()=>{a<b?tg.after(LKD.t):tg.before(LKD.t)})},{passive:false});
function lkDragEnd(){if(!LKD.t)return;const was=LKD.on,grid=LKD.t.parentElement;if(LKD.g)LKD.g.remove();LKD.t.classList.remove("lk-hole");document.documentElement.classList.remove("lk-dragging");
  if(was){LK.noClick=Date.now();setTimeout(()=>{LK.noClick=0},0);const ids=[...grid.querySelectorAll("[data-lkid]")].map(x=>x.dataset.lkid),cur=lkList().map(l=>l.id);if(ids.join()!==cur.join()){LK.order=ids;lkSaveOrder()}setTimeout(tnLkFill,0)}
  for(const k in LKD)delete LKD[k]}
document.addEventListener("pointerup",lkDragEnd);document.addEventListener("pointercancel",lkDragEnd);
document.addEventListener("click",e=>{if(LK.noClick&&e.target.closest&&e.target.closest("#tnLk [data-lkid]")){e.preventDefault();e.stopPropagation()}},true);   // 끌기 끝의 클릭으로 링크가 열리지 않게
/* ── ▦ 허브 (v4.13): rhy:se 모든 기능(역할에 맞게) + 회사 · 내 링크를 한 페이지에. 위쪽 줄 '허브' · 휴대폰 '나' 탭에서 엶 ── */
const HUB_IC='<svg class="tn-ic hub-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>';
const HUB={q:""};
const lkHost=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch(_){return ""}};
const HUB_G0=[["home","주간 업무","내 일 · 우리 팀",[["@home","home","주간 업무","이번 주 계획 · 지난주 · 다음 주"],["@add","plus","업무 추가","이번 주 계획에 한 줄"],["reportBtn","doc","보고서","주간 보고서 · 팀 보고서"],["noticeBtn","mega","팀 공지","우리 팀 공지"]]]];
const HUB_G9=[["help","도움 · 내 설정","",[["miGuide","book","사용법","기능별 쓰는 법 · 권한"],["miMods","puzzle","기능 더하기","필요한 기능만 켜기"],["miBoard","bulb","의견 보내기","앱 개선 의견함"],["miPin","key","비밀번호 바꾸기",""]]]];
const hubOn=()=>document.documentElement.classList.contains("hub-on");
function hubItemOk(id){if(id==="@home")return true;if(id==="@add")return typeof canAddHere==="function"&&canAddHere();return tnItemOk(id)}
function hubGo(id,pg){if(id==="@home"){tnHome();return}if(id==="@add"){tnAt({add:1});return}
  if(["reportBtn","noticeBtn","miGuide","miMods","miBoard","miPin"].includes(id)){tnAt({click:id});return}tnGo(id,pg)}
function hubModsHtml(){const G=HUB_G0.concat(TN_G,HUB_G9);
  return `<div class="hub-mods">${G.map(([k,l,sub,items])=>{const vis=items.filter(it=>hubItemOk(it[0]));if(!vis.length)return "";
    return `<section class="hub-g"><h3>${esc(l)}${sub?`<small>${esc(sub)}</small>`:""}</h3>${vis.map(([id,ic,nm,ds,pg])=>{const n=id[0]==="@"?"":tnBadge(id);return `<button type="button" class="tn-mi hub-mi" data-hubgo="${id}" data-hubpg="${pg?1:""}" data-hubq="${esc((l+" "+nm+" "+ds).toLowerCase())}"><span class="tn-mt">${tnI(ic,20)}</span><span class="tn-ml"><b>${esc(nm)}</b>${ds?`<small>${esc(ds)}</small>`:""}</span>${n?`<em class="tn-c${/^\d+$/.test(n)?" mono":""}">${esc(n)}</em>`:""}</button>`}).join("")}</section>`}).join("")}</div>`}
function hubRender(){const pg=$("hubPage");if(!pg)return;
  pg.innerHTML=`<button type="button" data-wkhome hidden aria-hidden="true"></button><div class="hub-wrap">
    <div class="hub-head"><div><h1>${HUB_IC}허브</h1><p>rhy:se 의 모든 기능과 자주 여는 사이트를 한곳에 모았어요. 권한이 있는 기능만 보여요.</p></div><span class="tn-sp"></span>
      <label class="hub-q">${tnI("search",16)}<input id="hubQ" type="search" placeholder="기능 · 링크 찾기" value="${esc(HUB.q)}" autocomplete="off" aria-label="허브에서 찾기"></label><button type="button" class="btn hub-x" data-hubclose aria-label="닫기">닫기</button></div>
    <h2 class="hub-h2">rhy:se 기능</h2>${hubModsHtml()}
    <section class="hub-links" id="tnLk"></section>
    <p class="hub-none" id="hubNone" hidden>찾는 것이 없어요.</p></div>`;
  tnLkFill();hubFilter()}
function hubFilter(){const pg=$("hubPage");if(!pg)return;const q=HUB.q.trim().toLowerCase();let n=0;
  pg.querySelectorAll("[data-hubq]").forEach(x=>{const ok=!q||x.dataset.hubq.includes(q);x.hidden=!ok;if(ok)n++});
  pg.querySelectorAll(".hub-g").forEach(g=>{g.hidden=!!q&&![...g.querySelectorAll("[data-hubq]")].some(x=>!x.hidden)});
  const nn=$("hubNone");if(nn)nn.hidden=!q||n>0}
function hubOpen(){const go=()=>{let pg=$("hubPage");if(!pg){pg=document.createElement("div");pg.id="hubPage";pg.setAttribute("role","main");pg.setAttribute("aria-label","허브");document.body.appendChild(pg)}
    LK.edit=false;LK.form=null;HUB.q="";hubRender();pg.hidden=false;document.documentElement.classList.add("hub-on");pg.scrollTop=0;if(LK.st!=="ok")lkLoad(true)};
  if(hubOn())return;tnSwitch(go,false,"hub")}
function hubClose(){const pg=$("hubPage");if(pg)pg.hidden=true;document.documentElement.classList.remove("hub-on");LK.edit=false;LK.form=null}
document.addEventListener("click",e=>{const pg=e.target.closest&&e.target.closest("#hubPage");if(!pg)return;
  if(e.target.closest("[data-wkhome]")){hubClose();return}
  if(e.target.closest("[data-hubclose]")){if(TN.on)tnHome();else hubClose();return}
  const g=e.target.closest("[data-hubgo]");if(g){hubGo(g.dataset.hubgo,!!g.dataset.hubpg);return}});
document.addEventListener("input",e=>{if(e.target.id==="hubQ"){HUB.q=e.target.value;hubFilter()}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&hubOn()&&!TN.open&&!e.target.closest(".modal")){if(LK.form){LK.form=null;tnLkFill();return}if(TN.on)tnHome();else hubClose()}});
/* 휴대폰 '나' 탭 맨 위 */
function lkMobHtml(){if(LK.st==="")lkLoad();if(LK.st==="off")return "";const L=lkList();
  return `<div class="mblk"><div class="mblk-h"><b>${HUB_IC}허브</b><button type="button" class="mblk-e" data-mblk>모든 기능 · 링크 고치기</button></div><div class="mblk-g">${L.map(l=>`<a class="lk-t" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${lkIcon(l)}<span class="lk-n">${esc(l.name)}</span></a>`).join("")||'<span class="dim">자주 여는 사이트를 넣어 두세요</span>'}</div></div>`}
document.addEventListener("click",e=>{if(e.target.closest("[data-mblk]")){e.stopPropagation();hubOpen()}});
