/* rhy:se Weekly Plan — ▦ 바로가기 (feat-ws.js, v4.5.0, 12/7 사용자: "위에 탭이 너무 많아지는 거 같아 복잡해")
   · PC 예전 화면 위쪽 단추를 범위 묶음으로 정리: 늘 보임 = 팀 공지 · 알림 · 보고서 · ▦ 바로가기 · 내 이름
   · ▦ 바로가기 판: [함께 일하는 곳 🤝 · 👤] 사업관리 · 회의록 · ITS / [회사 🏢] 회사 자료실 · 조직도 · 명함 · FAIR
   · 내 목록 · 앱 설치는 내 이름 메뉴로 (원래 단추는 숨기기만 — 다른 기능이 그 단추를 그대로 부름)
   · 새 화면(왼쪽 메뉴)과 휴대폰은 따로 정리돼 있어서 여기서 손대지 않음
   · 이 파일이 고장 나면 예전처럼 단추가 다 보임 */
const WS_G=[["함께 일하는 곳","🤝 함께하는 팀 · 👤 고른 사람",[["projBtn","📐","사업관리","공정 · 일정"],["meetBtn","📝","회의록","함께 정한 것"],["chatBtn","💬","채팅 회의","안건 채팅 → 회의록"],["itsBtn","🧾","ITS","이슈 · Action by"],["salesBtn","📈","Sales & Marketing","영업 · 수주 · 매출"]]],
  ["회사","🏢 회사 전체",[["filesBtn","📁","회사 자료실","소개서 · 매뉴얼"],["miOrg","🏢","조직도","누가 어디에"],["miCard","📇","명함","받은 명함"],["apprBtn","✍","결재","출장 · 경비 · 결재함"],["acctBtn","🧾","회계","전표 처리 · 경비 분석"],["miFair","📐","FAIR 성적서","고객품질팀"]]]];
const wsOk=()=>!!st.me&&!document.documentElement.classList.contains("wk-mtab")&&!(typeof PM_MODE!=="undefined"&&PM_MODE);
const wsVis=id=>{const b=$(id);return !!b&&!b.hidden};
const wsBadge=id=>{const b=$(id);if(!b)return "";const n=b.querySelector(".aln:not([hidden]),.mp-n:not([hidden]),b:not([hidden])");return n&&n.textContent.trim()?n.textContent.trim():""};
const wsTipK=()=>"wk-ws-tip-"+String((st.me&&st.me.email)||"").toLowerCase();
function wsPaint(){const on=wsOk();document.body.classList.toggle("ws-grp",on);if((!on||wsFull())&&$("wsTip"))$("wsTip").remove();
  let b=$("wsBtn");
  if(!b&&on){const ref=$("userBtn");if(!ref)return true;b=document.createElement("button");b.type="button";b.className="btn";b.id="wsBtn";b.setAttribute("aria-haspopup","true");b.setAttribute("aria-expanded","false");
    b.innerHTML='<span aria-hidden="true">▦</span> 바로가기<i class="ws-dot" hidden></i>';b.title="사업관리 · 회의록 · ITS · 회사 자료실 · 조직도 · 명함";b.onclick=e=>{e.stopPropagation();wsToggle()};ref.insertAdjacentElement("beforebegin",b)}
  if(b){const any=WS_G.some(g=>g[2].some(([id])=>wsVis(id)));b.hidden=!on||!any;const dot=b.querySelector(".ws-dot");if(dot)dot.hidden=!WS_G.some(g=>g[2].some(([id])=>wsVis(id)&&wsBadge(id)));
    if(on&&any&&!localStorage.getItem(wsTipK()))setTimeout(wsTip,1200)}
  const p=$("wsPop");if(p&&!p.hidden)wsFill(p);
  return true}
function wsFill(p){p.innerHTML=WS_G.map(([t,sc,items])=>{const vis=items.filter(([id])=>wsVis(id));if(!vis.length)return "";
  return `<div class="ws-g"><div class="ws-gh"><b>${t}</b><span>${sc}</span></div><div class="ws-tiles">${vis.map(([id,ic,l,s])=>{const n=wsBadge(id);return `<button type="button" class="ws-tile" data-wsgo="${id}" role="menuitem"><span class="ws-ic" aria-hidden="true">${ic}</span><b>${l}</b><small>${s}</small>${n?`<em class="ws-n">${esc(n)}</em>`:""}</button>`}).join("")}</div></div>`}).join("")+
  `<p class="ws-foot">🗂️ 내 목록 · 📲 앱 설치는 <b>내 이름 ▾</b> 메뉴에 있어요</p>`}
function wsToggle(force){let p=$("wsPop");const b=$("wsBtn");if(!b)return;const open=force!=null?force:!(p&&!p.hidden);
  if(!open){if(p)p.hidden=true;b.setAttribute("aria-expanded","false");return}
  if(!p){p=document.createElement("div");p.id="wsPop";p.setAttribute("role","menu");p.setAttribute("aria-label","바로가기");document.body.appendChild(p);
    p.addEventListener("click",e=>{const t=e.target.closest("[data-wsgo]");if(!t)return;wsToggle(false);const s=$(t.dataset.wsgo);if(s)s.click()})}
  wsTipDone();wsFill(p);p.hidden=false;b.setAttribute("aria-expanded","true");const r=b.getBoundingClientRect(),w=Math.min(460,innerWidth-16);p.style.width=w+"px";
  p.style.top=(r.bottom+6)+"px";p.style.left=Math.max(8,Math.min(r.right-w,innerWidth-8-w))+"px";const f=p.querySelector("[data-wsgo]");if(f)f.focus()}
const wsFull=()=>/\b(meet-on|its-on|files-on|sm-on|pj-on|exp-on|appr-on)\b/.test(document.documentElement.className)||["adminPanel","guidePage","reportPage","cardPage"].some(id=>{const e=document.getElementById(id);return !!e&&!e.hidden&&e.getClientRects().length>0});   // v4.6.2.2 관리 · 사용법 · 보고서 · 명함 화면 위에는 안내를 띄우지 않음
function wsTipDone(){try{localStorage.setItem(wsTipK(),"1")}catch(_){}const t=$("wsTip");if(t)t.remove()}
function wsTip(){if(localStorage.getItem(wsTipK())||!wsOk()||wsFull())return;const b=$("wsBtn");if(!b||b.hidden||$("wsTip"))return;
  const t=document.createElement("div");t.id="wsTip";t.setAttribute("role","status");t.innerHTML=`<b>단추를 정리했어요</b><span>사업관리 · 회의록 · ITS · 회사 자료실 단추가 <b>▦ 바로가기</b>로 모였어요. 내 목록은 내 이름 메뉴에 있어요.</span><button type="button" class="btn sm primary">알겠어요</button>`;
  document.body.appendChild(t);const r=b.getBoundingClientRect();t.style.top=(r.bottom+10)+"px";t.style.left=Math.max(8,Math.min(r.left+r.width/2-150,innerWidth-308))+"px";
  t.querySelector("button").onclick=wsTipDone}
document.addEventListener("click",e=>{const p=$("wsPop");if(p&&!p.hidden&&!e.target.closest("#wsPop,#wsBtn"))wsToggle(false)});
document.addEventListener("keydown",e=>{const p=$("wsPop");if(e.key==="Escape"&&p&&!p.hidden){wsToggle(false);const b=$("wsBtn");if(b)b.focus()}});
addEventListener("resize",()=>{const p=$("wsPop");if(p&&!p.hidden)wsToggle(false)});
wkFeat("ws",{wsPaint});
