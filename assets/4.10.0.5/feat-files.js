/* rhy:se Weekly Plan — 📁 회사 자료실 · 늘 읽는 부분 (feat-files.js, v4.5.0, 12/7)
   · 회사 기능 스위치(wk_company.modules.files, 기본 켜짐)만 있으면 모두에게 📁 자료실 단추 · 메뉴가 생김 (기능 더하기 아님)
   · 서버 표가 없으면(SQL 36 전) 단추를 숨김
   · 새 자료(공유 대상이고 내가 올린 게 아니고 아직 안 본 것) → 🔔 '알아 둘 것' 📁 회사 자료 (알림에서 바로 내려받기)
   · 화면은 files.js (wkPart("files")) */
const FL={list:null,off:false,busy:false,at:0,usage:null};
const flOn=()=>!!st.me&&!(typeof CO!=="undefined"&&CO&&CO.modules&&CO.modules.files===false)&&!FL.off;
const flCanUp=()=>!!st.me&&(!!st.me.is_admin||!!st.me.can_files);
const flKey=()=>"wk-fl-seen-"+String((st.me&&st.me.email)||"").toLowerCase();
const flSeen=()=>{try{return new Set(JSON.parse(localStorage.getItem(flKey())||"[]"))}catch(_){return new Set()}};
function flMarkSeen(ids){const s=flSeen();(ids||[]).forEach(i=>s.add(i));try{localStorage.setItem(flKey(),JSON.stringify([...s].slice(-400)))}catch(_){}}
// 서버와 같은 규칙 (보기만 흉내 — 실제 막는 건 서버)
function flSee(f){if(!st.me||!f)return false;const me=String(st.me.email).toLowerCase();
  if(String(f.uploader_email).toLowerCase()===me)return true;if(typeof isCeo==="function"&&isCeo())return true;
  if(f.scope==="all")return true;if(f.scope==="teams")return (f.teams||[]).includes(st.me.team_id)||(!!st.me.extra_team&&(f.teams||[]).includes(st.me.extra_team));
  if(f.scope==="people")return (f.people||[]).map(x=>String(x).toLowerCase()).includes(me);return false}
const flMine=f=>!!st.me&&String(f.uploader_email).toLowerCase()===String(st.me.email).toLowerCase();
async function filesLoad(force){if(!st.me||FL.busy)return;if(!force&&FL.list&&Date.now()-FL.at<300000)return;FL.busy=true;
  try{const l=await api.filesList();if(l===null){FL.off=true;FL.list=[]}else{FL.off=false;FL.list=l}FL.at=Date.now();
    if(flCanUp()){try{FL.usage=await api.filesUsage()}catch(_){FL.usage=null}}}
  catch(e){console.warn("files",e)}finally{FL.busy=false}
  filesPaint(true);F("alertPaint");if(typeof window.filesPageRefresh==="function")window.filesPageRefresh()}
function flNews(){if(!FL.list||!flOn())return [];const s=flSeen(),lim=Date.now()-30*864e5;
  return FL.list.filter(f=>!f.replaced&&!flMine(f)&&flSee(f)&&!s.has(f.id)&&new Date(f.created_at).getTime()>lim)}
function filesAlertsHtml(){return flNews().map(f=>`<div class="walr k-share" data-at="${esc(f.created_at||"")}"><span class="wlv">📁</span><button type="button" class="wtx" data-flopen="${esc(f.id)}"><b>새 자료 · ${esc(f.title)}</b>${f.prev_id?" (새 판)":""} · ${esc(f.uploader_name||"")}<span class="wsub">${esc(f.note||f.file_name||"")}</span></button><span class="wact"><button type="button" class="btn sm" data-fldl="${esc(f.id)}">⬇ 내려받기</button></span></div>`).join("")}
async function flDownload(id){const f=(FL.list||[]).find(x=>x.id===id);if(!f)return;if(!flSee(f)){toast("공유 대상이 아니라 내려받을 수 없어요");return}
  try{const u=await api.fileUrl(f.file_path,f.file_name||f.title);const a=document.createElement("a");a.href=u;a.download=f.file_name||f.title;a.rel="noopener";document.body.appendChild(a);a.click();a.remove();flMarkSeen([f.id]);F("alertPaint")}
  catch(e){toast(errText(e))}}
function filesOpen(id){return wkPart("files").then(()=>window.openFilesPage&&openFilesPage(id)).catch(e=>toast(errText(e)))}
// 단추 · 메뉴 (정리된 위쪽 단추에서는 ▦ 일하는 곳 안으로 들어감)
function filesPaint(quiet){const on=flOn();
  if(on&&!FL.list&&!FL.busy&&!quiet)filesLoad();
  let b=$("filesBtn");
  if(!b&&on){const ref=$("itsBtn")||$("meetBtn")||$("reportBtn");if(ref){b=document.createElement("button");b.className="btn";b.id="filesBtn";b.type="button";b.title="📁 회사 자료실 — 회사 자료 내려받기";b.innerHTML='📁 자료실<b class="aln" hidden></b>';b.onclick=()=>filesOpen();ref.insertAdjacentElement("afterend",b)}}
  if(b){b.hidden=!on;const n=flNews().length,bn=b.querySelector(".aln");if(bn){bn.hidden=!n;bn.textContent=n}}
  let m=$("miFiles");if(!m&&on){const ref=$("miCard")||$("miOrg");if(ref){m=document.createElement("button");m.type="button";m.id="miFiles";m.setAttribute("role","menuitem");m.textContent="📁 회사 자료실";m.onclick=()=>{const um=$("userMenu");if(um)um.hidden=true;filesOpen()};ref.insertAdjacentElement("beforebegin",m)}}
  if(m)m.hidden=!on;
  return true}
document.addEventListener("click",e=>{const o=e.target.closest&&e.target.closest("[data-flopen]");if(o&&!o.closest("#filesPage")){const m=$("alertModal");if(m&&!m.hidden&&typeof alertClose==="function")alertClose();filesOpen(o.dataset.flopen);return}
  const d=e.target.closest&&e.target.closest("[data-fldl]");if(d&&!d.closest("#filesPage")){e.preventDefault();flDownload(d.dataset.fldl)}});
wkFeat("files",{filesPaint,filesLoad,filesAlertsHtml,filesOpen,flDownload});
