/* rhy:se Weekly Plan — 💳 경비 · 출장 · 늘 읽는 부분 (feat-exp.js, v4.8.0, 12/20 · SQL 42-approval)
   · 결재는 ✍ 결재 엔진(feat-appr.js · appr.js)이 맡음 — 이 파일은 단추와 열기만, 데이터는 XA 를 같이 씀
   · 출장 계획 → 결재 → 다녀와서 일자별 보고 + 영수증(찍으면 AI 가 읽음) → 정산 결재(전결 규정: 상위 조직장 전결 → 경영지원팀 확인 · 전표 → 대표이사)
   · 하이웍스 출장 계획서 · 보고서를 대신함 (12/20 사용자). 종이 영수증 원본은 따로 보관 — '원본 제출' 표시만
   · 화면은 exp.js (wkPart("exp"), appr.js 다음에) */
const XP_AP=typeof XA!=="undefined"&&typeof apMod==="function";   // ✍ 결재(feat-appr)가 고장 나도 이 파일은 조용히 꺼짐
const XP=XP_AP?XA:{me:null,docs:null};
const XP_K=XP_AP?AP_K:{},xpEm=XP_AP?apEm:()=>"",xpWon=XP_AP?apWon:n=>String(n||0),xpMine=XP_AP?apMine:()=>false,xpMyTurn=XP_AP?apMyTurn:()=>false;
const xpOn=()=>XP_AP&&apOn()&&apModOn("exp")&&!(typeof CO!=="undefined"&&CO&&CO.modules&&CO.modules.exp===false);
function expLoad(force){return XP_AP?apprLoad(force):Promise.resolve()}
function expOpen(tab,id){if(!xpOn()){toast("💳 경비 · 출장을 아직 쓸 수 없어요");return Promise.resolve()}F("useMark","exp");
  return wkPart("appr").then(()=>wkPart("exp")).then(()=>window.openExpPage&&openExpPage(tab,id)).catch(e=>toast(errText(e)))}
// 메뉴 단추는 없음 — ✍ 결재 › 💳 출장 · 경비 로 들어옴 (12/20 사용자: 결재 모듈 안의 하부 모듈)
function expPaint(quiet){const b=$("expBtn");if(b)b.hidden=true;acctBtnPaint();return true}
// 🧾 회계 단추 (v4.12 · 12/22 사용자: "회계 자체를 다른 화면으로") — 경영지원팀 · 대표이사(전표) · 상위 조직장(경비 분석) · 운영 관리자(회계 설정)
//   ▦ 바로가기 '회사' 와 휴대폰 '나' 타일이 이 단추를 누름. 숫자 = 내가 할 회계 일(접수할 것 · 맡은 전표)
/* 12/24 사용자 "회계 화면이 다른 임원들한테 보인다" → 🧾 회계 = 경영지원팀 · 대표이사 · (설정) 운영 관리자만. 상위 조직장의 경비 분석은 ✍ 결재 › 💳 탭 줄로 */
const acctWho=()=>{const M=XP.me||{};return !!(M.acct||M.ceo||M.conf)};
function acctOpen(){const M=XP.me||{};return expOpen(M.acct||M.ceo?"acct":M.boss?"ana":"conf")}
function acctBtnPaint(){const on=xpOn()&&acctWho();let b=$("acctBtn");
  if(!b&&on){const ref=$("apprBtn");if(ref){b=document.createElement("button");b.className="btn";b.id="acctBtn";b.type="button";b.title="🧾 회계 — 전표 처리 · 경비 분석 · 회계 설정";b.innerHTML='🧾 회계<b class="aln" hidden></b>';b.onclick=()=>acctOpen();ref.insertAdjacentElement("afterend",b)}}
  if(b){b.hidden=!on;const n=on&&XA.docs?XA.docs.filter(d=>apRecvMine(d)||apVDraft(d)).length:0,bn=b.querySelector(".aln");if(bn){bn.hidden=!n;bn.textContent=n}}}
// 하부 모듈 등록: 출장 계획 승인 뒤 → rhy:se = 출장 기간 · 방문처 · 사업 (쓴 사람 · 사내 동행 각자 한 번)
if(XP_AP)apMod({key:"exp",ord:1,name:"출장 · 경비",ico:"💳",types:["trip","expense"],rules:["trip_plan","trip_plan_abroad","trip_plan_out","trip_settle","expense"],sub:"출장 계획 · 보고 · 영수증 정산",
  news:[["trip","출장 (계획서 · 보고서)","계획서 쓰기 · 다녀와서 보고서"],["settle","경비 정산","보고서를 끝낸 출장 · 출장 외 경비"]],
  open:(tab,id)=>tab==="new"&&(id==="trip"||id==="settle")?expOpen(id):expOpen(tab,id),
  pull:d=>{if(d.type!=="trip")return null;const ok=["go","settle","done"].includes(d.status)||(d.status==="back"&&d.phase==="settle");if(!ok)return null;
    const me=apEm(),dd=d.data||{},W=(dd.with||[]);if(!apMine(d)&&!W.some(w=>String(w.email||"").toLowerCase()===me))return null;
    const L=(dd.legs||[]).filter(l=>l.from),P=(dd.projs||[]).filter(x=>x&&x.name),cust=(L.find(l=>l.cust)||{}).cust||dd.cust||"";
    const places=[...new Set(L.map(l=>[l.place,l.cust].filter(Boolean).join(" ")).filter(Boolean))].join(" · ")||dd.dest||"";
    const who=[d.owner_name,...W.map(w=>w.name)].filter(n=>n&&n!==(st.me||{}).name);
    return {task:`출장 · ${d.title||places}`,start:dd.from||(L[0]||{}).from||"",due:dd.to||dd.from||"",customer:cust,project:(P[0]||{}).name||d.proj_name||"",
      memo:`💳 출장 ${places}${who.length?` · 함께: ${who.join(", ")}`:""}${dd.purpose?` · 목적: ${dd.purpose}`:""}`.slice(0,300)}}});
// 🧾 전표 처리 (경영지원팀 · 하부 모듈) — 송부된 경비 문서를 한 건씩 받아 전표 문서로 결재. 화면은 🧾 회계 (v4.12)
if(XP_AP)apMod({key:"voucher",ord:2,fixed:"exp",name:"전표 처리",ico:"🧾",types:["voucher"],rules:["voucher"],sub:"송부된 경비 접수 · 검토 · 전표 결재 (경영지원팀)",vis:()=>!!(XA.me&&XA.me.acct),
  open:(tab,id)=>expOpen(tab==="doc"?"doc":"acct",id)});
wkFeat("exp",{expPaint,expLoad,expOpen,acctOpen});
