/* rhy:se Weekly Plan — 💳 경비 · 출장 화면 (exp.js, v4.8.0, 12/20 · 열 때 불러옴)
   탭: 내 경비 · 경영지원팀(경영지원팀만) · 경비 분석(대표이사 · 상위 조직장) · 설정(대표이사 · 경영지원팀)
   · 결재(승인 · 반려 · 참조 · 코멘트)는 ✍ 결재 엔진의 공통 부품(appr.js) — 결재선은 전결 규정표로 서버가 정함
   · 출장: ① 출장 계획 → 결재(팀장 → 상위 조직장) → 출장 중 영수증 찍기 → ② 지출 내역 + ③ 출장 보고서 → 정산 결재(팀장 → 상위 조직장 → 경영지원팀 → 대표이사)
   · 일반 경비: 영수증 → 정산 결재 (같은 결재선)
   · 영수증: 찍으면 AI 가 날짜 · 가맹점 · 금액 · 부가세 · 카드 끝 4자리 · 계정과목을 채움 (서버 함수 wk-card-read kind=receipt) → 사람이 확인
   · 분석: 조직 · 사람 · 사업 · 계정과목, 서로 교차. 사업은 S&M 수주와 같이 봄 (12/20 사용자: 대표 · 상위 조직장은 사람 비교 가능 — rhy:se 원칙의 예외, 이 탭에서만)
   · 종이 영수증 원본은 따로 보관 → '원본 제출' 표시 + 🖨 인쇄(결재란 · 영수증 사진) */
const XV={fold:{},ic:null,open:false,tab:"trip",doc:null,rc:null,busy:false,flash:"",url:{},sel:{},save:null,saving:false,ana:{per:"m0",rows:"team",cols:"acct",incl:false,drill:null},acctPer:"all",ask:null};
// 계정과목 기본 (12/21 경영지원팀 위하고 전표 예시): code = 제조(500번대), code_p = 판관(800번대), wh = 위하고 계정 이름(다를 때만)
//   제조 코드만 있으면 누구나 제조(운반비 · 사무용품비), 판관 코드만 있으면 누구나 판관(접대비 813)
const XV_ACC0=[{name:"여비교통비",code:"512",code_p:"812",hint:"출장 교통 · 식대 · 숙박, 외근 교통, 개인 차량 유류"},{name:"복리후생비",code:"511",code_p:"811",hint:"외근 · 업무 중 식대 · 음료"},{name:"차량유지비",code:"522",code_p:"822",hint:"법인차량 유류 · 지정 인원 유류"},
  {name:"접대비",code:"",code_p:"813",wh:"접대비(기업업무추진비)",hint:"거래처 식사 · 접대"},{name:"소모품비",code:"530",code_p:"830",hint:"출장 · 외근 중 소모품"},{name:"사무용품비",code:"529",code_p:"",hint:"사무용품"},{name:"운반비",code:"524",code_p:"",hint:"택배"}];
const XV_PAY={corp:"법인카드",personal:"개인카드",cash:"현금"};
const xvAccts=()=>{const a=((XP.conf||{}).accounts||[]).filter(x=>x&&x.name);return a.length?a.map(x=>{const d=XV_ACC0.find(y=>y.name===x.name);return d&&!x.code&&!x.code_p?Object.assign({},d,x,{code:d.code,code_p:d.code_p,wh:x.wh||d.wh}):x}):XV_ACC0.map(x=>Object.assign({},x))};
const xvAccCodeN=n=>{const a=xvAccts().find(x=>x.name===n)||{};return [a.code,a.code_p].filter(Boolean).join(" / ")};
// 영수증 한 장의 위하고 계정: 800번대(판관) 쓰는 사람은 경영지원팀이 고름(설정 wh.pan) — 그 밖은 모두 500번대(제조)
function xvAccCode(r){const a=xvAccts().find(x=>x.name===r.account)||{},W=xvWH(),em=String(r.owner_email||"").toLowerCase(),pan=(W.pan||[]).some(p=>String(p.email).toLowerCase()===em);
  const usep=!!((pan&&a.code_p)||(!a.code&&a.code_p));return {code:usep?a.code_p:(a.code||""),name:(a.wh||a.name||r.account||"")+(a.code||a.code_p?(usep?"(판)":"(제)"):""),pan:usep}}
const xvId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const xvDocs=()=>(XP.docs||[]).filter(apIsExp);
const xvDoc=id=>(XP.docs||[]).find(d=>d.id===id&&(apIsExp(d)||apIsV(d)));
const xvVs=()=>(XP.docs||[]).filter(apIsV);
const xvRcOf=id=>(XP.rcpts||[]).filter(r=>r.doc_id===id).sort((a,b)=>String(a.day||"").localeCompare(String(b.day||""))||String(a.created_at).localeCompare(String(b.created_at)));
const xvLoose=()=>(XP.rcpts||[]).filter(r=>!r.doc_id&&String(r.owner_email).toLowerCase()===xpEm());
const xvOpen=d=>["draft","go","back"].includes(d.status);
const xvTeamNm=id=>id?teamName(id):"";
const xvD=s=>s?String(s).slice(2,10).replace(/-/g,"."):"";
const xvDT=s=>s?fmtDT(s).slice(2,16):"";
const xvNum=v=>{const n=Number(String(v==null?"":v).replace(/[^0-9.-]/g,""));return Number.isFinite(n)?Math.round(n):0};
const xvSum=L=>L.reduce((a,r)=>a+(+r.amount||0),0);
const xvIco={cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',cam:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',plus:'<path d="M12 5v14M5 12h14"/>',print:'<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/>',dl:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'};
const xvSvg=(k,n)=>`<svg width="${n||16}" height="${n||16}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${xvIco[k]}</svg>`;
// 상태 이름
const xvStat=d=>apStat(d);
// 계획 결재가 끝나고 정산(보고 · 지출) 단계로 넘어간 문서 — 실행부서 · 경영지원팀 · 완료 모두
const xvAfterPlan=d=>!!d&&d.phase!=="plan"&&(d.type!=="trip"||d.status!=="go")||(!!d&&d.status==="back"&&d.phase==="settle");
// 흐름 띠 (심박선으로 이음)
function xvTrack(d){const trip=d.type==="trip",dd=d.data||{},hasRep=xvRep(d),V=apVOf(d);
  const S=trip?[["계획서",["draft","plan"]],["보고서",["go-r"]],["경비 정산",["go","settle"]],["경영지원팀 송부",["ready","recv"]],["회계 처리",["acct"]],["완료",["done"]]]
             :[["경비 정산",["draft","settle"]],["경영지원팀 송부",["ready","recv"]],["회계 처리",["acct"]],["완료",["done"]]];
  let key=d.status;if(d.status==="back")key=d.phase==="plan"?"draft":(trip?"go":"draft");if(key==="go"&&!hasRep)key="go-r";
  const cur=Math.max(0,S.findIndex(s=>s[1].includes(key)));
  const sub={draft:"작성",plan:"결재 중",go:trip?(hasRep?"영수증 · 결재 올리기":"작성 중"):"",settle:"부서 결재 중",ready:"보내기 전",recv:"접수 대기",acct:"처리 중",done:dd.voucher&&dd.voucher.no?"전표 "+dd.voucher.no:""}[d.status]||(d.status==="back"?"반려":"");
  return `<ol class="xp-track${d.status==="back"?" back":""}" aria-label="진행 단계">${S.map((s,i)=>`<li class="${i<cur?"ok":i===cur?"on":""}"><i aria-hidden="true"></i><span>${s[0]}${i===cur&&sub?`<small>${esc(sub)}</small>`:""}</span></li>`).join("")}</ol>`}
// ---------- 열기 · 닫기 ----------
// v4.12 (12/22 사용자: "회계 자체를 다른 화면으로") — 할 일 · 진행 중은 ✍ 결재의 '할 일 · 내 문서'로 합침, 회계(전표 처리 · 분석 · 설정)는 🧾 회계 화면
const XV_ACCT=["acct","acct_ing","acct_done","ana","conf"];
const xvIsAcctZ=()=>XV_ACCT.includes(XV.tab)&&!(XV.tab==="ana"&&typeof apAnaOnly==="function"&&apAnaOnly());   // 상위 조직장의 경비 분석은 결재 쪽 화면
async function openExpPage(tab,id){if(!st.me)return;
  if((tab==="todo"||tab==="ing"||tab==="mine")&&typeof openApprPage==="function"){if(XV.open)closeExpPage();return openApprPage(tab==="todo"?"todo":"mine")}
  XV.open=true;XV.rc=null;XV.flash="";
  let newK=null;if(tab==="new"){newK=id;tab=id==="trip"?"trip":"settle";id=null}
  if(tab==="doc"&&id){XV.doc=id;const d0=xvDoc(id);if(d0&&(apIsV(d0)||apRecvMine(d0)))XV.tab=XV_ACCT.includes(XV.tab)&&XV.tab!=="ana"&&XV.tab!=="conf"?XV.tab:"acct";else if(!XV.tab||XV.tab==="todo"||XV.tab==="ing")XV.tab="trip"}else{XV.doc=null;if(tab&&tab!=="doc")XV.tab=tab}
  if(XV.tab==="todo"||XV.tab==="ing")XV.tab="trip";
  let pg=$("expPage");if(!pg){pg=document.createElement("section");pg.id="expPage";pg.setAttribute("aria-label","경비 · 출장");document.body.appendChild(pg);
    pg.addEventListener("click",xvClick);pg.addEventListener("toggle",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.fold)XV.fold[t.dataset.fold]=t.open},true);pg.addEventListener("change",xvChange);pg.addEventListener("input",xvInput);pg.addEventListener("compositionend",e=>{if(e.target.dataset&&e.target.dataset.xvq)xvInput(e)});
    pg.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches("[data-xv][tabindex]")){e.preventDefault();e.target.click()}})}
  pg.hidden=false;document.documentElement.classList.add("exp-on");pg.scrollTop=0;
  if(!XP.docs)pg.innerHTML=`<div class="xp-wrap"><div class="mp-empty">불러오는 중…</div></div>`;
  await F("expLoad",true);if(XV.doc&&!xvDoc(XV.doc)){XV.doc=null;toast("볼 수 없는 문서예요")}
  if(XV.doc){const d0=xvDoc(XV.doc);if(d0&&(apIsV(d0)||apRecvMine(d0))&&!xvIsAcctZ())XV.tab="acct"}
  if(!XV.doc&&!tab)XV.tab="trip";
  if(typeof closeApprPage==="function"&&document.documentElement.classList.contains("appr-on"))closeApprPage();
  xvRender();if(newK)xvNew(newK)}
function closeExpPage(){XV.open=false;XV.rc=null;const pg=$("expPage");if(pg)pg.hidden=true;document.documentElement.classList.remove("exp-on");F("expPaint",true)}
window.openExpPage=openExpPage;window.closeExpPage=closeExpPage;
window.expPageRender=()=>{if(XV.open&&!XV.rc)xvRender()};
window.expPageRefresh=()=>{if(XV.open&&!XV.rc&&!XV.saving&&!$("apAsk")&&!document.activeElement.closest("#expPage input,#expPage textarea,#expPage select"))xvRender()};
document.addEventListener("keydown",e=>{if(e.key!=="Escape"||!XV.open||$("apAsk"))return;if(document.querySelector(".sc-pop"))return;e.stopPropagation();
  if(XV.ask){xvAskDone(null);return}if(XV.rc){XV.rc=null;xvRender();return}if(XV.doc){XV.doc=null;xvRender();return}const az=xvIsAcctZ();closeExpPage();if(!az)F("apprOpen")},true);
// ---------- 그리기 ----------
function xvTabs(){const M=XP.me||{},n=xvCounts(),T=[["todo","✅ 할 일",n.todo],["ing","⏳ 진행 중",n.ing],["trip","✈ 출장 · 외근",n.trip],["settle","🧾 경비 정산",n.settle]];
  if(M.acct)T.push(["acct","전표 처리",n.acct]);if(M.ceo||M.boss)T.push(["ana","경비 분석",0]);if(M.conf)T.push(["conf","설정",0]);
  return `<nav class="xp-tabs xp-ftabs" role="tablist">${T.map(([k,l,c],i)=>`${i===4?`<span class="xp-tsep" aria-hidden="true"></span>`:""}<button type="button" role="tab" aria-selected="${XV.tab===k}" class="${XV.tab===k?"on":""}" data-xv="tab" data-k="${k}">${l}${c?`<em>${c}</em>`:""}</button>`).join("")}</nav>`}
function xvCounts(){const mine=xvDocs().filter(xpMine),T=mine.filter(d=>d.type==="trip");
  return {todo:xvTodoList().length,ing:xvIngList().length,trip:T.filter(xvRepDue).length,settle:T.filter(xvToSettle).length,acct:xvDocs().filter(d=>d.status==="recv").length+xvVs().filter(apVDraft).length}}
const XV_TABN={todo:"할 일",ing:"진행 중",trip:"출장 · 외근",settle:"경비 정산",acct:"접수 대기",acct_ing:"처리 중",acct_done:"완료",ana:"경비 분석",conf:"회계 설정"};
function xvHeadL(){const d=XV.doc&&typeof apDoc==="function"&&apDoc(XV.doc);
  if(xvIsAcctZ())return wkHead({home:'data-xv="close"',ico:"🧾",name:"회계",nameAt:'data-apnav="acct|acct"',path:[[XV_TABN[XV.tab]||"",d?`data-apnav="acct|${XV.tab}"`:""],d?[d.docno||d.title||"문서"]:null]});
  return wkHead({home:'data-xv="close"',ico:"✍",name:"결재",nameAt:'data-apnav="appr|todo"',
  path:[["💳 출장 · 경비",'data-apnav="exp|todo"'],[XV_TABN[XV.tab]||"",d?`data-apnav="exp|${XV.tab}"`:""],d?[d.docno||d.title||"문서"]:null]})}
function xvRender(){const pg=$("expPage");if(!pg)return;
  const head=`<div class="mp-top"><div class="mp-bar">${xvHeadL()}<span class="fl-sp"></span></div><div class="xp-tabrow">${xvIsAcctZ()?xvAcctNav():typeof apNavHtml==="function"?apNavHtml("exp"):xvTabs()}</div></div>`;
  if(XP.off){pg.innerHTML=head+`<div class="xp-wrap"><div class="mp-empty">경비 · 출장이 아직 준비되지 않았어요. 운영 관리자에게 알려 주세요. (서버에 42-approval.sql)</div></div>`;return}
  let body="";try{body=XV.doc?xvDocHtml(xvDoc(XV.doc)):XV.tab==="acct"?xvAcctWait():XV.tab==="acct_ing"?xvAcctIng():XV.tab==="acct_done"?xvAcctDone():XV.tab==="ana"?xvAnaHtml():XV.tab==="conf"?xvConfHtml():["todo","ing","trip","settle"].includes(XV.tab)||!XV.tab?xvBand()+(XV.tab==="ing"?xvIngHtml():XV.tab==="trip"?xvTripHtml():XV.tab==="settle"?xvSettleHtml():xvTodoHtml()):xvTodoHtml()}catch(e){console.error(e);body=`<div class="mp-empty">화면을 그리지 못했어요 (${esc(e.message)})</div>`}
  pg.innerHTML=head+`<div class="xp-wrap">${XV.flash?`<div class="fl-flash">${XV.flash}</div>`:""}${body}</div>`+(XV.rc?xvRcHtml():"")+(XV.ask?xvAskHtml():"");
  xvThumbs()}
// 문서 카드 (목록용)
function xvCard(d,o){o=o||{};const [sl,sc]=xvStat(d),R=xvRcOf(d.id),dd=d.data||{},pl=d.status==="draft"||d.status==="plan"||(d.status==="back"&&d.phase==="plan"),sum=d.type==="trip"&&pl?(+((dd.budget)||0)||xvDays(d).reduce((a,y)=>a+xvEstSum(y),0)):xvSum(R)||+d.amount||0;
  if(XV.q&&!xvQ(d))return "";
  const L=(dd.legs&&dd.legs.length)?dd.legs:[{from:dd.from,to:dd.to,place:dd.dest,cust:dd.cust}],a=L.map(x=>x.from).filter(Boolean).sort()[0]||"",b=L.map(x=>x.to||x.from).filter(Boolean).sort().pop()||"";
  const where=[...new Set(L.map(x=>x.cust||x.place).filter(Boolean))].join(" · "),nc=apCmtsOf(d.id).filter(m=>!m.del_at).length,me=xpMine(d);
  return apRow({attrs:`data-xv="doc" data-id="${esc(o.vid||d.id)}"`,pick:o.pick?`<label class="xp-pick" data-stop="1"><input type="checkbox" data-xvsel="${esc(d.id)}"${XV.sel[d.id]?" checked":""} aria-label="고르기"></label>`:"",
    kind:d.type==="trip"?apTK(d):"경비",no:d.docno,title:d.title||(d.type==="trip"?"(제목 없음)":"(제목 없음)"),
    sub:[where?esc(where):"",(xvProjs(d)[0]||{}).name?esc(xvProjs(d)[0].name)+(xvProjs(d).length>1?` 외 ${xvProjs(d).length-1}`:""):"",R.length?`영수증 ${R.length}장`:"",nc?`💬 ${nc}`:"",((dd.with||[]).length)?`함께 ${(dd.with||[]).length}명`:""].filter(Boolean).join(" · "),
    per:d.type==="trip"&&a?`<span>${xvD(a)}${b&&b!==a?" ~ "+xvD(b):""}</span><small>${a===b||!b?"하루":Math.round((new Date(b)-new Date(a))/864e5)+1+"일"}</small>`:d.submitted_at?`<span>${xvDT(d.submitted_at).split(" ")[0]}</span><small>올림</small>`:`<small>작성 중</small>`,
    who:`<span>${me&&!o.who?"나":esc(d.owner_name||"")}</span><small>${esc(xvTeamNm(d.team_id))}</small>`,
    amt:sum?xvWon(sum):"-",amtLbl:d.type==="trip"&&pl?"예상":R.length?"실제":"",mini:xvMiniHtml(d),st:[o.vst||sl,o.vst?"s-acct":sc],cta:o.cta})}
const xvQ=d=>{const q=String(XV.q||"").trim().toLowerCase();if(!q)return true;const dd=d.data||{};return [d.docno,d.title,d.owner_name,d.proj_name,dd.purpose,...(dd.legs||[]).map(x=>(x.cust||"")+" "+(x.place||"")),...xvProjs(d).map(p=>p.name+" "+(p.code||""))].join(" ").toLowerCase().includes(q)};
// 작은 진행 띠: 계획서 → 보고서 → 경비 정산 → 송부 → 전표 → 완료 (출장 · 외근) / 경비 정산 → 송부 → 전표 → 완료 (일반 경비)
function xvMiniHtml(d){const t=xvTrack(d),m=t.match(/<li class="([^"]*)">/g)||[],on=t.match(/<li class="on"><i aria-hidden="true"><\/i><span>([^<]*)(?:<small>([^<]*)<\/small>)?/);
  return `<span class="xr-dots">${m.map(x=>`<i class="${/"ok"/.test(x)?"ok":/"on"/.test(x)?"on":""}"></i>`).join("")}</span><small>${on?esc(on[1]+(on[2]?" · "+on[2]:"")):""}</small>`}
const xvWon=n=>xpWon(n);
// ---------- 내 경비 ----------
const xvRep=d=>!!(((d.data||{}).rep_done)||{}).at;
const xvEnd=d=>{const dd=d.data||{};return dd.to||dd.from||""};
const xvRepDue=d=>d.type==="trip"&&d.status==="go"&&!xvRep(d)&&!!xvEnd(d)&&xvEnd(d)<keyOf(new Date());   // 다녀온 출장 (보고서 쓸 차례)
const xvToSettle=d=>d.type==="trip"&&d.status==="go"&&xvRep(d);
// ---------- ✅ 할 일 · ⏳ 진행 중 · ✈ 출장 · 🧾 경비 정산 (위쪽 고정 탭) ----------
function xvTodoList(){if(!XP.docs)return [];const L=[];
  (XP.docs||[]).filter(d=>(apIsExp(d)||apIsV(d))&&apTodo().includes(d)).forEach(d=>L.push(d));
  xvDocs().filter(d=>xpMine(d)&&xvRepDue(d)&&!L.includes(d)).forEach(d=>L.push(d));
  return L}
const xvTodoWhy=d=>{if(apIsV(d))return d.status==="back"?"전표 반려 · 고쳐서 다시":"전표 작성";if(apRecvMine(d))return "전표 처리 접수";if(apSendMine(d))return "경영지원팀으로 보내기";if(xpMyTurn(d))return "결재할 차례";
  if(d.status==="back")return "반려 · 고쳐서 다시";if(apRepAsk(d))return "보고서 요청 코멘트";if(xvToSettle(d))return "정산하기";if(d.type==="trip"&&d.status==="go")return "보고서 쓰기";return ""};
function xvIngList(){return xvDocs().filter(d=>xpMine(d)&&["plan","settle","recv","acct"].includes(d.status))}
const xvMyTrips=()=>xvDocs().filter(d=>xpMine(d)&&d.type==="trip");
// 목록 위 요약 띠 + 찾기 (v4.9): 이번 달 출장 · 외근 · 보고서 쓸 차례 · 정산할 것 · 기다리는 것 · 이번 달 정산 금액 (누르면 그 탭)
function xvBand(){const mine=xvDocs().filter(xpMine),ym=keyOf(new Date()).slice(0,7),T=mine.filter(d=>d.type==="trip"),inM=d=>((d.data||{}).legs||[]).some(x=>String(x.from||"").slice(0,7)===ym)||String((d.data||{}).from||"").slice(0,7)===ym;
  const amt=mine.filter(d=>["settle","ready","recv","acct","done"].includes(d.status)&&String(d.submitted_at||"").slice(0,7)===ym).reduce((a,d)=>a+(xvSum(xvRcOf(d.id))||+d.amount||0),0);
  const C=[["trip","이번 달 출장 · 외근",T.filter(inM).length+"건"],["trip","보고서 쓸 차례",T.filter(xvRepDue).length+"건",T.filter(xvRepDue).length?"hot":""],["settle","정산할 것",T.filter(xvToSettle).length+"건",T.filter(xvToSettle).length?"hot":""],...(mine.some(d=>d.status==="ready")?[["todo","경영지원팀으로 보낼 것",mine.filter(d=>d.status==="ready").length+"건","hot"]]:[]),["ing","결재 · 처리 기다림",xvIngList().length+"건"],["settle","이번 달 올린 정산",xvWon(amt)]];
  return `<div class="xr-band">${C.map(([t,l,v,c])=>`<button type="button" class="xr-bc${c?" "+c:""}" data-apnav="exp|${t}"><small>${l}</small><b>${v}</b></button>`).join("")}</div>
    <div class="xr-tools"><input type="search" data-xvq="1" value="${esc(XV.q||"")}" placeholder="번호 · 제목 · 방문처 · 사업 · 쓴 사람으로 찾기" aria-label="목록에서 찾기">${XV.q?`<button type="button" class="btn sm ghost" data-xv="q-clear">찾기 지우기</button>`:""}</div>${apRowHead()}`}
function xvTodoHtml(){const L=xvTodoList(),loose=xvLoose();
  return `<p class="fl-lead">지금 내가 해야 할 것만 모았어요. 결재할 차례 · 반려 · 보고서 쓰기 · 정산하기${(XP.me||{}).acct?" · 전표 처리":""}.</p>
    ${L.length?L.map(d=>apIsV(d)?(apSrcOf(d)?xvCard(apSrcOf(d),{who:1,vid:d.id,vst:apStat(d)[0],cta:xvTodoWhy(d)}):""):xvCard(d,{who:!xpMine(d),cta:xvTodoWhy(d)})).join(""):`<div class="xp-none">지금 할 일이 없어요</div>`}
    ${loose.length?`<section class="xp-sec"><h3>정리 안 한 영수증 <em>${loose.length}</em></h3><p class="hint">정산할 때 [정리 안 한 영수증 넣기]로 한 번에 들어가요.</p>${xvRcList(loose,{loose:1})}</section>`:""}`}
function xvIngHtml(){const L=xvIngList(),me=xpEm();
  const where=d=>{const c=(d.line||[])[d.step||0]||{};if(["plan","settle"].includes(d.status))return `${d.status==="plan"?"계획서":"정산"} · ${c.name||""} 결재 차례`;if(d.status==="recv")return "경영지원팀 송부 · 접수 대기";const V=apVOf(d);return "전표 처리 · "+(V?apStat(V)[0]:"")};
  const C=xvDocs().filter(d=>!xpMine(d)&&d.type==="trip"&&((d.data||{}).with||[]).some(w=>String(w.email||"").toLowerCase()===me)&&!["draft","done"].includes(d.status));
  return `<p class="fl-lead">내가 올리고 기다리는 문서예요. 지금 어느 단계 · 누구에게 있는지 보여요.</p>
    ${L.length?L.map(d=>xvCard(d,{cta:where(d)})).join(""):`<div class="xp-none">기다리는 문서가 없어요</div>`}
    ${C.length?`<section class="xp-sec"><h3>동행한 출장 · 외근 <em>${C.length}</em></h3><p class="hint">승인된 출장은 일정을 각자 내 주간 업무로 가져가세요. 보고서는 출장 쓴 사람이 쓰고, 동행자는 코멘트를 남겨요.</p>${C.slice(0,20).map(d=>xvCard(d,{who:1})).join("")}</section>`:""}`}
function xvTripHtml(){const M=XP.me||{},T=xvMyTrips(),now=keyOf(new Date()),rep=T.filter(d=>d.status==="go"&&!xvRep(d));
  const G=[["계획서 작성 중",T.filter(d=>d.status==="draft"||(d.status==="back"&&d.phase==="plan")),"계속 쓰기"],["계획서 결재 중",T.filter(d=>d.status==="plan"),""],
    ["출장 · 외근 예정 · 승인됨",rep.filter(d=>xvEnd(d)>=now),""],["보고서 쓸 차례",rep.filter(d=>!(xvEnd(d)>=now)),"보고서 쓰기"],["보고서 작성 완료 · 정산 전",T.filter(xvToSettle),"정산하기"]];
  const past=T.filter(d=>["settle","ready","recv","acct","done"].includes(d.status)||(d.status==="back"&&d.phase!=="plan"));
  return `${M.write?`<div class="xp-acts xp-one"><button type="button" class="xp-big pri" data-xv="new-trip">${xvSvg("plus",20)}<span><b>새 출장 · 외근 계획서 쓰기</b><small>계획서 결재 → 출장 · 외근 → 보고서 작성 완료 → 경비 정산</small></span></button></div>`:`<p class="fl-lead">대표이사가 정한 사용 조직만 새로 쓸 수 있어요.</p>`}
    ${G.map(([t,L,cta])=>L.length?`<section class="xp-sec"><h3>${t} <em>${L.length}</em></h3>${L.map(d=>xvCard(d,{cta})).join("")}</section>`:"").join("")||(past.length?"":`<div class="xp-none">진행 중인 출장이 없어요</div>`)}
    ${past.length?`<details class="xp-sec"><summary><h3>정산으로 넘긴 출장 · 외근 <em>${past.length}</em></h3></summary>${past.slice(0,40).map(d=>xvCard(d)).join("")}</details>`:""}`}
function xvSettleHtml(){const M=XP.me||{},mine=xvDocs().filter(xpMine),toS=mine.filter(xvToSettle),repDue=mine.filter(xvRepDue),loose=xvLoose();
  const ing=mine.filter(d=>["settle","ready","recv","acct"].includes(d.status)||(d.status==="back"&&d.phase!=="plan")||(d.type==="expense"&&d.status==="draft")),done=mine.filter(d=>d.status==="done");
  return `${M.write?`<div class="xp-acts xp-one"><button type="button" class="xp-big" data-xv="new-gen">${xvSvg("plus",20)}<span><b>출장 · 외근 외 경비</b><small>식대 · 소모품 등 출장 · 외근이 아닌 경비</small></span></button></div>`:""}
    <section class="xp-sec"><h3>정산할 출장 · 외근 <em>${toS.length}</em></h3><p class="hint">보고서를 <b>작성 완료</b>한 출장이 여기에 와요. 한 건씩 영수증을 넣어 결재를 올리면 부서 결재 뒤 경영지원팀으로 송부돼요.</p>${toS.length?toS.map(d=>xvCard(d,{cta:"정산하기"})).join(""):`<div class="xp-none">정산할 출장이 없어요${repDue.length?` — 보고서 쓸 차례인 출장 ${repDue.length}건이 있어요`:""}</div>`}</section>
    ${loose.length?`<section class="xp-sec"><h3>정리 안 한 영수증 <em>${loose.length}</em></h3>${xvRcList(loose,{loose:1})}</section>`:""}
    ${ing.length?`<section class="xp-sec"><h3>정산 진행 중 <em>${ing.length}</em></h3>${ing.map(d=>xvCard(d)).join("")}</section>`:""}
    ${done.length?`<details class="xp-sec"><summary><h3>완료 <em>${done.length}</em></h3></summary>${done.slice(0,40).map(d=>xvCard(d)).join("")}</details>`:""}`}
// ---------- 경영지원팀 ----------
function xvAcctData(){const D=xvDocs(),V=xvVs(),me=xpEm();
  return {D,V,me,wait:D.filter(d=>d.status==="recv"),mineV:V.filter(apVDraft),ingV:V.filter(v=>v.status==="settle"),othV:V.filter(v=>["draft","back"].includes(v.status)&&!apMine(v))}}
const xvVCard=v=>{const s=apSrcOf(v);return s?xvCard(s,{who:1,vid:v.id,vst:apStat(v)[0]}):""};
// 🧾 회계 탭 줄 (경영지원팀 · 대표이사 = 전표, 대표이사 · 상위 조직장 = 분석, 설정 = 경영지원팀 · 대표이사 · 운영 관리자)
function xvAcctNav(){const M=XP.me||{},A=xvAcctData(),T=[];
  if(M.acct||M.ceo)T.push(["acct","접수 대기",A.wait.length],["acct_ing","처리 중",A.mineV.length+A.othV.length+A.ingV.length],["acct_done","완료",0]);
  if(M.ceo||(M.boss&&M.acct))T.push(["ana","📊 경비 분석",0]);if(M.conf)T.push(["conf","⚙ 회계 설정",0]);
  return `<nav class="xp-tabs xp-ftabs ap-nav" role="tablist"><span class="ap-ng">🧾 회계</span>${T.map(([k,l,c])=>`<button type="button" role="tab" aria-selected="${XV.tab===k}" class="${XV.tab===k?"on":""}" data-apnav="acct|${k}">${l}${c?`<em>${c}</em>`:""}</button>`).join("")}<span class="fl-sp"></span>${typeof apOn==="function"&&XA.me&&XA.me.use!==false?`<button type="button" class="ap-jump" data-apnav="appr|todo">✍ 결재로</button>`:""}</nav>`}
function xvAcctWait(){const {wait,me}=xvAcctData(),toMe=wait.filter(d=>apAcctTo(d)&&String(apAcctTo(d).email).toLowerCase()===me),rest=wait.filter(d=>!toMe.includes(d)),M=XP.me||{},can=M.v49?M.acct_ok:M.acct;
  const card=d=>xvCard(d,{who:1,cta:apAcctTo(d)?"담당 "+(apAcctTo(d).name||""):""});
  return `<p class="fl-lead">각 부서 결재가 끝나고 작성자가 <b>경영지원팀으로 보내기</b>를 누른 경비 문서예요. 한 건씩 <b>접수</b>하면 전표 문서가 생기고, 계정과목 · 원본 확인 · 전표 번호를 넣어 <b>전표 결재</b>를 올려요. 고칠 게 있으면 <b>부서로 돌려보내기</b>.</p>
    ${apRowHead()}${toMe.length?`<section class="xp-sec"><h3>내게 배정된 것 <em>${toMe.length}</em></h3>${toMe.map(card).join("")}</section>`:""}
    <section class="xp-sec"><h3>접수 대기 <em>${rest.length}</em></h3>${can?"":`<p class="hint">전표 담당으로 지정된 사람만 접수해요. 담당은 경영지원팀장이 ⚙ 회계 설정에서 정해요.</p>`}${rest.length?rest.map(card).join(""):`<div class="xp-none">접수할 문서가 없어요</div>`}</section>`}
function xvAcctIng(){const {mineV,othV,ingV}=xvAcctData();
  return `${apRowHead()}<section class="xp-sec"><h3>내가 처리 중 <em>${mineV.length}</em></h3>${mineV.length?mineV.map(xvVCard).join(""):`<div class="xp-none">처리 중인 전표가 없어요</div>`}</section>
    ${othV.length?`<section class="xp-sec"><h3>다른 담당자 처리 중 <em>${othV.length}</em></h3>${othV.map(xvVCard).join("")}</section>`:""}
    <section class="xp-sec"><h3>전표 결재 중 <em>${ingV.length}</em></h3>${ingV.length?ingV.map(xvVCard).join(""):`<div class="xp-none">결재 중인 전표가 없어요</div>`}</section>`}
function xvAcctDone(){const {D}=xvAcctData();
  const months=[...new Set(D.filter(d=>d.status==="done").map(d=>String(d.done_at||"").slice(0,7)).filter(Boolean))].sort().reverse();
  const done=D.filter(d=>d.status==="done"&&(XV.acctPer==="all"||String(d.done_at||"").startsWith(XV.acctPer))),pick=done.filter(d=>XV.sel[d.id]);
  return `<section class="xp-sec"><h3>완료 <em>${done.length}</em></h3>
      <div class="xp-bulk"><select data-xv="acctper" aria-label="완료 달">${["all",...months].map(m=>`<option value="${m}"${XV.acctPer===m?" selected":""}>${m==="all"?"전체":m.replace("-","년 ")+"월"}</option>`).join("")}</select>
        <span class="dim">${pick.length?`고른 ${pick.length}건`:`${done.length}건 · ${xvWon(done.reduce((a,d)=>a+(+d.amount||0),0))}`}</span>
        <button type="button" class="btn" data-xv="xlsx">${xvSvg("dl")} 위하고 업로드 엑셀${pick.length?` (${pick.length}건)`:""}</button></div>
      ${apRowHead()}${done.slice(0,80).map(d=>xvCard(d,{who:1,pick:1})).join("")||`<div class="xp-none">완료된 문서가 없어요</div>`}</section>`}
window.expGoAcct=()=>{if(!XV.open)return;XV.doc=null;XV.tab="acct";xvRender()};
// ---------- 문서 ----------
// ---------- 출장 규정 (12/20 사용자): 식비 한 끼 1만 원 · 1박 이상이면 하루 간식비 1만 원 더 · 숙박 1박 6만 원 · 교통은 제한 없음(대중교통 권장) · 인원수만큼 ----------
const XV_CAT=[["trans","교통"],["stay","숙박"],["meal","식비"],["etc","기타"]];
const xvRule=()=>{const C=XP.conf||{};return {meal:+C.rule_meal||10000,snack:+C.rule_snack||10000,stay:+C.rule_stay||60000}};
const xvPpl=d=>1+(((d.data||{}).with)||[]).length;
// 영수증 구분 (12/21 위하고 전표): 예상 경비 칸(교통 · 숙박 · 식비 · 기타)에는 묶어서 셈 (xvCatOf = 묶음)
const XV_RCAT=[["trans","교통"],["fuel","유류"],["stay","숙박"],["meal","식비"],["drink","음료"],["ent","접대"],["supply","소모품"],["office","사무용품"],["ship","택배"],["etc","기타"]];
const XV_BKT={trans:"trans",fuel:"trans",stay:"stay",meal:"meal",drink:"meal",ent:"etc",supply:"etc",office:"etc",ship:"etc",etc:"etc"};
const xvCatOf=r=>XV_BKT[r.cat]||({"여비교통비":"trans"}[r.account]?"trans":"etc");
const xvCatLbl=r=>(XV_RCAT.find(c=>c[0]===r.cat)||[0,""])[1];
const xvHintCat=kh=>{kh=String(kh||"");return /카페/.test(kh)?"drink":/식당/.test(kh)?"meal":/숙박/.test(kh)?"stay":/주유/.test(kh)?"fuel":/교통/.test(kh)?"trans":/문구/.test(kh)?"office":"etc"};
// 위하고 연결 설정 (경비 설정 › 위하고 전표, 경영지원팀이 정함)
const XV_WH0={ap_code:"253",ap_name:"미지급금",card_pre:"기업비씨카드",cards:[],cars:[],pan:[],fuel:[],depts:{}};
const xvWH=()=>Object.assign({},XV_WH0,(XP.conf||{}).wh||{});
const xvRcDoc=r=>r&&r.doc_id?xvDoc(r.doc_id):null;
// 계정 저절로 (회사 규칙): 출장 = 교통 · 숙박 · 식비 · 음료 → 여비교통비 / 외근 · 평소 업무 = 식비 · 음료 → 복리후생비, 교통 → 여비교통비
//   유류 = 법인차량 · 지정 인원 → 차량유지비, 개인 차량 → 여비교통비 / 접대 → 접대비 · 소모품 → 소모품비 · 사무용품 → 사무용품비 · 택배 → 운반비
function xvAutoAcc(r,doc){const c=r.cat||"",trip=!!doc&&doc.type==="trip"&&doc.cat!=="out",W=xvWH(),em=String(r.owner_email||xpEm()).toLowerCase();
  if(c==="trans"||c==="stay")return "여비교통비";if(c==="meal"||c==="drink")return trip?"여비교통비":"복리후생비";
  if(c==="fuel")return ((r.extra||{}).car||(W.fuel||[]).some(p=>String(p.email).toLowerCase()===em))?"차량유지비":"여비교통비";
  return {ent:"접대비",supply:"소모품비",office:"사무용품비",ship:"운반비"}[c]||r.account||""}
// 전표 적요 (예시 말투): "출장시 숙박비" · "외근시 식대" · "업무시 커피대" · "출장시 법인차량 투싼(9332) 유류비" — 영수증 창에서 직접 고치면 그 말 (extra.memo)
function xvMemo(r,doc){const x=r.extra||{};if(x.memo)return x.memo;const pre=doc&&doc.type==="trip"?(doc.cat==="out"?"외근시 ":"출장시 "):"업무시 ";
  if(r.cat==="ent"||r.account==="접대비")return (["meal","drink"].includes(r.cat)?"거래처 식대":"거래처 접대비")+(r.purpose&&r.cat!=="meal"?" · "+r.purpose:"");
  if(r.cat==="fuel")return pre+(x.car?"법인차량 "+x.car+" ":"")+"유류비";
  const w={trans:"교통비",stay:"숙박비",meal:"식대",drink:"음료대",ship:"택배비",supply:"소모품 구입",office:"사무용품 구입"}[r.cat];
  if(!w||(["supply","office"].includes(r.cat)&&r.purpose))return r.purpose||(pre+(w||"경비")).trim();return pre+w}
const xvDList=(f,t)=>{const o=[];if(!f)return o;let x=parseKey(f);const e=parseKey(t&&t>=f?t:f);for(let i=0;i<31&&x<=e;i++){o.push(keyOf(x));x=addDays(x,1)}return o};
function xvSpan(dd){const L=(dd.legs||[]).filter(l=>l.from);if(!L.length)return [dd.from||"",dd.to||dd.from||""];return [L.map(l=>l.from).sort()[0],L.map(l=>l.to&&l.to>=l.from?l.to:l.from).sort().pop()]}
// 일자 줄: 방문 일정의 첫날 ~ 마지막 날. 이미 적은 값(끼니 · 예상 경비 · 보고 내용)은 날짜로 이어 붙임
function xvDays(d){const dd=d.data||{},[f,t]=xvSpan(dd),L=xvDList(f,t),old=new Map((dd.days||[]).map(x=>[x.d,x])),n=L.length;
  return L.map((dt,i)=>{const o=old.get(dt)||{},def=n===1?2:i===0||i===n-1?2:3;return Object.assign({d:dt,est:{},place:"",text:""},o,{d:dt,meals:o.mealsSet?o.meals:def})})}   // 끼니는 직접 고친 날만 그대로, 나머지는 일정에 맞춰 다시
function xvLim(d,days,i){const R=xvRule(),p=xvPpl(d),n=days.length,x=days[i],out=d.cat==="out";return {meal:((+x.meals||0)*R.meal+(n>1&&!out?R.snack:0))*p,stay:i<n-1&&!out?R.stay*p:0}}
const xvEstSum=x=>XV_CAT.reduce((a,[k])=>a+(+((x.est||{})[k])||0),0);
const xvNum0=n=>n?(+n).toLocaleString("ko-KR"):"";
function xvProjs(d){const P=((d.data||{}).projs||[]).filter(x=>x&&x.name);return P.length?P:(d.proj_name?[{name:d.proj_name,code:d.proj_code||""}]:[])}
// 일자별 실제 경비 (영수증) · 규정 넘음
function xvDayAct(R,dt){const o={trans:0,stay:0,meal:0,etc:0};R.filter(r=>r.day===dt).forEach(r=>{o[xvCatOf(r)]+=(+r.amount||0)});return o}
function xvOver(d){const days=xvDays(d),R=xvRcOf(d.id),out=[];days.forEach((x,i)=>{const lim=xvLim(d,days,i),a=xvDayAct(R,x.d);if(a.meal>lim.meal)out.push(`${i+1}일차 식비 ${xvWon(a.meal-lim.meal)} 초과`);if(a.stay>lim.stay)out.push(`${i+1}일차 숙박 ${xvWon(a.stay-lim.stay)} 초과`)});return out}
function xvDocHtml(d,o){o=o||{};if(!d)return `<div class="mp-empty">문서를 찾을 수 없어요</div>`;if(d.type==="voucher")return xvVoucherHtml(d);
  const mine=xpMine(d),open=mine&&xvOpen(d),trip=d.type==="trip",dd=d.data||{},R=xvRcOf(d.id),[sl,sc]=xvStat(d);
  const planEdit=open&&trip&&(d.status==="draft"||(d.status==="back"&&d.phase==="plan"));
  const settleOpen=open&&(!trip||d.status==="go"||(d.status==="back"&&d.phase==="settle"));
  const planOpen=!trip||["draft","plan"].includes(d.status)||(d.status==="back"&&d.phase==="plan"),repOpen=!(mine&&xvRep(d)&&settleOpen);
  const showRep=trip&&(settleOpen||d.status==="go"||xvAfterPlan(d)),rep=trip&&xvRep(d),repEdit=settleOpen&&trip&&!rep,rcEdit=settleOpen&&(!trip||rep),repBy=(dd.rep_done||{});
  const open2=o.embed?false:open;
  const back=((dd.hist||[]).filter(h=>h.act==="back").pop()),R0=xvRule(),ppl=xvPpl(d);
  let h=o.embed?xvTrack(d):`<div class="xp-dochead">${d.docno?`<span class="xp-no">${esc(d.docno)}</span>${(XA.me||{}).num?`<button type="button" class="btn sm ghost" data-ap="docno" data-id="${esc(d.id)}" title="번호 고치기">✏</button>`:""}`:""}<span class="xp-kind">${trip?apTK(d,1):"일반 경비"}</span>
      <span class="xp-st ${sc}">${esc(sl)}</span><span class="fl-sp"></span>
      <button type="button" class="btn sm ghost" data-xv="print">${xvSvg("print")} 인쇄</button></div>
    <div class="xp-titlebox">${open?`<input class="xp-title" data-f="title" value="${esc(d.title)}" maxlength="160" placeholder="${trip?"예: 부산 · 창원 고객사 기술 협의 출장":"예: 12월 팀 회의 식대"}" aria-label="제목">`:`<h2 class="xp-title">${esc(d.title||"(제목 없음)")}</h2>`}
      <div class="xp-who">${esc(d.owner_name)} · ${esc(xvTeamNm(d.team_id))}${trip&&ppl>1?` · ${ppl}명`:""}${d.submitted_at?` · 올림 ${xvDT(d.submitted_at)}`:""}${XV.saving?` · <span class="dim">저장 중…</span>`:""}</div></div>
    ${xvTrack(d)}
    ${xvPullBox(d)}
    ${back&&d.status==="back"?`<div class="xp-backnote" role="alert"><b>반려 · ${esc(back.name||"")} (${back.k==="acct"?"경영지원팀에서 돌려보냄":back.k==="check"?"경영지원팀":back.k==="final"?"대표이사":XP_K[back.k]||""})</b> ${xvDT(back.at)}<br>${esc(back.note||"")}</div>`:""}`;
  if(trip){const days=xvDays(d),legs=(dd.legs&&dd.legs.length)?dd.legs:[{from:dd.from||"",to:dd.to||"",place:dd.dest||"",cust:dd.cust||"",purpose:""}],W=dd.with||[],P=xvProjs(d),est=days.reduce((a,x)=>a+xvEstSum(x),0);
    // ① 출장 계획
    h+=`<details class="xp-sec xp-box xp-fold" data-fold="${esc(d.id)}:plan"${xvFO(d,"plan",planOpen)?" open":""}><summary><h3><span class="xp-n">1</span>${apTK(d)} 계획서${!planEdit&&d.phase!=="plan"&&(dd.hist||[]).some(x=>x.phase==="plan"&&x.act==="ok")?` <small class="dim">승인됨</small>`:""}</h3><span class="xp-fsum">${esc(xvPlanSum(d))}</span></summary>
      <div class="xp-form">
      <div class="xp-fr"><span class="xp-fl">구분</span><div class="xp-fc xp-tcat">${planEdit?`<div class="pj-seg" role="group" aria-label="출장 · 외근 구분">${AP_TCAT.map(([k,l])=>`<button type="button" data-xv="tcat" data-v="${k}" aria-pressed="${(d.cat||"")===k}" aria-selected="${(d.cat||"")===k}">${l}</button>`).join("")}</div><small class="dim">외근도 계획서를 미리 결재받아요 · 외근은 숙박 · 간식비 없음 · 해외 출장 · 외근은 전결 규정이 따로예요</small>`:`<b>${apTK(d,1)}</b>`}</div></div>
      <div class="xp-fr"><span class="xp-fl">방문 일정</span><div class="xp-fc">
      ${planEdit?`<div class="xp-legs"><div class="xp-leg head" aria-hidden="true"><span>기간</span><span>장소</span><span>방문처</span><span>이 방문의 목적</span><span></span></div>${legs.map((l,i)=>`<div class="xp-leg">${xvRangeBtn("leg-range",i,l)}<input data-lg="${i}|place" value="${esc(l.place||"")}" placeholder="예: 부산" aria-label="장소"><input data-lg="${i}|cust" value="${esc(l.cust||"")}" placeholder="예: STX엔진" aria-label="방문처"><input data-lg="${i}|purpose" value="${esc(l.purpose||"")}" placeholder="예: 콘솔 사양 협의" aria-label="목적">${legs.length>1?`<button type="button" class="xp-x" data-xv="leg-del" data-i="${i}" aria-label="이 일정 지우기">${xvSvg("x",14)}</button>`:"<span></span>"}</div>`).join("")}</div>
        <button type="button" class="btn sm" data-xv="leg-add">＋ 방문 일정 추가</button>`
      :`<table class="xp-tb"><thead><tr><th>기간</th><th>장소</th><th>방문처</th><th>목적</th></tr></thead><tbody>${legs.map(l=>`<tr><td class="mono">${esc(xvRangeTxt(l))}</td><td>${esc(l.place||"")}</td><td>${esc(l.cust||"")}</td><td>${esc(l.purpose||"")}</td></tr>`).join("")}</tbody></table>`}</div></div>
      <div class="xp-fr"><span class="xp-fl">동행<small>사내 ${W.length}명 · 규정 ${ppl}명</small></span><div class="xp-fc">${planEdit&&typeof peopleBox==="function"?peopleBox("with:"+d.id,W,{max:15,title:"동행",ph:"동행 이름으로 찾기 — ↑↓ 고르고 Enter"}):`<div class="xp-chips">${W.map((p,i)=>`<span class="xp-chip">${esc(p.name)}${planEdit?`<button type="button" data-xv="with-del" data-i="${i}" aria-label="${esc(p.name)} 빼기">✕</button>`:""}</span>`).join("")}${planEdit?`<button type="button" class="btn sm" data-xv="with-pick">🏢 조직도에서 고르기</button>`:W.length?"":`<span class="dim">없음</span>`}</div>`}
          ${planEdit?`<input class="xp-in" data-f="with_ext" value="${esc(dd.with_ext||"")}" placeholder="외부 동행 (선택, 예: 협력사 ○○○ 이사) — 인원 규정에는 넣지 않아요">`:dd.with_ext?`<small class="dim">외부: ${esc(dd.with_ext)}</small>`:""}</div></div>
      <div class="xp-fr"><span class="xp-fl">사업<small>여러 개 가능</small></span><div class="xp-fc"><div class="xp-chips">${P.map((p,i)=>`<span class="xp-chip">${esc(p.name)}${p.code?` <small>${esc(p.code)}</small>`:""}${planEdit?`<button type="button" data-xv="pj-del" data-i="${i}" aria-label="${esc(p.name)} 빼기">✕</button>`:""}</span>`).join("")}${!planEdit&&!P.length?`<span class="dim">없음</span>`:""}</div>
          ${planEdit?`<div class="xp-pjadd"><input class="xp-in" id="xpPjIn" list="xpProj" placeholder="사업 이름 · 관리번호 고르고 [추가]"><button type="button" class="btn sm" data-xv="pj-add">추가</button></div>${xvProjOpts()}`:""}</div></div>
      <div class="xp-fr"><span class="xp-fl">목적</span><div class="xp-fc">${planEdit?`<textarea class="xp-in" data-f="purpose" rows="2" placeholder="예: 다목적탐지레이더 콘솔 사양 협의 · 시제 일정 확인" aria-label="목적">${esc(dd.purpose||"")}</textarea>`:dd.purpose?`<p class="xp-purp">${esc(dd.purpose)}</p>`:`<span class="dim">—</span>`}</div></div>
      <div class="xp-fr"><span class="xp-fl">예상 경비<small>${ppl}명 기준</small></span><div class="xp-fc">
      <p class="xp-rulel">규정: 식비 한 끼 ${xvWon(R0.meal)}${d.cat==="out"?" · 외근은 숙박 · 간식비 없음":`${days.length>1?` · 간식비 하루 ${xvWon(R0.snack)}`:""} · 숙박 1박 ${xvWon(R0.stay)}`} · 교통 제한 없음(대중교통 권장)</p>
      ${days.length?`<div class="xp-days2"><div class="xp-dr2 head"><span>일자</span><span>끼니</span>${XV_CAT.map(([,l])=>`<span class="n">${l}</span>`).join("")}<span class="n">합계</span></div>
        ${days.map((x,i)=>{const lim=xvLim(d,days,i),E=x.est||{};return `<div class="xp-dr2"><span class="xp-dd"><b>${i+1}일차</b> ${esc(xvD(x.d))}</span>
          <span>${planEdit?`<select data-dm="${i}" aria-label="${i+1}일차 끼니">${[0,1,2,3].map(n=>`<option${(+x.meals||0)===n?" selected":""}>${n}</option>`).join("")}</select>`:`${+x.meals||0}끼`}</span>
          ${XV_CAT.map(([k,l])=>{const v=+E[k]||0,over=(k==="meal"&&v>lim.meal)||(k==="stay"&&v>lim.stay);return `<span class="n${over?" over":""}" data-lab="${l}">${planEdit?`<input inputmode="numeric" data-de="${i}|${k}" value="${xvNum0(v)}" placeholder="0" aria-label="${i+1}일차 ${l}">`:xvNum0(v)||"-"}${k==="meal"||k==="stay"?`<small class="dim">한도 ${xvNum0(k==="meal"?lim.meal:lim.stay)||"0"}</small>`:""}</span>`}).join("")}
          <span class="n b">${xvNum0(xvEstSum(x))||"0"}</span></div>`}).join("")}
        <div class="xp-dr2 foot"><span>합계</span><span></span>${XV_CAT.map(([k])=>`<span class="n">${xvNum0(days.reduce((a,x)=>a+(+((x.est||{})[k])||0),0))||"0"}</span>`).join("")}<span class="n b">${xvWon(est)}</span></div></div>
        ${planEdit?`<button type="button" class="btn sm ghost" data-xv="rule-fill">규정대로 식비 · 숙박 채우기</button>`:""}`:`<div class="xp-none">방문 일정의 기간을 고르면 일자별 칸이 생겨요</div>`}
      </div></div>
      </div>
    </details>`;
    // ② 출장 보고 — 계획 일정을 이어받은 '실제 일정' + 일자별 한 일 (영수증은 ③ 에서 한꺼번에)
    if(showRep){const rp=dd.report||{},A=xvActLegs(d),rdays=xvRDays(d),dif=xvActDiff(d),R=xvRcOf(d.id),over=xvOver(d);
      h+=`<details class="xp-sec xp-box xp-fold" data-fold="${esc(d.id)}:rep"${xvFO(d,"rep",repOpen)?" open":""}><summary><h3><span class="xp-n">2</span>${apTK(d)} 보고서 <span class="xp-repst ${rep?"ok":""}">${rep?`✓ 작성 완료 · ${esc(repBy.name||"")} ${esc(xvD(repBy.at))}`:xvRDays(d).some(x=>x.text)||rp.result?"작성 중":"미작성"}</span>${dif.n?` <small class="ap-custom-t">계획과 다름 ${dif.n}건</small>`:""}</h3><span class="xp-fsum">${rep?esc("종합 결과: "+String(rp.result||"").slice(0,60)):""}</span></summary>
        <div class="xp-form"><div class="xp-fr"><span class="xp-fl">실제 일정<small>계획서 일정이 그대로 내려와요</small></span><div class="xp-fc">
        ${repEdit?`<div class="xp-legs"><div class="xp-leg head" aria-hidden="true"><span>기간</span><span>장소</span><span>방문처</span><span></span><span></span></div>${A.map((l,i)=>{const b=dif.rows[i];return `<div class="xp-leg${l.cancel?" cancel":""}">${xvRangeBtn("al-range",i,l,l.cancel)}<input data-al="${i}|place" value="${esc(l.place||"")}" placeholder="장소" aria-label="장소"${l.cancel?" disabled":""}><input data-al="${i}|cust" value="${esc(l.cust||"")}" placeholder="방문처" aria-label="방문처"${l.cancel?" disabled":""}>
            <span class="xp-albadge">${b.map(t=>`<i>${t}</i>`).join("")}</span>${l.src?`<button type="button" class="btn sm ghost" data-xv="al-cancel" data-i="${i}">${l.cancel?"되살리기":"취소"}</button>`:`<button type="button" class="xp-x" data-xv="al-del" data-i="${i}" aria-label="이 일정 지우기">${xvSvg("x",14)}</button>`}</div>`}).join("")}</div>
          <button type="button" class="btn sm" data-xv="al-add">＋ 일정 추가</button>`
        :`<table class="xp-tb"><thead><tr><th>기간</th><th>장소</th><th>방문처</th><th></th></tr></thead><tbody>${A.map((l,i)=>`<tr class="${l.cancel?"cancel":""}"><td class="mono">${esc(xvRangeTxt(l))}</td><td>${esc(l.place||"")}</td><td>${esc(l.cust||"")}</td><td><span class="xp-albadge">${dif.rows[i].map(t=>`<i>${t}</i>`).join("")}</span></td></tr>`).join("")}</tbody></table>`}
        </div></div>
        <div class="xp-fr"><span class="xp-fl">일자별 보고<small>숫자 = 실제 / 예상</small></span><div class="xp-fc">
        ${over.length?`<div class="xp-overnote" role="note">규정 초과 · ${over.map(esc).join(" · ")}<br><small>사유는 해당 영수증 '사용 목적'에 적어 주세요.</small></div>`:""}
        ${rdays.map((x,i)=>{const lim=xvLim(d,rdays,i),AC=xvDayAct(R,x.d),E=x.est||{},lg=A.filter(l=>!l.cancel&&l.from&&x.d>=l.from&&x.d<=(l.to||l.from)),pur=[...new Set(lg.map(l=>l.purpose).filter(Boolean))].join(" · ")||dd.purpose||"";
          return `<div class="xp-dayc"><div class="xp-dch"><b>${i+1}일차</b> <span>${esc(xvD(x.d))}</span><span>${esc(lg.map(l=>[l.place,l.cust].filter(Boolean).join(" ")).join(" · "))}</span><span class="fl-sp"></span>${xvIcBtn(d,"day",x.d)}<span class="xp-cmp">${XV_CAT.map(([k,l])=>{const a=AC[k],e=+E[k]||0,ov=(k==="meal"&&a>lim.meal)||(k==="stay"&&a>lim.stay);return a||e?`<i class="${ov?"ov":""}">${l} ${xvNum0(a)||0}<small>/${xvNum0(e)||0}</small></i>`:""}).join("")}</span></div>
          ${pur?`<p class="xp-plan-h">계획: ${esc(pur)}</p>`:""}
          ${repEdit?`<div class="xp-dcf"><input data-drd="${x.d}|place" value="${esc(x.place||"")}" placeholder="만난 분 (예: STX엔진 ○○ 부장)" aria-label="${i+1}일차 만난 분"><textarea data-drd="${x.d}|text" rows="2" placeholder="한 일 · 협의 내용 · 결과" aria-label="${i+1}일차 내용">${esc(x.text||"")}</textarea></div>`
            :`<div class="xp-dcv">${x.place?`<b>${esc(x.place)}</b>`:""}<div class="pre">${esc(x.text||"")||'<span class="dim">내용 없음</span>'}</div></div>`}
          ${XV.ic==="day:"+x.d?apItemThread(d,{kind:"day",id:x.d,label:`${i+1}일차 ${xvD(x.d)}`}):""}</div>`}).join("")}
        ${repEdit?`<div class="xp-rcacts"><button type="button" class="btn sm ghost" data-xv="rd-weekly" title="출장 기간에 rhy:se 주간 업무에 쓴 내용을 일자 칸에 넣어요">↺ 주간 업무에서 가져오기</button></div>`:""}
        </div></div>
        <div class="xp-fr"><span class="xp-fl">종합 결과${repEdit?"<small>꼭 적어 주세요</small>":""}</span><div class="xp-fc">${repEdit?`<textarea class="xp-in" data-rf="result" rows="3" placeholder="예: 콘솔 사양 3건 확정 · 시제 납기 2027.03 합의" aria-label="종합 결과">${esc(rp.result||"")}</textarea>`:`<div class="pre">${esc(rp.result||"-")}</div>`}</div></div>
        <div class="xp-fr"><span class="xp-fl">후속 조치</span><div class="xp-fc">${repEdit?`<textarea class="xp-in" data-rf="follow" rows="2" placeholder="예: 수정 견적 12/26까지 제출 (김용진)" aria-label="후속 조치">${esc(rp.follow||"")}</textarea>`:`<div class="pre">${esc(rp.follow||"-")}</div>`}</div></div>
        </div>
        ${repEdit?`<div class="xp-repfoot"><p class="hint">보고서는 결재하지 않아요. 다 쓰면 <b>작성 완료</b>를 눌러 주세요 — 그래야 경비 정산으로 넘어가요. 계획서를 결재한 분들이 보고 코멘트를 남길 수 있어요.</p><button type="button" class="btn primary" data-xv="rep-done">✓ 보고서 작성 완료</button></div>`
          :rep&&mine&&settleOpen?`<div class="xp-repfoot"><p class="hint">정산을 올리기 전까지는 완료를 취소하고 다시 고칠 수 있어요.</p><button type="button" class="btn ghost sm" data-xv="rep-undo">완료 취소</button></div>`
          :!mine&&!rep?`<p class="hint xp-repfoot">보고서는 결재하지 않아요. 작성 완료를 요청하거나 의견이 있으면 아래 코멘트에 남겨 주세요 — 작성자에게 알림이 가요.</p>`:""}
      </details>`;
      if(rep)h+=o.embed?"":(rcEdit?xvRcSection(d,{n:3,edit:rcEdit,acct:o.acct,est}):`<section class="xp-sec xp-box"><h3><span class="xp-n">3</span>경비 정산 · 지출 내역 <em>${xvRcOf(d.id).length}장 · ${xvWon(xvSum(xvRcOf(d.id)))}</em></h3>${xvRcTable(d,{acct:o.acct})}</section>`)}}
  else{if(open)h+=`<section class="xp-sec xp-box"><div class="xp-grid"><label class="xp-f wide"><span>사업 (선택)</span><input data-f="proj_name" list="xpProj" value="${esc(d.proj_name||"")}" placeholder="사업 이름 · 관리번호 — 영수증마다 따로 고를 수도 있어요"></label></div>${xvProjOpts()}</section>`;
    h+=o.embed?"":(settleOpen?xvRcSection(d,{n:1,edit:settleOpen,acct:o.acct}):`<section class="xp-sec xp-box"><h3><span class="xp-n">1</span>지출 내역 <em>${xvRcOf(d.id).length}장 · ${xvWon(xvSum(xvRcOf(d.id)))}</em></h3>${xvRcTable(d,{acct:o.acct})}</section>`)}
  h+=apLineHtml(d,{foldKey:trip&&!planOpen&&d.status==="go"&&!xvRep(d)?d.id+":line":"",foldOpen:XV.fold[d.id+":line"],hint:trip?`올리면 전결 규정대로 결재해요 — ${apPlanText("trip_plan",+dd.budget||0)}`:`올리면 전결 규정대로 결재해요 — ${apPlanText("expense",xvSum(xvRcOf(d.id)))}`})+apCmtHtml(d,xvRefs(d));
  if(o.embed)return h;
  const btn=[];
  if(mine&&open){if(planEdit)btn.push(`<button type="button" class="btn primary" data-xv="submit">계획서 결재 올리기</button>`);
    else if(rcEdit)btn.push(`<button type="button" class="btn primary" data-xv="submit">${trip?"경비 정산 결재 올리기":"경비 정산 결재 올리기"}</button>`);
    if(d.status==="draft"||(d.status==="back"&&!(dd.hist||[]).some(x=>x.phase==="plan"&&x.act==="ok")))btn.push(`<button type="button" class="btn ghost danger" data-xv="del">지우기</button>`)}
  btn.push(...apTurnBtns(d));
  if(btn.length)h+=`<div class="xp-foot">${btn.join("")}</div>`;
  return h}
// 접기 (보고서 쓸 땐 계획서 · 결재선, 정산할 땐 보고서까지 접고 지금 쓸 것만) — 펼친 건 각자 화면에서 기억
function xvFO(d,k,def){const v=XV.fold[d.id+":"+k];return v==null?def:v}
function xvPlanSum(d){const dd=d.data||{},L=xvPlanLegs(d).filter(l=>l.from),est=xvDays(d).reduce((a,x)=>a+xvEstSum(x),0);
  return [dd.from?xvD(dd.from)+(dd.to&&dd.to!==dd.from?" ~ "+xvD(dd.to):""):"",[...new Set(L.map(l=>[l.place,l.cust].filter(Boolean).join(" ")))].join(" · "),"예상 "+xvWon(est),"펼쳐 보기"].filter(Boolean).join(" · ")}
// ---------- 보고서 '실제 일정': 계획 방문 일정을 이어받음 (data.act — 처음 고칠 때 저장), 추가 · 취소 · 바뀜 표시 ----------
function xvPlanLegs(d){const dd=d.data||{};return (dd.legs&&dd.legs.length)?dd.legs:[{from:dd.from||"",to:dd.to||"",place:dd.dest||"",cust:dd.cust||"",purpose:""}]}
function xvActLegs(d){const dd=d.data||{};if(Array.isArray(dd.act)&&dd.act.length)return dd.act;return xvPlanLegs(d).map((l,i)=>({src:"p"+i,from:l.from||"",to:l.to||l.from||"",place:l.place||"",cust:l.cust||"",purpose:l.purpose||"",cancel:false}))}
function xvActDiff(d){const P=xvPlanLegs(d),A=xvActLegs(d);let n=0;const rows=A.map(l=>{const b=[];if(!l.src)b.push("계획에 없음");else if(l.cancel)b.push("취소");else{const p=P[+String(l.src).slice(1)]||{};if((p.from||"")!==(l.from||"")||(p.to||p.from||"")!==(l.to||l.from||""))b.push("날짜 바뀜");if((p.place||"")!==(l.place||"")||(p.cust||"")!==(l.cust||""))b.push("방문처 바뀜")}if(b.length)n++;return b});return {n,rows}}
// 보고서 일자 = 실제 일정(취소 뺀)의 날짜. 예상 경비 · 끼니는 계획 일자에서, 보고 내용은 날짜로 이어 붙임
function xvRDays(d){const dd=d.data||{},A=xvActLegs(d).filter(l=>!l.cancel&&l.from),S=new Set();A.forEach(l=>xvDList(l.from,l.to||l.from).forEach(x=>S.add(x)));
  const L=[...S].sort(),old=new Map((dd.days||[]).map(x=>[x.d,x])),pd=new Map(xvDays(d).map(x=>[x.d,x])),n=L.length;
  return L.map((dt,i)=>{const o=old.get(dt)||{},p=pd.get(dt)||{},def=n===1?2:i===0||i===n-1?2:3;return {d:dt,est:p.est||{},meals:p.meals!=null?p.meals:def,place:o.place||"",text:o.text||""}})}
function xvDayPatchD(d,dt,fn){xvDocPatch(d,x=>{const L=((x.data||{}).days||[]).map(y=>Object.assign({},y));let r=L.find(y=>y.d===dt);if(!r){r={d:dt,est:{}};L.push(r)}fn(r);x.data=Object.assign({},x.data,{days:L})})}
function xvActPatch(d,fn){xvDocPatch(d,x=>{const A=xvActLegs(x).map(l=>Object.assign({},l));fn(A);x.data=Object.assign({},x.data,{act:A})})}
// ---------- ③ 영수증 · 지출: 한곳에서 여러 장 첨부 → AI 읽기 → 일자별 자동 분류, 확인 필요는 위로 ----------
function xvRcNeed(d,r,dset){return !r.day||!(+r.amount>0)||!r.account||(dset&&!dset.has(r.day))}
function xvRcSection(d,o){const R=xvRcOf(d.id),trip=d.type==="trip",days=trip?xvRDays(d):[],dset=trip?new Set(days.map(x=>x.d)):null,tot=xvSum(R);
  const need=R.filter(r=>xvRcNeed(d,r,dset)),ok=R.filter(r=>!need.includes(r)),P=xvProjs(d);
  const byAcc={},byPj={};R.forEach(r=>{const k=r.account||"(계정 없음)";byAcc[k]=(byAcc[k]||0)+(+r.amount||0);const j=r.proj_name||"공통";byPj[j]=(byPj[j]||0)+(+r.amount||0)});
  const groups=trip?days.map((x,i)=>[`${i+1}일차 · ${xvD(x.d)}`,ok.filter(r=>r.day===x.d)]).filter(g=>g[1].length):[...new Set(ok.map(r=>r.day))].sort().map(dt=>[xvD(dt),ok.filter(r=>r.day===dt)]);
  const pg=XV.prog&&XV.prog.doc===d.id?XV.prog:null;
  return `<section class="xp-sec xp-box"><h3><span class="xp-n">${o.n}</span>영수증 · 지출 <em>${R.length}장 · ${xvWon(tot)}</em>${trip&&o.est!=null?` <small class="dim">예상 ${xvWon(o.est)} 대비 ${tot>o.est?"+":""}${xvWon(tot-o.est)}</small>`:""}</h3>
    ${o.edit?`<p class="hint">사진첩에서 영수증을 <b>여러 장 한 번에</b> 고르세요. AI 가 날짜 · 가맹점 · 금액 · 구분을 읽어 ${trip?"일자별로 자동으로 나눠요":"채워요"}. 종이 원본은 경영지원팀에 따로 내 주세요.</p>
      <div class="xp-rcacts"><button type="button" class="btn primary" data-xv="attach" data-doc="${esc(d.id)}"${pg?" disabled":""}>${xvSvg("cam")} 영수증 첨부 · AI 읽기</button><button type="button" class="btn" data-xv="attach" data-noai="1" data-doc="${esc(d.id)}"${pg?" disabled":""} title="AI 가 잘 못 읽을 때 — 사진 · PDF 만 넣고 날짜 · 금액은 나중에(PC 등에서) 직접 적어요">${xvSvg("cam")} 사진만 첨부</button><button type="button" class="btn" data-xv="rc-new" data-doc="${esc(d.id)}">${xvSvg("plus")} 직접 입력</button>${xvLoose().length?`<button type="button" class="btn ghost" data-xv="rc-pull" data-doc="${esc(d.id)}">정리 안 한 영수증 넣기 (${xvLoose().length})</button>`:""}<small class="dim xp-rcfmt">사진(JPG · PNG) · PDF 모두 돼요 — PDF 는 원본을 그대로 보관하고 첫 쪽을 그림으로 보여 줘요</small></div>`:""}
    ${pg?`<div class="xp-prog" aria-live="polite"><svg viewBox="0 0 150 40" aria-hidden="true"><path pathLength="1" d="M4 22 H44 L54 6 L68 36 L80 14 L88 22 H146"/></svg><b>AI 가 영수증을 읽는 중… ${pg.done} / ${pg.total}</b><i style="width:${Math.round(pg.done/Math.max(1,pg.total)*100)}%"></i></div>`:""}
    ${need.length?`<div class="xp-need"><h4>확인 필요 <em>${need.length}</em> <small class="dim">날짜 · 금액 · 계정이 비었거나 ${trip?"출장 기간 밖이에요":"날짜가 없어요"} — 눌러서 고치세요</small></h4>${xvRcList(need,{edit:o.edit,acct:o.acct,doc:d})}</div>`:""}
    ${groups.map(([t,L])=>`<div class="xp-rcg"><h4>${esc(t)} <small class="dim">${L.length}장 · ${xvWon(xvSum(L))}</small></h4>${xvRcList(L,{edit:o.edit,acct:o.acct,doc:d})}</div>`).join("")}
    ${!R.length?`<div class="xp-none">${o.edit?"영수증을 첨부해 주세요":"영수증이 없어요"}</div>`:""}
    ${R.length?`<div class="xp-acc"><b class="dim">계정</b>${Object.entries(byAcc).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<span>${esc(k)} <b>${xvWon(v)}</b></span>`).join("")}</div>${P.length>1||Object.keys(byPj).length>1?`<div class="xp-acc"><b class="dim">사업</b>${Object.entries(byPj).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<span>${esc(k)} <b>${xvWon(v)}</b></span>`).join("")}${byPj["공통"]&&P.length>1?`<small class="dim">공통은 분석에서 사업 ${P.length}개로 똑같이 나눠요</small>`:""}</div>`:""}`:""}
  </section>`}
// ---------- 🧾 전표 문서 (경영지원팀 · 한 건에 한 장): 전표 번호 + 원본(읽기 · 계정 고치기) + 3단 결재 ----------
function xvVoucherHtml(v){const s=apSrcOf(v);if(!s)return `<div class="mp-empty">원본 문서를 볼 수 없어요</div>`;
  const can=apMine(v)&&["draft","back"].includes(v.status),[sl,sc]=apStat(v),vd=v.data||{},back=((vd.hist||[]).filter(h=>h.act==="back").pop());
  let h=`<div class="xp-dochead">${v.docno?`<span class="xp-no">${esc(v.docno)}</span>${(XA.me||{}).num?`<button type="button" class="btn sm ghost" data-ap="docno" data-id="${esc(v.id)}" title="번호 고치기">✏</button>`:""}`:""}<span class="xp-kind">🧾 전표 처리</span><span class="xp-st ${sc}">${esc(sl)}</span><span class="fl-sp"></span><button type="button" class="btn sm ghost" data-xv="print">${xvSvg("print")} 인쇄</button></div>
    <div class="xp-titlebox"><h2 class="xp-title">${esc(s.title||"")}</h2><div class="xp-who">담당 ${esc(v.owner_name)} · 원본 ${esc(s.owner_name)} (${esc(xvTeamNm(s.team_id))}) · ${esc(apKind(s))} · <b>${xvWon(s.amount)}</b>${XV.saving?` · <span class="dim">저장 중…</span>`:""}</div></div>
    ${back&&v.status==="back"?`<div class="xp-backnote" role="alert"><b>반려 · ${esc(back.name||"")}</b> ${xvDT(back.at)}<br>${esc(back.note||"")}</div>`:""}
    <section class="xp-sec xp-box"><h3>전표</h3><div class="xp-grid"><label class="xp-f"><span>전표 번호</span>${can?`<input data-vno="${esc(v.id)}" maxlength="40" value="${esc(vd.no||"")}" placeholder="예: 2026-1220-03">`:`<b style="padding:8px 0">${esc(vd.no||"-")}</b>`}</label>
      <div class="xp-f wide"><span>검토</span><p class="hint" style="margin:6px 0 0">${can?"아래 원본의 영수증 사진 · 계정과목 · 원본 제출을 확인하고, 묻고 싶은 건 영수증 · 일자 💬 에 남기세요. 고칠 게 많으면 부서로 돌려보내세요.":"전표 결재가 진행 중이에요."}</p></div></div></section>
    <section class="xp-sec xp-box"><h3>지출 내역 <em>${xvRcOf(s.id).length}장 · ${xvWon(xvSum(xvRcOf(s.id)))}</em></h3><p class="hint">줄을 누르면 영수증 사진이 열려요.${can?" 계정과목 · 원본 제출은 표에서 바로 고쳐요.":""}</p>${xvRcTable(s,{acct:can})}</section>
    ${apLineHtml(v,{hint:`올리면 전결 규정대로 결재해요 — ${apPlanText("voucher",v.amount)}`})}
    <div class="xp-embed"><h3 class="xp-embed-h">원본 · ${esc(apKind(s))} <a href="#" data-xv="doc" data-id="${esc(s.id)}">원본만 보기</a></h3>${xvDocHtml(s,{embed:true,acct:can})}</div>`;
  const B=[];if(can)B.push(`<button type="button" class="btn ghost danger" data-ap="return" data-id="${esc(s.id)}">부서로 돌려보내기</button><button type="button" class="btn primary" data-xv="vsubmit" data-id="${esc(v.id)}">전표 결재 올리기</button>`);
  B.push(...apTurnBtns(v));if(B.length)h+=`<div class="xp-foot">${B.join("")}</div>`;return h}
// → rhy:se: 출장 계획이 승인되면 쓴 사람 · 사내 동행이 각자 일정을 가져감 (한 번)
function xvPullBox(d){const f=apPullable(d);if(!f)return "";const it=apPulledItem(d);
  if(it)return `<div class="ap-pull done">✓ rhy:se <span>출장 일정을 내 주간 업무로 가져왔어요</span><span class="fl-sp"></span><small class="dim">${esc(String(f.start).slice(5))} ~ ${esc(String(f.due).slice(5))}</small></div>`;
  return `<div class="ap-pull"><span>📅 <b>출장 일정</b> ${esc(String(f.start).slice(5).replace("-","/"))} ~ ${esc(String(f.due).slice(5).replace("-","/"))}${f.customer?" · "+esc(f.customer):""} — 내 주간 업무로 가져오세요</span><span class="fl-sp"></span><button type="button" class="btn primary sm" data-appull="${esc(d.id)}">→ rhy:se 가져오기</button></div>`}
// 코멘트 꼬리표: 영수증 · 일자
function xvRefs(d){if(!d)return [];const R=xvRcOf(d.id),out=R.map((r,i)=>({kind:"rcpt",id:r.id,label:`영수증 ${i+1} · ${r.merchant||"가맹점 없음"} ${xvWon(r.amount)}`}));
  if(d.type==="trip")xvDays(d).forEach((x,i)=>out.push({kind:"day",id:x.d,label:`${i+1}일차 ${xvD(x.d)}`}));return out}
window.apRefsFor=d=>apIsExp(d)?xvRefs(d):[];
AP_HOOK.trip=AP_HOOK.expense={okHtml:d=>{const fl=xvRcOf(d.id).filter(r=>xvFlags()(r).length),ov=d.type==="trip"&&xvAfterPlan(d)?xvOver(d):[];
  return `${fl.length?`<br><span class="xp-warnl">살펴볼 영수증 ${fl.length}장 (접대비 · 개인카드 · 사진 없음 등)</span>`:""}${ov.length?`<br><span class="xp-warnl">규정 초과: ${ov.map(esc).join(" · ")}</span>`:""}`}};
// 영수증 목록
function xvRcList(L,o){o=o||{};const flags=xvFlags();
  return `<div class="xp-rcs">${L.map(r=>{const fl=flags(r);return `<div class="xp-rc${o.edit||o.loose||String(r.owner_email).toLowerCase()===xpEm()?" can":""}" data-xv="rc" data-id="${esc(r.id)}" tabindex="0">
    <span class="xp-th${r.img?"":" none"}" data-img="${esc(r.img||"")}" aria-hidden="true">${r.img?"":xvSvg("cam",18)}</span>
    <span class="xp-rm"><b>${esc(r.merchant||"(가맹점 없음)")}</b><small>${esc(xvD(r.day))}${o.doc&&o.doc.type==="trip"?` · ${xvCatLbl(r)}`:""} · ${esc(r.account||"계정 없음")} · ${XV_PAY[r.pay]||""}${r.card4?" "+esc(r.card4):""}${r.purpose?" · "+esc(r.purpose):""}${r.proj_name&&(!o.doc||r.proj_name!==o.doc.proj_name||xvProjs(o.doc).length>1)?" · "+esc(r.proj_name):""}</small>
      ${fl.length||r.paper||r.acct_note?`<span class="xp-flags">${fl.map(f=>`<i class="fl-w">${esc(f)}</i>`).join("")}${r.paper?`<i class="fl-ok">원본 제출</i>`:""}${r.acct_note?`<i>경영지원: ${esc(r.acct_note)}</i>`:""}</span>`:""}</span>
    ${o.acct?`<span class="xp-racct" data-stop="1"><select data-xvacc="${esc(r.id)}" aria-label="계정과목">${xvAccts().map(a=>`<option${a.name===r.account?" selected":""}>${esc(a.name)}</option>`).join("")}${r.account&&!xvAccts().some(a=>a.name===r.account)?`<option selected>${esc(r.account)}</option>`:""}</select><label class="coev"><input type="checkbox" data-xvpaper="${esc(r.id)}"${r.paper?" checked":""}> 원본</label></span>`:""}
    ${o.doc?xvIcBtn(o.doc,"rcpt",r.id):""}<b class="xp-amt">${xvWon(r.amount)}</b></div>${o.doc&&XV.ic==="rcpt:"+r.id?apItemThread(o.doc,{kind:"rcpt",id:r.id,label:`영수증 · ${r.merchant||""} ${xvWon(r.amount)}`}):""}`}).join("")}</div>`}
// 경비 정산 지출 내역 표 (경영지원팀 · 결재자가 비용을 한눈에 — 12/21 사용자). o.acct = 계정 · 원본 고치기
function xvRcTable(d,o){o=o||{};const R=xvRcOf(d.id).slice().sort((a,b)=>String(a.day||"").localeCompare(String(b.day||""))||String(a.id).localeCompare(String(b.id))),trip=d.type==="trip",flags=xvFlags(),N=v=>(+v||0).toLocaleString("ko-KR");
  if(!R.length)return `<div class="xp-none">영수증이 없어요</div>`;
  const tot=xvSum(R),vat=R.reduce((a,r)=>a+(+r.vat||0),0),paper=R.filter(r=>r.paper).length;
  const by=(f)=>{const m={};R.forEach(r=>{const k=f(r)||"(없음)";m[k]=(m[k]||0)+(+r.amount||0)});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  const days=trip?xvDays(d):[],est=trip?days.reduce((a,x)=>a+xvEstSum(x),0):0,estC=k=>days.reduce((a,x)=>a+(+((x.est||{})[k])||0),0),over=trip?xvOver(d):[];
  return `<div class="xp-sumrow"><div><small>합계</small><b>${xvWon(tot)}</b></div><div><small>공급가액</small><b>${xvWon(tot-vat)}</b></div><div><small>부가세</small><b>${xvWon(vat)}</b></div><div><small>영수증</small><b>${R.length}장</b></div><div class="${paper<R.length?"warn":""}"><small>원본 제출</small><b>${paper} / ${R.length}</b></div>${trip?`<div><small>예상 대비</small><b class="${tot>est?"warn":""}">${tot>est?"+":""}${xvWon(tot-est)}</b></div>`:""}</div>
    ${over.length?`<div class="xp-overnote" role="note">규정 초과 · ${over.map(esc).join(" · ")}</div>`:""}
    <div class="xp-tblwrap"><table class="xp-rtb"><thead><tr><th>No</th><th>날짜</th><th>구분</th><th>가맹점</th><th>계정과목</th><th>전표 적요</th><th>사용 목적 · 참석자</th><th>사업</th><th>결제</th><th class="n">공급가액</th><th class="n">부가세</th><th class="n">합계</th><th>원본</th><th></th></tr></thead>
    <tbody>${R.map((r,i)=>{const fl=flags(r);return `<tr class="${fl.length?"fl":""}" data-xv="rc" data-id="${esc(r.id)}" tabindex="0"><td>${i+1}</td><td class="m">${esc(xvD(r.day))}</td><td>${xvCatLbl(r)||`<span class="dim">-</span>`}</td><td><b>${esc(r.merchant||"-")}</b>${fl.length?`<span class="xp-flags">${fl.map(f=>`<i class="fl-w">${esc(f)}</i>`).join("")}</span>`:""}</td>
      <td data-stop="1">${o.acct?`<select data-xvacc="${esc(r.id)}" aria-label="계정과목">${xvAccts().map(a=>`<option${a.name===r.account?" selected":""}>${esc(a.name)}</option>`).join("")}${r.account&&!xvAccts().some(a=>a.name===r.account)?`<option selected>${esc(r.account)}</option>`:""}</select>`:esc(r.account||"-")}${xvAccCode(r).code?`<small class="xp-acode">${esc(xvAccCode(r).code)}${xvAccCode(r).pan?" 판":""}</small>`:r.account?`<small class="xp-acode bad">코드 없음</small>`:""}</td>
      <td data-stop="1" class="w">${o.acct?`<input class="xp-memo" data-xvmemo="${esc(r.id)}" value="${esc((r.extra||{}).memo||"")}" placeholder="${esc(xvMemo(Object.assign({},r,{extra:Object.assign({},r.extra,{memo:""})}),d))}" aria-label="전표 적요">`:esc(xvMemo(r,d))}</td>
      <td class="w">${esc(r.purpose||"")}${r.attendees?`<small class="dim"> (${esc(r.attendees)})</small>`:""}</td><td class="w">${esc(r.proj_name||"")}</td><td>${XV_PAY[r.pay]||""}${r.card4?` <small class="dim">${esc(r.card4)}</small>`:""}</td>
      <td class="n">${N((+r.amount||0)-(+r.vat||0))}</td><td class="n">${N(r.vat)}</td><td class="n b">${N(r.amount)}</td>
      <td data-stop="1">${o.acct?`<input type="checkbox" data-xvpaper="${esc(r.id)}"${r.paper?" checked":""} aria-label="원본 제출">`:r.paper?"✓":`<span class="dim">-</span>`}</td><td data-stop="1">${xvIcBtn(d,"rcpt",r.id)}</td></tr>${XV.ic==="rcpt:"+r.id?`<tr class="xp-ictr"><td colspan="14">${apItemThread(d,{kind:"rcpt",id:r.id,label:`영수증 · ${r.merchant||""} ${xvWon(r.amount)}`})}</td></tr>`:""}`}).join("")}</tbody>
    <tfoot><tr><th colspan="9">합계</th><th class="n">${N(tot-vat)}</th><th class="n">${N(vat)}</th><th class="n">${N(tot)}</th><th>${paper}/${R.length}</th><th></th></tr></tfoot></table></div>
    <div class="xp-subs"><div><h4>계정과목별</h4><table class="xp-mtb">${by(r=>r.account).map(([k,v])=>`<tr><td>${esc(k)}${xvAccCodeN(k)?` <small class="dim">${esc(xvAccCodeN(k))}</small>`:""}</td><td class="n">${N(v)}</td></tr>`).join("")}</table></div>
      ${trip?`<div><h4>구분별 (실제 / 예상)</h4><table class="xp-mtb">${XV_CAT.map(([k,l])=>{const a=R.filter(r=>xvCatOf(r)===k).reduce((x,r)=>x+(+r.amount||0),0),e=estC(k);return a||e?`<tr><td>${l}</td><td class="n${a>e&&e?" warn":""}">${N(a)} <small class="dim">/ ${N(e)}</small></td></tr>`:""}).join("")}</table></div>`:""}
      ${by(r=>r.proj_name||"공통").length>1?`<div><h4>사업별</h4><table class="xp-mtb">${by(r=>r.proj_name||"공통").map(([k,v])=>`<tr><td>${esc(k)}</td><td class="n">${N(v)}</td></tr>`).join("")}</table></div>`:""}
      <div><h4>결제별</h4><table class="xp-mtb">${by(r=>XV_PAY[r.pay]||"").map(([k,v])=>`<tr><td>${esc(k)}</td><td class="n">${N(v)}</td></tr>`).join("")}</table></div></div>`}
// 항목 코멘트 단추: 💬 n — 쓴 사람이 아닌 사람이 마지막에 단 말이 있으면 쓴 사람에게 강조
function xvIcBtn(d,kind,id){const M=apItemN(d,kind,id),last=M[M.length-1],ask=last&&xpMine(d)&&String(last.by_email).toLowerCase()!==xpEm();
  return `<button type="button" class="ap-icb${M.length?" has":""}${ask?" ask":""}${XV.ic===kind+":"+id?" on":""}" data-xv="ic" data-k="${kind}" data-i="${esc(id)}" data-stop="1" title="${kind==="rcpt"?"이 영수증":"이 일자"}에 코멘트">💬${M.length?" "+M.length:""}</button>`}
// 예외 표시 (대표이사가 보는 것)
function xvFlags(){const C=XP.conf||{},fa=C.flag_accounts||["접대비"],lim=+C.flag_amount||0;
  return r=>{const o=[];if(fa.includes(r.account))o.push(r.account);if(lim&&(+r.amount||0)>=lim)o.push(xvWon(lim)+" 이상");if(r.pay&&r.pay!=="corp")o.push(XV_PAY[r.pay]+" 정산");if(!r.img)o.push("사진 없음");return o}}
function xvProjOpts(){const S=new Set(),O=[];const add=(n,c)=>{n=String(n||"").trim();if(!n||S.has(n))return;S.add(n);O.push([n,c||""])};
  try{if(typeof SM!=="undefined"&&SM.data)(SM.data.opps||[]).filter(o=>!["lost","stop"].includes(o.stage)).forEach(o=>add(o.name,(o.data||{}).no))}catch(_){}
  try{if(typeof PJ!=="undefined")(PJ.list||[]).forEach(p=>add(p.name,(p.data||{}).code))}catch(_){}
  xvDocs().forEach(d=>add(d.proj_name,d.proj_code));(XP.rcpts||[]).forEach(r=>add(r.proj_name,r.proj_code));
  return `<datalist id="xpProj">${O.slice(0,200).map(([n,c])=>`<option value="${esc(n)}">${esc(c)}</option>`).join("")}</datalist>`}
function xvProjCode(name){name=String(name||"").trim();if(!name)return "";try{if(typeof SM!=="undefined"&&SM.data){const o=(SM.data.opps||[]).find(x=>x.name===name);if(o&&o.data&&o.data.no)return o.data.no}}catch(_){}
  try{if(typeof PJ!=="undefined"){const p=(PJ.list||[]).find(x=>x.name===name);if(p&&p.data&&p.data.code)return p.data.code}}catch(_){}
  const d=xvDocs().find(x=>x.proj_name===name&&x.proj_code);return d?d.proj_code:""}
// 사진 미리보기 (서명 주소는 30분)
async function xvThumbs(){const L=[...document.querySelectorAll("#expPage [data-img]")].filter(e=>e.dataset.img&&!e.style.backgroundImage);
  for(const e of L){const p=e.dataset.img;let u="";try{if(!XV.url[p])XV.url[p]=await api.expImgUrl(p);u=XV.url[p]||""}catch(_){}
    const ok=u&&await new Promise(r=>{const im=new Image();im.onload=()=>r(1);im.onerror=()=>r(0);im.src=u});
    if(ok){e.style.backgroundImage=`url("${u}")`;e.classList.remove("xp-imgbad")}else{delete XV.url[p];e.classList.add("xp-imgbad");e.title="사진을 불러오지 못했어요 — 사진 넣기로 다시 올려 주세요"}}}
// ---------- 영수증 창 ----------
function xvRcHtml(){const r=XV.rc,can=r._can,acc=xvAccts(),docs=xvDocs().filter(d=>xpMine(d)&&xvOpen(d)),td=r.doc_id&&xvDoc(r.doc_id),trip=td&&td.type==="trip",P=td?xvProjs(td):[],days=trip?xvDays(td):[];
  const ent=(r.account==="접대비"||r.account==="회의비");
  return `<div class="xp-ov" data-xv="rc-close-bg"><div class="xp-modal xp-rcm" role="dialog" aria-modal="true" aria-label="영수증" data-stop="1">
    <header><h3>${can?(r._new?"영수증 입력":"영수증 확인 · 고치기"):"영수증"}</h3><button type="button" class="xp-x" data-xv="rc-close" aria-label="닫기">${xvSvg("x",18)}</button></header>
    <div class="xp-mb">
      <div class="xp-photo${r.img?"":" none"}"${r.img?` data-img="${esc(r.img)}"`:""}>${r.img?"":`<span>${xvSvg("cam",28)}<br>사진 없음</span>`}${r._reading?`<div class="xp-scan" aria-live="polite"><svg viewBox="0 0 150 40" aria-hidden="true"><path pathLength="1" d="M4 22 H44 L54 6 L68 36 L80 14 L88 22 H146"/></svg><b>AI 가 영수증을 읽는 중…</b></div>`:""}</div>
      ${(r.extra||{}).pdf?`<p class="xp-pdfln"><button type="button" class="btn sm ghost" data-xv="rc-pdf" data-p="${esc(r.extra.pdf)}">📄 원본 PDF 열기${r.extra.pdf_pages>1?` (${r.extra.pdf_pages}쪽)`:""}</button><small class="dim">위 그림은 첫 쪽이에요</small></p>`:""}
      ${can?`<div class="xp-phbtns"><button type="button" class="btn sm" data-xv="rc-photo">${xvSvg("cam")} ${r.img?"사진 · PDF 바꾸기":"사진 · PDF 넣기"}</button>${r.img&&!r._reading?`<button type="button" class="btn sm ghost" data-xv="rc-read" title="사진을 AI 가 다시 읽어 빈 칸을 채워요">AI 로 다시 읽기</button>`:""}</div>`:""}
      ${r._aiErr?`<p class="xp-aierr" role="alert">${esc(r._aiErr)}</p>`:r._aiOk?`<p class="xp-aiok">AI 가 채운 칸이에요. 맞는지만 확인하세요.</p>`:""}
      <div class="xp-cats xp-cats10" role="radiogroup" aria-label="구분">${XV_RCAT.map(([k,l])=>`<label class="xp-cat${(r.cat||"")===k?" on":""}"><input type="radio" name="xpCat" data-rc="cat" value="${k}"${(r.cat||"")===k?" checked":""}${can?"":" disabled"}>${l}</label>`).join("")}</div>
      ${r.cat==="fuel"?`<label class="xp-f xp-car"><span>차량</span><select data-rc="car"${can?"":" disabled"}><option value="">개인 차량</option>${(xvWH().cars||[]).map(c=>`<option${(r.extra||{}).car===c.name?" selected":""}>${esc(c.name)}</option>`).join("")}${(r.extra||{}).car&&!(xvWH().cars||[]).some(c=>c.name===r.extra.car)?`<option selected>${esc(r.extra.car)}</option>`:""}</select><small class="dim">법인차량이면 차량유지비, 개인 차량이면 여비교통비로 잡혀요</small></label>`:""}
      <div class="xp-grid">
        ${trip?`<label class="xp-f"><span>일자</span><select data-rc="day"${can?"":" disabled"}>${days.map((x,i)=>`<option value="${x.d}"${r.day===x.d?" selected":""}>${i+1}일차 · ${esc(xvD(x.d))}</option>`).join("")}${r.day&&!days.some(x=>x.d===r.day)?`<option value="${esc(r.day)}" selected>${esc(xvD(r.day))} (출장 기간 밖)</option>`:""}</select></label>`:`<label class="xp-f"><span>날짜</span><input type="date" data-rc="day" value="${esc(r.day||"")}"${can?"":" disabled"}></label>`}
        <label class="xp-f"><span>금액 (합계)</span><input inputmode="numeric" data-rc="amount" value="${r.amount?(+r.amount).toLocaleString("ko-KR"):""}" placeholder="0"${can?"":" disabled"}></label>
        <label class="xp-f wide"><span>가맹점</span><input data-rc="merchant" value="${esc(r.merchant||"")}" placeholder="상호"${can?"":" disabled"}></label>
        <label class="xp-f"><span>계정과목</span><select data-rc="account"${can?"":" disabled"}><option value="">고르세요</option>${acc.map(a=>`<option${a.name===r.account?" selected":""} title="${esc(a.hint||"")}">${esc(a.name)}</option>`).join("")}${r.account&&!acc.some(a=>a.name===r.account)?`<option selected>${esc(r.account)}</option>`:""}</select></label>
        <label class="xp-f"><span>부가세</span><input inputmode="numeric" data-rc="vat" value="${r.vat?(+r.vat).toLocaleString("ko-KR"):(r._vatMan?"0":"")}" placeholder="0"${r._vatMan||(r.vat&&+r.vat!==xvVatOf(r.amount))?' data-man="1"':""}${can?"":" disabled"}><small class="xp-hint">합계÷11 자동 · 면세 0</small></label>
        <label class="xp-f"><span>결제</span><select data-rc="pay"${can?"":" disabled"}>${Object.entries(XV_PAY).map(([k,v])=>`<option value="${k}"${r.pay===k?" selected":""}>${v}</option>`).join("")}</select></label>
        <label class="xp-f"><span>카드 끝 4자리</span><input inputmode="numeric" maxlength="4" data-rc="card4" value="${esc(r.card4||"")}"${can?"":" disabled"}></label>
        <label class="xp-f wide"><span>사용 목적</span><input data-rc="purpose" value="${esc(r.purpose||"")}" placeholder="예: 고객사 미팅 후 식사"${can?"":" disabled"}></label>
        <label class="xp-f wide"><span>전표 적요 <small class="dim">비우면 저절로 · ${esc(xvAccCode(r).code?xvAccCode(r).name+" "+xvAccCode(r).code:"계정 코드 없음")}</small></span><input data-rc="memo" value="${esc((r.extra||{}).memo||"")}" placeholder="${esc(xvMemo(Object.assign({},r,{extra:Object.assign({},r.extra,{memo:""})}),td))}" maxlength="120"${can?"":" disabled"}></label>
        ${ent?`<label class="xp-f wide"><span>참석자 (접대 · 회의)</span><input data-rc="attendees" value="${esc(r.attendees||"")}" placeholder="예: 한화시스템 ○○○ 부장 외 2명 / 우리 회사 2명"${can?"":" disabled"}></label>`:""}
        ${trip&&P.length?`<label class="xp-f wide"><span>사업</span><select data-rc="proj_name"${can?"":" disabled"}>${P.length>1?`<option value="공통"${!r.proj_name||r.proj_name==="공통"?" selected":""}>공통 (사업 ${P.length}개로 나눔)</option>`:""}${P.map(p=>`<option${r.proj_name===p.name?" selected":""}>${esc(p.name)}</option>`).join("")}</select></label>`:`<label class="xp-f wide"><span>사업</span><input data-rc="proj_name" list="xpProj" value="${esc(r.proj_name||"")}" placeholder="사업 이름 · 관리번호"${can?"":" disabled"}></label>`}
        ${can?`<label class="xp-f wide"><span>넣을 곳</span><select data-rc="doc_id"><option value="">정리 안 한 영수증으로 두기</option>${docs.map(d=>`<option value="${esc(d.id)}"${r.doc_id===d.id?" selected":""}>${d.type==="trip"?"출장":"경비"} · ${esc(d.title||"(제목 없음)")}</option>`).join("")}</select></label>`:""}
        <label class="coev wide"><input type="checkbox" data-rc="paper"${r.paper?" checked":""}${can?"":" disabled"}> 종이 원본을 경영지원팀에 냈어요</label>
      </div>${xvProjOpts()}</div>
    <footer>${can&&!r._new?`<button type="button" class="btn ghost danger" data-xv="rc-del">지우기</button>`:""}<span class="fl-sp"></span>
      ${can?`<button type="button" class="btn" data-xv="rc-save" data-next="1">저장하고 다음 영수증 찍기</button><button type="button" class="btn primary" data-xv="rc-save">저장</button>`:`<button type="button" class="btn" data-xv="rc-close">닫기</button>`}</footer></div></div>`}
function xvRcSync(){const r=XV.rc;if(!r)return;document.querySelectorAll("#expPage [data-rc]").forEach(e=>{const k=e.dataset.rc;if(k==="memo"||k==="car"){r.extra=Object.assign({},r.extra||{},{[k]:e.value.trim()});return}
  if(e.type==="radio"){if(e.checked)r[k]=e.value;return}
  if(e.type==="checkbox")r[k]=e.checked;else if(["amount","vat"].includes(k))r[k]=xvNum(e.value);else r[k]=e.value})}
function xvRcOpen(r,can,isNew){XV.rc=Object.assign({},r,{_can:can,_new:!!isNew});{const R=XV.rc;R._vatMan=!!(R.extra&&R.extra.vatm);if(can&&!R._vatMan&&+R.amount&&!+R.vat)R.vat=xvVatOf(R.amount)}xvRender();setTimeout(()=>{const f=document.querySelector('#expPage [data-rc="amount"]');if(f&&isNew&&!r.img)f.focus()},50)}
function xvRcPay(r){const p={id:r.id,cat:r.cat||"",doc_id:r.doc_id||"",day:r.day||"",merchant:r.merchant||"",amount:+r.amount||0,vat:+r.vat||0,card4:String(r.card4||"").replace(/\D/g,"").slice(-4),pay:r.pay||"corp",account:r.account||"",purpose:r.purpose||"",attendees:r.attendees||"",proj_name:r.proj_name||"",proj_code:xvProjCode(r.proj_name),img:r.img||"",paper:!!r.paper,extra:r.extra||{}};if(r.ai)p.ai=r.ai;return p}
async function xvRcSave(next){const r=XV.rc;if(!r||XV.busy)return;xvRcSync();
  if(r.doc_id){const d=xvDoc(r.doc_id);if(!d||!xvOpen(d)){toast("그 문서는 결재 중이라 넣을 수 없어요");return}}
  const p=xvRcPay(r);
  XV.busy=true;try{const row=await api.expRcptSave(p);xvPut("rcpts",row);XV.rc=null;toast("영수증을 저장했어요");if(next)setTimeout(()=>xvCapture(row.doc_id||""),60)}
  catch(e){toast(errText(e))}finally{XV.busy=false}xvRender()}
function xvPut(k,row){if(!row)return;const L=XP[k]||(XP[k]=[]);const i=L.findIndex(x=>x.id===row.id);if(i>=0)L[i]=row;else L.unshift(row);F("expPaint",true)}
// 사진 → 줄이기 (긴 변 1600) → 영수증 줄 먼저 만들기 → 사진 올리기 → AI 읽기
function xvPickFile(){return new Promise(ok=>{const i=document.createElement("input");i.type="file";i.accept="image/*";i.setAttribute("capture","environment");i.onchange=()=>ok(i.files&&i.files[0]);document.body.appendChild(i);i.style.display="none";i.click();setTimeout(()=>i.remove(),60000)})}
// 영수증 사진 줄이기 (v4.10.0.4 사용자: "적정하게 줄여서, 원본 그대로 올리지 않고") — 긴 변 1600px · JPEG 0.82 에서 시작해
// 400KB 를 넘으면 품질 → 크기 순으로 낮춤 (글자는 읽히는 선: 긴 변 1100px · 품질 0.6 아래로는 안 내려감). AI 읽기도 같은 사진.
const xvKB=k=>k>=1024?(k/1024).toFixed(1)+"MB":k+"KB";
const XV_IMG={max:1600,q:.82,kb:400,minMax:1100,minQ:.6};
// 영수증 PDF (v4.11 사용자: "pdf 도 인식") — 원본 PDF 는 그대로 보관(extra.pdf), 첫 쪽을 그림으로 바꿔 미리보기 · AI 읽기 · 전표에 씀
const xvIsPdf=f=>!!f&&(f.type==="application/pdf"||/\.pdf$/i.test(f.name||""));
let XV_PDFJS=null;
function xvPdfLib(){if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);if(XV_PDFJS)return XV_PDFJS;
  const B=window.WK_BASE,C="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  const src=[B?[B+"pdfjs.min.js",B+"pdfjs.worker.min.js"]:["vendor/pdfjs/pdf.min.js","vendor/pdfjs/pdf.worker.min.js"],[C+"pdf.min.js",C+"pdf.worker.min.js"]];
  XV_PDFJS=(async()=>{for(const [a,w] of src){try{await wkLoad("script",{src:a});if(window.pdfjsLib){window.pdfjsLib.GlobalWorkerOptions.workerSrc=w;return window.pdfjsLib}}catch(_){}}XV_PDFJS=null;throw Object.assign(new Error("pdf"),{hint:"PDF 를 여는 도구를 불러오지 못했어요 — 인터넷 연결을 확인하거나 사진으로 찍어 넣어 주세요"})})();return XV_PDFJS}
async function xvPdfPage(file){const lib=await xvPdfLib();const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;const pg=await doc.getPage(1);
  const v0=pg.getViewport({scale:1}),k=Math.min(4,2000/Math.max(v0.width,v0.height)),v=pg.getViewport({scale:k}),c=document.createElement("canvas");c.width=Math.round(v.width);c.height=Math.round(v.height);
  const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:g,viewport:v}).promise;return {canvas:c,pages:doc.numPages}}
async function xvShrink(file){if(xvIsPdf(file)){const P=await xvPdfPage(file);const r=await xvShrinkSrc(P.canvas,P.canvas.width,P.canvas.height,file);r.pdf={blob:file.type==="application/pdf"?file:new Blob([file],{type:"application/pdf"}),pages:P.pages,kb:Math.round((file.size||0)/1024)};return r}
  const url=URL.createObjectURL(file);try{const im=await new Promise((ok,no)=>{const x=new Image();x.onload=()=>ok(x);x.onerror=no;x.src=url});return await xvShrinkSrc(im,im.naturalWidth,im.naturalHeight,file)}finally{URL.revokeObjectURL(url)}}
async function xvShrinkSrc(im,W,H,file){{let max=XV_IMG.max,q=XV_IMG.q,blob,c;
  const draw=m=>{const k=Math.min(1,m/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h)};
  const enc=()=>new Promise(ok=>c.toBlob(ok,"image/jpeg",q));
  draw(max);blob=await enc();
  while(blob&&blob.size>XV_IMG.kb*1024){if(q>XV_IMG.minQ+.001)q=Math.max(XV_IMG.minQ,q-.1);else if(max>XV_IMG.minMax){max=Math.max(XV_IMG.minMax,Math.round(max*.82));q=.75;draw(max)}else break;blob=await enc()}
  const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(",")[1]);r.onerror=no;r.readAsDataURL(blob)});
  return {blob,b64,url:URL.createObjectURL(blob),w:c.width,h:c.height,kb:Math.round(blob.size/1024),orig:Math.round((file.size||0)/1024)}}}
// 영수증 줄에 원본 PDF 이름 표시 (줄 먼저 저장 → 그림 · PDF 올리기: 저장소 규칙이 줄의 img · extra.pdf 와 같은 이름만 받음)
function xvPdfMark(r,img){if(img&&img.pdf)r.extra=Object.assign({},r.extra||{},{pdf:"r/"+r.id+"-"+Date.now().toString(36)+".pdf",pdf_pages:img.pdf.pages});else if(r.extra&&r.extra.pdf){r.extra=Object.assign({},r.extra);delete r.extra.pdf;delete r.extra.pdf_pages}}
async function xvPdfUp(r,img){if(img&&img.pdf&&r.extra&&r.extra.pdf)await api.expImgUp(r.extra.pdf,img.pdf.blob)}
async function xvCapture(docId,day){const f=await xvPickFile();if(!f)return;let img;try{img=await xvShrink(f)}catch(_){toast("사진을 열지 못했어요");return}
  const d=docId?xvDoc(docId):(xvDocs().find(x=>xpMine(x)&&x.status==="go")||null);const doc=d&&xvOpen(d)?d:null;
  const id=xvId("r"),path="r/"+id+".jpg";
  const trip=doc&&doc.type==="trip",P=doc?xvProjs(doc):[];
  const base={id,cat:"",doc_id:doc?doc.id:"",day:day||keyOf(new Date()),merchant:"",amount:0,vat:0,card4:"",pay:"corp",account:"",purpose:"",attendees:"",proj_name:trip?(P.length>1?"공통":(P[0]||{}).name||""):doc?doc.proj_name||"":"",img:path,paper:false};
  try{const row=await api.expRcptSave(Object.assign({},base,{proj_code:doc?doc.proj_code||"":""}));xvPut("rcpts",row);await api.expImgUp(path,img.blob);XV.url[path]=img.url}
  catch(e){toast(errText(e));return}
  xvRcOpen(Object.assign({},base,{doc_id:base.doc_id}),true,false);XV.rc._reading=true;xvRender();
  try{const a=await api.expRead(img.b64,xvAccts().map(x=>x.name));if(!XV.rc||XV.rc.id!==id)return;const r=XV.rc;xvRcSync();
    ["merchant","card4","account"].forEach(k=>{if(a[k]&&!r[k])r[k]=a[k]});["amount","vat"].forEach(k=>{if(a[k]&&!r[k])r[k]=a[k]});if(+r.amount&&!+r.vat)r.vat=xvVatOf(r.amount);
    if(a.day){const dl=trip?xvDays(doc).map(x=>x.d):null;if(!dl||dl.includes(a.day))r.day=a.day}   // 출장은 기간 안의 날짜일 때만 영수증 날짜로 옮김
    if(!r.cat){r.cat=xvHintCat(a.kind_hint);if(!r.account||r.account===a.account&&r.cat!=="etc"){const ca=xvAutoAcc(r,doc);if(ca){r.account=ca;r._autoAcc=ca}}}
    r.ai=a;r._aiOk=true;
    try{xvPut("rcpts",await api.expRcptSave(xvRcPay(r)))}catch(_){}}   // 창을 그냥 닫아도 AI 가 읽은 값은 남게
  catch(e){if(XV.rc&&XV.rc.id===id)XV.rc._aiErr=errText(e)}
  if(XV.rc&&XV.rc.id===id){XV.rc._reading=false;xvRender()}}
// ---------- 영수증 여러 장 첨부: 줄 먼저 → 사진 올리기 → AI 읽기 → 날짜 · 구분 · 계정 채움 (출장은 보고서 일자 안이면 그 날, 아니면 '확인 필요') ----------
function xvPickFiles(){return new Promise(ok=>{const i=document.createElement("input");i.type="file";i.accept="image/*,application/pdf,.pdf";i.multiple=true;i.onchange=()=>ok([...(i.files||[])]);document.body.appendChild(i);i.style.display="none";i.click();setTimeout(()=>i.remove(),60000)})}
async function xvAttach(docId,noAi){const d=xvDoc(docId);if(!d||!xvOpen(d)||XV.prog)return;const F2=await xvPickFiles();if(!F2.length)return;
  const trip=d.type==="trip",P=xvProjs(d),dl=trip?xvRDays(d).map(x=>x.d):null;XV.prog={doc:d.id,done:0,total:F2.length};xvRender();let ok=0,need=0,bad=0,badMsg="";
  for(const f of F2){let img;try{img=await xvShrink(f)}catch(e){bad++;badMsg=e&&e.hint?e.hint:"열지 못한 파일이 있어요 ("+(f.name||"")+")";XV.prog.done++;xvRender();continue}
    const id=xvId("r"),path="r/"+id+".jpg",r={id,cat:"",doc_id:d.id,day:"",merchant:"",amount:0,vat:0,card4:"",pay:"corp",account:"",purpose:"",attendees:"",proj_name:trip?(P.length>1?"공통":(P[0]||{}).name||""):d.proj_name||"",proj_code:trip?((P.length===1&&P[0].code)||""):d.proj_code||"",img:path,paper:false};xvPdfMark(r,img);
    try{xvPut("rcpts",await api.expRcptSave(r));
      try{await api.expImgUp(path,img.blob);await xvPdfUp(r,img)}catch(e){r.img=null;xvPdfMark(r,null);try{xvPut("rcpts",await api.expRcptSave(xvRcPay(r)))}catch(_){}throw Object.assign(new Error(),{hint:"사진을 올리지 못했어요 — 영수증 줄은 만들었으니 눌러서 '사진 넣기'로 다시 해 주세요"+(e&&e.message?` (${e.message})`:"")})}
      XV.url[path]=img.url;
      if(!noAi)try{const a=await api.expRead(img.b64,xvAccts().map(x=>x.name));["merchant","card4","account"].forEach(k=>{if(a[k])r[k]=a[k]});["amount","vat"].forEach(k=>{if(a[k])r[k]=a[k]});if(+r.amount&&!+r.vat)r.vat=xvVatOf(r.amount);if(a.day)r.day=a.day;r.ai=a;
        {r.cat=xvHintCat(a.kind_hint);const ca=xvAutoAcc(r,d);if(ca&&r.cat!=="etc")r.account=ca}}catch(_){}
      if(!r.day&&!trip)r.day=keyOf(new Date());
      xvPut("rcpts",await api.expRcptSave(xvRcPay(r)));ok++;if(xvRcNeed(d,r,dl&&new Set(dl)))need++}
    catch(e){bad++;badMsg=errText(e)}
    XV.prog.done++;xvRender()}
  XV.prog=null;xvRender();if(bad){toast(`${ok?`${ok}장은 넣었고 `:""}${bad}장은 넣지 못했어요 — ${badMsg}`);return}toast(noAi?`사진 ${ok}장을 넣었어요 — 영수증을 눌러 날짜 · 금액을 적어 주세요 (PC에서 이어서 써도 돼요)`:`영수증 ${ok}장을 넣었어요${need?` · 확인 필요 ${need}장`:""}`)}
async function xvVSave(v){try{const row=await api.apprSave({id:v.id,type:"voucher",cat:"",title:v.title,proj_name:v.proj_name||"",proj_code:v.proj_code||"",data:v.data});xvPut("docs",row)}catch(e){toast(errText(e))}finally{XV.saving=false}}
// ---------- 문서 저장 (입력하면 0.6초 뒤 저장) ----------
function xvDocPatch(d,fn){fn(d);XV.saving=true;clearTimeout(XV.save);XV.save=setTimeout(()=>xvDocSave(d.id),600)}
function xvDayPatch(d,i,fn){xvDocPatch(d,x=>{const days=xvDays(x).map(y=>Object.assign({},y,{est:Object.assign({},y.est||{})}));if(days[i])fn(days[i]);x.data=Object.assign({},x.data,{days})})}
// 📅 방문 일정 기간 = 달력 하나 (feat-date wkRange) — v4.15.1
document.addEventListener("pbchange",e=>{const k=e.detail.key||"";if(!k.startsWith("with:"))return;const d=xvDoc(k.slice(5));if(!d)return;
  xvDocPatch(d,x=>{x.data=Object.assign({},x.data,{with:e.detail.sel.map(p=>({email:p.email,name:p.name}))})});xvRender();if(typeof peopleBoxFocus==="function")peopleBoxFocus(k)});
function xvRangeCommit(inp,next){const d=XV.doc&&xvDoc(XV.doc);if(!d)return;const [act,i]=inp.dataset.rgi.split("|"),v=inp.value.trim();if(v===inp.dataset.raw||v===inp.defaultValue){inp.classList.remove("bad");return}
  const r=xvRangeParse(v);if(r===false){inp.classList.add("bad");toast("기간을 알아보지 못했어요 — 예: 12.30 ~ 1.1");return}inp.classList.remove("bad");if(!r)return;
  const P=X=>{if(X[+i]){X[+i].from=r.from;X[+i].to=r.to}};if(act==="leg-range")xvLegPatch(d,P);else xvActPatch(d,P);inp.dataset.raw=xvRangeRaw(r);xvRenderKeep(next||inp)}
document.addEventListener("keydown",e=>{if(e.key!=="Enter"||e.isComposing||!e.target.closest||!e.target.closest("#expPage #xpPjIn"))return;e.preventDefault();const b=document.querySelector('#expPage [data-xv="pj-add"]');if(b){b.click();setTimeout(()=>{const i=$("xpPjIn");if(i)i.focus()},120)}});
document.addEventListener("focusin",e=>{const i=e.target.closest&&e.target.closest("#expPage .xp-rin");if(i&&i.dataset.raw!=null){i.value=i.dataset.raw;i.select()}});
document.addEventListener("focusout",e=>{const i=e.target.closest&&e.target.closest("#expPage .xp-rin");if(i)xvRangeCommit(i,e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest("#expPage")?e.relatedTarget:null)});
document.addEventListener("keydown",e=>{const i=e.target.closest&&e.target.closest("#expPage .xp-rin");if(!i||e.isComposing)return;if(e.key==="Enter"){e.preventDefault();xvRangeCommit(i)}else if(e.key==="ArrowDown"&&e.altKey){e.preventDefault();const b=i.parentNode.querySelector(".xp-rcal");if(b)b.click()}});
const xvRangeTxt=l=>{const f=l.from||"",t=l.to||f;if(!f)return "";return typeof wkRangeLabel==="function"?wkRangeLabel(f,t):`${xvD(f)}${t!==f?" ~ "+xvD(t):""}`};
// 키보드로는 칸에 바로 적고(12.30~1.1 · 1230 0101 · 오늘~1.2) Tab, 마우스로는 달력 단추 (v4.15.1 사용자: "마우스 없이 탭으로도")
const xvRangeBtn=(act,i,l,dis)=>`<div class="xp-range${l.from?"":" empty"}"><input class="xp-rin" data-rgi="${act}|${i}" value="${esc(l.from?xvRangeTxt(l):"")}" data-raw="${esc(l.from?xvRangeRaw(l):"")}" placeholder="예: 12.30 ~ 1.1" aria-label="기간 — 예: 12.30 ~ 1.1, 달력은 오른쪽 단추"${dis?" disabled":""} autocomplete="off"><button type="button" class="xp-rcal" data-xv="${act}" data-i="${i}" tabindex="-1"${dis?" disabled":""} aria-label="달력에서 기간 고르기" title="달력에서 고르기">${xvSvg("cal",15)}</button></div>`;
const xvRangeRaw=l=>{const f=l.from||"",t=l.to||f,S=v=>v.slice(2).replace(/-/g,".");return f?(t!==f?`${S(f)} ~ ${S(t)}`:S(f)):""};
function xvRangeParse(str){str=String(str||"").trim();if(!str)return null;if(typeof wkdParse!=="function")return false;
  let P=str.split(/\s*[~∼]\s*/);if(P.length===1)P=str.split(/\s+/);if(P.length===1&&/^\d{3,4}-\d{3,4}$/.test(str))P=str.split("-");
  if(P.length>2)return false;const f=wkdParse(P[0],"date");if(!f)return false;if(P.length===1||!P[1])return {from:f,to:f};
  let t=wkdParse(P[1],"date");if(!t)return false;if(t<f&&!/^\d{4}|^\d{2}[.\-/]\d{1,2}[.\-/]/.test(P[1].trim())){const y=+t.slice(0,4)+1;t=y+t.slice(4)}
  return t<f?false:{from:f,to:t}}
// 다시 그려도 보던 칸에 그대로 (Tab 으로 넘어간 다음 칸이 사라지지 않게)
function xvRenderKeep(next){const a=next||document.activeElement,K=["data-lg","data-al","data-f","data-rf","data-rgi","data-de","data-dm","data-drd"];let sel="";
  if(a&&a.closest&&a.closest("#expPage")){if(a.classList.contains("pb-in")){const b=a.closest(".pb-box");sel=b?`.pb-box[data-pb="${CSS.escape(b.dataset.pb)}"] .pb-in`:""}else{const k=K.find(x=>a.hasAttribute(x));if(k)sel=`[${k}="${CSS.escape(a.getAttribute(k))}"]`;else if(a.id)sel="#"+CSS.escape(a.id)}}
  const cs=a&&a.selectionStart!=null?[a.selectionStart,a.selectionEnd]:null;xvRender();
  if(sel){const n=document.querySelector("#expPage "+sel);if(n){n.focus();if(cs&&n.setSelectionRange)try{n.setSelectionRange(cs[0],cs[1])}catch(_){}}}}
function xvLegPatch(d,fn){xvDocPatch(d,x=>{const dd=x.data||{};const legs=((dd.legs&&dd.legs.length)?dd.legs:[{from:dd.from||"",to:dd.to||"",place:dd.dest||"",cust:dd.cust||"",purpose:""}]).map(l=>Object.assign({},l));fn(legs);x.data=Object.assign({},dd,{legs});x.data.days=xvDays(x)})}
// 저장 전에 맞춰 두는 값: 기간 · 출장지 · 방문처 · 예상 경비 합계 · 대표 사업 (목록 · 분석 · 서버 검사용)
function xvTripSync(d){if(d.type!=="trip")return;const dd=d.data||(d.data={}),days=xvDays(d),[f,t]=xvSpan(dd),L=dd.legs||[],P=xvProjs(d);
  const pd=new Set(days.map(x=>x.d)),ex=(dd.days||[]).filter(x=>x&&x.d&&!pd.has(x.d)&&(x.text||x.place));dd.days=days.concat(ex);dd.from=f;dd.to=t;if(L.length){dd.dest=[...new Set(L.map(l=>l.place).filter(Boolean))].join(" · ");dd.cust=[...new Set(L.map(l=>l.cust).filter(Boolean))].join(" · ")}
  dd.budget=days.reduce((a,x)=>a+xvEstSum(x),0);if((dd.projs||[]).length){d.proj_name=P[0].name;d.proj_code=P[0].code||xvProjCode(P[0].name)}}
async function xvDocSave(id){const d=xvDoc(id);if(!d)return;xvTripSync(d);try{const row=await api.apprSave({id:d.id,type:d.type,cat:d.cat||"",title:d.title,proj_name:d.proj_name,proj_code:xvProjCode(d.proj_name)||d.proj_code||"",data:d.data});xvPut("docs",row)}
  catch(e){toast(errText(e))}finally{XV.saving=false;const w=document.querySelector("#expPage .xp-who .dim");if(w)w.remove()}}
async function xvNew(kind){const id=xvId("x");kind=kind==="general"?"expense":kind;const today=keyOf(new Date());
  const p={id,type:kind,title:"",data:kind==="trip"?{legs:[{from:today,to:today,place:"",cust:"",purpose:""}],with:[],projs:[]}:{}};
  try{const row=await api.apprSave(p);xvPut("docs",row);XV.doc=id;xvRender();setTimeout(()=>{const t=document.querySelector("#expPage .xp-title");if(t)t.focus()},40)}catch(e){toast(errText(e))}}
// ---------- 확인 창 (브라우저 confirm 대신) ----------
function xvAsk(o){return new Promise(ok=>{XV.ask=Object.assign({},o,{_ok:ok});xvRender();setTimeout(()=>{const t=$("xpAskIn")||document.querySelector("#expPage .xp-ask .primary");if(t)t.focus()},40)})}
function xvAskDone(v){const a=XV.ask;XV.ask=null;xvRender();if(a)a._ok(v)}
function xvAskHtml(){const a=XV.ask;return `<div class="xp-ov"><div class="xp-modal xp-ask" role="alertdialog" aria-modal="true" aria-label="${esc(a.title)}" data-stop="1"><header><h3>${esc(a.title)}</h3></header><div class="xp-mb"><p>${a.html||esc(a.text||"")}</p>${a.input?`<textarea id="xpAskIn" rows="3" placeholder="${esc(a.ph||"")}"></textarea>`:""}</div>
  <footer><span class="fl-sp"></span><button type="button" class="btn ghost" data-xv="ask-no">취소</button><button type="button" class="btn ${a.danger?"danger":"primary"}" data-xv="ask-ok">${esc(a.ok||"확인")}</button></footer></div></div>`}
// ---------- 동작 ----------
async function xvAct(fn,okMsg){if(XV.busy)return;XV.busy=true;try{await fn();if(okMsg)toast(okMsg);await F("expLoad",true)}catch(e){toast(errText(e))}finally{XV.busy=false}xvRender()}
async function xvClick(e){
  const b=e.target.closest("[data-xv]");if(!b)return;const a=b.dataset.xv;if(b.tagName==="A")e.preventDefault();   // 원본만 보기 <a href="#"> 가 주간 업무로 튕기지 않게
  const stop=e.target.closest("[data-stop]");if(stop&&stop!==b&&b.contains(stop))return;   // 카드 안 고르기 칸 · 창 안쪽을 누른 것
  if(a==="close"){closeExpPage();return}
  if(a==="tab"){XV.tab=b.dataset.k;XV.doc=null;XV.sel={};XV.flash="";xvRender();return}
  if(a==="list"){XV.doc=null;xvRender();return}
  if(a==="doc"){XV.doc=b.dataset.id;XV.sel={};xvRender();$("expPage").scrollTop=0;return}
  if(a==="new-trip"){xvNew("trip");return}if(a==="new-gen"){xvNew("expense");return}
  if(a==="back"){if(typeof NAV!=="undefined"&&NAV.idx>0){history.back();return}if(XV.doc){XV.doc=null;xvRender();return}const az=xvIsAcctZ();closeExpPage();if(!az)F("apprOpen");return}
  if(a==="go-appr"){closeExpPage();F("apprOpen");return}if(a==="go-appr-rules"){closeExpPage();F("apprOpen","rules");return}
  if(a==="cap"){xvCapture(b.dataset.doc||"",b.dataset.day||"");return}
  if(a==="rc-photo"&&XV.rc){const r=XV.rc;xvRcSync();const f=await xvPickFiles().then(L=>L[0]);if(!f)return;let img;try{img=await xvShrink(f)}catch(e){toast(e&&e.hint?e.hint:"사진을 열지 못했어요");return}
    const path="r/"+r.id+(r.img?"-"+Date.now().toString(36):"")+".jpg",old=r.img||null,oldX=r.extra||{},oldPdf=oldX.pdf||"";xvPdfMark(r,img);try{await api.expRcptSave(Object.assign(xvRcPay(r),{img:path})).then(row=>xvPut("rcpts",row));
      try{await api.expImgUp(path,img.blob);await xvPdfUp(r,img)}catch(e){r.extra=oldX;try{await api.expRcptSave(Object.assign(xvRcPay(r),{img:old})).then(row=>xvPut("rcpts",row))}catch(_){}throw Object.assign(new Error(),{hint:"사진을 올리지 못했어요"+(e&&e.message?` (${e.message})`:"")+" — 다시 해 주세요"})}
      r.img=path;r._new=false;   // 줄 먼저 (서버가 줄의 img 와 같은 이름만 올리게 함)
      if(old&&old!==path)try{await api.expImgDel(old)}catch(_){}if(oldPdf&&oldPdf!==(r.extra||{}).pdf)try{await api.expImgDel(oldPdf)}catch(_){}
      XV.url[path]=img.url;r._b64=img.b64;xvRender();toast(img.pdf?`PDF 를 넣었어요 (원본 ${img.pdf.pages}쪽 보관 · 첫 쪽을 그림으로)`:`사진을 넣었어요 (${xvKB(img.orig)} → ${xvKB(img.kb)}로 줄여서)`)}catch(e){toast(errText(e))}return}
  if(a==="rc-read"&&XV.rc&&XV.rc.img){const r=XV.rc;xvRcSync();let b64=r._b64;
    if(!b64){try{const u=XV.url[r.img]||await api.expImgUrl(r.img);const bl=await (await fetch(u)).blob();b64=(await xvShrink(bl)).b64}catch(_){toast("사진을 불러오지 못했어요");return}}
    r._reading=true;r._aiErr="";xvRender();
    try{const x=await api.expRead(b64,xvAccts().map(y=>y.name));["merchant","card4","account"].forEach(k=>{if(x[k]&&!r[k])r[k]=x[k]});["amount","vat"].forEach(k=>{if(x[k]&&!+r[k])r[k]=x[k]});if(+r.amount&&!+r.vat)r.vat=xvVatOf(r.amount);if(x.day&&!r.day)r.day=x.day;r.ai=x;r._aiOk=true}
    catch(e){r._aiErr="AI 가 읽지 못했어요 — 사진을 보고 직접 적어 주세요"}r._reading=false;if(XV.rc===r)xvRender();return}
  if(a==="attach"){xvAttach(b.dataset.doc,!!b.dataset.noai);return}
  if(a==="rc-pdf"){const pth=b.dataset.p;const w=window.open("","_blank");try{const u=await api.expImgUrl(pth);if(!u)throw 0;if(w){if(/^data:/.test(u)){const bl=await (await fetch(u)).blob();w.location=URL.createObjectURL(bl)}else w.location=u}}catch(_){if(w)w.close();toast("PDF 를 열지 못했어요")}return}
  if(a==="sub"){XV.tab=b.dataset.k||"todo";XV.doc=null;xvRender();return}
  if(a==="rc-new"){const d=xvDoc(b.dataset.doc),trip=d&&d.type==="trip",P=d?xvProjs(d):[];xvRcOpen({id:xvId("r"),cat:"",doc_id:d?d.id:"",day:b.dataset.day||keyOf(new Date()),merchant:"",amount:0,vat:0,card4:"",pay:"corp",account:"",purpose:"",proj_name:trip?(P.length>1?"공통":(P[0]||{}).name||""):d?d.proj_name||"":"",img:"",paper:false},true,true);return}
  if(a==="ic"){const k=b.dataset.k+":"+b.dataset.i;XV.ic=XV.ic===k?null:k;xvRender();setTimeout(()=>{const t=document.querySelector(`#expPage textarea[id$="-${b.dataset.k}-${CSS.escape(b.dataset.i)}"]`);if(t)t.focus()},40);return}
  if(a==="rc"){const r=(XP.rcpts||[]).find(x=>x.id===b.dataset.id);if(!r)return;const d=r.doc_id&&xvDoc(r.doc_id);const can=String(r.owner_email).toLowerCase()===xpEm()&&(!d||xvOpen(d));xvRcOpen(r,can,false);return}
  if(a==="rc-close"||(a==="rc-close-bg"&&e.target===b)){XV.rc=null;xvRender();return}
  if(a==="rc-save"){xvRcSave(!!b.dataset.next);return}
  if(a==="rc-del"){const r=XV.rc;if(!r)return;if(!await xvAsk({title:"영수증 지우기",text:"이 영수증을 지울까요? 사진도 같이 지워져요.",ok:"지우기",danger:1}))return;
    xvAct(async()=>{const img=await api.expRcptDel(r.id),pdf=(r.extra||{}).pdf;if(img)try{await api.expImgDel(img)}catch(_){}if(pdf)try{await api.expImgDel(pdf)}catch(_){}XP.rcpts=(XP.rcpts||[]).filter(x=>x.id!==r.id);XV.rc=null},"영수증을 지웠어요");return}
  if(a==="rc-pull"){const d=xvDoc(b.dataset.doc),L=xvLoose();if(!d||!L.length)return;
    if(!await xvAsk({title:"정리 안 한 영수증 넣기",html:`정리 안 한 영수증 <b>${L.length}장</b>(${xvWon(xvSum(L))})을 이 문서에 넣을까요?`,ok:"넣기"}))return;
    xvAct(async()=>{for(const r of L){const row=await api.expRcptSave(Object.assign({},r,{doc_id:d.id,proj_name:r.proj_name||d.proj_name||"",proj_code:r.proj_code||d.proj_code||""}));xvPut("rcpts",row)}},`${L.length}장을 넣었어요`);return}
  const d=XV.doc&&xvDoc(XV.doc);
  if((a==="leg-range"||a==="al-range")&&d&&b.disabled)return;
  if((a==="leg-range"||a==="al-range")&&d){const i=+b.dataset.i,L=a==="leg-range"?((d.data||{}).legs||[]):xvActLegs(d),l=L[i]||{};
    if(typeof wkRange!=="function"){toast("달력을 열 수 없어요");return}
    wkRange(b,{from:l.from||"",to:l.to||"",title:a==="leg-range"?"방문 일정 기간":"실제 일정 기간"},(f,t)=>{if(a==="leg-range")xvLegPatch(d,X=>{if(X[i]){X[i].from=f;X[i].to=t}});else xvActPatch(d,X=>{if(X[i]){X[i].from=f;X[i].to=t}});xvRender()});return}
  if(a==="leg-add"&&d){xvLegPatch(d,L=>{const last=L[L.length-1]||{};const nx=last.to||last.from||keyOf(new Date());L.push({from:nx,to:nx,place:"",cust:"",purpose:""})});xvRender();return}
  if(a==="rep-done"&&d){clearTimeout(XV.save);const rp=(d.data||{}).report||{};if(!String(rp.result||"").trim()){toast("종합 결과를 적어 주세요");const t=document.querySelector('#expPage [data-rf="result"]');if(t)t.focus();return}
    const empty=xvRDays(d).filter(y=>!String(y.text||"").trim()).length;
    if(!await xvAsk({title:"보고서 작성 완료",html:`${empty?`한 일을 적지 않은 일자가 <b>${empty}일</b> 있어요.<br>`:""}작성 완료하면 계획서를 결재한 분들에게 알림이 가고, <b>경비 정산</b>을 할 수 있어요.`,ok:"작성 완료"}))return;
    d.data=Object.assign({},d.data,{rep_done:{at:new Date().toISOString(),by:xpEm(),name:(st.me||{}).name||""}});XV.saving=true;await xvDocSave(d.id);xvRender();toast("보고서를 작성 완료했어요 — 아래에서 경비 정산을 이어서 하세요");
    setTimeout(()=>{const x=document.querySelector("#expPage [data-xv=attach]");if(x)x.scrollIntoView({block:"center",behavior:"smooth"})},80);return}
  if(a==="rep-undo"&&d){if(!await xvAsk({title:"완료 취소",text:"보고서 작성 완료를 취소하고 다시 고칠까요? 정산 단계는 다시 완료할 때까지 잠겨요.",ok:"완료 취소"}))return;
    const x=Object.assign({},d.data);delete x.rep_done;d.data=x;XV.saving=true;await xvDocSave(d.id);xvRender();toast("완료를 취소했어요");return}
  if(a==="al-add"&&d){xvActPatch(d,A=>{const last=A.filter(l=>!l.cancel).pop()||A[A.length-1]||{};const nx=last.to||last.from||keyOf(new Date());A.push({src:"",from:nx,to:nx,place:"",cust:"",purpose:"",cancel:false})});xvRender();return}
  if(a==="al-del"&&d){xvActPatch(d,A=>A.splice(+b.dataset.i,1));xvRender();return}
  if(a==="al-cancel"&&d){xvActPatch(d,A=>{const l=A[+b.dataset.i];if(l)l.cancel=!l.cancel});xvRender();return}
  if(a==="vsubmit"){const v=xvDoc(b.dataset.id);if(!v)return;clearTimeout(XV.save);await xvVSave(v);if(!String((v.data||{}).no||"").trim()){toast("전표 번호를 넣어 주세요");return}
    const s2=apSrcOf(v),bad=xvRcOf(s2.id).filter(r=>!r.account);if(bad.length){toast(`계정과목이 빈 영수증이 ${bad.length}장 있어요`);return}
    const np=xvRcOf(s2.id).filter(r=>!r.paper).length;if(np&&!await xvAsk({title:"원본 미제출",text:`종이 원본 제출 표시가 없는 영수증이 ${np}장 있어요. 그대로 올릴까요?`,ok:"그대로 올리기"}))return;
    apSubmitFlow(xvDoc(v.id),{title:"전표 결재 올리기",html:`전표 <b>${esc(v.data.no)}</b> · ${esc(s2.owner_name)} · <b>${xvWon(s2.amount)}</b>`});return}
  if(a==="leg-del"&&d){xvLegPatch(d,L=>L.splice(+b.dataset.i,1));xvRender();return}
  if(a==="with-pick"&&d){const W=(d.data||{}).with||[];const r=await F("orgPick",{max:15,have:W,title:"동행"});if(!r)return;xvDocPatch(d,x=>{x.data=Object.assign({},x.data,{with:r.map(p=>({email:p.email,name:p.name}))})});xvRender();return}
  if(a==="with-del"&&d){xvDocPatch(d,x=>{const W=[...((x.data||{}).with||[])];W.splice(+b.dataset.i,1);x.data=Object.assign({},x.data,{with:W})});xvRender();return}
  if(a==="pj-add"&&d){const inp=$("xpPjIn"),nm=String((inp||{}).value||"").trim();if(!nm){toast("사업 이름을 적거나 골라 주세요");return}
    xvDocPatch(d,x=>{const P=[...xvProjs(x)];if(!P.some(p=>p.name===nm))P.push({name:nm,code:xvProjCode(nm)});x.data=Object.assign({},x.data,{projs:P})});xvRender();return}
  if(a==="pj-del"&&d){xvDocPatch(d,x=>{const P=[...xvProjs(x)];P.splice(+b.dataset.i,1);x.data=Object.assign({},x.data,{projs:P});if(!P.length){x.proj_name="";x.proj_code=""}});xvRender();return}
  if(a==="q-clear"){XV.q="";xvRender();return}
  if(a==="tcat"&&d){d.cat=b.dataset.v||"";clearTimeout(XV.save);await xvDocSave(d.id);if(typeof AP_PV!=="undefined")delete AP_PV[d.id];xvRender();return}
  if(a==="rule-fill"&&d){const days=xvDays(d);xvDocPatch(d,x=>{x.data=Object.assign({},x.data,{days:days.map((y,i)=>{const lim=xvLim(x,days,i);return Object.assign({},y,{est:Object.assign({},y.est||{},{meal:lim.meal,stay:lim.stay})})})})});xvRender();toast("규정 한도로 식비 · 숙박을 채웠어요 — 교통 · 기타는 직접 넣어 주세요");return}
  if(a==="rd-add"&&d){const rp=Object.assign({},(d.data||{}).report||{});rp.days=[...(rp.days&&rp.days.length?rp.days:[{d:(d.data||{}).from||"",place:"",text:""}]),{d:"",place:"",text:""}];xvDocPatch(d,x=>{x.data=Object.assign({},x.data,{report:rp})});xvRender();return}
  if(a==="rd-del"&&d){const rp=Object.assign({},(d.data||{}).report||{});rp.days=(rp.days||[]).filter((_,i)=>i!==+b.dataset.i);xvDocPatch(d,x=>{x.data=Object.assign({},x.data,{report:rp})});xvRender();return}
  if(a==="rd-weekly"&&d){const rows=xvFromWeekly(d);if(!rows.length){toast("출장 기간에 쓴 주간 업무가 없어요");return}
    let n=0;xvRDays(d).forEach(y=>{const add=rows.filter(r=>r.d===y.d).map(r=>r.text).filter(t=>!String(y.text||"").includes(t));if(add.length){n+=add.length;xvDayPatchD(d,y.d,z=>{z.text=[z.text||"",...add].filter(Boolean).join("\n")})}});xvRender();toast(n?`${n}건을 넣었어요`:"이미 다 들어 있어요");return}
  if(a==="print"&&d){if(apIsV(d)){const s2=apSrcOf(d);if(s2)xvPrint(s2,d);return}xvPrint(d,apVOf(d));return}
  if(a==="submit"&&d){clearTimeout(XV.save);await xvDocSave(d.id);const dd=xvDoc(d.id),R=xvRcOf(d.id),plan=dd.type==="trip"&&(dd.status==="draft"||(dd.status==="back"&&dd.phase==="plan"));
    if(!String(dd.title||"").trim()){toast("제목을 적어 주세요");return}
    if(plan){const x=dd.data||{},L=(x.legs||[]).filter(l=>l.from&&(l.place||l.cust));if(!L.length){toast("방문 일정(날짜 · 장소)을 한 줄 이상 적어 주세요");return}
      if(!String(x.purpose||"").trim()&&!L.some(l=>String(l.purpose||"").trim())){toast("목적을 적어 주세요");return}
      if(!xvDays(dd).some(y=>xvEstSum(y)>0)){if(!await xvAsk({title:"예상 경비 없음",text:"일자별 예상 경비가 비어 있어요. 그대로 올릴까요?",ok:"그대로 올리기"}))return}}
    else{if(!R.length){toast("영수증을 한 장 이상 넣어 주세요");return}const bad=R.filter(r=>!r.amount||!r.day||!r.account);if(bad.length){toast(`날짜 · 금액 · 계정과목이 빈 영수증이 ${bad.length}장 있어요`);return}
      if(dd.type==="trip"){if(!xvRep(dd)){toast(apTK(dd)+" 보고서를 먼저 작성 완료해 주세요");return}
        const ov=xvOver(dd);if(ov.length&&!await xvAsk({title:"규정 초과",html:`${ov.map(esc).join("<br>")}<br><br>초과 사유를 영수증 '사용 목적'에 적었나요? 그대로 올리면 결재자에게 초과로 보여요.`,ok:"그대로 올리기"}))return}}
    apSubmitFlow(dd,{title:plan?apTK(dd)+" 계획 결재 올리기":(dd.type==="trip"?apTK(dd)+" 보고 · 지출결의 결재 올리기":"경비 정산 결재 올리기"),html:plan?`예상 경비 <b>${xvWon(xvDays(dd).reduce((a,y)=>a+xvEstSum(y),0))}</b> · 승인되면 다녀와서 보고서를 쓰고, 작성 완료 뒤 경비 정산으로 넘어가요.`:`영수증 ${R.length}장 · <b>${xvWon(xvSum(R))}</b>${(dd.cc||[]).length?` · 참조 ${esc((dd.cc_names||[]).join(", "))}`:""}<br>종이 영수증 원본은 경영지원팀에 따로 내 주세요.`});return}
  if(a==="del"&&d){if(!await xvAsk({title:"지우기",text:"이 문서를 지울까요? 넣은 영수증은 '정리 안 한 영수증'으로 남아요.",ok:"지우기",danger:1}))return;xvAct(async()=>{await api.apprDel(d.id);XV.doc=null},"지웠어요");return}
  if(a==="ask-ok"){const a2=XV.ask;xvAskDone(a2&&a2.input?(($("xpAskIn")||{}).value||""):true);return}
  if(a==="ask-no"){xvAskDone(a==="ask-no"&&XV.ask&&XV.ask.input?null:false);return}
  if(a==="xlsx"){xvXlsx();return}
  if(a==="ana-row"){XV.ana.drill=b.dataset.k===XV.ana.drill?null:b.dataset.k;xvRender();return}
  if(a==="conf-add"){XV.cf=XV.cf||xvConfDraft();XV.cf.accounts.push({name:"",code:"",hint:""});xvRender();return}
  if(a==="conf-del"){XV.cf=XV.cf||xvConfDraft();XV.cf.accounts.splice(+b.dataset.i,1);xvRender();return}
  if(a==="cfw-card-add"||a==="cfw-car-add"){XV.cf=XV.cf||xvConfDraft();xvConfSync(XV.cf);(a==="cfw-card-add"?XV.cf.wh.cards:XV.cf.wh.cars).push(a==="cfw-card-add"?{card4:"",name:""}:{name:""});xvRender();return}
  if(a==="cfw-del"){XV.cf=XV.cf||xvConfDraft();xvConfSync(XV.cf);XV.cf.wh[b.dataset.k].splice(+b.dataset.i,1);xvRender();return}
  if(a==="stf-pick"||a==="stf-del"||a==="stf-save"){const c=XP.conf||{};XV.stf=XV.stf||{staff:(c.acct_staff||[]).slice(),map:Object.assign({},c.acct_map||{})};const A=XV.stf;
    document.querySelectorAll("#expPage [data-stfm]").forEach(e=>{const p=A.staff.find(x=>x.email===e.value);if(p)A.map[e.dataset.stfm]={email:p.email,name:p.name};else delete A.map[e.dataset.stfm]});XV.stfOpen=!!(document.querySelector("#expPage [data-xv-stf]")||{}).open;
    if(a==="stf-pick"){const r=await F("orgPick",{max:20,have:A.staff,title:"전표 담당 (경영지원팀에서)"});if(!r)return;A.staff=r.map(p=>({email:String(p.email).toLowerCase(),name:p.name||p.email}));xvRender();toast("골랐어요 — [전표 담당 저장]을 눌러야 적용돼요");return}
    if(a==="stf-del"){A.staff.splice(+b.dataset.i,1);Object.keys(A.map).forEach(k=>{if(!A.staff.some(x=>x.email===A.map[k].email))delete A.map[k]});xvRender();return}
    try{await api.apprAcctConf(A.staff,A.map);XV.stf=null;await F("apprLoad",1);xvRender();toast("전표 담당을 저장했어요 (경영지원팀 사람만 들어가요)")}catch(e){toast(errText(e))}return}
  if(a==="cfw-pick"){XV.cf=XV.cf||xvConfDraft();xvConfSync(XV.cf);const k=b.dataset.k;const r=await F("orgPick",{max:60,have:XV.cf.wh[k]||[],title:k==="pan"?"800번대(판관) 쓰는 사람":"유류비를 차량유지비로"});if(!r)return;XV.cf.wh[k]=r.map(p=>({email:p.email,name:p.name||p.email}));xvRender();toast("골랐어요 — [설정 저장]을 눌러야 적용돼요");return}
  if(a==="cfw-pdel"){XV.cf=XV.cf||xvConfDraft();xvConfSync(XV.cf);XV.cf.wh[b.dataset.k].splice(+b.dataset.i,1);xvRender();return}
  if(a==="conf-save"){const C=XV.cf||xvConfDraft();xvConfSync(C);const acc=C.accounts.filter(x=>String(x.name).trim()).map(x=>({name:String(x.name).trim(),code:String(x.code||"").trim(),code_p:String(x.code_p||"").trim(),wh:String(x.wh||"").trim(),hint:String(x.hint||"").trim()}));
    const Wh=C.wh;Wh.cards=(Wh.cards||[]).filter(x=>x.card4||x.name).map(x=>({card4:String(x.card4||"").replace(/\D/g,"").slice(-4),name:x.name||""}));Wh.cars=(Wh.cars||[]).filter(x=>x.name);
    const p={accounts:acc,wh:Wh,flag_accounts:C.flag_accounts,flag_amount:xvNum(C.flag_amount)};   // 출장 규정은 ✍ 결재 › 규정에서 (v4.12)
    xvAct(async()=>{await api.apprConfSave(p);XV.cf=null},"설정을 저장했어요");return}}
function xvChange(e){const t=e.target;
  if(t.dataset.xvsel){XV.sel[t.dataset.xvsel]=t.checked;xvRender();return}
  if(t.dataset.xv==="acctper"){XV.acctPer=t.value;XV.sel={};xvRender();return}
  if(t.dataset.xvacc){const id=t.dataset.xvacc;xvAct(async()=>{await api.expRcptAcct(id,{account:t.value})},"계정과목을 바꿨어요");return}
  if(t.dataset.xvmemo){const id=t.dataset.xvmemo;xvAct(async()=>{await api.expRcptAcct(id,{memo:t.value.trim()})},"전표 적요를 바꿨어요");return}
  if(t.dataset.xvpaper){const id=t.dataset.xvpaper;xvAct(async()=>{await api.expRcptAcct(id,{paper:t.checked})},t.checked?"원본 제출로 표시했어요":"원본 제출 표시를 뺐어요");return}
  if(t.dataset.ana){XV.ana[t.dataset.ana]=t.type==="checkbox"?t.checked:t.value;XV.ana.drill=null;xvRender();return}
  if(t.dataset.rc==="account"){xvRcSync();xvRender();return}
  if(t.dataset.rc==="cat"||t.dataset.rc==="car"){xvRcSync();const r=XV.rc,prev=r._autoAcc;if(!r.account||r.account===prev||t.dataset.rc==="car"&&["차량유지비","여비교통비"].includes(r.account)){r.account=xvAutoAcc(r,xvRcDoc(r));r._autoAcc=r.account}xvRender();return}
  if(t.dataset.rc==="doc_id"){xvRcSync();xvRender();return}
  if(t.dataset.lg&&/\|(from|to)$/.test(t.dataset.lg)){xvInput(e);xvRender();return}
  if(t.dataset.al&&/\|(from|to)$/.test(t.dataset.al)){xvInput(e);xvRender();return}
  if(t.dataset.de!=null){xvInput(e);xvRender();return}
  if(t.dataset.dm!=null){const d=XV.doc&&xvDoc(XV.doc);if(d&&xpMine(d)&&xvOpen(d)){xvDayPatch(d,+t.dataset.dm,x=>{x.meals=+t.value;x.mealsSet=1});xvRender()}return}
  if(t.dataset.cff){XV.cf=XV.cf||xvConfDraft();xvConfSync(XV.cf);
    if(t.dataset.cff){XV.cf.flag_accounts=t.checked?[...new Set([...XV.cf.flag_accounts,t.dataset.cff])]:XV.cf.flag_accounts.filter(x=>x!==t.dataset.cff)}
    xvRender();return}
  xvInput(e)}
// 부가세 자동 (v4.10.0.5 사용자: "합계를 쓰면 부가세는 알아서") — 합계 ÷ 11, 부가세 칸을 직접 고치면 그 뒤로는 따라가지 않음 (면세면 0)
const xvVatOf=a=>Math.round((+a||0)/11);
function xvVatAuto(t,ev){const box=t.closest(".xp-modal");if(!box)return;const v=box.querySelector('[data-rc="vat"]'),a=box.querySelector('[data-rc="amount"]');if(!v||!a)return;
  if(t===v){if(ev&&ev.type!=="input")return;v.dataset.man=v.value.trim()===""?"":"1";if(XV.rc){XV.rc._vatMan=v.dataset.man==="1";XV.rc.vat=xvNum(v.value);XV.rc.extra=Object.assign({},XV.rc.extra||{},{vatm:XV.rc._vatMan||undefined})}return}
  if(t!==a||v.dataset.man==="1")return;const n=xvVatOf(xvNum(a.value));v.value=n?n.toLocaleString("ko-KR"):"";if(XV.rc){XV.rc.vat=n}}
function xvInput(e){const t=e.target,d=XV.doc&&xvDoc(XV.doc);if(t.dataset&&(t.dataset.rc==="amount"||t.dataset.rc==="vat"))xvVatAuto(t,e);if(t.dataset&&t.dataset.xvq){if(e.isComposing)return;XV.q=t.value;const pos=t.selectionStart;xvRender();const q=document.querySelector("#expPage [data-xvq]");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}return}
  if(t.dataset.rc&&["amount","vat"].includes(t.dataset.rc)&&e.type==="input"){const n=xvNum(t.value);const pos=t.value.length-t.selectionStart;t.value=n?n.toLocaleString("ko-KR"):"";try{const p=Math.max(0,t.value.length-pos);t.setSelectionRange(p,p)}catch(_){}return}
  if(t.dataset.cfa!=null){XV.cf=XV.cf||xvConfDraft();return}
  if(t.dataset.vno){const v=xvDoc(t.dataset.vno);if(v&&apVDraft(v)){v.data=Object.assign({},v.data,{no:t.value});XV.saving=true;clearTimeout(XV.save);XV.save=setTimeout(()=>xvVSave(v),600)}return}
  if(!d||!xpMine(d)||!xvOpen(d))return;
  if(t.dataset.al!=null){const [i,k]=t.dataset.al.split("|");xvActPatch(d,A=>{if(A[+i]){A[+i][k]=t.value;if(k==="from"&&(!A[+i].to||A[+i].to<t.value))A[+i].to=t.value}});if(k==="from"||k==="to"){clearTimeout(XV.rr);XV.rr=setTimeout(()=>{if(!document.activeElement||!document.activeElement.closest("#expPage [data-al]"))xvRender()},500)}return}
  if(t.dataset.drd!=null){const [dt,k]=t.dataset.drd.split("|");xvDayPatchD(d,dt,x=>{x[k]=t.value});return}
  if(t.dataset.f){const k=t.dataset.f;xvDocPatch(d,x=>{if(k==="title"||k==="proj_name")x[k]=t.value;else x.data=Object.assign({},x.data,{[k]:t.value})});return}
  if(t.dataset.fb){const k=t.dataset.fb,n=xvNum(t.value);if(e.type==="input"){t.value=n?n.toLocaleString("ko-KR"):""}
    xvDocPatch(d,x=>{const B=Object.assign({},(x.data||{}).bud||{},{[k]:n});const sum=["trans","stay","meal","etc"].reduce((a,z)=>a+(+B[z]||0),0);x.data=Object.assign({},x.data,{bud:B,budget:sum})});
    const tt=document.querySelector("#expPage .xp-tot b");if(tt){const B=(d.data||{}).bud||{};tt.textContent=xvWon(["trans","stay","meal","etc"].reduce((a,z)=>a+(+B[z]||0),0))}return}
  if(t.dataset.lg!=null){const [i,k]=t.dataset.lg.split("|");xvLegPatch(d,L=>{if(L[+i])L[+i][k]=t.value});if(k==="from"||k==="to"){clearTimeout(XV.rr);XV.rr=setTimeout(()=>{if(!document.activeElement||!document.activeElement.closest("#expPage [data-lg]"))xvRender()},700)}return}
  if(t.dataset.de!=null){const [i,k]=t.dataset.de.split("|"),n=xvNum(t.value);if(e.type==="input")t.value=n?n.toLocaleString("ko-KR"):"";xvDayPatch(d,+i,x=>{x.est[k]=n});return}
  if(t.dataset.dr!=null){const [i,k]=t.dataset.dr.split("|");xvDayPatch(d,+i,x=>{x[k]=t.value});return}
  if(t.dataset.rd!=null){const i=+t.dataset.rd,k=t.dataset.k;xvDocPatch(d,x=>{const rp=Object.assign({},(x.data||{}).report||{});const days=(rp.days&&rp.days.length?rp.days:[{d:(x.data||{}).from||"",place:"",text:""}]).map(y=>Object.assign({},y));if(!days[i])days[i]={d:"",place:"",text:""};days[i][k]=t.value;rp.days=days;x.data=Object.assign({},x.data,{report:rp})});return}
  if(t.dataset.rf){const k=t.dataset.rf;xvDocPatch(d,x=>{const rp=Object.assign({},(x.data||{}).report||{},{[k]:t.value});x.data=Object.assign({},x.data,{report:rp})});return}}
// 주간 업무에서 가져오기: 출장 기간이 걸친 주의 내 업무 (할 일 · 메모)
function xvFromWeekly(d){const x=d.data||{};if(!x.from)return [];const f=parseKey(x.from),t=parseKey(x.to||x.from),me=xpEm(),out=[];
  (st.items||[]).filter(i=>String(i._email||"").toLowerCase()===me).forEach(i=>Object.entries(i.weeks||{}).forEach(([wk,e])=>{const ws=parseKey(wk),we=addDays(ws,6);if(we<f||ws>t||!e||!e.task)return;
    const dd2=e.due&&e.due>=x.from&&e.due<=(x.to||x.from)?e.due:(e.start&&e.start>=x.from&&e.start<=(x.to||x.from)?e.start:(wk<x.from?x.from:wk));out.push({d:dd2,place:i.customer||"",text:`${i.customer?i.customer+" · ":""}${i.project?i.project+" — ":""}${e.task}`})}));
  return out.slice(0,20)}
// ---------- 인쇄 (결재란 · 계획 · 보고서 · 지출 내역 · 영수증 사진) ----------
async function xvPrint(d,V){const dd=d.data||{},R=xvRcOf(d.id),L=d.line||[],trip=d.type==="trip",rp=dd.report||{},days=trip?xvDays(d):[],rdays=trip?xvRDays(d):[],A2=trip?xvActLegs(d):[],P=xvProjs(d),legs=dd.legs||[],VL=V?(V.line||[]):[];
  for(const r of R)if(r.img&&!XV.url[r.img])try{XV.url[r.img]=await api.expImgUrl(r.img)}catch(_){}
  const box=$("xpPrint")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"xpPrint"}));
  const Ls=(d.data||{}).lines||{},lab=c=>c.k==="check"?"확인":c.k==="final"?"대표이사":c.k==="add"?"추가":XP_K[c.k]||c.k,ac=(d.data||{}).acct;
  const cols=d.phase==="plan"?[["담당",{by_name:d.owner_name,at:d.submitted_at,st:"ok"}],...((Ls.plan&&!L.length?Ls.plan:L)).map(c=>[lab(c),c])]
    :[["담당",{by_name:d.owner_name,at:d.submitted_at,st:"ok"}],...(Ls.settle||(d.phase==="settle"?L:[])).map(c=>[lab(c),c]),...(V?[["전표 담당",{by_name:V.owner_name,at:V.submitted_at,st:V.submitted_at?"ok":""}],...VL.map(c=>[lab(c),c])]:ac?[["경영지원",{by_name:ac.name,at:ac.at,st:"ok"}]]:[])],N=v=>(+v||0).toLocaleString("ko-KR");
  const rcRows=L2=>L2.map(r=>`<tr><td>${R.indexOf(r)+1}</td><td>${esc(r.day||"")}</td><td>${trip?xvCatLbl(r):""}</td><td>${esc(r.merchant)}</td><td>${esc(r.account)}</td><td>${esc(r.purpose)}${r.attendees?" ("+esc(r.attendees)+")":""}</td><td>${esc(r.proj_name||"")}</td><td>${XV_PAY[r.pay]||""}${r.card4?" "+esc(r.card4):""}</td><td>${r.paper?"✓":""}</td><td class="r">${N(r.amount)}</td></tr>`).join("");
  box.innerHTML=`<div class="xpp"><div class="xpp-h"><h1>${trip?(d.phase==="plan"?apTK(d)+" 계획서":apTK(d)+" 보고 · 지출결의서"):"경비 지출결의서"}</h1>
    <table class="xpp-sign"><tr>${cols.map(([k])=>`<th>${esc(k)}</th>`).join("")}</tr><tr>${cols.map(([,c])=>`<td>${c.st==="ok"?`<b>${esc(c.by_name||c.name||"")}</b><small>${esc(xvD(c.at))}</small>`:c.st==="back"?"반려":""}</td>`).join("")}</tr></table></div>
    <table class="xpp-t">${d.docno||(V&&V.docno)?`<tr><th>문서 번호</th><td colspan="3">${esc(d.docno||"")}${V&&V.docno?` · 전표 ${esc(V.docno)}`:""}</td></tr>`:""}<tr><th>제목</th><td colspan="3">${esc(d.title)}</td></tr><tr><th>작성</th><td>${esc(d.owner_name)} (${esc(xvTeamNm(d.team_id))})</td><th>사업</th><td>${esc(P.map(p=>p.name+(p.code?" ("+p.code+")":"")).join(", ")||"-")}</td></tr>
      ${trip?`<tr><th>기간</th><td>${esc(dd.from||"")}${dd.to&&dd.to!==dd.from?" ~ "+esc(dd.to):""} (${days.length}일)</td><th>동행</th><td>${esc([((dd.with||[]).map(w=>w.name).join(", ")),dd.with_ext].filter(Boolean).join(" / ")||"-")} · 규정 ${xvPpl(d)}명</td></tr><tr><th>목적</th><td colspan="3" class="pre">${esc(dd.purpose||"")}</td></tr>`:""}
      ${(dd.voucher||{}).no||(V&&(V.data||{}).no)?`<tr><th>전표 번호</th><td colspan="3">${esc((dd.voucher||{}).no||V.data.no)}</td></tr>`:""}${(d.cc_names||[]).length?`<tr><th>참조</th><td colspan="3">${esc(d.cc_names.join(", "))}</td></tr>`:""}</table>${cols.some(([,c])=>c.note)?`<h2>결재 의견</h2><table class="xpp-t">${cols.map(([,c])=>c).filter(c=>c.note).map(c=>`<tr><th>${esc(c.by_name||"")}</th><td>${esc(c.note)}</td></tr>`).join("")}</table>`:""}
    ${trip?`<h2>방문 일정</h2><table class="xpp-t"><tr><th>기간</th><th>장소</th><th>방문처</th><th>목적</th></tr>${legs.map(l=>`<tr><td>${esc(l.from||"")}${l.to&&l.to!==l.from?" ~ "+esc(l.to):""}</td><td>${esc(l.place||"")}</td><td>${esc(l.cust||"")}</td><td>${esc(l.purpose||"")}</td></tr>`).join("")}</table>
      <h2>일자별 경비 <small>(예상 / ${xvAfterPlan(d)?"실제":"—"})</small></h2><table class="xpp-t"><tr><th>일자</th>${XV_CAT.map(([,l])=>`<th class="r">${l}</th>`).join("")}<th class="r">합계</th></tr>${days.map((x,i)=>{const A=xvDayAct(R,x.d),E=x.est||{};return `<tr><td>${i+1}일차 ${esc(x.d)}</td>${XV_CAT.map(([k])=>`<td class="r">${N(E[k])}${xvAfterPlan(d)?` / ${N(A[k])}`:""}</td>`).join("")}<td class="r">${N(xvEstSum(x))}${xvAfterPlan(d)?` / ${N(XV_CAT.reduce((a,[k])=>a+A[k],0))}`:""}</td></tr>`}).join("")}</table>
      ${xvAfterPlan(d)&&xvActDiff(d).n?`<h2>실제 일정 <small>(계획과 다름 ${xvActDiff(d).n}건)</small></h2><table class="xpp-t"><tr><th>기간</th><th>장소</th><th>방문처</th><th>비고</th></tr>${A2.map((l,i)=>`<tr><td>${esc(l.from||"")}${l.to&&l.to!==l.from?" ~ "+esc(l.to):""}</td><td>${esc(l.place||"")}</td><td>${esc(l.cust||"")}</td><td>${xvActDiff(d).rows[i].join(" · ")}</td></tr>`).join("")}</table>`:""}
      ${xvAfterPlan(d)?`<h2>출장 보고</h2><table class="xpp-t"><tr><th style="width:110px">일자</th><th style="width:170px">만난 분</th><th>내용</th></tr>${rdays.map((x,i)=>`<tr><td>${i+1}일차 ${esc(x.d)}</td><td>${esc(x.place||"")}</td><td class="pre">${esc(x.text||"")}</td></tr>`).join("")}<tr><th>종합 결과</th><td colspan="2" class="pre">${esc(rp.result||"")}</td></tr><tr><th>후속 조치</th><td colspan="2" class="pre">${esc(rp.follow||"")}</td></tr></table>${xvOver(d).length?`<p>규정 초과: ${xvOver(d).map(esc).join(" · ")}</p>`:""}`:""}`:""}
    ${R.length?`<h2>지출 내역</h2><table class="xpp-t"><tr><th>No</th><th>날짜</th><th>구분</th><th>가맹점</th><th>계정과목</th><th>목적</th><th>사업</th><th>결제</th><th>원본</th><th class="r">금액</th></tr>${rcRows(R)}<tr><th colspan="9">합계</th><th class="r">${N(xvSum(R))}</th></tr></table>
      <h2>영수증 사진</h2><div class="xpp-imgs">${R.filter(r=>r.img&&XV.url[r.img]).map(r=>`<figure><img src="${XV.url[r.img]}" alt=""><figcaption>${R.indexOf(r)+1}. ${esc(r.merchant)} · ${N(r.amount)}원</figcaption></figure>`).join("")}</div>`:""}
    <p class="xpp-foot">rhy:se 경비 · 출장 · 출력 ${esc(fmtDT(new Date().toISOString()))}</p></div>`;
  document.documentElement.classList.add("xp-printing");const done=()=>{document.documentElement.classList.remove("xp-printing");removeEventListener("afterprint",done)};addEventListener("afterprint",done);
  const imgs=[...box.querySelectorAll("img")];await Promise.all(imgs.map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,4000)})));window.print();setTimeout(done,1500)}
// ---------- 위하고 일반전표 업로드 엑셀 (12/21 경영지원팀 양식 '전표입력' 12칸) ----------
//   전표 날짜 = 영수증 날짜 · 법인카드는 영수증 한 장에 전표 한 건(차변 비용 / 대변 253 미지급금 · 거래처 = 카드)
//   개인 카드 · 현금은 사람 · 날짜별로 한 전표(차변 여러 줄 / 대변 미지급금 한 줄 · 거래처 = 직원 이름) · 부가세 나누지 않음 · 거래처코드 비움(나중에)
function xvWhCard(r){const W=xvWH(),c=(W.cards||[]).find(x=>x.card4&&x.card4===r.card4);return c?c.name:(r.card4?`${W.card_pre}(${r.card4})`:W.card_pre)}
function xvWhRows(docs){const W=xvWH(),rows=[],warn={code:0,day:0,amt:0};const all=[];docs.forEach(d=>xvRcOf(d.id).forEach(r=>all.push({r,d})));
  all.sort((a,b)=>String(a.r.day||"").localeCompare(String(b.r.day||""))||String(a.r.owner_name||"").localeCompare(String(b.r.owner_name||"")));
  const md=r=>{const m=String(r.day||"").match(/^\d{4}-(\d\d)-(\d\d)$/);return m?[+m[1],+m[2]]:["",""]};
  const dep=r=>{const x=(W.depts||{})[r.team_id||""]||{};return x.code?[x.code,x.name||xvTeamNm(r.team_id)]:["",""]};
  const dr=({r,d})=>{const c=xvAccCode(r),amt=+r.amount||0;if(!c.code)warn.code++;if(!r.day)warn.day++;if(!amt)warn.amt++;return [...md(r),"차변",c.code,c.name,"",r.merchant||"",xvMemo(r,d),amt,0,...dep(r)]};
  const cr=(r,amt,who,memo)=>[...md(r),"대변",W.ap_code||"253",W.ap_name||"미지급금","",who,memo,0,amt,...dep(r)];
  const grp={};
  all.forEach(x=>{if(x.r.pay==="corp"){rows.push(dr(x),cr(x.r,+x.r.amount||0,xvWhCard(x.r),xvMemo(x.r,x.d)));return}
    const k=(x.r.owner_email||"")+"|"+(x.r.day||"");if(!grp[k]){grp[k]=[];grp[k].at=rows.length;rows.push(null)}grp[k].push(x)});
  // 개인 비용 묶음은 그 날짜 자리에 넣음
  Object.values(grp).sort((a,b)=>b.at-a.at).forEach(L=>{const r0=L[0].r,sum=L.reduce((a,x)=>a+(+x.r.amount||0),0),memos=[...new Set(L.map(x=>xvMemo(x.r,x.d)))];
    rows.splice(L.at,1,...L.map(dr),cr(r0,sum,r0.owner_name||"",memos.length>2?memos.slice(0,2).join(" · ")+" 외":memos.join(" · ")))});
  return {rows,warn}}
async function xvXlsx(){const D=xvDocs().filter(d=>d.status==="done"&&(XV.acctPer==="all"||String(d.done_at||"").startsWith(XV.acctPer)));const pick=D.filter(d=>XV.sel[d.id]),docs=pick.length?pick:D;
  if(!docs.length){toast("내려받을 정산이 없어요");return}
  const {rows,warn}=xvWhRows(docs);if(!rows.length){toast("영수증이 없어요");return}
  if((warn.code||warn.day||warn.amt)&&!await xvAsk({title:"위하고 엑셀 확인",html:[warn.code?`계정 코드가 없는 줄 <b>${warn.code}</b>개 (경비 설정 › 계정과목에서 코드를 넣어 주세요)`:"",warn.day?`날짜가 없는 영수증 <b>${warn.day}</b>장`:"",warn.amt?`금액이 0원인 영수증 <b>${warn.amt}</b>장`:""].filter(Boolean).join("<br>")+"<br><br>그대로 내려받을까요?",ok:"내려받기"}))return;
  const H=["월","일","구분","계정과목코드","계정과목","거래처코드","거래처명","적요명","차변(출금)","대변(입금)","부서코드","부서명"];
  const W=[8,8,12,17,23,17,25,42,19,19,15,23],TXT=new Set([3,5,10]);
  const x=s=>String(s==null?"":s).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"");
  const col=i=>(i>=26?String.fromCharCode(64+Math.floor(i/26)):"")+String.fromCharCode(65+i%26);
  const cell=(r,i,v,s)=>typeof v==="number"&&!TXT.has(i)?`<c r="${col(i)}${r}"${s?` s="${s}"`:""}><v>${v}</v></c>`:`<c r="${col(i)}${r}" t="inlineStr"${s?` s="${s}"`:""}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${W.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData><row r="1">${H.map((h,i)=>cell(1,i,h,1)).join("")}</row>${rows.map((v,j)=>`<row r="${j+2}">${v.map((s,i)=>cell(j+2,i,s,typeof s==="number"?2:0)).join("")}</row>`).join("")}</sheetData></worksheet>`;
  const enc=new TextEncoder(),files=[["[Content_Types].xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="전표입력" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDF3EC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ["xl/worksheets/sheet1.xml",sheet]];
  const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})(),crc=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
  const parts=[],cen=[];let off=0;for(const [name,text] of files){const nb=enc.encode(name),db=enc.encode(text),cr=crc(db),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,cr,true);h.setUint32(18,db.length,true);h.setUint32(22,db.length,true);h.setUint16(26,nb.length,true);parts.push(new Uint8Array(h.buffer),nb,db);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint32(16,cr,true);c.setUint32(20,db.length,true);c.setUint32(24,db.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);cen.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+db.length}
  const cs=cen.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  const blob=new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  const dt=new Date(),fn=`위하고_일반전표_${XV.acctPer==="all"?"전체":XV.acctPer}_${dt.getFullYear()}${String(dt.getMonth()+1).padStart(2,"0")}${String(dt.getDate()).padStart(2,"0")}.xlsx`;
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);toast(`위하고 업로드 엑셀을 받았어요 (전표 ${rows.length}줄)`)}
// ---------- 경비 분석 (대표이사 = 전체 · 상위 조직장 = 자기 본부) ----------
const XV_AX={team:"조직",person:"사람",proj:"사업",acct:"계정과목"};
function xvPer(k){const n=new Date(),y=n.getFullYear(),m=n.getMonth(),f=(Y,M)=>`${Y}-${String(M+1).padStart(2,"0")}-01`,last=(Y,M)=>keyOf(new Date(Y,M+1,0));
  if(k==="m0")return [f(y,m),last(y,m),"이번 달",[f(y,m-1),last(y,m-1)]];if(k==="m1"){const d=new Date(y,m-1,1);return [f(d.getFullYear(),d.getMonth()),last(d.getFullYear(),d.getMonth()),"지난달",[f(d.getFullYear(),d.getMonth()-1),last(d.getFullYear(),d.getMonth()-1)]]}
  if(k==="q")return [f(new Date(y,m-2,1).getFullYear(),new Date(y,m-2,1).getMonth()),last(y,m),"최근 3개월",null];return [`${y}-01-01`,`${y}-12-31`,`${y}년`,[`${y-1}-01-01`,keyOf(new Date(y-1,m,n.getDate()))]]}
function xvAnaRows(from,to){const A=XV.ana,ok=new Set(xvDocs().filter(d=>d.status==="done"||(A.incl&&d.status==="settle")).map(d=>d.id)),byD=new Map(xvDocs().map(d=>[d.id,d]));
  const out=[];(XP.rcpts||[]).filter(r=>r.doc_id&&ok.has(r.doc_id)&&r.day&&r.day>=from&&r.day<=to).forEach(r=>{const d=byD.get(r.doc_id),P=xvProjs(d),base={_d:d,_team:xvTeamNm(d.team_id)||"(팀 없음)",_person:d.owner_name,_acct:r.account||"(계정 없음)"};
    if((!r.proj_name||r.proj_name==="공통")&&P.length>1){const sh=(+r.amount||0)/P.length;P.forEach(p=>out.push(Object.assign({},r,base,{amount:sh,_proj:p.name,_split:1})))}   // 공통 경비 = 출장의 사업들에 똑같이
    else out.push(Object.assign({},r,base,{_proj:(r.proj_name&&r.proj_name!=="공통"?r.proj_name:(P[0]||{}).name)||d.proj_name||"(사업 없음)"}))});
  return out}
const xvAxV=(r,k)=>k==="team"?r._team:k==="person"?r._person:k==="proj"?r._proj:r._acct;
function xvSmWon(name){try{if(typeof SM==="undefined"||!SM.data)return null;const o=(SM.data.opps||[]).find(x=>x.name===name||((x.data||{}).no&&(x.data||{}).no===name));if(!o)return null;const D=o.data||{};return {won:o.stage==="won"?+((D.won||{}).amount||D.amount||0):0,target:+(D.amount||0),stage:o.stage,no:D.no||""}}catch(_){return null}}
function xvAnaHtml(){const A=XV.ana,[from,to,lab,prev]=xvPer(A.per),R=xvAnaRows(from,to),P=prev?xvAnaRows(prev[0],prev[1]):null,M=XP.me||{};
  const tot=xvSum(R),ptot=P?xvSum(P):null,docs=new Set(R.map(r=>r.doc_id)),trips=[...docs].filter(id=>(xvDoc(id)||{}).type==="trip").length,ppl=new Set(R.map(r=>r._person)).size;
  const grp=(L,k)=>{const m=new Map();L.forEach(r=>{const v=xvAxV(r,k);m.set(v,(m.get(v)||0)+(+r.amount||0))});return [...m.entries()].sort((a,b)=>b[1]-a[1])};
  const rowsG=grp(R,A.rows),colsG=A.cols==="none"||A.cols===A.rows?[]:grp(R,A.cols),topC=colsG.slice(0,5).map(x=>x[0]),hasEtc=colsG.length>5,max=Math.max(1,...rowsG.map(x=>x[1]));
  const cellSum=(rk,ck)=>R.filter(r=>xvAxV(r,A.rows)===rk&&(ck==="__etc"?!topC.includes(xvAxV(r,A.cols)):xvAxV(r,A.cols)===ck)).reduce((a,r)=>a+(+r.amount||0),0);
  const sel=(k,opts)=>`<select data-ana="${k}" aria-label="${k}">${opts.map(([v,l])=>`<option value="${v}"${A[k]===v?" selected":""}>${l}</option>`).join("")}</select>`;
  const diff=ptot!=null&&ptot>0?Math.round((tot-ptot)/ptot*100):null;
  const extra=k=>{if(A.rows==="person"){const L=R.filter(r=>r._person===k),pj=grp(L,"proj").filter(x=>x[0]!=="(사업 없음)");return `<small class="dim">${pj.length?`사업 ${pj.length}개 · 가장 많이: ${esc(pj[0][0])}`:"사업 연결 없음"}</small>`}
    if(A.rows==="proj"){const s=xvSmWon(k),L=R.filter(r=>r._proj===k),n=new Set(L.map(r=>r._person)).size;return `<small class="dim">${n}명${s?` · ${s.won?`수주 ${xvWon(s.won)} · 경비 비율 ${(L.reduce((a,r)=>a+(+r.amount||0),0)/s.won*100).toFixed(1)}%`:`S&amp;M ${esc({lead:"발굴",req:"RFQ",quote:"견적",bid:"입찰",nego:"협상",won:"수주",lost:"실주",hold:"보류",stop:"중단"}[s.stage]||s.stage)}${s.target?` · 목표 ${xvWon(s.target)}`:""}`}`:""}</small>`}return ""};
  const drill=A.drill?R.filter(r=>xvAxV(r,A.rows)===A.drill).sort((a,b)=>(+b.amount||0)-(+a.amount||0)):[];
  return `<p class="fl-lead">${M.ceo?"회사 전체":"내가 맡은 조직"}의 정산된 경비예요. 사람 · 조직 비교는 이 화면에서만 보이고, <b>사업</b>을 같이 놓고 보세요 — 출장이 많은 사람이 그만큼 사업을 만들고 있는지 함께 봐야 해요.</p>
    <div class="xp-anabar">${sel("per",[["m0","이번 달"],["m1","지난달"],["q","최근 3개월"],["y","올해"]])}
      <span>줄</span>${sel("rows",Object.entries(XV_AX))}<span>× 칸</span>${sel("cols",[["none","없음"],...Object.entries(XV_AX).filter(([k])=>k!==A.rows)])}
      <label class="coev"><input type="checkbox" data-ana="incl"${A.incl?" checked":""}> 결재 중 포함</label></div>
    <div class="xp-kpis"><div><small>${esc(lab)} 경비</small><b>${xvWon(tot)}</b>${diff!=null?`<em class="${diff>0?"up":"dn"}">${prev&&A.per==="y"?"작년 같은 기간":"지난 기간"} 대비 ${diff>0?"+":""}${diff}%</em>`:""}</div><div><small>정산</small><b>${docs.size}건</b><em>출장 ${trips}건</em></div><div><small>사람</small><b>${ppl}명</b></div><div><small>영수증</small><b>${new Set(R.map(r=>r.id)).size}장</b></div></div>
    ${R.length?`<div class="xp-anatb" role="table"><div class="xp-ar head" role="row"><span role="columnheader">${XV_AX[A.rows]}</span>${topC.map(c=>`<span role="columnheader" class="n" title="${esc(c)}">${esc(c)}</span>`).join("")}${hasEtc?`<span class="n" role="columnheader">그 밖</span>`:""}<span class="n" role="columnheader">합계</span></div>
      ${rowsG.map(([k,v])=>`<div class="xp-ar${A.drill===k?" on":""}" role="row" data-xv="ana-row" data-k="${esc(k)}" tabindex="0"><span class="xp-al" role="cell"><b>${esc(k)}</b>${extra(k)}<i class="xp-bar" style="width:${(v/max*100).toFixed(1)}%"></i></span>${topC.map(c=>{const s=cellSum(k,c);return `<span class="n" role="cell">${s?(s/1000).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g,",")+"천":"-"}</span>`}).join("")}${hasEtc?`<span class="n" role="cell">${(()=>{const s=cellSum(k,"__etc");return s?(s/1000).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g,",")+"천":"-"})()}</span>`:""}<span class="n b" role="cell">${xvWon(v)}</span></div>
        ${A.drill===k?`<div class="xp-drill">${drill.slice(0,60).map(r=>`<button type="button" class="xp-dr" data-xv="doc" data-id="${esc(r.doc_id)}"><span>${esc(xvD(r.day))}</span><span>${esc(r._person)}</span><span>${esc(r.merchant)}</span><span>${esc(r._acct)}</span><span class="dim">${esc(r._proj)}</span><b>${xvWon(r.amount)}</b></button>`).join("")}${drill.length>60?`<p class="dim">… ${drill.length-60}장 더</p>`:""}</div>`:""}`).join("")}</div>
      <p class="hint">줄을 누르면 그 안의 영수증이 보이고, 영수증을 누르면 정산 문서로 가요. 칸 숫자는 천 원 단위예요.</p>`:`<div class="xp-none">${esc(lab)}에 정산된 경비가 없어요${A.incl?"":" — '결재 중 포함'을 켜 보세요"}</div>`}`}
// ---------- 설정 ----------
function xvConfDraft(){const C=XP.conf||{},Ru=xvRule();return {rule_meal:Ru.meal,rule_snack:Ru.snack,rule_stay:Ru.stay,accounts:xvAccts().map(a=>Object.assign({},a)),flag_accounts:[...(C.flag_accounts||["접대비"])],flag_amount:C.flag_amount||"",wh:JSON.parse(JSON.stringify(xvWH()))}}
function xvConfSync(C){document.querySelectorAll("#expPage [data-cfa]").forEach(e=>{const [i,k]=e.dataset.cfa.split("|");if(C.accounts[+i])C.accounts[+i][k]=e.value});
  const W=C.wh;document.querySelectorAll("#expPage [data-cfw]").forEach(e=>{W[e.dataset.cfw]=e.value.trim()});
  document.querySelectorAll("#expPage [data-cfcard]").forEach(e=>{const [i,k]=e.dataset.cfcard.split("|");if(W.cards[+i])W.cards[+i][k]=e.value.trim()});
  document.querySelectorAll("#expPage [data-cfcar]").forEach(e=>{const i=+e.dataset.cfcar;if(W.cars[i])W.cars[i].name=e.value.trim()});
  document.querySelectorAll("#expPage [data-cfdept]").forEach(e=>{const [t,k]=e.dataset.cfdept.split("|");W.depts[t]=Object.assign({},W.depts[t]||{},{[k]:e.value.trim()})});const fa=$("xpFlagAmt");if(fa)C.flag_amount=fa.value;["rule_meal","rule_snack","rule_stay"].forEach(k=>{const e=document.querySelector(`#expPage [data-cfr="${k}"]`);if(e)C[k]=xvNum(e.value)})}
// 위하고 전표 연결 (12/21 경영지원팀): 미지급금 · 법인카드 거래처 이름 · 법인차량 · 800번대 사람 · 유류비 차량유지비 사람 · 부서코드
function xvConfWhHtml(C){const W=C.wh,T=[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));
  const chips=k=>`<div class="xp-chips">${(W[k]||[]).map((p,i)=>`<span class="xp-chip">${esc(p.name||p.email)}<button type="button" data-xv="cfw-pdel" data-k="${k}" data-i="${i}" aria-label="빼기">✕</button></span>`).join("")||`<span class="dim">없음</span>`}<button type="button" class="btn sm" data-xv="cfw-pick" data-k="${k}">🏢 조직도에서 고르기</button></div>`;
  return `<section class="xp-sec xp-box"><h3>위하고 전표 연결</h3><p class="hint">🧾 전표 처리 › [위하고 업로드 엑셀]이 이 값으로 만들어져요. 전표 날짜 = 영수증 날짜, 대변은 미지급금, 법인카드는 영수증 한 장에 전표 한 건, 개인 카드 · 현금은 사람 · 날짜별로 묶어요. 부가세는 나누지 않고, 거래처코드는 비워요.</p>
    <div class="xp-grid"><label class="xp-f"><span>대변 계정 코드</span><input data-cfw="ap_code" value="${esc(W.ap_code||"")}" class="xp-cfc"></label><label class="xp-f"><span>대변 계정 이름</span><input data-cfw="ap_name" value="${esc(W.ap_name||"")}"></label><label class="xp-f"><span>법인카드 거래처 기본 이름</span><input data-cfw="card_pre" value="${esc(W.card_pre||"")}" placeholder="기업비씨카드"><small class="dim">목록에 없는 카드는 '이름(끝 4자리)'</small></label></div>
    <h4 class="xp-h4">800번대(판관) 쓰는 사람 <small class="dim">나머지는 모두 500번대(제조)</small></h4>${chips("pan")}
    <h4 class="xp-h4">유류비를 차량유지비로 <small class="dim">개인 차량이어도 차량유지비 (예: 대표이사 · 임원)</small></h4>${chips("fuel")}
    <h4 class="xp-h4">법인카드 <small class="dim">끝 4자리 → 위하고 거래처 이름</small></h4>
    <div class="xp-cfacc">${(W.cards||[]).map((c,i)=>`<div class="xp-cfr"><input class="xp-cfc" data-cfcard="${i}|card4" value="${esc(c.card4||"")}" placeholder="끝 4자리" inputmode="numeric" maxlength="4"><input data-cfcard="${i}|name" value="${esc(c.name||"")}" placeholder="예: 기업비씨카드(1995)"><button type="button" class="xp-x" data-xv="cfw-del" data-k="cards" data-i="${i}" aria-label="빼기">${xvSvg("x",14)}</button></div>`).join("")}</div><button type="button" class="btn sm" data-xv="cfw-card-add">＋ 법인카드</button>
    <h4 class="xp-h4">법인차량 <small class="dim">유류 영수증에서 고르면 차량유지비 · 적요에 차량 이름</small></h4>
    <div class="xp-cfacc">${(W.cars||[]).map((c,i)=>`<div class="xp-cfr"><input data-cfcar="${i}" value="${esc(c.name||"")}" placeholder="예: 투싼(9332)"><button type="button" class="xp-x" data-xv="cfw-del" data-k="cars" data-i="${i}" aria-label="빼기">${xvSvg("x",14)}</button></div>`).join("")}</div><button type="button" class="btn sm" data-xv="cfw-car-add">＋ 법인차량</button>
    <details class="xp-fold2"><summary><h4 class="xp-h4" style="display:inline">부서코드 <small class="dim">위하고 부서를 쓸 때만 · 비우면 부서 칸도 비움</small></h4></summary>
    <table class="xp-mtb">${T.map(t=>{const x=(W.depts||{})[t.id]||{};return `<tr><td>${esc(t.name)}</td><td><input class="xp-cfc" data-cfdept="${esc(t.id)}|code" value="${esc(x.code||"")}" placeholder="부서코드"></td><td><input data-cfdept="${esc(t.id)}|name" value="${esc(x.name||"")}" placeholder="${esc(t.name)}"></td></tr>`}).join("")}</table></details></section>`}
// 전표 담당 (v4.11 · SQL 49): 경영지원팀장 · 대표이사가 정함 — 담당자 목록 · 부서별 기본 담당(송부되면 그 사람에게 바로 배정)
function xvStaffHtml(){const M=XP.me||{};if(!M.v49)return "";const c=XP.conf||{},A=XV.stf||{staff:(c.acct_staff||[]).slice(),map:Object.assign({},c.acct_map||{})},can=!!M.acct_lead;
  const T=[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));
  return `<section class="xp-sec xp-box"><h3>🧾 전표 담당</h3><p class="hint">송부된 경비를 접수할 사람이에요. <b>지정한 사람만</b> 접수하고, 전표 결재는 그 사람 위로(경영지원팀장 → 대표이사) 올라가요. 비워 두면 대표이사를 뺀 경영지원팀 누구나 접수해요. <b>부서별 기본 담당</b>을 정하면 작성자가 보내는 순간 그 사람에게 바로 배정되고 🔔가 가요. ${can?"":"경영지원팀장 · 대표이사가 정해요."}</p>
    <div class="xp-chips">${A.staff.map((p,i)=>`<span class="xp-chip">${esc(p.name||p.email)}${can?`<button type="button" data-xv="stf-del" data-i="${i}" aria-label="빼기">✕</button>`:""}</span>`).join("")||`<span class="dim">지정 없음 — 대표이사를 뺀 경영지원팀 누구나</span>`}${can?`<button type="button" class="btn sm" data-xv="stf-pick">🏢 담당 고르기</button>`:""}</div>
    ${A.staff.length?`<details class="xp-fold" style="margin-top:10px"${XV.stfOpen?" open":""} data-xv-stf="1"><summary>부서별 기본 담당 <span class="dim">${Object.keys(A.map).length}개 부서</span></summary>
      <div class="xp-stfmap">${T.map(t=>`<label class="xp-f"><span>${esc(t.name)}</span><select data-stfm="${esc(t.id)}"${can?"":" disabled"}><option value="">정하지 않음 (누구나)</option>${A.staff.map(p=>`<option value="${esc(p.email)}"${(A.map[t.id]||{}).email===p.email?" selected":""}>${esc(p.name||p.email)}</option>`).join("")}</select></label>`).join("")}</div></details>`:""}
    ${can?`<div class="xp-stfsave"><button type="button" class="btn primary sm" data-xv="stf-save">전표 담당 저장</button></div>`:""}</section>`}
function xvConfHtml(){const C=XV.cf||xvConfDraft(),M=XP.me||{},big=M.ceo||M.admin,T=[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko")),auto=(XP.conf||{}).acct_team_ids||[];
  return `${xvStaffHtml()}<section class="xp-sec xp-box"><h3>계정과목</h3><p class="hint">영수증에서 고르는 목록이에요. <b>제조 코드(500번대)</b>가 기본이고, 아래 '800번대 쓰는 사람'은 <b>판관 코드</b>로 나가요. 한쪽 코드만 있으면 누구나 그 코드(예: 운반비 524 · 접대비 813). 영수증 구분을 고르면 회사 규칙대로 계정이 저절로 골라져요.</p>
      <div class="xp-cfacc">${C.accounts.map((a,i)=>`<div class="xp-cfr"><input data-cfa="${i}|name" value="${esc(a.name)}" placeholder="계정과목" aria-label="계정과목"><input data-cfa="${i}|code" value="${esc(a.code||"")}" placeholder="제조 코드" aria-label="제조 코드 (500번대)" class="xp-cfc"><input data-cfa="${i}|code_p" value="${esc(a.code_p||"")}" placeholder="판관 코드" aria-label="판관 코드 (800번대)" class="xp-cfc"><input data-cfa="${i}|wh" value="${esc(a.wh||"")}" placeholder="위하고 이름 (다를 때)" aria-label="위하고 계정 이름"><input data-cfa="${i}|hint" value="${esc(a.hint||"")}" placeholder="설명 (예: 출장 교통 · 숙박)" aria-label="설명"><label class="coev" title="대표이사 결재 때 살펴볼 영수증으로 표시"><input type="checkbox" data-cff="${esc(a.name)}"${C.flag_accounts.includes(a.name)?" checked":""}> 살펴보기</label><button type="button" class="xp-x" data-xv="conf-del" data-i="${i}" aria-label="빼기">${xvSvg("x",14)}</button></div>`).join("")}</div>
      <button type="button" class="btn sm" data-xv="conf-add">＋ 계정과목</button>
      <label class="xp-f" style="max-width:280px;margin-top:12px"><span>한 장 금액이 이 이상이면 살펴보기 표시</span><input id="xpFlagAmt" inputmode="numeric" value="${esc(C.flag_amount||"")}" placeholder="예: 300000"></label></section>
    ${xvConfWhHtml(C)}
    ${big?`<section class="xp-sec xp-box"><h3>경영지원팀 · 사용 조직 · 전결 규정 · 출장 규정</h3><p class="hint">✍ 결재 › 규정에서 정해요 (모든 결재 문서에 같이 적용).</p><button type="button" class="btn sm" data-xv="go-appr-rules">✍ 규정 열기</button></section>`:""}
    <div class="xp-foot"><button type="button" class="btn primary" data-xv="conf-save">회계 설정 저장</button></div>`}
