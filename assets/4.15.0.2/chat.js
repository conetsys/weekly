/* ============================================================
   💬 채팅 회의 화면 (v4.15.0 · 열 때 불러옴 — 늘 읽는 쪽은 feat-chat.js)
   왼쪽 = 내 채팅 회의 (진행 중 · 정리 기다림 · 끝남) · 가운데 = 대화 · 오른쪽 = 정보(기간 · 참석자 · 👁 함께 보는 사람 · 안건 · 정리)
   열린 방은 4초마다 새 말만 받음(wk_chat_poll). 휴대폰은 목록 ↔ 대화 한 장씩
   ============================================================ */
const CV={open:false,room:null,msgs:[],since:null,tab:"live",txt:"",draft:null,busy:false,err:"",info:false,poll:null,ment:null,edAg:null,load:false};
const cvR=()=>CV.room?chRoom(CV.room):null;
const cvNm=(r,e)=>((r&&r.names)||{})[e]||mtNmSafe(e);
const mtNmSafe=e=>{e=String(e||"").toLowerCase();const L=[].concat(st.people||[],(typeof SH!=="undefined"&&SH.dir)||[],(typeof OV!=="undefined"&&OV.people)||[]);const p=L.find(x=>String(x.email||"").toLowerCase()===e);return p?p.name:e.split("@")[0]};
const cvT=iso=>{const d=new Date(iso);return isNaN(d)?"":`${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`};
const cvDay=iso=>{const d=new Date(iso);return isNaN(d)?"":`${d.getMonth()+1}월 ${d.getDate()}일 (${"일월화수목금토"[d.getDay()]})`};
const CV_SEC="🔒 군사 보안 · 고객사 비밀(도면 번호, 사양, 단가 등)은 적지 마세요.";

async function openChatPage(id,pre){if(!st.me)return;CV.open=true;CV.err="";CV.info=false;
  let pg=$("chatPage");if(!pg){pg=document.createElement("section");pg.id="chatPage";pg.setAttribute("aria-label","채팅 회의");document.body.appendChild(pg);
    pg.addEventListener("click",cvClick);pg.addEventListener("input",cvInput);pg.addEventListener("keydown",cvKey);pg.addEventListener("change",cvChange)}
  pg.hidden=false;document.documentElement.classList.add("chat-on");
  if(!CH.loaded){pg.innerHTML=`<div class="ch-wrap"><div class="ch-empty">불러오는 중…</div></div>`;await F("chLoad")}
  if(pre){CV.room=null;cvStop();CV.draft=cvNewDraft(pre);cvRender();return}
  CV.draft=null;if(id)await chGo(id);else{CV.room=null;cvStop();cvRender()}}
function closeChatPage(){CV.open=false;cvStop();const pg=$("chatPage");if(pg)pg.hidden=true;document.documentElement.classList.remove("chat-on");F("chPaint");F("alertPaint")}
window.chPageRefresh=()=>{if(!CV.open)return;const a=document.activeElement;if(a&&a.closest&&a.closest("#chatPage")&&a.matches("input,textarea"))return cvList();cvRender()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&CV.open&&!document.querySelector(".ch-ask")&&$("alertModal").hidden){e.stopPropagation();if(CV.draft){CV.draft=null;cvRender()}else if(CV.room){chGo(null)}else closeChatPage()}},true);

// ── 방 들어가기 · 새 말 받기
async function chGo(id){cvStop();CV.draft=null;CV.room=id;CV.msgs=[];CV.since=null;CV.txt="";CV.ment=null;CV.edAg=null;CV.err="";
  if(!id){cvRender();return}
  CV.load=true;cvRender();
  try{const d=await api.chatLoad(id);if(d){CH.rooms=d.rooms||CH.rooms;CV.msgs=d.msgs||[];CV.since=d.now}}catch(e){CV.err=errText(e)}
  CV.load=false;const r=cvR();if(!r){CV.err=CV.err||"이 채팅 회의를 볼 수 없어요. (참석자 · 공유받은 사람만)";cvRender();return}
  chSeenSet(id,new Date().toISOString());cvRender();cvBottom(true);cvStart();F("chPaint");F("alertPaint")}
function cvStart(){cvStop();const r=cvR();if(!chLive(r))return;CV.poll=setInterval(cvTick,4000)}
function cvStop(){if(CV.poll){clearInterval(CV.poll);CV.poll=null}}
async function cvTick(){const id=CV.room;if(!id||!CV.open||document.visibilityState!=="visible"||CV.busyPoll)return;CV.busyPoll=true;
  try{const p=await api.chatPoll(id,CV.since);if(CV.room!==id)return;
    const i=CH.rooms.findIndex(x=>x.id===id);if(i>=0)CH.rooms[i]=p.room;CV.since=p.now;
    let ch=false;(p.msgs||[]).forEach(m=>{const k=CV.msgs.findIndex(x=>x.id===m.id);if(k>=0){if(JSON.stringify(CV.msgs[k])!==JSON.stringify(m)){CV.msgs[k]=m;ch=true}}else{CV.msgs.push(m);ch=true}});
    if(!chLive(p.room)){cvStop();await chGo(id);return}
    if(ch){const near=cvNear();cvMsgsPaint();if(near)cvBottom();chSeenSet(id,new Date().toISOString());F("chPaint")}
    cvHeadPaint()}catch(_){}finally{CV.busyPoll=false}}
const cvNear=()=>{const b=$("chMsgs");return !b||b.scrollHeight-b.scrollTop-b.clientHeight<120};
function cvBottom(now){const b=$("chMsgs");if(b)requestAnimationFrame(()=>{b.scrollTop=b.scrollHeight})}

// ── 새 채팅 회의 (주관자가 기간을 정함)
function cvNewDraft(pre){const seen=new Set([chMe()]),ppl=[];(pre.people||[]).forEach(x=>{const e=String(typeof x==="string"?x:x.email||"").toLowerCase();if(!e||seen.has(e))return;seen.add(e);ppl.push({email:e,name:(typeof x==="object"&&x.name)||mtNmSafe(e)})});
  return {title:pre.title||"",agenda:(pre.agenda&&pre.agenda.length?pre.agenda:[{id:"a1",text:""}]).map((a,i)=>({id:a.id||"a"+(i+1),text:a.text||"",ref:a.ref||null})),
    people:ppl,days:pre.days||2,project:pre.project||"",src:pre.src||{}}}
function cvDraftHtml(){const D=CV.draft,end=chWdEnd(new Date(),D.days);
  return `<div class="ch-form"><h2>💬 새 채팅 회의</h2>
    <p class="ch-lead">안건을 올리고 정한 기간 동안 채팅으로 회의해요. 끝나면 주관자(나)가 정리해서 회의록으로 보내고, 참석자는 To-do 를 내 업무로 가져가요.</p>
    ${D.src&&D.src.label?`<div class="ch-src">출발한 곳 <b>${esc(D.src.label)}</b> — 회의록이 확정되면 결과가 이곳에도 이어져요${D.src.kind==="sales"?"<br><small>📈 S&M 에서 연 회의라 S&M 을 볼 수 있는 사람(영업 조직 · 지정 인원 · 상위 조직장 · 대표이사)만 참석 · 공유할 수 있어요.</small>":""}</div>`:""}
    <label class="ch-f"><span>제목</span><input data-chd="title" value="${esc(D.title)}" maxlength="120" placeholder="예: 브래킷 공차 협의"></label>
    <div class="ch-f"><span>안건</span><div class="ch-ag">${D.agenda.map((a,i)=>`<div class="ch-agr"><b>${i+1}</b><input data-chag="${i}" value="${esc(a.text)}" maxlength="200" placeholder="안건 ${i+1}">${D.agenda.length>1?`<button type="button" class="ch-x" data-cha="agdel" data-i="${i}" aria-label="안건 빼기">✕</button>`:""}</div>`).join("")}
      <button type="button" class="btn sm ghost" data-cha="agadd">＋ 안건</button></div></div>
    <div class="ch-f"><span>참석자</span><div class="ch-pp"><span class="ch-chip me">${esc(st.me.name)} <em>주관자</em></span>${D.people.map((p,i)=>`<span class="ch-chip">${esc(p.name)}<button type="button" class="ch-x" data-cha="pdel" data-i="${i}" aria-label="${esc(p.name)} 빼기">✕</button></span>`).join("")}
      <button type="button" class="btn sm" data-cha="ppick">🏢 조직도에서 고르기</button></div></div>
    <div class="ch-f"><span>기간</span><div class="ch-days">${[1,2,3].map(n=>`<label class="ch-day${D.days===n?" on":""}"><input type="radio" name="chdays" data-chdays="${n}"${D.days===n?" checked":""}><b>${n} 근무일</b><small>${esc(chWhen(chWdEnd(new Date(),n).toISOString()))} 까지</small></label>`).join("")}</div>
      <small class="dim">주말은 세지 않아요. 기한이 지나면 입력이 막히고, 필요하면 한 번 1~2일 연장할 수 있어요.</small></div>
    <label class="ch-f"><span>사업 <em class="dim">(선택)</em></span><input data-chd="project" value="${esc(D.project)}" maxlength="120" placeholder="관련 사업 이름"></label>
    <p class="ch-sec">${CV_SEC} 첨부 파일은 올릴 수 없어요.</p>
    ${CV.err?`<p class="ch-err">${esc(CV.err)}</p>`:""}
    <div class="ch-ff"><button type="button" class="btn ghost" data-cha="dcancel">취소</button><span class="spacer"></span><button type="button" class="btn primary" data-cha="dopen"${CV.busy?" disabled":""}>${CV.busy?"여는 중…":`채팅 회의 열기 · ${esc(chWhen(end.toISOString()))} 마감`}</button></div></div>`}
async function cvDraftOpen(){const D=CV.draft;if(CV.busy)return;const ag=D.agenda.map(a=>Object.assign({},a,{text:a.text.trim()})).filter(a=>a.text);
  const bad=!D.title.trim()?"제목을 적어 주세요":!ag.length?"안건을 하나 이상 적어 주세요":!D.people.length?"참석자를 한 명 이상 골라 주세요":"";
  if(bad){CV.err=bad;cvRender();return}
  CV.busy=true;CV.err="";cvRender();
  try{const r=await api.chatOpen({title:D.title.trim(),agenda:ag,people:D.people.map(p=>p.email),days:D.days,project:D.project.trim(),src:D.src||{}});
    CH.rooms.unshift(r);CV.draft=null;const drop=D.people.filter(p=>!r.people.includes(p.email));if(drop.length)setTimeout(()=>toast(`📈 S&M 을 볼 수 없는 ${drop.map(p=>p.name).join(", ")} 님은 참석자에서 빠졌어요`),1600);
    F("wkPush",r.people,"meet","💬 채팅 회의 초대 — "+r.title,(ag[0]?ag[0].text:"")+" · "+chWhen(r.ends_at)+" 마감","chat:"+r.id);
    toast("💬 채팅 회의를 열었어요. 참석자에게 초대 알림이 가요");await chGo(r.id)}
  catch(e){CV.err=(e&&e.hint)||errText(e)}finally{CV.busy=false;if(CV.draft)cvRender()}}

// ── 그리기
function cvRender(){const pg=$("chatPage");if(!pg||!CV.open)return;const r=cvR();
  const path=CV.draft?[["새 채팅 회의"]]:r?[[r.title]]:[];
  pg.innerHTML=`<div class="ch-top">${wkHead({home:'data-cha="close"',ico:"💬",name:"채팅 회의",nameAt:'data-cha="list"',path})}<span class="spacer"></span>${CV.draft?"":`<button type="button" class="btn primary" data-cha="new">＋ 새 채팅 회의</button>`}</div>
    <div class="ch-grid${CV.room||CV.draft?" in":""}"><aside class="ch-list" id="chList"></aside><section class="ch-main" id="chMain"></section></div>`;
  cvList();const M=$("chMain");
  if(CV.draft){M.innerHTML=cvDraftHtml();const f=M.querySelector('[data-chd="title"]');if(f&&!CV.draft.title)f.focus();return}
  if(!CV.room){M.innerHTML=`<div class="ch-empty"><div class="ch-hero">💬</div><b>안건이 있고, 끝이 있는 회의</b><p>안건을 올리고 1~3 근무일 동안 채팅으로 의견을 모아요.<br>주관자가 정리하면 AI 가 요약 초안을 만들고, 회의록이 되어 참석자가 To-do 를 내 업무로 가져가요.</p><button type="button" class="btn primary" data-cha="new">＋ 새 채팅 회의</button></div>`;return}
  if(CV.load){M.innerHTML=`<div class="ch-empty">불러오는 중…</div>`;return}
  if(!r){M.innerHTML=`<div class="ch-empty"><b>${esc(CV.err||"채팅 회의를 찾지 못했어요")}</b><button type="button" class="btn" data-cha="list">목록으로</button></div>`;return}
  M.innerHTML=`<div class="ch-room${CV.info?" info":""}"><div class="ch-rhead" id="chHead"></div><div class="ch-rbody"><div class="ch-msgs" id="chMsgs"></div><aside class="ch-info" id="chInfo"></aside></div><div class="ch-in" id="chIn"></div></div>`;
  cvHeadPaint();cvMsgsPaint();cvInfoPaint();cvInPaint()}
function cvList(){const L=$("chList");if(!L)return;const R=CH.rooms;
  const G={live:R.filter(chLive),wait:R.filter(chWait),fin:R.filter(chFin)};
  const tabs=[["live","진행 중"],["wait","정리 기다림"],["fin","끝남"]];
  const item=r=>{const un=chLive(r)&&chUnread(r),mn=chLive(r)&&chMent(r),own=chOwner(r),vw=(r.viewers||[]).map(x=>String(x).toLowerCase()).includes(chMe());
    return `<button type="button" class="ch-it${CV.room===r.id?" on":""}${un?" un":""}" data-chroom="${esc(r.id)}"><span class="ch-itt"><b>${esc(r.title)}</b>${mn?'<i class="ch-at">@</i>':un?'<i class="ch-dot"></i>':""}</span>
      <span class="ch-its">${r.src&&r.src.label?`<em>${esc(r.src.label)}</em>`:""}${own?"주관":vw?"👁 보기만":"참석"} · ${chLive(r)?esc(chLeft(r)):r.status==="done"?"회의록 완성":r.status==="dropped"?"회의록 없이 끝남":own?"정리해 주세요":"정리 기다림"} · 💬 ${r.n_msgs||0}</span></button>`};
  const cur=G[CV.tab]||[];
  L.innerHTML=`<div class="ch-tabs" role="tablist">${tabs.map(([k,n])=>`<button type="button" class="tab${CV.tab===k?" active":""}" role="tab" aria-selected="${CV.tab===k}" data-chtab="${k}">${n}${G[k].length?` <b class="mp-n">${G[k].length}</b>`:""}</button>`).join("")}</div>
    <div class="ch-its-l">${cur.length?cur.map(item).join(""):`<p class="dim ch-none">${CV.tab==="live"?"진행 중인 채팅 회의가 없어요":CV.tab==="wait"?"정리를 기다리는 채팅 회의가 없어요":"끝난 채팅 회의가 없어요"}</p>`}</div>`}
function cvStatus(r){if(chLive(r))return `<span class="ch-pill live">진행 중 · ${esc(chLeft(r))}</span>`;
  if(r.status==="done")return `<span class="ch-pill done">회의록 완성</span>`;if(r.status==="dropped")return `<span class="ch-pill off">회의록 없이 끝남</span>`;
  return `<span class="ch-pill wait">기한 지남 · 입력 막힘</span>`}
function cvHeadPaint(){const H=$("chHead"),r=cvR();if(!H||!r)return;
  H.innerHTML=`<button type="button" class="ch-back" data-cha="list" aria-label="목록으로">‹</button><div class="ch-rt"><b>${esc(r.title)}</b><span class="dim">주관 ${esc(r.owner_name||"")} · 참석 ${r.people.length}명${(r.viewers||[]).length?` · 👁 ${r.viewers.length}`:""} · ${esc(chWhen(r.ends_at))} 마감</span></div>
    ${r.src&&r.src.label?`<button type="button" class="ch-srcb" data-cha="src" title="출발한 곳으로">${esc(r.src.label)}</button>`:""}${cvStatus(r)}<button type="button" class="btn sm ghost ch-infob" data-cha="info" aria-expanded="${CV.info}">ⓘ 정보</button>`}
function cvBody(t,r){let h=esc(t);(r.people||[]).forEach(e=>{const n=cvNm(r,e);if(n)h=h.split("@"+esc(n)).join(`<span class="ch-men${e===chMe()?" me":""}">@${esc(n)}</span>`)});return h.replace(/\n/g,"<br>")}
function cvMsgsPaint(){const B=$("chMsgs"),r=cvR();if(!B||!r)return;const me=chMe(),live=chLive(r);let lastDay="",lastBy="",lastAt=0;
  const ag=`<div class="ch-agc"><b>안건</b><ol>${(r.agenda||[]).map(a=>`<li>${esc(a.text)}</li>`).join("")}</ol></div>`;
  const rows=CV.msgs.map(m=>{const day=cvDay(m.at),t=new Date(m.at).getTime(),mine=m.by_email===me,cont=m.by_email===lastBy&&t-lastAt<5*60000&&day===lastDay;
    let s="";if(day!==lastDay)s+=`<div class="ch-dayl"><span>${esc(day)}</span></div>`;lastDay=day;lastBy=m.by_email;lastAt=t;
    const del=!!m.del_at;
    return s+`<div class="ch-m${mine?" me":""}${cont?" cont":""}${del?" del":""}" data-mid="${esc(m.id)}">${!mine&&!cont?`<div class="ch-mn">${esc(m.by_name||cvNm(r,m.by_email))}</div>`:""}
      <div class="ch-mb"><div class="ch-bub">${del?`<s>${cvBody(m.body,r)}</s>`:cvBody(m.body,r)}</div><span class="ch-mt">${esc(cvT(m.at))}${del?" · 지움":""}${mine&&live?(del?` <button type="button" class="ch-lk" data-chundel="${esc(m.id)}">되살리기</button>`:` <button type="button" class="ch-lk" data-chdel="${esc(m.id)}">지우기</button>`):""}</span></div></div>`}).join("");
  B.innerHTML=ag+(rows||`<div class="ch-first dim">${live?"첫 의견을 남겨 보세요. @이름 으로 사람을 부를 수 있어요.":"대화가 없어요."}</div>`)}
function cvInfoPaint(){const I=$("chInfo"),r=cvR();if(!I||!r)return;const own=chOwner(r),fin=chFin(r),live=chLive(r),wait=chWait(r),vw=r.viewers||[];
  const chip=(e,x)=>`<span class="ch-chip${e===String(r.owner_email).toLowerCase()?" me":""}">${esc(cvNm(r,e))}${e===String(r.owner_email).toLowerCase()?" <em>주관자</em>":""}${x?`<button type="button" class="ch-x" data-cha="${x}" data-e="${esc(e)}" aria-label="빼기">✕</button>`:""}</span>`;
  const act=own?(live?`<div class="ch-box"><b>정리</b><p class="dim">의견이 다 모였으면 기한 전에 닫고 정리할 수 있어요.</p><button type="button" class="btn primary" data-cha="sum">✨ 닫고 정리하기</button></div>`
      :wait?`<div class="ch-box hl"><b>기한이 지났어요 — 어떻게 할까요?</b><p class="dim">대화 원문은 그대로 보관돼요.</p>
        <button type="button" class="btn primary" data-cha="sum">✨ AI 로 요약해서 회의록 만들기</button><button type="button" class="btn" data-cha="manual">✍ 요약 없이 회의록 쓰기</button><button type="button" class="btn ghost" data-cha="drop">회의록 없이 끝내기</button></div>`
      :r.status==="done"&&r.meet_id?`<div class="ch-box"><b>회의록이 나왔어요</b><button type="button" class="btn" data-cha="meet">📝 회의록 보기</button></div>`:"")
    :(wait?`<div class="ch-box"><p class="dim">주관자가 정리하고 있어요. 회의록이 나오면 알려 드려요.</p></div>`:r.status==="done"&&r.meet_id?`<div class="ch-box"><button type="button" class="btn" data-cha="meet">📝 회의록 보기</button></div>`:"");
  const ext=own&&!fin&&!r.ext_days?`<div class="ch-ext"><span class="dim">연장 (한 번만)</span><button type="button" class="btn sm" data-cha="ext" data-n="1">＋1 근무일</button><button type="button" class="btn sm" data-cha="ext" data-n="2">＋2 근무일</button></div>`:r.ext_days?`<div class="dim">연장함 · ${r.ext_days} 근무일</div>`:"";
  const agEd=CV.edAg!=null;
  I.innerHTML=`${act}
    <div class="ch-is"><h4>기간</h4><div>${esc(chWhen(r.starts_at||r.created_at))} ~ <b>${esc(chWhen(r.ends_at))}</b></div><div class="dim">${live?esc(chLeft(r)):"입력이 막혔어요"} · ${r.days} 근무일</div>${ext}</div>
    <div class="ch-is"><h4>참석자 ${r.people.length}</h4><div class="ch-pp">${r.people.map(e=>chip(e,own&&!fin&&e!==String(r.owner_email).toLowerCase()?"rmp":"")).join("")}${own&&!fin?`<button type="button" class="btn sm ghost" data-cha="addp">＋ 참석자</button>`:""}</div></div>
    <div class="ch-is"><h4>👁 함께 보는 사람</h4><div class="ch-pp">${vw.length?vw.map(e=>chip(e)).join(""):`<span class="dim">없음 — 참석자만 봐요</span>`}</div>
      ${own&&!fin?`<button type="button" class="btn sm" data-cha="share">상급자에게 보기만 공유</button>`:""}<small class="dim">공유받은 사람은 대화와 회의록을 보기만 해요.</small></div>
    <div class="ch-is"><h4>안건${own&&!fin&&!agEd?` <button type="button" class="ch-lk" data-cha="agedit">고치기</button>`:""}</h4>
      ${agEd?`<textarea data-chagt="1" rows="4" placeholder="한 줄에 안건 하나">${esc(CV.edAg)}</textarea><div class="ch-ff"><button type="button" class="btn sm ghost" data-cha="agcancel">취소</button><button type="button" class="btn sm primary" data-cha="agsave">저장</button></div>`
        :`<ol class="ch-agl">${(r.agenda||[]).map(a=>`<li>${esc(a.text)}</li>`).join("")}</ol>`}</div>
    ${r.project?`<div class="ch-is"><h4>사업</h4><div>${esc(r.project)}</div></div>`:""}
    ${own&&live?`<div class="ch-is"><button type="button" class="ch-lk" data-cha="close-now">지금 닫기 (입력 막기)</button></div>`:""}`}
function cvInPaint(){const N=$("chIn"),r=cvR();if(!N||!r)return;const me=chMe();
  if(!chLive(r)){N.innerHTML=`<div class="ch-closed">${chFin(r)?"끝난 채팅 회의예요. 대화 원문은 보관돼요.":"기한이 지나 입력이 막혔어요."+(chOwner(r)&&!r.ext_days?" 필요하면 오른쪽 정보에서 연장할 수 있어요.":"")}</div>`;return}
  if(!r.people.map(x=>String(x).toLowerCase()).includes(me)){N.innerHTML=`<div class="ch-closed">👁 보기만 공유받았어요. 말을 남기려면 주관자에게 참석자로 넣어 달라고 해 주세요.</div>`;return}
  N.innerHTML=`<div class="ch-ment" id="chMent" hidden></div><p class="ch-sec">${CV_SEC}</p><div class="ch-inr"><textarea id="chTxt" rows="1" maxlength="2000" placeholder="의견을 적어 주세요 (Enter 보내기 · Shift+Enter 줄바꿈 · @이름 으로 부르기)">${esc(CV.txt)}</textarea><button type="button" class="btn primary" data-cha="send"${CV.busy?" disabled":""}>보내기</button></div>`;cvGrow()}
function cvGrow(){const t=$("chTxt");if(!t)return;t.style.height="auto";t.style.height=Math.min(160,t.scrollHeight)+"px"}

// ── @언급 고르기
function cvMentPaint(){const box=$("chMent"),t=$("chTxt"),r=cvR();if(!box||!t||!r)return;const v=t.value.slice(0,t.selectionStart),m=v.match(/@([^\s@]{0,10})$/);
  if(!m){box.hidden=true;CV.ment=null;return}const q=m[1],L=r.people.filter(e=>e!==chMe()).map(e=>({e,n:cvNm(r,e)})).filter(x=>!q||x.n.includes(q)).slice(0,6);
  if(!L.length){box.hidden=true;CV.ment=null;return}CV.ment={q,L,i:Math.min((CV.ment&&CV.ment.i)||0,L.length-1)};
  box.innerHTML=L.map((x,i)=>`<button type="button" class="ch-mi${i===CV.ment.i?" on":""}" data-chment="${esc(x.n)}">@${esc(x.n)}</button>`).join("");box.hidden=false}
function cvMentPick(n){const t=$("chTxt");if(!t)return;const a=t.selectionStart,v=t.value,b=v.slice(0,a).replace(/@([^\s@]{0,10})$/,"@"+n+" ");t.value=b+v.slice(a);CV.txt=t.value;t.focus();t.selectionStart=t.selectionEnd=b.length;$("chMent").hidden=true;CV.ment=null;cvGrow()}
async function cvSend(){const r=cvR(),t=$("chTxt");if(!r||!t||CV.busy)return;const body=t.value.trim();if(!body)return;
  const ment=r.people.filter(e=>e!==chMe()&&body.includes("@"+cvNm(r,e)));
  CV.busy=true;try{const m=await api.chatSend(r.id,body,ment);CV.msgs.push(m);CV.txt="";t.value="";cvGrow();r.last_at=m.at;r.last_by=m.by_email;r.n_msgs=(r.n_msgs||0)+1;
    if(ment.length)F("wkPush",ment,"cmt","💬 "+st.me.name+" 님이 나를 언급했어요 — "+r.title,body,"chat:"+r.id);
    chSeenSet(r.id,new Date().toISOString());cvMsgsPaint();cvBottom()}
  catch(e){toast((e&&e.hint)||errText(e));if(/closed/.test((e&&e.message)||""))await chGo(r.id)}finally{CV.busy=false;const b=document.querySelector('[data-cha="send"]');if(b)b.disabled=false;const tt=$("chTxt");if(tt)tt.focus()}}

// ── 묻기 창 (이 화면 전용)
function cvAsk(title,html,btns){return new Promise(res=>{const w=document.createElement("div");w.className="ch-ask";
  w.innerHTML=`<div class="ch-asks" data-v=""></div><div class="ch-askb" role="dialog" aria-modal="true"><h3>${title}</h3><div class="ch-askc">${html}</div><div class="ch-ff">${btns.map(([v,l,c])=>`<button type="button" class="btn ${c||""}" data-v="${v}">${l}</button>`).join("")}</div></div>`;
  document.body.appendChild(w);const done=v=>{const sel=[...w.querySelectorAll("[data-chk]:checked")].map(x=>x.value);w.remove();res({v,sel})};
  w.addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(b)done(b.dataset.v)});const f=w.querySelector(".btn.primary");if(f)f.focus()})}

// ── 정리: AI 요약 → 회의록 쓰기 화면 (주관자가 고쳐서 저장하면 확정)
async function cvSum(ai){const r=cvR();if(!r||!chOwner(r))return;
  if(chLive(r)){const a=await cvAsk("채팅을 닫고 정리할까요?","<p>닫으면 더 이상 말할 수 없어요. 대화 원문은 보관돼요.</p>",[["","취소","ghost"],["ok","닫고 정리하기","primary"]]);if(a.v!=="ok")return;
    try{const x=await api.chatClose(r.id);cvPut(x)}catch(e){toast((e&&e.hint)||errText(e));return}}
  let S=null;
  if(ai!==false){const a=await cvAsk("AI 요약","<p>요약을 위해 <b>대화 내용이 외부 AI(Claude)로 전송</b>됩니다.<br>군사 보안 · 고객사 비밀이 대화에 없는지 확인해 주세요.</p><p class='dim'>요약은 초안이에요. 다음 화면(회의록 쓰기)에서 고친 뒤 저장해야 확정돼요.</p>",
      [["","취소","ghost"],["no","요약 없이 쓰기",""],["ok","요약 만들기","primary"]]);if(!a.v)return;
    if(a.v==="ok"){toast("✨ 요약을 만들고 있어요…");try{S=await api.chatSum(r.id)}catch(e){toast((e&&e.hint)||(e&&e.message)||errText(e));const b=await cvAsk("요약을 만들지 못했어요","<p>요약 없이 회의록을 직접 쓸까요?</p>",[["","취소","ghost"],["ok","직접 쓰기","primary"]]);if(b.v!=="ok")return}}}
  const rr=cvR()||r;await cvToMeet(rr,S)}
async function cvToMeet(r,S){const ag=(r.agenda||[]).map((a,i)=>`${i+1}. ${a.text}`).join("\n");
  const disc=S?[S.summary,...(S.agenda||[]).map(a=>`■ ${a.title}\n${a.result}`)].filter(Boolean).join("\n\n"):"";
  const dec=S?[...(S.decisions||[]).map(x=>"- "+x),...((S.open||[]).length?["","[남은 문제]",...S.open.map(x=>"- "+x)]:[])].join("\n").trim():"";
  const tasks=S?(S.todos||[]).map(t=>({id:"t"+newId(),owner_email:t.who||"",owner_name:t.who?cvNm(r,t.who):"",task:t.task,party:"",start:"",due:t.due||""})):[];
  const src=r.src||{},res0=S&&(S.agenda||[])[0];
  try{await wkPart("meet")}catch(_){return}
  closeChatPage();
  await window.meetDraftOpen({title:r.title,body:{agenda:ag,discussion:disc,decisions:dec,project:r.project||"",chat:{id:r.id,title:r.title,ai:!!S}},attendees:r.people,tasks,
    share:{units:[],teams:[],people:r.viewers||[]},chat:r.id,its:src.kind==="its"&&src.id?{iid:src.id,aid:src.aid||"",body:res0?("💬 채팅 회의 결과: "+res0.result).slice(0,1900):""}:null});
  toast(S?"✨ AI 요약 초안이에요. 고친 뒤 저장하면 회의록이 확정돼요":"✍ 회의록을 쓴 뒤 저장하면 채팅 회의가 끝나요")}
function cvPut(x){const i=CH.rooms.findIndex(r=>r.id===x.id);if(i>=0)CH.rooms[i]=x;else CH.rooms.unshift(x)}
async function cvDo(fn,ok){if(CV.busy)return;CV.busy=true;try{const x=await fn();if(x&&x.id)cvPut(x);if(ok)toast(ok)}catch(e){toast((e&&e.hint)||errText(e))}finally{CV.busy=false}}

// ── 상급자에게 보기만 공유
async function cvShare(){const r=cvR();if(!r)return;let C=[];try{C=await api.chatShareCands(r.id)}catch(e){toast((e&&e.hint)||errText(e));return}
  const have=new Set((r.viewers||[]).map(x=>String(x).toLowerCase()));
  const a=await cvAsk("👁 상급자에게 보기만 공유",`<p class="dim">참석자들의 팀장 · 상위 조직장 · 대표이사 가운데서 골라요. 공유받은 사람은 대화와 회의록을 <b>보기만</b> 하고, 참석자 모두에게 '함께 보는 사람'으로 보여요.</p>
    <div class="ch-cands">${C.length?C.map(c=>`<label class="chk"><input type="checkbox" data-chk="1" value="${esc(c.email)}"${have.has(c.email)?" checked":""}> <b>${esc(c.name)}</b> <span class="dim">${esc(c.title||"")} ${esc(c.team_id?teamName(c.team_id):"")}</span></label>`).join(""):`<p class="dim">고를 수 있는 상급자가 없어요.</p>`}</div>`,
    [["","취소","ghost"],["ok","저장","primary"]]);if(a.v!=="ok")return;
  const nw=a.sel.filter(e=>!have.has(e));
  await cvDo(()=>api.chatShare(r.id,a.sel),a.sel.length?"👁 보기만 공유했어요":"공유를 풀었어요");
  if(nw.length)F("wkPush",nw,"meet","👁 채팅 회의를 보기만 공유받았어요 — "+r.title,"주관 "+st.me.name,"chat:"+r.id);cvRender()}

// ── 이벤트
async function cvClick(e){const t=e.target;
  const tb=t.closest("[data-chtab]");if(tb){CV.tab=tb.dataset.chtab;cvList();return}
  const rm=t.closest("[data-chroom]");if(rm){chGo(rm.dataset.chroom);return}
  const mi=t.closest("[data-chment]");if(mi){cvMentPick(mi.dataset.chment);return}
  const dl=t.closest("[data-chdel],[data-chundel]");if(dl){const id=dl.dataset.chdel||dl.dataset.chundel,re=!!dl.dataset.chundel;
    try{await api.chatDel(id,re);const m=CV.msgs.find(x=>x.id===id);if(m){m.del_at=re?null:new Date().toISOString();m.del_by=re?null:chMe()}cvMsgsPaint()}catch(x){toast((x&&x.hint)||errText(x))}return}
  const b=t.closest("[data-cha]");if(!b)return;const a=b.dataset.cha,r=cvR();
  if(a==="close"){closeChatPage();return}
  if(a==="list"){if(CV.draft){CV.draft=null}chGo(null);return}
  if(a==="new"){CV.room=null;cvStop();CV.err="";CV.draft=cvNewDraft({});cvRender();return}
  if(a==="info"){CV.info=!CV.info;const R=document.querySelector(".ch-room");if(R)R.classList.toggle("info",CV.info);b.setAttribute("aria-expanded",CV.info);return}
  if(a==="src"&&r&&r.src){const s=r.src;if(s.kind==="its"&&s.id){closeChatPage();F("itsOpen",s.id)}else if(s.kind==="proj"&&s.id){closeChatPage();F("pjOpen",s.id,s.aid||undefined)}else if(s.kind==="sales"&&s.id){closeChatPage();F("salesOpen",null,s.id)}return}
  if(a==="send"){cvSend();return}
  // 새 채팅 회의 쓰기
  const D=CV.draft;
  if(D){if(a==="agadd"){D.agenda.push({id:"a"+(D.agenda.length+1)+Date.now().toString(36).slice(-3),text:""});cvRender();const L=document.querySelectorAll("[data-chag]");if(L.length)L[L.length-1].focus();return}
    if(a==="agdel"){D.agenda.splice(+b.dataset.i,1);cvRender();return}
    if(a==="pdel"){D.people.splice(+b.dataset.i,1);cvRender();return}
    if(a==="ppick"){const x=await F("orgPick",{max:20,have:D.people,title:"채팅 회의 참석자"});if(x){D.people=x.map(p=>({email:String(p.email).toLowerCase(),name:p.name}));cvRender()}return}
    if(a==="dcancel"){CV.draft=null;CV.err="";cvRender();return}
    if(a==="dopen"){cvDraftOpen();return}}
  if(!r)return;
  if(a==="sum"){cvSum(true);return}
  if(a==="manual"){cvSum(false);return}
  if(a==="meet"){closeChatPage();F("meetOpen",r.meet_id);return}
  if(a==="drop"){const x=await cvAsk("회의록 없이 끝낼까요?","<p>회의록은 만들지 않고 채팅 회의를 끝내요. 대화 원문은 그대로 보관돼서 나중에도 볼 수 있어요.</p>",[["","취소","ghost"],["ok","회의록 없이 끝내기","primary"]]);if(x.v!=="ok")return;
    await cvDo(()=>api.chatFinish(r.id,"drop"),"채팅 회의를 끝냈어요 (회의록 없음)");cvRender();F("chPaint");F("alertPaint");return}
  if(a==="ext"){const n=+b.dataset.n;const x=await cvAsk(`${n} 근무일 연장할까요?`,`<p>연장은 <b>한 번만</b> 할 수 있어요. ${esc(chWhen(chWdEnd(new Date(Math.max(Date.now(),new Date(r.ends_at).getTime())),n).toISOString()))} 까지 다시 말할 수 있어요.</p>`,[["","취소","ghost"],["ok","연장하기","primary"]]);if(x.v!=="ok")return;
    await cvDo(()=>api.chatExtend(r.id,n),"⏱ 연장했어요");await chGo(r.id);return}
  if(a==="close-now"){const x=await cvAsk("지금 닫을까요?","<p>입력이 막혀요. 정리는 나중에 해도 돼요.</p>",[["","취소","ghost"],["ok","닫기","primary"]]);if(x.v!=="ok")return;await cvDo(()=>api.chatClose(r.id),"입력을 막았어요");await chGo(r.id);return}
  if(a==="share"){cvShare();return}
  if(a==="addp"){const x=await F("orgPick",{max:20,have:r.people.filter(e=>e!==chMe()).map(e=>({email:e,name:cvNm(r,e)})),title:"참석자 고치기"});if(!x)return;
    const old=new Set(r.people),ppl=x.map(p=>String(p.email).toLowerCase());await cvDo(()=>api.chatSet(r.id,{people:ppl}),"참석자를 고쳤어요");
    const nw=ppl.filter(e=>!old.has(e));if(nw.length)F("wkPush",nw,"meet","💬 채팅 회의 초대 — "+r.title,chWhen(r.ends_at)+" 마감","chat:"+r.id);cvRender();return}
  if(a==="rmp"){const e2=b.dataset.e;await cvDo(()=>api.chatSet(r.id,{people:r.people.filter(x=>x!==e2)}),"참석자에서 뺐어요");cvRender();return}
  if(a==="agedit"){CV.edAg=(r.agenda||[]).map(x=>x.text).join("\n");cvInfoPaint();return}
  if(a==="agcancel"){CV.edAg=null;cvInfoPaint();return}
  if(a==="agsave"){const L=String(CV.edAg||"").split("\n").map(s=>s.trim()).filter(Boolean);if(!L.length){toast("안건을 하나 이상 적어 주세요");return}
    await cvDo(()=>api.chatSet(r.id,{agenda:L.map((s,i)=>{const o=(r.agenda||[])[i];return Object.assign({},o||{id:"a"+(i+1)},{text:s})})}),"안건을 고쳤어요");CV.edAg=null;cvRender();return}}
function cvInput(e){const t=e.target;
  if(t.id==="chTxt"){CV.txt=t.value;cvGrow();cvMentPaint();return}
  if(t.dataset.chagt){CV.edAg=t.value;return}
  const D=CV.draft;if(!D)return;
  if(t.dataset.chd){D[t.dataset.chd]=t.value;return}
  if(t.dataset.chag!=null){D.agenda[+t.dataset.chag].text=t.value}}
function cvChange(e){const t=e.target;if(t.dataset.chdays&&CV.draft){CV.draft.days=+t.dataset.chdays;cvRender()}}
function cvKey(e){const t=e.target;if(t.id!=="chTxt")return;
  if(CV.ment&&!$("chMent").hidden){if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();CV.ment.i=(CV.ment.i+(e.key==="ArrowDown"?1:-1)+CV.ment.L.length)%CV.ment.L.length;cvMentPaint();return}
    if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();cvMentPick(CV.ment.L[CV.ment.i].n);return}if(e.key==="Escape"){e.stopPropagation();$("chMent").hidden=true;CV.ment=null;return}}
  if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();cvSend()}}
