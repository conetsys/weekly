/* rhy:se Weekly Plan — 🧾 ITS 화면 (its.js, v4.3.0 · 🧾 ITS 를 누를 때만 불러옴)
   엑셀 ISSUE TRACKING SHEET 처럼 한 줄 = 이슈 사항: NO · 일자 · 요청부서 · 이슈 사항 · Action by · 답변 · Target date · 완료일자 · 완료여부 (가로 스크롤 OK)
   · 답변에서 새 문제가 나오면 그 줄의 [↳ 이어서] → 바로 아래에 이어진 줄 (연결선). NO 를 누르면 처음부터 지금까지 이어진 줄만 강조
   · 두 단계: Action by 가 답하고 '조치 완료'(완료일자) → 요청한 쪽(쓴 사람 · 요청부서)이 '종료'
   · 시트(공정 회의 · 사업별) ▸ 이슈 줄 — 공유 · 사업 연결은 시트에서만 (11/28 덜어 내기, '묶음'은 화면에 안 보임)
   · 이슈 사항(글)을 누르면 오른쪽에 처음부터 이어진 흐름 전체(줄마다 답변 이력)
   데이터는 feat-its.js 의 ITS 를 같이 씀. 권한은 서버가 확인 */
const IP={topic:null,done:null,sort:null,blank:{task:"",team_id:"",owner_email:"",due:"",req_team:""},drag:null,own:null,open:false,tab:"open",q:"",view:null,focus:null,edit:null,draft:null,erow:null,ans:null,ansBody:"",ansDone:false,exp:new Set(),dir:null,units:null,busy:false};
const ipMe=()=>String(st.me.email).toLowerCase();
const ipD=v=>{if(!v)return "";const s=String(v);const k=/^\d{4}-\d\d-\d\d$/.test(s)?s:keyOf(new Date(s));return `${+k.slice(5,7)}/${+k.slice(8,10)}`};
const ipDay=l=>l.meet_date||keyOf(new Date(l.at));
const ipName=e=>{e=String(e||"").toLowerCase();const p=(IP.dir||[]).find(x=>x.email===e);return p?p.name:e.split("@")[0]};
const ipTeamPeople=t=>(IP.dir||[]).filter(p=>p.team_id===t).sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));
const ipShort=n=>String(n||"").replace(/팀$/,"");
const ipMyTeam=()=>st.me.team_id||st.me.extra_team||"";
/* ---------- 시트 (공정 회의 · 부서별 사업 …) — 이슈를 담는 엑셀 시트 탭 같은 것. 고른 시트는 내 화면에 기억 ---------- */
const ipTopics=()=>(ITS.topics||[]).filter(t=>!t.archived);
const ipTopicOf=id=>(ITS.topics||[]).find(t=>t.id===id);
// IP.topic: "" = 시트 목록 · "*" = 모든 이슈 · "-" = 시트 없는 이슈 · id = 그 시트 (11/28: ITS 를 열면 목록부터)
function ipTopicGet(){if(IP.topic===null)IP.topic="";
  if(IP.topic&&IP.topic!=="-"&&IP.topic!=="*"&&!(ITS.topics||[]).some(t=>t.id===IP.topic))IP.topic="";return IP.topic}
function ipTopicSet(v){IP.topic=v;try{localStorage.setItem("wk-its-topic-"+ipMe(),v)}catch(_){}}
function ipInTopic(i,tp){tp=tp===undefined?ipTopicGet():tp;if(!tp||tp==="*")return true;const t=i.topic_id&&ipTopicOf(i.topic_id);return tp==="-"?!(t&&!t.archived):i.topic_id===tp}
const ipCurTopic=()=>{const t=ipTopicGet();return t&&t!=="-"&&t!=="*"?t:""};
/* ---------- 시트 목록 (ITS 첫 화면 · 사업관리 목록처럼) ---------- */
function ipSheetStat(L){const A=L.flatMap(i=>itsActsOf(i.id));return {n:A.length,open:A.filter(a=>a.status!=="closed").length,done:A.filter(a=>a.status==="done").length,late:A.filter(ipLate).length,cl:A.filter(a=>a.status==="closed").length,last:L.reduce((m,i)=>String(i.last_at||i.updated_at||"")>m?String(i.last_at||i.updated_at||""):m,"")}}
function ipListHtml(){const q=String(IP.tq||"").trim().toLowerCase(),lt=IP.ltab||"open",All=ITS.topics||[];
  const rowsOf=t=>ITS.list.filter(i=>i.topic_id===t.id),match=t=>!q||[t.name,t.body,teamName(t.team_id),t.author_name].join(" ").toLowerCase().includes(q);
  const cnt=k=>All.filter(t=>k==="all"||(k==="arch"?t.archived:!t.archived)).length;
  const T=All.filter(t=>(lt==="all"||(lt==="arch"?t.archived:!t.archived))&&match(t)).map(t=>({t,S:ipSheetStat(rowsOf(t))})).sort((a,b)=>(b.S.last||b.t.updated_at||"").localeCompare(a.S.last||a.t.updated_at||""));
  const un=ITS.list.filter(i=>!(i.topic_id&&ipTopicOf(i.topic_id))),US=ipSheetStat(un);
  const pjName=id=>{const p=id&&typeof PJ!=="undefined"?(PJ.list||[]).find(x=>x.id===id):null;return p?p.data.name:id?"📐 연결됨":""};
  const tr=(key,name,sub,team,pj,who,day,S,cls)=>`<tr class="ip-lr${cls?" "+cls:""}" data-iptopic="${esc(key)}" tabindex="0"><td class="l-nm"><b>${name}</b>${sub?`<span class="dim">${sub}</span>`:""}</td><td>${esc(team||"-")}</td><td>${esc(pj||"-")}</td><td>${esc(who||"-")}</td><td class="mono">${esc(day||"-")}</td>
    <td class="l-pr"><span class="ip-bar2"><i style="width:${S.n?Math.round(S.cl/S.n*100):0}%"></i></span><span class="mono">${S.cl}/${S.n}</span></td><td class="l-n">${S.open||"-"}</td><td class="l-n">${S.done?`<span class="l-dn">${S.done}</span>`:"-"}</td><td class="l-n">${S.late?`<span class="l-late">${S.late}</span>`:"-"}</td><td class="mono">${S.last?S.last.slice(0,10):"-"}</td></tr>`;
  return `<div class="ip-lhd"><div class="seg ip-lt" role="tablist">${[["open","진행 중"],["arch","보관"],["all","전체"]].map(([k,l])=>`<button type="button" role="tab" data-ipltab="${k}" aria-selected="${lt===k}" class="${lt===k?"on":""}">${l} <b>${cnt(k)}</b></button>`).join("")}</div>
      <input type="search" class="ip-q" data-iptq="1" placeholder="시트 이름 · 주관 부서 · 만든 사람으로 찾기" value="${esc(IP.tq||"")}"><span class="spacer"></span><button type="button" class="btn ghost" data-iptopic="*">모든 이슈 한꺼번에 보기</button><button type="button" class="btn primary" data-ipa="topicnew">+ 새 시트</button></div>
    <div class="ip-lwrap"><table class="ip-ltbl"><thead><tr><th>시트</th><th>주관 부서</th><th>사업</th><th>만든 사람</th><th>만든 날</th><th>진행 <span class="dim">(종료/전체)</span></th><th class="l-n">열린 줄</th><th class="l-n" title="Action by 가 조치 완료 — 요청한 쪽 확인 기다림">조치 완료</th><th class="l-n" title="Target date 가 지난 진행 줄">지남</th><th>최근 변경</th></tr></thead>
    <tbody>${T.map(({t,S})=>tr(t.id,`${t.project_id?"📐":"📋"} ${esc(t.name)}`,esc(t.body||""),teamName(t.team_id),pjName(t.project_id),t.author_name,String(t.created_at||"").slice(0,10),S,t.archived?"arch":"")).join("")}
      ${lt!=="arch"&&!q&&un.length?tr("-","시트 없는 이슈","시트를 정하지 않은 이슈 (회의 To-do 등)","","","","",US,"un"):""}
      ${!T.length&&!(lt!=="arch"&&!q&&un.length)?`<tr><td colspan="10" class="ip-empty">${q?`'${esc(IP.tq)}' 에 맞는 시트가 없어요`:lt==="arch"?"보관한 시트가 없어요":"아직 시트가 없어요. <b>+ 새 시트</b> 로 공정 회의 · 사업별 시트를 만들어요"}</td></tr>`:""}</tbody></table></div>
    <p class="hint">시트를 누르면 그 시트의 이슈가 엑셀처럼 한 줄씩 나와요. 시트 하나 = 엑셀의 시트 탭 하나 (예: 생산 공정 회의 · PKMR 사업).</p>`}
function ipTopicBar(){const cur=ipTopicGet(),T=ipTopics(),L=ITS.list.filter(i=>i.status==="open"),n=tp=>L.filter(i=>ipInTopic(i,tp)).length,un=n("-");
  const chip=(v,label,k,ttl)=>`<button type="button" class="ip-tp${cur===v?" on":""}" data-iptopic="${esc(v)}"${ttl?` title="${esc(ttl)}"`:""}>${label}<b>${k}</b></button>`;
  return `<div class="ip-tps" role="tablist" aria-label="시트"><span class="ip-tpl">시트</span>${chip("","전체",L.length,"모든 시트의 열린 이슈")}
    ${T.map(t=>chip(t.id,`${t.project_id?"📐":"📋"} ${esc(t.name)}`,n(t.id),[t.team_id?"주관 "+teamName(t.team_id):"",t.body].filter(Boolean).join(" · "))).join("")}
    ${un&&T.length?chip("-","미분류",un,"시트가 없는 이슈"):""}<button type="button" class="ip-tp add" data-ipa="topicnew" title="공정 회의 · 사업별 등 이슈를 묶어 볼 시트 만들기">+ 새 시트</button></div>`}
function ipTopicHead(){const id=ipCurTopic(),t=id&&ipTopicOf(id);if(!t){const k=ipTopicGet();return k==="*"||k==="-"?`<div class="ip-tph"><button type="button" class="btn sm ghost ip-back" data-iptopic="">← 시트 목록</button><b>${k==="*"?"🗂 모든 이슈":"시트 없는 이슈"}</b><span class="dim">${k==="*"?"모든 시트의 이슈를 한꺼번에 봐요":"시트를 정하지 않은 이슈예요. 첫 줄 ✎ 고치기에서 시트로 옮길 수 있어요"}</span></div>`:""}const pj=t.project_id&&typeof PJ!=="undefined"?(PJ.list||[]).find(p=>p.id===t.project_id):null,mine=t.author_email===ipMe()||st.me.is_admin;
  return `<div class="ip-tph"><button type="button" class="btn sm ghost ip-back" data-iptopic="">← 시트 목록</button><b>${t.project_id?"📐":"📋"} ${esc(t.name)}</b>${FS("scopeChip","its",1)}${t.team_id?`<span>주관 <b>${esc(teamName(t.team_id))}</b></span>`:""}${pj?`<span>📐 ${esc(pj.data.name)}</span>`:""}<span title="이 시트의 이슈를 모두 봐요">공유 ${esc(ipShareText(t,"주관 부서 · 이슈 관련 부서"))}</span>${t.body?`<span class="dim">${esc(t.body)}</span>`:""}<span class="spacer"></span>${mine?`<button type="button" class="btn sm ghost" data-ipa="topicedit">시트 설정</button>`:""}</div>`}
const ipTopicNew=()=>({kind:"topic",id:null,name:"",body:"",team_id:ipMyTeam(),project_id:"",share:{units:[],teams:[],people:[]},archived:false,err:"",pq:""});
function ipTopicDraft(t){const s=t.share||{};return {kind:"topic",id:t.id,name:t.name,body:t.body||"",team_id:t.team_id||"",project_id:t.project_id||"",share:{units:[...(s.units||[])],teams:[...(s.teams||[])],people:[...(s.people||[])]},archived:!!t.archived,err:"",pq:""}}
function ipTopicOpts(v){return `<option value="">시트 없음</option>${ipTopics().map(t=>`<option value="${esc(t.id)}"${t.id===v?" selected":""}>${esc(t.name)}</option>`).join("")}${v&&!ipTopics().some(t=>t.id===v)?`<option value="${esc(v)}" selected>${esc((ipTopicOf(v)||{}).name||"(보관된 시트)")}</option>`:""}`}
// 요청부서: 회의실에서 쓰니 다른 부서 요청도 대신 적을 수 있게 (기본 = 내 팀)
function ipReqOpts(v){return ipTeamOpts(v||ipMyTeam(),"요청부서")}
// Action by: 사람을 바로 고르면 부서가 같이 정해짐 (부서별 묶음 · 맨 아래 '담당 미정' = 부서만)
function ipAbOpts(t,o,nm){const T=[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));o=String(o||"").toLowerCase();let hit=false;
  const h=T.map(tm=>{const P=ipTeamPeople(tm.id);return `<optgroup label="${esc(tm.name)}">${P.map(p=>{const on=tm.id===t&&p.email===o;if(on)hit=true;return `<option value="${esc(tm.id)}|${esc(p.email)}"${on?" selected":""}>${esc(p.name)} · ${esc(ipShort(tm.name))}</option>`}).join("")}<option value="${esc(tm.id)}|"${tm.id===t&&!o?" selected":""}>${esc(tm.name)} (담당 미정)</option></optgroup>`}).join("");
  return `<option value="">Action by 고르기</option>${t&&o&&!hit?`<option value="${esc(t)}|${esc(o)}" selected>${esc(nm||ipName(o))} · ${esc(ipShort(teamName(t)))}</option>`:""}${h}`}
const ipAbSet=(o,v)=>{const [t,e]=String(v||"").split("|");o.team_id=t||"";o.owner_email=e||""};
const ipOwn=a=>String(a.owner_email||"").toLowerCase()===ipMe();
// 요청한 쪽 = 그 줄을 쓴 사람 + 요청부서 사람 → 고치기 · 종료 · 다시 열기 (11/28 덜어 내기)
const ipAu=a=>String(a.author_email||"").toLowerCase()===ipMe()||(!!a.req_team&&(a.req_team===st.me.team_id||a.req_team===st.me.extra_team));
const ipLate=a=>a.status==="doing"&&a.due&&a.due<todayKey;
const ipNotes=a=>ITS.logs.filter(l=>l.act_id===a.id&&l.kind==="note").sort((x,y)=>String(x.at).localeCompare(String(y.at)));
const ipNewId=p=>p+newId().slice(1);
async function ipPrep(){if(!IP.dir)try{IP.dir=(await api.directory()).map(p=>Object.assign({},p,{email:String(p.email).toLowerCase()}))}catch(_){IP.dir=[]}
  if(!IP.units)try{IP.units=(await api.units())||[]}catch(_){IP.units=[]}}
async function openItsPage(id,tab,row){if(!st.me)return;IP.open=true;IP.edit=null;IP.draft=null;IP.erow=null;IP.ans=null;
  if(tab)IP.tab=tab;IP.view=null;IP.focus=row||null;
  {const i=id?itsI(id):row&&itsRowOf(row)?itsI(itsRowOf(row).its_id):null;IP.topic=i?(i.topic_id&&ipTopicOf(i.topic_id)?i.topic_id:"*"):tab&&String(tab).startsWith("proj:")?"*":""}
  let pg=$("itsPage");if(!pg){pg=document.createElement("section");pg.id="itsPage";pg.setAttribute("aria-label","ITS");document.body.appendChild(pg);
    pg.addEventListener("click",ipClick);pg.addEventListener("input",ipInput);pg.addEventListener("change",ipChange);pg.addEventListener("keydown",ipKey);ipDragBind(pg)}
  pg.hidden=false;document.documentElement.classList.add("its-on");pg.scrollTop=0;pg.innerHTML=`<div class="ip-wrap"><div class="ip-empty">불러오는 중…</div></div>`;
  await ipPrep();if(!ITS.loaded)await F("itsLoad");
  if(id){const i=itsI(id);if(i&&!ipThreads(IP.tab).includes(i))IP.tab=i.status==="closed"?"closed":"open";if(!row)IP.view=id}
  ipRender();if(id)F("itsSeen",itsI(id));if(row)ipScrollTo(row)}
function ipScrollTo(id){setTimeout(()=>{const r=$("itsPage")&&$("itsPage").querySelector(`[data-iprow="${CSS.escape(id)}"]`);if(r)r.scrollIntoView({block:"center",behavior:"smooth"})},60)}
function closeItsPage(){IP.open=false;const pg=$("itsPage");if(pg)pg.hidden=true;document.documentElement.classList.remove("its-on");F("itsPaint")}
window.closeItsPage=closeItsPage;
window.itsPageRefresh=()=>{if(!IP.open||IP.edit||IP.draft||IP.erow||IP.ans||IP.drag||IP.blank.task)return;const a=document.activeElement;if(a&&a.closest&&a.closest("#itsPage")&&a.matches("input,textarea,select"))return;ipRender()};
document.addEventListener("keydown",e=>{if(e.key!=="Escape"||!IP.open||!$("drawer").hidden)return;e.stopPropagation();
  if(IP.draft||IP.erow||IP.ans){IP.draft=null;IP.erow=null;IP.ans=null;ipRender()}else if(IP.edit){IP.edit=null;ipRender()}else if(IP.view){IP.view=null;ipRender()}else if(IP.focus){IP.focus=null;ipRender()}else closeItsPage()},true);
/* ---------- 내 화면 순서 (끌어 옮기기 · 나만 · 이 브라우저) ---------- */
const ipOK=()=>"wk-its-order-"+ipMe();
function ipOrd(){try{return JSON.parse(localStorage.getItem(ipOK())||"{}")}catch(_){return {}}}
function ipOrdSet(o){try{localStorage.setItem(ipOK(),JSON.stringify(o))}catch(_){}}
const ipMinNo=i=>itsActsOf(i.id).reduce((m,a)=>Math.min(m,a.no||1e9),1e9);
const ipByOrder=(L,O,key,fb)=>L.sort((a,b)=>{const ia=O.indexOf(key(a)),ib=O.indexOf(key(b));if(ia>=0&&ib>=0)return ia-ib;if(ia<0&&ib<0)return fb(a,b);return ia<0?1:-1});
/* ---------- 고르기 ---------- */
function ipMatch(i){const q=IP.q.trim().toLowerCase();if(!q)return true;
  return [i.title,i.customer||"",i.body||""].concat(itsActsOf(i.id).map(a=>`${a.no} No.${a.no} ${a.task} ${teamName(a.team_id)} ${teamName(a.req_team)} ${a.owner_name||""}`)).concat(itsLogsOf(i.id).filter(l=>l.kind==="note").map(l=>l.body)).join(" ").toLowerCase().includes(q)}
// 보기 순서 (11/28): 최신순(기본) · 최근 답변순 · Target 임박순 · NO순(엑셀처럼 · 이때만 끌어서 내 순서). 이어진 줄은 늘 붙어 있게 이슈(묶음) 단위로 정렬
function ipOrdMode(){if(!IP.om){try{IP.om=localStorage.getItem("wk-its-ord-"+ipMe())||"new"}catch(_){IP.om="new"}}return IP.om}
function ipOrdModeSet(v){IP.om=v;try{localStorage.setItem("wk-its-ord-"+ipMe(),v)}catch(_){}}
const ipMaxNo=i=>itsActsOf(i.id).reduce((m,a)=>Math.max(m,a.no||0),0);
const ipLastAt=i=>[i.last_at,i.updated_at,...itsActsOf(i.id).map(a=>a.updated_at),...ITS.logs.filter(l=>l.its_id===i.id).map(l=>l.at)].filter(Boolean).reduce((m,x)=>String(x)>m?String(x):m,"");
const ipDueKey=i=>{const A=itsActsOf(i.id).filter(a=>a.status==="doing"&&a.due);return A.length?A.reduce((m,a)=>a.due<m?a.due:m,"9999"):"9999"};
function ipThreads(tab,all){const L=ipThreads0(tab,all),m=ipOrdMode();
  if(m==="new")return L.sort((a,b)=>ipMaxNo(b)-ipMaxNo(a));
  if(m==="act")return L.sort((a,b)=>ipLastAt(b).localeCompare(ipLastAt(a))||ipMaxNo(b)-ipMaxNo(a));
  if(m==="due")return L.sort((a,b)=>ipDueKey(a).localeCompare(ipDueKey(b))||ipMaxNo(b)-ipMaxNo(a));
  return ipByOrder(L,ipOrd().threads||[],i=>i.id,(a,b)=>ipMinNo(a)-ipMinNo(b))}
// all = '종료된 줄 보기' 를 켰을 때: 진행 중 탭에도 종료된 이슈까지 (삭제선으로)
function ipThreads0(tab,all){const L=ITS.list.filter(i=>ipMatch(i)&&ipInTopic(i)),op=i=>all||i.status==="open",live=a=>all||a.status!=="closed";
  if(tab==="open")return L.filter(op);
  if(tab==="closed")return L.filter(i=>i.status==="closed");
  if(tab==="mine")return L.filter(i=>op(i)&&itsActsOf(i.id).some(a=>live(a)&&(ipOwn(a)||ipAu(a))));
  if(tab==="team")return L.filter(i=>op(i)&&itsActsOf(i.id).some(a=>live(a)&&(itsMyTeam(a.team_id)||itsMyTeam(a.req_team))));
  if(tab.startsWith("proj:"))return L.filter(i=>F("itsProjOf",i)===tab.slice(5));
  return L}
// 묶음 안의 줄을 이어진 순서(나무)로: 처음 줄 → 그 줄에서 이어진 줄 … (연결선 그리기용 depth · guides)
// 종료된 줄(그 아래 이어진 줄까지 모두 종료)은 진행 중 화면에서 숨김 — '종료된 줄 보기' 로 펼치면 삭제선으로 흐리게
function ipClosedDeep(a){return a.status==="closed"&&ITS.acts.filter(x=>x.parent_id===a.id).every(ipClosedDeep)}
// 끝난 일 = rhy:se 와 같은 [숨기기 | 최근만 | 전부] — 최근 = 2주 안에 종료된 줄 (각자 화면에 기억)
const IP_RECENT=14;
function ipDone(){if(!IP.done){try{IP.done=localStorage.getItem("wk-its-done-"+ipMe())||"recent"}catch(_){IP.done="recent"}}return IP.done}
function ipDoneSet(v){IP.done=v;try{localStorage.setItem("wk-its-done-"+ipMe(),v)}catch(_){}}
const ipOldClosed=a=>{const t=a.closed_at||a.updated_at||a.created_at;return !t||String(t).slice(0,10)<keyOf(addDays(parseKey(todayKey),-IP_RECENT))};
function ipHidden(a,chain){const m=ipDone();if(m==="all"||IP.tab==="closed"||(chain&&chain.has(a.id))||IP.focus===a.id||!ipClosedDeep(a))return false;
  return m==="hide"||ipOldClosed(a)}
function ipTree(i,chain,hide){const A=itsActsOf(i.id).filter(a=>!hide||!ipHidden(a,chain)),ids=new Set(A.map(a=>a.id)),RO=ipOrd().rows||{},kids=p=>ipByOrder(A.filter(a=>(a.parent_id&&ids.has(a.parent_id)?a.parent_id:null)===p),RO[i.id+":"+(p||"")]||[],a=>a.id,(x,y)=>(x.no||0)-(y.no||0)),out=[];
  const walk=(p,d,g)=>{const K=kids(p);K.forEach((a,k)=>{const last=k===K.length-1;out.push({a,d,g,last});walk(a.id,d+1,d?[...g,!last]:[])})};walk(null,0,[]);return out}
/* ---------- 그리기 ---------- */
function ipRender(){const pg=$("itsPage");if(!pg)return;const keep=pg.querySelector(".ip-sheet"),sx=keep?keep.scrollLeft:0,sy=keep?keep.scrollTop:0,LIST=!IP.edit&&ipTopicGet()==="";
  const tabs=[["open","진행 중"],["mine","나와 관련"],["team","우리 팀 관련"],["closed","종료"]],n=k=>ipThreads(k).length;
  const proj=IP.tab.startsWith("proj:")?IP.tab.slice(5):null,pj=proj&&typeof PJ!=="undefined"?(PJ.list||[]).find(p=>p.id===proj):null;
  const head=`<div class="ip-top"><div class="ip-bar"><button type="button" class="btn ghost mp-back" data-ipa="close">← rhy:se</button><h2>🧾 ITS <small class="dim">Issue Tracking Sheet</small></h2>
    ${IP.edit||LIST?"":`<div class="tabs ip-tabs" role="tablist">${tabs.map(([k,l])=>`<button type="button" class="tab${IP.tab===k?" active":""}" role="tab" data-iptab="${k}">${l} <b class="ip-n">${n(k)}</b></button>`).join("")}${proj?`<button type="button" class="tab active" role="tab">📐 ${esc(pj?pj.data.name:"사업")}</button>`:""}</div>
    <input type="search" class="ip-q" data-ipq="1" placeholder="NO · 이슈 · 부서 · 답변으로 찾기" value="${esc(IP.q)}"><div class="donemode ip-om" role="group" aria-label="보기 순서"><span class="dlab">순서</span>${[["new","최신순","새로 생긴 이슈가 위"],["act","최근 답변순","답변 · 상태가 최근에 바뀐 것이 위"],["due","Target 임박순","마감이 가까운 진행 줄이 위 (지난 것 먼저)"],["no","NO순","엑셀처럼 NO 순서 · 이때만 ⋮⋮ 끌어서 내 순서"]].map(([k,l,t])=>`<button type="button" data-ipom="${k}" aria-pressed="${ipOrdMode()===k}" title="${t}">${l}</button>`).join("")}</div>${IP.tab==="closed"?"":`<div class="donemode ip-dm" role="group" aria-label="끝난 일 표시"><span class="dlab">끝난 일</span>${[["hide","숨기기"],["recent","최근만"],["all","전부"]].map(([k,l])=>`<button type="button" data-ipdone="${k}" aria-pressed="${ipDone()===k}" title="${k==="recent"?"2주 안에 종료된 줄까지":k==="all"?"종료된 줄을 모두 (삭제선)":"종료된 줄 숨기기"}">${l}</button>`).join("")}</div>`}<span class="spacer"></span><button type="button" class="btn primary" data-ipa="new">+ 새 이슈</button>`}</div></div>`;
  let body;
  if(IP.edit)body=ipEditHtml();
  else if(LIST)body=ipListHtml();
  else{const chain=IP.focus&&itsRowOf(IP.focus)?F("itsChain",IP.focus):null,dm=ipDone(),T=IP.tab==="closed"||dm==="hide"?ipThreads(IP.tab):ipThreads(IP.tab,true).filter(i=>itsActsOf(i.id).some(a=>!ipHidden(a,chain)));
    body=`${chain?`<div class="ip-focus">🔗 <b>${esc(itsRowNo(itsRowOf(IP.focus)))}</b> 에서 이어진 흐름만 강조하고 있어요 <button type="button" class="btn sm ghost" data-ipa="unfocus">모두 보기</button></div>`:`<p class="ip-lead dim">한 줄이 이슈 사항 하나예요. 답변에서 새 문제가 나오면 <b>↳ 이어서</b>로 바로 아래에 이어 가요. <b>NO</b> 를 누르면 처음부터 이어진 줄만 강조돼요.</p>`}
      ${IP.sort?`<div class="ip-sortbar">↕ <b>${(IP_COLS.find(c=>c[0]===IP.sort.k)||[])[1]}</b> ${IP.sort.dir>0?"오름차순":"내림차순"}으로 줄을 펼쳐 보고 있어요 (이어진 줄은 '↳ No.x' 로 표시). 끌어 옮기기는 원래 순서에서만 돼요 <button type="button" class="btn sm ghost" data-ipa="unsort">원래 순서로</button></div>`:""}
      ${T.length||IP.tab!=="closed"?`<div class="ip-sheet"><table class="ip-st-tbl"><colgroup><col class="w-no"><col class="w-dt"><col class="w-rq"><col class="w-is"><col class="w-ab"><col class="w-an"><col class="w-tg"><col class="w-dn"><col class="w-st"><col class="w-op"></colgroup>
        <thead><tr>${IP_COLS.map(([k,l,c])=>`<th class="${c||""}">${k?`<button type="button" class="ip-sb${IP.sort&&IP.sort.k===k?" on":""}" data-ipsort="${k}" title="눌러서 정렬 (한 번 더: 거꾸로 · 세 번째: 원래대로)">${l}<i>${IP.sort&&IP.sort.k===k?(IP.sort.dir>0?"▲":"▼"):"↕"}</i></button>`:l}</th>`).join("")}</tr></thead>
        <tbody>${IP.tab!=="closed"&&ipOrdMode()!=="no"?ipBlankHtml(true):""}${IP.sort?ipSortedRows(T,chain):T.map(i=>ipThreadRows(i,chain)).join("")}${IP.tab!=="closed"&&ipOrdMode()==="no"?ipBlankHtml():""}</tbody></table></div>`
        :`<div class="ip-empty">${IP.q?`'${esc(IP.q)}' 에 맞는 이슈가 없어요`:IP.tab==="closed"?"종료된 이슈가 없어요":"진행 중인 이슈가 없어요. <b>+ 새 이슈</b> 나 회의록 To-do 의 🧾 ITS로 에서 만들 수 있어요"}</div>`}`}
  pg.innerHTML=head+`<div class="ip-wrap">${IP.edit||LIST?"":ipTopicHead()}${body}</div>`+(IP.view&&!IP.edit?ipPanelHtml():"");
  const sh=pg.querySelector(".ip-sheet");if(sh){sh.scrollLeft=sx;sh.scrollTop=sy;const th=sh.querySelector("thead"),tb=sh.querySelector("table");if(th&&tb)tb.style.setProperty("--ip-th",th.offsetHeight+"px")}}
function ipThreadRows(i,chain){const R=ipTree(i,chain,true);let h="";
  R.forEach((r,k)=>{h+=ipRowHtml(i,r,k===0,chain);if(IP.draft&&IP.draft.parent===r.a.id)h+=ipDraftHtml(r.d+1)});
  return h}
const IP_COLS=[["no","NO","s0"],["dt","일자","s1"],["rq","요청부서","s2"],["is","이슈 사항","s3"],["ab","Action by"],["",'답변'],["tg","Target date"],["dn","완료일자"],["st","완료여부"],["",""]];
const IP_STO={doing:0,done:1,closed:2};
function ipSortKey(a,k){return k==="no"?(a.no||0):k==="dt"?String(a.created_at||""):k==="rq"?teamName(a.req_team)||"":k==="is"?a.task:k==="ab"?(teamName(a.team_id)||"")+" "+(a.owner_name||""):k==="tg"?(a.due||"9999"):k==="dn"?(a.done_at||"9999"):k==="st"?IP_STO[a.status]:0}
// 머리줄로 정렬하면 묶음을 풀고 줄을 펼쳐서 (이어짐은 '↳ No.x' 로 남음)
function ipSortedRows(T,chain){const {k,dir}=IP.sort,R=[];T.forEach(i=>itsActsOf(i.id).forEach(a=>{if(!ipHidden(a,chain))R.push({i,a})}));
  R.sort((x,y)=>{const p=ipSortKey(x.a,k),q=ipSortKey(y.a,k);return (typeof p==="number"?p-q:String(p).localeCompare(String(q),"ko"))*dir||(x.a.no-y.a.no)});
  return R.map(({i,a})=>ipRowHtml(i,{a,d:0,g:[],last:true},false,chain)).join("")}
// 맨 아래 빈 줄 — 칸마다 바로 적고 오른쪽 끝 [넣기] (고객사 · 사업 · 공유 범위 · 여러 부서는 [자세히] → 새 이슈 창으로 그대로 넘어감)
function ipBlankHtml(top){const B=IP.blank,on=!!(B.task||B.team_id||B.due),ready=!!String(B.task||"").trim();
  return `<tr class="ip-r ip-blank${on?" has":""}${top?" top":""}"><td class="s0 c-no"><span class="ip-plus" aria-hidden="true">+</span></td><td class="s1 c-dt"><span class="ip-gst">${ipD(todayKey)}</span></td><td class="s2 c-rq"><select data-ipb="req_team" aria-label="요청부서" title="요청부서 (회의에서 다른 부서 요청을 대신 적을 수 있어요)">${ipReqOpts(B.req_team)}</select></td>
    <td class="s3 c-is"><input data-ipb="task" value="${esc(B.task)}" maxlength="300" placeholder="+ 새 이슈 사항 적기" aria-label="새 이슈 사항"></td>
    <td class="c-ab"><select data-ipb="ab" aria-label="Action by">${ipAbOpts(B.team_id,B.owner_email)}</select></td>
    <td class="c-an"><span class="ip-gst">Action by 가 적어요</span></td><td class="c-tg"><input type="date" data-ipb="due" value="${esc(B.due)}" aria-label="Target date"></td><td class="c-dn"><span class="ip-gst">-</span></td><td class="c-st"><span class="ip-chip s-doing ip-ghc">진행</span></td>
    <td class="c-op"><button type="button" class="btn sm primary" data-ipa="blanksave"${ready&&!IP.busy?"":" disabled"} title="이 줄을 새 이슈로 넣기 (Enter)">넣기</button><button type="button" class="ip-lnk" data-ipa="blankmore" title="고객사 · 사업 · 공유 범위 · 여러 부서까지 적기">자세히</button></td></tr>`}
function ipGuides(r){return r.g.map(v=>`<i class="g${v?" v":""}"></i>`).join("")+(r.d?`<i class="g e${r.last?" l":""}"></i>`:"")}
function ipRowHtml(i,r,first,chain){const a=r.a,own=ipOwn(a),au=ipAu(a),cl=a.status==="closed",ed=IP.erow&&IP.erow.id===a.id;
  const par=a.parent_id&&itsRowOf(a.parent_id),N=ipNotes(a),last=N[N.length-1],exp=IP.exp.has(a.id);
  const cls=["ip-r","s-"+a.status,first?"tfirst":"",chain?(chain.has(a.id)?"on":"dim"):"",IP.focus===a.id?"me":""].filter(Boolean).join(" ");
  const isCell=ed?`<input data-ipe2="task" value="${esc(IP.erow.task)}" maxlength="300" aria-label="이슈 사항">${!a.parent_id?`<label class="ip-etp"><span>시트</span><select data-ipe2="topic_id" title="이 이슈(이어진 줄까지)를 다른 시트로 옮겨요">${ipTopicOpts(IP.erow.topic_id)}</select></label>`:""}`
    :`<div class="ip-ist"><button type="button" class="ip-isb" data-ipopen="${esc(i.id)}" title="처음부터 이어진 흐름 보기">${esc(a.task)}</button>${first&&i.customer?`<span class="ip-cu">${esc(i.customer)}</span>`:""}${a.meet_id?`<span class="ip-mt" title="회의록 To-do 에서 왔어요">📝</span>`:""}
      ${par?`<button type="button" class="ip-from" data-ipfocus="${esc(a.id)}" title="이어진 흐름만 보기">↳ ${esc(itsRowNo(par))} 답변에서 이어짐</button>`:""}</div>`;
  const lead=itsLeadOf(a.team_id),mem=itsMyTeam(a.team_id);
  const abCell=ed?`<select data-ipe2="ab" aria-label="Action by">${ipAbOpts(IP.erow.team_id,IP.erow.owner_email,a.owner_name)}</select>`
    :`<b class="ip-abt">${esc(teamName(a.team_id))}</b>${!cl&&(lead||au)&&!a.owner_email&&IP.own!==a.id?`<span class="dim ip-ow">담당 미정</span><button type="button" class="ip-chg" data-ipchg="${esc(a.id)}" title="Action by 정하기">정하기</button>`:!cl&&(lead||au)&&IP.own===a.id?`<select data-ipown="${esc(a.id)}" aria-label="Action by 정하기">${ipPeopleOpts(a.team_id,String(a.owner_email||"").toLowerCase(),a.owner_name)}</select>`
      :a.owner_email?`<span class="ip-ow${own?" me":""}">${esc(a.owner_name||ipName(a.owner_email))}</span>${own&&a.status==="doing"?(itsMyPull(a)?`<span class="ip-pl" title="rhy:se 로 가져감">✓ rhy:se</span>`:`<button type="button" class="ip-pull" data-ippull="${esc(a.id)}" title="내 이번 주 계획(rhy:se)으로 가져가기">→ rhy:se</button>`):""}${!cl&&(lead||au)?`<button type="button" class="ip-chg" data-ipchg="${esc(a.id)}" title="Action by 바꾸기">바꾸기</button>`:""}`:!cl&&mem?`<button type="button" class="btn sm" data-ipclaim="${esc(a.id)}">내가 맡기</button>`:`<span class="dim">Action by 없음</span>`}`;
  const ln=l=>`<div class="ip-an1${l.done?" dn":""}"><b class="ip-ld">${ipD(ipDay(l))}</b>${l.meet_id?`<span class="ip-mtag" title="${esc(l.meet_title||"회의")}에서 적음">📝</span>`:""}<span>${esc(l.body)}</span>${l.done?' <em class="ip-ok">✓</em>':""}</div>`;
  const anCell=`${last?ln(last):""}${N.length>1?`<button type="button" class="ip-more" data-ipexp="${esc(a.id)}">${exp?"▾ 접기":`▸ 이전 답변 ${N.length-1}`}</button>${exp?`<div class="ip-old">${N.slice(0,-1).reverse().map(ln).join("")}</div>`:""}`:""}
    ${own&&!cl?(IP.ans===a.id?`<div class="ip-ain"><textarea data-ipabody="1" rows="2" maxlength="2000" placeholder="답변 (Enter 로 적기 · Shift+Enter 줄바꿈)">${esc(IP.ansBody||"")}</textarea><div class="ip-aif">${a.status==="doing"?`<label class="chk"><input type="checkbox" data-ipadone="1"${IP.ansDone?" checked":""}> 이걸로 조치 완료</label>`:"<span></span>"}<span class="spacer"></span><button type="button" class="btn sm ghost" data-ipa="anscancel">취소</button><button type="button" class="btn sm primary" data-ipa="ans"${IP.busy?" disabled":""}>적기</button></div></div>`
      :`<button type="button" class="ip-add" data-ipans="${esc(a.id)}">+ 답변</button>`):(!last?'<span class="dim">—</span>':"")}`;
  const stCell=`<span class="ip-chip s-${a.status}">${ITS_ST[a.status]||a.status}</span>
    ${own&&a.status==="doing"?`<button type="button" class="btn sm" data-ipst="${esc(a.id)}|done" title="조치를 끝냈으면 → 요청자가 확인하고 종료해요">조치 완료</button>`:""}
    ${own&&a.status==="done"?`<button type="button" class="ip-lnk" data-ipst="${esc(a.id)}|doing">다시 진행</button>`:""}
    ${au&&!cl?`<button type="button" class="btn sm${a.status==="done"?" primary":" ghost"}" data-ipclose="${esc(a.id)}" title="요청자만: 확인하고 이 줄을 끝냄">종료</button>`:""}
    ${au&&cl?`<button type="button" class="ip-lnk" data-ipst="${esc(a.id)}|open">다시 열기</button>`:""}`;
  const opCell=ed?`<button type="button" class="btn sm primary" data-ipa="rowsave"${IP.busy?" disabled":""}>저장</button><button type="button" class="btn sm ghost" data-ipa="rowcancel">취소</button>`
    :`<button type="button" class="btn sm ghost ip-fol" data-ipfollow="${esc(a.id)}" title="이 줄의 답변에서 나온 새 문제를 바로 아래에 이어서">↳ 이어서</button>${au&&!cl?`<button type="button" class="ip-ic" data-ipedit="${esc(a.id)}" title="이슈 사항 · Action by · Target date · 시트 고치기 (요청한 쪽)" aria-label="고치기">✎</button>`:""}`;
  return `<tr class="${cls}" data-iprow="${esc(a.id)}" data-its="${esc(i.id)}" data-d="${r.d}">
    <td class="s0 c-no">${IP.sort||ed||ipOrdMode()!=="no"?"":`<span class="ip-grip" draggable="true" data-ipdrag="${esc(a.id)}" title="끌어서 옮기기 (내 화면 순서)" aria-label="끌어서 옮기기">⋮⋮</span>`}<button type="button" class="ip-no" data-ipfocus="${esc(a.id)}" title="이어진 흐름만 보기">${a.no||"-"}</button></td>
    <td class="s1 c-dt">${ipD(a.created_at)}</td>
    <td class="s2 c-rq">${ed?`<select data-ipe2="req_team" aria-label="요청부서">${ipReqOpts(IP.erow.req_team)}</select>`:esc(ipShort(teamName(a.req_team))||"-")}</td>
    <td class="s3 c-is"><div class="ip-is">${ipGuides(r)}${isCell}</div></td>
    <td class="c-ab">${abCell}</td>
    <td class="c-an">${anCell}</td>
    <td class="c-tg${ipLate(a)?" late":""}">${ed?`<input type="date" data-ipe2="due" value="${esc(IP.erow.due)}" aria-label="Target date">`:a.due?ipD(a.due)+(ipLate(a)?'<em> 지남</em>':""):'<span class="dim">-</span>'}</td>
    <td class="c-dn">${a.done_at?ipD(a.done_at):""}</td>
    <td class="c-st">${stCell}</td>
    <td class="c-op">${opCell}</td></tr>`}
function ipTeamOpts(v,ph){const T=[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));return `<option value="">${ph}</option>${T.map(t=>`<option value="${esc(t.id)}"${t.id===v?" selected":""}>${esc(t.name)}</option>`).join("")}`}
function ipPeopleOpts(t,v,nm){const P=ipTeamPeople(t);return `<option value="">Action by 없음</option>${P.map(p=>`<option value="${esc(p.email)}"${p.email===v?" selected":""}>${esc(p.name)}</option>`).join("")}${v&&!P.some(p=>p.email===v)?`<option value="${esc(v)}" selected>${esc(nm||ipName(v))}</option>`:""}`}
// 이어서 새 이슈 (줄 바로 아래 입력 줄)
function ipDraftHtml(d){const D=IP.draft;
  return `<tr class="ip-r ip-draft"><td class="s0 c-no"><span class="ip-newb">새</span></td><td class="s1 c-dt">${ipD(todayKey)}</td><td class="s2 c-rq"><select data-ipd="req_team" aria-label="요청부서">${ipReqOpts(D.req_team)}</select></td>
    <td class="s3 c-is"><div class="ip-is">${d>1?Array(d-1).fill('<i class="g"></i>').join(""):""}${d?'<i class="g e l"></i>':""}<input data-ipd="task" value="${esc(D.task)}" maxlength="300" placeholder="답변에서 확인된 새 문제 (이어서 새 이슈)" aria-label="이슈 사항"></div></td>
    <td class="c-ab"><select data-ipd="ab" aria-label="Action by">${ipAbOpts(D.team_id,D.owner_email)}</select></td>
    <td class="c-an"><span class="dim">Action by 가 적어요</span></td><td class="c-tg"><input type="date" data-ipd="due" value="${esc(D.due)}" aria-label="Target date"></td><td class="c-dn"></td><td class="c-st"><span class="ip-chip s-doing">진행</span></td>
    <td class="c-op"><button type="button" class="btn sm primary" data-ipa="draftsave"${IP.busy?" disabled":""}>넣기</button><button type="button" class="btn sm ghost" data-ipa="draftcancel">취소</button></td></tr>`}
function ipShareText(i,none){const s=i.share||{},out=[];(s.units||[]).forEach(u=>{const x=(IP.units||[]).find(y=>y.id===u);out.push((x?x.name:"본부")+" 전체")});(s.teams||[]).forEach(t=>out.push(teamName(t)));(s.people||[]).forEach(e=>out.push(ipName(e)));
  return out.length?out.join(" · "):(none||"관련 부서만")}
// 오른쪽 창: 처음 이슈부터 이어진 흐름 전체 (줄마다 답변 이력). 공유 · 사업은 시트 것
function ipPanelHtml(){const i=itsI(IP.view);if(!i)return "";const R=ipTree(i),S=F("itsState",i)||{k:"open",t:"진행"},tp=i.topic_id&&ipTopicOf(i.topic_id),pid=F("itsProjOf",i);
  const pj=pid&&typeof PJ!=="undefined"?(PJ.list||[]).find(p=>p.id===pid):null;
  const sys=k=>["act","owner","done","undo","close","reopen"].includes(k);
  return `<div class="ip-scrim" data-ipa="shut"></div><aside class="ip-panel" role="dialog" aria-label="${esc(i.title)}">
    <div class="ip-ph"><span class="ip-chip s-${S.k==="closed"?"closed":S.k==="alldone"?"done":"doing"}">${S.t}</span><span class="dim">${R.length}줄 · 처음 ${ipD(i.created_at)} · ${esc(i.author_name||ipName(i.author_email))}</span><span class="spacer"></span>
      <button type="button" class="mp-x ip-x" data-ipa="shut" aria-label="닫기">✕</button></div>
    <h2 class="ip-h">${esc(i.title)}</h2>
    <div class="ip-meta"><span><b>시트</b> ${tp?`📋 ${esc(tp.name)}`:"미분류"}</span>${i.customer?`<span><b>고객사</b> ${esc(i.customer)}</span>`:""}${pid?`<span><b>사업</b> ${pj?`<button type="button" class="ip-lk" data-ippj="${esc(pid)}">📐 ${esc(pj.data.name)}</button>`:"📐 연결됨"}</span>`:""}<span title="요청부서 · Action by 부서 · Action by 는 늘 봐요"><b>보는 곳</b> 관련 부서${tp?` · ${esc(ipShareText(tp,"주관 부서"))}`:""}</span></div>
    ${i.body?`<div class="ip-body">${esc(i.body)}</div>`:""}
    <section class="ip-sec"><h3>흐름 <span class="dim">처음 이슈부터 이어진 순서대로 · 줄마다 아래에 답변 이력</span></h3>
      <div class="ip-ftw"><table class="ip-ft"><colgroup><col class="f-no"><col class="f-dt"><col class="f-is"><col class="f-ab"><col class="f-tg"><col class="f-dn"><col class="f-st"></colgroup>
      <thead><tr><th>NO</th><th>일자</th><th>이슈 사항 · 답변</th><th>요청 → Action by</th><th>Target</th><th>완료</th><th>완료여부</th></tr></thead>
      ${R.map(r=>{const a=r.a,L=ITS.logs.filter(l=>l.act_id===a.id&&l.kind!=="act").sort((x,y)=>String(x.at).localeCompare(String(y.at))),par=a.parent_id&&itsRowOf(a.parent_id);
        return `<tbody class="ip-fg s-${a.status}" style="--d:${r.d}"><tr class="ip-fi">
          <td class="f-no"><button type="button" class="ip-no" data-ipjump="${esc(a.id)}" title="시트에서 이 줄 보기">${a.no}</button></td>
          <td class="f-dt">${ipD(a.created_at)}</td>
          <td class="f-is"><div class="ip-fx">${r.d?'<i class="ip-ar" aria-hidden="true">↳</i>':""}<div><b>${esc(a.task)}</b>${par?`<span class="ip-fp">${esc(itsRowNo(par))} 답변에서 이어짐</span>`:""}</div></div></td>
          <td class="f-ab"><span class="dim">${esc(ipShort(teamName(a.req_team))||"-")} →</span> <b>${esc(teamName(a.team_id))}</b><br><span class="${a.owner_email?"":"dim"}">${esc(a.owner_name||"Action by 없음")}</span></td>
          <td class="f-tg${ipLate(a)?" late":""}">${a.due?ipD(a.due):'<span class="dim">-</span>'}</td>
          <td class="f-dn">${a.done_at?ipD(a.done_at):'<span class="dim">-</span>'}</td>
          <td class="f-st"><span class="ip-chip s-${a.status}">${ITS_ST[a.status]}</span></td></tr>
          ${L.length?L.map(l=>`<tr class="ip-fa${sys(l.kind)?" sys":""}${l.done?" dn":""}"><td class="f-no"></td><td class="f-dt">${ipD(ipDay(l))}</td>
            <td class="f-is"><div class="ip-fx">${l.meet_id?`<span class="ip-mtag" title="${esc(l.meet_title||"회의")}에서 적음">📝 ${esc(l.meet_title||"회의")}</span>`:""}<span class="ip-fb">${esc(l.body)}</span></div></td>
            <td class="f-ab">${esc(l.by_name||ipName(l.by_email))}</td><td colspan="3" class="f-ok">${l.done?'<em class="ip-ok">✓ 이걸로 조치 완료</em>':""}</td></tr>`).join("")
            :`<tr class="ip-fa sys"><td class="f-no"></td><td class="f-dt"></td><td class="f-is" colspan="5"><div class="ip-fx"><span class="ip-fb">아직 답변이 없어요</span></div></td></tr>`}</tbody>`}).join("")}</table></div></section></aside>`}
/* ---------- 새 이슈 (시트 · 요청부서 · 이슈 사항 · Action by · 고객사) — 공유 · 사업은 시트에서 ---------- */
const ipNewRow=()=>({id:ipNewId("r"),team_id:"",task:"",due:"",owner_email:""});
function ipDraftOf(i){if(!i)return {id:null,topic_id:ipCurTopic(),req_team:IP.blank.req_team||ipMyTeam(),title:"",body:"",customer:"",project_id:"",share:{units:[],teams:[],people:[]},acts:[ipNewRow()],err:"",pq:""};
  const s=i.share||{};return {id:i.id,topic_id:i.topic_id||"",title:i.title,body:i.body||"",customer:i.customer||"",project_id:i.project_id||"",share:{units:[...(s.units||[])],teams:[...(s.teams||[])],people:[...(s.people||[])]},acts:null,err:"",pq:""}}
function ipEditHtml(){if(IP.edit.kind==="topic")return ipTopicEditHtml();const E=IP.edit;
  const custs=[...new Set([...((st.lists&&st.lists.customers)||[]),E.customer].filter(Boolean))];
  return `<div class="ip-edit"><h2>새 이슈</h2>${E.err?`<div class="mp-err">${esc(E.err)}</div>`:""}
    <div class="mp-row2"><label class="mp-f grow"><span>시트 <em class="dim">보는 곳 · 사업은 시트를 따라요</em></span><select data-ipe="topic_id">${ipTopicOpts(E.topic_id)}</select></label>
    ${E.acts?`<label class="mp-f grow ip-rqf"><span>요청부서 <em class="dim">회의에서 다른 부서 요청을 대신 적을 땐 그 부서로</em></span><select data-ipe="req_team">${ipReqOpts(E.req_team)}</select></label>`:""}</div>
    <label class="mp-f"><span>이슈 사항 <em class="dim">무엇이 문제인지 한 줄로 (예: 머큐리 중대형함 도급 1SET 도장 입고 일정 확인)</em></span><input data-ipe="title" maxlength="160" value="${esc(E.title)}" placeholder="이슈 사항"></label>
    ${E.acts?`<div class="mp-f"><span>Action by <em class="dim">한 부서에 한 줄. 여러 부서가 같이 해야 하면 줄을 더해요 (각 줄이 시트의 한 줄). 세부 내용을 비우면 이슈 사항과 같아요. 사람을 고르면 부서가 같이 정해져요 · '담당 미정'이면 그 팀 팀장에게 🔔</em></span>
      <div class="ip-eh"><span>Action by</span><span>Target date</span><span>세부 내용 (선택)</span><span></span></div>
      <div class="ip-ea">${E.acts.map((a,k)=>`<div class="ip-er" data-ipai="${k}"><select data-ipa2="ab" aria-label="Action by">${ipAbOpts(a.team_id,a.owner_email)}</select>
        <input type="date" data-ipa2="due" value="${esc(a.due)}" aria-label="Target date"><input data-ipa2="task" value="${esc(a.task)}" maxlength="300" placeholder="비우면 이슈 사항과 같음" aria-label="세부 내용">
        ${E.acts.length>1?`<button type="button" class="mp-x" data-ipadel="${k}" aria-label="이 줄 빼기">✕</button>`:"<span></span>"}</div>`).join("")}</div>
      <button type="button" class="btn sm ghost" data-ipa="actadd">+ Action by 더하기</button></div>`:""}
    <label class="mp-f"><span>고객사 <em class="dim">없으면 비워 둬요</em></span><input data-ipe="customer" list="ipCust" maxlength="60" value="${esc(E.customer)}" autocomplete="off"><datalist id="ipCust">${custs.map(c=>`<option value="${esc(c)}">`).join("")}</datalist></label>
    <div class="mp-foot"><button type="button" class="btn" data-ipa="cancel">취소</button><button type="button" class="btn primary" data-ipa="save"${IP.busy?" disabled":""}>${IP.busy?"저장 중…":E.id?"저장":"이슈 넣기"}</button></div></div>`}
function ipShareHtml(E,hint){const T=[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko")),U=(IP.units||[]).filter(u=>!u.team_id).sort((a,b)=>(a.sort||0)-(b.sort||0));
  return `<div class="mp-f"><span>공유 범위 <em class="dim">${hint}</em></span>
      <div class="mp-chips">${U.map(u=>{const on=E.share.units.includes(u.id);return `<button type="button" class="mp-chip tg${on?" on":""}" data-ipshu="${esc(u.id)}" aria-pressed="${on}">${esc(u.name)} 전체</button>`}).join("")}</div>
      <div class="mp-chips ip-shc">${T.map(t=>{const on=E.share.teams.includes(t.id);return `<button type="button" class="mp-chip tg${on?" on":""}" data-ipsht="${esc(t.id)}" aria-pressed="${on}">${esc(t.name)}</button>`}).join("")}</div>
      <div class="mp-chips ip-shc"><span class="dim">참조</span>${E.share.people.map(e=>`<span class="mp-chip p">${esc(ipName(e))}<button type="button" class="mp-x" data-ipshp="${esc(e)}" aria-label="빼기">✕</button></span>`).join("")}
        <span class="mp-pick"><input type="search" data-ippq="1" placeholder="이름으로 찾아 넣기" value="${esc(E.pq)}" autocomplete="off">${E.pq.trim()?`<div class="mp-pl">${(IP.dir||[]).filter(p=>!E.share.people.includes(p.email)&&(p.name.includes(E.pq.trim())||(p.team_name||"").includes(E.pq.trim()))).slice(0,8).map(p=>`<button type="button" data-ipshadd="${esc(p.email)}">${esc(p.name)} <span class="dim">${esc(p.team_name||"")}</span></button>`).join("")||'<div class="dim">찾는 사람이 없어요</div>'}</div>`:""}</span></div></div>`}
function ipTopicEditHtml(){const E=IP.edit,P=typeof PJ!=="undefined"?(PJ.list||[]):[];
  return `<div class="ip-edit"><h2>${E.id?"시트 설정":"새 시트"}</h2><p class="hint">시트 하나 = 엑셀의 시트 탭 하나예요. 예: <b>주간 공정 회의</b> · <b>PKMR 사업 (구매팀)</b>. 위쪽 시트 탭에서 골라 그 이슈만 봐요.</p>${E.err?`<div class="mp-err">${esc(E.err)}</div>`:""}
    <label class="mp-f"><span>이름</span><input data-ipe="name" maxlength="60" value="${esc(E.name)}" placeholder="예: 주간 공정 회의"></label>
    <div class="mp-row2"><label class="mp-f grow"><span>주관 부서 <em class="dim">이 부서는 늘 봐요</em></span><select data-ipe="team_id">${ipTeamOpts(E.team_id,"없음")}</select></label>
      <label class="mp-f grow"><span>📐 사업 연결 <em class="dim">선택</em></span><select data-ipe="project_id"><option value="">연결 안 함</option>${P.map(p=>`<option value="${esc(p.id)}"${p.id===E.project_id?" selected":""}>${esc(p.data.name)}</option>`).join("")}${E.project_id&&!P.some(p=>p.id===E.project_id)?`<option value="${esc(E.project_id)}" selected>(연결된 사업)</option>`:""}</select></label></div>
    <label class="mp-f"><span>설명 <em class="dim">선택 (예: 매주 화요일 생산본부 공정 회의)</em></span><input data-ipe="body" maxlength="200" value="${esc(E.body)}"></label>
    ${ipShareHtml(E,"여기 고른 곳은 이 시트의 이슈를 모두 봐요 (공정 회의라면 참석 부서들). 고르지 않으면 이슈마다 관련 부서만 봐요")}
    ${E.id?`<label class="chk ip-arch"><input type="checkbox" data-ipe="archived"${E.archived?" checked":""}> 보관 — 시트 탭에서 숨겨요 (이슈는 그대로 '전체'에서 보여요)</label>`:""}
    <div class="mp-foot"><button type="button" class="btn" data-ipa="cancel">취소</button><button type="button" class="btn primary" data-ipa="save"${IP.busy?" disabled":""}>${IP.busy?"저장 중…":E.id?"저장":"시트 만들기"}</button></div></div>`}
async function ipTopicSave(){const E=IP.edit;E.name=String(E.name||"").trim();if(!E.name){E.err="시트 이름을 적어 주세요";ipRender();return}
  const p={id:E.id||ipNewId("tp"),name:E.name,body:String(E.body||"").trim(),team_id:E.team_id||"",project_id:E.project_id||"",share:E.share};if(E.id)p.archived=!!E.archived;
  IP.busy=true;ipRender();
  try{await api.itsTopicSave(p);IP.edit=null;ITS.busy=false;await F("itsLoad");ipTopicSet(E.archived?"":p.id);IP.tab="open";toast(E.id?"시트를 바꿨어요":`📋 '${p.name}' 시트를 만들었어요. 여기서 쓰는 새 이슈는 이 시트에 들어가요`)}
  catch(x){E.err=(x&&x.hint)||errText(x)}finally{IP.busy=false;ipRender()}}
async function ipSave(){const E=IP.edit;if(IP.busy)return;if(E.kind==="topic")return ipTopicSave();E.title=E.title.trim();
  if(E.acts)E.acts=E.acts.filter(a=>a.team_id||a.task.trim()||a.owner_email||a.due);
  const bad=!E.title?"이슈 사항을 적어 주세요":E.acts&&!E.acts.length?"Action by 를 한 줄 이상 골라 주세요":E.acts&&E.acts.some(a=>!a.team_id)?"Action by 를 골라 주세요":"";
  if(bad){E.err=bad;if(E.acts&&!E.acts.length)E.acts.push(ipNewRow());ipRender();return}
  const p={id:E.id||ipNewId("t"),topic_id:E.topic_id||"",title:E.title,customer:E.customer.trim(),
    acts:E.acts?E.acts.map(a=>({id:a.id,team_id:a.team_id,task:a.task.trim()||E.title,due:a.due||"",owner_email:a.owner_email||"",req_team:E.req_team||ipMyTeam()})):[]};
  if(!E.id)p.req_team=E.req_team||ipMyTeam();
  IP.busy=true;ipRender();
  try{const r=await api.itsSave(p);IP.edit=null;if(!E.id)IP.blank={task:"",team_id:"",owner_email:"",due:"",req_team:IP.blank.req_team};const id=(r&&r.id)||p.id;ITS.busy=false;await F("itsLoad");if(!E.id){IP.tab="open";IP.focus=null}toast("🧾 이슈를 넣었어요. Action by 부서에 알려져요");F("itsSeen",itsI(id));if(!E.id){const f=itsActsOf(id)[0];if(f)ipScrollTo(f.id)}}
  catch(x){E.err=(x&&x.hint)||errText(x)}finally{IP.busy=false;ipRender()}}
/* ---------- 이벤트 ---------- */
async function ipDo(fn,ok){if(IP.busy)return false;IP.busy=true;try{await fn();ITS.busy=false;await F("itsLoad");if(ok)toast(ok);return true}catch(x){toast((x&&x.hint)||errText(x));return false}finally{IP.busy=false;ipRender()}}
async function ipClick(e){const t=e.target,E=IP.edit;
  const a=t.closest("[data-ipa]");if(a){const k=a.dataset.ipa;
    if(k==="close"){closeItsPage();return}
    if(k==="shut"){IP.view=null;ipRender();return}
    if(k==="unfocus"){IP.focus=null;ipRender();return}
    if(k==="unsort"){IP.sort=null;ipRender();return}
    if(k==="topicnew"){IP.edit=ipTopicNew();IP.view=null;IP.draft=null;ipRender();const f=$("itsPage").querySelector('[data-ipe="name"]');if(f)f.focus();return}
    if(k==="topicedit"){const t=ipTopicOf(ipCurTopic());if(t){IP.edit=ipTopicDraft(t);IP.view=null;ipRender()}return}

    if(k==="blanksave"){ipBlankSave();return}
    if(k==="blankclear"){IP.blank={task:"",team_id:"",owner_email:"",due:"",req_team:IP.blank.req_team};ipRender();return}
    if(k==="blankmore"){const B=IP.blank,D=ipDraftOf(null);D.title=String(B.task||"").trim();Object.assign(D.acts[0],{team_id:B.team_id||"",owner_email:B.owner_email||"",due:B.due||""});D.req_team=B.req_team||ipMyTeam();IP.edit=D;IP.view=null;IP.draft=null;ipRender();const f=$("itsPage").querySelector('[data-ipe="title"]');if(f){f.focus();try{f.setSelectionRange(f.value.length,f.value.length)}catch(_){}}return}
    if(k==="new"){IP.edit=ipDraftOf(null);IP.view=null;IP.draft=null;ipRender();const f=$("itsPage").querySelector('[data-ipe="title"]');if(f)f.focus();return}
    if(k==="cancel"){IP.edit=null;ipRender();return}
    if(k==="save"){ipSave();return}
    if(k==="actadd"&&E){E.acts.push(ipNewRow());ipRender();const r=$("itsPage").querySelectorAll('[data-ipa2="ab"]');if(r.length)r[r.length-1].focus();return}
    if(k==="draftcancel"){IP.draft=null;ipRender();return}
    if(k==="draftsave"){ipDraftSave();return}
    if(k==="rowcancel"){IP.erow=null;ipRender();return}
    if(k==="rowsave"){ipRowSave();return}
    if(k==="anscancel"){IP.ans=null;ipRender();return}
    if(k==="ans"){ipAnswer();return}
    return}
  const tp=t.closest("[data-iptopic]");if(tp){ipTopicSet(tp.dataset.iptopic);IP.view=null;IP.focus=null;IP.draft=null;ipFlip(ipRender);return}
  const lt=t.closest("[data-ipltab]");if(lt){IP.ltab=lt.dataset.ipltab;ipRender();return}
  const om=t.closest("[data-ipom]");if(om){if(om.dataset.ipom!==ipOrdMode()){ipOrdModeSet(om.dataset.ipom);IP.sort=null;ipFlip(ipRender);const sh=$("itsPage").querySelector(".ip-sheet");if(sh)sh.scrollTop=0}return}
  const dn=t.closest("[data-ipdone]");if(dn){if(dn.dataset.ipdone!==ipDone()){ipDoneSet(dn.dataset.ipdone);ipFlip(ipRender)}return}
  const so=t.closest("[data-ipsort]");if(so){const k=so.dataset.ipsort,S=IP.sort;IP.sort=!S||S.k!==k?{k,dir:1}:S.dir>0?{k,dir:-1}:null;ipRender();return}
  const tb=t.closest("[data-iptab]");if(tb){IP.tab=tb.dataset.iptab;IP.view=null;IP.focus=null;IP.draft=null;ipRender();return}
  const fo=t.closest("[data-ipfocus]");if(fo){const id=fo.dataset.ipfocus;IP.focus=IP.focus===id?null:id;ipRender();return}
  const jp=t.closest("[data-ipjump]");if(jp){const id=jp.dataset.ipjump;IP.view=null;IP.focus=id;ipRender();ipScrollTo(id);return}
  const op=t.closest("[data-ipopen]");if(op){IP.view=op.dataset.ipopen;ipRender();F("itsSeen",itsI(IP.view));return}
  const ex=t.closest("[data-ipexp]");if(ex){const id=ex.dataset.ipexp;IP.exp.has(id)?IP.exp.delete(id):IP.exp.add(id);ipRender();return}
  const an=t.closest("[data-ipans]");if(an){IP.ans=an.dataset.ipans;IP.ansBody="";IP.ansDone=false;IP.draft=null;IP.erow=null;ipRender();const ta=$("itsPage").querySelector("[data-ipabody]");if(ta)ta.focus();return}
  const fl=t.closest("[data-ipfollow]");if(fl){const a=itsRowOf(fl.dataset.ipfollow);if(!a)return;IP.draft={its:a.its_id,parent:a.id,task:"",team_id:"",owner_email:"",due:"",req_team:a.team_id||ipMyTeam()};IP.erow=null;IP.ans=null;ipRender();const f=$("itsPage").querySelector('[data-ipd="task"]');if(f)f.focus();return}
  const edb=t.closest("[data-ipedit]");if(edb){const a=itsRowOf(edb.dataset.ipedit);if(!a)return;IP.erow={id:a.id,its:a.its_id,task:a.task,team_id:a.team_id,owner_email:String(a.owner_email||"").toLowerCase(),due:a.due||"",req_team:a.req_team||"",topic_id:(itsI(a.its_id)||{}).topic_id||"",root:!a.parent_id};IP.draft=null;IP.ans=null;ipRender();return}
  const cg=t.closest("[data-ipchg]");if(cg){IP.own=cg.dataset.ipchg;ipRender();const sl=$("itsPage").querySelector(`[data-ipown="${CSS.escape(IP.own)}"]`);if(sl)sl.focus();return}
  const cl=t.closest("[data-ipclaim]");if(cl){ipDo(()=>api.itsActSet(cl.dataset.ipclaim,{owner_email:ipMe()}),"내가 맡았어요. 이제 답변을 적을 수 있어요");return}
  const sv=t.closest("[data-ipst]");if(sv){const [id,s]=sv.dataset.ipst.split("|");ipDo(()=>api.itsActSet(id,{status:s}),{done:"조치 완료로 바꿨어요. 요청자가 확인하고 종료해요",doing:"다시 진행으로 바꿨어요",open:"다시 열었어요. 이어서 쓸 수 있어요"}[s]);return}
  const cz=t.closest("[data-ipclose]");if(cz){if(cz.dataset.arm!=="1"){cz.dataset.arm="1";cz.textContent="한 번 더";setTimeout(()=>{if(cz.isConnected){cz.dataset.arm="";cz.textContent="종료"}},3000);return}
    ipDo(()=>api.itsActSet(cz.dataset.ipclose,{status:"closed"}),"종료했어요. 다시 생기면 '다시 열기'나 '↳ 이어서'로 이어 가요");return}
  const pl=t.closest("[data-ippull]");if(pl){F("itsPullAct",pl.dataset.ippull);return}
  const pj=t.closest("[data-ippj]");if(pj){const id=pj.dataset.ippj;closeItsPage();F("pjOpen",id);return}
  if(!E)return;
  const ad=t.closest("[data-ipadel]");if(ad){E.acts.splice(+ad.dataset.ipadel,1);$("itsPage").querySelectorAll("[data-ipai]").forEach(r=>r.remove());ipRender();return}
  const su=t.closest("[data-ipshu]");if(su){const id=su.dataset.ipshu,L=E.share.units;E.share.units=L.includes(id)?L.filter(x=>x!==id):[...L,id];ipRender();return}
  const sh=t.closest("[data-ipsht]");if(sh){const id=sh.dataset.ipsht,L=E.share.teams;E.share.teams=L.includes(id)?L.filter(x=>x!==id):[...L,id];ipRender();return}
  const sa=t.closest("[data-ipshadd]");if(sa){if(!E.share.people.includes(sa.dataset.ipshadd))E.share.people.push(sa.dataset.ipshadd);E.pq="";ipRender();return}
  const sp=t.closest("[data-ipshp]");if(sp){E.share.people=E.share.people.filter(x=>x!==sp.dataset.ipshp);ipRender();return}}
async function ipBlankSave(){const B=IP.blank;B.task=String(B.task||"").trim();if(!B.task){toast("이슈 사항을 적어 주세요");return}if(!B.team_id){toast("Action by 를 골라 주세요");const n=$("itsPage").querySelector('[data-ipb="ab"]');if(n)n.focus();return}
  const tid=ipNewId("t"),rid=ipNewId("r"),ok=await ipDo(()=>api.itsSave({id:tid,topic_id:ipCurTopic(),title:B.task,req_team:B.req_team||ipMyTeam(),acts:[{id:rid,team_id:B.team_id,task:B.task,due:B.due||"",owner_email:B.owner_email||"",req_team:B.req_team||ipMyTeam()}]}),"🧾 새 이슈를 넣었어요. Action by 부서에 알려져요");
  if(ok){IP.blank={task:"",team_id:"",owner_email:"",due:"",req_team:IP.blank.req_team};IP.tab=IP.tab==="closed"?"open":IP.tab;ipRender();const n=$("itsPage").querySelector('[data-ipb="task"]');if(n)n.focus()}}
/* 끌어 옮기기: 같은 단계(형제 줄)끼리 순서 바꾸기, 묶음의 첫 단계 줄을 다른 묶음 위 · 아래로 놓으면 묶음 순서 바꾸기 — 내 화면 순서만 (localStorage) */
function ipDragInfo(id){const a=itsRowOf(id);return a?{a,key:a.its_id+":"+(a.parent_id&&itsRowOf(a.parent_id)&&itsRowOf(a.parent_id).its_id===a.its_id?a.parent_id:"")}:null}
// 끌기 시작할 때 자리 재기: 같은 단계 줄 덩어리(줄 + 아래 이어진 줄) · (첫 단계 줄이면) 묶음 덩어리
function ipDragGeo(pg,id){const S=ipDragInfo(id),sh=pg.querySelector(".ip-sheet");if(!S||!sh)return null;const rows=[...pg.querySelectorAll("tr[data-iprow]")];
  const base=sh.getBoundingClientRect().top-sh.scrollTop,geo=r=>{const b=r.getBoundingClientRect();return {el:r,top:b.top-base,h:b.height}};
  const blk=(id,rs)=>({id,rows:rs,top:rs[0].top,h:rs[rs.length-1].top+rs[rs.length-1].h-rs[0].top});
  const tr=rows.filter(r=>r.dataset.its===S.a.its_id),sib=[];
  tr.forEach((r,k)=>{if(ipDragInfo(r.dataset.iprow).key!==S.key)return;const d=+r.dataset.d,L=[r];for(let j=k+1;j<tr.length&&+tr[j].dataset.d>d;j++)L.push(tr[j]);sib.push(blk(r.dataset.iprow,L.map(geo)))});
  let th=null;if(S.key.endsWith(":")){const m=new Map();rows.forEach(r=>{const t=r.dataset.its;if(!m.has(t))m.set(t,[]);m.get(t).push(geo(r))});th=[...m].map(([t,rs])=>blk(t,rs))}
  const g0=geo(tr[0]),g1=geo(tr[tr.length-1]);return {id,S,sh,sib,th,tTop:g0.top,tBot:g1.top+g1.h,mode:null,ord:null,sig:""}}
function ipDragMove(G,clientY){const py=clientY-(G.sh.getBoundingClientRect().top-G.sh.scrollTop);let mode=null,B=null,src=null;
  if(py>=G.tTop-6&&py<=G.tBot+6&&G.sib.length>1){mode="sib";B=G.sib;src=G.id}
  else if(G.th&&G.th.length>1&&(py<G.tTop||py>G.tBot)){mode="th";B=G.th;src=G.S.a.its_id}
  if(!mode){ipDragReset(G);return false}
  const si=B.findIndex(b=>b.id===src),rest=B.filter((b,k)=>k!==si);let ins=rest.filter(b=>b.top+b.h/2<py).length;
  const ord=[...rest];ord.splice(ins,0,B[si]);const sig=mode+":"+ord.map(b=>b.id).join(",");if(sig===G.sig)return true;
  if(G.mode&&G.mode!==mode)ipDragReset(G);G.sig=sig;G.mode=mode;G.ord=ord.map(b=>b.id);
  let y=B[0].top;const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  ord.forEach(b=>{const dy=y-b.top;b.rows.forEach(r=>{r.el.style.transition=rm?"none":"transform .24s cubic-bezier(.2,.8,.2,1)";r.el.style.transform=dy?`translateY(${dy}px)`:""});y+=b.h});
  return true}
function ipDragReset(G){if(!G)return;[...(G.sib||[]),...(G.th||[])].forEach(b=>b.rows.forEach(r=>{r.el.style.transition="transform .24s cubic-bezier(.2,.8,.2,1)";r.el.style.transform=""}));G.mode=null;G.ord=null;G.sig=""}
// 놓기: 내 화면 순서에 적고, 지금 보이는 자리(미리 보기)에서 새 자리로 자연스럽게
function ipDragApply(G){if(!G||!G.mode||!G.ord)return false;const O=ipOrd();
  if(G.mode==="sib"){const before=G.sib.map(b=>b.id).join(",");if(before===G.ord.join(","))return false;O.rows=O.rows||{};O.rows[G.S.key]=G.ord;ipOrdSet(O);return true}
  const before=G.th.map(b=>b.id).join(",");if(before===G.ord.join(","))return false;const all=(O.threads||[]).filter(x=>!G.ord.includes(x));O.threads=[...G.ord,...all];ipOrdSet(O);return true}
function ipFlip(fn){const pg=$("itsPage"),pos={};pg.querySelectorAll("tr[data-iprow]").forEach(r=>pos[r.dataset.iprow]=r.getBoundingClientRect().top);fn();
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  pg.querySelectorAll("tr[data-iprow]").forEach(r=>{const o=pos[r.dataset.iprow];if(o==null){r.classList.add("ip-in");setTimeout(()=>r.classList.remove("ip-in"),400);return}const d=o-r.getBoundingClientRect().top;if(!d)return;
    r.style.transform=`translateY(${d}px)`;r.style.transition="none";requestAnimationFrame(()=>requestAnimationFrame(()=>{r.style.transition="transform .34s cubic-bezier(.2,.8,.2,1)";r.style.transform="";setTimeout(()=>{r.style.transition=""},380)}))})}
function ipDragBind(pg){let G=null;
  const end=()=>{pg.querySelectorAll("tr.drag").forEach(x=>x.classList.remove("drag"));pg.classList.remove("ip-dragging");IP.drag=null};
  pg.addEventListener("dragstart",e=>{const g=e.target.closest&&e.target.closest("[data-ipdrag]");if(!g)return;IP.drag=g.dataset.ipdrag;G=ipDragGeo(pg,IP.drag);
    e.dataTransfer.effectAllowed="move";try{e.dataTransfer.setData("text/plain",IP.drag)}catch(_){}
    const tr=g.closest("tr");if(tr){try{e.dataTransfer.setDragImage(tr,20,20)}catch(_){}
      // 끄는 줄(아래 이어진 줄 포함)은 자리 표시로 흐리게 — 그림을 뜬 다음에
      requestAnimationFrame(()=>{pg.classList.add("ip-dragging");const b=G&&G.sib.find(x=>x.id===IP.drag);(b?b.rows.map(r=>r.el):[tr]).forEach(x=>x.classList.add("drag"))})}});
  pg.addEventListener("dragover",e=>{if(!IP.drag||!G)return;if(ipDragMove(G,e.clientY)){e.preventDefault();e.dataTransfer.dropEffect="move"}});
  pg.addEventListener("drop",e=>{if(!IP.drag||!G)return;e.preventDefault();const g=G;G=null;end();
    if(g.mode==="th"){g.th.filter(b=>b.id===g.S.a.its_id).forEach(b=>b.rows.forEach(r=>r.el.classList.add("drag")))}
    if(ipDragApply(g))ipFlip(ipRender);else ipDragReset(g)});
  pg.addEventListener("dragend",()=>{if(G){ipDragReset(G);G=null}end()})}
async function ipDraftSave(){const D=IP.draft;if(!D)return;D.task=String(D.task||"").trim();if(!D.task){toast("이슈 사항을 적어 주세요");return}if(!D.team_id){toast("Action by 를 골라 주세요");return}
  const id=ipNewId("r"),ok=await ipDo(()=>api.itsRowAdd({its_id:D.its,id,parent_id:D.parent||null,team_id:D.team_id,task:D.task,due:D.due||"",owner_email:D.owner_email||"",req_team:D.req_team||ipMyTeam()}),"↳ 이어서 새 이슈를 넣었어요. 연결선으로 이어져요");
  if(ok){IP.draft=null;IP.focus=id;ipRender();ipScrollTo(id)}}
async function ipRowSave(){const R=IP.erow;if(!R)return;if(!String(R.task).trim()){toast("이슈 사항을 적어 주세요");return}if(!R.team_id){toast("Action by 부서를 골라 주세요");return}
  const i=itsI(R.its),mv=R.root&&i&&(i.topic_id||"")!==(R.topic_id||""),p={id:R.its,acts:[{id:R.id,team_id:R.team_id,task:String(R.task).trim(),due:R.due||"",owner_email:R.owner_email||"",req_team:R.req_team||""}]};
  if(mv)p.topic_id=R.topic_id||"";const ok=await ipDo(()=>api.itsSave(p),mv?"고치고 시트를 옮겼어요":"고쳤어요");if(ok){IP.erow=null;ipRender()}}
async function ipAnswer(){const id=IP.ans,a=itsRowOf(id),b=String(IP.ansBody||"").trim();if(!a)return;if(!b){toast("답변을 적어 주세요");return}
  const ok=await ipDo(()=>api.itsLogAdd({id:ipNewId("l"),its_id:a.its_id,act_id:a.id,body:b,done:!!IP.ansDone}),IP.ansDone?"답변을 적고 조치 완료로 바꿨어요":"답변을 적었어요");
  if(ok){IP.ans=null;IP.ansBody="";IP.ansDone=false;ipRender()}}
function ipInput(e){const t=e.target,E=IP.edit;
  if(t.dataset.iptq){if(e.isComposing)return;IP.tq=t.value;const pos=t.selectionStart;ipRender();const q=$("itsPage").querySelector("[data-iptq]");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}return}
  if(t.dataset.ipq){if(e.isComposing)return;IP.q=t.value;const pos=t.selectionStart;ipRender();const q=$("itsPage").querySelector("[data-ipq]");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}return}
  if(t.dataset.ipabody){IP.ansBody=t.value;return}
  if(t.dataset.ipb&&t.tagName==="INPUT"){const B=IP.blank;B[t.dataset.ipb]=t.value;const tr=t.closest("tr"),bt=tr&&tr.querySelector('[data-ipa="blanksave"]');if(tr)tr.classList.toggle("has",!!(B.task||B.team_id||B.due));if(bt)bt.disabled=!String(B.task||"").trim()||IP.busy;return}
  if(t.dataset.ipd&&IP.draft&&t.tagName==="INPUT"){IP.draft[t.dataset.ipd]=t.value;return}
  if(t.dataset.ipe2&&IP.erow&&t.tagName==="INPUT"){IP.erow[t.dataset.ipe2]=t.value;return}
  if(!E)return;
  if(t.dataset.ipe&&t.tagName!=="SELECT"&&t.type!=="checkbox"){E[t.dataset.ipe]=t.value;return}
  const r=t.closest("[data-ipai]");if(r&&t.dataset.ipa2&&t.tagName==="INPUT"){E.acts[+r.dataset.ipai][t.dataset.ipa2]=t.value;return}
  if(t.dataset.ippq){E.pq=t.value;if(e.isComposing)return;const pos=t.selectionStart;ipRender();const q=$("itsPage").querySelector("[data-ippq]");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}}}
document.addEventListener("compositionend",e=>{const t=e.target;if(!IP.open||!t.closest||!t.closest("#itsPage"))return;if(t.dataset.ipq||t.dataset.ippq)ipInput({target:t,isComposing:false})},true);
function ipChange(e){const t=e.target,E=IP.edit;
  if(t.dataset.ipadone){IP.ansDone=t.checked;return}
  if(t.dataset.ipb){const B=IP.blank;if(t.dataset.ipb==="ab")ipAbSet(B,t.value);else B[t.dataset.ipb]=t.value;
    const tr=t.closest("tr"),bt=tr&&tr.querySelector('[data-ipa="blanksave"]');if(tr)tr.classList.toggle("has",!!(B.task||B.team_id||B.due));if(bt)bt.disabled=!String(B.task||"").trim()||IP.busy;
    if(t.dataset.ipb==="ab"){const n=$("itsPage").querySelector('[data-ipb="due"]');if(n)n.focus()}return}
  if(t.dataset.ipown){const id=t.dataset.ipown,v=t.value;IP.own=null;ipDo(()=>api.itsActSet(id,{owner_email:v||null}),v?`Action by 를 ${ipName(v)} 님으로 정했어요`:"Action by 를 비웠어요");return}
  if(t.dataset.ipd&&IP.draft){if(t.dataset.ipd==="ab")ipAbSet(IP.draft,t.value);else IP.draft[t.dataset.ipd]=t.value;return}
  if(t.dataset.ipe2&&IP.erow){if(t.dataset.ipe2==="ab")ipAbSet(IP.erow,t.value);else IP.erow[t.dataset.ipe2]=t.value;return}
  if(!E)return;
  if(t.dataset.ipe&&t.type==="checkbox"){E[t.dataset.ipe]=t.checked;return}
  if(t.dataset.ipe&&t.tagName==="SELECT"){E[t.dataset.ipe]=t.value;return}
  const r=t.closest("[data-ipai]");if(r&&t.dataset.ipa2){const a=E.acts[+r.dataset.ipai];if(t.dataset.ipa2==="ab")ipAbSet(a,t.value);else a[t.dataset.ipa2]=t.value}}
function ipKey(e){if(e.key==="Enter"&&e.target.matches&&e.target.matches("tr[data-iptopic]")){e.preventDefault();e.target.click();return}const t=e.target;if(e.isComposing)return;
  if(t.dataset&&t.dataset.ipabody&&e.key==="Enter"&&!e.shiftKey){e.preventDefault();IP.ansBody=t.value;ipAnswer();return}
  if(t.dataset&&t.dataset.ipb&&e.key==="Enter"){e.preventDefault();IP.blank[t.dataset.ipb]=t.value;if(!IP.blank.team_id){const n=$("itsPage").querySelector('[data-ipb="ab"]');if(n)n.focus();return}ipBlankSave();return}
  if(t.dataset&&t.dataset.ipd==="task"&&e.key==="Enter"){e.preventDefault();const n=$("itsPage").querySelector('[data-ipd="ab"]');if(n)n.focus();return}
  if(t.dataset&&t.dataset.ipe2==="task"&&e.key==="Enter"){e.preventDefault();ipRowSave();return}}
