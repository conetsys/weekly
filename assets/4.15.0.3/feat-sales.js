/* rhy:se Weekly Plan — 📈 Sales & Marketing · 늘 읽는 부분 (feat-sales.js, v4.7.0, 12/15)
   · 볼 수 있는 사람(영업 담당 · 대표이사 · 영업 담당 팀의 상위 조직장)에게만 ▦ 바로가기 › 📈 Sales & Marketing
   · 서버 함수가 없으면(SQL 38 전) 아무에게도 안 보임 · 회사 기능 스위치 modules.sales 로 끔
   · 🔔 해야 할 것: 대표이사에게 연간 계획 승인 요청 / 알아 둘 것: 승인 · 반려 결과(영업 담당)
   · rhy:se 로 넘기기는 지금 안 함 (12/15 사용자: 여기서 쓰고 보는 것부터)
   · 화면은 sm.js (wkPart("sm")) */
const SM={me:null,off:false,busy:false,at:0,data:null,staff:null};
const SM_STAGE=[["lead","사업 발굴",10],["req","RFQ 접수",20],["quote","견적 제출",30],["bid","제안 · 입찰",50],["nego","가격 협상",75],["won","수주",100],["lost","실주",0],["hold","보류",null],["stop","추진 중단",0]];
const smOn=()=>!!st.me&&!SM.off&&!!SM.me&&!!SM.me.see&&!(typeof CO!=="undefined"&&CO&&CO.modules&&CO.modules.sales===false);
const smKey=k=>"wk-sm-"+k+"-"+String((st.me&&st.me.email)||"").toLowerCase();
const smSeen=()=>{try{return JSON.parse(localStorage.getItem(smKey("seen"))||"{}")}catch(_){return {}}};
function smSeenSet(k,v){const s=smSeen();s[k]=v;try{localStorage.setItem(smKey("seen"),JSON.stringify(s))}catch(_){}}
async function salesMeLoad(){if(!st.me)return;try{const m=await api.salesMe();if(m===null){SM.off=true;SM.me=null}else{SM.off=false;SM.me=m}}catch(e){console.warn("sales",e);SM.me=null}salesPaint()}
async function salesLoad(force){if(!smOn()||SM.busy)return;if(!force&&SM.data&&Date.now()-SM.at<180000)return;SM.busy=true;
  try{SM.data=await api.salesLoad();SM.at=Date.now()}catch(e){console.warn("sales",e)}finally{SM.busy=false}
  salesPaint(true);F("alertPaint");if(typeof window.salesPageRefresh==="function")window.salesPageRefresh()}
function salesOpen(tab,id){return wkPart("sm").then(()=>wkPart("smb").catch(()=>null)).then(()=>window.openSalesPage&&openSalesPage(tab,id)).catch(e=>toast(errText(e)))}
// 단추 (▦ 바로가기 안으로 들어감 — 정리된 위쪽 단추에서는 숨김)
function salesPaint(quiet){
  const em=st.me?String(st.me.email).toLowerCase():"";if(em&&SM.asked!==em){SM.asked=em;SM.me=null;SM.data=null;SM.off=false;salesMeLoad();return true}
  const on=smOn();if(on&&!SM.data&&!SM.busy&&!SM.sched&&!quiet){SM.sched=true;setTimeout(()=>{SM.sched=false;salesLoad()},2500)}
  let b=$("salesBtn");
  if(!b&&on){const ref=$("itsBtn")||$("meetBtn")||$("projBtn")||$("reportBtn");if(ref){b=document.createElement("button");b.className="btn";b.id="salesBtn";b.type="button";b.title="📈 Sales & Marketing — 영업 기회 · 연간 계획 · 매출 관리";b.innerHTML='📈 S&amp;M<b class="aln" hidden></b>';b.onclick=()=>salesOpen();ref.insertAdjacentElement("afterend",b)}}
  if(b){b.hidden=!on;const n=smTodo().length,bn=b.querySelector(".aln");if(bn){bn.hidden=!n;bn.textContent=n}}
  return true}
// 🔔 — 승인 요청(대표이사) · 결과(영업 담당)
function smTodo(){const D=SM.data;if(!smOn()||!D||!SM.me.approve)return [];return (D.plans||[]).filter(p=>p.status==="pending")}
function salesAlertsHtml(){if(!smOn()||!SM.data)return "";const D=SM.data,seen=smSeen(),out=[];
  smTodo().forEach(p=>out.push(`<div class="walr" data-al="todo" data-at="${esc(p.req_at||p.updated_at||"")}"><span class="wlv">📈</span><button type="button" class="wtx" data-smgo="plan|${p.year}"><b>${p.year}년 영업 계획 승인 요청</b> · ${esc(p.req_name||"")}<span class="wsub">${p.rev?`승인된 기준 v${p.rev} 의 변경안입니다`:"처음 올라온 계획입니다"} — 열어서 보고 승인 · 반려</span></button><span class="wact"><button type="button" class="btn sm primary" data-smgo="plan|${p.year}">검토</button></span></div>`));
  if(SM.me.edit)(D.plans||[]).filter(p=>p.decided_at&&Date.now()-Date.parse(p.decided_at)<14*864e5&&seen["dec"+p.year]!==p.decided_at).forEach(p=>{const ok=p.status==="approved"&&p.rev;
    out.push(`<div class="walr" data-at="${esc(p.decided_at)}"><span class="wlv">${ok?"✅":"↩️"}</span><button type="button" class="wtx" data-smgo="plan|${p.year}" data-smseen="dec${p.year}|${esc(p.decided_at)}"><b>${p.year}년 영업 계획 ${ok?`승인 (기준 v${p.rev})`:"반려"}</b> · ${esc(p.decided_name||"대표이사")}<span class="wsub">${esc(p.decide_note||(ok?"이 계획이 기준선이 되었습니다":""))}</span></button></div>`)});
  // 💬 코멘트 (12/17, SQL 40) — 내가 쓰거나 담당인 기록 · 내가 코멘트한 기록에 다른 사람이 단 것 → 알아 둘 것
  const me=String(st.me.email||"").toLowerCase(),C=D.cmts||[],lg={};
  (D.opps||[]).forEach(o=>["logs","acts","memos"].forEach(k=>((o.data||{})[k]||[]).forEach(l=>{if(l&&l.id)lg[o.id+"|"+l.id]=l})));
  C.filter(c=>!c.del_at&&String(c.by_email).toLowerCase()!==me&&Date.now()-Date.parse(c.created_at)<14*864e5&&String(c.created_at)>(seen["co"+c.opp_id]||"")).forEach(c=>{const l=lg[c.opp_id+"|"+c.log_id],o=(D.opps||[]).find(x=>x.id===c.opp_id);if(!l||!o)return;
    const mine=String(l.by||"").toLowerCase()===me||String(l.who||"").toLowerCase()===me,talk=C.some(z=>z.log_id===c.log_id&&z.opp_id===c.opp_id&&String(z.by_email).toLowerCase()===me&&String(z.created_at)<String(c.created_at));if(!mine&&!talk)return;
    out.push(`<div class="walr" data-at="${esc(c.created_at)}"><span class="wlv">💬</span><button type="button" class="wtx" data-smgo="opps|${esc(c.opp_id)}"><b>${esc(c.by_name||"")} 코멘트</b> · ${esc(o.name||"")}<span class="wsub">${esc(String(l.text||l.title||"").slice(0,40))} — ${esc(String(c.body).slice(0,80))}</span></button></div>`)});
  return out.join("")}
document.addEventListener("click",e=>{const g=e.target.closest&&e.target.closest("[data-smgo]");
  if(g&&!g.closest("#smPage")){const [k,v]=g.dataset.smgo.split("|");if(g.dataset.smseen){const [a,b]=g.dataset.smseen.split("|");smSeenSet(a,b)}const m=$("alertModal");if(m&&!m.hidden&&typeof alertClose==="function")alertClose();salesOpen(k,v);return}});
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&smOn()&&SM.data&&Date.now()-SM.at>180000)salesLoad()});
wkFeat("sales",{salesPaint,salesLoad,salesOpen,salesAlertsHtml,salesMeLoad});
