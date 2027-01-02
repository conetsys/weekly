/* rhy:se Weekly Plan — 관리 화면 (⚙ 관리를 누를 때 불러옴): 사람 · 조직도 · 팀 설정 · 회사 · 휴지통 */
/* ---------- 관리 화면 ---------- */
const adm={tab:"people",people:[],ov:{},fTeam:"",fState:"",q:"",bulk:false,grid:[],domain:"",imp:{}};
const isAdm=()=>!!(st.me&&st.me.is_admin);
const ogTab=()=>adm.tab==="org"||adm.tab==="reorg",ogEd=()=>adm.tab==="reorg";   // 🔀 v4.16.0.3: 조직도 = 보기만, 🔀 조직 개편 = 고치기
const isHR=()=>!!(st.me&&(st.me.is_admin||st.me.is_registrar));   // 👤 인사 담당(v4.1.0): 사람 · 조직도 · 팀 · 인사 기록 (회사 설정 · 사용 현황 · 휴지통은 관리자만)
async function openAdmin(){
  if(!isHR())return;
  closeAll();$("adminPanel").hidden=false;$("adTitle").textContent=isAdm()?"관리":"👤 인사 관리";
  // 열 때마다 처음 모양으로: 사람 탭, 필터·검색·등록 표 비우기
  Object.assign(adm,{org:null,org0:null,tab:"people",fTeam:"",fState:"",q:"",bulk:false,grid:[],imp:{},selTeam:null,newTeam:false,tdraft:null});
  $("adBody").innerHTML='<div class="adwrap"><p class="hint">불러오는 중…</p></div>';
  await loadAdmin();
}
async function loadAdmin(){
  try{
    const [pp,ov,tt]=await Promise.all([api.people(),api.overview(),api.teams()]);
    adm.people=pp;adm.ov=Object.fromEntries((ov||[]).map(o=>[o.email,o]));st.teams=tt;try{const us=await api.units();adm.units=us&&us.length?us:null}catch(_){adm.units=null}if(ogTab()){await loadOrg();if(ogEd())rdRestore()}
  }catch(e){$("adBody").innerHTML=`<div class="adwrap"><p class="err">관리 정보를 불러오지 못했어요. ${esc(errText(e))}</p></div>`;return}
  renderAdmin();
}
function pState(p){
  const o=adm.ov[p.email]||{};
  if(!p.active)return {k:"off",t:"퇴사"};
  if(o.lock_until&&new Date(o.lock_until)>new Date()){const m=Math.ceil((new Date(o.lock_until)-new Date())/60000);return {k:"lock",t:`잠김 (${m}분 남음)`}}
  if(p.must_change)return o.has_login?{k:"first",t:"처음 비밀번호 (초기화됨)"}:{k:"never",t:"처음 비밀번호 · 아직 로그인 안 함"};
  return {k:"ok",t:"사용 중"};
}
function renderAdmin(){$("adBody").classList.toggle("ogmode",ogTab()&&!(ogEd()&&adm.rs>1));
  document.querySelectorAll("#adTabs [data-ad]").forEach(b=>b.setAttribute("aria-selected",b.dataset.ad===adm.tab));
  $("adTabTeams").hidden=!isHR();$("adTabCo").hidden=!isAdm();$("adTabOrg").hidden=!isHR();$("adTabReorg").hidden=!isHR();$("adTabTrash").hidden=!isAdm();$("adTabUse").hidden=!isAdm();$("adTabHr").hidden=!isHR();
  $("adBody").innerHTML=`<div class="adwrap">${ogEd()?reorgHtml():adm.tab==="org"?orgHtml():adm.tab==="company"&&isAdm()?companyHtml():adm.tab==="teams"?teamsHtml():adm.tab==="hrlog"?hrLogHtml():adm.tab==="trash"&&isAdm()?trashHtml():adm.tab==="usage"&&isAdm()?useHtml():peopleHtml()}</div>`;
  if(adm.bulk)gRefresh();
}
function peopleHtml(){
  const all=adm.people,cnt=k=>all.filter(p=>pState(p).k===k).length;
  const firstN=cnt("first")+cnt("never");
  let rows=all.filter(p=>(!adm.fTeam||p.team_id===adm.fTeam)&&(!adm.fState||(adm.fState==="first"?["first","never"].includes(pState(p).k):pState(p).k===adm.fState))&&(!adm.q||(p.name+" "+p.email).toLowerCase().includes(adm.q.toLowerCase())));
  const so=adm.pSort||{},rec=adm.recent||[],ri=p=>{const i=rec.indexOf(p.email);return i<0?1e9:i};
  const sv={name:p=>p.name,email:p=>p.email,unit:p=>pUnitLabel(p)||"",perm:p=>(p.is_admin?0:p.is_registrar?1:p.role==="leader"?2:3),state:p=>pState(p).t,login:p=>(adm.ov[p.email]||{}).last_login||""};
  if(so.key&&sv[so.key])rows.sort((a,b)=>{const x=sv[so.key](a),y=sv[so.key](b);return (typeof x==="number"?x-y:String(x).localeCompare(String(y),"ko"))*so.dir||personOrder(a,b)});
  else rows.sort((a,b)=>ri(a)-ri(b)||(a.active?0:1)-(b.active?0:1)||(st.teams.findIndex(t=>t.id===a.team_id)-st.teams.findIndex(t=>t.id===b.team_id))||personOrder(a,b));
  const sb_=(k,l,n)=>`<button type="button" data-fst="${k}" aria-pressed="${adm.fState===k}"><b>${n}</b>${l}</button>`;
  return `
  <div class="adstat">${sb_("","전체",all.length)}${sb_("first","처음 비밀번호 그대로",firstN)}${sb_("lock","잠김",cnt("lock"))}${sb_("off","퇴사",cnt("off"))}</div>
  <div class="adbar">
    <select class="sel" id="adTeamF" aria-label="소속으로 보기"><option value="">모든 소속</option>${st.teams.map(t=>`<option value="${esc(t.id)}"${adm.fTeam===t.id?" selected":""}>${esc(t.name)}</option>`).join("")}</select>
    <input class="search" type="search" id="adQ" placeholder="이름·메일 검색" value="${esc(adm.q)}" aria-label="이름이나 메일로 찾기">
    <span class="spacer"></span>
    <button class="btn primary" type="button" data-adact="bulk"${adm.bulk?" hidden":""}>＋ 인원 추가</button>
  </div>
  ${adm.bulk?gridCardHtml():""}
  ${firstN?`<p class="hint" style="margin:0">처음 비밀번호(0426) 그대로인 사람이 ${firstN}명 있어요. 0426은 모두가 아는 번호라, 빨리 로그인해서 바꾸도록 안내해 주세요.</p>`:""}
  ${peopleTable(rows)}`;
}
function peopleTable(rows,emptyMsg){
  return `<div class="adtbl"><table class="ptbl"><colgroup><col style="width:124px"><col style="width:230px"><col style="width:160px"><col><col style="width:210px"><col style="width:150px"><col style="width:190px"></colgroup>
    <thead><tr>${[["name","이름"],["email","회사 메일"],["unit","소속"],["perm",'권한 <span class="hint" style="font-weight:400">(체크하면 바로 저장)</span>'],["state","상태"],["login","마지막 로그인"]].map(([k,l])=>{const so=adm.pSort||{},on=so.key===k;
      return `<th class="psort${on?" on":""}" data-psort="${k}" aria-sort="${on?(so.dir>0?"ascending":"descending"):"none"}" title="눌러서 정렬">${l}<i>${on?(so.dir>0?"▲":"▼"):"↕"}</i></th>`}).join("")}<th style="text-align:right">관리</th></tr></thead>
    <tbody>${rows.map(p=>{const s_=pState(p),o=adm.ov[p.email]||{},lockOk=!isAdm()&&p.is_admin,pinNo=!isAdm()&&(p.is_registrar||p.email===st.me.email||!!(CO&&CO.ceo&&CO.ceo.email&&String(CO.ceo.email).toLowerCase()===String(p.email).toLowerCase())),isNew=(adm.recent||[]).includes(p.email);
      return `<tr class="${p.active?"":"off"}${isNew?" pnew":""}">
        <td><b>${esc(p.name)}</b>${p.email===st.me.email?'<span class="rtag">나</span>':""}${CO&&CO.ceo&&CO.ceo.email&&String(CO.ceo.email).toLowerCase()===String(p.email).toLowerCase()?'<span class="rtag ceo" title="조직도 맨 위 대표이사 칸과 연결된 계정 (모든 팀 보기 · 대표이사 코멘트 · 사업 결재)">대표</span>':""}${isNew?'<span class="rtag new">새로 등록</span>':""}</td>
        <td class="em" title="${esc(p.email)}">${esc(p.email)}</td><td>${esc(pUnitLabel(p)||"-")}</td><td>${permBoxes(p,lockOk)}</td>
        <td><span class="sdot ${s_.k}">${esc(s_.t)}</span></td>
        <td class="mono" style="font-size:12px">${o.last_login?esc(fmtDT(o.last_login)):"-"}</td>
        <td><div class="acts">${s_.k==="lock"?`<button class="btn" type="button" data-unlock="${esc(p.email)}">잠금 풀기</button>`:""}${p.active&&!lockOk&&!pinNo&&s_.k!=="never"?`<button class="btn" type="button" data-reset="${esc(p.email)}">0426 초기화</button>`:""}${lockOk?'<span class="hint" style="margin:0">운영 관리자만 수정</span>':`<button class="btn" type="button" data-edit="${esc(p.email)}">수정</button>`}</div></td></tr>`}).join("")||`<tr><td colspan="7" class="hint">${esc(emptyMsg||"조건에 맞는 사람이 없어요.")}</td></tr>`}</tbody>
  </table></div>`;
}
/* ----- 권한 체크박스 (사람 목록) ----- */
function permBoxes(p,lockOk){
  const self=p.email===st.me.email,off=!p.active||lockOk;
  const box=(k,label,on,dis,tip)=>`<label class="pchk${dis?" dis":""}" title="${esc(tip||"")}"><input type="checkbox" data-perm="${k}" data-em="${esc(p.email)}"${on?" checked":""}${dis?" disabled":""}>${label}</label>`;
  return `<div class="pchks">${p.role==="leader"?`<span class="rtag" title="조직장은 조직도에서 정해요">${esc(wkLeadTitle(p.email,p.team_id,adm.units))}</span>`:""}${p.extra_team&&p.extra_team!==p.team_id?`<span class="rtag" title="겸직 팀 (사람 정보 수정에서 바꿔요)">🔀 ${esc(teamName(p.extra_team))}</span>`:""}${box("adm","운영 관리자",p.is_admin,off||!isAdm()||self,self?"내 운영 관리자 권한은 스스로 뺄 수 없어요":isAdm()?"회사 설정 · 사람 · 조직 · 공지를 맡아요 (직원 업무는 보지 않아요)":"운영 관리자만 바꿀 수 있어요")}${"is_exec" in p?box("exec","상위 조직장",!!p.is_exec,off||!isAdm(),"상위 조직장 (본부장 · 상무 · 전무 등): 아래 조직을 보고, 자기 업무 · 명함은 본인이 고른 공유 대상에게만 보여요. 조직도에서 팀 위 조직장이 아니어도 보게 할 때 켜요 (대표는 저절로)"):""}${"can_files" in p?box("files","📁 자료 올리기",!!p.can_files,off||!isAdm(),isAdm()?"📁 회사 자료실에 자료를 올리고, 자기가 올린 자료의 공유 대상을 정해요":"운영 관리자만 바꿀 수 있어요"):""}</div>`;
}
async function setPerm(email,k,on,el){
  const p=adm.people.find(x=>x.email===email);if(!p)return;
  const patch=k==="leader"?{role:on?"leader":"member"}:k==="exec"?{is_exec:on}:k==="files"?{can_files:on}:k==="sales"?{can_sales:on}:{is_admin:on};
  const what=k==="leader"?"팀장":k==="reg"?"등록 담당자":k==="exec"?"상위 조직장":k==="files"?"📁 자료 올리기":k==="sales"?"📈 영업 담당":"운영 관리자";
  el.disabled=true;
  try{await api.updatePerson(email,patch);Object.assign(p,patch);toast(`${p.name} 님 ${what} 권한을 ${on?"줬어요":"뺐어요"}`);renderAdmin();refreshSoon()}
  catch(x){el.checked=!on;el.disabled=false;toast(errText(x))}
}

/* ----- 여러 명 등록: 표에 직접 쓰거나 엑셀에서 붙여넣기 ----- */
const G_FIELDS=["email","name","team","adm"];
const gBlank=()=>({email:"",name:"",team:adm.gPreset||"",reg:false,adm:false});   // 소속은 "선택"에서 시작 (조직도에서 왔으면 그 조직)
function gDomain(){return (adm.domain||"").replace(/^@+/,"").trim()}
function gEmail(v){v=String(v||"").trim().toLowerCase();if(v&&!v.includes("@")&&gDomain())v+="@"+gDomain();return v}
function gridCardHtml(){
  if(!adm.grid.length)adm.grid=Array.from({length:5},gBlank);
  if(!adm.domain){try{adm.domain=localStorage.getItem("wk-mail-domain")||""}catch(_){}if(!adm.domain)adm.domain=(st.me.email.split("@")[1]||"")}
  return `<div class="adcard" id="gCard">
    <h3>인원 추가${adm.gFrom&&pU(adm.gFrom)?` <span class="hint" style="font-weight:400;margin:0">· ${esc(pU(adm.gFrom).name)}에서 시작 — 등록하면 조직도로 돌아가요</span>`:""}</h3>
    <p class="hint">한 명이든 여러 명이든 여기서 등록해요. 표에 바로 쓰거나, 엑셀에서 <b>메일 · 이름 · 소속</b> 칸을 복사해 <b>첫 칸을 누르고 붙여넣기(Ctrl+V)</b> 하세요. 소속은 팀 이름이나 <b>생산본부 &gt; 생산관리팀</b>처럼 적어요. 팀장·직책은 조직도에서 정해요. 이미 등록된 메일이면 이름·소속·권한만 바뀌고 비밀번호는 그대로예요.</p>
    <div class="adbar"><label for="adDomain" style="font-size:13px;font-weight:600">회사 메일 뒷부분</label><span class="mono">@</span><input id="adDomain" class="gdom" value="${esc(gDomain())}" placeholder="company.com" autocomplete="off"><span class="hint" style="margin:0">메일 칸에 아이디만 쓰면 이 주소가 자동으로 붙어요.</span></div>
    <div class="adtbl"><table class="gtbl"><thead><tr><th style="width:36px">#</th><th>회사 메일</th><th>이름</th><th>소속</th>${isAdm()?'<th class="c">운영 관리자</th>':""}<th>확인</th><th></th></tr></thead>
      <tbody id="gBody">${adm.grid.map(gRowHtml).join("")}</tbody></table></div>
    <div class="adbar"><button class="btn" type="button" data-adact="gadd">+ 5줄 더</button><button class="btn ghost" type="button" data-adact="gclear">표 비우기</button><span class="spacer"></span><span class="hint" id="gSum" style="margin:0"></span><button class="btn ghost" type="button" data-adact="bulkclose">${adm.gFrom?"← 조직도로":"닫기"}</button><button class="btn primary" type="button" data-adact="gcommit" id="gCommit" disabled>등록하기</button></div>
  </div>`;
}
function gRowHtml(r,i){
  const ck=(f)=>`<td class="c"><input type="checkbox" data-g="${i}:${f}"${r[f]?" checked":""} aria-label="${i+1}번째 줄 ${f==="leader"?"팀장":f==="reg"?"등록 담당자":"운영 관리자"}"></td>`;
  return `<tr data-gi="${i}"><td class="mono hint">${i+1}</td>
    <td><input data-g="${i}:email" value="${esc(r.email)}" placeholder="아이디 또는 메일" autocomplete="off" spellcheck="false" aria-label="${i+1}번째 줄 메일"></td>
    <td><input data-g="${i}:name" value="${esc(r.name)}" autocomplete="off" aria-label="${i+1}번째 줄 이름"></td>
    <td><select data-g="${i}:team" aria-label="${i+1}번째 줄 소속">${r.team?"":'<option value="" selected>선택</option>'}${pUnitOpts(r.team)}</select></td>
    ${isAdm()?ck("adm"):""}
    <td class="gst" data-gs="${i}"></td><td><button class="ib" type="button" data-gdel="${i}" aria-label="${i+1}번째 줄 지우기">✕</button></td></tr>`;
}
const gFilled=r=>!!(r.email.trim()||r.name.trim());
function gCheck(){
  const byEmail=Object.fromEntries(adm.people.map(p=>[p.email,p]));
  const cnt={};adm.grid.forEach(r=>{if(gFilled(r)){const e=gEmail(r.email);if(e)cnt[e]=(cnt[e]||0)+1}});
  return adm.grid.map(r=>{
    if(!gFilled(r))return {st:"empty",msg:""};
    const email=gEmail(r.email),pl=pPlace(r.team),team=st.teams.find(t=>t.id===pl.team_id);
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return {st:"err",msg:r.email.trim()?"메일 형식이 맞지 않아요":"메일이 비어 있어요",f:"email"};
    if(cnt[email]>1)return {st:"err",msg:"표 안에 같은 메일이 또 있어요",f:"email"};
    if(!r.name.trim())return {st:"err",msg:"이름이 비어 있어요",f:"name"};
    if(!team)return {st:"err",msg:"소속을 골라주세요",f:"team"};
    const ex=byEmail[email];
    const sameName=adm.people.find(p=>p.email!==email&&p.active&&p.team_id===team.id&&p.name===r.name.trim());
    const warn=sameName?` · 같은 팀에 같은 이름(${sameName.email})이 있어요`:"";
    if(!ex)return {st:"new",msg:"새로 등록"+warn,email};
    if(ex.is_admin&&!isAdm())return {st:"err",msg:"이미 등록된 운영 관리자예요 (운영 관리자만 수정)",f:"email"};
    const ch=[ex.name!==r.name.trim()?`이름 ${ex.name}→${r.name.trim()}`:"",(ex.team_id!==team.id||(adm.units&&(pUnitOf(ex)||"")!==(pl.unit_id||"")))?`소속 ${pUnitLabel(ex)||"-"}→${pUnitLabelId(pl.unit_id)||team.name}`:"",
      isAdm()&&!!ex.is_admin!==!!r.adm?(r.adm?"운영 관리자 지정":"운영 관리자 해제"):""].filter(Boolean);
    if(!ch.length)return {st:"same",msg:"이미 같은 정보로 등록돼 있어요",email};
    if(ex.email===st.me.email&&ex.is_admin&&!r.adm)return {st:"err",msg:"내 운영 관리자 권한은 스스로 뺄 수 없어요",f:"adm"};
    return {st:"upd",msg:"이미 등록됨 → 바뀌는 것: "+ch.join(", ")+warn,email};
  });
}
function gRefresh(){
  const res=gCheck();let n=0,u=0,e=0;
  res.forEach((x,i)=>{const td=document.querySelector(`[data-gs="${i}"]`);if(!td)return;
    td.className="gst pv-"+(x.st==="empty"?"same":x.st);td.textContent=x.msg;
    const tr=td.closest("tr");tr.classList.toggle("gerr",x.st==="err");
    tr.querySelectorAll("[data-g]").forEach(el=>el.classList.toggle("bad",x.st==="err"&&el.dataset.g.endsWith(":"+x.f)));
    if(x.st==="new")n++;if(x.st==="upd")u++;if(x.st==="err")e++});
  const b=$("gCommit");if(!b)return;
  b.disabled=!!e||!(n+u);b.textContent=n+u?`등록하기 (새로 ${n}명${u?`, 변경 ${u}명`:""})`:"등록하기";
  $("gSum").textContent=e?`확인이 필요한 줄이 ${e}개 있어요. 빨간 칸을 고쳐주세요.`:"";
  $("gSum").className=e?"pv-err":"hint";
}
function gRender(){const b=$("gBody");if(b){b.innerHTML=adm.grid.map(gRowHtml).join("");gRefresh()}}
const gYes=v=>/^(o|○|●|◯|y|yes|예|v|✓|✔|1|true|체크|팀장|등록|운영 관리자)$/i.test(String(v||"").trim());
function gPaste(i0,f0,text){
  let lines=text.replace(/\r/g,"").split("\n");while(lines.length&&!lines[lines.length-1].trim())lines.pop();
  if(lines.length&&/메일|email/i.test(lines[0].split("\t")[0])&&f0==="email")lines.shift();
  const c0=G_FIELDS.indexOf(f0);
  lines.forEach((ln,k)=>{
    const i=i0+k;while(adm.grid.length<=i)adm.grid.push(gBlank());const r=adm.grid[i];
    ln.split("\t").forEach((v,c)=>{const f=G_FIELDS[c0+c];if(!f)return;v=v.trim();
      if(f==="email")r.email=gEmail(v);
      else if(f==="name")r.name=v;
      else if(f==="team"){const u=pFindUnit(v);if(u)r.team=u;else if(v)r.team="__bad:"+v}
      else if(isAdm())r[f]=gYes(v);});
  });
  gRender();
  const bad=adm.grid.filter(r=>String(r.team).startsWith("__bad:"));
  if(bad.length){toast(`없는 소속이 있어요: ${[...new Set(bad.map(r=>r.team.slice(6)))].join(", ")} — 그 줄의 소속을 골라주세요.`);bad.forEach(r=>r.team="");gRender()}
  else toast(`${lines.length}줄을 붙여넣었어요`);
}
// 조직도에서 '사람 추가'로 왔으면 끝난 뒤 그 조직 화면으로 돌아감
async function ogBack(uid,flash){adm.tab="reorg";adm.rs=1;adm.org=null;await loadAdmin();const o=adm.org;if(o&&o.units.some(u=>u.id===uid)){o.sel=uid;o.editing=true;o.flash=(flash||[])[0]||null}renderAdmin()}
function gOpen(fromUnit,firstName){adm.tab="people";adm.bulk=true;adm.gFrom=fromUnit||null;adm.gPreset=fromUnit||"";adm.grid=Array.from({length:5},gBlank);if(firstName)adm.grid[0].name=firstName;
  renderAdmin();gRefresh();setTimeout(()=>{const f=document.querySelector('[data-g="0:email"]');if(f){f.focus();f.scrollIntoView({block:"center"})}},30)}
async function commitGrid(){
  const res=gCheck();if(res.some(x=>x.st==="err"))return;
  const rows=adm.grid.map((r,i)=>({r,x:res[i]})).filter(o=>o.x.st==="new"||o.x.st==="upd");if(!rows.length)return;
  const val=({r},email)=>{const pl=pPlace(r.team);return Object.assign({email,name:r.name.trim(),team_id:pl.team_id},adm.units?{unit_id:pl.unit_id}:{},isAdm()?{is_registrar:false,is_admin:!!r.adm}:{})};
  $("gCommit").disabled=true;
  try{
    for(const o of rows)await pEnsureOwn(o.r.team);
    const add=rows.filter(o=>o.x.st==="new").map(o=>val(o,o.x.email));
    if(add.length){await api.addPeople(add);adm.recent=[...add.map(x=>x.email),...(adm.recent||[]).filter(x=>!add.some(y=>y.email===x))];adm.pSort=null}
    for(const o of rows.filter(o=>o.x.st==="upd")){const {email,...patch}=val(o,o.x.email);await api.updatePerson(email,patch)}
    toast(`${add.length}명 등록${rows.length-add.length?`, ${rows.length-add.length}명 변경`:""}했어요. 처음 비밀번호는 0426이에요.`);
    adm.bulk=false;adm.grid=[];adm.gPreset="";const from=adm.gFrom;adm.gFrom=null;
    if(from)await ogBack(from,add.map(x=>x.email));else await loadAdmin();refreshSoon();
  }catch(e){toast(errText(e));gRefresh()}
}
function personDlg(email,presetTeam,presetUnit,presetName){
  const p=email?adm.people.find(x=>x.email===email):null,o=p?adm.ov[p.email]||{}:{};
  const self=p&&p.email===st.me.email;
  $("adDlg").innerHTML=`<div class="mtop"><span class="mtag" id="adDlgTitle">${p?"사람 정보 수정":"한 명 등록"}</span><button class="btn ghost icon" type="button" data-dlg="close" aria-label="닫기">✕</button></div>
  <form id="pForm" novalidate class="adf" style="margin-top:12px">
    <div class="f full"><label for="pf-email">회사 메일 (아이디)</label><input id="pf-email" type="email" value="${p?esc(p.email):""}" ${p?"readonly":""} placeholder="name@company.com">${p?'<span class="hint" style="margin:0">메일은 바꿀 수 없어요. 바뀌었으면 새로 등록하고 이 사람은 퇴사 처리해 주세요.</span>':""}</div>
    <div class="f"><label for="pf-name">이름</label><input id="pf-name" value="${p?esc(p.name):esc(presetName||"")}" autocomplete="off"></div>
    <div class="f"><label for="pf-team">소속</label><select id="pf-team">${(()=>{const cur=p?pUnitOf(p):(presetUnit||pUnitOfTeam(presetTeam)||"");return (cur?"":'<option value="" selected disabled>소속을 골라주세요</option>')+pUnitOpts(cur)})()}</select></div>
    ${isHR()&&adm.people.some(x=>"extra_team" in x)?`<div class="f"><label for="pf-extra">🔀 겸직 팀</label><select id="pf-extra"><option value="">없음</option>${st.teams.map(t=>`<option value="${esc(t.id)}"${p&&p.extra_team===t.id?" selected":""}>${esc(t.name)}</option>`).join("")}</select><span class="hint" style="margin:0">업무를 쓸 때 어느 팀 일인지 골라요. 그 팀 팀장 화면에도 보여요</span></div>`:""}
    <div class="f"><span style="font-size:12.5px;font-weight:600">역할</span><span class="hint" style="margin:0">${p&&p.role==="leader"?`<b>${esc(wkLeadTitle(p.email,p.team_id,adm.units))}</b> · `:""}팀장·직책은 조직도에서 정해요</span></div>
    ${isAdm()?`<div class="f"><span style="font-size:12.5px;font-weight:600">추가 권한 (운영 관리자만 지정)</span>
      <label class="chk"><input type="checkbox" id="pf-adm"${p&&p.is_admin?" checked":""}${self?" disabled":""}> 운영 관리자 (전체 관리)</label>
      <label class="chk" title="사람 등록 · 고치기 · 퇴사 처리 · 조직도 · 팀 (업무 내용은 못 봐요)"><input type="checkbox" id="pf-hr"${p&&p.is_registrar?" checked":""}${p&&!p.active?" disabled":""}> 👤 인사 담당</label></div>`:p&&p.is_registrar?`<div class="f"><span style="font-size:12.5px;font-weight:600">추가 권한</span><span class="rtag reg" style="align-self:flex-start">👤 인사 담당</span></div>`:""}
    ${p?`<div class="f full"><span style="font-size:12.5px;font-weight:600">상태</span><div class="adbar">
      <span class="sdot ${pState(p).k}">${esc(pState(p).t)}</span><span class="spacer"></span>
      ${self?"":p.active?`<button class="btn" type="button" data-dlg="off">퇴사 처리</button>`:`<button class="btn" type="button" data-dlg="on">다시 사용</button>`}
      ${!self&&!o.has_login?`<button class="btn danger" type="button" data-dlg="del">등록 취소(삭제)</button>`:""}${!self&&o.has_login&&!p.active&&isAdm()?`<button class="btn danger" type="button" data-dlg="purge">완전 삭제</button>`:""}</div>
      <p class="hint" style="margin:0">퇴사 처리하면 로그인만 막히고 그 사람이 쓴 업무 기록은 남아요.</p></div>`:'<p class="hint full" style="margin:0">등록하면 처음 비밀번호는 0426이에요. 처음 로그인할 때 본인이 숫자 6자리로 바꿔요.</p>'}
    <p class="err full" id="pfErr2" hidden></p>
    <div class="mfoot full" id="pfFoot"><span class="spacer"></span><button class="btn" type="button" data-dlg="close">취소</button><button class="btn primary" type="submit">${p?"저장":"등록"}</button></div>
  </form>`;
  $("adScrim").hidden=false;$("adDlg").hidden=false;$("adDlg").dataset.email=email||"";
  setTimeout(()=>(p?$("pf-name"):$("pf-email")).focus(),30);
}
function closeDlg(){$("adDlg").hidden=true;$("adScrim").hidden=true;$("adDlg").innerHTML=""}
function confirmDlg(title,text,okLabel,danger,fn){
  $("adDlg").innerHTML=`<div class="mtop"><span class="mtag" id="adDlgTitle">${esc(title)}</span></div><p style="margin:14px 0 0;line-height:1.6">${text}</p>
    <div class="mfoot"><span class="spacer"></span><button class="btn" type="button" data-dlg="close">취소</button><button class="btn ${danger?"danger":"primary"}" type="button" id="cfOk">${esc(okLabel)}</button></div>`;
  $("adScrim").hidden=false;$("adDlg").hidden=false;
  $("cfOk").onclick=async()=>{$("cfOk").disabled=true;try{await fn();closeDlg()}catch(e){toast(errText(e));$("cfOk").disabled=false}};
  setTimeout(()=>$("cfOk").focus(),30);
}
$("adDlg").addEventListener("click",async e=>{
  const b=e.target.closest("[data-dlg]");if(!b)return;const k=b.dataset.dlg,email=$("adDlg").dataset.email;
  if(k==="close"){closeDlg();return}
  const p=adm.people.find(x=>x.email===email);if(!p)return;
  if(k==="off"){hrLeaveDlg(p);return}
  if(k==="purge")confirmDlg("완전 삭제",`<b>${esc(p.name)}</b> (${esc(p.email)}) 님의 계정 정보를 지울까요?<br>지난 업무 · 보고서 · 회의록의 이름은 남고, 사람 목록과 조직도에서 빠져요. 휴지통에서 90일 안에 되살릴 수 있어요.`,"완전 삭제",true,async()=>{await api.deletePerson(email);toast(`${p.name} 님 계정을 지웠어요`);closeDlg();await loadAdmin()});
  if(k==="off_old")confirmDlg("퇴사 처리",`<b>${esc(p.name)}</b> 님을 퇴사 처리할까요? 로그인만 막히고 업무 기록은 남아요.`,"퇴사 처리",true,async()=>{await api.updatePerson(email,{active:false});toast(`${p.name} 님을 퇴사 처리했어요`);await loadAdmin();refreshSoon()});
  if(k==="on"){try{await api.updatePerson(email,{active:true});toast(`${p.name} 님을 다시 사용하게 했어요`);closeDlg();await loadAdmin();refreshSoon()}catch(x){toast(errText(x))}}
  if(k==="del")confirmDlg("등록 취소",`<b>${esc(p.name)}</b> (${esc(p.email)}) 등록을 취소할까요? 아직 한 번도 로그인하지 않은 사람만 지울 수 있어요.`,"삭제",true,async()=>{await api.deletePerson(email);toast("등록을 취소했어요");await loadAdmin()});
});
$("adDlg").addEventListener("submit",async e=>{
  if(e.target.id!=="pForm")return;e.preventDefault();
  const email=$("adDlg").dataset.email,isNew=!email;
  if(adm.units&&$("pf-team").value){try{await pEnsureOwn($("pf-team").value)}catch(x){$("pfErr2").textContent="직속 업무 칸을 만들지 못했어요. "+errText(x);$("pfErr2").hidden=false;return}}
  const pl=pPlace($("pf-team").value),v={email:$("pf-email").value.trim().toLowerCase(),name:$("pf-name").value.trim(),team_id:pl.team_id};if(adm.units)v.unit_id=pl.unit_id;
  if(!v.team_id){$("pfErr2").textContent="소속을 골라주세요.";$("pfErr2").hidden=false;return}
  if($("pf-extra")){const x=$("pf-extra").value||null;if(x&&x===v.team_id){$("pfErr2").textContent="겸직 팀은 주 소속과 다른 팀으로 골라주세요.";$("pfErr2").hidden=false;return}
    const p0=adm.people.find(q=>q.email===$("adDlg").dataset.email);if(!p0||(p0.extra_team||null)!==x)v.extra_team=x}
  if(isAdm()){v.is_admin=$("pf-adm").checked;v.is_registrar=!v.is_admin&&!!($("pf-hr")&&$("pf-hr").checked)}
  const err=m=>{$("pfErr2").textContent=m;$("pfErr2").hidden=false};
  if(isNew&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)){err("회사 메일 주소를 정확히 넣어주세요.");return}
  if(!v.name){err("이름을 넣어주세요.");return}
  if(isNew&&adm.people.some(p=>p.email===v.email)){err("이미 등록된 메일이에요. 목록에서 찾아 수정해 주세요.");return}
  try{
    if(isNew){await api.addPeople([v]);adm.recent=[v.email,...(adm.recent||[]).filter(x=>x!==v.email)];adm.pSort=null;toast(`${v.name} 님을 등록했어요. 처음 비밀번호는 0426이에요.`)}
    else{const {email:_e,...patch}=v;await api.updatePerson(email,patch);toast("저장했어요")}
    closeDlg();await loadAdmin();refreshSoon();
  }catch(x){err(errText(x))}
});
$("adScrim").onclick=closeDlg;
/* ----- 휴지통 (관리자만): 지운 업무·사람 되살리기 ----- */
/* ---------- 👤 퇴사 처리 (v4.1.0): 넘겨받을 사람을 고르면 📐 사업관리의 끝나지 않은 담당 · 사업 책임자를 넘김 ---------- */
function hrLeaveDlg(p){const H={to:null};
  const paint=()=>{const b=$("hrlTo");if(b)b.innerHTML=H.to?`<span class="hrl-pick"><b>${esc(H.to.name)}</b><em>${esc(H.to.team||"")}</em><button type="button" data-hrl="clr" aria-label="넘겨받을 사람 빼기">✕</button></span>`:'<span class="hint" style="margin:0">고르지 않으면 넘기지 않아요</span>'};
  confirmDlg("퇴사 처리",`<b>${esc(p.name)}</b> 님을 퇴사 처리할까요? 로그인만 막히고, 지난 업무 · 보고서 · 회의록의 이름은 그대로 남아요.
    <div class="hrl"><div class="hrl-h"><b>📐 사업관리 넘겨받을 사람</b> <span class="hint" style="margin:0">(선택)</span></div>
      <div class="hrl-row"><div id="hrlTo"></div><button type="button" class="btn sm" data-hrl="pick">🏢 조직도에서 고르기</button></div>
      <p class="hint" style="margin:0">끝나지 않은 하부 공정 담당과 사업 책임자를 이 사람에게 넘겨요. rhy:se 개인 업무는 넘기지 않아요 (팀장이 팀 화면에서 볼 수 있어요).</p></div>`,"퇴사 처리",true,async()=>{
    const r=await api.hrLeave(p.email,H.to&&H.to.email);toast(r&&r.to&&(r.items||r.projects)?`${p.name} 님 퇴사 처리 · ${r.to} 님에게 담당 ${r.items||0}건 · 책임 사업 ${r.projects||0}개를 넘겼어요`:`${p.name} 님을 퇴사 처리했어요`);closeDlg();await loadAdmin();refreshSoon()});
  setTimeout(()=>{paint();const box=document.querySelector(".hrl");if(!box)return;box.addEventListener("click",async e=>{const b=e.target.closest("[data-hrl]");if(!b)return;
    if(b.dataset.hrl==="clr"){H.to=null;paint();return}
    const r=await F("orgPick",{max:1,have:H.to?[H.to]:[],title:"넘겨받을 사람"});if(r){const x=r.find(y=>y.email!==p.email);H.to=x||null;paint()}})},0)}

/* ---------- 🕘 인사 기록 (v4.1.0, 30-hr.sql): 누가 · 언제 · 누구를. 인사 담당 · 관리자 · 대표만 ---------- */
async function loadHrLog(){try{adm.hr=await api.hrLog();adm.hrErr=""}catch(e){adm.hr=null;adm.hrErr=errText(e)}}
const HR_K={add:["👤","등록"],edit:["✏️","정보 고침"],team:["🔀","팀 이동"],leave:["🚪","퇴사 처리"],back:["↩","다시 사용"],hr_on:["👤","인사 담당 지정"],hr_off:["👤","인사 담당 해제"],admin_on:["⚙","운영 관리자 지정"],admin_off:["⚙","운영 관리자 해제"],pin:["🔑","비밀번호 초기화"],del:["🗑","삭제"],handover:["📐","사업관리 넘김"],org:["🏢","조직도"]};
function hrLine(x){const d=x.detail||{},k=HR_K[x.kind]||["·",x.kind],t=`<b>${esc(x.target_name||"")}</b>`;
  const what=x.kind==="add"?`${t} 님을 ${d.team?esc(d.team)+"에 ":""}등록${d.by_leader?' <span class="hrb">팀장이 추가</span>':""}`:x.kind==="team"?`${t} 님 ${esc(d.from||"소속 없음")} → <b>${esc(d.to||"소속 없음")}</b>${d.extra?` · 겸직 ${esc(d.extra)}`:""}`
    :x.kind==="edit"?`${t} 님 ${[d.name?"이름 "+esc(d.name):"",d.title?"직책 "+esc(d.title):"",d.role?esc(d.role)+"(으)로":""].filter(Boolean).join(" · ")}`:x.kind==="handover"?`${t} 님 담당 ${d.items||0}건 · 책임 사업 ${d.projects||0}개 → <b>${esc(d.to||"")}</b>`
    :x.kind==="org"?`${esc(d.what||"조직")} ${d.from?`${esc(d.from)} → `:""}<b>${esc(x.target_name||"")}</b> ${esc(d.act||"")}`:`${t} 님 ${k[1]}`;
  return `<li class="hrl-i k-${esc(x.kind)}"><span class="hrl-ic" aria-hidden="true">${k[0]}</span><span class="hrl-t">${what}</span><span class="hrl-m">${esc(x.actor_name||"")} · ${esc(fmtDT(x.at))}</span></li>`}
function hrLogHtml(){const L=adm.hr;
  if(!L)return `<div class="cosec"><h3>🕘 인사 기록</h3><p class="hint">${adm.hrErr?esc(adm.hrErr)+" — 서버에 30-hr.sql 을 실행했는지 확인해 주세요.":"불러오는 중…"}</p></div>`;
  const F0=adm.hrF||"",G={"":()=>true,people:x=>["add","edit","leave","back","del","handover","pin"].includes(x.kind),team:x=>x.kind==="team"||x.kind==="org",perm:x=>/^(hr|admin)_/.test(x.kind)};
  const R=L.filter(G[F0]||G[""]),by={};R.forEach(x=>{const d=keyOf(new Date(x.at));(by[d]=by[d]||[]).push(x)});   // 한국 날짜로 묶음
  return `<div class="cosec"><div class="adbar"><h3 style="margin:0">🕘 인사 기록</h3><span class="hint" style="margin:0">누가 · 언제 · 누구를 · 최근 300건 · 인사 담당 · 운영 관리자 · 대표만 봐요</span><span class="spacer"></span>
    <div class="seg hrlf" role="tablist">${[["","전체"],["people","사람"],["team","팀 · 조직"],["perm","권한"]].map(([k,l])=>`<button type="button" role="tab" data-hrf="${k}" aria-selected="${F0===k}">${l}</button>`).join("")}</div></div>
    ${R.length?Object.entries(by).map(([d,xs])=>`<h4 class="hrl-d">${esc(d.slice(5).replace("-","/"))}</h4><ul class="hrl-l">${xs.map(hrLine).join("")}</ul>`).join(""):'<p class="hint">아직 기록이 없어요. 사람을 등록하거나 고치면 여기에 남아요 (v4.1.0부터).</p>'}</div>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-hrf]");if(!b||!$("adminPanel")||$("adminPanel").hidden)return;adm.hrF=b.dataset.hrf;renderAdmin()});

/* ---------- 📊 기능 사용 현황 (v3.34.0, 29-feature-use.sql) ----------
   운영 관리자만. 사람 이름 · 메일 없이 '몇 %'만. 팀은 모두 보임(12/5, SQL 35) · 3명 미만 팀은 이름만, 비율은 숨김(12/12 점검 v4.6.1.1). 켠 비율 + 실제로 쓴 비율(최근 7 · 30일) + 주별 흐름 */
const USE_NM={wait:["📦","입고·회신 대기"],card:["📇","명함"],quote:["🌿","이번 주의 글"],review:["📅","한 주 돌아보기"],clap:["👏","박수"]};
async function loadUse(){try{adm.use=await api.featStats();adm.useErr=""}catch(e){adm.use=null;adm.useErr=errText(e)}}
function useNm(k){const m=(typeof MODS!=="undefined"&&MODS.find(x=>x.k===k))||(typeof LABS!=="undefined"&&LABS.find(x=>x.k===k));return m?[m.icon,m.name]:USE_NM[k]||["🔹",k]}
function useGroups(){const mods=typeof MODS!=="undefined"?MODS.map(m=>m.k):["wait","card"],labs=typeof LABS!=="undefined"?LABS.map(m=>m.k):["quote","review","its","clap"];return [["🧩 기능 더하기","각자 켜는 기능",mods],["🧪 시험 중","기능 더하기의 시험 중 기능 · 개인 선택",labs]]}
const usePct=(n,d)=>d?Math.round(n*100/d):0;
function useBar(n,d,lab){const p=usePct(n,d);return `<div class="ubar" title="${lab} ${n}명 / ${d}명"><span class="ubl">${lab}</span><span class="ubt"><i style="width:${p}%"></i></span><b>${p}%</b></div>`}
function useSpark(w,d){const mx=Math.max(1,...w,Math.ceil(d/4));const now=new Date(),dow=(now.getDay()+6)%7;
  return `<div class="uspk" role="img" aria-label="최근 8주 실제 사용 비율">${w.map((v,i)=>{const ago=7-i,mon=addDays(now,-dow-7*ago);return `<i style="height:${Math.max(2,Math.round(v*100/mx))}%" title="${ago?`${ago}주 전`:"이번 주"} (${mon.getMonth()+1}/${mon.getDate()}주) · ${usePct(v,d)}%"></i>`}).join("")}</div>`}
function useHtml(){const u=adm.use;
  if(!u)return `<div class="cosec"><h3>📊 기능 사용 현황</h3><p class="hint">${adm.useErr?esc(adm.useErr)+" — 서버에 29-feature-use.sql 을 실행했는지 확인해 주세요.":"불러오는 중…"}</p></div>`;
  const P=u.people||0,F=u.feats||{},fb=Object.fromEntries((u.lab_fb||[]).map(x=>[x.tag,x.n])),sm=t=>t.n==null||t.n<3,hid=(u.teams||[]).filter(sm).length,hidN=(u.teams||[]).filter(sm).map(t=>t.name).filter(Boolean).join(" · "),ts=u.team_set||{};   // v4.6.1.1 팀은 다 보이되 3명 미만 팀은 비율 숨김 (한두 명 팀은 비율이 곧 그 사람)
  const card=k=>{const f=F[k]||{on:0,used7:0,used30:0,weeks:[0,0,0,0,0,0,0,0],teams:[]},[ic,nm]=useNm(k),n=fb[ic+" "+nm]||0;
    const tl=(u.teams||[]).map((t,i)=>{const x=(f.teams||[])[i];return x&&t.n>=3?useBar(x.on,t.n,esc(t.name)):""}).join("");
    return `<div class="ucard"><div class="uhd"><b>${ic} ${esc(nm)}</b>${n?`<span class="ufb">💬 의견 ${n}</span>`:""}</div>
      ${useBar(f.on,P,"켠 사람")}${useBar(f.used7,P,"최근 7일 씀")}${useBar(f.used30,P,"최근 30일 씀")}
      <div class="uwk"><span class="ubl">주별 흐름</span>${useSpark(f.weeks||[],P)}</div>
      ${tl||hidN?`<details class="uteam"><summary>팀별 켠 비율</summary>${tl}${hidN?`<p class="uhid">3명 미만 팀 ${hid}곳 — ${esc(hidN)} <span>(한두 명인 팀은 비율이 곧 그 사람이라 보이지 않아요)</span></p>`:""}</details>`:""}</div>`};
  return `<div class="cosec"><h3>📊 기능 사용 현황</h3>
    <p class="hint" style="margin:0">재직 직원 <b>${P}명</b>(운영 관리자 제외) 기준 · ${esc(u.day||"")} · <b>누가 쓰는지는 보이지 않고 비율만</b> 보여요${hid?` · 3명 미만 팀 ${hid}곳은 숨김`:""}.<br>'씀'은 그 기능을 실제로 연 날이 있는 사람이에요 (기록은 v3.34.0부터 · 90일 보관).</p></div>
    ${useGroups().map(([t,d,ks])=>`<div class="cosec"><h3>${t} <small class="hint">${d}</small></h3><div class="ugrid">${ks.map(card).join("")}</div></div>`).join("")}
    <div class="cosec"><h3>👥 팀 설정 <small class="hint">팀장이 우리 팀에 켠 것</small></h3><div class="ugrid"><div class="ucard">
      ${useBar(ts.peer_on||0,ts.teams||0,"팀원끼리 일정 보기")}${useBar(ts.meet_on||0,ts.teams||0,"📝 회의록")}<p class="hint" style="margin:0">팀 ${ts.teams||0}곳 중</p></div></div></div>`}
async function loadTrash(){try{adm.trash=await api.trashList();adm.trashErr=""}catch(e){adm.trash=[];adm.trashErr=errText(e)}}
function trashHtml(){
  const kind=t=>t.tbl==="wk_people"?"사람":t.tbl==="wk_projects"?"사업":"업무";
  const txt=t=>{const d=t.data||{};return t.tbl==="wk_projects"?String(((d.project||{}).data||{}).name||""):t.tbl==="wk_people"?String(d.name||""):String((d.data||{}).project||"")};
  const so=adm.tSort||{},key={at:t=>t.deleted_at||"",kind,what:txt,team:t=>teamName(t.team_id)||"",by:t=>t.deleted_by||""}[so.key];
  const L=key?[...(adm.trash||[])].sort((a,b)=>String(key(a)).localeCompare(String(key(b)),"ko")*so.dir):(adm.trash||[]);
  const th=(k,l)=>{const on=so.key===k;return `<th class="psort${on?" on":""}" data-tsort="${k}" aria-sort="${on?(so.dir>0?"ascending":"descending"):"none"}" title="눌러서 정렬">${l}<i>${on?(so.dir>0?"▲":"▼"):"↕"}</i></th>`};
  const what=t=>{const d=t.data||{};if(t.tbl==="wk_projects"){const pd=(d.project||{}).data||{};return `<b>📐 ${esc(pd.name||t.row_id)}</b><br><span class="hint" style="margin:0">공정 ${(d.items||[]).length}개${d.reason?" · 사유: "+esc(d.reason):""}</span>`}if(t.tbl==="wk_people")return `<b>${esc(d.name||"")}</b> <span class="em">${esc(t.row_id)}</span>`;
    const it=d.data||{},w=it.weeks||{},k=Object.keys(w).sort().pop(),task=k&&w[k]?w[k].task:"";
    return `<b>${esc(it.project||"업무")}</b>${it.part?" · "+esc(it.part):""}<br><span class="hint" style="margin:0">${esc(task||"")}${it.owner?" · 담당 "+esc(it.owner):""}</span>`};
  return `<p class="hint" style="margin:0">지운 업무와 등록 취소한 사람이 여기에 남아요. 팀원에게는 보이지 않고 운영 관리자만 볼 수 있어요. '되살리기'를 누르면 지우기 전 모습으로 돌아가요. 되살린 사람은 처음 로그인 때 비밀번호를 다시 정해요.</p>
  ${adm.trashErr?`<p class="err">${esc(adm.trashErr)}</p>`:""}
  <div class="adtbl"><table class="ttbl"><colgroup><col style="width:160px"><col style="width:84px"><col><col style="width:150px"><col style="width:250px"><col style="width:140px"></colgroup><thead><tr>${th("at","지운 때")}${th("kind","종류")}${th("what","내용")}${th("team","팀")}${th("by","지운 사람")}<th style="text-align:right">되살리기</th></tr></thead>
  <tbody>${L.map(t=>`<tr class="${t.restored_at?"off":""}"><td class="mono" style="font-size:12px;white-space:nowrap">${esc(fmtDT(t.deleted_at))}</td><td style="white-space:nowrap">${kind(t)}</td><td>${what(t)}</td><td>${esc(teamName(t.team_id)||"-")}</td><td class="em">${esc(t.deleted_by||"-")}</td>
    <td><div class="acts">${t.restored_at?`<span class="hint" style="margin:0">${esc(fmtDT(t.restored_at).slice(5))} 되살림</span>`:`<button class="btn" type="button" data-trestore="${esc(t.id)}">되살리기</button>`}</div></td></tr>`).join("")||'<tr><td colspan="6" class="hint">휴지통이 비어 있어요.</td></tr>'}</tbody></table></div>`;
}
/* ----- 팀 이름에 맞는 '구분' 예시 ----- */
const CAT_PRESETS=[  /* 위에서부터 먼저 맞는 것을 씀 ('관리'처럼 흔한 말은 맨 아래) */
  [/품질|QA|QC|검사/i,["수검","출장검사","성적서","고객사 대응","불량·클레임","시정조치","품보","심사·감사","기타"]],
  [/생산|제조|공정|조립/i,["생산 계획","생산 일정","공정 관리","자재 소요·수급","자재 입출고","재고 관리","외주 관리","출하","기타"]],
  [/구매|조달|외주|자재/i,["발주","납기 관리","견적·단가","협력사 관리","입고·검수","계약","기타"]],
  [/물류|출하|창고/i,["입고","출고","재고 관리","운송","포장","기타"]],
  [/설계|개발|연구|기술|R&D/i,["설계","시험·검증","도면","기술 문서","회의","고객 대응","기타"]],
  [/원가|영업|마케팅|사업/i,["견적","원가 분석","수주","계약","고객 미팅","출장","입찰","기타"]],
  [/경영|지원|총무|인사|재무|회계|관리/i,["인사","총무","회계·결산","교육","행사","예산","문서·보고","기타"]]];
const catPreset=name=>{const f=CAT_PRESETS.find(([re])=>re.test(name||""));return f?[...f[1]]:["회의","보고","문서 작성","협업","교육","기타"]};
/* ----- 팀: 위에 팀 목록 표, 고르면 아래에 그 팀 정보 ----- */
const T_LISTS=[["projects","대상사업","예: PKMR"],["customers","고객사","예: 한화시스템"],["vendors","협력사","예: 대호정밀"],["cats","구분","예: 수검"]];
function tDraftOf(id){const t=st.teams.find(x=>x.id===id);if(!t)return null;const L=t.lists||{};
  return {id:t.id,name:t.name,sort:t.sort,lists:Object.fromEntries(T_LISTS.map(([k])=>[k,[...(Array.isArray(L[k])?L[k]:[])]])),dirty:false}}
function teamsHtml(){
  if(!adm.selTeam||!st.teams.some(t=>t.id===adm.selTeam))adm.selTeam=st.teams[0]?st.teams[0].id:null;
  if(adm.selTeam&&(!adm.tdraft||adm.tdraft.id!==adm.selTeam))adm.tdraft=tDraftOf(adm.selTeam);
  const mem=id=>adm.people.filter(p=>p.team_id===id&&p.active);
  const lead=id=>mem(id).filter(p=>p.role==="leader").map(p=>p.name).join(", ")||"-";
  // 위: 상위 조직별로 묶은 팀 단추 → 누르면 아래에 그 팀의 기본 목록 (긴 표 없이 스크롤 적게)
  const groups=[];st.teams.forEach(t=>{const g=pUnitPathOfTeam(t.id);let x=groups.find(y=>y.g===g);if(!x)groups.push(x={g,ts:[]});x.ts.push(t)});
  const pick=`<div class="tpick">${groups.map(x=>`<div class="tgrp"><span class="tgl">${esc(x.g)}</span><div class="tchips">${x.ts.map(t=>`<button type="button" class="tchip${t.id===adm.selTeam?" on":""}" data-tsel="${esc(t.id)}" aria-pressed="${t.id===adm.selTeam}">${esc(t.name)}<small>${mem(t.id).length}명</small></button>`).join("")}</div></div>`).join("")||'<p class="hint" style="margin:0">아직 팀이 없어요. 조직도에서 만들어요.</p>'}</div>`;
  const d=adm.tdraft,cur=st.teams.find(t=>t.id===adm.selTeam);
  const detail=d&&cur?`<div class="adcard tdet" data-team="${esc(d.id)}">
    <div class="tdhead"><h3><span class="tpath">${esc(pUnitPathOfTeam(cur.id))}</span>${esc(cur.name)} · 팀 기본 목록 <span class="hint" style="font-weight:400;margin:0">팀원 ${mem(cur.id).length}명 · 팀장 ${esc(lead(cur.id))}</span></h3><span class="spacer"></span>
      ${d.dirty?'<span class="pv-upd" style="font-size:13px">저장 안 된 변경이 있어요</span>':""}
      <button class="btn primary" type="button" data-adact="tsave"${d.dirty?"":" disabled"}>변경 저장</button></div>
    <div class="tsec"><div class="tsech"><span class="hint" style="font-weight:400;margin:0">새로 들어온 사람이 처음 받는 목록이에요. 각자 '내 목록'에서 자기에게 맞게 바꿔 써요.</span></div>
      <div class="tlists">${T_LISTS.map(([k,l,ph])=>`<div class="tl">
        <div class="tlh"><b>${l}</b><span class="hint" style="margin:0">${d.lists[k].length}개</span></div>
        <div class="chips2">${d.lists[k].map((v,ix)=>`<span class="chip2">${esc(v)}<button type="button" data-tdel="${k}:${ix}" aria-label="${esc(v)} 빼기">✕</button></span>`).join("")||'<span class="hint" style="margin:0">아직 없어요</span>'}</div>
        <div class="tladd"><input data-tadd="${k}" placeholder="${ph}" autocomplete="off" aria-label="${l} 추가"><button class="btn" type="button" data-taddb="${k}">추가</button></div>
        ${k==="cats"?`<button class="btn ghost tpre" type="button" data-tpreset>✨ '${esc(d.name)}'에 맞는 예시 넣기</button>`:""}
      </div>`).join("")}</div>
      <p class="hint" style="margin:0">한 칸에 여러 줄을 붙여넣으면 한꺼번에 추가돼요. Enter로도 추가할 수 있어요.</p></div>
  </div>`:"";
  return `<div class="adbar"><p class="hint" style="margin:0">팀을 고르면 아래에서 그 팀의 기본 목록을 고쳐요. 팀 만들기·이름·순서·팀장은 <b>조직도</b>에서 정해요.</p></div>
  ${pick}
  ${detail}`;
}
function tAdd(k,raw){
  const d=adm.tdraft;if(!d)return;const vals=String(raw||"").split(/\r?\n|\t/).map(x=>x.trim()).filter(Boolean);let n=0;
  vals.forEach(v=>{if(!d.lists[k].includes(v)){d.lists[k].push(v);n++}});
  if(n){d.dirty=true;renderAdmin();const inp=document.querySelector(`[data-tadd="${k}"]`);if(inp)inp.focus()}
  else if(vals.length)toast("이미 목록에 있어요.");
}
// 조직도에 저장 안 한 변경이 있으면 떠나기 전에 물어봄
function ogLeaveGuard(go){if(ogEd()&&adm.org&&ogDiff().n){rdSave();toast("만들던 개편안은 이 브라우저에 저장해 두었어요. 🔀 조직 개편 탭에서 이어서 할 수 있어요.")}go();return;
  /* (예전: 저장 안 한 변경이 있으면 묻는 창) */
  const n=ogDiff().n;
  $("adDlg").innerHTML=`<div class="mtop"><span class="mtag" id="adDlgTitle">조직도 저장</span></div><p style="margin:14px 0 0;line-height:1.6">조직도에 <b>저장하지 않은 변경 ${n}건</b>이 있어요.<br>저장하지 않으면 사람·팀 설정에 반영되지 않아요.</p>
    <div class="mfoot"><button class="btn ghost" type="button" data-dlg="close">취소</button><span class="spacer"></span><button class="btn" type="button" id="lgDrop">저장 안 하고 이동</button><button class="btn primary" type="button" id="lgSave">저장하고 이동</button></div>`;
  $("adScrim").hidden=false;$("adDlg").hidden=false;$("adDlg").dataset.email="";
  $("lgSave").onclick=async()=>{$("lgSave").disabled=true;closeDlg();await ogSave();go()};
  $("lgDrop").onclick=()=>{closeDlg();adm.org=null;go()};
  setTimeout(()=>$("lgSave").focus(),30)}
$("adTabs").onclick=e=>{const b=e.target.closest("[data-ad]");if(!b)return;if(b.dataset.ad!==adm.tab)ogLeaveGuard(()=>adTabGo(b));else adTabGo(b)};
async function adTabGo(b){const T=[...document.querySelectorAll("#adTabs [data-ad]")].map(x=>x.dataset.ad),dir=Math.sign(T.indexOf(b.dataset.ad)-T.indexOf(adm.tab));if(adm.tab!==b.dataset.ad){adm.bulk=false;adm.grid=[]}adm.tab=b.dataset.ad;if(adm.tab==="trash")await loadTrash();if(adm.tab==="company")await loadCo();if(adm.tab==="usage")await loadUse();if(adm.tab==="hrlog")await loadHrLog();if(ogTab()){const was=adm.org;adm.org=null;if(was)adm.org={view:was.view,sel:was.sel};await loadOrg();if(ogEd()){adm.rs=adm.rs||1;rdRestore()}}renderAdmin();if(dir)wkIn(document.querySelector("#adBody .adwrap"),dir)};
$("adGuide").onclick=()=>wkGuide(isAdm()?"adsys":"adhr");   // ⚙ 관리 매뉴얼 (v4.1.0)
$("adClose").onclick=()=>ogLeaveGuard(()=>{$("adminPanel").hidden=true;closeDlg();paintUser();refresh()});
function adSearch(el){adm.q=el.value;wkTypeLater("adQ",()=>{const q0=$("adQ"),pos=q0?q0.selectionStart:adm.q.length;if(q0)adm.q=q0.value;renderAdmin();wkRefocus("adQ",pos)})}
$("adBody").addEventListener("input",e=>{
  if(e.target.id==="adQ"){adSearch(e.target)}   // 한글: 조합 중 · 입력 중에는 다시 그리지 않음 (wkTypeLater)
  if(e.target.id==="td-name"||e.target.id==="td-sort"){const d=adm.tdraft;if(d){d[e.target.id==="td-name"?"name":"sort"]=e.target.value;if(!d.dirty){d.dirty=true;const b=document.querySelector('[data-adact="tsave"]');if(b)b.disabled=false}}}
  if(e.target.id==="adDomain"){adm.domain=e.target.value.replace(/^@+/,"").trim();try{localStorage.setItem("wk-mail-domain",adm.domain)}catch(_){}gRefresh()}
  const g=e.target.dataset&&e.target.dataset.g;if(g){const [i,f]=g.split(":");const r=adm.grid[+i];if(r){r[f]=e.target.type==="checkbox"?e.target.checked:e.target.value;if(f==="adm"&&r.adm){r.reg=true;const rb=document.querySelector(`[data-g="${i}:reg"]`);if(rb)rb.checked=true}gRefresh()}}
});
$("adBody").addEventListener("change",e=>{if(e.target.id==="adTeamF"){adm.fTeam=e.target.value;renderAdmin();return}
  const pm=e.target.dataset&&e.target.dataset.perm;if(pm){setPerm(e.target.dataset.em,pm,e.target.checked,e.target);return}
  const g=e.target.dataset&&e.target.dataset.g;if(g&&g.endsWith(":email")){const [i]=g.split(":");const r=adm.grid[+i];if(r){r.email=gEmail(r.email);e.target.value=r.email;gRefresh()}}});
$("adBody").addEventListener("paste",e=>{
  const g=e.target.dataset&&e.target.dataset.g;if(!g)return;
  const t=(e.clipboardData||window.clipboardData).getData("text");if(!t||!/[\t\n]/.test(t.replace(/\n$/,"")))return;
  e.preventDefault();const [i,f]=g.split(":");gPaste(+i,f,t);
});
$("adBody").addEventListener("click",async e=>{
  const fs=e.target.closest("[data-fst]");if(fs){adm.fState=fs.dataset.fst;renderAdmin();return}
  const tso=e.target.closest("[data-tsort]");if(tso){const k=tso.dataset.tsort,so=adm.tSort||{};   // 휴지통 정렬: 오름 → 내림 → 기본(최근 지운 순)
    adm.tSort=so.key!==k?{key:k,dir:1}:so.dir>0?{key:k,dir:-1}:null;renderAdmin();return}
  const ps=e.target.closest("[data-psort]");if(ps){const k=ps.dataset.psort,so=adm.pSort||{};   // 누를 때마다 오름차순 → 내림차순 → 기본 순서
    adm.pSort=so.key!==k?{key:k,dir:1}:so.dir>0?{key:k,dir:-1}:null;renderAdmin();return}
  const a=e.target.closest("[data-adact]");
  if(a){const k=a.dataset.adact;
    if(k==="add"||k==="bulk")gOpen(null);
    if(k==="addteam")gOpen(pUnitOfTeam(a.dataset.t)||null);
    if(k==="bulkclose"){adm.bulk=false;adm.grid=[];adm.gPreset="";const from=adm.gFrom;adm.gFrom=null;if(from)await ogBack(from);else renderAdmin()}
    if(k==="gadd"){for(let n=0;n<5;n++)adm.grid.push(gBlank());gRender()}
    if(k==="gclear"){adm.grid=Array.from({length:5},gBlank);gRender()}
    if(k==="gcommit")await commitGrid();
    if(k==="ntopen"){adm.newTeam=true;renderAdmin();setTimeout(()=>$("nt-name").focus(),30)}
    if(k==="ntcancel"){adm.newTeam=false;renderAdmin()}
    if(k==="newteam"){const name=$("nt-name").value.trim(),id=$("nt-id").value.trim().toLowerCase(),sort=+$("nt-sort").value||10;
      if(!name){toast("팀 이름을 넣어주세요.");$("nt-name").focus();return}
      if(!/^[a-z][a-z0-9_-]{1,29}$/.test(id)){toast("팀 코드는 영문 소문자로 시작하는 2~30자로 넣어주세요. 예: purchase");$("nt-id").focus();return}
      try{await api.saveTeam({id,name,sort,lists:{projects:[],customers:["내부"],vendors:[],cats:catPreset(name)}},true);toast(`${name}을(를) 만들었어요. 아래에서 기본 목록을 채워주세요.`);
        adm.newTeam=false;adm.selTeam=id;adm.tdraft=null;await loadAdmin();paintUser()}catch(x){toast(x.code==="23505"?"이미 있는 팀 코드예요.":errText(x))}}
    if(k==="tsave"){const d=adm.tdraft;if(!d)return;if(!d.name.trim()){toast("팀 이름을 넣어주세요.");return}
      try{await api.saveTeam({id:d.id,name:d.name.trim(),sort:+d.sort||0,lists:d.lists},false);toast(`${d.name.trim()} 정보를 저장했어요`);adm.tdraft=null;await loadAdmin();paintUser()}catch(x){toast(errText(x))}}
    return}
  const gd=e.target.closest("[data-gdel]");if(gd){adm.grid.splice(+gd.dataset.gdel,1);if(!adm.grid.length)adm.grid.push(gBlank());gRender();return}
  const ed=e.target.closest("[data-edit]");if(ed){personDlg(ed.dataset.edit);return}
  const rs=e.target.closest("[data-reset]");if(rs){const p=adm.people.find(x=>x.email===rs.dataset.reset);
    confirmDlg("비밀번호 초기화",`<b>${esc(p.name)}</b> 님의 비밀번호를 <b>0426</b>으로 초기화할까요? 다음 로그인 때 본인이 새 6자리를 정해요.`,"초기화",false,async()=>{await api.resetPin(p.email);toast(`${p.name} 님 비밀번호를 0426으로 초기화했어요`);await loadAdmin()});return}
  const ul=e.target.closest("[data-unlock]");if(ul){try{await api.unlock(ul.dataset.unlock);toast("잠금을 풀었어요");await loadAdmin()}catch(x){toast(errText(x))}return}
  const tr=e.target.closest("[data-tsel]");if(tr){const id=tr.dataset.tsel;if(id!==adm.selTeam){if(adm.tdraft&&adm.tdraft.dirty){confirmDlg("저장 안 된 변경","지금 팀에서 고친 내용이 아직 저장되지 않았어요. 저장하지 않고 다른 팀으로 갈까요?","저장 안 하고 이동",true,async()=>{adm.selTeam=id;adm.tdraft=null;renderAdmin()});return}adm.selTeam=id;adm.tdraft=null;adm.bulk=false;adm.grid=[];renderAdmin();wkIn(document.querySelector(".tdet"),0);const dt=document.querySelector(".tdet");if(dt)dt.scrollIntoView({block:"nearest"})}return}
  const td=e.target.closest("[data-tdel]");if(td){const [k,ix]=td.dataset.tdel.split(":");adm.tdraft.lists[k].splice(+ix,1);adm.tdraft.dirty=true;renderAdmin();return}
  const tp=e.target.closest("[data-tpreset]");if(tp){tAdd("cats",catPreset(adm.tdraft.name).join("\n"));return}
  const tr2=e.target.closest("[data-trestore]");if(tr2){try{await api.trashRestore(+tr2.dataset.trestore);toast("되살렸어요");await loadTrash();await loadAdmin();refreshSoon()}catch(x){toast(errText(x))}return}
  const tb=e.target.closest("[data-taddb]");if(tb){const k=tb.dataset.taddb;tAdd(k,document.querySelector(`[data-tadd="${k}"]`).value);return}
  const ig=e.target.closest("[data-impgo]");if(ig){const id=ig.dataset.t,c=ig.closest("[data-team]");const src=c.querySelector('[data-imp="src"]').value.trim(),reset=c.querySelector('[data-imp="reset"]').checked,dry=ig.dataset.impgo==="dry";
    const run=async()=>{const r=await api.importLegacy(src,id,dry,reset);
      adm.imp[id]=r.demo?"체험 화면에서는 가져오기를 할 수 없어요.":`${dry?"<b>미리 확인 결과</b> (아직 저장 안 함)":"<b>가져왔어요</b>"}<br>업무 ${r.items}건 · 예시 제외 ${r.samples_skipped}건 · 공지 ${r.notices}건 · 목록 ${r.lists?"있음":"없음"}<br>${r.unmatched&&r.unmatched.length?`<span class="pv-err">팀원 명단에 없는 담당자: ${r.unmatched.map(esc).join(", ")}</span> — 이 업무는 담당자 없이 옮겨져 아무도 고칠 수 없어요. 이름을 맞춰 등록한 뒤 다시 가져오세요.`:'<span class="pv-new">모든 담당자가 팀원과 연결돼요.</span>'}`;
      renderAdmin();const d=document.querySelector(`[data-team="${id}"] details`);if(d)d.open=true;if(!dry)refreshSoon()};
    if(dry){try{await run()}catch(x){toast(errText(x))}}
    else confirmDlg("업무 가져오기",`'${esc(src)}'의 업무를 <b>${esc(teamName(id))}</b>(으)로 가져올까요?${reset?" <b>이 팀에 있던 새 구조 업무는 모두 지워져요.</b>":" 같은 업무는 최신 내용으로 덮어써요."}`,"가져오기",reset,run);
    return}
});
$("adBody").addEventListener("keydown",e=>{
  const k=e.target.dataset&&e.target.dataset.tadd;if(k&&e.key==="Enter"){e.preventDefault();tAdd(k,e.target.value);return}
  if(e.key==="Enter"&&e.target.matches&&e.target.matches("[data-tsel]")){e.preventDefault();e.target.click();return}
  if(e.key==="Enter"&&e.target.closest&&e.target.closest(".tnew")){e.preventDefault();document.querySelector('[data-adact="newteam"]').click()}
});
$("adBody").addEventListener("paste",e=>{const k=e.target.dataset&&e.target.dataset.tadd;if(!k)return;const t=(e.clipboardData||window.clipboardData).getData("text");if(/[\n\t]/.test(t)){e.preventDefault();tAdd(k,t)}});
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(!$("adDlg").hidden){e.stopImmediatePropagation();closeDlg();return}if(!$("userMenu").hidden){$("userMenu").hidden=true;return}},true);
/* 관리 → 회사 */
async function loadCo(){let c=null;try{c=await api.company()}catch(_){}c=c||{};
  adm.co={modules:Object.assign({},c.modules||{}),hasMod:CONFIGURED?("modules" in c):true,name:c.name||"",mail_domain:c.mail_domain||"",logo:c.logo||null,report_depts:Array.isArray(c.report_depts)&&c.report_depts.length?[...c.report_depts]:[...CO0.depts],report_bg:c.report_bg||null,dirty:false,missing:!c.id}}
function companyHtml(){const c=adm.co;if(!c)return `<p class="hint">불러오는 중…</p>`;
  const logo=c.logo||CO0.logo,bg=c.report_bg||CO0.bg;
  return `<div class="cofrm">
  ${c.missing&&CONFIGURED?'<div class="banner" style="margin:0"><p>회사 설정 표가 아직 없어요. Supabase에서 <b>5-company.sql</b>을 먼저 실행해 주세요.</p></div>':""}
  <section class="cosec"><h3>기본 정보</h3>
    <div class="cogrid"><div class="f"><label for="co-name">회사 이름</label><input id="co-name" value="${esc(c.name)}" placeholder="예: CONET SYS"></div>
    <div class="f"><label for="co-dom">회사 메일 주소 뒷부분</label><div class="codom"><span>@</span><input id="co-dom" value="${esc(c.mail_domain)}" placeholder="company.com" autocapitalize="off" spellcheck="false"></div>
      <p class="hint">로그인할 때 아이디 뒤에 자동으로 붙어요.</p></div></div></section>
  <section class="cosec"><h3>로그인 화면 로고</h3>
    <div class="corow"><div class="cologo"><img src="${esc(logo)}" alt="로고 미리보기"></div>
    <div class="cobtns"><label class="btn"><input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" data-coup="logo" hidden>그림 올리기</label>${c.logo?'<button class="btn ghost" type="button" data-codef="logo">기본으로</button>':""}
      <p class="hint">어두운 바탕 위에 올라가요. 흰색 글자에 투명 배경인 PNG가 가장 잘 어울려요.</p></div></div></section>
  <section class="cosec"><h3>보고서 (PPT)</h3>
    <p class="hint" style="margin:0">PPT 위쪽 팀 탭은 <b>조직도의 팀 순서</b>대로 자동으로 들어가요.</p>
    <div class="corow" style="margin-top:14px"><div class="cobg"><img src="${esc(bg)}" alt="보고서 배경 미리보기"></div>
    <div class="cobtns"><b style="font-size:13px">배경 그림</b><label class="btn"><input type="file" accept="image/png,image/jpeg,image/webp" data-coup="bg" hidden>그림 올리기</label>${c.report_bg?'<button class="btn ghost" type="button" data-codef="bg">기본으로</button>':""}
      <p class="hint">PPT 한 장 전체에 깔려요. 가로:세로 4:3 그림(회사 로고·무늬가 들어간 바탕)을 넣어주세요.</p></div></div></section>
  <section class="cosec cofeat"><h3>🧩 회사 기능</h3><p class="hint" style="margin:0 0 10px">회사 전체에 적용돼요. 개인이 고르는 기능은 각자 🧩 기능 더하기에서, 팀 설정은 팀장이 정해요. 상위 조직장 지정은 👥 사람 화면의 권한에 있어요.</p>
  ${c.hasMod?`<label class="chk"><input type="checkbox" id="co-pm"${c.modules.pm?" checked":""}> 📐 사업관리 <span class="hint" style="margin:0">— 켜면 모든 팀이 바로 써요. 여러 팀이 함께하는 사업은 참여 제안 · 수락으로 (주소: weekly/pm/)</span></label><label class="chk"><input type="checkbox" id="co-meet"${c.modules.meet!==false?" checked":""}> 📝 회의록 <span class="hint" style="margin:0">— 기본으로 켜져 있어요. 끄면 모든 직원 화면에서 회의록과 업무 창의 📅 회의가 사라져요 (써 둔 회의록은 지워지지 않아요)</span></label><label class="chk"><input type="checkbox" id="co-lab"${c.modules.lab!==false?" checked":""}> 🧪 시험 중 기능 보이기 <span class="hint" style="margin:0">— 기본으로 켜져 있어요. 끄면 직원 메뉴에서 실험실이 사라지고, 켜 두었던 실험 기능도 모두 꺼진 것처럼 보여요 (기록은 지워지지 않아요)</span></label>
    <label class="chk"><input type="checkbox" id="co-its"${c.modules.its!==false?" checked":""}> 🧾 ITS (Issue Tracking Sheet) 쓸 수 있게 <span class="hint" style="margin:0">— 켜 두면 직원이 🧩 기능 더하기에서 각자 켜고 써요. 끄면 회사 전체에서 ITS 가 안 보여요 (SQL 31-its.sql 먼저)</span></label>
    <label class="chk"><input type="checkbox" id="co-files"${c.modules.files!==false?" checked":""}> 📁 회사 자료실 <span class="hint" style="margin:0">— 켜 두면 모든 직원에게 📁 자료실이 보여요. 올리는 사람은 👥 사람 화면의 권한 칸 '📁 자료 올리기'로 정해요 (SQL 36-files.sql 먼저)</span></label>
    <label class="chk"><input type="checkbox" id="co-sales"${c.modules.sales!==false?" checked":""}> 📈 Sales &amp; Marketing <span class="hint" style="margin:0">— 영업 조직 · 대표이사가 지정한 사람(S&M › 사용 권한 '📈 영업 담당')과 대표이사 · 영업 담당 팀의 상위 조직장에게만 보여요. 운영 관리자는 내용을 보지 않아요 (SQL 38-sales.sql 먼저)</span></label>
    <label class="chk"><input type="checkbox" id="co-fair"${c.modules.fair?" checked":""}> 📐 FAIR 성적서 <span class="hint" style="margin:0">— 기본은 꺼져 있어요. 켜면 아래에서 고른 팀(기본: 고객품질팀)에게만 내 이름 메뉴에 📐 FAIR 성적서가 생겨요. 도면은 각자 브라우저에서만 처리돼요 (주소: weekly/FAIR/)</span></label>
    ${c.modules.fair?`<div class="cosub"><b>📐 FAIR 성적서 · 열어 줄 팀</b><p class="hint" style="margin:2px 0 8px">고른 팀의 팀원(🔀 겸직 포함)만 쓸 수 있어요. 다른 팀에는 메뉴가 보이지 않아요.</p>
    <div class="coevs">${coFairTeams(c).map(t=>`<label class="coev" style="cursor:pointer"><input type="checkbox" data-fairteam="${esc(t.id)}"${t.on?" checked":""} style="margin-right:6px">${esc(t.name)}</label>`).join("")||'<span class="hint" style="margin:0">팀이 없어요</span>'}</div></div>`:""}
    <div class="cosub"><b>📇 명함 · 기본 행사</b><p class="hint" style="margin:2px 0 8px">여기 넣은 행사는 📇 명함을 쓰는 모든 직원의 행사 목록에 기본으로 나와요. 직원은 필요하면 자기 행사를 더 넣을 수 있어요.</p>
    <div class="coevs">${(c.modules.card_events||[]).map((e,i)=>`<span class="coev">${esc(e)}<button type="button" data-coevdel="${i}" aria-label="${esc(e)} 빼기">✕</button></span>`).join("")||'<span class="hint" style="margin:0">아직 없어요</span>'}</div>
    <div class="coevadd"><input id="co-ev" maxlength="40" placeholder="예: K-DEX 2026" aria-label="기본 행사 이름"><button class="btn" type="button" data-coevadd="1">추가</button></div></div>`:'<p class="hint" style="margin:0">Supabase에서 <b>17-projects.sql</b>을 실행하면 고를 수 있어요.</p>'}</section>
  <div class="cofoot"><span class="hint" style="margin:0" id="coState">${c.dirty?"저장하지 않은 변경이 있어요":"저장된 상태예요"}</span><button class="btn ghost" type="button" data-coreset="1" ${c.dirty?"":"disabled"}>되돌리기</button><button class="btn primary" type="button" data-cosave="1" ${c.dirty?"":"disabled"}>저장</button></div>
  </div>`}
function coFairTeams(c){const on=new Set(c.modules.fair_teams||[]);return [...st.teams].sort((x,y)=>(on.has(y.id)-on.has(x.id))||String(x.name).localeCompare(String(y.name),"ko")).map(t=>({id:t.id,name:t.name,on:on.has(t.id)}))}
function coDirty(){if(!adm.co)return;adm.co.dirty=true;const s=$("coState");if(s){s.textContent="저장하지 않은 변경이 있어요";document.querySelectorAll("[data-cosave],[data-coreset]").forEach(b=>b.disabled=false)}}
function readImg(file,maxW,maxH,type,q){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=()=>no(new Error("read"));r.onload=()=>{
  if(file.type==="image/svg+xml"){ok(r.result);return}
  const im=new Image();im.onerror=()=>no(new Error("img"));im.onload=()=>{const k=Math.min(1,maxW/im.width,maxH/im.height);const c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
    const g=c.getContext("2d");g.drawImage(im,0,0,c.width,c.height);
    if(type==="image/png"){try{const D=g.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=-1,y1=-1;
      for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(D[(y*c.width+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
      if(x1>=x0&&(x0>0||y0>0||x1<c.width-1||y1<c.height-1)){const t=document.createElement("canvas");t.width=x1-x0+1;t.height=y1-y0+1;t.getContext("2d").drawImage(c,x0,y0,t.width,t.height,0,0,t.width,t.height);ok(t.toDataURL(type));return}}catch(_){}}
    ok(c.toDataURL(type,q))};im.src=r.result};r.readAsDataURL(file)})}
$("adBody").addEventListener("input",e=>{if(!adm.co)return;
  if(e.target.id==="co-name"){adm.co.name=e.target.value;coDirty()}
  if(e.target.id==="co-pm"){adm.co.modules=Object.assign({},adm.co.modules,{pm:e.target.checked});coDirty()}
  if(e.target.id==="co-its"){adm.co.modules=Object.assign({},adm.co.modules,{its:e.target.checked});coDirty()}
  if(e.target.id==="co-files"){adm.co.modules=Object.assign({},adm.co.modules,{files:e.target.checked});coDirty()}
  if(e.target.id==="co-sales"){adm.co.modules=Object.assign({},adm.co.modules,{sales:e.target.checked});coDirty()}
  if(e.target.id==="co-meet"){adm.co.modules=Object.assign({},adm.co.modules,{meet:e.target.checked});coDirty()}
  if(e.target.id==="co-fair"){const on=e.target.checked,m=Object.assign({},adm.co.modules,{fair:on});
    if(on&&!(m.fair_teams||[]).length)m.fair_teams=st.teams.filter(t=>String(t.name||"").replace(/\s/g,"")==="고객품질팀").map(t=>t.id);   // 처음 켜면 고객품질팀을 골라 둠
    adm.co.modules=m;coDirty();renderAdmin()}
  if(e.target.dataset&&e.target.dataset.fairteam){const id=e.target.dataset.fairteam,l=new Set(adm.co.modules.fair_teams||[]);e.target.checked?l.add(id):l.delete(id);
    adm.co.modules=Object.assign({},adm.co.modules,{fair_teams:[...l]});coDirty()}
  if(e.target.id==="co-lab"){adm.co.modules=Object.assign({},adm.co.modules,{lab:e.target.checked});coDirty()}
  if(e.target.id==="co-dom"){adm.co.mail_domain=e.target.value.replace(/^@+/,"").trim().toLowerCase();coDirty()}});
$("adBody").addEventListener("change",async e=>{const up=e.target.closest("[data-coup]");if(!up||!adm.co||!up.files||!up.files[0])return;
  const f=up.files[0],k=up.dataset.coup;
  try{const url=k==="logo"?await readImg(f,900,300,"image/png"):await readImg(f,1600,1200,"image/jpeg",.82);
    if(url.length>1500000){toast("그림이 너무 커요. 더 작은 그림으로 올려주세요.");return}
    adm.co[k==="logo"?"logo":"report_bg"]=url;adm.co.dirty=true;renderAdmin()}catch(_){toast("그림을 읽지 못했어요. PNG나 JPG로 올려주세요.")}});
$("adBody").addEventListener("keydown",e=>{if(e.target.id==="co-dept"&&e.key==="Enter"){e.preventDefault();document.querySelector("[data-coadd]")?.click()}
  if(e.target.id==="co-ev"&&e.key==="Enter"&&!e.isComposing){e.preventDefault();document.querySelector("[data-coevadd]")?.click()}});
$("adBody").addEventListener("click",async e=>{if(!adm.co)return;const b=e.target.closest("button");if(!b)return;
  if(b.dataset.codel){adm.co.report_depts.splice(+b.dataset.codel,1);adm.co.dirty=true;renderAdmin();return}
  // 📇 명함 기본 행사 (wk_company.modules.card_events, v3.30.0.4)
  if(b.dataset.coevdel!==undefined){const L=[...(adm.co.modules.card_events||[])];L.splice(+b.dataset.coevdel,1);adm.co.modules=Object.assign({},adm.co.modules,{card_events:L});adm.co.dirty=true;renderAdmin();return}
  if(b.dataset.coevadd){const i=$("co-ev"),v=(i.value||"").trim();if(!v){i.focus();return}const L=[...(adm.co.modules.card_events||[])];if(L.includes(v)){toast("이미 있는 행사예요.");return}L.push(v);adm.co.modules=Object.assign({},adm.co.modules,{card_events:L});adm.co.dirty=true;renderAdmin();setTimeout(()=>$("co-ev")&&$("co-ev").focus(),30);return}
  if(b.dataset.coadd){const i=$("co-dept"),v=i.value.trim();if(!v)return;if(adm.co.report_depts.includes(v)){toast("이미 있는 이름이에요.");return}adm.co.report_depts.push(v);adm.co.dirty=true;renderAdmin();setTimeout(()=>$("co-dept")&&$("co-dept").focus(),30);return}
  if(b.dataset.codef){adm.co[b.dataset.codef==="logo"?"logo":"report_bg"]=null;adm.co.dirty=true;renderAdmin();return}
  if(b.dataset.coreset){await loadCo();renderAdmin();return}
  if(b.dataset.cosave){const c=adm.co;if(!c.name.trim()){toast("회사 이름을 적어주세요.");return}
    b.disabled=true;const data={name:c.name.trim(),mail_domain:c.mail_domain,logo:c.logo,report_depts:c.report_depts,report_bg:c.report_bg};if(c.hasMod)data.modules=c.modules;
    try{await api.saveCompany(data);applyCompany(Object.assign({id:1},CO||{},data));c.dirty=false;renderAdmin();F("projPaint");F("fairPaint");F("itsPaint");toast("회사 설정을 저장했어요.")}
    catch(x){toast(errText(x));b.disabled=false}}
});

/* ---------- 관리 → 조직도 (v3.1.0) : 회사마다 다른 구조(사업부>실>팀>파트…)를 자유롭게 ---------- */
const OG_LEVELS0=[{name:"본부",head:"본부장"},{name:"팀",head:"팀장",work:true},{name:"파트",head:"파트장"}];
const OG_TITLES0=["대표이사","부사장","전무","상무","이사","본부장","실장","팀장","파트장","부장","차장","과장","대리","주임","사원"];
const ogBySort=(a,b)=>((+a.sort||0)-(+b.sort||0))||String(a.name).localeCompare(String(b.name),"ko");
const ogRid=p=>p+Math.random().toString(36).slice(2,8).replace(/[^a-z0-9]/g,"x");
const ogJ=x=>JSON.parse(JSON.stringify(x));
let ogLastDrag=0,OGD=null;
async function loadOrg(){
  let us=null,co=null;try{us=await api.units()}catch(_){us=null}try{co=await api.company()}catch(_){}
  const prev=adm.org||{};
  const levels=(co&&Array.isArray(co.org_levels)&&co.org_levels.length)?co.org_levels:ogJ(OG_LEVELS0);
  const o={view:prev.view||"chart",sel:prev.sel||"root",missing:us===null,editing:false,
    units:(us||[]).map(u=>({id:u.id,name:u.name,level:u.level||"",parent_id:u.parent_id||null,sort:+u.sort||0,head:u.head||null,team_id:u.team_id||null})),
    people:adm.people.filter(p=>p.active).map(p=>({email:p.email,name:p.name,team_id:p.team_id||null,unit_id:p.unit_id||null,role:p.role||"member",title:p.title||""})),
    teamName:Object.fromEntries(st.teams.map(t=>[t.id,t.name])),teamSort:Object.fromEntries(st.teams.map(t=>[t.id,+t.sort||0])),
    ceo:(co&&co.ceo)||null,execs:(co&&Array.isArray(co.execs))?co.execs:[],levels,
    titles:(co&&Array.isArray(co.titles)&&co.titles.length)?co.titles:[...OG_TITLES0],paste:prev.paste||"",plan:null,flash:null,adding:false};
  // 조직도에 아직 없는 팀은 대표이사 바로 아래에 자동으로 올려둠
  const wl=(levels.find(l=>l.work)||levels[0]||{name:"팀"}).name;
  // v4.10.0.1: 사람이 있는 팀만 다시 올림 — 사람을 다 옮기고 지운 팀은 🔀 조직 개편 정리에서 닫거나 다시 올림
  const miss=st.teams.filter(t=>!o.units.some(u=>u.team_id===t.id)&&(!o.units.length||adm.people.some(p=>p.active&&(p.team_id===t.id||p.extra_team===t.id)))).sort(ogBySort);
  const lead=t=>{const L=o.people.filter(p=>p.team_id===t.id&&p.role==="leader");return L.length?{email:L[0].email,name:L[0].name,title:L[0].title||""}:null};
  if(miss.length&&us!==null){let s=Math.max(0,...o.units.filter(u=>!u.parent_id).map(u=>u.sort))+10;
    const add=miss.map(t=>({id:ogRid("u"),name:t.name,level:wl,parent_id:null,sort:s+=10,head:lead(t),team_id:t.id}));
    try{for(const u of add)await api.saveUnit(u,true);o.units.push(...add)}catch(_){}}
  // 이름만 적힌 조직장 → 같은 이름으로 등록된 사람이 딱 한 명이면 자동으로 이어 줌
  if(us!==null)for(const u of o.units){const h=u.head;if(!h||h.email||!(h.name||"").trim())continue;
    const m=o.people.filter(p=>p.name===h.name.trim());if(m.length!==1)continue;const p=m[0];
    u.head={email:p.email,name:p.name,title:h.title||p.title||""};const lead=u.team_id&&p.team_id===u.team_id,setT=!p.title&&u.head.title;
    if(lead)p.role="leader";if(setT)p.title=u.head.title;
    try{await api.saveUnit({id:u.id,name:u.name,level:u.level,parent_id:u.parent_id,sort:u.sort,head:u.head,team_id:u.team_id},false);
      if(lead||setT)await api.updatePerson(p.email,Object.assign(lead?{role:"leader"}:{},setT?{title:p.title}:{}))}catch(_){}}
  if(us===null)o.units=st.teams.map((t,i)=>({id:"u_"+t.id,name:t.name,level:wl,parent_id:null,sort:(i+1)*10,head:lead(t),team_id:t.id}));
  adm.org=o;adm.org0=ogJ(o);
}
/* ----- 트리 도우미 ----- */
const ogU=id=>adm.org.units.find(u=>u.id===id);
const ogKids=pid=>adm.org.units.filter(u=>(u.parent_id||null)===(pid||null)).sort(ogBySort);
function ogAnc(id){const out=[];let u=ogU(id),n=0;while(u&&u.parent_id&&n++<50){u=ogU(u.parent_id);if(u)out.push(u)}return out}
function ogSubIds(id){const s=new Set([id]);let add=true;while(add){add=false;adm.org.units.forEach(u=>{if(u.parent_id&&s.has(u.parent_id)&&!s.has(u.id)){s.add(u.id);add=true}})}return s}
function ogWorkOf(id){let u=ogU(id),n=0;while(u&&n++<50){if(u.team_id)return u;u=u.parent_id?ogU(u.parent_id):null}return null}
function ogPUnit(p){if(p.unit_id&&ogU(p.unit_id))return p.unit_id;const t=adm.org.units.find(u=>u.team_id&&u.team_id===p.team_id);return t?t.id:null}
function ogPeopleIn(id,deep){const ids=deep?ogSubIds(id):new Set([id]);return adm.org.people.filter(p=>ids.has(ogPUnit(p)))}
function ogLv(name){return adm.org.levels.find(l=>l.name===name)||{name,head:"조직장"}}
function ogNextLevel(pid){const L=adm.org.levels;if(!pid)return (L[0]||{name:"팀"}).name;const i=L.findIndex(l=>l.name===(ogU(pid)||{}).level);return (L[Math.min(i+1,L.length-1)]||L[L.length-1]||{name:"팀"}).name}
function ogHeadName(u){const h=u.head;if(!h)return "";if(h.email){const p=adm.org.people.find(x=>x.email===h.email);if(p)return p.name}return h.name||""}
function ogHeadTitle(u){return (u.head&&u.head.title)||ogLv(u.level).head||"조직장"}
function ogRenum(pid){ogKids(pid).forEach((u,i)=>u.sort=(i+1)*10)}
function ogTeamFor(id){const w=ogWorkOf(id);if(w)return w;let f=null;const walk=pid=>ogKids(pid).forEach(u=>{if(f)return;if(u.team_id)f=u;else walk(u.id)});walk(id);return f}
function ogSyncPeople(){const o=adm.org;o.people.forEach(p=>{const uid=ogPUnit(p);const w=uid&&ogTeamFor(uid);if(w&&w.team_id!==p.team_id)p.team_id=w.team_id})}
function ogUnitOpts(cur,onlyWork){const out=[];const walk=(pid,d)=>ogKids(pid).forEach(u=>{const ok=!onlyWork||ogTeamFor(u.id);out.push(`<option value="${esc(u.id)}"${u.id===cur?" selected":""}${ok?"":" disabled"}>${"　".repeat(d)}${esc(u.name)}${u.level?` (${esc(u.level)})`:""}</option>`);walk(u.id,d+1)});walk(null,0);return out.join("")}
function ogDfsTeams(){const out=[];const walk=pid=>ogKids(pid).forEach(u=>{if(u.team_id)out.push(u.team_id);walk(u.id)});walk(null);return out}
function ogDiff(){
  const o=adm.org,z=adm.org0,J=JSON.stringify,r={tAdd:[],tUpd:[],uAdd:[],uUpd:[],uDel:[],pAdd:[],pUpd:[],co:false};
  if(!o||!z)return Object.assign(r,{n:0,any:0});
  const zu=Object.fromEntries(z.units.map(u=>[u.id,u])),zp=Object.fromEntries(z.people.map(p=>[p.email,p]));
  o.units.forEach(u=>{const a=zu[u.id];if(!a)r.uAdd.push(u);else if(a.name!==u.name||a.level!==u.level||(a.parent_id||null)!==(u.parent_id||null)||a.sort!==u.sort||J(a.head||null)!==J(u.head||null)||(a.team_id||null)!==(u.team_id||null))r.uUpd.push(u)});
  z.units.forEach(u=>{if(!o.units.some(x=>x.id===u.id))r.uDel.push(u)});
  const order=ogDfsTeams();
  o.units.filter(u=>u.team_id).forEach(u=>{const known=u.team_id in o.teamName,srt=(order.indexOf(u.team_id)+1)*10;
    if(!known)r.tAdd.push({id:u.team_id,name:u.name,sort:srt});else if(o.teamName[u.team_id]!==u.name||o.teamSort[u.team_id]!==srt)r.tUpd.push({id:u.team_id,name:u.name,sort:srt})});
  o.people.forEach(p=>{const a=zp[p.email];if(!a)r.pAdd.push(p);else if(a.team_id!==p.team_id||(a.unit_id||null)!==(p.unit_id||null)||a.role!==p.role||(a.title||"")!==(p.title||"")||a.name!==p.name)r.pUpd.push(p)});
  r.co=J(z.ceo||null)!==J(o.ceo||null)||J(z.execs||[])!==J(o.execs||[])||J(z.levels)!==J(o.levels)||J(z.titles)!==J(o.titles);
  r.n=r.uAdd.length+r.uUpd.length+r.uDel.length+r.tUpd.filter(t=>o.teamName[t.id]!==t.name).length+r.pAdd.length+r.pUpd.length+(r.co?1:0);
  r.any=r.n||r.tUpd.length;return r;
}
function ogState(){const s=$("ogState");if(!s)return;const n=ogDiff().n;s.innerHTML=n?`<b>바뀐 것 ${n}건</b> · 이 브라우저에 저장됨`:"아직 바꾼 것이 없어요";
  document.querySelectorAll('[data-ogact="reset"],[data-rostep="2"]').forEach(b=>b.disabled=!n||(b.dataset.rostep&&adm.org.missing));if(ogEd())rdSave()}
function ogRender(){requestAnimationFrame(()=>{if(typeof ogPopPlace==="function")ogPopPlace()});const pn=document.querySelector(".ogpanel"),ps=pn?pn.scrollTop:0,sc=document.querySelector(".ogpanel .ogscroll.ppl"),ss=sc?sc.scrollTop:0;renderAdmin();
  const p2=document.querySelector(".ogpanel");if(p2)p2.scrollTop=ps;const s2=document.querySelector(".ogpanel .ogscroll.ppl");if(s2){s2.scrollTop=ss;const f=s2.querySelector(".ogflash");if(f){const a=f.offsetTop,b=a+f.offsetHeight;if(a<s2.scrollTop+30||b>s2.scrollTop+s2.clientHeight)s2.scrollTop=b-s2.clientHeight+4}}
  if(adm.org)adm.org.flash=null;if(ogEd())rdSave()}
function ogSelect(k){const ch=adm.org.sel!==k;adm.org.sel=k;adm.org.editing=false;ogRender();const p=document.querySelector(".ogpanel");if(p){p.scrollTop=0;if(ch)wkIn(p,0)}}
/* ----- 화면 ----- */
function orgHtml(){
  const o=adm.org;if(!o)return `<p class="hint">불러오는 중…</p>`;
  if(!o.missing&&(!adm.rg||(!adm.rg.scan&&!adm.rg.err)))setTimeout(rgScan,0);
  if(!ogEd())return `${rgBanner()}${o.missing&&CONFIGURED?'<div class="banner" style="margin:0"><p>조직도 표가 아직 없어요. Supabase에서 <b>6-org.sql</b>을 먼저 실행해 주세요.</p></div>':""}
  <div class="ogbar"><span class="hint ogtip">상자를 누르면 오른쪽에 명단이 나와요 · 조직 이름 · 사람 소속을 바꾸려면 <b>🔀 조직 개편</b> 탭에서 해요</span>
    ${isHR()?`<button class="btn" type="button" data-rogo="1">🔀 조직 개편에서 고치기</button>`:""}</div>
  <div class="oglay withp">${orgChartHtml()}<aside class="ogpanel" aria-label="선택한 조직">${ogPanelHtml()}</aside></div>`;
  const df=ogDiff(),chart=true;
  return `${rgBanner()}${o.missing&&CONFIGURED?'<div class="banner" style="margin:0"><p>조직도 표가 아직 없어요. Supabase에서 <b>6-org.sql</b>을 먼저 실행해 주세요.</p></div>':""}
  <div class="ogbar">

    <span class="hint ogtip">상자를 눌러 오른쪽에서 <b>이름 · 종류</b>를 바로 고쳐요 (두 번 누르면 이름 칸으로) · 상자를 끌어 다른 조직 위에 놓으면 그 아래로, 사이에 놓으면 순서가 바뀌어요 · 오른쪽 명단의 <b>사람을 팀 상자에 끌어 놓으면</b> 팀을 옮겨요</span>
    <span class="ogsave"><span class="hint" id="ogState">${df.n?`<b>바뀐 것 ${df.n}건</b> · 이 브라우저에 저장됨`:"아직 바꾼 것이 없어요"}</span>
    <button class="btn ghost" type="button" data-ogact="reset"${df.n?"":" disabled"}>처음부터 다시</button><button class="btn primary" type="button" data-rostep="2"${df.n&&!o.missing?"":" disabled"}>다음: 확인 · 적용 →</button></span>
  </div>
  ${chart?`<div class="oglay withp">${orgChartHtml()}<aside class="ogpanel" aria-label="선택한 조직">${ogPanelHtml()}</aside></div>`:orgTableHtml()}`;
}
function ogLvIdx(u){const i=adm.org.levels.findIndex(l=>l.name===u.level);return i<0?Math.min(ogAnc(u.id).length,4):Math.min(i,4)}
function ogCard(u,cls){const o=adm.org,n=ogPeopleIn(u.id,true).length,hn=ogHeadName(u),on=o.sel===u.id?" on":"";
  return `<button type="button" class="ogt lv${ogLvIdx(u)}${cls||""}${u.team_id?" work":""}${on}${o.flash===u.id?" ogflash":""}" data-node="${esc(u.id)}" data-unit="${esc(u.id)}">
    ${ogEd()?`<span class="ogeb" data-ogact="uopen" data-id="${esc(u.id)}" role="button" aria-label="${esc(u.name)} 조직 고치기" title="조직 고치기">✎</span><span class="ogh" aria-hidden="true">⠿</span>`:""}<span class="ogtx"><span class="ogtl">${u.level?`<span class="oglv">${esc(u.level)}</span>`:""}<b class="ogtn">${esc(u.name)}</b></span><span class="ogsub">${hn?`<span class="oght">${esc(ogHeadTitle(u))} </span>${esc(hn)}`:`<em>${esc(ogHeadTitle(u))} 미정</em>`}<span class="ogn"> · ${n}명</span></span></span></button>`}
function ogNode(u){const k=ogKids(u.id);return `<div class="ognode" data-wrap="${esc(u.id)}">${ogCard(u)}${k.length?`<div class="ogkids" data-kids="${esc(u.id)}">${k.map(ogNode).join("")}</div>`:""}</div>`}
function orgChartHtml(){
  const o=adm.org,cols=ogKids(null);
  const col=u=>`<div class="ogcol" data-col="${esc(u.id)}" data-wrap="${esc(u.id)}">${ogCard(u," ogdiv")}${ogKids(u.id).length?`<div class="ogkids top" data-kids="${esc(u.id)}">${ogKids(u.id).map(ogNode).join("")}</div>`:""}</div>`;
  const ceo=o.ceo||{},ex=(o.execs||[]).filter(x=>x.name).length;
  return `<div class="ogwrap" id="ogWrap">
    <div class="oglegend">${o.levels.filter(l=>l.name).map((l,i)=>`<span class="lv${Math.min(i,4)}"><i></i>${esc(l.name)}</span>`).join("")}<span class="lgw"><i></i>주간업무 팀</span></div><div class="ogtools">${ogEd()?`${o.adding?ogAddForm():`<button class="ogadd" type="button" data-ogact="addopen">+ 조직 추가</button>`}<button class="ogadd" type="button" data-node="settings" title="조직 종류·직책 정하기">⚙ 조직 종류·직책</button>`:""}<button class="ogadd" type="button" data-ogact="export" title="엑셀(CSV)로 내려받기">⬇ 엑셀</button></div>
    <div class="org"><div class="ogtop"><button type="button" class="ogcard ogceo${o.sel==="root"?" on":""}" data-node="root"><span class="ogdn"><b>${esc(ceo.title||"대표이사")}</b><span class="ogsub">${esc(ceo.name||"이름을 넣어주세요")}${ex?` · 상위 조직장 ${ex}명`:""}</span></span></button></div>
    <div class="ogcols">${cols.map(col).join("")||`<p class="hint" style="margin:20px auto">+ 추가를 눌러 첫 조직을 넣어주세요</p>`}</div></div>${o.pop&&ogU(o.pop)?ogPopHtml(ogU(o.pop)):""}</div>`;
}
function ogAddForm(){const o=adm.org,pid=o.addPar!==undefined?o.addPar:((o.sel&&ogU(o.sel))?o.sel:"");
  return `<div class="ogaddf ognewrow">
    <label class="ogaf"><span>상위 조직</span><select class="ogi" id="og-apar"><option value="">${esc((o.ceo&&o.ceo.title)||"대표이사")}</option>${ogUnitOpts(pid)}</select></label>
    <label class="ogaf"><span>종류</span><select class="ogi" id="og-alv">${o.levels.filter(l=>l.name).map(l=>`<option${l.name===ogNextLevel(pid||null)?" selected":""}>${esc(l.name)}</option>`).join("")}</select></label>
    <label class="ogaf grow"><span>이름</span><input class="ogi" id="og-aname" placeholder="예: 품질보증팀" autocomplete="off"></label>
    <button class="btn primary" type="button" data-ogact="addgo">추가</button><button class="btn ghost" type="button" data-ogact="addclose">닫기</button></div>`}
function ogPopHtml(u){const o=adm.org,savedTeam=u.team_id&&(u.team_id in o.teamName),pplN=savedTeam?ogPeopleIn(u.id,true).length:0,wAnc=ogAnc(u.id).find(x=>x.team_id),wDesc=[...ogSubIds(u.id)].some(id=>id!==u.id&&(ogU(id)||{}).team_id),h=u.head||{};
  if(!o._popPos)requestAnimationFrame(ogPopPlace);
  return `<div class="ogpop" id="ogPop" role="dialog" aria-label="${esc(u.name)} 고치기">
    <div class="ogpoph"><b>조직 고치기</b><button class="ib" type="button" data-ogact="uclose" aria-label="닫기">✕</button></div>
    <label>이름${ogIn(`u:${u.id}:name`,u.name,"조직 이름")}</label>
    <label>종류<select class="ogi" data-ogf="u:${esc(u.id)}:level">${[...new Set([...o.levels.map(l=>l.name),u.level].filter(Boolean))].map(n=>`<option${n===u.level?" selected":""}>${esc(n)}</option>`).join("")}</select></label>
    ${h.email?`<p class="hint" style="margin:0">${esc(ogHeadTitle(u))}: <b>${esc(ogHeadName(u))}</b> · 오른쪽 구성원 표에서 바꿔요</p>`
      :`<div class="ogrow2"><label>${esc(ogLv(u.level).head||"조직장")} (명단 밖)${ogIn(`u:${u.id}:hname`,h.name,"이름 (예: 본부장)")}</label><label style="max-width:100px">직책${ogIn(`u:${u.id}:htitle`,h.title||"",ogLv(u.level).head||"조직장","ogTitles")}</label></div>`}
    <label class="ogchk"><input type="checkbox" data-ogf="u:${esc(u.id)}:work"${u.team_id?" checked":""}${savedTeam||wAnc?" disabled":""}> ${wDesc?"직속 업무 칸 (본부에 바로 속한 사람의 주간 업무)":"주간업무 팀"}</label>
    ${savedTeam?(pplN?`<p class="hint" style="margin:0">업무 기록이 있는 팀이에요. 지우려면 먼저 사람 ${pplN}명을 다른 팀으로 옮겨 주세요. 남은 업무 · 사업 · 회의록은 저장 뒤 <b>🔀 개편 정리</b>에서 이어받을 팀으로 넘깁니다.</p>`
      :'<p class="hint" style="margin:0">업무 기록이 있는 팀이에요. 지우고 저장하면 <b>🔀 개편 정리</b>에서 이 팀의 업무 · 사업 · 회의록 등을 이어받을 팀을 고릅니다.</p>')
      :wAnc?`<p class="hint" style="margin:0">'${esc(wAnc.name)}'의 업무를 함께 써요.</p>`:""}
    <div class="ogrow">${savedTeam&&pplN?"":`<button class="btn ghost danger" type="button" data-ogact="udel" data-id="${esc(u.id)}">조직 지우기</button>`}<span class="spacer"></span><button class="btn primary" type="button" data-ogact="uclose">확인</button></div></div>`}
function ogPopPlace(){const o=adm.org,p=$("ogPop"),w=$("ogWrap");if(!o||!p||!w||!o.pop)return;const c=w.querySelector(`.ogt[data-unit="${CSS.escape(o.pop)}"]`);if(!c)return;
  const wr=w.getBoundingClientRect(),cr=c.getBoundingClientRect();let x=cr.left-wr.left,y=cr.bottom-wr.top+6;
  x=Math.max(8,Math.min(x,wr.width-p.offsetWidth-8));if(y+p.offsetHeight>w.scrollHeight-4)y=Math.max(8,cr.top-wr.top-p.offsetHeight-6);p.style.left=x+"px";p.style.top=y+"px";p.classList.add("in")}
/* ----- 오른쪽 틀 ----- */
const ogIn=(f,v,ph,list)=>`<input class="ogi" data-ogf="${esc(f)}" value="${esc(v||"")}" placeholder="${esc(ph||"")}" autocomplete="off"${list?` list="${list}"`:""}>`;
function ogCrumb(id){const o=adm.org,ceoT=(o.ceo&&o.ceo.title)||"대표이사";const parts=[["root",ceoT]];if(id&&ogU(id))[...ogAnc(id).reverse(),ogU(id)].forEach(u=>parts.push([u.id,u.name]));
  return `<div class="ogcrumb">${parts.map(([k,l],i)=>i<parts.length-1?`<button type="button" data-node="${esc(k)}">${esc(l)}</button><span>›</span>`:`<b>${esc(l)}</b>`).join("")}</div>`}
function ogPanelHtml(){
  const o=adm.org;if(!o.sel||(o.sel!=="root"&&o.sel!=="settings"&&!ogU(o.sel)))o.sel="root";
  const dl=`<datalist id="ogTitles">${o.titles.map(t=>`<option value="${esc(t)}">`).join("")}</datalist>`;
  if(o.sel==="settings"&&!ogEd())o.sel="root";
  if(o.sel==="settings")return dl+ogSettingsHtml();
  o.editing=ogEd();const btns="";
  return dl+btns+(o.sel==="root"?(o.editing?ogRootEdit():ogRootView()):(o.editing?ogUnitEdit(ogU(o.sel)):ogUnitView(ogU(o.sel))));
}
const ogDash='<span class="hint" style="margin:0">-</span>';
function ogKidsTable(pid,edit){const ks=ogKids(pid);
  return `<div class="ogfix kids"><div class="ogscroll"><table class="ogtb fx"><colgroup><col style="width:64px"><col><col style="width:30%"><col style="width:52px"></colgroup><thead><tr><th>종류</th><th>이름</th><th>조직장</th><th class="r">인원</th></tr></thead><tbody>
    ${ks.map(u=>`<tr class="oglink" data-node="${esc(u.id)}"><td><span class="oglv lv${ogLvIdx(u)}">${esc(u.level||"-")}</span></td><td><b>${esc(u.name)}</b>${u.team_id?' <span class="ogwork" title="주간업무 팀">업무</span>':""}</td><td>${ogHeadName(u)?esc(ogHeadName(u)):'<span class="hint" style="margin:0">미정</span>'}</td><td class="r mono">${ogPeopleIn(u.id,true).length}</td></tr>`).join("")||'<tr><td colspan="4" class="hint">아래 조직이 없어요</td></tr>'}
  </tbody></table></div>${edit?`<table class="ogtb fx ognewtb"><colgroup><col style="width:96px"><col><col style="width:76px"></colgroup><tbody><tr class="ognewrow"><td><select class="ogi" id="og-klv">${adm.org.levels.map(l=>`<option${l.name===ogNextLevel(pid)?" selected":""}>${esc(l.name)}</option>`).join("")}</select></td><td><input class="ogi" id="og-kname" placeholder="아래 조직 이름" autocomplete="off"></td><td><button class="btn" type="button" data-ogact="kidadd" data-pid="${esc(pid||"")}">+ 추가</button></td></tr></tbody></table>`:""}</div>`}
// 대표이사 칸이 로그인 계정과 이어졌는지: 이어져야 대표 권한(모든 팀 보기 · 대표 의견 · 사업 결재)이 생김
function ogCeoLink(c){const em=String((c&&c.email)||"").toLowerCase(),p=em&&(adm.people||[]).find(x=>x.active!==false&&String(x.email).toLowerCase()===em);
  return p?`<span class="ogceok">✓ ${esc(p.name)} 계정과 연결됨 · 대표 권한(모든 팀 보기 · 대표이사 코멘트 · 사업 결재)</span>`
    :`<span class="ogceow">⚠ ${em?"이 메일로 등록된 사람이 없어":"메일이 비어 있어"} 대표 권한이 생기지 않아요. 편집에서 <b>🔎 등록된 사람에서 고르기</b>로 지정해 주세요.</span>`}
function ogRootView(){const o=adm.org,c=o.ceo||{},ceoT=c.title||"대표이사",ex=(o.execs||[]).filter(x=>x.name);
  return `${ogCrumb(null)}<div class="ogvh"><h3 class="ogph3">${esc(ceoT)} · 상위 조직장</h3><span class="hint" style="margin:0">${1+ex.length}명</span></div>
  <table class="ogtb fx"><colgroup><col><col style="width:100px"><col style="width:40%"></colgroup><thead><tr><th>이름</th><th>직책</th><th>메일</th></tr></thead><tbody>
    <tr class="lead"><td><b>${c.name?esc(c.name):'<span class="hint" style="margin:0">이름 미정</span>'}</b></td><td>${esc(ceoT)}</td><td class="mono ogmail">${c.email?esc(c.email):ogDash}</td></tr>
    <tr><td colspan="3">${ogCeoLink(c)}</td></tr>
    ${ex.map(x=>`<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.title||"상위 조직장")}</td><td class="mono ogmail">${x.email?esc(x.email):ogDash}</td></tr>`).join("")}</tbody></table>
  <h4 class="ogph4">바로 아래 조직</h4>${ogKidsTable(null,false)}`}
function ogRootEdit(){const o=adm.org,c=o.ceo||{};
  return `${ogCrumb(null)}<h3 class="ogph3">${esc(c.title||"대표이사")} · 상위 조직장</h3>
  <table class="ogtb fx"><colgroup><col><col style="width:100px"><col style="width:38%"><col style="width:30px"></colgroup><thead><tr><th>이름</th><th>직책</th><th>메일</th><th></th></tr></thead><tbody>
    ${isAdm()?`<tr><td colspan="4"><button class="btn sm" type="button" data-ogceopick="1" aria-haspopup="dialog" aria-expanded="false">🔎 등록된 사람에서 고르기</button> ${ogCeoLink(c)}</td></tr>
    <tr class="lead"><td>${ogIn("ceo:x:name",c.name,"대표 이름")}</td><td>${ogIn("ceo:x:title",c.title,"대표이사","ogTitles")}</td><td>${ogIn("ceo:x:email",c.email,"메일 (선택)")}</td><td></td></tr>`
    :`<tr class="lead"><td><b>${esc(c.name||"")}</b></td><td>${esc(c.title||"대표이사")}</td><td class="mono ogmail">${esc(c.email||"")}</td><td></td></tr><tr><td colspan="4"><span class="hint" style="margin:0">대표이사 칸은 대표 권한이 걸려 있어 운영 관리자만 바꿀 수 있어요.</span></td></tr>`}
    ${(o.execs||[]).map((x,i)=>`<tr><td>${ogIn(`ex:${i}:name`,x.name,"이름")}</td><td>${ogIn(`ex:${i}:title`,x.title,"예: 전무","ogTitles")}</td><td>${ogIn(`ex:${i}:email`,x.email,"메일 (선택)")}</td><td><button class="ib" type="button" data-ogact="exdel" data-i="${i}" aria-label="빼기">✕</button></td></tr>`).join("")}
    <tr class="ognewrow"><td colspan="4"><button class="btn ghost" type="button" data-ogact="exadd">+ 상위 조직장 추가 (부사장·전무·상무 등)</button></td></tr></tbody></table>
`}
function ogUnitView(u){const o=adm.org,pp=ogPeopleIn(u.id,true),deep=pp.some(p=>ogPUnit(p)!==u.id),hn=ogHeadName(u),ks=ogKids(u.id);
  const heads=new Set(o.units.filter(x=>x.head&&x.head.email).map(x=>x.head.email)),he=u.head&&u.head.email;
  const rank=p=>{const i=o.titles.indexOf(p.title);return i<0?999:i};
  pp.sort((a,b)=>(b.email===he)-(a.email===he)||heads.has(b.email)-heads.has(a.email)||rank(a)-rank(b)||a.name.localeCompare(b.name,"ko"));
  return `${ogCrumb(u.id)}<div class="ogvh"><h3 class="ogph3">${esc(u.name)}</h3>${u.level?`<span class="oglv lv${ogLvIdx(u)}">${esc(u.level)}</span>`:""}${u.team_id?'<span class="ogwork" title="이 조직 사람들이 주간업무를 함께 써요">주간업무 팀</span>':""}
    <span class="hint" style="margin:0">${hn?`${esc(ogHeadTitle(u))} <b>${esc(hn)}</b>`:`${esc(ogHeadTitle(u))} 미정`} · ${pp.length}명</span></div>
  ${ks.length?`<h4 class="ogph4">아래 조직 ${ks.length}개</h4>${ogKidsTable(u.id,false)}`:""}
  <h4 class="ogph4">구성원</h4>
  <div class="ogfix"><div class="ogscroll ppl"><table class="ogtb fx"><colgroup><col style="width:76px"><col><col style="width:${deep?"26%":"1px"}"><col style="width:34%"></colgroup><thead><tr><th>직책</th><th>이름</th><th>${deep?"소속":""}</th><th>메일</th></tr></thead><tbody>
    ${u.head&&u.head.name&&!u.head.email?`<tr class="lead"><td><span class="ogrole">${esc(ogHeadTitle(u))}</span></td><td><b>${esc(u.head.name)}</b></td><td class="ogmail">${deep?esc(u.name):""}</td><td class="mono ogmail">${u.head.email?esc(u.head.email):ogDash}</td></tr>`:""}
    ${pp.map(p=>{const pu=ogPUnit(p),isH=heads.has(p.email);if(!p.title&&isH){const hu=p.email===he?u:o.units.find(x=>x.head&&x.head.email===p.email);if(hu)p={...p,title:ogHeadTitle(hu)}}   /* 본부 명단에서도 아래 조직 조직장이면 그 호칭(팀장 등) */return `<tr class="${ogEd()?"ogpd":""}${isH?" lead":""}" data-pem="${esc(p.email)}"${ogEd()?' title="끌어서 왼쪽 팀 카드에 놓으면 팀을 옮겨요"':""}><td>${p.title?(isH?`<span class="ogrole">${esc(p.title)}</span>`:esc(p.title)):ogDash}</td><td><b>${esc(p.name)}</b></td><td class="ogmail">${deep&&pu!==u.id?esc((ogU(pu)||{}).name||""):""}</td><td class="mono ogmail" title="${esc(p.email)}">${esc(p.email)}</td></tr>`}).join("")||`<tr><td colspan="4" class="hint">${ogTeamFor(u.id)?"아직 사람이 없어요. '사람' 탭에서 등록하고 소속을 이 조직으로 골라주세요.":"아래에 주간업무 팀을 먼저 만들면 사람을 넣을 수 있어요."}</td></tr>`}
  </tbody></table></div></div>`}
function ogUnitEdit(u){const o=adm.org,z=Object.fromEntries(adm.org0.people.map(p=>[p.email,1])),he=u.head&&u.head.email,ht=ogHeadTitle(u),rl=ogLv(u.level).head||"조직장",w=ogWorkOf(u.id);
  const rank=p=>{const i=o.titles.indexOf(p.title);return i<0?999:i};
  const pp=ogPeopleIn(u.id,false).sort((a,b)=>(b.email===he)-(a.email===he)||rank(a)-rank(b)||a.name.localeCompare(b.name,"ko"));
  const tOpts=cur=>`<option value="">-</option>${[...new Set([...o.titles,cur].filter(Boolean))].map((t,i)=>`<option value="${esc(t)}"${t===cur?" selected":""}>${o.titles.includes(t)?(o.titles.indexOf(t)+1)+". ":""}${esc(t)}</option>`).join("")}`;
  const mem=u.team_id||w?"팀원":"구성원";
  return `${ogCrumb(u.id)}${roNameHtml(u)}<div class="ogvh"><span class="hint" style="margin:0">${w?`구성원 ${pp.length}명 · 역할과 직책을 고쳐요`:`${esc(rl)}을(를) 고쳐요 · 팀원은 아래 팀을 눌러 고쳐요`}</span></div>
  <div class="ogfix"><div class="ogscroll ppl"><table class="ogtb fx ogppl"><colgroup><col><col style="width:104px"><col style="width:120px"><col style="width:30%"><col style="width:30px"></colgroup>
    <thead><tr><th>이름</th><th>역할</th><th>직책</th><th>메일</th><th></th></tr></thead><tbody>
    ${!he&&(u.head&&u.head.name||!w)?`<tr class="lead"><td>${ogIn(`u:${u.id}:hname`,u.head&&u.head.name,rl+" 이름")}</td><td><span class="ogrole">${esc(rl)}</span></td>
      <td><select class="ogi" data-ogf="u:${esc(u.id)}:htitle">${tOpts((u.head&&u.head.title)||ht)}</select></td><td class="ogout">${u.head&&u.head.name&&ogTeamFor(u.id)?`<button class="btn ogreg" type="button" data-ogact="headreg" data-id="${esc(u.id)}" title="명단에 없는 사람이에요. 등록하면 조직도와 이어져요">＋ 사람으로 등록</button>`:'<span class="hint" style="margin:0">명단 밖</span>'}</td><td></td></tr>`:""}
    ${pp.map(p=>`<tr class="ogpd${p.email===he?" lead":""}${o.flash===p.email?" ogflash":""}" data-pem="${esc(p.email)}"><td title="끌어서 왼쪽 팀 카드에 놓으면 팀을 옮겨요"><span class="ogpgrip" aria-hidden="true">⠿</span><b>${esc(p.name)}</b></td>
      <td><select class="ogi" data-ogf="p:${esc(p.email)}:rolex"><option value="head"${p.email===he?" selected":""}>${esc(rl)}</option><option value="member"${p.email!==he?" selected":""}>${mem}</option></select></td>
      <td><select class="ogi" data-ogf="p:${esc(p.email)}:title">${tOpts(p.title)}</select></td>
      <td class="mono ogmail" title="${esc(p.email)}">${esc(p.email)}</td><td></td></tr>`).join("")
      ||(w?`<tr><td colspan="5" class="hint">아직 바로 속한 사람이 없어요.</td></tr>`:"")}
    ${ogTeamFor(u.id)?`<tr class="ogaddrow"><td colspan="5"><button class="btn" type="button" data-ogact="padd" data-id="${esc(u.id)}">＋ 사람 추가</button></td></tr>`:""}
  </tbody></table></div>
</div>
  <p class="hint" style="margin:0">소속 옮기기·퇴사는 '사람' 탭에서 해요.</p>`}
function ogSettingsHtml(){const o=adm.org;
  return `<div class="ogpbtn"><button class="btn" type="button" data-node="root">← 조직도로</button></div>
  <div class="ogcrumb"><b>조직 종류 · 직책</b></div>
  <h3 class="ogph3">조직 종류</h3><p class="hint" style="margin:-6px 0 0">위에서 아래 순서예요. 새 조직을 넣을 때 다음 종류가 먼저 골라져요.</p>
  <table class="ogtb fx"><colgroup><col style="width:58px"><col><col style="width:110px"><col style="width:76px"><col style="width:30px"></colgroup><thead><tr><th>순서</th><th>종류 이름</th><th>조직장 직책</th><th>주간업무</th><th></th></tr></thead><tbody>
    ${o.levels.map((l,i)=>`<tr><td style="white-space:nowrap"><button class="ib" type="button" data-ogact="lvup" data-i="${i}"${i?"":" disabled"} aria-label="위로">↑</button><button class="ib" type="button" data-ogact="lvdn" data-i="${i}"${i<o.levels.length-1?"":" disabled"} aria-label="아래로">↓</button></td>
      <td>${ogIn(`lv:${i}:name`,l.name,"예: 사업부")}</td><td>${ogIn(`lv:${i}:head`,l.head,"예: 사업부장","ogTitles")}</td>
      <td><label class="ogchk"><input type="radio" name="ogwork" data-ogf="lv:${i}:work"${l.work?" checked":""}> 기본</label></td><td><button class="ib" type="button" data-ogact="lvdel" data-i="${i}" aria-label="빼기">✕</button></td></tr>`).join("")}
    <tr class="ognewrow"><td colspan="5"><button class="btn ghost" type="button" data-ogact="lvadd">+ 종류 추가</button></td></tr></tbody></table>
  <p class="hint" style="margin:0">예: 사업부 → 실 → 팀 → 파트. '주간업무 기본'은 한 종류만 고를 수 있고, 그 종류로 새로 만드는 조직이 주간업무 팀이 돼요.</p>
  <h3 class="ogph3" style="margin-top:8px">직책</h3><p class="hint" style="margin:-6px 0 0">1번이 가장 높은 직책이에요. 명단은 이 번호 순서로 정렬돼요. 끌어서 옮기거나 ↑↓로 순서를 바꿔요.</p>
  <ol class="ogtitles" id="ogTitlesList">${o.titles.map((t,i)=>`<li data-ti="${i}" title="끌어서 순서를 바꿔요"><span class="ogtgrip" aria-hidden="true">⠿</span><span class="ogtno">${i+1}</span><span class="ogtnm">${esc(t)}</span><span class="ogtact"><button type="button" class="ib" data-ogact="tup" data-i="${i}"${i?"":" disabled"} aria-label="${esc(t)} 위로">↑</button><button type="button" class="ib" data-ogact="tdn" data-i="${i}"${i<o.titles.length-1?"":" disabled"} aria-label="${esc(t)} 아래로">↓</button><button type="button" class="ib" data-ogact="tdel" data-i="${i}" aria-label="${esc(t)} 빼기">✕</button></span></li>`).join("")}</ol>
  <div class="ogrow"><input class="ogi ognewin" id="og-tadd" placeholder="직책 추가 (예: 그룹장)" autocomplete="off"><button class="btn" type="button" data-ogact="tadd">추가</button></div>`}
function ogExport(){const o=adm.org,rows=[["조직","이름","메일","직책","구분"]];
  if(o.ceo&&o.ceo.name)rows.push(["",o.ceo.name,o.ceo.email||"",o.ceo.title||"대표이사","대표이사"]);
  (o.execs||[]).filter(x=>x.name).forEach(x=>rows.push(["",x.name,x.email||"",x.title||"","상위 조직장"]));
  const walk=pid=>ogKids(pid).forEach(u=>{const path=[...ogAnc(u.id).reverse(),u].map(x=>x.name).join(" > "),here=ogPeopleIn(u.id,false);
    if(u.head&&u.head.name&&!u.head.email)rows.push([path,u.head.name,"",ogHeadTitle(u),"조직장"]);
    here.forEach(p=>rows.push([path,p.name,p.email,p.title||"",u.head&&u.head.email===p.email?"조직장":""]));
    if(!here.length&&!(u.head&&u.head.name))rows.push([path,"","","",""]);walk(u.id)});
  walk(null);
  const csv="﻿"+rows.map(r=>r.map(v=>/[",\n]/.test(v)?`"${String(v).replace(/"/g,'""')}"`:v).join(",")).join("\r\n");
  try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download=`조직_${new Date().toISOString().slice(0,10)}.csv`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  catch(_){toast("내려받지 못했어요.")}
}
/* ----- 저장 ----- */
async function ogSave(){let ok=false;
  const o=adm.org,r=ogDiff();if(!r.any)return true;const b=document.querySelector('[data-ogact="save"]');if(b)b.disabled=true;
  const lists=name=>({projects:[],customers:["내부"],vendors:[],cats:catPreset(name)});
  const clean=h=>h&&((h.name||"").trim()||h.email)?{name:(h.name||"").trim(),title:(h.title||"").trim(),email:h.email||null}:null;
  const depth=u=>ogAnc(u.id).length,row=u=>({id:u.id,name:u.name.trim()||"이름 없음",level:u.level||"",parent_id:u.parent_id||null,sort:u.sort,head:clean(u.head),team_id:u.team_id||null});
  try{
    for(const t of r.tAdd)await api.saveTeam({id:t.id,name:t.name.trim(),sort:t.sort,lists:lists(t.name)},true);
    for(const u of [...r.uAdd].sort((a,b)=>depth(a)-depth(b)))await api.saveUnit(row(u),true);
    for(const u of r.uUpd)await api.saveUnit(row(u),false);
    for(const t of r.tUpd)await api.saveTeam({id:t.id,name:t.name.trim(),sort:t.sort},false);
    if(r.pAdd.length)await api.addPeople(r.pAdd.map(p=>({email:p.email,name:p.name.trim(),team_id:p.team_id,unit_id:p.unit_id||null,role:p.role,title:(p.title||"").trim()||null})));
    for(const p of r.pUpd)await api.updatePerson(p.email,{name:p.name.trim()||p.email,team_id:p.team_id,unit_id:p.unit_id||null,role:p.role,title:(p.title||"").trim()||null});
    for(const u of [...r.uDel].reverse())await api.delUnit(u.id);
    if(r.co){const meta={ceo:clean(o.ceo),execs:(o.execs||[]).map(clean).filter(Boolean),org_levels:o.levels.filter(l=>(l.name||"").trim()),titles:o.titles};
      if(isAdm())await api.saveCompany(meta);else await api.orgMetaSave(meta)}   // 👤 인사 담당: 대표이사 칸은 못 바꿈(서버가 막음)
    toast(r.n?`조직을 저장했어요 (${r.n}건)`:"순서를 맞췄어요");ok=true;
  }catch(x){toast("저장하다 멈췄어요. 일부만 저장됐을 수 있어요. "+errText(x))}
  const view=o.view,sel=o.sel;adm.org=null;adm.rg=null;await loadAdmin();/* 저장 뒤 🔀 개편 정리 다시 셈 (지운 팀이 바로 안내 띠에) */if(adm.org){adm.org.view=view;adm.org.sel=sel}ogRender();paintUser();return ok;
}
/* ----- 입력 ----- */
function ogSet(el,commit){
  const o=adm.org,f=el.dataset.ogf,i1=f.indexOf(":"),i2=f.lastIndexOf(":"),k=f.slice(0,i1),key=f.slice(i1+1,i2),fld=f.slice(i2+1),v=el.type==="checkbox"?el.checked:el.value;
  let re=false;
  if(k==="ceo")o.ceo=Object.assign({},o.ceo||{},{[fld]:String(v).trim()});
  else if(k==="ex"){const x=o.execs[+key];if(x)x[fld]=String(v).trim()}
  else if(k==="lv"){const l=o.levels[+key];if(l){if(fld==="work"){o.levels.forEach(x=>x.work=false);l.work=true;re=true}else{const old=l.name;l[fld]=String(v).trim();if(fld==="name"&&old&&old!==l.name)o.units.forEach(u=>{if(u.level===old)u.level=l.name})}}}
  else if(k==="u"){const u=ogU(key);if(!u)return;
    if(fld==="name")u.name=String(v).trim();
    else if(fld==="level"){u.level=v;re=true}
    else if(fld==="hname"){u.head=Object.assign({title:""},u.head||{},{name:String(v).trim(),email:null})}
    else if(fld==="htitle"){u.head=Object.assign({name:"",email:null},u.head||{},{title:String(v).trim()});if(el.tagName==="SELECT")re=true}
    else if(fld==="headsel"){const prev=u.head&&u.head.email;
      if(!v)u.head=null;else if(v==="__custom")u.head={name:"",title:(u.head&&u.head.title)||"",email:null};
      else{const p=o.people.find(x=>x.email===v);u.head={email:v,name:p?p.name:"",title:(u.head&&u.head.title)||""};if(u.team_id&&p&&p.team_id===u.team_id)p.role="leader"}
      if(prev&&prev!==v&&u.team_id){const q=o.people.find(x=>x.email===prev);if(q&&q.team_id===u.team_id)q.role="member"}
      re=true}
    else if(fld==="work"){if(v)u.team_id=ogRid("t");else if(!(u.team_id in o.teamName))u.team_id=null;ogSyncPeople();re=true}}
  else if(k==="p"&&fld==="rolex"){const p=o.people.find(x=>x.email===key),u=p&&ogU(ogPUnit(p));if(p&&u){
      if(v==="head"){const prev=u.head&&u.head.email;if(prev&&prev!==p.email){const q=o.people.find(x=>x.email===prev);if(q&&u.team_id)q.role="member"}
        const rl=ogLv(u.level).head||"조직장";if(!p.title&&o.titles.includes(rl))p.title=rl;u.head={email:p.email,name:p.name,title:p.title||rl};if(u.team_id)p.role="leader"}
      else{if(u.head&&u.head.email===p.email)u.head=null;if(u.team_id)p.role="member"}
      o.flash=p.email;re=true}}
  else if(k==="p"){const p=o.people.find(x=>x.email===key);if(p){if(fld==="unit"){const w=ogTeamFor(v);if(!w){toast("아래에 주간업무 팀이 없는 조직이에요. 먼저 팀을 만들어 주세요.");re=true}else{p.unit_id=v;p.team_id=w.team_id;if(p.role==="leader"&&!o.units.some(u=>u.team_id===p.team_id&&u.head&&u.head.email===p.email))p.role="member";o.flash=p.email;re=true}}else p[fld]=String(v).trim()}}
  if(re){ogRender();return}
  ogState();if(commit){const w=$("ogWrap");if(w)w.outerHTML=orgChartHtml()}
}
$("adBody").addEventListener("input",e=>{if(!ogEd()||!adm.org)return;
  if(e.target.id==="ogPaste"){adm.org.paste=e.target.value;return}
  if(e.target.dataset.ogf&&e.target.tagName==="INPUT"&&e.target.type!=="checkbox")ogSet(e.target,false)});
$("adBody").addEventListener("change",e=>{if(!ogEd()||!adm.org)return;if(e.target.id==="og-apar"){const l=$("og-alv");if(l)l.value=ogNextLevel(e.target.value||null);return}if(!e.target.dataset.ogf)return;ogSet(e.target,e.target.tagName==="INPUT"&&e.target.type!=="checkbox")});
$("adBody").addEventListener("keydown",e=>{if(!ogEd()||!adm.org||e.key!=="Enter"||e.target.tagName!=="INPUT")return;
  const row=e.target.closest(".ognewrow,.ogrow");if(row){const b=row.querySelector("[data-ogact]");if(b){e.preventDefault();b.click();return}}
  if(e.target.dataset.ogf){e.preventDefault();e.target.blur()}});
$("adBody").addEventListener("click",async e=>{
  if(!ogTab()||!adm.org)return;const o=adm.org;
  if(Date.now()-ogLastDrag<350){e.preventDefault();return}
  const v=e.target.closest("[data-ogview]");if(v){o.view=v.dataset.ogview;ogRender();return}
  const cp=e.target.closest("[data-ogceopick]");if(cp){const L=(adm.people||[]).filter(p=>p.active!==false);
    const pick=em=>{if(!em)return;const p=L.find(x=>x.email===em);if(!p)return;o.ceo=Object.assign({},o.ceo||{},{name:p.name,email:p.email,title:(o.ceo&&o.ceo.title)||"대표이사"});ogRender()};
    if(typeof WKF!=="undefined"&&WKF.peoplePick)F("peoplePick",cp,{people:L.map(p=>({email:p.email,name:p.name,sub:[teamName(p.team_id)||"소속 없음",p.title].filter(Boolean).join(" · ")})),value:(o.ceo||{}).email||null,title:"대표이사 고르기",onPick:pick});
    else{const q=prompt("대표이사 메일");if(q)pick(q.trim().toLowerCase())}return}
  const a=e.target.closest("[data-ogact]");
  if(a&&!ogEd()&&a.dataset.ogact!=="export")return;   // 조직도 탭 = 보기만
  if(o.pop&&!e.target.closest("#ogPop")&&!a){o.pop=null}
  const nd=!a&&e.target.closest("[data-node]");if(nd&&!e.target.closest("input,select,label")){ogSelect(nd.dataset.node);return}
  if(!a&&!o.pop&&document.getElementById("ogPop")){ogRender();return}
  if(!a)return;const k=a.dataset.ogact,val=id=>($(id)?$(id).value.trim():"");
  if(k==="uopen"){o.pop=o.pop===a.dataset.id?null:a.dataset.id;o._popPos=0;ogRender();return}
  if(k==="uclose"){o.pop=null;ogRender();return}
  if(k==="edit"){o.editing=true;ogRender();return}
  if(k==="editdone"){o.editing=false;ogRender();return}
  if(k==="addopen"){o.adding=true;o.addPar=undefined;ogRender();setTimeout(()=>$("og-apar")&&$("og-apar").focus(),40);return}
  if(k==="addclose"){o.adding=false;ogRender();return}
  if(k==="padd"){const uid=a.dataset.id;ogLeaveGuard(()=>gOpen(uid));return}
  if(k==="headreg"){const u=ogU(a.dataset.id);if(!u)return;if(ogDiff().n){toast("먼저 조직도를 저장한 뒤에 등록해 주세요.");return}
    gOpen(u.id,(u.head&&u.head.name)||"");return}
  const mk=(name,level,pid)=>{if(!name){toast("이름을 넣어주세요.");return null}
    if(ogKids(pid).some(u=>u.name===name)){toast("같은 곳에 같은 이름의 조직이 있어요.");return null}
    const lv=o.levels.find(l=>l.name===level)||{},inWork=pid&&ogWorkOf(pid);
    const u={id:ogRid("u"),name,level,parent_id:pid||null,sort:99999,head:null,team_id:lv.work&&!inWork?ogRid("t"):null};
    o.units.push(u);ogRenum(pid||null);o.flash=u.id;return u};
  if(k==="addgo"){const par=$("og-apar").value||"",u=mk(val("og-aname"),$("og-alv").value,par||null);if(!u)return;o.addPar=par;o.sel=u.id;o.editing=false;ogRender();
    setTimeout(()=>{const i=$("og-aname");if(i)i.focus()},40);toast(`'${u.name}'을(를) 넣었어요${u.team_id?" (주간업무 팀)":""}. 저장을 눌러야 반영돼요.`);return}
  if(k==="kidadd"){const pid=a.dataset.pid||null,u=mk(val("og-kname"),$("og-klv").value,pid);if(!u)return;ogRender();setTimeout(()=>$("og-kname")&&$("og-kname").focus(),40);return}
  if(k==="udel"){const u=ogU(a.dataset.id);if(!u)return;const pid=u.parent_id||null;
    if(u.team_id&&ogPeopleIn(u.id,true).length&&!ogWorkOf(pid)){toast("사람이 있는 주간업무 팀은 먼저 사람을 다른 팀으로 옮겨주세요.");return}
    ogKids(u.id).forEach(c=>{c.parent_id=pid;c.sort=u.sort+0.5});o.people.forEach(p=>{if(p.unit_id===u.id)p.unit_id=pid});
    const had=u.team_id&&(u.team_id in o.teamName);
    o.units=o.units.filter(x=>x!==u);ogRenum(pid);ogSyncPeople();o.sel=pid||"root";o.editing=false;o.pop=null;ogRender();toast(had?"조직을 지웠어요. 저장한 뒤 위쪽 🔀 안내 띠에서 남은 자료를 이어받을 팀을 골라 주세요.":"조직을 지웠어요. 저장을 눌러야 실제로 지워져요.");return}
  if(k==="exadd"){o.execs=o.execs||[];o.execs.push({name:"",title:"",email:""});ogRender();setTimeout(()=>{const i=document.querySelector(`[data-ogf="ex:${o.execs.length-1}:name"]`);if(i)i.focus()},40);return}
  if(k==="exdel"){o.execs.splice(+a.dataset.i,1);ogRender();return}
  if(k==="lvadd"){o.levels.push({name:"",head:""});ogRender();setTimeout(()=>{const i=document.querySelector(`[data-ogf="lv:${o.levels.length-1}:name"]`);if(i)i.focus()},40);return}
  if(k==="lvdel"){const l=o.levels[+a.dataset.i];if(l&&l.name&&o.units.some(u=>u.level===l.name)){toast(`'${l.name}' 종류의 조직이 있어서 뺄 수 없어요.`);return}o.levels.splice(+a.dataset.i,1);ogRender();return}
  if(k==="lvup"||k==="lvdn"){const i=+a.dataset.i,j=k==="lvup"?i-1:i+1;if(j<0||j>=o.levels.length)return;[o.levels[i],o.levels[j]]=[o.levels[j],o.levels[i]];ogRender();return}
  if(k==="tadd"){const t=val("og-tadd");if(!t)return;if(o.titles.includes(t)){toast("이미 있어요.");return}o.titles.push(t);ogRender();setTimeout(()=>$("og-tadd")&&$("og-tadd").focus(),40);return}
  if(k==="tdel"){o.titles.splice(+a.dataset.i,1);ogRender();return}
  if(k==="tup"||k==="tdn"){const i=+a.dataset.i,j=k==="tup"?i-1:i+1;if(j<0||j>=o.titles.length)return;[o.titles[i],o.titles[j]]=[o.titles[j],o.titles[i]];ogRender();return}
  if(k==="pdel"){o.people=o.people.filter(p=>p.email!==a.dataset.em);ogRender();return}
  if(k==="padd"){const uid=a.dataset.unit,w=ogWorkOf(uid),name=val("og-nname"),id=val("og-nid").toLowerCase().replace(/\s/g,"");
    if(!w){toast("사람은 주간업무 팀(또는 그 아래 조직)에 넣어요.");return}
    if(!name){toast("이름을 넣어주세요.");$("og-nname").focus();return}if(!id){toast("메일 아이디를 넣어주세요.");$("og-nid").focus();return}
    let em=id;if(!em.includes("@")&&MAIL_DOMAIN)em+="@"+MAIL_DOMAIN;if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){toast("메일 주소를 확인해 주세요.");$("og-nid").focus();return}
    const ex=adm.people.find(p=>p.email===em)||o.people.find(p=>p.email===em);
    if(ex){toast(ex.active===false?`${ex.name} 님은 퇴사 처리된 메일이에요. '사람' 탭에서 다시 살려주세요.`:`이미 등록된 메일이에요 (${ex.name}). 그 사람의 소속을 바꿔서 옮겨주세요.`);return}
    o.people.push({email:em,name,team_id:w.team_id,unit_id:uid,role:"member",title:$("og-ntitle").value||""});o.flash=em;ogRender();
    setTimeout(()=>$("og-nname")&&$("og-nname").focus(),40);return}
  if(k==="reset"){if(!a.dataset.arm){a.dataset.arm="1";a.textContent="한 번 더 누르면 버려요";setTimeout(()=>{if(a.isConnected){delete a.dataset.arm;a.textContent="처음부터 다시"}},3000);return}rdClear();const view=o.view,sel=o.sel;adm.org=ogJ(adm.org0);Object.assign(adm.org,{view,sel});ogRender();return}
  if(k==="save"){await ogSave();return}
  if(k==="sample"){o.paste=OG_SAMPLE;o.plan=null;ogRender();return}
  if(k==="export"){ogExport();return}
  if(k==="parse"){o.paste=$("ogPaste").value;if(!o.paste.trim()){toast("먼저 엑셀에서 복사해 붙여넣어 주세요.");return}o.plan=ogParse(o.paste);ogRender();
    setTimeout(()=>{const s=document.querySelector(".ogplans");if(s)s.scrollIntoView({behavior:"smooth",block:"start"})},40);return}
  if(k==="apply"){const P=o.plan;if(!P)return;Object.assign(o,{units:P.D.units,people:P.D.people,ceo:P.D.ceo,execs:P.D.execs,plan:null,paste:"",view:"chart",sel:"root",editing:false});
    const seen=new Set();o.units.forEach(u=>{const pid=u.parent_id||null;if(!seen.has(pid)){seen.add(pid);ogRenum(pid)}});ogRender();toast("조직도에 반영했어요. 확인하고 저장을 눌러주세요.");return}
});
/* ----- 끌어서 옮기기 : 아이폰 홈 화면처럼 (마우스는 바로, 손가락은 꾹 눌러서) ----- */
const OG_EASE="cubic-bezier(.22,1,.36,1)";
const ogNow=()=>performance.now();
function ogKey(n){return n.dataset.unit?"u:"+n.dataset.unit:n.classList.contains("ogcol")?"c:"+(n.dataset.col||""):null}
function ogRects(){const m=new Map();document.querySelectorAll(".ogcols .ogt[data-unit],.ogcols>.ogcol").forEach(n=>{const k=ogKey(n);if(k){const r=n.getBoundingClientRect();if(r.width)m.set(k,r)}});return m}
function ogFlipFrom(before,skip,dur){document.querySelectorAll(".ogcols .ogt[data-unit],.ogcols>.ogcol").forEach(n=>{const k=ogKey(n);if(!k||k===skip)return;const a=before.get(k),b=n.getBoundingClientRect();
  if(n._fa)n._fa.cancel();
  if(!a){if(b.width)n._fa=n.animate([{opacity:0,transform:"scale(.96)"},{opacity:1,transform:"none"}],{duration:dur,easing:OG_EASE});return}
  const dx=a.left-b.left,dy=a.top-b.top;if(Math.abs(dx)<.5&&Math.abs(dy)<.5)return;
  n._fa=n.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:"none"}],{duration:dur,easing:OG_EASE})})}
function ogFlip(fn){const before=ogRects();fn();ogFlipFrom(before,null,300)}
$("adBody").addEventListener("pointerdown",e=>{
  if(!ogEd()||!adm.org||adm.org.view!=="chart"||(e.button||0)>0||OGD||OPD)return;
  const card=e.target.closest(".ogt[data-unit]");if(!card||!card.dataset.unit)return;
  const id=card.dataset.unit,col=card.classList.contains("ogdiv")?card.closest(".ogcol"):null;
  const el=col||card.closest(".ognode")||card;
  OGD={id,el,card,horiz:!!col,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,on:false,touch:e.pointerType!=="mouse"};
  if(OGD.touch)OGD.timer=setTimeout(()=>{if(OGD&&!OGD.on)ogStart()},300);
});
function ogStart(){const d=OGD;d.on=true;const r=d.card.getBoundingClientRect();d.dx=d.x-r.left;d.dy=d.y-r.top;
  const g=d.card.cloneNode(true);g.classList.add("oggh");g.classList.remove("on","ogover");g.style.width=r.width+"px";g.style.height=r.height+"px";
  const nk=d.el.querySelectorAll(".ogt").length-1;if(nk>0){const b=document.createElement("span");b.className="ogghn";b.textContent=`+${nk}`;g.appendChild(b)}
  Object.assign(d,{gx:r.left,gy:r.top,sc:1,tilt:0,px:d.cx,cand:null,last:0,ch:r.height});
  g.style.transform=`translate(${r.left}px,${r.top}px)`;document.body.appendChild(g);d.g=g;requestAnimationFrame(()=>g.classList.add("up"));
  const ph=document.createElement("div");ph.className=d.horiz?"ogcol ogslotcol":"ogslot";if(!d.horiz)ph.style.height=r.height+"px";d.ph=ph;
  ogFlip(()=>{d.el.after(ph);d.el.style.display="none"});d.to=null;
  document.body.classList.add("ogdragging");if(navigator.vibrate)try{navigator.vibrate(8)}catch(_){}
  d.raf=requestAnimationFrame(ogLoop);
}
function ogLoop(){const d=OGD;if(!d||!d.on)return;
  const tx=d.cx-d.dx,ty=d.cy-d.dy;d.gx+=(tx-d.gx)*.42;d.gy+=(ty-d.gy)*.42;d.sc+=(1.045-d.sc)*.22;
  const vx=d.cx-d.px;d.px=d.cx;d.tilt+=(Math.max(-5,Math.min(5,vx*.35))-d.tilt)*.18;
  d.g.style.transform=`translate(${d.gx.toFixed(2)}px,${d.gy.toFixed(2)}px) rotate(${d.tilt.toFixed(2)}deg) scale(${d.sc.toFixed(4)})`;
  const t=ogNow();if(t-d.last>45){d.last=t;ogPlace()}
  d.raf=requestAnimationFrame(ogLoop);
}
function ogSlot(d,kind){const want=kind==="col"?"ogcol ogslotcol":"ogslot";if(d.ph.className!==want){d.ph.className=want;d.ph.style.height=kind==="col"?"":d.ch+"px"}}
function ogPlace(){
  const d=OGD;if(!d||!d.on)return;const hit=document.elementFromPoint(d.cx,d.cy);if(!hit||(d.ph&&d.ph.contains(hit)))return;
  let want=null;
  const ceo=hit.closest(".ogceo");
  if(ceo)want={mode:"into",target:null,el:ceo};
  else{const card=hit.closest(".ogt[data-unit]");
    if(card&&card.dataset.unit&&!d.el.contains(card)){
      const tgt=card.dataset.unit,colHead=card.classList.contains("ogdiv"),r=card.getBoundingClientRect(),cols=card.closest(".ogcols"),vert=cols&&getComputedStyle(cols).flexDirection==="column";
      const horiz=colHead&&!vert,f=horiz?(d.cx-r.left)/r.width:(d.cy-r.top)/r.height;
      let mode=f<0.3?"before":f>0.7?"after":"into";
      if(d.to&&d.to.target===tgt&&d.to.mode!==mode){const b=d.to.mode==="before"?0.3:d.to.mode==="after"?0.7:null;  // 경계에서 떨리지 않게
        if(d.to.mode==="into"?(f>0.22&&f<0.78):Math.abs(f-b)<0.08)mode=d.to.mode}
      want={mode,target:tgt,el:card,anchor:colHead?card.closest(".ogcol"):card.closest(".ognode"),kind:colHead&&!vert?"col":"row"}}
    else{const box=hit.closest(".ogkids[data-kids]");if(box)want={mode:"into",target:box.dataset.kids||null,box}}}
  if(!want)return;
  const key=want.mode+"|"+want.target+"|"+(want.box?"box":"");
  const t=ogNow();if(!d.cand||d.cand.key!==key){d.cand={key,t};if(d.to)return}else if(t-d.cand.t<70&&d.to)return;
  if(d.to&&d.to.key===key)return;
  document.querySelectorAll(".ogover").forEach(x=>x.classList.remove("ogover"));
  d.to={mode:want.mode,target:want.target,key};
  if(want.mode==="into"&&!want.box){want.el.classList.add("ogover");
    const holder=want.el.classList.contains("ogdiv")?want.el.closest(".ogcol"):want.el.closest(".ognode"),kb=holder&&holder.querySelector(":scope>.ogkids");
    if(kb){ogSlot(d,"row");if(d.ph.parentNode!==kb||d.ph.nextElementSibling)ogFlip(()=>kb.appendChild(d.ph))}else if(d.ph.isConnected)ogFlip(()=>d.ph.remove());
    return}
  if(want.box){ogSlot(d,"row");if(d.ph.parentNode!==want.box||d.ph.nextElementSibling)ogFlip(()=>want.box.appendChild(d.ph));return}
  ogSlot(d,want.kind);ogFlip(()=>{if(want.mode==="before")want.anchor.before(d.ph);else want.anchor.after(d.ph)});
}
document.addEventListener("pointermove",e=>{const d=OGD;if(!d)return;d.cx=e.clientX;d.cy=e.clientY;
  if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;if(d.touch){clearTimeout(d.timer);OGD=null;return}ogStart()}
  e.preventDefault();
},{passive:false});
document.addEventListener("touchmove",e=>{if(OGD&&OGD.on)e.preventDefault()},{passive:false});
document.addEventListener("contextmenu",e=>{if(OGD&&OGD.touch)e.preventDefault()});
function ogApplyMove(id,to){const o=adm.org,u=ogU(id);if(!u||!to)return false;
  let pid,srt;
  if(to.mode==="into"){pid=to.target||null;srt=99999}else{const t=ogU(to.target);if(!t)return false;pid=t.parent_id||null;srt=(+t.sort||0)+(to.mode==="before"?-0.5:0.5)}
  if(pid&&ogSubIds(id).has(pid)){toast("자기 아래 조직 안으로는 옮길 수 없어요.");return false}
  const inWork=pid&&ogWorkOf(pid),hasWork=[...ogSubIds(id)].some(x=>(ogU(x)||{}).team_id);
  if(inWork&&hasWork){toast(`주간업무 팀('${inWork.name}') 안에는 다른 주간업무 팀을 넣을 수 없어요.`);return false}
  const old=u.parent_id||null;u.parent_id=pid;u.sort=srt;ogRenum(old);ogRenum(pid);ogSyncPeople();return true}
function ogDrop(){const d=OGD;if(!d)return;clearTimeout(d.timer);if(!d.on){OGD=null;return}ogLastDrag=Date.now();
  cancelAnimationFrame(d.raf);OGD=null;document.querySelectorAll(".ogover").forEach(x=>x.classList.remove("ogover"));
  const before=ogRects();   // 지금 보이는 자리 (빈칸 포함)
  ogApplyMove(d.id,d.to);ogRender();document.body.classList.remove("ogdragging");
  ogFlipFrom(before,"u:"+d.id,340);
  const tgt=document.querySelector(`.ogt[data-unit="${CSS.escape(d.id)}"]`),g=d.g;
  if(!g)return;
  if(!tgt){g.remove();return}
  const tr=tgt.getBoundingClientRect();tgt.style.visibility="hidden";
  const sub=d.horiz?tgt.closest(".ogcol"):tgt.closest(".ognode");if(sub)sub.querySelectorAll(".ogkids").forEach(k=>k.animate([{opacity:0},{opacity:1}],{duration:260,delay:120,easing:OG_EASE,fill:"backwards"}));
  g.classList.remove("up");g.classList.add("land");
  g.animate([{transform:g.style.transform},{transform:`translate(${tr.left}px,${tr.top}px) rotate(0deg) scale(1)`,width:tr.width+"px",height:tr.height+"px"}],{duration:320,easing:OG_EASE,fill:"forwards"}).finished
    .then(()=>{tgt.style.visibility="";g.remove()},()=>{tgt.style.visibility="";g.remove()});
}
document.addEventListener("pointerup",ogDrop);
/* 👤 사람 끌어서 팀 옮기기 (v4.16.0.3 — 1/2 사용자: "사람을 드래그해서 팀을 옮기면 좋을 것 같아")
   오른쪽 구성원 표의 줄 → 왼쪽 팀 카드에 놓기. 저장 전까지는 화면에서만 (되돌리기 · 저장 그대로). */
let OPD=null;
function ogMovePerson(em,uid){const o=adm.org,p=o.people.find(x=>x.email===em),u=ogU(uid);if(!p||!u)return false;
  const from=ogPUnit(p);if(from===uid){toast(`${p.name} 님은 이미 ${u.name} 소속이에요.`);return false}
  if(!u.team_id&&!ogWorkOf(uid))u.team_id=ogRid("t");   /* 본부 상자에 놓으면 본부 직속 */
  const w=ogTeamFor(uid);if(!w)return false;
  const fu=from&&ogU(from);let wasHead="";if(fu&&fu.head&&fu.head.email===em){fu.head=null;wasHead=fu.name}
  o.units.forEach(x=>{if(x!==fu&&x.head&&x.head.email===em&&!ogSubIds(x.id).has(uid)){x.head=null;wasHead=wasHead||x.name}});
  p.unit_id=uid;p.team_id=w.team_id;if(p.role==="leader"&&!o.units.some(x=>x.team_id===p.team_id&&x.head&&x.head.email===em))p.role="member";
  o.flash=uid;ogRender();
  toast(`${p.name} 님을 ${u.name}(으)로 옮겼어요.${wasHead?` ${wasHead} 조직장 자리는 비었어요.`:""} 저장을 눌러야 반영돼요.`);return true}
$("adBody").addEventListener("pointerdown",e=>{
  if(!ogEd()||!adm.org||adm.org.view!=="chart"||(e.button||0)>0||OGD||OPD)return;
  const tr=e.target.closest("tr.ogpd[data-pem]");if(!tr||e.target.closest("input,select,button,textarea,a"))return;
  const p=adm.org.people.find(x=>x.email===tr.dataset.pem);if(!p)return;
  OPD={em:p.email,name:p.name,tr,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,on:false,touch:e.pointerType!=="mouse"};
  if(OPD.touch)OPD.timer=setTimeout(()=>{if(OPD&&!OPD.on)opdStart()},300);
});
function opdStart(){const d=OPD;d.on=true;document.body.classList.add("ogpdragging");d.tr.classList.add("ogpsrc");
  const g=document.createElement("div");g.className="ogpg";g.innerHTML=`<span class="ogpgrip" aria-hidden="true">⠿</span><b>${esc(d.name)}</b><i>팀 카드에 놓으세요</i>`;document.body.appendChild(g);d.g=g;opdMove()}
function opdMove(){const d=OPD;if(!d||!d.on)return;d.g.style.transform=`translate(${d.cx+12}px,${d.cy+10}px)`;
  const hit=document.elementFromPoint(d.cx,d.cy),c=hit&&hit.closest(".ogt[data-unit]"),id=c?c.dataset.unit:null;
  if(id!==d.to){document.querySelectorAll(".ogt.ogover").forEach(x=>x.classList.remove("ogover"));d.to=id;
    if(c){c.classList.add("ogover");const u=ogU(id);d.g.querySelector("i").textContent=u?`→ ${u.name}`:"팀 카드에 놓으세요"}else d.g.querySelector("i").textContent="팀 카드에 놓으세요"}}
document.addEventListener("pointermove",e=>{const d=OPD;if(!d)return;d.cx=e.clientX;d.cy=e.clientY;
  if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;if(d.touch){clearTimeout(d.timer);OPD=null;return}opdStart()}
  e.preventDefault();opdMove()});
document.addEventListener("touchmove",e=>{if(OPD&&OPD.on)e.preventDefault()},{passive:false});
function opdEnd(cancel){const d=OPD;if(!d)return;clearTimeout(d.timer);OPD=null;if(!d.on)return;ogLastDrag=Date.now();
  document.body.classList.remove("ogpdragging");document.querySelectorAll(".ogt.ogover").forEach(x=>x.classList.remove("ogover"));
  if(d.tr)d.tr.classList.remove("ogpsrc");if(d.g)d.g.remove();if(!cancel&&d.to)ogMovePerson(d.em,d.to)}
document.addEventListener("pointerup",()=>opdEnd(false));
document.addEventListener("pointercancel",()=>opdEnd(true));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&OPD&&OPD.on)opdEnd(true)});
document.addEventListener("pointercancel",()=>{const d=OGD;if(d&&!d.on){clearTimeout(d.timer);OGD=null}else if(d)ogDrop()});


/* ----- 사람 탭에서 쓰는 조직 도우미 (조직도가 있으면 조직, 없으면 팀) ----- */
function pU(id){return (adm.units||[]).find(u=>u.id===id)}
function pKids(pid){return (adm.units||[]).filter(u=>(u.parent_id||null)===(pid||null)).sort((a,b)=>(a.sort-b.sort)||String(a.name).localeCompare(b.name,"ko"))}
function pWork(id){let u=pU(id),n=0;while(u&&n++<50){if(u.team_id)return u;u=u.parent_id?pU(u.parent_id):null}return null}
function pUnitOfTeam(tid){if(!tid)return "";if(!adm.units)return tid;const u=adm.units.find(x=>x.team_id===tid);return u?u.id:""}
function pUnitOf(p){if(!adm.units)return p.team_id;if(p.unit_id&&pU(p.unit_id))return p.unit_id;return pUnitOfTeam(p.team_id)}
function pPath(id){const out=[];let u=pU(id),n=0;while(u&&n++<50){out.unshift(u.name);u=u.parent_id?pU(u.parent_id):null}return out}
function pUnitLabelId(id){if(!adm.units)return teamName(id)||"";const ps=pPath(id);return ps.slice(-2).join(" › ")}
function pUnitLabel(p){if(!p.team_id&&!p.unit_id)return p.is_admin?"관리 계정 (팀 없음)":"";return adm.units?pUnitLabelId(pUnitOf(p)):teamName(p.team_id)}
function pUnitPathOfTeam(tid){if(!adm.units)return "";const u=adm.units.find(x=>x.team_id===tid);return u?pPath(u.parent_id).join(" › ")||"대표이사 바로 아래":"조직도에 아직 없어요"}
// 업무를 쓸 팀: 자기·위쪽 주간업무 팀, 없으면(본부 등) 바로 아래 첫 주간업무 팀
function pTeamFor(id){const w=pWork(id);if(w)return w;let f=null;const walk=pid=>pKids(pid).forEach(u=>{if(f)return;if(u.team_id)f=u;else walk(u.id)});walk(id);return f}
/* 본부 직속 (1/2): 주간업무 팀이 아닌 조직을 소속으로 고르면 저장할 때 그 조직 이름의 업무 칸을 만듦 */
async function pEnsureOwn(uid){if(!adm.units||!uid)return;const u=pU(uid);if(!u||pWork(uid))return;const id=ogRid("t");
  await api.saveTeam({id,name:u.name,sort:999,lists:{projects:[],customers:["내부"],vendors:[],cats:catPreset(u.name)}},true);
  await api.saveUnit({id:u.id,name:u.name,level:u.level||"",parent_id:u.parent_id||null,sort:u.sort,head:u.head||null,team_id:id},false);
  u.team_id=id;try{st.teams=await api.teams()}catch(_){}}
function pPlace(v){if(!adm.units)return {team_id:v||"",unit_id:null};const w=pTeamFor(v);return {team_id:w?w.team_id:"",unit_id:v||null}}
function pUnitOpts(cur){if(!adm.units)return st.teams.map(t=>`<option value="${esc(t.id)}"${cur===t.id?" selected":""}>${esc(t.name)}</option>`).join("");
  const out=[];const walk=(pid,d)=>pKids(pid).forEach(u=>{const ok=pTeamFor(u.id),own=pWork(u.id);out.push(`<option value="${esc(u.id)}"${u.id===cur?" selected":""}>${"　".repeat(d)}${esc(u.name)}${!own?" · 직속 (업무 칸이 새로 생겨요)":""}</option>`);walk(u.id,d+1)});walk(null,0);return out.join("")}
function pFindUnit(v){v=String(v||"").trim();if(!v)return null;
  if(!adm.units){const t=st.teams.find(t=>t.name===v||t.id===v||t.name.replace(/\s/g,"")===v.replace(/\s/g,""));return t?t.id:null}
  const segs=v.split(/\s*(?:>|›|\/)\s*/).filter(Boolean),nm=x=>x.replace(/\s/g,"");
  let cand=adm.units.filter(u=>nm(u.name)===nm(segs[segs.length-1]));
  if(segs.length>1)cand=cand.filter(u=>{const ps=pPath(u.id).map(nm);return segs.map(nm).every((x,i,a)=>ps[ps.length-a.length+i]===x)});
  return cand.length===1?cand[0].id:null}

/* 직책 끌어서 순서 바꾸기 (마우스·터치). 잡은 칸은 손을 따라 떠서 움직이고, 다른 칸은 부드럽게 비켜 줌 */
(function(){
  let d=null;const RM=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  const slots=list=>[...list.children].map(li=>({li,x:li.offsetLeft,y:li.offsetTop,w:li.offsetWidth,h:li.offsetHeight}));   // 변형(transform) 영향 없는 실제 자리
  function flip(list,mv){const first=new Map([...list.children].map(x=>[x,x.getBoundingClientRect()]));mv();
    [...list.children].forEach((x,i)=>{const n=x.querySelector(".ogtno");if(n)n.textContent=i+1;if(x===d.li&&d.g){const gn=d.g.querySelector(".ogtno");if(gn)gn.textContent=i+1}if(x===d.li)return;const a=first.get(x),b=x.getBoundingClientRect(),dx=a.left-b.left,dy=a.top-b.top;
      if((dx||dy)&&x.animate&&!RM()){x.getAnimations().forEach(an=>an.cancel());x.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:"none"}],{duration:220,easing:"cubic-bezier(.22,1,.36,1)"})}})}
  document.addEventListener("pointerdown",e=>{
    const li=e.target.closest("#ogTitlesList li");if(!li||e.target.closest("button")||e.button>0)return;
    const r=li.getBoundingClientRect();d={li,list:li.parentElement,x:e.clientX,y:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top,on:false,id:e.pointerId,px:e.clientX,py:e.clientY,raf:0};
  });
  function start(){
    const r=d.li.getBoundingClientRect(),g=d.li.cloneNode(true);
    g.className="ogtghost";g.removeAttribute("data-ti");g.querySelector(".ogtact")&&g.querySelector(".ogtact").remove();
    Object.assign(g.style,{width:r.width+"px",height:r.height+"px",left:r.left+"px",top:r.top+"px"});
    document.body.appendChild(g);d.g=g;d.li.classList.add("ogtph");d.list.classList.add("ogtdragging");d.on=true;
    try{d.li.setPointerCapture(d.id)}catch(_){}
  }
  function frame(){
    d.raf=0;if(!d||!d.on)return;
    d.g.style.transform=`translate(${d.px-d.ox-parseFloat(d.g.style.left)}px,${d.py-d.oy-parseFloat(d.g.style.top)}px) scale(1.05)`;
    const lr=d.list.getBoundingClientRect(),cx=d.px-lr.left,cy=d.py-lr.top;
    const S=slots(d.list),cur=S.findIndex(s=>s.li===d.li);
    const hit=S.findIndex(s=>s.li!==d.li&&cx>=s.x&&cx<=s.x+s.w&&cy>=s.y&&cy<=s.y+s.h);
    if(hit<0)return;
    const t=S[hit].li;flip(d.list,()=>d.list.insertBefore(d.li,hit>cur?t.nextSibling:t));
  }
  document.addEventListener("pointermove",e=>{
    if(!d||e.pointerId!==d.id)return;
    if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return;start()}
    e.preventDefault();d.px=e.clientX;d.py=e.clientY;if(!d.raf)d.raf=requestAnimationFrame(frame);
  },{passive:false});
  const end=e=>{
    if(!d||(e&&e.pointerId!==d.id))return;const x=d;if(x.raf)cancelAnimationFrame(x.raf);d=null;
    if(!x.on)return;
    const finish=()=>{x.g.remove();x.li.classList.remove("ogtph");x.list.classList.remove("ogtdragging");
      const o=adm.org;if(!o)return;const order=[...x.list.children].map(li=>o.titles[+li.dataset.ti]).filter(v=>v!=null);
      if(order.length===o.titles.length&&order.join("\n")!==o.titles.join("\n")){o.titles=order;ogRender()}};
    const r=x.li.getBoundingClientRect();
    if(RM()||!x.g.animate){finish();return}
    x.g.animate([{transform:x.g.style.transform},{transform:`translate(${r.left-parseFloat(x.g.style.left)}px,${r.top-parseFloat(x.g.style.top)}px) scale(1)`}],{duration:200,easing:"cubic-bezier(.22,1,.36,1)",fill:"forwards"}).onfinish=finish;
  };
  document.addEventListener("pointerup",end);document.addEventListener("pointercancel",end);
})();

/* ===== 🔀 조직 개편 탭 (v4.16.0.3 — 1/2 사용자: "조직개편 탭을 하나 만들고 그 안에서 드래그로 옮기고 이름을 쉽게 바꾸게, 조직도는 보여지게만,
   인사/조직 정보 주고받는 게 복잡하면 기능에 따라 정리") — ① 조직 · 사람 바꾸기 → ② 확인 · 적용(조직도 저장) → ③ 기능별 자료 넘기기(wk_org_apply)
   개편안은 적용 전까지 이 브라우저에만(localStorage wk-reorg-<메일>): 조직 칸은 통째로, 사람은 바꾼 사람만(그 사이 서버 값이 바뀐 사람은 건너뜀) */
const rdKey=()=>"wk-reorg-"+((st.me&&st.me.email)||"");
function rdSig(o){const J=JSON.stringify;return J([(o.units||[]).map(u=>[u.id,u.name,u.level,u.parent_id||null,u.sort,u.head||null,u.team_id||null]).sort((a,b)=>a[0]<b[0]?-1:1),o.ceo||null,o.execs||[],o.levels||[],o.titles||[]])}
function rdSave(){const o=adm.org,z=adm.org0;if(!o||!z||o.missing)return;const d=ogDiff();
  try{if(!d.n){localStorage.removeItem(rdKey());return}
    const zp=Object.fromEntries(z.people.map(p=>[p.email,p])),ch=o.people.filter(p=>{const a=zp[p.email];return !a||JSON.stringify(a)!==JSON.stringify(p)}).map(p=>({p,was:zp[p.email]||null}));
    localStorage.setItem(rdKey(),JSON.stringify({v:1,at:Date.now(),base:rdSig(z),units:o.units,ceo:o.ceo,execs:o.execs,levels:o.levels,titles:o.titles,people:ch}))}catch(_){}}
function rdClear(){try{localStorage.removeItem(rdKey())}catch(_){}adm.rdOld=null}
function rdLoadRaw(){try{const d=JSON.parse(localStorage.getItem(rdKey())||"null");return d&&d.v===1?d:null}catch(_){return null}}
function rdApply(d){const o=adm.org;let skip=0;
  Object.assign(o,{units:ogJ(d.units),ceo:d.ceo||null,execs:d.execs||[],levels:d.levels||o.levels,titles:d.titles||o.titles});
  (d.people||[]).forEach(({p,was})=>{const i=o.people.findIndex(x=>x.email===p.email);
    if(i<0){if(!was&&!(adm.people||[]).some(x=>x.email===p.email))o.people.push(p);else skip++;return}
    if(was&&JSON.stringify(o.people[i])!==JSON.stringify(was)){skip++;return}o.people[i]=p});
  if(!o.units.some(u=>u.id===o.sel))o.sel="root";return skip}
function rdRestore(){const o=adm.org;if(!o||o.missing)return;const d=rdLoadRaw();adm.rdOld=null;if(!d)return;
  if(d.base===rdSig(adm.org0)){const sk=rdApply(d);if(ogDiff().n)toast(`만들던 개편안을 이어서 보여 드려요.${sk?` 그 사이 다른 곳에서 바뀐 사람 ${sk}명은 지금 상태로 두었어요.`:""}`);else rdClear()}
  else adm.rdOld=d}
const roWhen=t=>{const d=new Date(t);return `${d.getMonth()+1}. ${d.getDate()} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`};
function roNameHtml(u){const o=adm.org,savedTeam=u.team_id&&(u.team_id in o.teamName),ppl=ogPeopleIn(u.id,true).length;
  return `<div class="ro-name"><label class="ro-nm"><span>이름</span><input class="ogi" id="roName" data-ogf="u:${esc(u.id)}:name" value="${esc(u.name)}" autocomplete="off" aria-label="조직 이름"></label>
    <label class="ro-lv"><span>종류</span><select class="ogi" data-ogf="u:${esc(u.id)}:level">${[...new Set([...o.levels.map(l=>l.name),u.level].filter(Boolean))].map(n=>`<option${n===u.level?" selected":""}>${esc(n)}</option>`).join("")}</select></label>
    ${savedTeam&&ppl?`<span class="hint ro-delh" title="사람을 모두 다른 팀으로 옮기면 지울 수 있어요">사람 ${ppl}명을 옮기면 지울 수 있어요</span>`:`<button class="btn ghost danger sm" type="button" data-ogact="udel" data-id="${esc(u.id)}">조직 지우기</button>`}</div>`}
function roStepsHtml(){const n=adm.org?ogDiff().n:0,R=adm.rg,S=R&&R.scan,left=S?(S.teams||[]).length+rgPeople().length:0,st1=adm.rs||1;
  const b=(k,l,sub,dis)=>`<button type="button" class="ro-st${st1===k?" on":""}" data-rostep="${k}"${dis?" disabled":""}><i>${k}</i><span><b>${l}</b><em>${sub}</em></span></button>`;
  return `<div class="ro-steps" role="tablist" aria-label="조직 개편 단계">${b(1,"조직 · 사람 바꾸기",n?`바뀐 것 ${n}건`:"끌어서 옮기고 이름 고치기")}<span class="ro-ar">→</span>${b(2,"확인 · 적용",n?"바뀌기 전 → 후 보기":"바꾼 것이 없어요",!n)}<span class="ro-ar">→</span>${b(3,"기능별 자료 넘기기",left?`정리할 것 ${left}건`:"남은 자료 없음")}</div>`}
/* 조직도 팀장 칸 ↔ 역할(팀장) 맞추기 (1/2 데이터 점검: 본부장이 된 사람의 예전 '팀장' 역할이 남아 한 팀에 팀장이 둘)
   팀 칸에 팀장(조직장)이 있으면 그 사람만 역할 팀장, 같은 팀 다른 사람은 팀원. 팀장 칸이 비었고 역할 팀장이 딱 한 명이면 그 사람을 팀장 칸에. 바뀐 건 ② 목록에 나옴 */
/* 본부 직속 (1/2 사용자: "본부장이면 본부장이지" — '업무는 첫 번째 팀'으로 붙이지 않음): 주간업무 팀이 아닌 조직에 바로 속한 사람이 있으면 그 조직 이름의 업무 칸(팀)을 만듦 */
function ogDirectTeams(){const o=adm.org;if(!o||o.missing)return;
  o.units.forEach(u=>{if(u.team_id||ogWorkOf(u.id))return;if(o.people.some(p=>p.unit_id===u.id))u.team_id=ogRid("t")});ogSyncPeople()}
function ogRoleSync(){const o=adm.org;if(!o||o.missing)return;
  o.units.filter(u=>u.team_id).forEach(u=>{const ppl=o.people.filter(p=>p.team_id===u.team_id),he=String((u.head&&u.head.email)||"").toLowerCase(),hp=he&&ppl.find(p=>p.email.toLowerCase()===he);
    if(hp)ppl.forEach(p=>{const w=p===hp?"leader":"member";if(p.role!==w&&(p.role==="leader"||p.role==="member"))p.role=w});
    else if(!he){const L=ppl.filter(p=>p.role==="leader");if(L.length===1)u.head={email:L[0].email,name:L[0].name,title:L[0].title||ogHeadTitle(u)}}})}
function reorgHtml(){const o=adm.org;if(!o)return `<p class="hint">불러오는 중…</p>`;ogDirectTeams();ogRoleSync();
  if(!o.missing&&(!adm.rg||(!adm.rg.scan&&!adm.rg.err)))setTimeout(rgScan,0);
  if(!adm.rs)adm.rs=1;if(adm.rs===2&&!ogDiff().n)adm.rs=1;
  const old=adm.rdOld?`<div class="rg-ban ro-old"><span>지난 ${roWhen(adm.rdOld.at)}에 만들던 개편안이 있어요. 그 사이 조직도가 바뀌어 지금 조직도 위에 다시 얹어야 해요.</span><span><button class="btn ghost" type="button" data-rodraft="drop">버리기</button> <button class="btn primary" type="button" data-rodraft="load">다시 얹어 보기</button></span></div>`:"";
  const body=adm.rs===2?roReviewHtml():adm.rs===3?rgHtml():orgHtml();
  return `${roStepsHtml()}${adm.rs===1?old:""}${body}`}
/* ② 바뀌기 전 → 후 */
function roChanges(){const o=adm.org,z=adm.org0,J=JSON.stringify,zu=Object.fromEntries(z.units.map(u=>[u.id,u])),zp=Object.fromEntries(z.people.map(p=>[p.email,p]));
  const un=(id,src)=>{const u=(src||o.units).find(x=>x.id===id);return u?u.name:((src||o.units)===z.units?"":"")||((o.ceo&&o.ceo.title)||"대표이사")};
  const par=(u,src)=>u.parent_id?((src.find(x=>x.id===u.parent_id)||{}).name||"?"):((o.ceo&&o.ceo.title)||"대표이사");
  const hn=h=>h?(h.name||h.email||""):"";
  const org=[],ppl=[],co=[];let order=0;
  o.units.forEach(u=>{const a=zu[u.id];
    if(!a){org.push({k:"add",t:`<b>${esc(u.name)}</b> 새로 만듦`,s:`${esc(u.level||"")} · ${esc(par(u,o.units))} 아래${u.team_id?" · 주간업무 팀":""}`});return}
    const bits=[];
    if(a.name!==u.name)bits.push(`이름 <s>${esc(a.name)}</s> → <b>${esc(u.name)}</b>`);
    if((a.parent_id||null)!==(u.parent_id||null))bits.push(`위치 ${esc(par(a,z.units))} 아래 → <b>${esc(par(u,o.units))}</b> 아래`);
    if(a.level!==u.level)bits.push(`종류 ${esc(a.level||"-")} → <b>${esc(u.level||"-")}</b>`);
    if(J(a.head||null)!==J(u.head||null)&&hn(a.head)!==hn(u.head))bits.push(`${esc(ogHeadTitle(u))} ${esc(hn(a.head)||"미정")} → <b>${esc(hn(u.head)||"미정")}</b>`);
    if(!a.team_id&&u.team_id)bits.push(o.units.some(x=>x.parent_id===u.id)?"<b>직속 업무 칸</b> 생김 (여기 바로 속한 사람의 주간 업무)":"주간업무 팀으로");
    if(bits.length)org.push({k:"upd",t:`<b>${esc(u.name)}</b>`,s:bits.join(" · ")});else if(a.sort!==u.sort)order++});
  z.units.forEach(u=>{if(o.units.some(x=>x.id===u.id))return;const rec=u.team_id&&(u.team_id in o.teamName);
    org.push({k:"del",t:`<b>${esc(u.name)}</b> 없앰`,s:rec?"업무 기록이 있는 팀 — 적용한 뒤 ③ 에서 이어받을 팀을 골라요":"남은 자료 없음"})});
  o.people.forEach(p=>{const a=zp[p.email];if(!a){ppl.push({k:"add",t:`<b>${esc(p.name)}</b> 새로 등록`,s:esc(un(ogPUnit(p)))});return}
    const fu=ogPUnitOf(a,z),tu=ogPUnit(p),bits=[];
    if(fu!==tu)bits.push(`${esc((z.units.find(x=>x.id===fu)||{}).name||"소속 없음")} → <b>${esc((o.units.find(x=>x.id===tu)||{}).name||"소속 없음")}</b>`);
    if(a.role!==p.role)bits.push(p.role==="leader"?"팀장으로":"팀장에서 팀원으로");
    if((a.title||"")!==(p.title||""))bits.push(`직책 ${esc(a.title||"-")} → <b>${esc(p.title||"-")}</b>`);
    if(a.name!==p.name)bits.push(`이름 ${esc(a.name)} → <b>${esc(p.name)}</b>`);
    if(bits.length)ppl.push({k:fu!==tu?"move":"upd",t:`<b>${esc(p.name)}</b>`,s:bits.join(" · ")})});
  if(J(z.ceo||null)!==J(o.ceo||null))co.push({k:"upd",t:"대표이사 칸",s:`${esc(hn(z.ceo)||"-")} → <b>${esc(hn(o.ceo)||"-")}</b>`});
  if(J(z.execs||[])!==J(o.execs||[]))co.push({k:"upd",t:"상위 조직장 명단",s:`${(o.execs||[]).filter(x=>x.name).map(x=>esc(x.name)).join(" · ")||"없음"}`});
  if(J(z.levels)!==J(o.levels))co.push({k:"upd",t:"조직 종류",s:o.levels.filter(l=>l.name).map(l=>esc(l.name)).join(" → ")});
  if(J(z.titles)!==J(o.titles))co.push({k:"upd",t:"직책 순서",s:o.titles.map(esc).join(" · ")});
  return {org,ppl,co,order}}
function ogPUnitOf(p,src){if(p.unit_id&&src.units.some(u=>u.id===p.unit_id))return p.unit_id;const t=src.units.find(u=>u.team_id&&u.team_id===p.team_id);return t?t.id:null}
function roReviewHtml(){const c=roChanges(),mv=c.ppl.filter(x=>x.k==="move").length,del=c.org.filter(x=>x.k==="del").length,R=adm.rsure;
  const ico={add:"＋",upd:"✎",del:"－",move:"→"};
  const list=(h,L)=>L.length?`<h3 class="ogph3">${h} <span class="hint">${L.length}건</span></h3><ul class="ro-ch">${L.map(x=>`<li class="${x.k}"><i>${ico[x.k]}</i><span>${x.t}<em>${x.s}</em></span></li>`).join("")}</ul>`:"";
  return `<div class="ro-rv">
  <p class="rg-lead">아래대로 바뀝니다. <b>적용</b>을 누르면 조직도 · 사람 소속이 한 번에 바뀌고, 이어서 ③ 에서 예전 팀 자료를 넘깁니다.</p>
  ${list("조직",c.org)}${c.order?`<p class="hint" style="margin:0">순서만 바뀐 조직 ${c.order}개</p>`:""}${list("사람",c.ppl)}${list("회사 · 조직 설정",c.co)}
  <div class="ro-auto"><b>따로 할 일 없이 저절로 따라가는 것</b> — 조직 이름 · 위치 · 조직장이 바뀌면 상위 조직장 보기, 새로 올리는 결재선, 영업 열람, 사업관리 권한, 화면의 팀 이름이 새 조직도를 그대로 씁니다. 이미 올린 결재 문서의 결재선은 올릴 때 그대로입니다.</div>
  ${mv||del?`<div class="ro-next">적용한 뒤 <b>③ 기능별 자료 넘기기</b>에서 ${del?`없앤 조직 ${del}개의 자료`:""}${del&&mv?"와 ":""}${mv?`팀을 옮긴 ${mv}명이 쓰던 업무`:""}를 새 팀으로 넘깁니다.</div>`:""}
  <div class="rg-foot"><button class="btn" type="button" data-rostep="1">← 더 고치기</button><span class="spacer"></span>
    ${R?`<span class="rg-warn">조직도와 사람 소속이 바로 바뀝니다.</span><button class="btn ghost" type="button" data-roapply="no">취소</button><button class="btn danger" type="button" data-roapply="go">네, 적용합니다</button>`
      :`<button class="btn primary" type="button" data-roapply="sure"${adm.org.missing?" disabled":""}>적용</button>`}</div></div>`}
async function roApply(){const keep=rdLoadRaw();rdClear();adm.rsure=false;const ok=await ogSave();
  if(!ok){if(keep)try{localStorage.setItem(rdKey(),JSON.stringify(keep))}catch(_){};adm.rs=1;rdRestore();renderAdmin();return}
  adm.rs=3;adm.rg=null;renderAdmin();toast("조직도를 바꿨어요. 이제 ③ 에서 예전 팀 자료를 넘겨 주세요.")}
document.addEventListener("click",async e=>{if(!$("adminPanel")||$("adminPanel").hidden)return;
  const g=e.target.closest("[data-rogo]");if(g){adm.tab="reorg";adm.rs=1;const was=adm.org;adm.org=was?{view:was.view,sel:was.sel}:null;await loadOrg();rdRestore();renderAdmin();return}
  const s=e.target.closest("[data-rostep]");if(s&&!s.disabled&&ogEd()){const k=+s.dataset.rostep;if(k===2&&!ogDiff().n)return;adm.rs=k;adm.rsure=false;if(k===3&&adm.rg)adm.rg.done=adm.rg.done||null;renderAdmin();const w=document.querySelector("#adBody .adwrap");if(w)w.scrollTop=0;return}
  const d=e.target.closest("[data-rodraft]");if(d&&ogEd()){const old=adm.rdOld;if(d.dataset.rodraft==="drop"){rdClear();renderAdmin();return}
    if(old){adm.rdOld=null;const sk=rdApply(old);ogRender();toast(`예전 개편안을 지금 조직도 위에 얹었어요. 바뀐 것을 확인해 주세요.${sk?` 그 사이 바뀐 사람 ${sk}명은 지금 상태로 두었어요.`:""}`)}return}
  const ap=e.target.closest("[data-roapply]");if(ap&&ogEd()){const k=ap.dataset.roapply;if(k==="sure"){adm.rsure=true;renderAdmin();return}if(k==="no"){adm.rsure=false;renderAdmin();return}
    if(k==="go"){if(ap.disabled)return;ap.disabled=true;ap.textContent="적용하는 중…";await roApply()}}});
$("adBody").addEventListener("dblclick",e=>{if(!ogEd()||!adm.org)return;const c=e.target.closest(".ogt[data-unit]");if(!c)return;
  if(adm.org.sel!==c.dataset.unit)ogSelect(c.dataset.unit);setTimeout(()=>{const i=$("roName");if(i){i.focus();i.select()}},60)});
/* ===== 🔀 조직 개편 정리 (v4.10.0.1 · SQL 45 — 12/21 사용자: "조직도에서 바꾸면 기능별로 어떻게 되지? 한번에 처리할 방법") =====
   조직도에서 팀을 지우거나 합치고 사람을 옮기면 각 기능의 자료는 예전 팀 id 에 남음 → 여기서 한 번에 옮김.
   ① 없어진 팀(조직도에 없고 사람도 없음) → 이어받을 팀 (사업 · ITS 시트는 하나씩 다른 팀 = 팀이 나뉠 때) / 닫기만 / 조직도에 다시 올리기
   ② 예전 팀에 업무가 남은 사람 → 진행 중인 업무만 / 전부 / 그대로.  미리 셈(api.orgApply dry) → 적용. 없어진 팀은 닫힘(closed_at) — 고르기 목록에서 빠짐. */
const RG_N=[["items","주간 업무"],["projects","📐 사업"],["partner","📐 함께하는 팀"],["meetings","📝 회의록"],["its","🧾 ITS"],["reports","팀 보고서"],["appr","✍ 결재 문서"],["cards","명함"],["notices","📣 팀 공지"],["files","📁 자료실"]];
const RG_PV=[["p_items","팀을 옮긴 사람의 주간 업무"],["p_cards","팀을 옮긴 사람의 명함"],["items","주간 업무 (쓴 사람의 지금 팀으로)"],["projects","📐 사업관리 사업"],["partner","📐 함께하는 팀"],["meetings","📝 회의록"],["its","🧾 ITS (시트 · 요청 부서 · Action)"],["share","공유 범위 (회의록 · ITS)"],["reports","팀 보고서"],["notices","📣 팀 공지"],["files","📁 자료실 공유 대상"],["cards","명함"],["appr","✍ 결재 문서"],["conf","회사 설정 (영업 조직 · 결재 사용 조직 · 문서 번호)"],["closed","닫는 팀"]];
const RG_KEEP="__keep";
async function rgScan(){if(adm.rgBusy)return;adm.rgBusy=1;const was=adm.rg||{};
  try{const s=await api.orgScan();adm.rg={open:!!was.open,scan:s,map:{},proj:{},topic:{},people:{},split:{},pv:null,sure:false,done:was.done||null};
    (s.teams||[]).forEach(t=>{adm.rg.map[t.id]=t.suggest||""});
    (s.people||[]).forEach(p=>adm.rg.people[p.email]="ongoing")}
  catch(e){adm.rg={open:!!was.open,err:errText(e),scan:null}}
  adm.rgBusy=0;if(ogTab()&&adm.org)ogRender()}
const rgTeamNm=id=>{const t=(adm.rg&&adm.rg.scan&&adm.rg.scan.teams||[]).find(x=>x.id===id);return t?t.name:teamName(id)};
// 없어진 팀으로 '이어받을 팀'이 정해진 팀은 ② 에서 뺌 (그 팀 업무는 ① 에서 쓴 사람의 지금 팀으로 감)
function rgPeople(){const R=adm.rg,S=R.scan||{},M=R.map||{};return (S.people||[]).map(p=>{const from=(p.from||[]).filter(t=>!(t in M)||M[t]===RG_KEEP),by=p.by||{},sum=j=>from.reduce((a,t)=>a+((by[t]||[])[j]||0),0);return from.length?Object.assign({},p,{from},p.by?{items:sum(0),ongoing:sum(1)}:{}):null}).filter(Boolean)}
function rgBanner(){const R=adm.rg;if(!R||!R.scan||(ogEd()&&adm.rs===3))return "";const nt=(R.scan.teams||[]).length,np=rgPeople().length;if(!nt&&!np)return "";
  return `<div class="rg-ban"><span>🔀 <b>조직 개편 뒤 정리할 것이 있습니다.</b> ${nt?`없어진 팀 ${nt}개`:""}${nt&&np?" · ":""}${np?`예전 팀에 업무가 남은 사람 ${np}명`:""}</span><button class="btn primary" type="button" data-rg="open">${ogEd()?"③ 에서 정리하기":"🔀 조직 개편에서 정리하기"}</button></div>`}
function rgOpts(cur,first){const T=typeof teamTree==="function"?teamTree():st.teams.map(t=>({id:t.id,label:t.name}));
  return first+T.map(t=>`<option value="${esc(t.id)}"${t.id===cur?" selected":""}>${esc(t.label)}</option>`).join("")}
function rgPlan(){const R=adm.rg,map={},proj={},topic={},people={};
  Object.entries(R.map||{}).forEach(([k,v])=>{if(v!==RG_KEEP)map[k]=v||""});
  Object.entries(R.proj||{}).forEach(([k,v])=>{if(v)proj[k]=v});Object.entries(R.topic||{}).forEach(([k,v])=>{if(v)topic[k]=v});
  rgPeople().forEach(p=>{const m=R.people[p.email];if(m==="ongoing"||m==="all")people[p.email]=m});
  return {map,proj,topic,people}}
function rgReady(){const R=adm.rg;if(!R||!R.scan)return "";
  for(const t of R.scan.teams||[]){const v=R.map[t.id];if(v===""&&Object.keys(t.n||{}).length)return `'${t.name}'의 자료를 이어받을 팀을 골라 주세요.`}
  const p=rgPlan();if(!Object.keys(p.map).length&&!Object.keys(p.people).length&&!Object.values(R.map).includes(RG_KEEP))return "정리할 것을 골라 주세요.";return ""}
const RG_F=[["items","주간 업무","사람의 것 — <b>쓴 사람의 지금 팀</b>으로 (퇴사 등으로 사람이 없으면 이어받을 팀)"],["cards","명함","쓴 사람의 지금 팀으로"],["appr","✍ 결재 문서 · 영수증","쓴 사람의 지금 팀으로 · 결재선은 올릴 때 그대로"],
  ["projects","📐 사업관리 사업","<b>이어받을 팀</b>으로 · 팀이 나뉘면 사업마다 고를 수 있어요","proj"],["partner","📐 함께하는 팀 참여","이어받을 팀으로 (이미 참여 중이면 하나로 합침)"],
  ["its","🧾 ITS 시트 · 요청 부서 · Action","<b>이어받을 팀</b>으로 · 팀이 나뉘면 시트마다 고를 수 있어요","topic"],["meetings","📝 회의록 · 공유 범위","이어받을 팀으로"],
  ["reports","팀 보고서","이어받을 팀으로 (같은 주 보고서가 이미 있으면 예전 팀 이름으로 남김)"],["notices","📣 팀 공지","이어받을 팀으로"],["files","📁 자료실 공유 대상","이어받을 팀으로"],
  ["","📈 영업 조직 · ✍ 결재 사용 조직 · 확인 부서 · 📅 납기","있으면 이어받을 팀으로 바뀝니다"],["","✍ 문서 번호 · 위하고 부서 코드","없앤 팀 코드만 지웁니다 — 새 팀 코드는 ✍ 결재 › 규정 · 🧾 회계 설정에서"]];
function rgHtml(){const R=adm.rg||{},S=R.scan,T=S?S.teams||[]:[],P=S?rgPeople():[];
  const chip=n=>RG_N.filter(([k])=>n&&n[k]).map(([k,l])=>`<span class="rg-c">${l} ${n[k]}</span>`).join("")||'<span class="rg-c none">남은 자료 없음</span>';
  const team=t=>{const has=Object.keys(t.n||{}).length,v=R.map[t.id]??"";
    return `<div class="rg-row"><div class="rg-l"><b>${esc(t.name)}</b><div class="rg-cs">${chip(t.n)}</div></div>
      <div class="rg-r"><span class="rg-ar">→</span><select class="ogi" data-rgf="map:${esc(t.id)}">${rgOpts(v,`<option value=""${v===""?" selected":""}>${has?"이어받을 팀 고르기…":"닫기만 (옮길 자료 없음)"}</option>`)}<option value="${RG_KEEP}"${v===RG_KEEP?" selected":""}>닫지 않고 조직도에 다시 올리기</option></select>
      ${t.suggest&&v===t.suggest?'<span class="hint rg-sug">이 팀 업무를 쓴 사람들이 지금 많이 있는 팀</span>':""}</div></div>`};
  const person=p=>{const m=R.people[p.email]||"ongoing";
    return `<div class="rg-row"><div class="rg-l"><b>${esc(p.name)}</b> <span class="hint">지금 ${esc(teamName(p.team_id))}</span>
      <div class="rg-cs"><span class="rg-c">예전 팀 ${p.from.map(x=>esc(rgTeamNm(x))).join(" · ")}</span><span class="rg-c">주간 업무 ${p.items}${p.ongoing?` <i>(진행 중 ${p.ongoing})</i>`:""}</span></div></div>
      <div class="rg-r"><span class="rg-ar">→ ${esc(teamName(p.team_id))}</span><select class="ogi" data-rgf="pe:${esc(p.email)}">
        <option value="ongoing"${m==="ongoing"?" selected":""}>진행 중인 업무만 옮기기</option><option value="all"${m==="all"?" selected":""}>지난 기록까지 모두 옮기기</option><option value="none"${m==="none"?" selected":""}>옮기지 않기 (예전 팀에 남김)</option></select></div></div>`};
  // 기능별 표: 이번에 해당하는 없앤 팀 · 건수 · 어디로 · (사업 · ITS 시트는 하나씩)
  const TT=T.filter(t=>R.map[t.id]!==RG_KEEP),heir=t=>{const v=R.map[t.id];return v&&v!==RG_KEEP?teamName(v):""};
  const feat=([k,l,how,one])=>{const hit=k?TT.filter(t=>t.n&&t.n[k]):[],sum=hit.reduce((a,t)=>a+t.n[k],0);
    const items=one==="proj"?TT.flatMap(t=>(t.projects||[]).map(x=>[t,x])):one==="topic"?TT.flatMap(t=>(t.topics||[]).map(x=>[t,x])):[];
    return `<tr class="${k&&!sum?"none":""}"><th>${l}</th><td class="rg-fn">${k?(sum?hit.map(t=>`<span class="rg-c">${esc(t.name)} ${t.n[k]}${k==="items"&&t.n.ongoing?` <i>(진행 중 ${t.n.ongoing})</i>`:""}</span>`).join(""):'<span class="hint">없음</span>'):'<span class="hint">해당되면</span>'}</td><td class="rg-fh">${how}
      ${items.length?`<table class="rg-tb">${items.map(([t,x])=>`<tr><td>${one==="proj"?"📐":"🧾"} ${esc(x.name)} <span class="hint">${esc(t.name)}</span></td><td><select class="ogi" data-rgf="${one}:${esc(x.id)}">${rgOpts(R[one][x.id]||"",`<option value="">${heir(t)?esc(heir(t))+" (이어받을 팀)":"이어받을 팀 (위에서 고르기)"}</option>`)}</select></td></tr>`).join("")}</table>`:""}</td></tr>`};
  const pv=R.pv,miss=rgReady();
  return `<div class="rg">
  <p class="rg-lead">없앤 팀과 팀을 옮긴 사람의 <b>예전 팀 자료</b>를 기능마다 새 팀으로 넘깁니다. 먼저 <b>미리 셈</b>으로 몇 건이 옮겨지는지 확인한 다음 적용합니다. 없앤 팀은 지우지 않고 <b>닫힘</b>으로 남아 고르기 목록에서만 빠집니다.</p>
  ${!S?`<p class="hint">${R.err?esc(R.err):"살펴보는 중…"}</p>`:`
  ${R.done?`<div class="rg-done">✓ 적용했습니다 — ${RG_PV.filter(([k])=>R.done[k]).map(([k,l])=>`${l} ${R.done[k]}`).join(" · ")||"바뀐 것 없음"}</div>`:""}
  ${!T.length&&!P.length?`<div class="ro-fin"><b>✓ 넘길 자료가 없어요.</b> 개편이 끝났습니다. 팀을 없애려면 ① 에서 사람을 다른 팀으로 옮기고 그 조직을 지운 뒤 적용하세요.</div>`:`
  <h3 class="ogph3">없앤 팀 → 이어받을 팀 <span class="hint">팀마다 하나만 고르면 아래 기능이 모두 따라갑니다</span></h3>
  ${T.length?T.map(team).join(""):'<p class="hint rg-none">없습니다.</p>'}
  ${P.length?`<h3 class="ogph3">팀을 옮긴 사람 <span class="hint">예전 팀에 남은 본인 업무</span></h3>${P.map(person).join("")}`:""}
  ${TT.length?`<h3 class="ogph3">기능별로 이렇게 넘어갑니다</h3><div class="rg-fwrap"><table class="rg-ft"><thead><tr><th>기능</th><th>이번에 넘길 것</th><th>어디로</th></tr></thead><tbody>${RG_F.map(feat).join("")}</tbody></table></div>`:""}
  <div class="rg-foot">${miss?`<span class="hint">${esc(miss)}</span>`:""}
    ${R.err2?`<span class="rg-warn" role="alert">⚠ ${esc(R.err2)}</span>`:""}<button class="btn" type="button" data-rg="pv"${miss?" disabled":""}>미리 셈</button>
    ${pv&&!R.sure?`<button class="btn primary" type="button" data-rg="sure">적용</button>`:""}
    ${pv&&R.sure?`<span class="rg-warn">한 번에 옮기며 되돌리기 어렵습니다.</span><button class="btn ghost" type="button" data-rg="unsure">취소</button><button class="btn danger" type="button" data-rg="go">네, 적용합니다</button>`:""}</div>
  ${pv?`<table class="rg-pv"><thead><tr><th>옮겨지는 것</th><th>건수</th></tr></thead><tbody>${RG_PV.filter(([k])=>pv[k]).map(([k,l])=>`<tr><td>${l}</td><td class="mono">${pv[k]}</td></tr>`).join("")||'<tr><td colspan="2" class="hint">옮겨지는 것이 없습니다.</td></tr>'}
    ${pv.reports_kept?`<tr><td colspan="2" class="hint">같은 주 보고서가 이미 있어 예전 팀 이름으로 남기는 팀 보고서 ${pv.reports_kept}건</td></tr>`:""}
    ${Object.values(R.map).includes(RG_KEEP)?`<tr><td colspan="2" class="hint">조직도에 다시 올리는 팀 ${Object.values(R.map).filter(v=>v===RG_KEEP).length}개</td></tr>`:""}</tbody></table>`:""}`}`}
  </div>`}
const RG_ERR={team_has_people:"에 아직 사람이 있습니다. 조직도에서 먼저 다른 팀으로 옮겨 주세요.",team_in_org:"이(가) 아직 조직도에 있습니다.",bad_team:"은(는) 이미 닫힌 팀입니다.",bad_target:"은(는) 이어받을 수 없는 팀입니다 (닫히는 팀이거나 없는 팀)."};
function rgErr(e){const m=String(e&&e.message||e||"");const k=Object.keys(RG_ERR).find(x=>m.includes(x+":"));if(k){const id=m.split(k+":")[1].split(/\s/)[0];return `'${rgTeamNm(id)}'${RG_ERR[k]}`}return errText(e)}
async function rgGo(){const R=adm.rg,plan=rgPlan();R.busy=1;
  try{
    // 조직도에 다시 올리기
    const keep=Object.entries(R.map).filter(([,v])=>v===RG_KEEP).map(([k])=>k);
    if(keep.length){const o=adm.org,lv=((o&&o.levels||[]).find(l=>l.work)||(o&&o.levels||[])[0]||{name:"팀"}).name;let srt=Math.max(0,...((o&&o.units)||[]).filter(u=>!u.parent_id).map(u=>+u.sort||0))+10;
      for(const id of keep)await api.saveUnit({id:ogRid("u"),name:rgTeamNm(id),level:lv,parent_id:null,sort:srt+=10,head:null,team_id:id},true)}
    let c={};if(Object.keys(plan.map).length||Object.keys(plan.people).length)c=await api.orgApply(plan,false);
    toast("조직 개편 정리를 적용했습니다.");
    try{st.teams=await api.teams()}catch(_){}
    adm.rg={done:c};adm.rs=3;adm.org=null;await loadAdmin();
  }catch(e){R.busy=0;R.sure=false;R.err2=rgErr(e);toast(R.err2);ogRender()}}
document.addEventListener("click",async e=>{const b=e.target.closest("[data-rg]");if(!b||!$("adminPanel")||$("adminPanel").hidden)return;const a=b.dataset.rg;
  if(a==="open"){if(adm.rg)adm.rg.done=null;if(!ogEd()){adm.tab="reorg";const was=adm.org;adm.org=was?{view:was.view,sel:was.sel}:null;await loadOrg();rdRestore()}adm.rs=3;renderAdmin();if(!adm.rg||!adm.rg.scan)rgScan();return}
  const R=adm.rg;if(!R)return;
  if(a==="close"){R.done=null;adm.rs=1;ogRender();return}
  if(a==="pv"){b.disabled=true;b.textContent="세는 중…";R.err2="";try{R.pv=await api.orgApply(rgPlan(),true);R.sure=false}catch(x){R.pv=null;R.err2=rgErr(x);toast(R.err2)}ogRender();return}
  if(a==="sure"){R.sure=true;ogRender();return}
  if(a==="unsure"){R.sure=false;ogRender();return}
  if(a==="go"){if(R.busy)return;b.disabled=true;await rgGo();return}});
document.addEventListener("change",e=>{const el=e.target.closest("[data-rgf]");if(!el||!adm.rg)return;const f=el.dataset.rgf,i=f.indexOf(":"),k=f.slice(0,i),id=f.slice(i+1),R=adm.rg;
  if(k==="map")R.map[id]=el.value;else if(k==="proj")R.proj[id]=el.value;else if(k==="topic")R.topic[id]=el.value;else if(k==="pe")R.people[id]=el.value;
  R.pv=null;R.sure=false;R.err2="";ogRender()});
