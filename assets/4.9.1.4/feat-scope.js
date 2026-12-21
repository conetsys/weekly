/* rhy:se Weekly Plan — 🧭 범위 (feat-scope.js, v4.4.0, 12/5 사용자: "참여의 범위 · 정보 공유의 대상을 개인이 보고 이해할 수 있게")
   · 공식 용어 다섯 칸 + 한 줄: 🔒 나만 · 👤 고른 사람 · 👥 우리 팀 · 🤝 함께하는 팀 · 🏢 회사 전체 / 👁 위에서 보기만(상위 조직장 · 대표)
   · 화면 곳곳에 범위 배지(누가 보나) — 누르면 작은 창: 다섯 칸 중 어디인지 · 이 화면에서 볼 수 있는 사람 · "내 일정엔 내가 가져갈 때만"
   · 사용법 '🔐 범위 · 권한' 의 사다리 그림도 여기서 만듦(scopeLadder) — 말과 그림이 한 곳에서 나옴
   · 정적 자리: <span class="sc-slot" data-scw="item"></span> 을 처음 한 번 채움 / 움직이는 화면: FS("scopeChip","its") 를 그 자리 글에 넣음
   · 이 파일이 고장 나면 배지만 사라짐 (권한 자체는 서버가 지킴) */
const SC_K={me:["🔒","나만","아무도 못 봐요"],pick:["👤","고른 사람","사람을 직접 지정해요"],team:["👥","우리 팀","같은 팀 사람"],teams:["🤝","함께하는 팀","팀 단위로 묶여요"],all:["🏢","회사 전체","모든 직원"],up:["👁","위에서 보기만","상위 조직장 · 대표 — 고치지 않아요"]};
const SC_ORDER=["me","pick","team","teams","all"];
const scExec=()=>!!(st.me&&st.me.is_exec&&!(typeof isCeo==="function"&&isCeo()));
// 자리마다: 범위 · 누가 보나 · 내 일이 되는 때
const SC_W={
  item:()=>scExec()?{k:["pick","up"],who:"상위 조직장의 업무는 내가 고른 공유 대상과 대표만 봐요.",mine:"내가 쓰고 나만 고쳐요."}
    :{k:["team","up"],who:"우리 팀장, 상위 조직장 · 대표가 봐요. 같은 팀 동료는 팀이 '서로 보기'를 켰을 때만 봐요. 대표는 💬 의견만 달아요.",mine:"내가 쓰고 나만 고쳐요. 누구도 내 일정에 몰래 넣지 않아요."},
  why:()=>({k:["me"],who:"미룬 이유는 나만 봐요. 팀장은 미룬 횟수만 봐요.",mine:"다음 계획을 잘 세우라고 남기는 메모예요."}),
  share:()=>({k:["pick"],who:"고른 사람(최대 3명)에게만 보여요. 코멘트는 공유된 사람끼리 같이 봐요.",mine:"받은 사람이 '내 계획에 넣기'를 골라야 그 사람 화면에 연결돼요. 날짜 · 내용 · 완료는 보낸 사람만 고쳐요."}),
  meet:()=>({k:["pick"],who:"쓴 사람 · 참석자 · 공유 대상만 봐요 (팀을 넘어 사람 단위).",mine:"To-do 는 담당자가 '→ rhy:se'(내 업무로 가져오기)를 눌러야 그 사람 일이 돼요."}),
  its:()=>({k:["teams","up"],who:"요청부서 · Action by 팀과 시트에서 공유한 팀이 봐요. 상위 조직장은 아래 조직 이슈를, 대표는 전체를 봐요.",mine:"Action by 본인이 '→ rhy:se'(내 업무로 가져오기)를 눌러야 그 사람 일이 돼요."}),
  proj:()=>({k:["teams","up"],who:"주관 팀과 수락한 참여 팀이 봐요. 상위 조직장(아래 조직) · 대표는 보기만 해요.",mine:"하부 공정은 담당자가 '→ rhy:se'(내 업무로 가져오기)를 눌러야 그 사람 일이 돼요. 가져온 뒤엔 따로 움직여요."}),
  fileAll:()=>({k:["all"],who:"모든 직원이 내려받을 수 있어요. 운영 관리자는 목록만 보고 지울 수 있어요.",mine:"내려받아 보는 자료예요. 누구의 할 일로 들어가지 않아요."}),
  fileTeam:()=>({k:["team"],who:"우리 팀 사람과, 올린 사람 · 대표이사가 내려받을 수 있어요.",mine:"내려받아 보는 자료예요. 누구의 할 일로 들어가지 않아요."}),
  fileTeams:()=>({k:["teams"],who:"고른 팀 사람과, 올린 사람 · 대표이사가 내려받을 수 있어요. 운영 관리자는 목록만 봐요.",mine:"내려받아 보는 자료예요. 누구의 할 일로 들어가지 않아요."}),
  filePeople:()=>({k:["pick"],who:"고른 사람과, 올린 사람 · 대표이사만 내려받을 수 있어요. 운영 관리자는 목록만 봐요.",mine:"내려받아 보는 자료예요. 누구의 할 일로 들어가지 않아요."}),
  noticeTeam:()=>({k:["team"],who:"우리 팀 사람만 봐요.",mine:"알림일 뿐, 누구의 할 일로 들어가지 않아요."}),
  noticeAll:()=>({k:["all"],who:"모든 직원이 봐요. 쓴 사람이 공지에 함께 보여요.",mine:"알림일 뿐, 누구의 할 일로 들어가지 않아요."})};
function scopeChip(w,tight){const f=SC_W[w];if(!f)return "";const s=f();
  return `<button type="button" class="sc${tight?" sc-t":""}" data-scw="${w}" title="누가 보나요? — 눌러서 보기" aria-label="볼 수 있는 범위: ${s.k.map(k=>SC_K[k][1]).join(", ")} — 자세히">${s.k.map(k=>`<span class="sc-c sc-${k}">${SC_K[k][0]} ${SC_K[k][1]}</span>`).join("")}</button>`}
// 사용법 · 작은 창에서 쓰는 다섯 칸 사다리 (on = 지금 자리)
function scopeLadder(on,full){const o=new Set(on||[]);
  const col=k=>{const[ic,nm,q]=SC_K[k];const items=full?(SC_ITEMS[k]||[]).map(x=>`<div class="scl-it">${x[0]}${x[1]?`<small>${x[1]}</small>`:""}</div>`).join(""):"";
    return `<div class="scl-col${o.has(k)?" on":""}"><div class="scl-hd">${ic} ${nm}</div><div class="scl-q">${q}</div>${items}</div>`};
  return `<div class="scl${full?" full":""}"><div class="scl-row">${SC_ORDER.map(col).join("")}</div><div class="scl-ax"><span>좁게</span><span>넓게</span></div>`+
    `<div class="scl-up${o.has("up")?" on":""}">👁 <b>위에서 보기만</b> — 상위 조직장(아래 조직) · 대표(전체)<span>고치지 않아요 · 🔒 나만 칸은 안 보여요</span></div></div>`}
const SC_ITEMS={me:[["미룬 이유"],["한 주 돌아보기","🧩 기능 더하기"],["알림 정리 · 숨김"]],
  pick:[["🤝 Co-work 요청","최대 3명"],["📝 회의록","참석자 · 공유 대상"]],
  team:[["내 주간 업무","팀장 · 동료는 팀 설정대로"],["📣 팀 공지"],["📊 팀 보고서"],["📇 명함","나 · 우리 팀장"]],
  teams:[["📐 사업관리","주관 팀 + 수락한 참여 팀"],["🧾 ITS 시트","관련 부서 + 공유한 팀"]],
  all:[["📢 전체 공지"],["🏢 조직도"],["📁 회사 자료실","자료마다 공유 대상을 정함"]]};
// 작은 창
let scPop=null;
function scClose(){if(scPop){scPop.remove();scPop=null}}
function scOpen(btn){scClose();const w=btn.dataset.scw,f=SC_W[w];if(!f)return;const s=f();
  const p=document.createElement("div");p.className="sc-pop";p.setAttribute("role","dialog");p.setAttribute("aria-label","누가 보나요");
  p.innerHTML=`<div class="sc-pop-h"><b>누가 보나요?</b><button type="button" class="btn ghost icon sm" data-scx aria-label="닫기">✕</button></div>${scopeLadder(s.k,false)}
    <p class="sc-who">${esc(s.who)}</p><p class="sc-mine">✋ ${esc(s.mine)}</p>
    <button type="button" class="btn sm ghost" data-scguide>🔐 범위 · 권한 자세히</button>`;
  document.body.appendChild(p);scPop=p;
  const r=btn.getBoundingClientRect(),pw=Math.min(420,innerWidth-16);p.style.width=pw+"px";
  let x=r.left;if(x+pw>innerWidth-8)x=innerWidth-8-pw;if(x<8)x=8;let y=r.bottom+6;const ph=p.offsetHeight;if(y+ph>innerHeight-8)y=Math.max(8,r.top-6-ph);
  p.style.left=x+"px";p.style.top=y+"px";const c=p.querySelector("[data-scx]");if(c)c.focus()}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".sc[data-scw]");
  if(b){e.preventDefault();e.stopPropagation();if(scPop&&scPop.dataset.for===b.dataset.scw){scClose();return}scOpen(b);if(scPop)scPop.dataset.for=b.dataset.scw;return}
  if(!scPop)return;if(e.target.closest("[data-scguide]")){scClose();if(typeof wkPart==="function")wkPart("guide").then(()=>window.openGuide&&openGuide("scope")).catch(()=>{});return}
  if(e.target.closest("[data-scx]")||!e.target.closest(".sc-pop"))scClose()},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&scPop){scClose();e.stopPropagation()}},true);
window.addEventListener("scroll",e=>{if(scPop&&!(e.target&&e.target.closest&&e.target.closest(".sc-pop")))scClose()},true);
// 정적 자리 채우기 (업무 창 · 미루는 이유 · Co-work · 공지 창). 공지 종류는 고를 때마다
function scopePaint(){document.querySelectorAll(".sc-slot[data-scw]").forEach(s=>{const h=scopeChip(s.dataset.scw,true);if(s.dataset.h!==h){s.innerHTML=h;s.dataset.h=h}});
  const ns=$("ne-scope"),nl=$("neScopeSlot");if(ns&&nl){const w=ns.value==="all"?"noticeAll":"noticeTeam",h=scopeChip(w,true);if(nl.dataset.h!==h){nl.innerHTML=h;nl.dataset.h=h}}}
document.addEventListener("change",e=>{if(e.target&&e.target.id==="ne-scope")scopePaint()});
setTimeout(scopePaint,0);
wkFeat("scope",{scopeChip,scopeLadder,scopePaint});
