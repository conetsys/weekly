/* rhy:se — 📅 납기 달력 (due.js · v4.6.0.1 · SQL 37 · 사업관리 탭, 열 때 불러옴)
   ▸ 화면은 '납기 한 건' 모양 하나만 그림:
       {id, src, kind, date:"YYYY-MM-DD", pid, team_id, team, code, name(사업 이름), customer, title(무엇), owner, done, status, qty}
   ▸ 데이터는 DC_SRC 목록에서 모아 합침. 지금:
       srv   = 서버 wk_due_list (SQL 37) — 회사 전체 사업의 사업 완료일 · 대공정 완료일 + wk_due_events(밖에서 들어온 납기)
       local = 서버 함수가 아직 없을 때만: 지금 볼 수 있는 사업(PJ.list)으로 대신
   ▸ 🏭 MES 붙일 때 (ideas/MES_연동.md):
       서버 함수가 wk_due_events 에 src='mes', kind='order_due'|'ship'|'outsource_due', code=사업 코드 로 채우면 이 화면은 그대로 보여 줌.
       새 종류가 생기면 DC_KIND 에 한 줄(이름 · 아이콘 · 색 · 몰림에 셀지). 사업 코드가 같은 사업관리 납품일과 날짜가 다르면 ⚠ 차이 (dcGap).
       브라우저에서 따로 가져올 곳이 생기면 DC_SRC 에 {id, label, load(from,to)} 한 줄 — 결과는 위 모양으로.
   ▸ 보는 범위: 🏢 회사 전체 = 사업 이름 · 코드 · 고객 · 팀 · 날짜만. 공정을 여는 건 그 사업을 볼 수 있는 팀만(PJ.list 에 있을 때만 [열기]). */
const DC_KIND={
  proj_end:     {t:"사업 완료",  i:"🏁",c:"pe",n:1},
  deliver:      {t:"납품",       i:"★", c:"dv",n:1},   // 이름에 납품 · 납기 · 출하 · 인도가 든 대공정
  phase_end:    {t:"대공정 완료",i:"◆", c:"ph",n:0},   // 많아서 기본은 숨김 · 몰림에 안 셈
  order_due:    {t:"수주 납기",  i:"📦",c:"od",n:1},   // ↓ MES (2027년 3월쯤)
  ship:         {t:"출고 예정",  i:"🚚",c:"sh",n:1},
  outsource_due:{t:"외주 납기",  i:"🔧",c:"os",n:1}};
const dcK=k=>DC_KIND[k]||{t:k||"기타",i:"•",c:"etc",n:1};
const DC_SRCN={pm:"사업관리",mes:"MES"};
const DC_HOT=[3,5];   // 한 주에 이만큼 넘으면 주황 · 빨강
const DC_SRC=[
  {id:"srv",label:"회사 전체",load:(f,t)=>api.dueList(f,t)}];
const DC={m:"",team:"",q:"",off:{phase_end:1},rows:[],key:"",busy:false,src:"",err:"",day:"",wk:""};

// 서버 함수가 없을 때: 지금 볼 수 있는 사업만
function dcLocal(f,t){const R=[],ok=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"")&&v>=f&&v<=t;
  (PJ.list||[]).forEach(p=>{const D=p.data||{},b={src:"pm",pid:p.id,team_id:p.team_id,team:teamName(p.team_id),code:D.code||"",name:D.name||"",customer:D.customer||""},T=pjTasks(p);
    if(ok(D.end))R.push(Object.assign({id:"pm:"+p.id+":end",kind:"proj_end",date:D.end,title:D.name||"",owner:pjName(p.owner_email),done:T.length>0&&T.every(x=>x.done_at)},b));
    (D.phases||[]).forEach(ph=>{if(ok(ph.due))R.push(Object.assign({id:"pm:"+ph.id,kind:"phase_end",date:ph.due,title:ph.name||"",owner:"",done:(ph.tasks||[]).length>0&&ph.tasks.every(x=>x.done_at)},b))})});
  return R}
const dcNorm=r=>Object.assign({},r,{kind:r.kind==="phase_end"&&/납품|납기|출하|인도|deliver/i.test(r.title||"")?"deliver":r.kind,date:String(r.date||"").slice(0,10)});

function dcMonth(){if(!DC.m)DC.m=todayKey.slice(0,7);const [y,m]=DC.m.split("-").map(Number),first=`${DC.m}-01`,last=keyOf(new Date(y,m,0));
  const g0=keyOf(mondayOf(parseKey(first))),g1=pjAdd(keyOf(mondayOf(parseKey(last))),6),now=keyOf(mondayOf(new Date()));
  return {y,m,first,last,g0,g1,now,s1:pjAdd(now,12*7-1)}}
async function dcLoad(force){const M=dcMonth(),f=M.g0<M.now?M.g0:M.now,t=M.g1>M.s1?M.g1:M.s1,key=f+"|"+t;
  if(!force&&(DC.key===key||DC.busy===key))return;DC.busy=key;DC.err="";
  try{const L=await Promise.all(DC_SRC.map(s=>s.load(f,t).then(R=>R.map(r=>Object.assign({src:s.id},r)))));DC.rows=L.flat().map(dcNorm);DC.src="srv"}
  catch(x){if(x&&x.nofn){DC.rows=dcLocal(f,t).map(dcNorm);DC.src="local"}else{DC.rows=[];DC.err=(x&&x.hint)||errText(x)}}
  DC.key=key;DC.busy=false;if(PJ.open&&PJ.view==="due")pjRender()}

const dcVis=()=>{const q=DC.q.trim().toLowerCase();return DC.rows.filter(r=>!DC.off[r.kind]&&(!DC.team||r.team_id===DC.team)&&(!q||[r.name,r.code,r.customer,r.title,r.team].some(v=>String(v||"").toLowerCase().includes(q))))};
// ⚠ 같은 사업 코드의 사업관리 납품(없으면 사업 완료)과 밖에서 들어온 납기가 다르면
function dcGap(r){if(r.src==="pm"||!r.code)return null;const P=DC.rows.filter(x=>x.src==="pm"&&x.code===r.code),b=P.find(x=>x.kind==="deliver")||P.find(x=>x.kind==="proj_end");
  if(!b||b.date===r.date)return null;const d=pjDiff(b.date,r.date);return `사업관리 ${dcK(b.kind).t} ${pjMD(b.date)}와 ${Math.abs(d)}일 ${d>0?"늦음":"빠름"}`}
const dcLate=r=>!r.done&&r.date<todayKey;
const dcHot=n=>n>=DC_HOT[1]?"bad":n>=DC_HOT[0]?"warn":"";
const dcCnt=(V,a,b)=>V.filter(r=>dcK(r.kind).n&&r.date>=a&&r.date<=b).length;

function dcHtml(){const M=dcMonth(),key=(M.g0<M.now?M.g0:M.now)+"|"+(M.g1>M.s1?M.g1:M.s1);
  if(DC.key!==key){setTimeout(()=>dcLoad(),0);if(!DC.rows.length)return `<div class="pj-empty">납기를 불러오는 중…</div>`}
  if(DC.err)return `<div class="pj-empty"><b>납기를 불러오지 못했어요</b>${esc(DC.err)}<br><br><button type="button" class="btn" data-due="reload">다시</button></div>`;
  const V=dcVis(),teams=[...new Map(DC.rows.filter(r=>r.team_id).map(r=>[r.team_id,r.team||teamName(r.team_id)])).entries()].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),"ko"));
  const kinds=[...new Set(["proj_end","deliver","phase_end",...DC.rows.map(r=>r.kind)])];
  // 앞으로 12주 몰림
  let strip="";for(let i=0;i<12;i++){const a=pjAdd(M.now,i*7),b=pjAdd(a,6),n=dcCnt(V,a,b),h=dcHot(n);
    strip+=`<button type="button" class="du-wk ${h}${DC.wk===a?" on":""}" data-duewk="${a}" title="${pjMD(a)}~${pjMD(b)} 납기 ${n}건"><i style="height:${Math.min(100,n*16+(n?8:0))}%"></i><b>${n||""}</b><span>${i===0?"이번 주":pjMD(a)}</span></button>`}
  // 월 달력
  const head=["월","화","수","목","금","토","일"].map((d,i)=>`<div class="du-h${i>4?" we":""}">${d}</div>`).join("");
  let grid="";for(let w=M.g0;w<=M.g1;w=pjAdd(w,7)){const n=dcCnt(V,w,pjAdd(w,6)),h=dcHot(n);
    grid+=`<div class="du-wn ${h}${DC.wk===w?" on":""}" title="이 주 납기 ${n}건">${n?`<b>${n}</b>건`:""}</div>`;
    for(let i=0;i<7;i++){const d=pjAdd(w,i),R=V.filter(r=>r.date===d),out=d.slice(0,7)!==DC.m;
      grid+=`<button type="button" class="du-c${out?" out":""}${i>4?" we":""}${d===todayKey?" today":""}${DC.day===d?" on":""}" data-dueday="${d}" aria-label="${pjMD(d)} 납기 ${R.length}건"><span class="du-d">${+d.slice(8)}</span>${R.slice(0,3).map(r=>{const k=dcK(r.kind);return `<span class="du-chip k-${k.c}${r.done?" done":""}${dcLate(r)?" late":""}"><em>${k.i}</em>${esc(r.name||r.title)}</span>`}).join("")}${R.length>3?`<span class="du-more">+${R.length-3}</span>`:""}</button>`}}
  // 목록: 고른 날 / 고른 주 / 이 달
  const [a,b,lab]=DC.day?[DC.day,DC.day,`${pjMD(DC.day)}`]:DC.wk?[DC.wk,pjAdd(DC.wk,6),`${pjMD(DC.wk)}~${pjMD(pjAdd(DC.wk,6))} 주`]:[M.first,M.last,`${M.m}월`],L=V.filter(r=>r.date>=a&&r.date<=b);
  const row=r=>{const k=dcK(r.kind),g=dcGap(r),can=r.pid&&pjProj(r.pid);
    return `<div class="du-r${r.done?" done":""}"><span class="du-rd mono">${pjMD(r.date)}<small>${["일","월","화","수","목","금","토"][parseKey(r.date).getDay()]}</small></span><span class="du-k k-${k.c}">${k.i} ${esc(k.t)}</span>
      <span class="du-rm"><b>${esc(r.name||r.title)}</b>${r.code?` <span class="mono dim">${esc(r.code)}</span>`:""}<span class="dim">${[r.kind!=="proj_end"&&r.title&&r.title!==r.name?esc(r.title):"",r.customer?esc(r.customer):"",r.team?esc(r.team):"",r.qty!=null?esc(r.qty)+"개":"",r.src!=="pm"?esc(DC_SRCN[r.src]||r.src):""].filter(Boolean).join(" · ")}</span>${g?`<span class="du-gap">⚠ ${esc(g)}</span>`:""}</span>
      <span class="du-rs">${r.done?`<span class="pj-tag ok">완료</span>`:dcLate(r)?`<span class="pj-tag bad">${-pjDiff(todayKey,r.date)}일 지남</span>`:`<span class="pj-tag dim">D-${pjDiff(todayKey,r.date)}</span>`}${can?`<button type="button" class="btn sm" data-pjopen="${esc(r.pid)}">열기</button>`:`<span class="du-lock" title="공정은 그 사업에 참여하는 팀만 열 수 있어요">🔒</span>`}</span></div>`};
  return `<div class="du">
    ${DC.src==="local"?`<p class="du-note">서버 준비 전이라 <b>지금 볼 수 있는 사업만</b> 보여요. 운영 관리자가 SQL 37 을 실행하면 🏢 회사 전체 납기가 보여요.</p>`:""}
    <div class="du-top"><div class="du-nav"><button type="button" class="btn sm ghost" data-due="prev" aria-label="지난달">◀</button><h3>${M.y}년 ${M.m}월</h3><button type="button" class="btn sm ghost" data-due="next" aria-label="다음 달">▶</button><button type="button" class="btn sm" data-due="today">오늘</button></div>
      <select id="duTeam" aria-label="팀"><option value="">🏢 회사 전체</option>${teams.map(([id,n])=>`<option value="${esc(id)}"${DC.team===id?" selected":""}>${esc(n)}</option>`).join("")}</select>
      <input id="duQ" type="search" placeholder="사업 · 코드 · 고객 찾기" value="${esc(DC.q)}" aria-label="찾기"></div>
    <div class="du-kinds" role="group" aria-label="보일 종류">${kinds.map(k=>{const K=dcK(k);return `<button type="button" class="du-kb k-${K.c}" data-duek="${esc(k)}" aria-pressed="${!DC.off[k]}">${K.i} ${esc(K.t)}</button>`}).join("")}<span class="du-scope" title="회사 전체에 사업 이름 · 코드 · 고객 · 팀 · 날짜만 보여요. 공정 내용은 그 사업에 참여하는 팀만 봐요.">🏢 회사 전체 · 납기만</span></div>
    <section class="du-strip" aria-label="앞으로 12주 납기 몰림"><div class="du-sh"><b>앞으로 12주</b><span class="dim">한 주에 ${DC_HOT[0]}건 이상 <i class="du-sw warn"></i> · ${DC_HOT[1]}건 이상 <i class="du-sw bad"></i> ${DC.off.phase_end?"· 대공정 완료는 세지 않음":""}</span></div><div class="du-bars">${strip}</div></section>
    <div class="du-cal"><div class="du-wn hd"></div>${head}${grid}</div>
    <section class="du-list"><div class="du-lh"><b>${esc(lab)} 납기 ${L.length}건</b>${DC.day||DC.wk?`<button type="button" class="btn sm ghost" data-due="all">${M.m}월 전체</button>`:""}</div>
      ${L.length?L.map(row).join(""):`<div class="du-empty">이 기간에 납기가 없어요</div>`}</section></div>`}

function dcClick(e){if(!e.target.closest("#projPage .du"))return false;const t=e.target;
  const b=t.closest("[data-due]");if(b){const k=b.dataset.due,M=dcMonth();
    if(k==="prev"||k==="next"){const d=new Date(M.y,M.m-1+(k==="next"?1:-1),1);DC.m=keyOf(d).slice(0,7);DC.day="";DC.wk=""}
    else if(k==="today"){DC.m=todayKey.slice(0,7);DC.day=todayKey;DC.wk=""}
    else if(k==="all"){DC.day="";DC.wk=""}
    else if(k==="reload")DC.key="";
    pjRender();return true}
  const d=t.closest("[data-dueday]");if(d){const v=d.dataset.dueday;DC.day=DC.day===v?"":v;DC.wk="";if(v.slice(0,7)!==DC.m&&DC.day)DC.m=v.slice(0,7);pjRender();return true}
  const w=t.closest("[data-duewk]");if(w){const v=w.dataset.duewk;DC.wk=DC.wk===v?"":v;DC.day="";if(DC.wk){const th=pjAdd(v,3);DC.m=th.slice(0,7)}pjRender();setTimeout(()=>{const l=document.querySelector("#projPage .du-list");if(l&&DC.wk)l.scrollIntoView({block:"nearest",behavior:"smooth"})},30);return true}
  const k=t.closest("[data-duek]");if(k){const v=k.dataset.duek;if(DC.off[v])delete DC.off[v];else DC.off[v]=1;pjRender();return true}
  return false}
document.addEventListener("click",e=>{if(typeof PJ!=="undefined"&&PJ.view==="due")dcClick(e)});   // feat-proj 가 고장 나도 다른 화면에 영향 없게
document.addEventListener("change",e=>{if(e.target.id==="duTeam"){DC.team=e.target.value;pjRender()}});
let dcQT=null;document.addEventListener("input",e=>{if(e.target.id!=="duQ")return;DC.q=e.target.value;clearTimeout(dcQT);dcQT=setTimeout(()=>{const s=e.target.selectionStart;pjRender();const q=$("duQ");if(q){q.focus();try{q.setSelectionRange(s,s)}catch(_){}}},250)});
