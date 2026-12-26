/* ============================================================
   💬 채팅 회의 — 늘 읽는 쪽 (v4.15.0, 12/26 사용자 결정 · SQL 54-chat-meet · 화면은 chat.js/css)
   · 안건을 올리고 며칠 채팅으로 회의 → 주관자가 [정리하기] → AI 요약 → 회의록으로 → 참석자가 To-do 를 내 업무로 가져감
   · 누구나 엶(연 사람 = 주관자) · 기간 1~3 근무일(주말 빼고) · 기한 지나면 입력 막힘 · 연장은 주관자가 한 번 1~2 근무일
   · 보는 사람 = 참석자만 + 주관자가 채팅 창에서 상급자에게 '보기만' 공유
   · 멈춘 뒤 회의록으로 보낼지 / 없이 끝낼지 = 주관자. 대화 원문은 영구 보관
   · 첨부 없음 · 푸시는 초대 · @언급 · 회의록 완성 때만
   · 이 파일: CH 상태 · 목록 받기 · 💬 단추 · 🔔 알림 · ITS / 사업관리에서 [💬 채팅 회의] · 회의록과 잇기
   ============================================================ */
const CH={rooms:[],loaded:false,off:false,busy:false,at:0};
const chMe=()=>String(st.me&&st.me.email||"").toLowerCase();
const chOn=()=>!!F("meetOn")&&!CH.off;
const chatOn=()=>chOn()&&!!st.me&&!st.me.is_admin;
const chSeenK=()=>"wk-ch-seen-"+chMe();
function chSeen(){try{return JSON.parse(localStorage.getItem(chSeenK())||"{}")||{}}catch(_){return {}}}
function chSeenSet(id,at){const s=chSeen();s[id]=at||new Date().toISOString();try{localStorage.setItem(chSeenK(),JSON.stringify(s))}catch(_){}}
const chLive=r=>!!r&&r.status==="open"&&new Date(r.ends_at)>new Date();
const chFin=r=>!!r&&(r.status==="done"||r.status==="dropped");
const chWait=r=>!!r&&!chFin(r)&&!chLive(r);                      // 기한 지남 · 주관자 결정 기다림
const chOwner=r=>!!r&&String(r.owner_email).toLowerCase()===chMe();
const chUnread=r=>{const s=chSeen()[r.id];return !!r.last_at&&String(r.last_by||"").toLowerCase()!==chMe()&&(!s||r.last_at>s)};
const chMent=r=>{const s=chSeen()[r.id];return !!r.my_mention_at&&(!s||r.my_mention_at>s)};
const chRoom=id=>CH.rooms.find(r=>r.id===id)||null;
// n 근무일 뒤 (토 · 일 건너뜀) — 서버 wk_chat_wd_end 와 같은 셈
function chWdEnd(from,n){const t=new Date(from);let i=0;while(i<n){t.setDate(t.getDate()+1);const w=t.getDay();if(w!==0&&w!==6)i++}return t}
function chLeft(r){const ms=new Date(r.ends_at)-Date.now();if(ms<=0)return "";const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000);
  return h>=24?`${Math.floor(h/24)}일 ${h%24}시간 남음`:h?`${h}시간 ${m}분 남음`:`${m}분 남음`}
const chWhen=iso=>{const d=new Date(iso);if(isNaN(d))return "";return `${d.getMonth()+1}/${d.getDate()}(${"일월화수목금토"[d.getDay()]}) ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`};

async function chLoad(){if(!st.me||st.me.is_admin||!F("meetOn"))return;if(CH.busy)return;CH.busy=true;
  try{const d=await api.chatLoad();if(d===null){CH.off=true}else{CH.rooms=d.rooms||[];CH.loaded=true;CH.at=Date.now()}}catch(_){}
  finally{CH.busy=false}chPaint();F("alertPaint");if(window.chPageRefresh)try{chPageRefresh()}catch(_){}}
// 💬 단추 (회의록 단추 옆 — 위쪽 메뉴 '협업' · ▦ 바로가기 · 휴대폰 '나' 가 이 단추를 누름)
function chPaint(){if(!st.me)return;let b=$("chatBtn");const on=chOn()&&!st.me.is_admin;
  if(!b&&on){const ref=$("meetBtn")||$("reportBtn");if(ref){b=document.createElement("button");b.className="btn";b.id="chatBtn";b.type="button";b.title="💬 채팅 회의 — 안건을 올리고 채팅으로 회의, 정리하면 회의록으로";
      b.innerHTML='💬 채팅 회의<b class="aln" hidden></b>';b.onclick=()=>chatOpen();ref.insertAdjacentElement("afterend",b)}}
  if(!b)return;b.hidden=!on;const n=CH.rooms.filter(r=>(chLive(r)&&(chUnread(r)||chMent(r)))||(chWait(r)&&chOwner(r))).length,c=b.querySelector(".aln");if(c){c.hidden=!n;c.textContent=n}}
function chatOpen(id){return wkPart("chat").then(()=>openChatPage(id||null)).catch(e=>toast(errText(e)))}
function chatNew(pre){if(!chOn()){toast("💬 채팅 회의를 아직 쓸 수 없어요");return Promise.resolve()}return wkPart("chat").then(()=>openChatPage(null,pre||{})).catch(e=>toast(errText(e)))}
// 🔔 알림: 해야 할 것 = 나를 @언급 · (주관자) 기한 지나 정리 기다림 / 알아 둘 것 = 새로 초대 · 보기만 공유받음
function chatAlertsHtml(){if(!chOn()||!CH.loaded)return "";const me=chMe(),sn=chSeen(),out=[];
  for(const r of CH.rooms){const t=esc(r.title),own=chOwner(r),vw=(r.viewers||[]).map(x=>String(x).toLowerCase()).includes(me);
    if(chWait(r)&&own)out.push(`<div class="walr k-share" data-al="todo" data-at="${esc(r.ends_at)}"><span class="wlv">💬</span><button type="button" class="wtx" data-chgo="${esc(r.id)}">채팅 회의 <b>${t}</b> 기한이 지났어요 — 회의록으로 보낼지 정해 주세요<span class="wsub">${r.n_msgs||0}개 대화 · ${esc(chWhen(r.ends_at))} 마감</span></button><span class="wact"><button type="button" class="btn sm primary" data-chgo="${esc(r.id)}">정리하기</button></span></div>`);
    else if(chLive(r)&&chMent(r))out.push(`<div class="walr k-share" data-al="todo" data-at="${esc(r.my_mention_at)}"><span class="wlv">💬</span><button type="button" class="wtx" data-chgo="${esc(r.id)}">채팅 회의 <b>${t}</b> 에서 나를 언급했어요<span class="wsub">${esc(chLeft(r))}</span></button><span class="wact"><button type="button" class="btn sm" data-chgo="${esc(r.id)}">보기</button></span></div>`);
    else if(!sn[r.id]&&!own&&!chFin(r))out.push(`<div class="walr k-share" data-at="${esc(r.created_at)}"><span class="wlv">${vw?"👁":"💬"}</span><button type="button" class="wtx" data-chgo="${esc(r.id)}">${vw?"채팅 회의를 보기만 공유받았어요":"채팅 회의에 초대됐어요"} — <b>${t}</b><span class="wsub">주관 ${esc(r.owner_name||"")} · ${chLive(r)?esc(chLeft(r)):"기한 지남"}</span></button></div>`)}
  return out.join("")}
// 출발한 곳에서 [💬 채팅 회의] — ITS 줄 · 📐 사업
function chItsPre(iid,aid){const i=(typeof ITS!=="undefined"?ITS.list:[]).find(x=>x.id===iid),a=(typeof ITS!=="undefined"?ITS.acts:[]).find(x=>x.id===aid);if(!i)return null;
  const task=(a&&a.task)||i.title,no=(a&&a.no)||i.no;
  return {title:String(i.title||task).slice(0,110),agenda:[{id:"a1",text:task,ref:{kind:"its",iid,aid:aid||""}}],people:[a&&a.owner_email?{email:a.owner_email,name:a.owner_name}:null,{email:i.author_email,name:i.author_name}].filter(x=>x&&x.email),
    project:"",src:{kind:"its",id:iid,aid:aid||"",label:"🧾 ITS "+(no?"#"+no:"")}}}
function chProjPre(pid){const p=typeof pjProj==="function"?pjProj(pid):null;if(!p)return null;const d=p.data||{};
  return {title:(d.name||"사업")+" 협의",agenda:[{id:"a1",text:""}],people:[p.owner_email].filter(Boolean).map(e=>({email:e,name:typeof pjName==="function"?pjName(e):""})),project:d.name||"",src:{kind:"proj",id:pid,label:"📐 "+(d.name||"사업")}}}
function chTaskPre(pid,tid){const p=typeof pjProj==="function"?pjProj(pid):null;if(!p)return null;const d=p.data||{};let t=null,ph=null;
  (d.phases||[]).forEach(x=>(x.tasks||[]).forEach(y=>{if(y.id===tid){t=y;ph=x}}));if(!t)return null;
  const nm=e=>typeof pjName==="function"?pjName(e):"";const ppl=[t.owner_email,p.owner_email].filter(Boolean).map(e=>({email:e,name:nm(e)}));
  return {title:`${d.name||"사업"} · ${t.name}`.slice(0,110),agenda:[{id:"a1",text:t.name+(t.due?` (완료일 ${t.due})`:""),ref:{kind:"proj",pid,tid}}],people:ppl,project:d.name||"",
    src:{kind:"proj",id:pid,aid:tid,label:"📐 "+(ph&&ph.name?ph.name.split(/[ /]/)[0]+" · ":"")+t.name}}}
function chSalesPre(oid,lid){const D=typeof smD==="function"?smD():null,o=D&&(D.opps||[]).find(x=>x.id===oid);if(!o)return null;const d=o.data||{};
  const l=[].concat(d.logs||[],d.acts||[]).find(x=>x.id===lid)||{},txt=String(l.text||l.body||l.memo||"").slice(0,180);
  const ppl=[[l.who,l.who_name],[l.by,l.name],[o.owner_email,o.owner_name]].filter(x=>x[0]).map(([e,n])=>({email:e,name:n||""}));
  return {title:(o.name||"사업")+" 협의",agenda:[{id:"a1",text:txt||(o.name||"사업"),ref:{kind:"sales",oid,lid}}],people:ppl,project:o.name||"",src:{kind:"sales",id:oid,aid:lid,label:"📈 "+(o.name||"S&M")}}}
const chFrom=(k,id)=>CH.rooms.filter(r=>r.src&&r.src.kind===k&&(r.src.id===id||r.src.aid===id)&&!chFin(r));
function chatProjBtn(pid){if(!chOn())return "";const L=chFrom("proj",pid);
  return `<button type="button" class="btn sm ghost ch-from" data-chnew-proj="${esc(pid)}" title="이 사업으로 채팅 회의 열기">💬 채팅 회의${L.length?` <b class="ch-n">${L.length}</b>`:""}</button>`}
// 줄마다 [채팅 회의] — 코멘트(💬)와 헷갈리지 않게 글자 단추, 진행 중이면 초록 '채팅 회의 중'
const chRowBtn=(L,attr,title)=>L.length?`<button type="button" class="ch-rb on" data-chgo="${esc(L[0].id)}" title="진행 중인 채팅 회의 열기">채팅 회의 중</button>`
  :`<button type="button" class="ch-rb" ${attr} title="${esc(title)}">채팅 회의</button>`;
function chatItsBtn(iid,aid){if(!chOn())return "";return chRowBtn(chFrom("its",aid||iid),`data-chnew-its="${esc(iid)}|${esc(aid||"")}"`,"이 이슈로 채팅 회의 열기 — 정리하면 회의록 · 이 줄의 기록으로")}
function chatProjTaskBtn(pid,tid){if(!chOn())return "";return chRowBtn(chFrom("proj",tid),`data-chnew-task="${esc(pid)}|${esc(tid)}"`,"이 공정으로 채팅 회의 열기 — 정리하면 회의록으로")}
function chatSalesBtn(oid,lid){if(!chOn())return "";return chRowBtn(chFrom("sales",lid),`data-chnew-sales="${esc(oid)}|${esc(lid)}"`,"이 경과로 채팅 회의 열기 — S&M 을 볼 수 있는 사람만 참석")}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-chgo],[data-chnew-its],[data-chnew-proj],[data-chnew-task],[data-chnew-sales]");if(!t)return;
  e.preventDefault();F("alertClose");
  if(t.dataset.chgo){const go=()=>chatOpen(t.dataset.chgo);if(WKF.tnSwitch&&!document.documentElement.classList.contains("chat-on"))F("tnSwitch",go,false,"team");else go();return}
  if(t.dataset.chnewIts){const [iid,aid]=t.dataset.chnewIts.split("|");const p=chItsPre(iid,aid);if(p)chatNew(p);return}
  if(t.dataset.chnewProj){const p=chProjPre(t.dataset.chnewProj);if(p)chatNew(p);return}
  if(t.dataset.chnewTask){const [pid,tid]=t.dataset.chnewTask.split("|");const p=chTaskPre(pid,tid);if(p)chatNew(p);return}
  if(t.dataset.chnewSales){const [oid,lid]=t.dataset.chnewSales.split("|");const p=chSalesPre(oid,lid);if(p)chatNew(p)}});
// 회의록을 저장하면 (meet.js mpSave 가 부름): 채팅 회의 끝내기 + 참석자에게 한 번 알림
async function chatAfterMeet(cid,m){try{const r=await api.chatFinish(cid,"meet",m.id);const i=CH.rooms.findIndex(x=>x.id===cid);if(i>=0)CH.rooms[i]=r;
    const tk=new Set((m.tasks||[]).map(t=>String(t.owner_email||"").toLowerCase()));F("wkPush",(r.people||[]).concat(r.viewers||[]).filter(e=>!tk.has(String(e).toLowerCase())),"meet","📝 채팅 회의 회의록이 나왔어요 — "+(r.title||""),"To-do 를 확인하고 내 업무로 가져오세요","meet:"+m.id);
    toast("💬 채팅 회의를 회의록으로 정리했어요. 참석자에게 알림이 한 번 가요");chPaint();F("alertPaint")}catch(x){toast("회의록은 저장했지만 채팅 회의를 끝내지 못했어요: "+((x&&x.hint)||errText(x)))}}
// 시작 · 새로 받기 (3분마다 · 화면이 보일 때만 — 열린 채팅 창은 chat.js 가 몇 초마다 따로)
function chBoot(){if(!st.me||!st.loaded){setTimeout(chBoot,800);return}setTimeout(chLoad,1800);
  setInterval(()=>{if(document.visibilityState==="visible"&&Date.now()-CH.at>170000)chLoad()},30000)}
chBoot();
wkFeat("chat",{chatOn,chatAlertsHtml,chatOpen,chatNew,chatProjBtn,chatItsBtn,chatProjTaskBtn,chatSalesBtn,chatAfterMeet,chLoad,chPaint});
