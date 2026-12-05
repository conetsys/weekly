/* rhy:se Weekly Plan — 🧾 ITS (Issue Tracking Sheet) · 연결 부분 (feat-its.js, v4.3.0)
   ITS 화면 자체(its.js · its.css)는 🧾 ITS 를 누를 때만 불러옴 (wkPart). 이 파일은 작게:
   · 관리자가 회사 기능에서 켜면(wk_company.modules.its) 보고서 · 회의록 옆에 🧾 ITS 단추
   · 이슈 · Action · 진행 기록 · 가져감 불러오기 (3분마다) → 🔔 알림 · '🧾 나에게 온 Action' 한 줄
   · Action → rhy:se 가져가기 (업무 창을 미리 채워 열고, 저장하면 가져감 기록 · 🧾 꼬리표). 가져간 뒤엔 서로 따라가지 않음
   · 회의록(meet.js)이 부르는 것: itsAgendaList · itsMeetSync · itsPullAct
   이 파일이 고장 나도 업무 화면 · 회의록은 그대로 */
// 이슈의 사업 = 시트에 연결된 사업 (11/28: 사업 연결은 시트에서만)
const itsProjOf=i=>{const t=i&&i.topic_id&&(ITS.topics||[]).find(x=>x.id===i.topic_id);return (t&&t.project_id)||(i&&i.project_id)||null};
const ITS={topics:[],list:[],acts:[],logs:[],pulls:[],loaded:false,busy:false,off:false,tried:false,carry:null,just:null};
// 11/28: 🧪 실험실에서 각자 켜고 끔 (회사가 ⚙ 회사 기능에서 끄지 않았을 때) · 서버 표가 없으면(SQL 31 전) 숨김
const itsOn=()=>!!st.me&&!st.me.is_admin&&!(typeof CO!=="undefined"&&CO&&CO.modules&&CO.modules.its===false)&&!!F("labOn","its")&&!ITS.off;
const itsMe=()=>st.me?String(st.me.email).toLowerCase():"";
const itsNo=i=>"ITS-"+String((i&&i.no)||0).padStart(3,"0");   // 묶음 번호 (화면엔 거의 안 씀)
const itsRowNo=a=>"No."+((a&&a.no)||"-");                         // 줄 번호 — 엑셀 NO 처럼 1, 2, 3…
const itsRowOf=id=>ITS.acts.find(a=>a.id===id);
const itsI=id=>ITS.list.find(i=>i.id===id);
const itsActsOf=id=>ITS.acts.filter(a=>a.its_id===id).sort((a,b)=>(a.sort||0)-(b.sort||0));
const itsLogsOf=id=>ITS.logs.filter(l=>l.its_id===id).sort((a,b)=>String(a.at).localeCompare(String(b.at)));
const itsMyPull=a=>ITS.pulls.find(p=>p.act_id===a.id&&String(p.email).toLowerCase()===itsMe());
const itsMyTeam=t=>!!st.me&&(st.me.team_id===t||st.me.extra_team===t);
const itsLeadOf=t=>!!st.me&&st.me.role==="leader"&&itsMyTeam(t);
// 줄 상태: 진행 · 조치 완료(Action by) · 종료(요청자). 묶음: 모든 줄이 종료면 종료
const ITS_ST={doing:"진행",done:"조치 완료",closed:"종료"};
function itsState(i){if(i.status==="closed")return {k:"closed",t:"종료"};const A=itsActsOf(i.id).filter(a=>a.status!=="closed");
  if(A.length&&A.every(a=>a.status==="done"))return {k:"alldone",t:"조치 완료"};
  if(itsLogsOf(i.id).some(l=>l.kind==="note"))return {k:"answer",t:"답변 있음"};return {k:"open",t:"진행"}}
const itsSeenK=()=>"wk-its-seen-"+itsMe();
function itsSeenGet(){try{return JSON.parse(localStorage.getItem(itsSeenK())||"{}")}catch(_){return {}}}
function itsSeenSet(fn){const s=itsSeenGet();fn(s);try{localStorage.setItem(itsSeenK(),JSON.stringify(s))}catch(_){}}
// 이 이슈를 열어 봤음 → 알림에서 빠짐 (사람 사이 알림은 한 번)
function itsSeen(i){if(!i)return;itsSeenSet(s=>{itsActsOf(i.id).forEach(a=>{s["a:"+a.id]=1;s["u:"+a.id]=1;if(a.done_at)s["c:"+a.id]=a.done_at})});F("alertPaint")}
async function itsLoad(){if(!itsOn()||ITS.busy||ITS.off)return;ITS.busy=true;ITS.tried=true;
  try{const L=await api.itsList();if(L===null){ITS.off=true;return}ITS.list=L;const ids=L.map(i=>i.id);
    [ITS.acts,ITS.logs,ITS.pulls,ITS.topics]=await Promise.all([api.itsActs(ids),api.itsLogs(ids),api.itsPulls(),api.itsTopics?api.itsTopics().catch(()=>[]):[]]);ITS.loaded=true}
  catch(_){}finally{ITS.busy=false}
  itsPaint();F("alertPaint");if(window.itsPageRefresh)try{itsPageRefresh()}catch(_){}if(window.meetPageRefresh)try{meetPageRefresh()}catch(_){}}
// 나에게 온 Action 중 아직 안 끝났고 안 가져온 것
function itsMine(){const me=itsMe(),out=[];for(const a of ITS.acts){if(String(a.owner_email||"").toLowerCase()!==me||a.status!=="doing"||itsMyPull(a))continue;const i=itsI(a.its_id);if(i&&i.status==="open")out.push({i,a})}return out}
function itsPaint(){if(!st.me)return;const on=itsOn();if(on&&!ITS.tried&&!ITS.busy)setTimeout(itsLoad,0);   // 관리자가 방금 켰을 때
  let b=$("itsBtn");
  if(!b&&on){const ref=$("meetBtn")||$("reportBtn");if(ref){b=document.createElement("button");b.className="btn";b.id="itsBtn";b.type="button";b.textContent="🧾 ITS";b.title="ITS (Issue Tracking Sheet) — 부서끼리 이어지는 이슈 장부";b.onclick=()=>itsOpen();ref.insertAdjacentElement("afterend",b)}}
  if(b)b.hidden=!on;
  const T=on?itsMine():[],m=document.querySelector("main.wrap"),f=m&&m.querySelector(".filters");let bar=$("itsBar");
  if(!T.length||!f){if(bar)bar.remove();return}
  if(!bar){bar=document.createElement("div");bar.id="itsBar";bar.className="mtbar itsbar";f.insertAdjacentElement("beforebegin",bar)}
  const k=T.map(x=>x.a.id).join(",");if(bar.dataset.k===k)return;bar.dataset.k=k;
  bar.innerHTML=`<span class="mt-ic">🧾</span><b>ITS에서 나에게 온 이슈 ${T.length}건</b><span class="mt-sub">${esc(T.slice(0,2).map(x=>x.a.task).join(" · "))}${T.length>2?` 외 ${T.length-2}건`:""}</span><button type="button" class="btn sm" data-itsgo="#mine">보기</button>`}
function itsOpen(id,tab,row){if(!itsOn()){toast("🧾 ITS 가 꺼져 있어요. 관리자에게 요청하세요");return Promise.resolve()}
  F("useMark","its");return wkPart("its").then(()=>openItsPage(id,tab,row)).catch(()=>{})}
document.addEventListener("click",e=>{const g=e.target.closest&&e.target.closest(".its-go[data-itsgo]");if(!g)return;e.stopPropagation();e.preventDefault();itsGo(g.dataset.itsgo)},true);
document.addEventListener("keydown",e=>{if(e.key!=="Enter")return;const g=e.target.closest&&e.target.closest(".its-go[data-itsgo]");if(!g)return;e.stopPropagation();e.preventDefault();itsGo(g.dataset.itsgo)},true);
function itsGo(v){F("alertClose");const sd=$("sumDrawer");if(sd&&!sd.hidden&&typeof closeAll==="function")try{closeAll()}catch(_){}
  if(v.startsWith("#"))itsOpen(null,v.slice(1));else{const [id,row]=v.split("#");itsOpen(id,null,row||null)}}
document.addEventListener("click",e=>{const g=e.target.closest&&e.target.closest("[data-itsgo]");if(!g)return;const v=g.dataset.itsgo;F("alertClose");{const sd=$("sumDrawer");if(sd&&!sd.hidden&&typeof closeAll==="function")try{closeAll()}catch(_){}}
  if(v.startsWith("#"))itsOpen(null,v.slice(1));else{const [id,row]=v.split("#");itsOpen(id,null,row)}});
// 🔔 알림: 나에게 온 이슈(Action by) · 우리 팀에 Action by 없는 이슈(팀장) · 조치 완료됐으니 확인 후 종료(요청자) — 이슈를 열어 보면 빠짐
function itsNews(){if(!itsOn()||!ITS.loaded)return [];const me=itsMe(),sn=itsSeenGet(),out=[];
  for(const a of ITS.acts){const i=itsI(a.its_id);if(!i||a.status==="closed"||a.created_by==="excel")continue;   // 엑셀에서 옮긴 줄은 알림 안 함 (한꺼번에 울리지 않게)
    const mineA=String(a.author_email||"").toLowerCase()===me;   // 알림은 쓴 사람에게만 (요청부서는 시트 '우리 팀 관련'에서 봄 — 조르지 않기)
    if(String(a.owner_email||"").toLowerCase()===me&&a.status==="doing"&&!sn["a:"+a.id]&&!mineA)out.push({i,a,k:"mine",at:a.updated_at||a.created_at,txt:`<b>나에게 온 이슈</b> · ${esc(itsRowNo(a))} ${esc(a.task)}`});
    else if(!a.owner_email&&itsLeadOf(a.team_id)&&!sn["u:"+a.id])out.push({i,a,k:"team",at:a.created_at,txt:`<b>우리 팀에 온 이슈 · Action by 정하기</b> · ${esc(itsRowNo(a))} ${esc(a.task)}`});
    if(mineA&&a.status==="done"&&sn["c:"+a.id]!==a.done_at)out.push({i,a,k:"close",at:a.done_at,txt:`<b>조치 완료 · 확인 후 종료해 주세요</b> · ${esc(itsRowNo(a))} ${esc(a.task)}`})}
  return out.sort((a,b)=>String(b.at||"").localeCompare(String(a.at||"")))}
function itsAlertCount(){return itsNews().length}
function itsAlertsHtml(){return itsNews().map(x=>`<div class="walr k-share"><span class="wlv">🧾</span><button type="button" class="wtx" data-itsgo="${esc(x.i.id)}#${esc(x.a.id)}">${x.txt}<span class="wsub">${esc(fmtDT(x.at))}</span></button><span class="wact"><button type="button" class="btn sm" data-itsgo="${esc(x.i.id)}#${esc(x.a.id)}">보기</button></span></div>`).join("")}
/* ---------- Action → rhy:se (본인이 · 한 번) ---------- */
function itsPullAct(aid){const a=ITS.acts.find(x=>x.id===aid),i=a&&itsI(a.its_id);if(!a||!i)return;
  if(String(a.owner_email||"").toLowerCase()!==itsMe()){toast("Action by 만 rhy:se 로 가져갈 수 있어요");return}
  if(itsMyPull(a)){toast("이미 rhy:se 로 가져간 이슈예요");return}
  if(!canAddHere()){toast("내 팀 화면에서 가져올 수 있어요 (위쪽 팀 고르기에서 내 팀)");return}
  if(window.closeItsPage)try{closeItsPage()}catch(_){}
  if(typeof closeMeetPage==="function"&&document.documentElement.classList.contains("meet-on"))try{closeMeetPage()}catch(_){}
  ITS.carry={from_its:{iid:i.id,aid:a.id,no:itsRowNo(a),title:a.task},_t:{task:a.task,start:a.start||"",due:a.due||""}};
  openDrawer(null,st.me.name);
  {let sn=false;const cw=setInterval(()=>{if(!$("drawer").hidden)sn=true;else if(sn){clearInterval(cw);setTimeout(()=>{ITS.carry=null},100)}},300)}
  // 누르면 다 채워 둠: 할일 · 시작(오늘) → 종료(Target date) · 고객사 · 사업(연결된 사업관리 → 지난번 이 묶음에서 고른 사업) · 구분(지난번 고른 것) · 메모
  const ls=k=>{try{return localStorage.getItem(k)||""}catch(_){return ""}};
  const pid=itsProjOf(i),pj=pid&&typeof PJ!=="undefined"?(PJ.list||[]).find(p=>p.id===pid):null;
  const proj=(pj&&pj.data&&pj.data.name)||ls("wk-its-pj-"+i.id),cat=ls("wk-its-cat-"+itsMe());
  setTimeout(()=>{const filled=[],fl=id=>{const x=$(id);if(x)filled.push(x)};
    const sel=(id,v,nid)=>{const x=$(id);if(!x||!v)return false;if([...x.options].some(o=>o.value===v)){x.value=v;x.dispatchEvent(new Event("change",{bubbles:true}));fl(id);return true}
      if(nid&&[...x.options].some(o=>o.value==="__new")){x.value="__new";x.dispatchEvent(new Event("change",{bubbles:true}));const n=$(nid);if(n){n.hidden=false;n.value=v;fl(nid)}return true}return false};
    if(i.customer)sel("f-customer",i.customer,"f-customer-new");
    if(proj){$("f-project").value=proj;$("f-project").dispatchEvent(new Event("change",{bubbles:true}));fl("f-project")}
    if(cat&&catsList().includes(cat))sel("f-cat",cat);
    $("w-task").value=a.task;fl("w-task");
    let d=a.due||"";if(!d)d=keyOf(addDays(parseKey(CUR),4));if(d<todayKey)d=todayKey;let s=a.start||todayKey;if(s>d)s=d;if(s<CUR&&d>=CUR)s=todayKey>d?d:todayKey;
    if($("w-start")){$("w-start").value=s;fl("w-start")}$("w-due").value=d;fl("w-due");try{d3Hint("w")}catch(_){}
    document.querySelectorAll('input[name="w-status"]').forEach(r=>r.checked=r.value==="진행");
    const mm=$("w-memo");if(mm&&!mm.value){mm.value=`🧾 ITS ${itsRowNo(a)} · 요청 ${teamName(a.req_team)||""}${a.author_name?" "+a.author_name:""}`.trim();fl("w-memo")}
    filled.forEach(x=>{const f=x.closest(".f,.d3,label,fieldset")||x;f.classList.remove("its-fill");void f.offsetWidth;f.classList.add("its-fill");setTimeout(()=>f.classList.remove("its-fill"),2400)});
    const need=!$("f-project").value.trim()?"f-project":"";
    if(need){const n=$(need);try{n.focus();n.scrollIntoView({block:"center"})}catch(_){}}
    toast(`🧾 ${itsRowNo(a)} 내용을 채워 뒀어요 (할일 · ${d.slice(5).replace("-","/")} 까지${i.customer?" · 고객사":""}${proj?" · 사업":""})${need?". 사업만 골라 주고 저장하세요":". 확인하고 저장하세요"}`)},250)}
function itsBodyExtra(){const c=ITS.carry;ITS.carry=null;if(!c)return null;ITS.just=c;return {from_its:Object.assign({},c.from_its)}}
async function itsAfterSave(id,body){const c=ITS.just;ITS.just=null;if(!c||!body||!body.from_its)return;
  try{if(body.project)localStorage.setItem("wk-its-pj-"+c.from_its.iid,body.project);if(body.category)localStorage.setItem("wk-its-cat-"+itsMe(),body.category)}catch(_){}
  try{await api.itsPull(c.from_its.aid,id);ITS.pulls=ITS.pulls.filter(p=>!(p.act_id===c.from_its.aid&&String(p.email).toLowerCase()===itsMe())).concat([{act_id:c.from_its.aid,email:itsMe(),item_id:id,at:new Date().toISOString()}]);itsPaint();if(window.meetPageRefresh)meetPageRefresh()}catch(_){}}
function itsTag(it){const f=it&&it.from_its;return f?`<span class="pmtag its-go" role="link" tabindex="0" data-itsgo="${esc(f.iid)}#${esc(f.aid||"")}" title="ITS 에서 가져온 이슈 · ${esc(f.no||"")} ${esc(f.title||"")} — 누르면 ITS 의 그 줄로 가요">🧾</span>`:""}
// 업무 요약 창: ITS 에서 가져온 업무면 그 줄로 바로 가는 칸
function itsSumHtml(it){const f=it&&it.from_its;if(!f||!itsOn())return "";const a=ITS.acts.find(x=>x.id===f.aid),S=a?`<span class="ip-chip s-${a.status}">${ITS_ST[a.status]||""}</span>`:"";
  return `<div class="its-sum"><span class="its-sum-t">🧾 ITS <b>${esc(f.no||"")}</b> ${esc(f.title||"")} ${S}</span><button type="button" class="btn sm primary" data-itsgo="${esc(f.iid)}#${esc(f.aid||"")}">ITS 에서 보기 →</button></div>`}
function itsEditOpen(it){let n=$("itsFromNote");const f=(it&&it.from_its)||(ITS.carry&&ITS.carry.from_its);
  if(!f){if(n)n.remove();return}
  if(!n){n=document.createElement("div");n.id="itsFromNote";n.className="pm-from";const fm=$("form");fm.insertBefore(n,fm.firstChild)}
  n.innerHTML=`🧾 ITS <b>${esc(f.no||"")}</b> ${esc(f.title||"")} 에서 ${it?"가져온":"가져오는"} 업무예요. 가져온 뒤엔 ITS 와 따로 움직여요.${it?` <button type="button" class="btn sm ghost" data-itsgo="${esc(f.iid)}#${esc(f.aid||"")}">ITS 에 답변 적기</button>`:""}`}
/* ---------- 회의록(meet.js)에서 부르는 것 ---------- */
// 안건으로 가져올 수 있는 열린 이슈 (내가 볼 수 있는 것, 최근 바뀐 순)
function itsAgendaList(){if(!itsOn())return [];return ITS.list.filter(i=>i.status==="open").sort((a,b)=>String(b.last_at).localeCompare(String(a.last_at)))}
async function itsMeetSync(mid,p){if(!itsOn())return;const n=(p.notes||[]).length+(p.issues||[]).length+(p.acts||[]).length;if(!n)return;await api.itsMeetSync(mid,p);ITS.busy=false;await itsLoad()}
// 줄의 이어짐: 처음 줄부터 이 줄까지 · 이 줄에서 이어진 줄들
function itsChain(id){const up=[];let a=itsRowOf(id),k=0;while(a&&k++<50){up.unshift(a.id);a=a.parent_id?itsRowOf(a.parent_id):null}
  const down=[],walk=p=>{ITS.acts.filter(x=>x.parent_id===p).forEach(x=>{down.push(x.id);walk(x.id)})};walk(id);return new Set([...up,...down])}
setTimeout(()=>{if(st.me)itsLoad()},4500);
setInterval(()=>{if(st.me&&document.visibilityState==="visible")itsLoad()},180000);
wkFeat("its",{itsProjOf,itsSumHtml,itsChain,itsOn,itsPaint,itsLoad,itsOpen,itsAlertCount,itsAlertsHtml,itsPullAct,itsBodyExtra,itsAfterSave,itsTag,itsEditOpen,itsSeen,itsAgendaList,itsMeetSync,itsState,itsProjChip:pid=>{if(!itsOn()||!ITS.loaded)return "";const n=ITS.list.filter(i=>itsProjOf(i)===pid&&i.status==="open").length;return n?`<button type="button" class="btn sm ghost" data-itsgo="#proj:${esc(pid)}" title="이 사업에 연결된 열린 ITS 이슈">🧾 열린 이슈 ${n}건</button>`:""}});
