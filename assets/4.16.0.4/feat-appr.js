/* rhy:se — ✍ 결재 · 늘 읽는 부분 (feat-appr.js, v4.8.0, 12/20 · SQL 42-approval)
   · 결재 엔진: 모든 결재 문서(💳 출장 · 경비 정산, ✍ 품의)가 같은 흐름 — 전결 규정표로 서버가 결재선을 정함
     팀장 → 상위 조직장 → 대표이사 중 전결권자까지 + 확인 부서(경영지원팀) + 최종 결재(경비 = 대표이사 전표 결재)
   · 위임(대리 결재) 없음 — 휴대폰으로 결재 (12/20 사용자) · 참조자 = 보기 + 코멘트 · 승인 · 반려에 한마디
   · 하부 모듈 (12/20 사용자): ✍ 결재 안에 하나씩 — apMod({key,name,ico,types,rules,news,open,pull}) 로 등록. 켜고 끄기 = conf.mods (exp 기본 켜짐 · draft 기본 꺼짐)
   · rhy:se 연동 = 승인된 뒤 본인이 [→ rhy:se] 로 가져감 (남의 일정에 넣지 않음). 하부 모듈의 pull(d) 가 채울 값을 줌 → 업무 창을 채워 열고, 업무에 from_appr 꼬리표
   · 이 파일: 상태(XA) · 하부 모듈 목록 · 불러오기 · 🔔 · 단추(apprBtn) · 열기 · → rhy:se. 화면 · 공통 부품은 appr.js (wkPart("appr")), 경비 화면은 exp.js
   · 서버 함수가 없으면(SQL 42 전) 단추를 숨김 · 회사 기능 스위치 modules.appr 로 끔 · 운영 관리자에게는 안 보임 */
const XA={me:null,conf:null,docs:null,cmts:null,rcpts:null,off:false,busy:false,at:0,asked:null};
const AP_K={leader:"팀장",boss:"상위 조직장",ceo:"대표이사",check:"경영지원팀",final:"대표이사",add:"추가"};
const AP_CAT={gen:"일반",buy:"구매",out:"외주 · 용역",asset:"설비 · 자산",contract:"계약 · 협약",edu:"교육 · 세미나"};
const AP_MODS=[];function apMod(m){const i=AP_MODS.findIndex(x=>x.key===m.key);if(i>=0)AP_MODS[i]=m;else AP_MODS.push(m)}
const apModOf=t=>AP_MODS.find(m=>(m.types||[]).includes(t));
const apModOn=k=>{const m=AP_MODS.find(x=>x.key===k);if(m&&m.fixed)return apModOn(m.fixed);const v=((XA.conf||{}).mods||{})[k];return v==null?k==="exp":!!v};
const apModsOn=()=>AP_MODS.filter(m=>apModOn(m.key)&&(!m.vis||m.vis())).sort((a,b)=>(a.ord||9)-(b.ord||9));
const apOn=()=>!!st.me&&!XA.off&&!!XA.me&&!!XA.me.on&&!(typeof CO!=="undefined"&&CO&&CO.modules&&CO.modules.appr===false)&&!st.me.is_admin;
const apEm=()=>String((st.me&&st.me.email)||"").toLowerCase();
const apKey=k=>"wk-ap-"+k+"-"+apEm();
const apSeen=()=>{try{return JSON.parse(localStorage.getItem(apKey("seen"))||"{}")}catch(_){return {}}};
function apSeenSet(k,v){const s=apSeen();s[k]=v;const ks=Object.keys(s);if(ks.length>400)ks.slice(0,ks.length-400).forEach(x=>delete s[x]);try{localStorage.setItem(apKey("seen"),JSON.stringify(s))}catch(_){}}
const apWon=n=>(Math.round(+n||0)).toLocaleString("ko-KR")+"원";
const apMine=d=>String(d.owner_email||"").toLowerCase()===apEm();
const apIsExp=d=>!!d&&(d.type==="trip"||d.type==="expense");
const apIsV=d=>!!d&&d.type==="voucher";
const apSrcOf=v=>v&&apDoc((v.data||{}).src);
const apVOf=d=>d&&apDoc((d.data||{}).voucher_id);
const apDoc=id=>(XA.docs||[]).find(d=>d.id===id);
const apCmtsOf=id=>(XA.cmts||[]).filter(m=>m.doc_id===id);
// 문서 이름 (종류 · 단계)
// 출장 · 외근 (12/21 사용자): 출장 문서의 cat — '' 국내 출장 · 'abroad' 해외 출장 · 'out' 외근 (외근도 계획서 미리 결재 · 숙박 · 간식 없음)
const AP_TCAT=[["","국내 출장"],["abroad","해외 출장"],["out","외근"]];
function apTK(d,full){const c=(d&&d.cat)||"";return c==="out"?"외근":full?(c==="abroad"?"해외 출장":"국내 출장"):"출장"}
function apKind(d){if(!d)return "";if(d.type==="voucher")return "전표 처리";if(d.type==="trip")return apTK(d)+(d.phase==="plan"||d.status==="draft"?" 계획":" 정산");if(d.type==="expense")return "경비 정산";return ((((XA.conf||{}).rules||[]).find(r=>r.key==="draft_"+(d.cat||"gen"))||{}).name)||(AP_CAT[d.cat]||"일반")+" 품의"}
// 지금 내 결재 차례인가
function apMyTurn(d){if(!d||!d.stage||!["plan","settle","acct"].includes(d.status))return false;const c=(d.line||[])[d.step||0];if(!c)return false;
  return c.k==="check"?!!(XA.me&&XA.me.acct):String(c.email||"").toLowerCase()===apEm()}
const apIsCc=d=>(d.cc||[]).includes(apEm());
// 경영지원팀: 접수 대기(아무도 안 맡음) · 내가 접수해 검토 중
const apAcctBy=d=>String((((d||{}).data||{}).acct||{}).by||"").toLowerCase();
const apRecvMine=d=>!!d&&apIsExp(d)&&d.status==="recv"&&!!(XA.me&&(XA.me.v49?XA.me.acct_ok:XA.me.acct));   // 송부된 문서 = 경영지원팀(담당 지정이 있으면 그 사람) 접수
const apSendMine=d=>!!d&&apIsExp(d)&&d.status==="ready"&&apMine(d);   // v4.11: 부서 결재 끝 → 작성자가 경영지원팀으로 보내기
const apAcctTo=d=>((d||{}).data||{}).acct_to||null;
// 출장 보고서 (결재 없음 — 작성자가 작성 완료). 남이 단 코멘트가 작성자 마지막 코멘트보다 늦으면 '작성 요청'
const apRepDone=d=>!!(((d.data||{}).rep_done)||{}).at;
const apRepAsk=d=>{if(d.type!=="trip"||d.status!=="go"||apRepDone(d))return null;const M=apCmtsOf(d.id).filter(m=>!m.del_at&&!m.ref),me=String(d.owner_email).toLowerCase();let o=null,mine=0;M.forEach(m=>{if(String(m.by_email).toLowerCase()===me)mine=Date.parse(m.created_at||0);else if(Date.parse(m.created_at||0)>mine)o=m});return o&&Date.parse(o.created_at||0)>mine?o:null};
const apRepLate=d=>{const e=(d.data||{}).to||(d.data||{}).from||"";if(d.type!=="trip"||d.status!=="go"||apRepDone(d)||!e)return false;return Date.now()-Date.parse(e+"T23:59:59")>7*864e5};
const apRepTodo=d=>apMine(d)&&(!!apRepAsk(d)||apRepLate(d)||(d.type==="trip"&&d.status==="go"&&apRepDone(d)));
const apVDraft=d=>apIsV(d)&&apMine(d)&&["draft","back"].includes(d.status);   // 내가 맡은 전표 (작성 · 반려)
// 🗑 삭제 요청 (v4.16): 원본에 del_req — 대표이사가 승인할 차례
const apDelWait=d=>!!(d&&d.del_req&&XA.me&&XA.me.ceo&&d.type!=="voucher");
function apTodo(){if(!apOn()||!XA.docs)return [];return XA.docs.filter(d=>apDelWait(d)||apMyTurn(d)||apRecvMine(d)||apSendMine(d)||apVDraft(d)||(apMine(d)&&apIsExp(d)&&d.status==="back")||apRepTodo(d))}
async function apprLoad(force){if(!st.me)return;if(XA.busy){if(force){await new Promise(r=>{const t=setInterval(()=>{if(!XA.busy){clearInterval(t);r()}},80)});return apprLoad(true)}return}
  if(!force&&XA.docs&&Date.now()-XA.at<120000)return;XA.busy=true;
  try{const r=await api.apprLoad();if(r===null){XA.off=true;XA.me=null;XA.docs=[];XA.cmts=[];XA.rcpts=[]}else{XA.off=false;XA.me=r.me||{};XA.conf=r.conf||{};XA.docs=r.docs||[];XA.cmts=r.cmts||[];XA.rcpts=r.rcpts||[];XA.deleted=r.deleted||[]}XA.at=Date.now()}
  catch(e){console.warn("appr",e)}finally{XA.busy=false}
  apprPaint(true);F("expPaint",true);F("alertPaint");
  if(typeof window.apprPageRefresh==="function")window.apprPageRefresh();if(typeof window.expPageRefresh==="function")window.expPageRefresh()}
// 열기: 출장 · 경비 문서는 💳 경비 화면, 품의 · 결재함은 ✍ 결재 화면
function apprOpen(tab,id){if(!apOn()){toast("✍ 결재를 아직 쓸 수 없어요");return Promise.resolve()}F("useMark","appr");
  const d=id&&apDoc(id),m=d&&apModOf(d.type);if(tab==="doc"&&m&&m.open){if(typeof closeApprPage==="function")closeApprPage();return m.open("doc",id)}
  return wkPart("appr").then(()=>window.openApprPage&&openApprPage(tab,id)).catch(e=>toast(errText(e)))}
// 단추 (▦ 바로가기 '회사' · 휴대폰 '나' · 새 화면 메뉴가 이 단추를 누름)
function apprPaint(quiet){const em=apEm();
  if(em&&XA.asked!==em){XA.asked=em;XA.me=null;XA.docs=null;XA.off=false;if(!st.me.is_admin)setTimeout(()=>apprLoad(true),1600);return true}
  const on=apOn()&&!!(XA.me&&XA.me.use!==false);let b=$("apprBtn");   // 사용 조직이 아니어도 결재 · 참조 받은 문서가 있으면 보임
  if(!b&&on){const ref=$("salesBtn")||$("itsBtn")||$("meetBtn")||$("reportBtn");if(ref){b=document.createElement("button");b.className="btn";b.id="apprBtn";b.type="button";b.title="✍ 결재 — 결재함 · 품의서 · 전결 규정";b.innerHTML='✍ 결재<b class="aln" hidden></b>';b.onclick=()=>apprOpen();ref.insertAdjacentElement("afterend",b)}}
  if(b){b.hidden=!on;const n=apTodo().filter(d=>!(apRecvMine(d)||apVDraft(d))).length,bn=b.querySelector(".aln");if(bn){bn.hidden=!n;bn.textContent=n}}
  return true}
// ---------- → rhy:se (승인된 문서의 일을 본인이 내 업무로 가져옴 · 한 번) ----------
function apPullable(d){const m=d&&apModOf(d.type);if(!m||!m.pull)return null;try{return m.pull(d)||null}catch(_){return null}}
function apPulledItem(d){const me=apEm();return (st.items||[]).find(it=>it&&it.from_appr&&it.from_appr.id===d.id&&String(it._email||"").toLowerCase()===me)||null}
function apprPull(id){const d=apDoc(id),f=d&&apPullable(d);if(!f){toast("가져올 수 있는 문서가 아니에요");return}
  if(apPulledItem(d)){toast("이미 내 업무로 가져왔어요");return}
  if(typeof canAddHere==="function"&&!canAddHere()){toast("내 팀 화면에서 가져올 수 있어요 (위쪽 팀 고르기에서 내 팀)");return}
  ["closeExpPage","closeApprPage"].forEach(fn=>{if(typeof window[fn]==="function")try{window[fn]()}catch(_){}});
  XA.carry={from_appr:{id:d.id,type:d.type,title:d.title||"",ico:(apModOf(d.type)||{}).ico||"✍"}};
  openDrawer(null,st.me.name);
  {let sn=false;const cw=setInterval(()=>{if(!$("drawer").hidden)sn=true;else if(sn){clearInterval(cw);setTimeout(()=>{XA.carry=null},100)}},300)}
  setTimeout(()=>{const filled=[],fl=x=>{const e=$(x);if(e)filled.push(e)};
    const sel=(sid,v,nid)=>{const x=$(sid);if(!x||!v)return false;if([...x.options].some(o=>o.value===v)){x.value=v;x.dispatchEvent(new Event("change",{bubbles:true}));fl(sid);return true}
      if(nid&&[...x.options].some(o=>o.value==="__new")){x.value="__new";x.dispatchEvent(new Event("change",{bubbles:true}));const n=$(nid);if(n){n.hidden=false;n.value=v;fl(nid)}return true}return false};
    if(f.customer)sel("f-customer",f.customer,"f-customer-new");
    if(f.project&&$("f-project")){$("f-project").value=f.project;$("f-project").dispatchEvent(new Event("change",{bubbles:true}));fl("f-project")}
    if($("w-task")){$("w-task").value=f.task||d.title||"";fl("w-task")}
    let s0=f.start||todayKey,d0=f.due||s0;if(d0<s0)d0=s0;if($("w-start")){$("w-start").value=s0;fl("w-start")}if($("w-due")){$("w-due").value=d0;fl("w-due")}try{d3Hint("w")}catch(_){}
    document.querySelectorAll('input[name="w-status"]').forEach(r=>r.checked=r.value==="진행");
    const mm=$("w-memo");if(mm&&!mm.value&&f.memo){mm.value=f.memo;fl("w-memo")}
    filled.forEach(x=>{const b=x.closest(".f,.d3,label,fieldset")||x;b.classList.remove("its-fill");void b.offsetWidth;b.classList.add("its-fill");setTimeout(()=>b.classList.remove("its-fill"),2400)});
    const need=$("f-project")&&!$("f-project").value.trim()?"f-project":"";if(need){const n=$(need);try{n.focus();n.scrollIntoView({block:"center"})}catch(_){}}
    toast(`${XA.carry?XA.carry.from_appr.ico:"✍"} 내용을 채워 뒀어요 (${String(s0).slice(5).replace("-","/")} ~ ${String(d0).slice(5).replace("-","/")})${need?". 사업만 골라 주고 저장하세요":". 확인하고 저장하세요"}`)},250)}
function apprBodyExtra(){const c=XA.carry;XA.carry=null;if(!c)return null;return {from_appr:Object.assign({},c.from_appr)}}
function apprTag(it){const f=it&&it.from_appr;return f?`<span class="pmtag" role="link" tabindex="0" data-apgo="doc|${esc(f.id)}" title="결재 문서에서 가져온 일 · ${esc(f.title||"")} — 누르면 그 문서로 가요">${esc(f.ico||"✍")}</span>`:""}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-appull]");if(b){e.preventDefault();apprPull(b.dataset.appull)}});
// 🔔 해야 할 것: 내 결재 차례 · 반려된 내 문서 / 알아 둘 것: 내 문서 승인 · 완료 · 참조로 받은 문서 · 새 코멘트
function apprAlertsHtml(){if(!apOn()||!XA.docs)return "";const seen=apSeen(),out=[],me=apEm(),recent=d=>Date.now()-Date.parse(d.updated_at||d.created_at||0)<21*864e5;
  const row=(cls,at,ico,go,seenK,b,sub)=>out.push(`<div class="walr"${cls?` data-al="todo"`:""} data-at="${esc(at||"")}"><span class="wlv">${ico}</span><button type="button" class="wtx" data-apgo="${esc(go)}"${seenK?` data-apseen="${esc(seenK)}"`:""}><b>${b}</b><span class="wsub">${sub}</span></button></div>`);
  XA.docs.filter(apDelWait).forEach(d=>row(1,d.del_req.at,"🗑","doc|"+d.id,"",`삭제 승인 요청 · ${esc(apKind(d))} · ${esc(d.del_req.name||"")}`,`${esc(d.title||"(제목 없음)")} — 사유: ${esc(String(d.del_req.reason||"").slice(0,80))}`));
  (XA.deleted||[]).filter(x=>x.type!=="voucher"&&x.del_info&&String(x.del_info.by||"").toLowerCase()===me&&!seen["x"+x.id]&&Date.now()-Date.parse(x.del_at||0)<21*864e5)
    .forEach(x=>row(0,x.del_at,"🗑","rules|","x"+x.id+"|1",`삭제 승인됨 · ${esc(apKind(x))} · ${esc(x.del_info.ok_name||"")}`,`${esc(x.title||"")} — 목록에서 빠졌어요. 기록은 번호 대장에 남아요`));
  XA.docs.filter(d=>{const h=((d.data||{}).hist||[]).filter(x=>String(x.act||"").startsWith("del_")).pop();return h&&h.act==="del_no"&&String(h.req||"").toLowerCase()===me&&!seen["xn"+d.id+h.at]}).forEach(d=>{const h=d.data.hist.filter(x=>x.act==="del_no").pop();
    row(0,h.at,"🗑","doc|"+d.id,"xn"+d.id+h.at+"|1",`삭제 요청 반려 · ${esc(h.name||"")}`,`${esc(d.title||"")}${h.note?" — "+esc(h.note):""}`)});
  XA.docs.filter(apMyTurn).forEach(d=>{const c=d.line[d.step||0];row(1,d.updated_at||d.submitted_at,"✍","doc|"+d.id,"",`${c.k==="check"?"경영지원팀 확인":c.k==="final"?"대표이사 전표 결재":"결재 요청"} · ${esc(apKind(d))} · ${esc(d.owner_name)}`,`${esc(d.title||"(제목 없음)")} · ${apWon(d.amount)}`)});
  XA.docs.filter(apRecvMine).forEach(d=>row(1,d.updated_at,"🧾","doc|"+d.id,"",`전표 처리 · 접수 대기 · ${esc(apKind(d))} · ${esc(d.owner_name)}`,`${esc(d.title||"")} · ${apWon(d.amount)}`));
  XA.docs.filter(apVDraft).forEach(d=>{const s=apSrcOf(d);row(1,d.updated_at,"🧾","doc|"+d.id,"",`${d.status==="back"?"전표 반려 · 고쳐서 다시 올리세요":"전표 작성 · 결재 올리세요"} · ${esc(s?s.owner_name:"")}`,`${esc(s?s.title:d.title)} · ${apWon(d.amount)}`)});
  XA.docs.filter(d=>apMine(d)&&d.type==="trip"&&d.status==="go").forEach(d=>{const q=apRepAsk(d);
    if(apRepDone(d))row(1,d.data.rep_done.at,"🧾","doc|"+d.id,"",`경비 정산을 올려 주세요 · 출장`,`${esc(d.title||"")} · 보고서 작성 완료 — 영수증을 넣어 정산 결재를 올리세요`);
    else if(q)row(1,q.created_at,"📝","doc|"+d.id,"",`${apTK(d)} 보고서 · ${esc(q.by_name||"")}님 코멘트`,`${esc(d.title||"")} — ${esc(String(q.body||"").slice(0,80))}`);
    else if(apRepLate(d))row(1,d.updated_at,"📝","doc|"+d.id,"",`${apTK(d)} 보고서를 완료해 주세요`,`${esc(d.title||"")} · 출장이 끝난 지 7일이 지났어요`)});
  XA.docs.filter(d=>!apMine(d)&&d.type==="trip"&&apRepDone(d)&&!["done"].includes(d.status)&&((d.seen_by||[]).map(x=>String(x).toLowerCase()).includes(me)||(d.cc||[]).map(x=>String(x).toLowerCase()).includes(me))&&!seen["p"+d.id]&&Date.now()-Date.parse(d.data.rep_done.at)<21*864e5)
    .forEach(d=>row(0,d.data.rep_done.at,"📝","doc|"+d.id,"p"+d.id+"|1",`${apTK(d)} 보고서 작성 완료 · ${esc(d.owner_name)}`,`${esc(d.title||"")} · 보고 필요하면 코멘트를 남기세요`));
  XA.docs.filter(d=>apMine(d)&&apIsExp(d)&&d.status==="back").forEach(d=>{const h=((d.data||{}).hist||[]).filter(x=>x.act==="back").pop()||{};row(1,h.at||d.updated_at,"↩️","doc|"+d.id,"",`${h.k==="acct"?"경영지원팀에서 돌려보냄":"반려"} · ${esc(apKind(d))} · ${esc(h.name||"")}`,`${esc(d.title||"")} — ${esc(h.note||"")}`)});
  XA.docs.filter(apSendMine).forEach(d=>row(1,d.updated_at,"📤","doc|"+d.id,"",`경영지원팀으로 보내 주세요 · ${esc(apKind(d))}`,`${esc(d.title||"")} · 부서 결재가 끝났어요. 종이 영수증 원본을 챙겨 [경영지원팀으로 보내기]를 눌러 주세요`));
  XA.docs.filter(d=>apMine(d)&&apIsExp(d)&&["recv","acct"].includes(d.status)&&recent(d)&&!seen["r"+d.id]).forEach(d=>row(0,d.updated_at,"📤","doc|"+d.id,"r"+d.id+"|1",`경영지원팀 송부 · ${esc(apKind(d))}`,`${esc(d.title||"")} · 경영지원팀으로 보냈어요${apAcctTo(d)?` (담당 ${esc(apAcctTo(d).name||"")})`:""}. 종이 영수증 원본을 경영지원팀에 내 주세요`));
  XA.docs.filter(d=>apRecvMine(d)&&apAcctTo(d)&&String(apAcctTo(d).email).toLowerCase()===me&&!seen["a"+d.id]).forEach(d=>row(1,d.updated_at,"🧾","doc|"+d.id,"a"+d.id+"|1",`전표 담당으로 배정 · ${esc(d.owner_name||"")}`,`${esc(d.title||"")} · ${apWon(d.amount)} — 접수해 주세요`));
  XA.docs.filter(d=>apMine(d)&&(d.status==="go"||d.status==="done")&&recent(d)&&seen["d"+d.id]!==d.status).forEach(d=>{
    const last=(d.line||[]).filter(c=>c.st==="ok"&&c.note).pop();
    row(0,d.updated_at,"✅","doc|"+d.id,"d"+d.id+"|"+d.status,d.status==="go"?apTK(d)+" 계획 승인":(apIsExp(d)?`전표 처리 완료 · ${esc(apKind(d))}`:`결재 완료 · ${esc(apKind(d))}`),`${esc(d.title||"")}${last?` — ${esc(last.by_name||"")}: ${esc(last.note)}`:d.status==="go"?(apPulledItem(d)?" · 다녀와서 이 문서에 보고와 영수증을 넣으세요":" · 일정을 → rhy:se 로 가져오세요"):""}`)});
  XA.docs.filter(d=>!apMine(d)&&apPullable(d)&&!apPulledItem(d)&&String((d.data||{}).to||"9")>=todayKey).forEach(d=>{const f=apPullable(d);
    row(0,d.updated_at,(apModOf(d.type)||{}).ico||"✍","doc|"+d.id,"",`동행 출장 · ${esc(d.owner_name)} · 내 업무로 가져오세요`,`${esc(d.title||"")} · ${esc(String(f.start||"").slice(5))} ~ ${esc(String(f.due||"").slice(5))}`)});
  XA.docs.filter(d=>apIsCc(d)&&d.status!=="draft"&&recent(d)&&!seen["cc"+d.id]).forEach(d=>row(0,d.submitted_at||d.updated_at,"📎","doc|"+d.id,"cc"+d.id+"|1",`참조 · ${esc(apKind(d))} · ${esc(d.owner_name)}`,`${esc(d.title||"")} · ${apWon(d.amount)}`));
  XA.docs.filter(d=>apMine(d)||apIsCc(d)||(d.seen_by||[]).includes(me)||(d.line||[]).some(c=>String(c.email||"").toLowerCase()===me)).forEach(d=>{
    const M=apCmtsOf(d.id).filter(m=>!m.del_at&&String(m.by_email).toLowerCase()!==me),n=M.length;if(!n||(+seen["m"+d.id]||0)>=n)return;const m=M[M.length-1];
    row(0,m.created_at,"💬","doc|"+d.id,"m"+d.id+"|"+n,`코멘트 · ${esc(m.by_name||"")}`,`${esc(d.title||"")} — ${esc(String(m.body||"").slice(0,60))}`)});
  return out.join("")}
document.addEventListener("click",e=>{const g=e.target.closest&&e.target.closest("[data-apgo]");
  if(g){e.preventDefault();const [k,v]=g.dataset.apgo.split("|");   // <a href="#"> 가 주소를 바꿔 뒤로가기 기록이 주간 업무로 돌아가던 것 막음 (12/30)
if(g.dataset.apseen){const [a,b]=g.dataset.apseen.split("|");apSeenSet(a,b)}const m=$("alertModal");if(m&&!m.hidden&&typeof alertClose==="function")alertClose();apprOpen(k,v)}});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&apOn()&&Date.now()-XA.at>120000)apprLoad()});
// 📝 품의 (하부 모듈 · 기본 꺼짐) — 화면은 appr.js
apMod({key:"draft",ord:2,name:"품의",ico:"📝",types:["draft"],rules:k=>/^draft_/.test(k),sub:"구매 · 외주 · 설비 · 계약 · 교육 · 일반",news:[["draft","품의서 쓰기","구매 · 외주 · 설비 · 계약 · 교육 · 일반"]]});
wkFeat("appr",{apprPaint,apprLoad,apprOpen,apprAlertsHtml,apprBodyExtra,apprTag,apprPull});
