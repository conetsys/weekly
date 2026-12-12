/* rhy:se Weekly Plan — 🔔 알림 창 (feat-alerts.js, v3.18.0)
   머리(휴대폰은 아래 메뉴)의 🔔 알림 하나에 모든 알림을 종류 단추 없이 주르륵:
   🤝 Co-work(요청 · 바뀜 · 코멘트 · 함께해요 · 곧 시작) · 📣📢 새 공지 · 💬 내 의견 답변 · 📦 입고·회신 대기
   v4.3.0: 두 탭 [해야 할 것 | 알아 둘 것] · 🔔 숫자는 해야 할 것만
   팀 공지 · 전체 공지 화면은 그대로(공지만). 이 파일이 고장 나면 알림은 예전처럼 📣 팀 공지 안에 보임 */
const AL={open:false,tab:null,og:new Set(),cache:null};
const alNotices=()=>[...unseenNotices("team").map(n=>({n,t:"📣",lb:"새 팀 공지"})),...unseenNotices("all").map(n=>({n,t:"📢",lb:"새 전체 공지"}))].sort((a,b)=>(b.n.createdAt||"").localeCompare(a.n.createdAt||""));
const alNotesHtml=()=>alNotices().map(x=>`<div class="walr k-note"><span class="wlv">${x.t}</span><button type="button" class="wtx" data-alnote="${esc(x.n.id)}"><b>${x.lb}</b> · ${esc(x.n.title)}<span class="wsub">${esc(fmtDT(x.n.createdAt))}</span></button><span class="wact"><button type="button" class="btn sm" data-alnote="${esc(x.n.id)}">보기</button></span></div>`).join("");
/* v4.3.0 두 탭: [해야 할 것] 내가 눌러야 끝나는 것 · [알아 둘 것] 읽기만 하면 되는 것 (종류별로 묶어 접고, '모두 확인'으로 이 창에서 비움)
   🔔 숫자 = 해야 할 것만 (알아 둘 것만 있으면 점) — 조르지 않기 */
const AL_SRC=[["hrAlertsHtml","👤 인사"],["shareAlertsHtml","🤝 Co-work"],["_notes","📣 공지"],["projAlertsHtml","📐 사업관리"],["pmMatchAlertsHtml","📐 일정 바뀜"],["cmtAlertsHtml","💬 대표이사 코멘트"],["itsAlertsHtml","🧾 ITS",1],["meetAlertsHtml","📝 회의록"],["execAlertsHtml","💬 내 업무 · 명함 코멘트"],["clapAlertsHtml","👏 박수"],["boardAlertsHtml","💡 의견함"],["filesAlertsHtml","📁 회사 자료"],["waitAlertsHtml","📦 입고 · 회신",1]];
const AL_TODO='[data-al="todo"],[data-mtrsvp],[data-cor3]';
const alK=k=>"wk-al-"+k+"-"+String((st.me&&st.me.email)||"").toLowerCase();
const alGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(alK(k))||"null")||d}catch(_){return d}};
const alPut=(k,v)=>{try{localStorage.setItem(alK(k),JSON.stringify(v))}catch(_){}};
const alHid=()=>new Set(alGet("hid",[]));
function alHidAdd(sigs){alPut("hid",[...alHid(),...sigs].slice(-400))}
const alOff=()=>new Set(alGet("off",[]));          // 내가 숨긴 종류 (알아 둘 것만 숨김 — 해야 할 것은 늘 보임)
const alOrd=()=>alGet("ord",[]);                   // 내가 정한 종류 순서
// v4.3.0 왼쪽 세로 탭: [해야 할 것] [알아 둘 것] ─ 종류(있는 것만 · 끌어서 순서 · 숨기기)
function alCollect(){const box=document.createElement("div"),todo=[],info=[],off=[],hid=alHid(),O=alOff();
  for(const [fn,label,allTodo] of AL_SRC){let h="";try{h=fn==="_notes"?alNotesHtml():FS(fn)}catch(_){h=""}if(!h||!String(h).trim())continue;box.innerHTML=h;
    box.querySelectorAll(".walr").forEach(r=>{const t=(allTodo&&!r.classList.contains("quiet"))||r.matches(AL_TODO)||!!r.querySelector(AL_TODO);
      const x={fn,label,html:r.outerHTML,sig:fn+"|"+r.textContent.replace(/\s+/g," ").trim().slice(0,160),txt:(()=>{const c=(r.querySelector(".wtx")||r).cloneNode(true);c.querySelectorAll(".wsub").forEach(z=>z.remove());return c.textContent.replace(/\s+/g," ").trim()})()};
      if(t)todo.push(x);else if(hid.has(x.sig))return;else if(O.has(fn))off.push(x);else info.push(x)})}
  const ord=alOrd(),rank=fn=>{const k=ord.indexOf(fn);return k<0?100+AL_SRC.findIndex(z=>z[0]===fn):k};
  const kinds=[...new Set([...todo,...info].map(x=>x.fn))].sort((a,b)=>rank(a)-rank(b)).map(fn=>({fn,label:AL_SRC.find(z=>z[0]===fn)[1],n:todo.filter(x=>x.fn===fn).length+info.filter(x=>x.fn===fn).length,t:todo.filter(x=>x.fn===fn).length}));
  return AL.cache={todo,info,off,kinds,offKinds:[...O].filter(fn=>AL_SRC.some(z=>z[0]===fn))}}
function alertCount(){const c=alCollect();return c.todo.length+c.info.length}
function alertPaint(){const c=alCollect(),n=c.todo.length,b=$("alertN");
  if(b){b.hidden=!n&&!c.info.length;b.classList.toggle("dot",!n&&!!c.info.length);b.textContent=n?(n>99?"99+":n):"";b.title=n?`해야 할 것 ${n}`:c.info.length?`알아 둘 것 ${c.info.length}`:""}
  const d=document.querySelector('[data-mtdot="alert"]');if(d)d.hidden=!n&&!c.info.length;
  if(AL.open)alertRender();return true}
function alGroups(L){const G=[];L.forEach(x=>{let g=G.find(y=>y.fn===x.fn);if(!g)G.push(g={fn:x.fn,label:x.label,L:[]});g.L.push(x)});const ord=(AL.cache||{}).kinds||[];return G.sort((a,b)=>ord.findIndex(k=>k.fn===a.fn)-ord.findIndex(k=>k.fn===b.fn))}
function alertRender(){if(!AL.open)return;const box=$("alList");if(!box)return;
  const a=document.activeElement;if(a&&box.contains(a)&&a.matches("input,textarea"))return;   // 입력 중이면 다시 그리지 않음
  const C=alCollect(),{todo,info,kinds,off,offKinds}=C;if(!AL.tab)AL.tab=todo.length||!info.length?"todo":"info";
  if(AL.tab.startsWith("k:")&&!kinds.some(k=>"k:"+k.fn===AL.tab))AL.tab=todo.length?"todo":"info";
  if(AL.tab==="off"&&!offKinds.length)AL.tab="info";
  const nav=(k,ic,lb,n,red,drag)=>`<button type="button" class="al-nv${AL.tab===k?" on":""}" data-altab="${esc(k)}" role="tab" aria-selected="${AL.tab===k}"${drag?` draggable="true" data-aldrag="${esc(drag)}"`:""}>${drag?'<span class="al-grip" aria-hidden="true">⋮⋮</span>':`<span class="al-ic" aria-hidden="true">${ic}</span>`}<span class="al-nl">${lb}</span>${n?`<b class="${red?"red":""}">${n}</b>`:""}</button>`;
  const side=`<nav class="al-side" role="tablist" aria-label="알림 나누기">${nav("todo","✅","해야 할 것",todo.length,1)}${nav("info","📥","알아 둘 것",info.length)}
    ${kinds.length?`<div class="al-sep"></div><div class="al-sh">종류 <span>끌어서 순서</span></div>${kinds.map(k=>nav("k:"+k.fn,"",k.label,k.n,0,k.fn)).join("")}`:""}
    ${offKinds.length?nav("off","🙈",`숨긴 종류 ${offKinds.length}`,0):""}</nav>`;
  const rows=L=>L.map(x=>x.html).join("");
  let head="",body="";
  if(AL.tab==="todo"){head=`<div class="al-hd"><b>해야 할 것</b><span class="dim">눌러서 처리하면 사라져요</span></div>`;body=todo.length?rows(todo):`<div class="nempty">지금 해야 할 일이 없어요. 오늘도 좋은 흐름이에요.</div>`}
  else if(AL.tab==="info"){head=`<div class="al-hd"><b>알아 둘 것</b><span class="dim">읽기만 하면 돼요</span><span class="spacer"></span>${info.length?`<button type="button" class="btn sm" data-alall="1">모두 확인</button>`:""}</div>`;
    body=info.length?alGroups(info).map(g=>{const op=AL.og.has(g.fn)||g.L.length<=2;
      return `<section class="al-g${op?" al-open":""}"><button type="button" class="al-gh" data-alg="${esc(g.fn)}" aria-expanded="${op}"><span class="al-gl">${g.label}</span><b>${g.L.length}</b>${op?"":`<span class="al-gp">${esc(g.L[0].txt.slice(0,60))}</span>`}<span class="al-gc" aria-hidden="true">${op?"▾":"▸"}</span></button>${op?`<div class="al-gb">${rows(g.L)}</div>`:""}</section>`}).join(""):`<div class="nempty">새로 알아 둘 것이 없어요.</div>`}
  else if(AL.tab==="off"){head=`<div class="al-hd"><b>숨긴 종류</b><span class="dim">알아 둘 것에서 빼 둔 종류예요. 해야 할 것은 숨겨도 늘 보여요</span></div>`;
    body=offKinds.map(fn=>{const lb=AL_SRC.find(z=>z[0]===fn)[1],L=off.filter(x=>x.fn===fn);return `<section class="al-g al-open"><div class="al-gh al-ghs"><span class="al-gl">${lb}</span>${L.length?`<b>${L.length}</b>`:'<span class="dim">지금 알림 없음</span>'}<span class="spacer"></span><button type="button" class="btn sm" data-alon="${esc(fn)}">다시 보이기</button></div>${L.length?`<div class="al-gb">${rows(L)}</div>`:""}</section>`}).join("")}
  else{const fn=AL.tab.slice(2),k=kinds.find(z=>z.fn===fn),T=todo.filter(x=>x.fn===fn),I=info.filter(x=>x.fn===fn);
    head=`<div class="al-hd"><b>${k.label}</b><span class="spacer"></span>${I.length>1?`<button type="button" class="btn sm" data-algok="${esc(fn)}">모두 확인</button>`:""}${I.length?`<button type="button" class="btn sm ghost" data-aloff="${esc(fn)}" title="알아 둘 것에서 이 종류를 빼요 (해야 할 것은 그대로)">숨기기</button>`:""}</div>`;
    body=(T.length?`<div class="al-sub">해야 할 것</div>${rows(T)}`:"")+(I.length?`${T.length?'<div class="al-sub">알아 둘 것</div>':""}${rows(I)}`:"")}
  box.innerHTML=`<div class="al-wrap">${side}<div class="al-main">${head}<div class="al-body">${body}</div></div></div>`;return true}
document.addEventListener("click",e=>{if(!AL.open||!e.target.closest("#alertModal"))return;
  const tb=e.target.closest("[data-altab]");if(tb){AL.tab=tb.dataset.altab;alertRender();const m=$("alList").querySelector(".al-main");if(m)m.scrollTop=0;return}
  const g=e.target.closest("[data-alg]");if(g){const k=g.dataset.alg;AL.og.has(k)?AL.og.delete(k):AL.og.add(k);alertRender();return}
  const all=e.target.closest("[data-alall]");if(all){alHidAdd((AL.cache||alCollect()).info.map(x=>x.sig));alertPaint();toast("알아 둘 것을 모두 확인했어요");return}
  const gk=e.target.closest("[data-algok]");if(gk){alHidAdd((AL.cache||alCollect()).info.filter(x=>x.fn===gk.dataset.algok).map(x=>x.sig));alertPaint();return}
  const of=e.target.closest("[data-aloff]");if(of){const fn=of.dataset.aloff,lb=(AL_SRC.find(z=>z[0]===fn)||[])[1];alPut("off",[...alOff(),fn]);AL.tab="info";alertPaint();toast(`'${lb}' 종류를 숨겼어요. 왼쪽 아래 '숨긴 종류'에서 다시 보이게 할 수 있어요`);return}
  const on=e.target.closest("[data-alon]");if(on){alPut("off",[...alOff()].filter(x=>x!==on.dataset.alon));alertPaint();return}});
// 종류 끌어서 순서 바꾸기 (내 화면에만)
(()=>{let src=null;const M=$("alertModal");if(!M)return;
  M.addEventListener("dragstart",e=>{const d=e.target.closest&&e.target.closest("[data-aldrag]");if(!d)return;src=d.dataset.aldrag;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",src)}catch(_){}d.classList.add("drag")});
  M.addEventListener("dragover",e=>{if(!src)return;const d=e.target.closest&&e.target.closest("[data-aldrag]");M.querySelectorAll(".al-nv.dropb,.al-nv.dropa").forEach(x=>x.classList.remove("dropb","dropa"));if(!d||d.dataset.aldrag===src)return;e.preventDefault();const r=d.getBoundingClientRect();d.classList.add(e.clientY<r.top+r.height/2?"dropb":"dropa")});
  M.addEventListener("drop",e=>{if(!src)return;const d=e.target.closest&&e.target.closest("[data-aldrag]");if(!d||d.dataset.aldrag===src){src=null;return}e.preventDefault();
    const after=d.classList.contains("dropa"),L=((AL.cache||alCollect()).kinds||[]).map(k=>k.fn).filter(x=>x!==src);let i=L.indexOf(d.dataset.aldrag);if(after)i++;L.splice(i,0,src);
    const rest=alOrd().filter(x=>!L.includes(x));alPut("ord",[...L,...rest]);src=null;alertRender()});
  M.addEventListener("dragend",()=>{src=null;M.querySelectorAll(".drag,.dropb,.dropa").forEach(x=>x.classList.remove("drag","dropb","dropa"))})})();
function alertOpen(){AL.open=true;AL.tab=null;$("userMenu").hidden=true;alertRender();$("mscrim").hidden=false;$("alertModal").hidden=false;$("alertModal").scrollTop=0;setTimeout(()=>$("alClose").focus({preventScroll:true}),30)}
function alertClose(){if(!AL.open)return;AL.open=false;$("alertModal").hidden=true;if($("noticeModal").hidden&&$("acctModal").hidden&&$("modsModal").hidden)$("mscrim").hidden=true;return true}
$("alertBtn").hidden=false;$("alertBtn").onclick=alertOpen;$("alClose").onclick=alertClose;$("alOk").onclick=alertClose;
$("mscrim").addEventListener("click",()=>{if(AL.open)alertClose()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&AL.open){e.stopPropagation();alertClose()}},true);
// 알림 안에서 다른 화면으로 가는 단추는 알림 창을 먼저 닫음
document.addEventListener("click",e=>{if(!AL.open||!e.target.closest("#alertModal"))return;
  const nb=e.target.closest("[data-alnote]");if(nb){const n=notices.find(x=>x.id===nb.dataset.alnote);alertClose();if(n)openNotice([n],false);return}
  if(e.target.closest('[data-wa="open"],[data-shopen],[data-shthr],[data-shout],[data-fbopen],[data-pjopen]'))alertClose()},true);
// 📖 사용법
wkGuideAdd("alerts",{
  member:[{after:"m2",sec:["x-alerts","🔔 알림 한곳에서 보기",[
    ["p","나에게 온 알림은 위쪽(휴대폰은 아래 메뉴)의 **🔔 알림**에 모두 모입니다. 숫자가 붙어 있으면 새 알림이 있다는 뜻입니다."],
    ["img","g22_alerts","🔔 알림 — 종류 구분 없이 한 목록"],
    ["ul",["🤝 Co-work 요청 · 바뀐 계획 · 코멘트 · 함께해요","📣 📢 아직 안 읽은 공지","💬 내 의견에 달린 답변","📦 입고·회신 대기 (날짜가 다가오면)"]],
    ["tip","알림 안의 단추(받음 · 보기 · 확인)로 바로 처리합니다. 📣 팀 공지 · 📢 전체 공지는 공지만 모아 봅니다. 오른쪽 아래 안내 창을 닫아도 알림 목록에는 남습니다."]]]}]});
wkFeat("alerts",{alertPaint,alertRender,alertClose,alertCount,alertTodoCount:()=>alCollect().todo.length});
