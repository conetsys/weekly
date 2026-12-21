/* rhy:se Weekly Plan — 🔔 알림 창 (feat-alerts.js, v3.18.0)
   머리(휴대폰은 아래 메뉴)의 🔔 알림 하나에 모든 알림을 종류 단추 없이 주르륵:
   🤝 Co-work(요청 · 바뀜 · 코멘트 · 함께해요 · 곧 시작) · 📣📢 새 공지 · 💬 내 의견 답변 · 📦 입고·회신 대기
   v4.3.0: 두 탭 [해야 할 것 | 알아 둘 것] · 🔔 숫자는 해야 할 것만
   팀 공지 · 전체 공지 화면은 그대로(공지만). 이 파일이 고장 나면 알림은 예전처럼 📣 팀 공지 안에 보임 */
const AL={open:false,tab:null,sub:"",og:new Set(),cache:null};
const alNotices=()=>[...unseenNotices("team").map(n=>({n,t:"📣",lb:"새 팀 공지"})),...unseenNotices("all").map(n=>({n,t:"📢",lb:"새 전체 공지"}))].sort((a,b)=>(b.n.createdAt||"").localeCompare(a.n.createdAt||""));
const alNotesHtml=()=>alNotices().map(x=>`<div class="walr k-note" data-at="${esc(x.n.createdAt||"")}"><span class="wlv">${x.t}</span><button type="button" class="wtx" data-alnote="${esc(x.n.id)}"><b>${x.lb}</b> · ${esc(x.n.title)}<span class="wsub">${esc(fmtDT(x.n.createdAt))}</span></button><span class="wact"><button type="button" class="btn sm" data-alnote="${esc(x.n.id)}">보기</button></span></div>`).join("");
/* v4.3.0 두 탭: [해야 할 것] 내가 눌러야 끝나는 것 · [알아 둘 것] 읽기만 하면 되는 것 (종류별로 묶어 접고, '모두 확인'으로 이 창에서 비움)
   🔔 숫자 = 해야 할 것만 (알아 둘 것만 있으면 점) — 조르지 않기 */
const AL_SRC=[["hrAlertsHtml","👤 인사"],["shareAlertsHtml","🤝 Co-work"],["_notes","📣 공지"],["projAlertsHtml","📐 사업관리"],["pmMatchAlertsHtml","📐 일정 바뀜"],["cmtAlertsHtml","💬 대표이사 코멘트"],["itsAlertsHtml","🧾 ITS",1],["meetAlertsHtml","📝 회의록"],["execAlertsHtml","💬 내 업무 · 명함 코멘트"],["clapAlertsHtml","👏 박수"],["boardAlertsHtml","💡 의견함"],["filesAlertsHtml","📁 회사 자료"],["salesAlertsHtml","📈 Sales & Marketing"],["apprAlertsHtml","✍ 결재",1],["waitAlertsHtml","📦 입고 · 회신",1]];
const AL_TODO='[data-al="todo"],[data-mtrsvp],[data-cor3]';
const alK=k=>"wk-al-"+k+"-"+String((st.me&&st.me.email)||"").toLowerCase();
const alGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(alK(k))||"null")||d}catch(_){return d}};
const alPut=(k,v)=>{try{localStorage.setItem(alK(k),JSON.stringify(v))}catch(_){}};
const alHid=()=>new Set(alGet("hid",[]));
function alHidAdd(sigs){alPut("hid",[...alHid(),...sigs].slice(-400))}
const alOff=()=>new Set(alGet("offg",[]));         // 내가 숨긴 묶음 (알아 둘 것만 숨김 — 해야 할 것은 늘 보임) · v4.6.2.1 종류 → 묶음
const alOrd=()=>alGet("ordg",[]);                  // 내가 정한 묶음 순서
// v4.3.0 왼쪽 세로 탭: [해야 할 것] [알아 둘 것] · v4.6.2.1 [🕘 전체](시간순) ─ 어디서(큰 묶음 · 끌어서 순서 · 숨기기) · 같은 사업 묶기(각자 켜고 끔)
// 큰 묶음: 알림 만드는 곳(AL_SRC)을 사람이 아는 단위로 모음. 새 모듈 알림을 만들면 AL_SRC 와 여기 둘 다 넣기.
const AL_GRP=[["rhyse","📋 rhy:se",["cmtAlertsHtml","execAlertsHtml","clapAlertsHtml","waitAlertsHtml"]],["co","🤝 Co-work",["shareAlertsHtml"]],["pm","📐 사업관리",["projAlertsHtml","pmMatchAlertsHtml"]],
  ["meet","📝 회의록",["meetAlertsHtml"]],["its","🧾 ITS",["itsAlertsHtml"]],["sales","📈 Sales & Marketing",["salesAlertsHtml"]],["appr","✍ 결재",["apprAlertsHtml"]],["co2","🏢 회사",["_notes","filesAlertsHtml","hrAlertsHtml","boardAlertsHtml"]]];
const alGrpOf=fn=>(AL_GRP.find(g=>g[2].includes(fn))||["etc","• 그 밖"])[0];
const alGrpLb=g=>(AL_GRP.find(x=>x[0]===g)||[0,"• 그 밖"])[1];
// 사업관리 안 작은 칸: 줄 앞 굵은 글씨로 나눔 (요청 · 담당 · 코멘트 · 참여 협의 · 일정 바뀜)
const alSub=(fn,r)=>{if(fn==="pmMatchAlertsHtml")return "일정 바뀜";if(fn!=="projAlertsHtml")return (AL_SRC.find(z=>z[0]===fn)||[0,""])[1];const b=((r.querySelector(".wtx b")||{}).textContent||"");
  return /참여|제안|협의/.test(b)?"참여 협의":/요청/.test(b)?"요청":/담당/.test(b)?"담당":/코멘트|메모/.test(b)?"코멘트":"그 밖"};
// 언제: 줄에 data-at 이 있으면 그 시각, 없으면 이 컴퓨터에서 처음 본 때 (시간순 보기용)
function alSeen(){return alGet("seen",{})}
function alPid(r){const a=r.querySelector("[data-pjopen]")||(r.matches("[data-pjopen]")?r:null);if(a&&a.dataset.pjopen)return a.dataset.pjopen;const c=r.querySelector("[data-cogo]");if(c)return (c.dataset.cogo||"").split("|")[0];return ""}
function alCollect(){const box=document.createElement("div"),todo=[],info=[],off=[],hid=alHid(),O=alOff(),seen=alSeen(),now=new Date().toISOString();let seenCh=false;
  for(const [fn,label,allTodo] of AL_SRC){let h="";try{h=fn==="_notes"?alNotesHtml():FS(fn)}catch(_){h=""}if(!h||!String(h).trim())continue;box.innerHTML=h;
    box.querySelectorAll(".walr").forEach(r=>{const t=(allTodo&&!r.classList.contains("quiet"))||r.matches(AL_TODO)||!!r.querySelector(AL_TODO);
      const sig=fn+"|"+r.textContent.replace(/\s+/g," ").trim().slice(0,160),atEl=r.matches("[data-at]")?r:r.querySelector("[data-at]");
      if(!seen[sig]){seen[sig]=now;seenCh=true}
      const x={fn,label,grp:alGrpOf(fn),sub:alSub(fn,r),pid:alPid(r),at:(atEl&&atEl.dataset.at)||seen[sig],real:!!(atEl&&atEl.dataset.at),todo:t,html:r.outerHTML,sig,txt:(()=>{const c=(r.querySelector(".wtx")||r).cloneNode(true);c.querySelectorAll(".wsub").forEach(z=>z.remove());return c.textContent.replace(/\s+/g," ").trim()})()};
      if(t)todo.push(x);else if(hid.has(x.sig))return;else if(O.has(x.grp))off.push(x);else info.push(x)})}
  if(seenCh){const keep={},all=new Set([...todo,...info,...off].map(x=>x.sig));Object.keys(seen).forEach(k=>{if(all.has(k)||Date.now()-Date.parse(seen[k])<30*864e5)keep[k]=seen[k]});alPut("seen",keep)}
  const ord=alOrd(),rank=g=>{const k=ord.indexOf(g);return k<0?100+AL_GRP.findIndex(z=>z[0]===g):k};
  const kinds=[...new Set([...todo,...info].map(x=>x.grp))].sort((a,b)=>rank(a)-rank(b)).map(g=>({fn:g,label:alGrpLb(g),n:todo.filter(x=>x.grp===g).length+info.filter(x=>x.grp===g).length,t:todo.filter(x=>x.grp===g).length}));
  return AL.cache={todo,info,off,kinds,offKinds:[...O].filter(g=>AL_GRP.some(z=>z[0]===g))}}
function alertCount(){const c=alCollect();return c.todo.length+c.info.length}
function alertPaint(){const c=alCollect(),n=c.todo.length,b=$("alertN");
  if(b){b.hidden=!n&&!c.info.length;b.classList.toggle("dot",!n&&!!c.info.length);b.textContent=n?(n>99?"99+":n):"";b.title=n?`해야 할 것 ${n}`:c.info.length?`알아 둘 것 ${c.info.length}`:""}
  const d=document.querySelector('[data-mtdot="alert"]');if(d)d.hidden=!n&&!c.info.length;
  if(AL.open)alertRender();return true}
function alGroups(L){const G=[];L.forEach(x=>{let g=G.find(y=>y.fn===x.grp);if(!g)G.push(g={fn:x.grp,label:alGrpLb(x.grp),L:[]});g.L.push(x)});const ord=(AL.cache||{}).kinds||[];return G.sort((a,b)=>ord.findIndex(k=>k.fn===a.fn)-ord.findIndex(k=>k.fn===b.fn))}
const alByTime=L=>[...L].sort((a,b)=>String(b.at).localeCompare(String(a.at)));
// 같은 사업 묶기 (내 화면에서만 켜고 끔): 같은 사업 알림이 2건 넘으면 한 줄로
const alBundleOn=()=>!!alGet("bundle",false);
function alRows(L,opt){opt=opt||{};const out=[],used=new Set(),B=alBundleOn();
  const one=x=>opt.src?`<div class="al-trow"><span class="al-src">${esc(alGrpLb(x.grp))}${x.sub&&x.grp==="pm"?" · "+esc(x.sub):""}${x.real?" · "+esc(alWhen(x.at)):""}</span>${x.html}</div>`:x.html;
  L.forEach(x=>{if(used.has(x.sig))return;
    if(B&&x.pid){const S=L.filter(y=>y.pid===x.pid&&!used.has(y.sig));if(S.length>2){S.forEach(y=>used.add(y.sig));const p=typeof pjProj==="function"?pjProj(x.pid):null,nm=(p&&p.data&&p.data.name)||"같은 사업",k="pb:"+x.pid,op=AL.og.has(k);
      const subs=[...new Set(S.map(y=>y.sub))].map(s=>`${s} ${S.filter(y=>y.sub===s).length}`).join(" · ");
      out.push(`<section class="al-pb${op?" al-open":""}"><button type="button" class="al-pbh" data-alg="${esc(k)}" aria-expanded="${op}"><span>📐 <b>${esc(nm)}</b></span><span class="dim">${esc(subs)}</span><span class="al-gc" aria-hidden="true">${op?"▾":"▸"}</span></button>${op?`<div class="al-gb">${S.map(one).join("")}</div>`:""}</section>`);return}}
    used.add(x.sig);out.push(one(x))});
  return out.join("")}
function alWhen(at){const d=new Date(at);if(isNaN(d))return "";const k=keyOf(d),t=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");return k===todayKey?t:alMD(k)+" "+t}
const alMD=k=>{const [,m,d]=String(k).split("-");return `${+m}/${+d}`};
function alDayLb(at){const d=new Date(at);if(isNaN(d))return "그 전";const k=keyOf(d),y=keyOf(new Date(Date.now()-864e5)),mon=keyOf(mondayOf(new Date()));return k===todayKey?"오늘":k===y?"어제":k>=mon?"이번 주":"그 전"}
function alertRender(){if(!AL.open)return;const box=$("alList");if(!box)return;
  const a=document.activeElement;if(a&&box.contains(a)&&a.matches("input,textarea"))return;   // 입력 중이면 다시 그리지 않음
  const C=alCollect(),{todo,info,kinds,off,offKinds}=C;if(!AL.tab)AL.tab="todo";
  if(AL.tab.startsWith("k:")&&!kinds.some(k=>"k:"+k.fn===AL.tab))AL.tab="todo";
  if(AL.tab==="off"&&!offKinds.length)AL.tab="info";
  const nav=(k,ic,lb,n,red,drag)=>`<button type="button" class="al-nv${AL.tab===k?" on":""}" data-altab="${esc(k)}" role="tab" aria-selected="${AL.tab===k}"${drag?` draggable="true" data-aldrag="${esc(drag)}"`:""}>${drag?'<span class="al-grip" aria-hidden="true">⋮⋮</span>':`<span class="al-ic" aria-hidden="true">${ic}</span>`}<span class="al-nl">${lb}</span>${n?`<b class="${red?"red":""}">${n}</b>`:""}</button>`;
  const side=`<nav class="al-side" role="tablist" aria-label="알림 나누기">${nav("todo","✅","해야 할 것",todo.length,1)}${nav("info","📥","알아 둘 것",info.length)}${nav("all","🕘","전체",todo.length+info.length)}
    ${kinds.length?`<div class="al-sep"></div><div class="al-sh">어디서 <span>끌어서 순서</span></div>${kinds.map(k=>nav("k:"+k.fn,"",k.label,k.n,0,k.fn)).join("")}`:""}
    ${offKinds.length?nav("off","🙈",`숨긴 묶음 ${offKinds.length}`,0):""}</nav>`;
  const bun=`<label class="al-bun" title="같은 사업 알림이 3건 넘으면 한 줄로 묶어요 (내 화면에서만)"><input type="checkbox" data-albun${alBundleOn()?" checked":""}> 같은 사업 묶기</label>`;
  let head="",body="";
  if(AL.tab==="todo"){head=`<div class="al-hd"><b>해야 할 것</b><span class="dim">눌러서 처리하면 사라져요</span><span class="spacer"></span>${bun}</div>`;body=todo.length?alRows(todo):`<div class="nempty">지금 해야 할 일이 없어요. 오늘도 좋은 흐름이에요.</div>`}
  else if(AL.tab==="all"){const L=alByTime([...todo,...info]);head=`<div class="al-hd"><b>전체</b><span class="dim">최근 것이 위</span><span class="spacer"></span>${bun}</div>`;
    const D=["오늘","어제","이번 주","그 전"];body=L.length?D.map(d=>{const S=L.filter(x=>alDayLb(x.at)===d);return S.length?`<div class="al-day">${d}</div>${alRows(S,{src:1})}`:""}).join(""):`<div class="nempty">새 알림이 없어요.</div>`}
  else if(AL.tab==="info"){head=`<div class="al-hd"><b>알아 둘 것</b><span class="dim">읽기만 하면 돼요</span><span class="spacer"></span>${bun}${info.length?`<button type="button" class="btn sm" data-alall="1">모두 확인</button>`:""}</div>`;
    body=info.length?alGroups(info).map(g=>{const op=AL.og.has(g.fn)||g.L.length<=2;
      return `<section class="al-g${op?" al-open":""}"><button type="button" class="al-gh" data-alg="${esc(g.fn)}" aria-expanded="${op}"><span class="al-gl">${g.label}</span><b>${g.L.length}</b>${op?"":`<span class="al-gp">${esc(g.L[0].txt.slice(0,60))}</span>`}<span class="al-gc" aria-hidden="true">${op?"▾":"▸"}</span></button>${op?`<div class="al-gb">${alRows(g.L)}</div>`:""}</section>`}).join(""):`<div class="nempty">새로 알아 둘 것이 없어요.</div>`}
  else if(AL.tab==="off"){head=`<div class="al-hd"><b>숨긴 묶음</b><span class="dim">알아 둘 것에서 빼 둔 묶음이에요. 해야 할 것은 숨겨도 늘 보여요</span></div>`;
    body=offKinds.map(g=>{const L=off.filter(x=>x.grp===g);return `<section class="al-g al-open"><div class="al-gh al-ghs"><span class="al-gl">${alGrpLb(g)}</span>${L.length?`<b>${L.length}</b>`:'<span class="dim">지금 알림 없음</span>'}<span class="spacer"></span><button type="button" class="btn sm" data-alon="${esc(g)}">다시 보이기</button></div>${L.length?`<div class="al-gb">${alRows(L)}</div>`:""}</section>`}).join("")}
  else{const g=AL.tab.slice(2),k=kinds.find(z=>z.fn===g),A=[...todo,...info].filter(x=>x.grp===g),subs=[...new Set(A.map(x=>x.sub))];
    if(AL.sub&&!subs.includes(AL.sub))AL.sub="";const f=x=>!AL.sub||x.sub===AL.sub,T=todo.filter(x=>x.grp===g&&f(x)),I=info.filter(x=>x.grp===g&&f(x));
    head=`<div class="al-hd"><b>${k.label}</b><span class="spacer"></span>${bun}${I.length>1?`<button type="button" class="btn sm" data-algok="${esc(g)}">모두 확인</button>`:""}${I.length?`<button type="button" class="btn sm ghost" data-aloff="${esc(g)}" title="알아 둘 것에서 이 묶음을 빼요 (해야 할 것은 그대로)">숨기기</button>`:""}</div>
      ${subs.length>1?`<div class="al-subs" role="group" aria-label="작은 칸">${["",...subs].map(s=>`<button type="button" class="al-sc${(AL.sub||"")===s?" on":""}" data-alsub="${esc(s)}">${s?esc(s)+` <b>${A.filter(x=>x.sub===s).length}</b>`:"모두"}</button>`).join("")}</div>`:""}`;
    body=(T.length?`<div class="al-sub">해야 할 것</div>${alRows(T)}`:"")+(I.length?`${T.length?'<div class="al-sub">알아 둘 것</div>':""}${alRows(alByTime(I))}`:"")}
  box.innerHTML=`<div class="al-wrap">${side}<div class="al-main">${head}<div class="al-body">${body}</div></div></div>`;return true}
document.addEventListener("click",e=>{if(!AL.open||!e.target.closest("#alertModal"))return;
  const tb=e.target.closest("[data-altab]");if(tb){AL.tab=tb.dataset.altab;AL.sub="";alertRender();const m=$("alList").querySelector(".al-main");if(m)m.scrollTop=0;return}
  const sc=e.target.closest("[data-alsub]");if(sc){AL.sub=sc.dataset.alsub;alertRender();return}
  const g=e.target.closest("[data-alg]");if(g){const k=g.dataset.alg;AL.og.has(k)?AL.og.delete(k):AL.og.add(k);alertRender();return}
  const all=e.target.closest("[data-alall]");if(all){alHidAdd((AL.cache||alCollect()).info.map(x=>x.sig));alertPaint();toast("알아 둘 것을 모두 확인했어요");return}
  const gk=e.target.closest("[data-algok]");if(gk){alHidAdd((AL.cache||alCollect()).info.filter(x=>x.grp===gk.dataset.algok).map(x=>x.sig));alertPaint();return}
  const of=e.target.closest("[data-aloff]");if(of){const g=of.dataset.aloff;alPut("offg",[...alOff(),g]);AL.tab="info";alertPaint();toast(`'${alGrpLb(g)}' 묶음을 숨겼어요. 왼쪽 아래 '숨긴 묶음'에서 다시 보이게 할 수 있어요`);return}
  const on=e.target.closest("[data-alon]");if(on){alPut("offg",[...alOff()].filter(x=>x!==on.dataset.alon));alertPaint();return}});
document.addEventListener("change",e=>{if(!e.target.matches||!e.target.matches("[data-albun]"))return;alPut("bundle",e.target.checked);alertRender()});
// 묶음 끌어서 순서 바꾸기 (내 화면에만)
(()=>{let src=null;const M=$("alertModal");if(!M)return;
  M.addEventListener("dragstart",e=>{const d=e.target.closest&&e.target.closest("[data-aldrag]");if(!d)return;src=d.dataset.aldrag;e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",src)}catch(_){}d.classList.add("drag")});
  M.addEventListener("dragover",e=>{if(!src)return;const d=e.target.closest&&e.target.closest("[data-aldrag]");M.querySelectorAll(".al-nv.dropb,.al-nv.dropa").forEach(x=>x.classList.remove("dropb","dropa"));if(!d||d.dataset.aldrag===src)return;e.preventDefault();const r=d.getBoundingClientRect();d.classList.add(e.clientY<r.top+r.height/2?"dropb":"dropa")});
  M.addEventListener("drop",e=>{if(!src)return;const d=e.target.closest&&e.target.closest("[data-aldrag]");if(!d||d.dataset.aldrag===src){src=null;return}e.preventDefault();
    const after=d.classList.contains("dropa"),L=((AL.cache||alCollect()).kinds||[]).map(k=>k.fn).filter(x=>x!==src);let i=L.indexOf(d.dataset.aldrag);if(after)i++;L.splice(i,0,src);
    const rest=alOrd().filter(x=>!L.includes(x));alPut("ordg",[...L,...rest]);src=null;alertRender()});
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
    ["p","왼쪽에서 **✅ 해야 할 것 · 📥 알아 둘 것 · 🕘 전체(최근 것이 위)**를 고르고, 그 아래 **어디서**(📋 rhy:se · 🤝 Co-work · 📐 사업관리 · 📝 회의록 · 🧾 ITS · 🏢 회사)로 나눠 볼 수 있습니다. 위쪽 **같은 사업 묶기**를 켜면 같은 사업 알림이 한 줄로 묶입니다(내 화면에서만)."],
    ["tip","알림 안의 단추(받음 · 보기 · 확인)로 바로 처리합니다. 📣 팀 공지 · 📢 전체 공지는 공지만 모아 봅니다. 오른쪽 아래 안내 창을 닫아도 알림 목록에는 남습니다."]]]}]});
wkFeat("alerts",{alertPaint,alertRender,alertClose,alertCount,alertTodoCount:()=>alCollect().todo.length});
