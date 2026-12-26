/* rhy:se Weekly Plan — 📁 회사 자료실 화면 (files.js, v4.5.0, 12/7 · 열 때 불러옴)
   · 목록: 최신 판만 · 지난 판은 접어서 · 찾기
   · 올리기 · 새 판 · 고치기(제목 · 메모 · 공유 대상) = 올린 사람 / 지우기 = 올린 사람 · 운영 관리자 (운영 관리자는 공유 대상이 아니면 내려받기 없음)
   · 공유 대상 = 🏢 회사 전체 · 🤝 고른 팀 · 👥 우리 팀 · 👤 고른 사람 (올린 사람 · 대표이사는 늘 봄)
   · 파일 한 개 50MB 까지 (서버 저장소 한도) */
const FP={open:false,q:"",edit:null,hl:null,busy:false,flash:null};
const FL_MAX=50*1024*1024;
const flSize=n=>{n=+n||0;return n>=1048576?(n/1048576).toFixed(n>=10485760?0:1)+"MB":n>=1024?Math.round(n/1024)+"KB":n+"B"};
const flIcon=(n,m)=>{const e=String(n||"").split(".").pop().toLowerCase();
  return e==="pdf"?"📕":/^pptx?$|^key$/.test(e)?"📙":/^xlsx?$|^csv$/.test(e)?"📗":/^docx?$|^hwpx?$/.test(e)?"📘":/^(zip|7z|rar)$/.test(e)?"🗜️":/^(png|jpe?g|gif|webp|svg)$/.test(e)||/^image\//.test(m||"")?"🖼️":/^(mp4|mov|avi)$/.test(e)?"🎬":"📄"};
const flTeamNm=id=>{const t=(st.teams||[]).find(x=>x.id===id);return t?t.name:id};
function flScopeHtml(f){const myT=st.me&&st.me.team_id;
  if(f.scope==="all")return FS("scopeChip","fileAll",1)||"🏢 회사 전체";
  if(f.scope==="teams"){const one=(f.teams||[]).length===1&&f.teams[0]===myT;return `${FS("scopeChip",one?"fileTeam":"fileTeams",1)}<span class="fl-who">${esc((f.teams||[]).map(flTeamNm).join(" · "))}</span>`}
  return `${FS("scopeChip","filePeople",1)}<span class="fl-who">${esc((f.people_names||[]).join(" · ")||((f.people||[]).length+"명"))}</span>`}
async function openFilesPage(id){if(!st.me)return;FP.open=true;FP.edit=null;FP.hl=id||null;
  let pg=$("filesPage");if(!pg){pg=document.createElement("section");pg.id="filesPage";pg.setAttribute("aria-label","회사 자료실");document.body.appendChild(pg);
    pg.addEventListener("click",fpClick);pg.addEventListener("input",fpInput);pg.addEventListener("change",fpChange);
    pg.addEventListener("dragover",e=>{if(FP.edit){e.preventDefault();const z=$("flDrop");if(z)z.classList.add("on")}});
    pg.addEventListener("dragleave",e=>{const z=$("flDrop");if(z&&!z.contains(e.relatedTarget))z.classList.remove("on")});
    pg.addEventListener("drop",e=>{if(!FP.edit)return;e.preventDefault();const z=$("flDrop");if(z)z.classList.remove("on");const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f)fpPickFile(f)})}
  pg.hidden=false;document.documentElement.classList.add("files-on");pg.scrollTop=0;
  pg.innerHTML=`<div class="fl-wrap"><div class="mp-empty">불러오는 중…</div></div>`;
  await F("filesLoad",true);fpRender();
  flMarkSeen((FL.list||[]).filter(f=>flSee(f)).map(f=>f.id));F("filesPaint",true);F("alertPaint");
  if(FP.hl)setTimeout(()=>{const r=document.querySelector(`#filesPage [data-fl="${CSS.escape(FP.hl)}"]`);if(r)r.scrollIntoView({block:"center"})},60)}
function closeFilesPage(){FP.open=false;FP.edit=null;const pg=$("filesPage");if(pg)pg.hidden=true;document.documentElement.classList.remove("files-on");F("filesPaint",true)}
window.openFilesPage=openFilesPage;window.closeFilesPage=closeFilesPage;
window.filesPageRefresh=()=>{if(FP.open&&!FP.edit)fpRender()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&FP.open&&!document.querySelector("#opWrap:not([hidden])")&&!document.querySelector(".sc-pop")){e.stopPropagation();if(FP.edit){FP.edit=null;fpRender()}else closeFilesPage()}},true);
// 이 줄의 지난 판들 (prev_id 를 거슬러 올라감)
function flChain(f){const out=[],by=new Map((FL.list||[]).map(x=>[x.id,x]));let p=f.prev_id,g=0;while(p&&by.has(p)&&g++<50){const x=by.get(p);out.push(x);p=x.prev_id}return out}
function fpRender(){const pg=$("filesPage");if(!pg)return;const canUp=flCanUp(),adm=!!(st.me&&st.me.is_admin);
  const head=`<div class="mp-top"><div class="mp-bar">${wkHead({home:'data-fla="close"',ico:"📁",name:"회사 자료실",path:[FP.edit?[FP.edit.id?"고치기":"자료 올리기"]:null]})}
    <span class="fl-sp"></span>${canUp&&FL.usage!=null?`<span class="fl-use" title="서버 저장소 사용량 (파일 한 개 50MB 까지)">사용 중 ${flSize(FL.usage)}</span>`:""}
    ${canUp&&!FP.edit?`<button type="button" class="btn primary" data-fla="new">＋ 자료 올리기</button>`:""}</div></div>`;
  if(FP.edit){pg.innerHTML=head+`<div class="fl-wrap">${fpFormHtml()}</div>`;const t=$("flTitle");if(t&&!t.value)t.focus();return}
  if(FL.off){pg.innerHTML=head+`<div class="fl-wrap"><div class="mp-empty">회사 자료실이 아직 준비되지 않았어요. 운영 관리자에게 알려 주세요. (서버에 36-files.sql)</div></div>`;return}
  const q=FP.q.trim().toLowerCase(),all=(FL.list||[]).filter(f=>!f.replaced);
  const rows=all.filter(f=>!q||[f.title,f.note,f.file_name,f.uploader_name].join(" ").toLowerCase().includes(q));
  const lead=`<p class="fl-lead">회사 공통 자료를 모아 두는 곳이에요. 자료마다 <b>공유 대상</b>이 정해져 있고, 올린 사람과 대표이사는 늘 볼 수 있어요.${canUp?"":" 자료를 올리려면 운영 관리자에게 '📁 자료 올리기' 권한을 받으세요."}${adm?" <b>운영 관리자</b>는 목록과 지우기만 하고, 공유 대상이 아닌 자료는 내려받지 않아요.":""}</p>`;
  const tools=`<div class="fl-tools"><input type="search" class="mp-q" id="flQ" placeholder="자료 찾기 (제목 · 메모 · 파일 이름)" value="${esc(FP.q)}" aria-label="자료 찾기"><span class="dim">${rows.length}개</span></div>`;
  const flash=FP.flash?`<div class="fl-flash">${FP.flash}</div>`:"";
  pg.innerHTML=head+`<div class="fl-wrap">${lead}${flash}${tools}${rows.length?rows.map(fpRow).join(""):`<div class="mp-empty">${all.length?"찾는 자료가 없어요":"아직 올라온 자료가 없어요"}</div>`}</div>`}
function fpRow(f){const see=flSee(f),mine=flMine(f),adm=!!(st.me&&st.me.is_admin),old=flChain(f);
  return `<article class="fl-row${FP.hl===f.id?" hl":""}" data-fl="${esc(f.id)}"><div class="fl-ic" aria-hidden="true">${flIcon(f.file_name,f.mime)}</div>
    <div class="fl-main"><div class="fl-t"><b>${esc(f.title)}</b>${f.prev_id?`<span class="fl-v">새 판</span>`:""}</div>
      ${f.note?`<div class="fl-note">${esc(f.note)}</div>`:""}
      <div class="fl-meta">${flScopeHtml(f)}<span>${esc(f.uploader_name||f.uploader_email)} · ${esc(fmtDT(f.created_at).slice(2,16))} · ${flSize(f.size)}</span><span class="fl-fn" title="${esc(f.file_name)}">${esc(f.file_name)}</span></div>
      ${old.length?`<details class="fl-old"><summary>지난 판 ${old.length}개</summary>${old.map(o=>`<div class="fl-orow"><span>${esc(fmtDT(o.created_at).slice(2,16))} · ${flSize(o.size)} · ${esc(o.file_name)}</span>${see?`<button type="button" class="btn sm ghost" data-fldl="${esc(o.id)}">⬇</button>`:""}</div>`).join("")}</details>`:""}</div>
    <div class="fl-act">${see?`<button type="button" class="btn primary" data-fldl="${esc(f.id)}">⬇ 내려받기</button>`:`<span class="dim fl-no">공유 대상이 아니에요</span>`}
      ${mine||adm?`<div class="fl-more">${mine?`<button type="button" class="fl-lk" data-fla="ver" data-id="${esc(f.id)}">새 판</button><button type="button" class="fl-lk" data-fla="edit" data-id="${esc(f.id)}">고치기</button>`:""}<button type="button" class="fl-lk del" data-fla="del" data-id="${esc(f.id)}">지우기</button></div>`:""}</div></article>`}
// 올리기 · 새 판 · 고치기 창
function fpNew(base,mode){const myT=st.me.team_id;
  return {mode,id:base?base.id:null,file:null,title:base?base.title:"",note:base?base.note:"",
    scope:base?(base.scope==="teams"&&(base.teams||[]).length===1&&base.teams[0]===myT?"team":base.scope):"all",
    teams:base?[...(base.teams||[])]:[],people:base?(base.people||[]).map((e,i)=>({email:e,name:(base.people_names||[])[i]||e})):[],err:""}}
function fpFormHtml(){const E=FP.edit,need=E.mode!=="edit",myT=st.me.team_id;
  const ttl=E.mode==="new"?"새 자료 올리기":E.mode==="ver"?"새 판 올리기":"자료 고치기";
  const sc=[["all","🏢 회사 전체","모든 직원"],["team","👥 우리 팀",myT?flTeamNm(myT):"팀 없음"],["teams","🤝 고른 팀","여러 팀"],["people","👤 고른 사람","사람 지정"]];
  return `<div class="fl-form"><h3>${ttl}</h3>
    ${need?`<label class="fl-drop${E.file?" has":""}" id="flDrop"><input type="file" id="flFile" hidden>${E.file?`<span class="fl-ic">${flIcon(E.file.name,E.file.type)}</span><b>${esc(E.file.name)}</b><span class="dim">${flSize(E.file.size)} · 다른 파일로 바꾸려면 누르세요</span>`:`<b>여기에 파일을 끌어다 놓거나 눌러서 고르세요</b><span class="dim">PDF 를 권해요 (휴대폰에서도 바로 열려요) · 한 개 50MB 까지</span>`}</label>`:""}
    ${E.mode==="ver"?`<p class="hint">제목 · 메모 · 공유 대상은 그대로 이어지고, 지금 판은 '지난 판'으로 내려가요.</p>`:`
    <label class="fl-f"><span>제목</span><input id="flTitle" maxlength="120" value="${esc(E.title)}" placeholder="예: 코넷시스 회사 소개서 (2026)"></label>
    <label class="fl-f"><span>메모 <em>(선택)</em></span><textarea id="flNote" maxlength="500" rows="2" placeholder="예: K-DEX 미팅용 영문판 · 대외 배포 가능">${esc(E.note)}</textarea></label>
    <div class="fl-f"><span>공유 대상 ${FS("scopeChip","fileAll",1)}</span><div class="fl-scope" role="radiogroup" aria-label="공유 대상">${sc.map(([k,n,s])=>`<label class="fl-sc${E.scope===k?" on":""}"><input type="radio" name="flScope" value="${k}"${E.scope===k?" checked":""}${k==="team"&&!myT?" disabled":""}><b>${n}</b><small>${esc(s)}</small></label>`).join("")}</div>
      ${E.scope==="teams"?`<div class="fl-teams">${[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko")).map(t=>`<label class="coev"><input type="checkbox" data-flteam="${esc(t.id)}"${E.teams.includes(t.id)?" checked":""}> ${esc(t.name)}</label>`).join("")}</div>`:""}
      ${E.scope==="people"?`<div class="fl-people">${E.people.map((p,i)=>`<span class="coev">${esc(p.name)}<button type="button" data-flpx="${i}" aria-label="${esc(p.name)} 빼기">✕</button></span>`).join("")||'<span class="dim">아직 고른 사람이 없어요</span>'}<button type="button" class="btn sm" data-fla="pick">🏢 조직도에서 고르기</button></div>`:""}
      <p class="hint" style="margin:6px 0 0">올린 사람과 대표이사는 늘 볼 수 있어요. 운영 관리자는 목록만 봐요.</p></div>`}
    ${E.err?`<p class="fl-err" role="alert">${esc(E.err)}</p>`:""}
    <div class="fl-foot"><button type="button" class="btn ghost" data-fla="cancel">취소</button><button type="button" class="btn primary" data-fla="save"${FP.busy?" disabled":""}>${FP.busy?"올리는 중…":E.mode==="edit"?"저장":"올리기"}</button></div></div>`}
function fpSync(){const E=FP.edit;if(!E)return;const t=$("flTitle"),n=$("flNote");if(t)E.title=t.value;if(n)E.note=n.value}
function fpPickFile(f){const E=FP.edit;if(!E)return;fpSync();if(f.size>FL_MAX){E.err=`파일이 ${flSize(f.size)}예요. 한 개 50MB 까지 올릴 수 있어요 — PDF 로 줄여서 올려 주세요.`;E.file=null}else{E.err="";E.file=f;if(!E.title&&E.mode==="new")E.title=f.name.replace(/\.[^.]+$/,"")}fpRender()}
function fpInput(e){if(e.target.id==="flQ"){FP.q=e.target.value;const pos=e.target.selectionStart;fpRender();const q=$("flQ");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}}}
function fpChange(e){const E=FP.edit;if(!E)return;
  if(e.target.id==="flFile"){const f=e.target.files&&e.target.files[0];if(f)fpPickFile(f);return}
  if(e.target.name==="flScope"){fpSync();E.scope=e.target.value;E.err="";fpRender();return}
  if(e.target.dataset&&e.target.dataset.flteam){const id=e.target.dataset.flteam;E.teams=e.target.checked?[...new Set([...E.teams,id])]:E.teams.filter(x=>x!==id)}}
async function fpClick(e){const b=e.target.closest("[data-fla],[data-fldl],[data-flpx]");if(!b)return;
  if(b.dataset.fldl){F("flDownload",b.dataset.fldl);return}
  if(b.dataset.flpx!=null){fpSync();FP.edit.people.splice(+b.dataset.flpx,1);fpRender();return}
  const a=b.dataset.fla,f=b.dataset.id?(FL.list||[]).find(x=>x.id===b.dataset.id):null;
  if(a==="close"){closeFilesPage();return}
  if(a==="new"){FP.flash=null;FP.edit=fpNew(null,"new");fpRender();return}
  if(a==="ver"&&f){FP.flash=null;FP.edit=fpNew(f,"ver");fpRender();return}
  if(a==="edit"&&f){FP.flash=null;FP.edit=fpNew(f,"edit");fpRender();return}
  if(a==="cancel"){FP.edit=null;fpRender();return}
  if(a==="pick"){fpSync();const sel=await F("orgPick",{title:"자료를 볼 사람 고르기",max:50});if(Array.isArray(sel)&&FP.edit){const have=new Set(FP.edit.people.map(p=>p.email));sel.forEach(p=>{if(p&&p.email&&!have.has(p.email))FP.edit.people.push({email:p.email,name:p.name||p.email})})}fpRender();return}
  if(a==="save"){fpSave();return}
  if(a==="del"&&f){const old=flChain(f);
    if(b.dataset.arm!=="1"){b.dataset.arm="1";const t0=b.textContent;b.textContent=old.length?`지난 판 ${old.length}개까지 지울까요? 한 번 더`:"정말 지울까요? 한 번 더";setTimeout(()=>{if(b.isConnected){b.dataset.arm="";b.textContent=t0}},3500);return}
    try{for(const x of [f,...old])await api.fileDel(x.id,x.file_path);toast("지웠어요");await F("filesLoad",true);fpRender()}catch(x){toast(errText(x))}}
  if(a==="notice"){const t=FP.flashFile;if(typeof openNotice==="function"){openNotice(null,false,"all");setTimeout(()=>{if(typeof openNoticeEdit==="function")openNoticeEdit();setTimeout(()=>{const ti=$("ne-title"),bo=$("ne-body");if(ti&&!ti.value)ti.value=`📁 새 자료: ${t||""}`;if(bo&&!bo.value)bo.value=`회사 자료실에 '${t||""}' 을(를) 올렸습니다. 👤 내 이름 › 📁 회사 자료실 (또는 위쪽 ▦ 바로가기)에서 내려받을 수 있습니다.`},60)},60)}}}
async function fpSave(){const E=FP.edit;if(!E||FP.busy)return;fpSync();E.err="";
  const base=E.id?(FL.list||[]).find(x=>x.id===E.id):null;
  const title=(E.mode==="ver"?base.title:E.title).trim(),note=(E.mode==="ver"?base.note:E.note).trim();
  const scope=E.mode==="ver"?base.scope:E.scope==="team"?"teams":E.scope;
  const teams=E.mode==="ver"?base.teams:E.scope==="team"?[st.me.team_id]:E.scope==="teams"?E.teams:[];
  const people=E.mode==="ver"?base.people:E.scope==="people"?E.people.map(p=>p.email):[];
  const pnames=E.mode==="ver"?(base.people_names||[]):E.scope==="people"?E.people.map(p=>p.name):[];
  if(E.mode!=="edit"&&!E.file)E.err="올릴 파일을 골라 주세요.";
  else if(!title)E.err="제목을 적어 주세요.";
  else if(scope==="teams"&&!teams.length)E.err="볼 팀을 하나 이상 골라 주세요.";
  else if(scope==="people"&&!people.length)E.err="볼 사람을 한 명 이상 골라 주세요.";
  if(E.err){fpRender();return}
  FP.busy=true;fpRender();let path=null;
  try{
    if(E.mode==="edit"){await api.fileSave({id:E.id,title,note,scope,teams,people,people_names:pnames},false);toast("고쳤어요")}
    else{const id="fl"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ext=(E.file.name.match(/\.([A-Za-z0-9]{1,8})$/)||[])[1]||"bin";
      path=`${id}.${ext.toLowerCase()}`;await api.fileUp(path,E.file);
      const row={id,title,note,file_path:path,file_name:E.file.name,mime:E.file.type||"",size:E.file.size,scope,teams,people,people_names:pnames,prev_id:E.mode==="ver"?base.id:null,uploader_email:st.me.email,uploader_name:st.me.name||""};
      try{await api.fileSave(row,true)}catch(x){try{await api.fileRm(path)}catch(_){}throw x}
      if(E.mode==="ver"){try{await api.fileSave({id:base.id,replaced:true},false)}catch(_){}}
      F("wkPush",scope==="all"?"all":scope==="people"?people:[],"files","📁 새 자료 — "+title,(st.me.name||"")+(note?" · "+note:""),"files:"+id,scope==="teams"?{teams}:{});
      FP.flashFile=title;FP.flash=`✅ '${esc(title)}' 을(를) 올렸어요. 공유 대상에게 🔔 알림이 가요.${scope==="all"&&typeof canWriteNotice==="function"&&canWriteNotice("all")?` <button type="button" class="btn sm" data-fla="notice">📢 전체 공지로도 알리기</button>`:""}`;
      flMarkSeen([id])}
    FP.edit=null;FP.busy=false;await F("filesLoad",true);fpRender()}
  catch(x){FP.busy=false;E.err=/size|exceed|too large|Payload/i.test(String(x&&x.message||""))?"파일이 너무 커요. 한 개 50MB 까지 올릴 수 있어요.":errText(x);fpRender()}}
