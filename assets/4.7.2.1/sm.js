/* rhy:se Weekly Plan — 📈 Sales & Marketing 화면 (sm.js, v4.7.0, 12/15 · 열 때 불러옴)
   12/15 사용자 결정 (세 번째 모양):
   · 위쪽 흐름 띠(늘 보임): 계획 중 → 수주 → 수주잔고 → 매출 (누르면 그 탭 · 그 줄로)
   · 탭 3개: 수주계획 · 연간 계획 · 매출 관리 — 엑셀 격자 대신 rhy:se 처럼 고객사 띠 아래 줄 목록, 줄을 누르면 그 자리에서 펼쳐 고침
   · 수주계획 줄 = 펼치면 ① 정보 ② 활동 ③ 결과 (12/15 밤 사용자: 정보 → 활동 → 결과 → 매출)
       data = {amount(예상 금액), close(예상 수주월), deliv(예상 납품 시기 YYYY-MM), plan_year(올해 계획에 넣기), note, cust:{contact, dept, title, phone, email, po, end_user},
       acts:[{id,date,kind,title,done}] (가장 가까운 예정 = 줄 맨 뒤 · 예전 next_task/next_date 는 활동 한 줄로 읽음),
       won:{date(계약일), amount(계약 금액), contract_no, ctype, due, delivery, pay:{adv,mid,bal,note}, pay_days, escal, bond_adv, bond_perf, warranty_m, bond_war, ld_rate, ld_cap, inspect, c_contact, ip, note} — 계약 항목은 기록용,
       lost:{reason, date, revisit, note} (보류만 씀)
   · 12/15 저녁 사용자: 관리번호 = 연도-업체 코드-장비 구분-그해 순번 (예 26-HS-CN-007, 한 번 붙으면 안 바뀜 · 코드표 wk_sales_conf 는 🏷 코드에서)
     고객 예산(data.budget) · 목표 금액(data.amount, 품목이 있으면 품목 합계) · 품목(data.lines [{id,kind,name,qty,price}]) · 장비 구분(data.kind)
     📝 메모 기록(data.memos [{id,at,by,name,text}]) · 사업명을 누르면 상세 창 · 📒 관리대장 탭(실주도 남김) · 정렬은 각자(localStorage wk-sm-sort-메일)
     실주 = 사유를 받아 stage 'lost' 로 남김 (매출 예정만 지움) · 매출 관리는 보기 전용 — 실적은 수주 건 납품 일정 줄 또는 엑셀 올리기(있는 줄만)
   · 12/15 오후 사용자 (최종): "수주 - 매출 이게 다야" · 세금계산서 · 마감은 신경 쓰지 않음
     줄 맨 뒤 [✓ 수주] = 계약 금액 · 납품예정일(나눠서 납품 가능, 마지막 줄 = 남은 금액) → 매출 관리에 매출 예정이 자동으로(납품예정일이 있는 달, months[m].d = 날짜)
     [✗ 실주] = 확인 뒤 지움 (실적 있는 매출 줄만 남김) — 연말 리뷰는 연간 계획 기준선과 비교('기준선에서 빠진 것')
     매출 예정의 원본 = 매출 관리 줄(opp_id) — 표에서 고치면 수주 건 ③ 결과에도 그대로 · 예상 → 계약 → 매출 예정 차이 표시
     수주잔고 = 계약 금액 − 그 수주 건의 매출 실적
   · 연간 계획 = '○년 계획에 넣기' 한 수주계획이 자동으로(구분 = 확정 · 유력 · 도전) + 직접 추가 줄(양산 등 — 납품 달을 적으면 매출 관리 줄 plan_mid)
       매출 목표 = 수주한 건: 매출 예정 / 수주 전 건: 예상 금액(예상 납품 시기가 그 해) / 직접 추가: 매출 관리 줄 또는 적은 값
       plan.data = {manual:[{id,customer,name,tier,order,rev}], memo, rows(승인 때 굳힌 줄), order_target, rev_target}
       대표이사 승인 = 그때의 줄 · 합계가 기준선(v1, v2 …)
   · 매출 관리 = 줄마다 출처(📈 수주 건 · 📅 연간 계획 · ✏️ 직접), 월별 예정 · 실적, 엑셀(.xlsx) 내려받기 · 올리기(미리 보고 반영)
   · rhy:se 로 넘기기는 지금 안 함 · 금액은 모두 원 · 사람별 달성률 · 순위는 만들지 않음 */
const SP={ver:"B",det:null,codes:null,lose:null,memo:"",memoAll:false,bk:{y:"all",f:"all",q:"",sort:"no"},open:false,tab:"opps",year:new Date().getFullYear(),filt:"plan",q:"",mode:"plan",openId:null,ed:null,saving:0,err:"",ok:0,note:"",staffOpen:false,imp:null,pAdd:null};
const SM_LOST=["가격","기술","일정","고객 예산","경쟁사","사업 순연","기타"];
const SM_CONTRACT=["계약완료","계약예정","예상"];
const SM_TIER={won:"확정",nego:"유력",bid:"유력",quote:"도전",req:"도전",lead:"도전",lost:"실주",hold:"보류",stop:"보류"};
const smD=()=>SM.data||{opps:[],plans:[],rev:[],base:[]};
const smN=v=>{const n=typeof v==="number"?v:parseFloat(String(v==null?"":v).replace(/[^\d.-]/g,""));return isFinite(n)?n:0};
const smW=n=>n==null||n===""?"":Math.round(smN(n)).toLocaleString("ko-KR");
const smEok=n=>{n=smN(n);const a=Math.abs(n);return a>=1e8?(n/1e8).toFixed(a>=1e10?0:1).replace(/\.0$/,"")+"억":a>=1e4?Math.round(n/1e4).toLocaleString("ko-KR")+"만":a?smW(n):"0"};
const smPct=(a,b)=>b?Math.round(a/b*100):null;
const smUid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const smMe=()=>String((st.me&&st.me.email)||"").toLowerCase();
const smLinesSum=d=>((d&&d.lines)||[]).reduce((a,l)=>a+smN(l.qty)*smN(l.price),0);
const smAmt=o=>{const d=(o&&o.data)||{},ls=smLinesSum(d);if(ls)return ls;if(d.amount!=null&&d.amount!=="")return smN(d.amount);return 0};
// 코드표 · 관리번호 (연도-업체-장비-그해 순번)
const SM_KIND0=[["콘솔","CN"],["캐비닛","CB"],["기구 단품","MP"],["조립체","AS"],["케이블","CA"],["용역","SV"],["기타","ET"]].map(([name,code])=>({name,code}));
const smConf=()=>{const c=(SM.data&&SM.data.conf)||{};return {customers:c.customers||[],kinds:c.kinds&&c.kinds.length?c.kinds:SM_KIND0}};
const smCC=n=>(smConf().customers.find(c=>c.name===n)||{}).code||"";
const smKC=n=>(smConf().kinds.find(k=>k.name===n)||{}).code||"ET";
const smNo=o=>((o&&o.data)||{}).no||"";
function smNextNo(cust,kind){const yy=String(new Date().getFullYear()).slice(2);const mx=(smD().opps||[]).reduce((a,o)=>{const n=smNo(o);if(!n.startsWith(yy+"-"))return a;const q=+n.split("-").pop();return q>a?q:a},0);return `${yy}-${smCC(cust)||"ET"}-${smKC(kind)}-${String(mx+1).padStart(3,"0")}`}
const smSortKey=()=>`wk-sm-sort-${smMe()}`;
function smSortGet(k,def){try{return (JSON.parse(localStorage.getItem(smSortKey())||"{}")||{})[k]||def}catch(_){return def}}
function smSortSet(k,v){try{const o=JSON.parse(localStorage.getItem(smSortKey())||"{}")||{};o[k]=v;localStorage.setItem(smSortKey(),JSON.stringify(o))}catch(_){}}
const smOwnerNm=o=>{const e=String(o.owner_email||"").toLowerCase(),p=(SM.staff||[]).find(s=>String(s.email).toLowerCase()===e);return p?p.name:(typeof personName==="function"&&e?personName(e):"")||""};
const smProb=o=>{const s=SM_STAGE.find(x=>x[0]===o.stage);return s&&s[2]!=null?s[2]:0};
const smStNm=k=>(SM_STAGE.find(s=>s[0]===k)||[,""])[1];
const smOpen=o=>!["won","lost","hold","stop"].includes(o.stage);
const smWonAmt=o=>{const w=(o.data||{}).won||{};return w.amount!=null&&w.amount!==""?smN(w.amount):smAmt(o)};
const smWonY=o=>{const w=(o.data||{}).won||{};return w.date?+String(w.date).slice(0,4):null};
const smOppY=o=>o.stage==="won"&&smWonY(o)?smWonY(o):+(String((o.data||{}).close||"").slice(0,4))||null;
const smRevOf=id=>(smD().rev||[]).filter(r=>r.data&&r.data.opp_id===id);
const smRP=d=>Object.values((d||{}).months||{}).reduce((a,m)=>a+smN(m&&m.plan),0);
const smRA=d=>Object.values((d||{}).months||{}).reduce((a,m)=>a+(m&&m.act!=null&&m.act!==""?smN(m.act):0),0);
const smBillTo=id=>smRevOf(id).reduce((a,r)=>a+smRA(r.data),0);
const smBal=o=>o.stage==="won"?Math.max(0,smWonAmt(o)-smBillTo(o.id)):0;
const smPlan=y=>(smD().plans||[]).find(p=>p.year===y)||null;
const smBases=y=>(smD().base||[]).filter(b=>b.year===y).sort((a,b)=>a.rev-b.rev);
const smRevs=y=>(smD().rev||[]).filter(r=>r.year===y);
const spRO=()=>!(SM.me&&SM.me.edit);
const smDday=d=>{if(!d)return "";const n=Math.round((parseKey(d)-parseKey(todayKey))/864e5);return n<0?`${-n}일 지남`:n===0?"오늘":`D-${n}`};
const smMD=d=>{if(!d)return "";const t=parseKey(d);return `${t.getMonth()+1}/${t.getDate()} (${"일월화수목금토"[t.getDay()]})`};
const smME=ym=>{if(!/^\d{4}-\d\d$/.test(String(ym||"")))return "";const [y,m]=ym.split("-").map(Number);return `${ym}-${String(new Date(y,m,0).getDate()).padStart(2,"0")}`};
const smDelY=o=>{const d=(o&&o.data)||{};return +(String(d.deliv||d.close||"").slice(0,4))||null};
const smRevPlanAll=id=>smRevOf(id).reduce((a,r)=>a+smRP(r.data),0);
const smRevSrc=d=>d&&d.opp_id?"opp":d&&d.plan_mid?"plan":"me";
// 수주 건의 납품 · 매출 예정 — 매출 관리 줄의 달별 예정이 원본
const smDels=id=>smRevOf(id).flatMap(r=>Object.entries(r.data.months||{}).filter(([,x])=>x&&(smN(x.plan)||x.act!=null)).map(([m,x])=>({rid:r.id,m:+m,ym:`${r.year}-${String(m).padStart(2,"0")}`,d:x.d||"",plan:smN(x.plan),act:x.act==null?null:smN(x.act)}))).sort((a,b)=>a.ym.localeCompare(b.ym));
const smYM=v=>v?String(v).replace(/^(\d{4})-(\d{2})$/,(_,y,m)=>`${y}. ${+m}월`):"";

async function openSalesPage(tab,id){if(!st.me)return;SP.open=true;
  let pg=$("smPage");if(!pg){pg=document.createElement("section");pg.id="smPage";pg.setAttribute("aria-label","Sales & Marketing");document.body.appendChild(pg);
    pg.addEventListener("click",spClick);pg.addEventListener("change",spChange);pg.addEventListener("input",spInput);pg.addEventListener("keydown",spKey);pg.addEventListener("focusin",spFocus);pg.addEventListener("focusout",spBlur)}
  pg.hidden=false;document.documentElement.classList.add("sm-on");pg.scrollTop=0;
  if(tab==="plan"){SP.tab="plan";if(id)SP.year=+id}else if(tab==="rev")SP.tab="rev";else if(tab==="book")SP.tab="book";else if(tab)SP.tab="opps";
  pg.innerHTML=`<div class="sm-wrap"><div class="sm-empty">불러오는 중…</div></div>`;
  await F("salesLoad",true);try{SM.staff=await api.salesStaff()}catch(_){SM.staff=SM.staff||[]}
  if(tab==="opps"&&id&&typeof sbOpen==="function"&&smD().opps.some(x=>x.id===id)){SB.filt="all";sbOpen(id);setTimeout(()=>{const r=document.querySelector("#smPage .sb-row.open");if(r)r.scrollIntoView({block:"start",behavior:"smooth"})},80)}
  spRender()}
async function closeSalesPage(){if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 닫으시겠습니까?"))return;SP.open=false;SP.staffOpen=false;SP.openId=null;SP.ed=null;SP.imp=null;const pg=$("smPage");if(pg)pg.hidden=true;document.documentElement.classList.remove("sm-on");F("salesPaint",true);F("alertPaint")}
window.openSalesPage=openSalesPage;window.closeSalesPage=closeSalesPage;
window.salesPageRefresh=()=>{if(SP.open&&!SP.ed&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest("#smPage input,#smPage select,#smPage textarea")))spRender()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("smDP")){e.stopPropagation();smDPClose();return}if(e.key!=="Escape"||!SP.open||document.querySelector("#opWrap:not([hidden])")||$("smAsk"))return;e.stopPropagation();
  if(SP.win){SP.win=null;spRender();return}if(typeof SB==="object"&&SB.form&&spIsB()){SB.form=null;spRender();return}if(SP.det){SP.det=null;spRender();return}if(SP.lose){SP.lose=null;spRender();return}if(SP.codes){SP.codes=null;spRender();return}if(SP.imp){SP.imp=null;spRender();return}if(SP.staffOpen){SP.staffOpen=false;spRender();return}if(SP.openId){spCloseEd();return}const a=document.activeElement;if(a&&a.closest&&a.closest("#smPage .sg")){a.blur();return}closeSalesPage()},true);

/* ---------- 📅 날짜 고르기 (12/15 사용자: "달력이 너무 구려" — 브라우저 기본 달력 대신, S&M 안의 모든 date · month 칸)
   그린 뒤 smDPify 가 input[type=date|month] 를 hidden 으로 바꾸고 앞에 보기 좋은 단추(2026. 12. 15 (화))를 둠.
   고르면 hidden input 값을 바꾸고 input · change 를 일으켜서 원래 처리(data-e · data-sbn · data-wd …)가 그대로 돎 */
const SM_WD=["일","월","화","수","목","금","토"];
const smDFmt=(v,t)=>{v=String(v||"");if(t==="month"){const m=v.match(/^(\d{4})-(\d\d)$/);return m?`${m[1]}년 ${+m[2]}월`:""}const m=v.match(/^(\d{4})-(\d\d)-(\d\d)$/);if(!m)return "";return `${m[1]}. ${m[2]}. ${m[3]} (${SM_WD[new Date(+m[1],+m[2]-1,+m[3]).getDay()]})`};
function smDPify(root){root.querySelectorAll('input[type=date],input[type=month]').forEach(i=>{const t=i.type;i.type="hidden";i.dataset.dpt=t;const b=document.createElement("button");b.type="button";b.className="sm-dpb"+(i.value?"":" empty");b.textContent=smDFmt(i.value,t)||(t==="month"?"월 선택":"날짜 선택");const al=i.getAttribute("aria-label")||i.getAttribute("title");if(al)b.setAttribute("aria-label",al);if(i.title)b.title=i.title;if(i.disabled||i.readOnly)b.disabled=true;i.parentNode.insertBefore(b,i)})}
let SM_DP=null;
const smYMD=(y,m,d)=>`${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
function smDPOpen(btn){const inp=btn.nextElementSibling;if(!inp||!inp.dataset.dpt)return;smDPClose();const t=inp.dataset.dpt,v=inp.value||(t==="month"?todayKey.slice(0,7):todayKey);
  SM_DP={btn,inp,t,y:+v.slice(0,4),m:+v.slice(5,7)-1};const w=document.createElement("div");w.id="smDP";w.className="sm-dp";w.setAttribute("role","dialog");w.setAttribute("aria-label",t==="month"?"월 선택":"날짜 선택");document.body.appendChild(w);
  w.addEventListener("click",smDPClick);w.addEventListener("mousedown",e=>e.stopPropagation());smDPPaint();
  setTimeout(()=>document.addEventListener("mousedown",smDPOut),0)}
function smDPOut(e){if(!e.target.closest("#smDP"))smDPClose()}
function smDPClose(){const w=$("smDP");if(w)w.remove();document.removeEventListener("mousedown",smDPOut);SM_DP=null}
function smDPPaint(){const D=SM_DP,w=$("smDP");if(!D||!w)return;const cur=D.inp.value;let h="";
  if(D.t==="month"){const mb=m=>{const v=`${D.y}-${String(m).padStart(2,"0")}`;return `<button type="button" class="dpm${v===cur?" sel":""}${v===todayKey.slice(0,7)?" today":""}" data-dpv="${v}">${m}월</button>`};
    h=`<div class="dph"><button type="button" data-dpn="-12" aria-label="이전 해">‹</button><b>${D.y}년</b><button type="button" data-dpn="12" aria-label="다음 해">›</button></div>
      <div class="dphalf"><small>상반기</small><div>${[1,2,3,4,5,6].map(mb).join("")}</div><small>하반기</small><div>${[7,8,9,10,11,12].map(mb).join("")}</div></div>
      <div class="dpf"><button type="button" data-dpv="${todayKey.slice(0,7)}">이번 달</button><span></span><button type="button" data-dpv="" class="clr">지우기</button></div>`}
  else{const first=new Date(D.y,D.m,1).getDay(),days=new Date(D.y,D.m+1,0).getDate(),cells=[];for(let i=0;i<first;i++)cells.push("<span></span>");
    for(let d=1;d<=days;d++){const v=smYMD(D.y,D.m,d),wd=(first+d-1)%7;cells.push(`<button type="button" class="dpd${v===cur?" sel":""}${v===todayKey?" today":""}${wd===0?" sun":wd===6?" sat":""}" data-dpv="${v}">${d}</button>`)}
    const t=new Date(+todayKey.slice(0,4),+todayKey.slice(5,7)-1,+todayKey.slice(8,10)),nw=new Date(t);nw.setDate(nw.getDate()+7);const me=new Date(t.getFullYear(),t.getMonth()+1,0);
    h=`<div class="dph"><button type="button" data-dpn="-1" aria-label="이전 달">‹</button><b>${D.y}년 ${D.m+1}월</b><button type="button" data-dpn="1" aria-label="다음 달">›</button></div>
      <div class="dpw">${SM_WD.map((x,i)=>`<span class="${i===0?"sun":i===6?"sat":""}">${x}</span>`).join("")}</div><div class="dpg">${cells.join("")}</div>
      <div class="dpf"><button type="button" data-dpv="${todayKey}">오늘</button><button type="button" data-dpv="${keyOf(nw)}">1주 뒤</button><button type="button" data-dpv="${keyOf(me)}">이번 달 말</button><span></span><button type="button" data-dpv="" class="clr">지우기</button></div>`}
  w.innerHTML=h;const r=D.btn.getBoundingClientRect(),W=w.offsetWidth||288,H=w.offsetHeight||330;let top=r.bottom+4,left=Math.min(r.left,window.innerWidth-W-8);if(top+H>window.innerHeight-8&&r.top-H-4>8)top=r.top-H-4;w.style.top=Math.max(8,top)+"px";w.style.left=Math.max(8,left)+"px"}
function smDPClick(e){e.stopPropagation();const D=SM_DP;if(!D)return;const n=e.target.closest("[data-dpn]");if(n){const k=+n.dataset.dpn;if(Math.abs(k)===12)D.y+=k/12;else{D.m+=k;if(D.m<0){D.m=11;D.y--}if(D.m>11){D.m=0;D.y++}}smDPPaint();return}
  const p=e.target.closest("[data-dpv]");if(!p)return;const v=p.dataset.dpv,inp=D.inp,btn=D.btn;inp.value=v;btn.textContent=smDFmt(v,D.t)||(D.t==="month"?"월 선택":"날짜 선택");btn.classList.toggle("empty",!v);smDPClose();
  inp.dispatchEvent(new Event("input",{bubbles:true}));inp.dispatchEvent(new Event("change",{bubbles:true}));try{btn.focus()}catch(_){}}

/* ---------- 머리 · 흐름 띠 · 탭 ---------- */
function spYears(){const D=smD(),Y=new Date().getFullYear(),s=new Set([Y-1,Y,Y+1]);(D.plans||[]).forEach(p=>s.add(p.year));(D.rev||[]).forEach(r=>s.add(r.year));return [...s].sort()}
const spSvHtml=()=>SP.err?`<span class="sm-sv err" title="${esc(SP.err)}">⚠ 저장 못 함</span>`:SP.saving?`<span class="sm-sv">저장 중…</span>`:SP.ok?`<span class="sm-sv ok">✓ 저장됨</span>`:`<span class="sm-sv"></span>`;
const SM_PULSE='<svg class="sm-pulse" viewBox="0 0 120 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12H44l5-8 6 16 5-14 4 6H120"/></svg>';
function spFlow(){const y=SP.year,D=smD(),open=D.opps.filter(o=>smOpen(o)&&smOppY(o)===y),won=D.opps.filter(o=>o.stage==="won"&&smWonY(o)===y),bal=D.opps.filter(o=>smBal(o)>0);
  const P=spPlanCalc(y),wA=won.reduce((a,o)=>a+smWonAmt(o),0),rA=smRevs(y).reduce((a,r)=>a+smRA(r.data),0),pw=smPct(wA,P.order),pr=smPct(rA,P.rev);
  const node=(k,lb,big,sub,pct,go)=>`<button type="button" class="sm-node n-${k}" data-go="${go}"><small>${lb}</small><b>${big}</b><span>${sub}</span>${pct!=null?`<i class="sm-bar"><i style="width:${Math.min(100,pct)}%"></i></i>`:""}</button>`;
  return `<div class="sm-flow">${node("plan","계획 중",smEok(open.reduce((a,o)=>a+smAmt(o),0)),`${open.length}건 · 가중 ${smEok(open.reduce((a,o)=>a+smAmt(o)*smProb(o)/100,0))}`,null,"opps|plan")}${SM_PULSE}
    ${node("won","수주",smEok(wA),P.order?`목표 ${smEok(P.order)} · ${pw}%`:`${won.length}건`,pw,"plan|")}${SM_PULSE}
    ${node("bal","수주잔고",smEok(bal.reduce((a,o)=>a+smBal(o),0)),`${bal.length}건 · 매출로 나갈 금액`,null,"opps|bal")}${SM_PULSE}
    ${node("rev","매출",smEok(rA),P.rev?`목표 ${smEok(P.rev)} · ${pr}%`:"매출 실적",pr,"rev|act")}</div>`}
const spIsB=()=>SP.ver==="B"&&typeof sbPage==="function";
const spVerHtml=()=>true?"":`<span class="sm-ver" role="group" aria-label="화면 버전"><button type="button" data-ver="A" class="${SP.ver==="A"?"on":""}" title="버전 A — 정보 · 활동 · 결과">A</button><button type="button" data-ver="B" class="${SP.ver==="B"?"on":""}" title="버전 B — 이야기 · 트랙">B</button></span>`;
function spHead(T0,flow,sel){const T=T0||[["opps","수주계획"],["plan","연간 계획"],["rev","매출 관리"],["book","📒 관리대장"]],pend=(smD().plans||[]).filter(p=>p.status==="pending").length;
  return `<div class="sm-top"><div class="sm-bar"><button type="button" class="btn ghost" data-sa="close">← rhy:se</button><h2><span class="sm-mark" aria-hidden="true">📈</span> Sales &amp; Marketing</h2>
    <label class="sm-year"><select data-sy aria-label="연도">${spYears().map(y=>`<option value="${y}"${y===SP.year?" selected":""}>${y}년</option>`).join("")}</select></label>
    <span class="spacer"></span>${spVerHtml()}${spSvHtml()}${SM.me.edit?`<button type="button" class="btn sm ghost" data-sa="codes" title="업체 코드 · 장비 구분 — 관리번호에 사용됩니다">🏷 코드</button>`:""}<button type="button" class="btn sm ghost" data-sa="staff" title="사용 · 열람 권한">사용 권한 ${(SM.staff||[]).length}명</button><span class="sm-who">${SM.me.edit&&SM.me.approve?"대표이사 · 작성 + 승인":SM.me.edit?"영업 담당":SM.me.approve?"대표이사 · 보기 + 승인":"보기 전용"}</span></div>
    ${flow!=null?flow:spFlow()}
    <nav class="sm-tabs" role="tablist">${T.map(([k,l])=>`<button type="button" role="tab" aria-selected="${(sel||SP.tab)===k}" data-st="${k}">${l}${k==="plan"&&pend&&SM.me.approve?` <b class="sm-n">${pend}</b>`:""}</button>`).join("")}</nav></div>`}
function spRender(){const pg=$("smPage");if(!pg||!SP.open)return;const a=document.activeElement,inP=a&&a.closest&&a.closest("#smPage"),fa=inP?["c","e","wd","w","li","cd","nc","ra","sbf","sbl","sbn","sbr","sbcin","sbced"].find(k=>a.dataset[k]!=null)||"c":"c",fk=inP?(a.dataset[fa]||null):null;
  const w=pg.querySelector(".sg-w"),sx=w?w.scrollLeft:0,sy=pg.scrollTop;
  let body="",isB=spIsB();try{body=isB?sbPage():SP.tab==="plan"?spPlanTab():SP.tab==="rev"?spRev():SP.tab==="book"?spBook():spOpps()}catch(e){console.error(e);body=`<div class="sm-empty">화면을 그리지 못했습니다 (${esc(e.message||e)})</div>`}
  document.documentElement.classList.toggle("sm-b",isB);
  pg.innerHTML=(isB?body:spHead()+`<div class="sm-wrap">${body}</div>`)+(SP.staffOpen?spStaff():"")+(SP.imp?spImpHtml():"")+(SP.win?spWinHtml():"")+(SP.lose?spLoseHtml():"")+(SP.codes?spCodesHtml():"")+(SP.det?spDetHtml():"");
  if(typeof wkDateify==="function")wkDateify(pg);else smDPify(pg);   // 12/18: 글자 입력 + 달력(feat-date)
  const w2=pg.querySelector(".sg-w");if(w2)w2.scrollLeft=sx;pg.scrollTop=sy;
  const go=SP.pendFocus||fk;const at=SP.pendFocus?"c":fa;SP.pendFocus=null;if(go){const n=pg.querySelector(`[data-${at}="${CSS.escape(go)}"]`);if(n)n.focus({preventScroll:true})}}
// 확인 창 — 브라우저 confirm() 대신 (미리보기 · 앱 안에서 막히지 않게, rhy:se 모양)
function smAsk(msg,ok,danger){return new Promise(res=>{let w=$("smAsk");if(w)w.remove();w=document.createElement("div");w.id="smAsk";
  danger=danger==null?/지울|뺄/.test(msg):danger;ok=ok||(/지울/.test(msg)?"지우기":/뺄/.test(msg)?"빼기":/승인할/.test(msg)?"승인":/요청할/.test(msg)?"요청 보내기":"확인");
  w.innerHTML=`<div class="sm-scrim"></div><div class="sm-pop sm-ask" role="alertdialog" aria-modal="true"><p>${esc(msg)}</p><div class="sm-row"><button type="button" class="btn" data-a="0">취소</button><button type="button" class="btn ${danger?"danger":"primary"}" data-a="1">${esc(ok)}</button></div></div>`;
  document.body.appendChild(w);const prev=document.activeElement;const done=v=>{w.remove();document.removeEventListener("keydown",kd,true);try{if(prev&&prev.isConnected)prev.focus()}catch(_){}res(v)};
  const kd=e=>{if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();done(false)}else if(e.key==="Enter"&&!e.isComposing){e.preventDefault();e.stopImmediatePropagation();done(true)}};
  document.addEventListener("keydown",kd,true);w.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b)done(b.dataset.a==="1");else if(e.target.classList.contains("sm-scrim"))done(false)});w.querySelector('[data-a="1"]').focus()})}
let spT=0;function spLater(){if(spT)return;spT=setTimeout(()=>{spT=0;spRender()},0)}
function spHeadSv(){const b=$("smPage")&&$("smPage").querySelector(".sm-bar .sm-sv");if(b)b.outerHTML=spSvHtml()}
// 12/16 사용자: 고치기 · 지우기 뒤 저장이 가끔 안 됨 → 앞 저장이 끝나기 전에 다음 저장이 옛 데이터로 덮어쓰던 것. 사업 저장은 한 줄로 차례대로.
// 12/17: 두 사람이 같은 사업에 동시에 기록해도 안 사라지게 — 고친 기록에 시각(u)을 찍고, 서버(SQL 40)가 기록 id 로 합침
function smStamp(od,nd){const t=Date.now();["logs","acts","memos"].forEach(k=>{const O={};((od||{})[k]||[]).forEach(x=>{if(x&&x.id)O[x.id]=JSON.stringify(x)});((nd||{})[k]||[]).forEach(x=>{if(!x||!x.id)return;const o=O[x.id];if(o===undefined||o!==JSON.stringify(x))x.u=t})});return nd}
function smOppSave(row,isNew){if(row&&row.data){const cur=isNew?null:smD().opps.find(x=>x.id===row.id);smStamp(cur&&cur.data,row.data)}return api.salesOppSave(row,isNew)}
let SMQ=Promise.resolve();function smQ(fn){const r=SMQ.then(fn,fn);SMQ=r.then(()=>{},()=>{});return r}
async function spSave(fn){SP.saving++;SP.err="";spHeadSv();try{const r=await fn();SP.ok=Date.now();return r}catch(x){SP.err=(x&&x.hint)||errText(x);toast(SP.err);throw x}finally{SP.saving--;spHeadSv()}}
const spChip=(k)=>`<span class="sm-sc s-${k}">${smStNm(k)}</span>`;

/* ---------- 수주계획 ---------- */
const SP_F=[["plan","계획 중"],["won","수주"],["bal","잔고 있음"],["done","끝남"],["all","전체"]];
const spFok=(o,f)=>f==="all"||(f==="plan"&&smOpen(o))||(f==="won"&&o.stage==="won")||(f==="bal"&&smBal(o)>0)||(f==="done"&&(o.stage==="lost"||o.stage==="hold"||(o.stage==="won"&&smBal(o)<=0)));
const SP_SORT=[["cust","고객사별"],["new","최근 등록"],["no","관리번호순"],["amt","금액 큰 순"],["stage","단계순"],["next","다음 활동 날짜"]];
function spOpps(){const D=smD(),q=SP.q.trim().toLowerCase(),ro=spRO(),so=smSortGet("opps","cust");
  const L=D.opps.filter(o=>o.id===SP.openId||(spFok(o,SP.filt)&&(!q||[smNo(o),o.name,o.customer,(o.data||{}).note,((o.data||{}).cust||{}).contact,smActs(o).map(a=>a.title).join(" "),((o.data||{}).lines||[]).map(l=>l.name).join(" ")].join(" ").toLowerCase().includes(q))));
  const chips=SP_F.map(([k,l])=>`<button type="button" class="sm-chip${SP.filt===k?" on":""}" data-sf="${k}">${l} <b>${D.opps.filter(o=>spFok(o,k)).length}</b></button>`).join("");
  const ord=["nego","bid","quote","lead","won","hold","lost"],amt=o=>o.stage==="won"?smWonAmt(o):smAmt(o),nxd=o=>{const n=smOpen(o)&&smNextAct(o);return n?n.date:"9999"};
  const cmp={cust:(a,b)=>ord.indexOf(a.stage)-ord.indexOf(b.stage)||String((a.data||{}).close||"").localeCompare(String((b.data||{}).close||"")),new:(a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")),no:(a,b)=>smNo(a).split("-").pop().localeCompare(smNo(b).split("-").pop())||smNo(a).localeCompare(smNo(b)),amt:(a,b)=>amt(b)-amt(a),stage:(a,b)=>ord.indexOf(a.stage)-ord.indexOf(b.stage)||amt(b)-amt(a),next:(a,b)=>nxd(a).localeCompare(nxd(b))}[so]||((a,b)=>0);
  const newRow=SP.openId==="new"?`<section class="sm-band"><div class="sm-bh"><i class="pdot"></i><b>새 수주계획</b></div>${spEdHtml()}</section>`:"";
  let bands="";
  if(so==="cust"){const custs=[...new Set(L.map(o=>o.customer||"(고객사 없음)"))].sort((a,b)=>a.localeCompare(b,"ko"));
    bands=custs.map(c=>{const R=L.filter(o=>(o.customer||"(고객사 없음)")===c).sort(cmp),sum=R.reduce((a,o)=>a+amt(o),0);
      return `<section class="sm-band"><div class="sm-bh"><i class="pdot"></i><b>${esc(c)}</b>${smCC(c)?`<code class="sm-cc">${esc(smCC(c))}</code>`:""}<span class="dim">${R.length}건</span><span class="spacer"></span><span class="sm-bs">${smW(sum)}원</span></div>${R.map(o=>spOppRow(o)).join("")}</section>`}).join("")}
  else if(L.length){const R=[...L].sort(cmp);bands=`<section class="sm-band"><div class="sm-bh"><i class="pdot"></i><b>${esc((SP_SORT.find(x=>x[0]===so)||[,""])[1])}</b><span class="dim">${R.length}건</span><span class="spacer"></span><span class="sm-bs">${smW(R.reduce((a,o)=>a+amt(o),0))}원</span></div>${R.map(o=>spOppRow(o,true)).join("")}</section>`}
  return `<div class="sm-tools">${chips}<input type="search" class="sm-q" data-sq placeholder="찾기 (번호 · 사업 · 고객사 · 품목)" value="${esc(SP.q)}" aria-label="찾기"><label class="sm-sort">정렬 <select data-ss="opps">${SP_SORT.map(([k,l])=>`<option value="${k}"${k===so?" selected":""}>${l}</option>`).join("")}</select></label><span class="spacer"></span>${ro?`<span class="dim sm-help">보기 전용입니다</span>`:`<button type="button" class="btn primary" data-sa="new">＋ 새 수주계획</button>`}</div>
  ${newRow}${bands||(newRow?"":`<div class="sm-empty">${D.opps.length?"이 조건에 맞는 수주계획이 없습니다":"아직 수주계획이 없습니다. ＋ 새 수주계획으로 시작해 보십시오."}</div>`)}
  <p class="dim sm-foot">단계 확률(가중 금액): 발굴 10% · 견적 30% · 제안 · 입찰 50% · 협상 75% · ✓ 수주 = 계약 금액 · 납품예정일 → 매출 관리에 매출 예정 · ✗ 실주 = 사유와 함께 관리대장에 남김 · 수주잔고 = 계약 금액 − 매출 실적</p>`}
const SM_ACTK=["고객 미팅","기술 설명","제안서 제출","견적서 제출","입찰","가격 협상","기타"];
const SM_CTYPE=["확정 계약","개산 계약","단가 계약","장기 계속 계약","기타"];
// 활동 (예전 '다음 할 일'은 활동 한 줄로 읽음)
const smActs=o=>{const d=(o&&o.data)||{};if(Array.isArray(d.acts))return d.acts;return d.next_task||d.next_date?[{id:"nx",date:d.next_date||"",kind:"기타",title:d.next_task||"",done:false}]:[]};
const smNextAct=o=>smActs(o).filter(a=>!a.done&&a.date).sort((a,b)=>String(a.date).localeCompare(String(b.date)))[0]||null;
function spOppRow(o,showCust){const d=o.data||{},c=d.cust||{},won=o.stage==="won",bal=smBal(o),bt=won?smBillTo(o.id):0,amt=won?smWonAmt(o):smAmt(o),open=SP.openId===o.id,nx=smOpen(o)?smNextAct(o):null,ro=spRO();
  const late=nx&&nx.date<todayKey,w=d.won||{},est=smAmt(o),gap=won&&est?amt-est:0,ls=d.lost||{};
  const meta=[showCust?`<b class="sm-mc">${esc(o.customer||"")}</b>`:"",(d.memos||[]).length?`📝 ${(d.memos||[]).length}`:"",c.contact?`👤 ${esc(c.contact)}${c.title?" "+esc(c.title):""}${c.dept?` · ${esc(c.dept)}`:""}`:"",
    won?`계약 ${esc(String(w.date||"").replace(/-/g,"."))}${w.contract_no?` · ${esc(w.contract_no)}`:""}${gap?` · <span class="sm-ng">목표 ${smEok(est)} → 계약 ${smEok(amt)} <b class="${gap>0?"up":"dn"}">${gap>0?"+":"−"}${smEok(Math.abs(gap))}</b></span>`:""}`
    :o.stage==="lost"?`실주${ls.reason?" · "+esc(ls.reason):""}${ls.winner?` · 낙찰 ${esc(ls.winner)}`:""}`
    :o.stage==="hold"?`보류${ls.reason?" · "+esc(ls.reason):""}${ls.revisit?` · ${esc(smMD(ls.revisit))}에 다시`:""}`
    :[d.close?`수주 예상 ${esc(smYM(d.close))}`:"",d.deliv?`납품 예상 ${esc(smYM(d.deliv))}`:""].filter(Boolean).join(" · "),
    d.plan_year?`<span class="sm-py">📅 ${d.plan_year} 계획</span>`:""].filter(Boolean).join(" · ");
  const right=won?`<span class="sm-balw" title="매출 실적 ${smW(bt)}원 / 계약 ${smW(amt)}원"><span>잔고 <b>${smW(bal)}</b></span><i class="sm-bar"><i style="width:${amt?Math.min(100,bt/amt*100):0}%"></i></i></span>`:`<span></span>`;
  const qa=ro?"":`<span class="sm-qa">${smOpen(o)?`<button type="button" class="sm-qb won" data-win="${esc(o.id)}" title="수주 — 계약 금액 · 납품예정일을 넣으면 매출 예정이 들어갑니다">✓ 수주</button><button type="button" class="sm-qb lost" data-lose="${esc(o.id)}" title="실주 — 삭제합니다">✗ 실주</button>`:""}</span>`;
  return `<div class="sm-row${open?" open":""} s-${o.stage}"><div class="sm-rl"><button type="button" class="sm-rh" data-oo="${esc(o.id)}" aria-expanded="${open}">${spChip(o.stage)}
      <span class="sm-rt"><b>${smNo(o)?`<i class="sm-nob">${esc(smNo(o))}</i>`:""}${esc(o.name||"(이름 없음)")}</b><small>${meta}</small></span>
      <span class="sm-ra">${smW(amt)}<small>원</small></span>${right}
      <span class="sm-rn${late?" late":""}">${nx?`<span><i class="sm-ak">${esc(nx.kind)}</i> ${esc(nx.title||"")}</span><em>${esc(smMD(nx.date))} · ${esc(smDday(nx.date))}</em>`:""}</span></button>${qa}</div>
    ${open?spEdHtml():""}</div>`}
function spOpenEd(o){SP.openId=o?o.id:"new";SP.ed=o?JSON.parse(JSON.stringify(o)):{id:null,name:"",customer:"",stage:"lead",owner_email:smMe(),data:{cust:{}}};const d=SP.ed.data=SP.ed.data||{};d.cust=d.cust||{};
  d.acts=JSON.parse(JSON.stringify(smActs(SP.ed))).map(a=>Object.assign({},a,{id:a.id==="nx"?smUid("a"):a.id}));delete d.next_task;delete d.next_date;
  SP.ed._dirty=false;SP.step=!o?"info":["won","lost","hold"].includes(o.stage)?"result":"acts";SP.na={date:todayKey,kind:"고객 미팅",title:""}}
async function spCloseEd(force){if(!force&&SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 닫으시겠습니까?"))return;SP.openId=null;SP.ed=null;spRender()}
function spF(path,lb,o){o=o||{};const E=SP.ed,v=path.split(".").reduce((a,k)=>a==null?a:a[k],E),ro=spRO();const val=v==null?"":v;
  const inp=o.opts?`<select data-e="${path}"${ro?" disabled":""}>${o.blank!==false?`<option value="">${o.blank||""}</option>`:""}${o.opts.map(x=>{const [k,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(k)}"${String(k)===String(val)?" selected":""}>${esc(l)}</option>`}).join("")}</select>`
    :o.ta?`<textarea data-e="${path}" rows="${o.rows||2}"${ro?" readonly":""}${o.ph?` placeholder="${esc(o.ph)}"`:""}>${esc(val)}</textarea>`
    :`<input data-e="${path}"${o.type?` type="${o.type}"`:""}${o.num?' inputmode="numeric" class="num"':""}${o.ph?` placeholder="${esc(o.ph)}"`:""} value="${esc(o.num?(val===""?"":smW(val)):val)}"${ro?" readonly":""}${o.list?` list="${o.list}"`:""} autocomplete="off">`;
  return `<label class="sm-f${o.w?" "+o.w:""}"><span>${lb}${o.em?` <em>${o.em}</em>`:""}</span>${inp}</label>`}
function spStepper(){const E=SP.ed,A=E.data.acts||[],pend=A.filter(a=>!a.done).length,res=E.stage==="won"?"수주":E.stage==="lost"?"실주":E.stage==="hold"?"보류":"아직";
  const st=(k,n,lb,sub)=>`<button type="button" class="sm-step${SP.step===k?" on":""}" data-step="${k}"><i>${n}</i><b>${lb}</b><small>${sub}</small></button>`;
  return `<div class="sm-steps">${st("info","1","정보",esc(E.customer||"고객사 · 사업"))}${SM_PULSE}${st("acts","2","활동",`${A.length}건${pend?` · 예정 ${pend}`:""}`)}${SM_PULSE}${st("result","3","결과",res)}</div>`}
function spEdInfo(){const E=SP.ed,d=E.data,C=smConf(),ro=spRO(),staff=(SM.staff||[]).map(s=>[String(s.email).toLowerCase(),s.name]),ls=smLinesSum(d);
  const known=!E.customer||C.customers.some(c=>c.name===E.customer);
  const cust=ro?spF("customer","고객사"):`<label class="sm-f"><span>고객사</span><select data-e="customer">${!E.customer?`<option value="">고르기</option>`:""}${C.customers.map(c=>`<option value="${esc(c.name)}"${c.name===E.customer?" selected":""}>${esc(c.name)} · ${esc(c.code)}</option>`).join("")}${known?"":`<option value="${esc(E.customer)}" selected>${esc(E.customer)} (코드 없음)</option>`}<option value="__new">＋ 새 고객사…</option></select></label>`;
  const nc=E._nc?`<div class="sm-newcu"><input data-nc="name" value="${esc(E._nc.name||"")}" placeholder="고객사 이름"><input data-nc="code" value="${esc(E._nc.code||"")}" placeholder="코드 (예: HS)" maxlength="4"><button type="button" class="btn sm primary" data-sa="nc-add">넣기</button><button type="button" class="btn sm" data-sa="nc-x">취소</button></div>`:"";
  const no=d.no?`<div class="sm-no"><span>관리번호</span><b>${esc(d.no)}</b></div>`:`<div class="sm-no new"><span>저장하면 관리번호가 부여됩니다</span><b>${esc(smNextNo(E.customer,d.kind))}</b></div>`;
  const tgt=ls?`<label class="sm-f"><span>목표 금액 (원) <em>품목 합계</em></span><input class="num" value="${esc(smW(ls))}" readonly tabindex="-1"></label>`:spF("data.amount","목표 금액 (원)",{num:1,em:"당사 수주 목표가"});
  return `<div class="sm-eg"><div class="sm-col"><h4>사업 ${no}</h4><div class="sm-g2">${cust}${spF("name","사업명",{ph:"예: 차기 호위함 다기능 콘솔"})}${nc?`<div class="sm-span2">${nc}</div>`:""}
      ${spF("data.kind","장비 구분",{opts:C.kinds.map(k=>[k.name,`${k.name} · ${k.code}`]),blank:"고르기"})}${spF("owner_email","담당",{opts:staff,blank:""})}
      ${spF("data.budget","고객 예산 (원)",{num:1,em:"고객사 예산"})}${tgt}
      ${spF("data.close","예상 수주월",{type:"month"})}${spF("data.deliv","예상 납품 시기",{type:"month",em:"매출 예상"})}</div>${spF("data.note","사업 개요",{ta:1,rows:2})}</div>
    <div class="sm-col cu"><h4>고객사 정보</h4><div class="sm-g2">${spF("data.cust.contact","담당자",{ph:"예: 박정민"})}${spF("data.cust.title","직급",{ph:"예: 책임"})}${spF("data.cust.dept","부서",{ph:"예: 구매팀"})}${spF("data.cust.phone","연락처",{ph:"010-…"})}
      ${spF("data.cust.email","메일",{ph:"name@company.com"})}${spF("data.cust.po","고객 사업번호 · 발주번호")}${spF("data.cust.end_user","최종 사용자",{ph:"예: 해군 · 방사청 · 수출"})}</div>
      <p class="dim sm-hint">고객 정보 열람: 영업 담당 · 대표이사 · 영업 담당 팀 상위 조직장</p></div>${spEdLines()}</div>`}
function spEdLines(){const E=SP.ed,L=E.data.lines||[],ro=spRO(),C=smConf(),sum=smLinesSum(E.data);
  const inp=(i,k,v,num,ph)=>ro?esc(num?smW(v):v||""):`<input${num?' class="num" inputmode="numeric"':""} data-li="${i}|${k}" value="${esc(num?(v?smW(v):""):v||"")}"${ph?` placeholder="${esc(ph)}"`:""}>`;
  return `<div class="sm-col sm-lines"><h4>품목 <span class="dim">수량 · 단가 입력 시 목표 금액 자동 산출</span></h4><table class="sm-lt"><colgroup><col style="width:130px"><col><col style="width:90px"><col style="width:160px"><col style="width:170px"><col style="width:34px"></colgroup>
    <thead><tr><th>구분</th><th>품명</th><th class="n">수량</th><th class="n">단가 (원)</th><th class="n">금액</th><th></th></tr></thead>
    <tbody>${L.map((l,i)=>`<tr><td>${ro?esc(l.kind||""):`<select data-li="${i}|kind">${C.kinds.map(k=>`<option${k.name===l.kind?" selected":""}>${esc(k.name)}</option>`).join("")}</select>`}</td><td>${inp(i,"name",l.name,0,"예: 다기능 콘솔")}</td><td class="num">${inp(i,"qty",l.qty,1)}</td><td class="num">${inp(i,"price",l.price,1)}</td><td class="num"><b>${smW(smN(l.qty)*smN(l.price))}</b></td><td>${ro?"":`<button type="button" class="sm-lk" data-lx="${i}" aria-label="이 품목 빼기">✕</button>`}</td></tr>`).join("")||`<tr><td colspan="6" class="dim">아직 품목이 없습니다 — 기구 단품 · 조립체 · 케이블 · 용역 등</td></tr>`}</tbody>
    <tfoot><tr><td colspan="4">${ro?"":`<button type="button" class="btn sm ghost" data-sa="li-add">＋ 품목</button>`}</td><td class="num"><b>${smW(sum)}</b></td><td></td></tr></tfoot></table></div>`}
function spMemoHtml(){const E=SP.ed,M=[...(E.data.memos||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at))),ro=spRO(),V=SP.memoAll?M:M.slice(0,3);
  return `<div class="sm-memos"><div class="sm-mh"><b>📝 메모</b> <span class="dim">${M.length}건 · 날짜와 쓴 사람이 남습니다</span></div>
    ${ro?"":`<div class="sm-mrow"><textarea data-mm rows="2" placeholder="예: 구매팀 통화 — 양산은 업체 분산 검토 중">${esc(SP.memo||"")}</textarea><button type="button" class="btn primary sm" data-sa="memo-add">남기기</button></div>`}
    <ul class="sm-ml">${V.map(m=>`<li><span class="dim">${esc(fmtDT(m.at).slice(2,16))} · ${esc(m.name||"")}</span><p>${esc(m.text)}</p>${!ro&&m.by===smMe()?`<button type="button" class="sm-lk" data-mx2="${esc(m.id)}" aria-label="메모 지우기">✕</button>`:"<span></span>"}</li>`).join("")}</ul>
    ${M.length>3?`<button type="button" class="sm-lk" data-sa="memo-all">${SP.memoAll?"접기":`메모 ${M.length}건 모두 보기`}</button>`:""}</div>`}
function spEdActs(){const E=SP.ed,ro=spRO(),A=[...(E.data.acts||[])].map((a,i)=>Object.assign({i},a)).sort((a,b)=>String(a.date||"9").localeCompare(String(b.date||"9"))),N=SP.na||{};
  const add=ro?"":`<div class="sm-actadd"><input type="date" data-na="date" value="${esc(N.date||"")}" aria-label="날짜"><select data-na="kind" aria-label="종류">${SM_ACTK.map(k=>`<option${k===N.kind?" selected":""}>${k}</option>`).join("")}</select><input data-na="title" value="${esc(N.title||"")}" placeholder="무엇을 (예: 구매팀 가격 협의 · 견적서 Rev.2 제출)" aria-label="내용"><button type="button" class="btn primary sm" data-sa="act-add">＋ 넣기</button></div>`;
  const row=a=>{const late=!a.done&&a.date&&a.date<todayKey,fut=!a.done&&a.date&&a.date>=todayKey;
    return `<li class="${a.done?"done":late?"late":fut?"plan":""}"><label class="sm-chk" title="${a.done?"완료":"예정 — 하고 나면 체크"}"><input type="checkbox" data-ai="${a.i}|done"${a.done?" checked":""}${ro?" disabled":""}><span>${a.done?"완료":late?"지남":"예정"}</span></label>
      <span class="sm-ad">${esc(smMD(a.date)||"날짜 없음")}${!a.done&&a.date?`<em>${esc(smDday(a.date))}</em>`:""}</span><span class="sm-ak">${esc(a.kind||"기타")}</span>
      ${ro?`<span class="sm-at">${esc(a.title||"")}</span>`:`<input class="sm-at" data-ai="${a.i}|title" value="${esc(a.title||"")}">`}${ro?"":`<button type="button" class="sm-lk" data-ax="${a.i}" aria-label="빼기">✕</button>`}</li>`};
  return `${add}<ul class="sm-acts">${A.map(row).join("")||`<li class="sm-empty sm">아직 활동이 없습니다. 고객 미팅 · 제안서 · 견적서 제출 일정을 넣어 보십시오.</li>`}</ul>
    <p class="dim sm-hint">미래 날짜는 '예정', 하고 나서 체크하면 '완료'입니다. 가장 가까운 예정 활동이 목록 줄 맨 뒤에 표시됩니다.</p>`}
function spEdResult(){const E=SP.ed,d=E.data,ro=spRO(),w=d.won||{};
  if(E.stage==="lost")return `<div class="sm-col"><h4>실주 <span class="dim">관리대장에 남습니다</span></h4><div class="sm-g3">${spF("data.lost.reason","실주 사유",{opts:SM_LOST,blank:"고르기"})}${spF("data.lost.date","결과 받은 날",{type:"date"})}${spF("data.lost.winner","낙찰 업체",{em:"아는 경우"})}${spF("data.lost.win_price","낙찰 가격 (원)",{num:1,em:"아는 경우"})}</div>${spF("data.lost.note","메모",{ta:1,ph:"예: 경쟁사 대비 단가 약 20% 높음"})}${spF("data.lost.lesson","Lessons Learned",{ta:1,ph:"예: 연동단 표준화로 원가 10% 절감 방안 선행 검토"})}</div>`;
  if(smOpen(E))return `<div class="sm-pick"><p>수주 결과가 나오면 골라 주세요. <b>수주</b>는 계약 금액 · 납품예정일을 넣으면 매출 관리에 매출 예정이 자동으로 들어갑니다. <b>실주</b>는 사유와 함께 관리대장에 남습니다.</p><div>${ro?"":`<button type="button" class="sm-pk won" data-win="${esc(E.id||"")}">✓ 수주</button><button type="button" class="sm-pk lost" data-lose="${esc(E.id||"")}">✗ 실주</button><button type="button" class="sm-pk hold" data-stage="hold">보류</button>`}</div></div>`;
  if(E.stage==="hold")return `<div class="sm-col"><h4>보류</h4><div class="sm-g3">${spF("data.lost.reason","보류 사유",{opts:SM_LOST,blank:"고르기"})}${spF("data.lost.date","보류한 날",{type:"date"})}${spF("data.lost.revisit","다시 볼 날",{type:"date"})}</div>${spF("data.lost.note","메모",{ta:1})}</div>`;
  const est=smAmt(E),A=smN(w.amount),L=E.id?smDels(E.id):[],rp=L.reduce((a,x)=>a+x.plan,0),ra=L.reduce((a,x)=>a+(x.act||0),0),g1=A-est,g2=rp-A;
  const df=n=>`<b class="${n>0?"up":"dn"}">${n>0?"+":"−"}${smW(Math.abs(n))}</b>`;
  const p=w.pay||{},ps=smN(p.adv)+smN(p.mid)+smN(p.bal);
  return `<div class="sm-res3">
    <div class="sm-col sm-tor"><h4>납품 · 매출 계획 <span class="dim">납품예정일이 속한 월에 매출 계상</span></h4>
      <div class="sm-chain"><span><small>고객 예산</small><b>${smW(d.budget)}</b><em>${smN(d.budget)?"":`<span class="dim">안 적음</span>`}</em></span>${SM_PULSE}<span><small>목표 금액</small><b>${smW(est)}</b></span>${SM_PULSE}<span><small>계약 금액</small><b>${smW(A)}</b><em>${est&&g1?`목표보다 ${df(g1)}`:est?`<span class="dim">목표와 같습니다</span>`:""}</em></span>${SM_PULSE}<span><small>매출 예정 합계</small><b>${smW(rp)}</b><em>${L.length?(g2?`계약보다 ${df(g2)}`:`<span class="up">계약 금액과 같습니다</span>`):`<span class="dim">아직 없습니다</span>`}</em></span>${SM_PULSE}<span><small>매출 실적</small><b>${smW(ra)}</b><em>잔고 ${smW(Math.max(0,A-ra))}</em></span></div>
      ${L.length?`<table class="sm-mini sm-dl"><thead><tr><th>납품예정일</th><th class="n">매출 예정</th><th class="n">실적</th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.d?x.d.replace(/-/g,"."):smYM(x.ym))}</td><td class="num">${smW(x.plan)}</td><td class="num">${ro?(x.act==null?'<span class="dim">—</span>':smW(x.act)):`<input class="num" inputmode="numeric" data-ra="${esc(x.rid)}|${x.m}" value="${x.act==null?"":esc(smW(x.act))}" placeholder="실적" title="이 달 매출 실적 — 넣으면 수주잔고가 감소합니다">`}</td></tr>`).join("")}</tbody></table>`:""}
      <div class="sm-row2">${ro?"":`<button type="button" class="btn" data-win="${esc(E.id||"")}">납품 일정 변경</button>`}${L.length?`<button type="button" class="btn ghost" data-sa="go-rev">매출 현황 보기 →</button>`:""}<span class="dim">계획 금액 · 일자는 '납품 일정 변경'에서, 실적은 표에 직접 입력</span></div></div>
    <div class="sm-col"><h4>계약 <span class="dim">기록</span></h4><div class="sm-g3">${spF("data.won.date","계약일",{type:"date"})}${spF("data.won.amount","최종 계약 금액 (원)",{num:1,em:"VAT 별도"})}${spF("data.won.contract_no","계약 번호 · 고객 발주번호")}
      ${spF("data.won.ctype","계약 형태",{opts:SM_CTYPE,blank:"고르기"})}${spF("data.won.due","최종 납기",{type:"date"})}${spF("data.won.delivery","인도 조건 · 장소",{ph:"예: 고객사 창원 공장 도착도"})}</div></div>
    <div class="sm-col"><h4>대금 <span class="dim">기록${ps&&ps!==100?` · <b class="dn">합 ${ps}%</b>`:ps?" · 합 100%":""}</span></h4><div class="sm-g3">${spF("data.won.pay.adv","선급금 (%)",{type:"number"})}${spF("data.won.pay.mid","중도금 (%)",{type:"number"})}${spF("data.won.pay.bal","잔금 (%)",{type:"number"})}
      ${spF("data.won.pay_days","대금 지급 기한",{ph:"예: 검수 후 30일"})}${spF("data.won.escal","물가 변동 조정",{opts:["있음","없음"],blank:"고르기"})}${spF("data.won.pay.note","대금 조건 메모",{ph:"예: 선급금은 보증서 제출 후"})}</div></div>
    <div class="sm-col"><h4>보증 · 책임 <span class="dim">기록</span></h4><div class="sm-g3">${spF("data.won.bond_adv","선급금 이행 보증",{opts:["필요","불필요"],blank:"고르기"})}${spF("data.won.bond_perf","계약 이행 보증 (%)",{type:"number"})}${spF("data.won.warranty_m","하자 보증 기간 (개월)",{type:"number"})}
      ${spF("data.won.bond_war","하자 이행 보증 (%)",{type:"number"})}${spF("data.won.ld_rate","지체상금률",{ph:"예: 0.75/1000 · 하루"})}${spF("data.won.ld_cap","지체상금 상한",{ph:"예: 계약금액의 10%"})}</div></div>
    <div class="sm-col"><h4>그 밖 <span class="dim">기록</span></h4><div class="sm-g3">${spF("data.won.inspect","검사 · 수검",{ph:"예: 고객 수검 · 정부 품질보증"})}${spF("data.won.c_contact","고객 계약 담당자",{ph:"예: 계약팀 김OO 과장"})}${spF("data.won.ip","기술자료 · 지재권",{ph:"예: 기술자료 제출 범위 확인"})}</div>${spF("data.won.note","계약 특이사항",{ta:1,rows:3})}</div></div>`}
function spEdHtml(){const E=SP.ed,d=E.data,ro=spRO(),y=d.plan_year||smOppY(E)||SP.year;
  const stages=SM_STAGE.filter(s=>smOpen({stage:s[0]})).map(([k,l])=>`<button type="button" role="radio" aria-checked="${E.stage===k}" class="s-${k}" data-stage="${k}"${ro?" disabled":""}>${l}</button>`).join("");
  return `<div class="sm-ed">
    <div class="sm-stages" role="radiogroup" aria-label="단계">${smOpen(E)?stages:`${spChip(E.stage)}${ro?"":`<button type="button" class="sm-lk" data-stage="nego" title="결과를 지우고 진행 중으로">진행 중으로 되돌리기</button>`}`}
      <label class="sm-pyc"><input type="checkbox" data-e="plan_year_on"${d.plan_year?" checked":""}${ro?" disabled":""}> <b>${d.plan_year||y}년 계획에 넣기</b><small>연간 계획으로 반영됩니다</small></label></div>
    ${spStepper()}
    <div class="sm-sb2">${SP.step==="acts"?spEdActs():SP.step==="result"?spEdResult():spEdInfo()}</div>
    ${spMemoHtml()}
    <div class="sm-ef">${E.id?`<span class="dim">${esc(E.updated_name||"")} · ${esc(fmtDT(E.updated_at||"").slice(2,16))}</span>`:""}${E._dirty?`<span class="sm-dirty">저장하지 않음</span>`:""}<span class="spacer"></span>${ro?`<button type="button" class="btn" data-sa="ed-x">닫기</button>`:`${E.id?`<button type="button" class="btn ghost danger" data-sa="ed-del">지우기</button>`:""}<button type="button" class="btn" data-sa="ed-x">닫기</button><button type="button" class="btn primary" data-sa="ed-save">저장</button>`}</div></div>`}
function spEdSave(keep){return smQ(()=>spEdSave0(keep))}
async function spEdSave0(keep){const E=SP.ed;if(!E)return null;E.name=String(E.name||"").trim();E.customer=String(E.customer||"").trim();if(!E.name&&!E.customer){toast("고객사나 사업명을 적어 주세요");SP.step="info";spRender();return null}if(!E.name)E.name=`(${E.customer})`;
  const d=E.data;if(E.stage==="won"){d.won=d.won||{};if(!d.won.date)d.won.date=todayKey;if(d.won.amount==null||d.won.amount==="")d.won.amount=smN(d.amount)}
  if((E.stage==="lost"||E.stage==="hold")&&!((d.lost||{}).date))d.lost=Object.assign({},d.lost||{},{date:todayKey});
  const N=SP.na;if(N&&String(N.title||"").trim()){d.acts=d.acts||[];d.acts.push({id:smUid("a"),date:N.date||"",kind:N.kind||"기타",title:N.title.trim(),done:!!(N.date&&N.date<todayKey)});SP.na={date:todayKey,kind:N.kind,title:""}}
  if(E.id){const cur=smD().opps.find(x=>x.id===E.id);if(cur&&cur.data){["logs","nego_open"].forEach(k=>{if(cur.data[k]!==undefined)d[k]=JSON.parse(JSON.stringify(cur.data[k]))})}}
  const row={name:E.name,customer:E.customer,stage:E.stage,owner_email:E.owner_email||null,data:d},isNew=!E.id;row.id=isNew?smUid("so"):E.id;
  if(!d.no)d.no=smNextNo(E.customer,d.kind);if(!d.kind&&(d.lines||[]).length){const by={};d.lines.forEach(l=>{by[l.kind]=(by[l.kind]||0)+smN(l.qty)*smN(l.price)});d.kind=Object.keys(by).sort((a,b)=>by[b]-by[a])[0]}
  try{let r;try{r=await smOppSave(row,isNew)}catch(x){if(!(x&&(x.code==="23505"||/duplicate/i.test(x.message||""))))throw x;await F("salesLoad",true);d.no=smNextNo(E.customer,d.kind);r=await smOppSave(row,isNew)}SP.ok=Date.now();if(isNew)toast(`관리번호 ${d.no} 가 부여되었습니다`);const D=smD(),i=D.opps.findIndex(x=>x.id===r.id);if(i>=0)D.opps[i]=r;else D.opps.push(r);
    if(keep){const st=SP.step;spOpenEd(r);SP.step=st}else{SP.openId=null;SP.ed=null;toast("저장했습니다")}spRender();return r}catch(x){SP.err=(x&&x.hint)||errText(x);toast(SP.err);spHeadSv();return null}}
// 💰 매출로 넘기기 — 계약금액을 달마다 나눠 매출 관리 줄로 (해마다 한 줄, 이 수주 건에 이음)
// ✓ 수주 — 계약 금액 · 납품 일정 → 매출 관리 줄(해마다 한 줄, opp_id). 다시 정하기 = 실적은 두고 예정만 바꿈
function spWinOpen(id){const D=smD(),o=(SP.ed&&SP.ed.id===id)?SP.ed:D.opps.find(x=>x.id===id);if(!o)return;const d=o.data||{},w=d.won||{},L=smDels(id).filter(x=>x.plan);
  const dels=L.length?L.map(x=>({date:x.d||smME(x.ym),amount:x.plan})):[{date:smME(d.deliv||"")||"",amount:0}];
  SP.win={id,name:o.name,customer:o.customer,date:w.date||todayKey,amount:o.stage==="won"&&smN(w.amount)?smN(w.amount):smAmt(o),est:smAmt(o),dels,redo:o.stage==="won"};
  spRender();setTimeout(()=>{const f=$("smPage").querySelector('[data-w="amount"]');if(f){f.focus();try{f.select()}catch(_){}}},0)}
const spWinRest=()=>{const W=SP.win,n=W.dels.length;return smN(W.amount)-W.dels.slice(0,n-1).reduce((a,x)=>a+smN(x.amount),0)};
function spWinHtml(){const W=SP.win,n=W.dels.length,rest=spWinRest(),g=smN(W.amount)-W.est;
  const row=(x,i)=>`<li><input type="date" data-wd="${i}|date" value="${esc(x.date||"")}" aria-label="납품예정일"><span class="sm-wm">${x.date?esc(smYM(x.date.slice(0,7)))+" 매출":'<span class="dn">납품예정일을 입력해 주세요</span>'}</span>${i<n-1?`<input class="num" inputmode="numeric" data-wd="${i}|amount" value="${esc(x.amount?smW(x.amount):"")}" placeholder="금액" aria-label="금액">`:`<b class="sm-wr${rest<=0?" dn":""}" title="계약 금액 − 위 줄 금액">${smW(rest)}</b>`}${n>1?`<button type="button" class="sm-lk" data-wx="${i}" aria-label="이 납품 빼기">✕</button>`:"<span></span>"}</li>`;
  return `<div class="sm-scrim" data-sa="win-x"></div><div class="sm-pop wide sm-win" role="dialog" aria-label="수주"><h3>${W.redo?"납품 일정 변경":"수주 확정"}</h3><p class="dim">${esc(W.customer||"")} · ${esc(W.name||"")}</p>
    <div class="sm-g3"><label class="sm-f"><span>계약일</span><input type="date" data-w="date" value="${esc(W.date||"")}"></label><label class="sm-f"><span>최종 계약 금액 (원) <em>VAT 별도</em></span><input class="num" inputmode="numeric" data-w="amount" value="${esc(W.amount?smW(W.amount):"")}"></label>
      <div class="sm-f"><span>목표 금액 대비</span><p class="sm-wg">${W.est?(g?`<b class="${g>0?"up":"dn"}">${g>0?"+":"−"}${smW(Math.abs(g))}</b> <span class="dim">목표 ${smW(W.est)}</span>`:`<span class="dim">목표 금액과 같습니다</span>`):`<span class="dim">목표 금액 없음</span>`}</p></div></div>
    <h4 class="sm-wh">납품 일정 <span class="dim">납품예정일이 속한 월에 매출이 계상됩니다 · 마지막 행은 잔여 금액 자동 계산</span></h4>
    <ul class="sm-wl">${W.dels.map(row).join("")}</ul><button type="button" class="btn sm ghost" data-sa="win-add">＋ 분할 납품 추가</button>
    ${W.redo?`<p class="dim sm-hint">등록된 매출 실적은 유지하고 매출 계획만 이 일정으로 변경합니다.</p>`:""}
    <div class="sm-row"><button type="button" class="btn" data-sa="win-x">취소</button><button type="button" class="btn primary" data-sa="win-go">${W.redo?"매출 계획 변경":"수주 확정 · 매출 계획 반영"}</button></div></div>`}
async function spSyncRev(o,dels){const D=smD(),by={};dels.forEach(x=>{const y=+x.date.slice(0,4),m=+x.date.slice(5,7);by[y]=by[y]||{};const e=by[y][m]=by[y][m]||{plan:0,d:""};e.plan+=x.amount;if(!e.d||x.date>e.d)e.d=x.date});
  const w=(o.data||{}).won||{};
  for(const r of smRevOf(o.id)){const y=r.year,mo={};Object.entries(r.data.months||{}).forEach(([m,x])=>{if(x&&x.act!=null)mo[m]={plan:0,act:x.act}});Object.entries(by[y]||{}).forEach(([m,x])=>{mo[m]=Object.assign(mo[m]||{act:null},{plan:x.plan,d:x.d})});delete by[y];
    const data=Object.assign({},r.data,{customer:r.data.customer||o.customer||"",name:r.data.name||o.name,months:mo,opp_id:o.id,contract:"계약완료"});
    if(!Object.keys(mo).length){await spSave(()=>api.salesRevDel(r.id));D.rev=D.rev.filter(x=>x!==r)}
    else{const s=await spSave(()=>api.salesRevSave({id:r.id,year:y,data},false));Object.assign(r,s||{},{data})}}
  for(const y of Object.keys(by)){const mo={};Object.entries(by[y]).forEach(([m,x])=>{mo[m]={plan:x.plan,act:null,d:x.d}});
    const row={id:smUid("rv"),year:+y,data:{customer:o.customer||"",name:o.name,contract:"계약완료",opp_id:o.id,months:mo,note:w.contract_no||""}};const s=await spSave(()=>api.salesRevSave(row,true));D.rev.push(Object.assign({},s||row,{data:row.data}))}}
function spWinGo(){return smQ(()=>spWinGo0())}
async function spWinGo0(){const W=SP.win;if(!W)return;const A=smN(W.amount);if(!A){toast("최종 계약 금액을 적어 주세요");return}
  const rest=spWinRest();if(W.dels.some(x=>!x.date)){toast("납품예정일을 모두 적어 주세요");return}if(W.dels.slice(0,-1).some(x=>!smN(x.amount))){toast("나눠서 납품하는 금액을 적어 주세요");return}if(rest<=0){toast("나눈 금액이 계약 금액보다 큽니다");return}
  const dels=W.dels.map((x,i)=>({date:x.date,amount:i<W.dels.length-1?smN(x.amount):rest}));
  const D=smD(),base=(SP.ed&&SP.ed.id===W.id)?SP.ed:D.opps.find(x=>x.id===W.id);if(!base)return;
  const d=JSON.parse(JSON.stringify(base.data||{}));d.won=Object.assign({},d.won||{},{date:W.date||todayKey,amount:A});delete d.won.rev_basis;if(base.stage!=="won")delete d.lost;
  try{const r=await spSave(()=>smOppSave({id:W.id,name:base.name,customer:base.customer,stage:"won",owner_email:base.owner_email||null,data:d},false));const i=D.opps.findIndex(x=>x.id===r.id);if(i>=0)D.opps[i]=r;
    await spSyncRev(r,dels);SP.win=null;if(SP.ed&&SP.ed.id===r.id){spOpenEd(r);SP.step="result"}
    toast(W.redo?"매출 계획을 변경했습니다":`수주 확정 · 매출 계획 ${dels.length}건을 반영했습니다`);spRender()}catch(_){}}
// ✗ 실주 — 지움 (매출 실적이 있는 매출 관리 줄만 남김)
// ✗ 실주 — 사유를 받아 stage 'lost' 로 남김 (관리대장) · 매출 예정만 지움(실적 있는 줄은 남김)
function spLoseOpen(id){const o=smD().opps.find(x=>x.id===id);if(!o)return;SP.lose={id,name:o.name,no:smNo(o),reason:"",winner:"",price:"",note:""};spRender();setTimeout(()=>{const f=$("smPage").querySelector('[data-lz="reason"]');if(f)f.focus()},0)}
function spLoseHtml(){const L=SP.lose,R=smRevOf(L.id);
  return `<div class="sm-scrim" data-sa="lose-x"></div><div class="sm-pop sm-lose" role="dialog" aria-label="실주"><h3>실주 처리</h3><p class="dim">${esc(L.no)} · ${esc(L.name)} — 종결 사업으로 분류되며, 관리대장에 사유와 함께 보존됩니다.</p>
    <div class="sm-g2"><label class="sm-f"><span>실주 사유 <em>꼭</em></span><select data-lz="reason"><option value="">고르기</option>${SM_LOST.map(k=>`<option${k===L.reason?" selected":""}>${k}</option>`).join("")}</select></label><label class="sm-f"><span>낙찰 업체 <em>아는 경우</em></span><input data-lz="winner" value="${esc(L.winner)}"></label>
      <label class="sm-f"><span>낙찰 가격 (원) <em>아는 경우</em></span><input data-lz="price" class="num" inputmode="numeric" value="${esc(L.price?smW(L.price):"")}"></label><div></div></div>
    <label class="sm-f"><span>메모</span><textarea data-lz="note" rows="2" placeholder="예: 경쟁사 대비 단가 약 20% 높음">${esc(L.note)}</textarea></label>
    <label class="sm-f"><span>Lessons Learned <em>연간 계획 실주 분석에 집계</em></span><textarea data-lz="lesson" rows="2" placeholder="예: 연동단 표준화로 원가 10% 절감 방안 선행 검토">${esc(L.lesson||"")}</textarea></label>
    ${R.length?`<p class="dim sm-hint">매출 관리의 이 건 매출 예정은 삭제합니다${R.some(r=>smRA(r.data))?" (실적 있는 줄은 남깁니다)":""}.</p>`:""}
    <div class="sm-row"><button type="button" class="btn" data-sa="lose-x">취소</button><button type="button" class="btn danger" data-sa="lose-go">실주 처리</button></div></div>`}
function spLostGo(){return smQ(()=>spLostGo0())}
async function spLostGo0(){const L=SP.lose;if(!L)return;if(!L.reason){toast("실주 사유를 선택해 주세요");return}const D=smD(),o=(SP.ed&&SP.ed.id===L.id)?SP.ed:D.opps.find(x=>x.id===L.id);if(!o)return;
  const d=JSON.parse(JSON.stringify(o.data||{}));d.lost={reason:L.reason,date:todayKey,winner:String(L.winner||"").trim(),win_price:smN(L.price)||"",note:String(L.note||"").trim(),lesson:String(L.lesson||"").trim()};
  try{for(const r of smRevOf(L.id)){if(smRA(r.data)){const mo={};Object.entries(r.data.months||{}).forEach(([m,x])=>{if(x&&x.act!=null)mo[m]={plan:0,act:x.act}});const data=Object.assign({},r.data,{months:mo,opp_id:null});await spSave(()=>api.salesRevSave({id:r.id,year:r.year,data},false));r.data=data}else{await spSave(()=>api.salesRevDel(r.id));D.rev=D.rev.filter(x=>x!==r)}}
    const r=await spSave(()=>smOppSave({id:L.id,name:o.name,customer:o.customer,stage:"lost",owner_email:o.owner_email||null,data:d},false));const i=D.opps.findIndex(x=>x.id===r.id);if(i>=0)D.opps[i]=r;
    SP.lose=null;if(SP.ed&&SP.ed.id===r.id){spOpenEd(r);SP.step="result"}toast("실주 처리했습니다 · 관리대장에 보존됩니다");spRender()}catch(_){}}
/* ---------- 연간 계획 ---------- */
function spPlanCalc(y){const D=smD(),p=smPlan(y),d=(p&&p.data)||{};const R=smRevs(y);
  const rows=D.opps.filter(o=>+((o.data||{}).plan_year)===y).map(o=>{const won=o.stage==="won",L=R.filter(r=>r.data.opp_id===o.id),dy=smDelY(o);
    return {key:"o:"+o.id,src:"opp",opp:o,customer:o.customer||"",name:o.name,tier:SM_TIER[o.stage]||"도전",order:won?smWonAmt(o):smAmt(o),oact:won&&smWonY(o)===y?smWonAmt(o):0,
      rev:won?L.reduce((a,r)=>a+smRP(r.data),0):(smOpen(o)&&dy===y?smAmt(o):0),revWhy:won?"수주 — 매출 관리의 매출 예정":dy===y?"수주 전 — 예상 금액 (예상 납품 시기가 이 해)":dy?`수주 전 — 예상 납품 시기가 ${dy}년`:"수주 전 — 예상 납품 시기를 적어 주세요",ract:L.reduce((a,r)=>a+smRA(r.data),0)}});
  (d.manual||[]).forEach(m=>{const AL=(D.rev||[]).filter(r=>r.data&&r.data.plan_mid===m.id),L=AL.filter(r=>r.year===y);
    rows.push({key:"m:"+m.id,src:"manual",m,linked:AL.length>0,customer:m.customer||"",name:m.name||"",tier:m.tier||"도전",order:smN(m.order),oact:null,rev:AL.length?L.reduce((a,r)=>a+smRP(r.data),0):smN(m.rev),revWhy:AL.length?"매출 관리의 매출 예정":"직접 적은 매출 목표",ract:AL.length?L.reduce((a,r)=>a+smRA(r.data),0):null})});
  const won=D.opps.filter(o=>o.stage==="won"&&smWonY(o)===y);
  return {rows,order:rows.reduce((a,r)=>a+r.order,0),rev:rows.reduce((a,r)=>a+r.rev,0),oact:won.reduce((a,o)=>a+smWonAmt(o),0),ract:R.reduce((a,r)=>a+smRA(r.data),0),
    extraWon:won.filter(o=>+((o.data||{}).plan_year)!==y),d}}
function spPlanFrozen(P){return P.rows.map(r=>({key:r.key,src:r.src,customer:r.customer,name:r.name,tier:r.tier,order:r.order,rev:r.rev}))}
function spPlanDirty(y){const p=smPlan(y),B=smBases(y),lb=B[B.length-1];if(!p||!lb)return !!p;const P=spPlanCalc(y),a=JSON.stringify(spPlanFrozen(P).map(r=>[r.key,r.order,r.rev])),b=JSON.stringify((lb.snap.plan.rows||[]).map(r=>[r.key,r.order,r.rev]));return a!==b||(P.d.memo||"")!==(lb.snap.plan.memo||"")}
function spPlanBar(y){const p=smPlan(y),B=smBases(y),lb=B[B.length-1],ceo=SM.me.approve,ed=SM.me.edit,P=spPlanCalc(y);
  const hist=B.length?`<details class="sm-hist"><summary>기준 기록 ${B.length}</summary><ol>${B.map(b=>`<li>v${b.rev} · ${esc(fmtDT(b.approved_at).slice(0,10))} · ${esc(b.approved_name||"")}${b.note?` — ${esc(b.note)}`:""} · 수주 ${smW(b.snap.plan.order_target)} · 매출 ${smW(b.snap.plan.rev_target)}</li>`).join("")}</ol></details>`:"";
  const f=n=>n?`<b class="${n>0?"up":"dn"}">${n>0?"+":""}${smW(n)}</b>`:"같음";
  const diff=lb?`<span class="dim">기준 v${lb.rev} 대비 수주 목표 ${f(P.order-smN(lb.snap.plan.order_target))} · 매출 목표 ${f(P.rev-smN(lb.snap.plan.rev_target))}</span>`:"";
  if(p&&p.status==="pending")return `<div class="sm-pbar pend"><span class="sm-st pend">승인 요청 중</span><span>${esc(p.req_name||"")} · ${esc(fmtDT(p.req_at||"").slice(5,16))}${p.req_note?` — ${esc(p.req_note)}`:""}</span>${diff}<span class="spacer"></span>
    ${ceo?`<input data-sn class="sm-note" placeholder="의견 (반려할 때는 꼭)" value="${esc(SP.note)}"><button type="button" class="btn" data-sa="reject">반려</button><button type="button" class="btn primary" data-sa="approve">승인</button>`:ed?`<button type="button" class="btn sm" data-sa="withdraw">요청 거두기</button>`:""}${hist}</div>`;
  const chg=p&&p.status==="approved"&&spPlanDirty(y);
  const rej=p&&p.status==="draft"&&p.decide_note&&p.decided_at&&(!lb||p.decided_at>lb.approved_at)?`<span class="sm-rej">반려: ${esc(p.decide_note)}</span>`:"";
  const lbl=!p&&!P.rows.length?`<span class="sm-st none">아직 계획이 없습니다</span><span class="dim">수주계획에서 '${y}년 계획에 넣기'를 체크하거나, 아래 '＋ 직접 추가'로 입력합니다.</span>`
    :p&&p.status==="approved"&&!chg?`<span class="sm-st ok">승인됨 · 기준 v${p.rev}</span><span class="dim">${esc(lb?lb.approved_name||"":"")} ${esc(lb?fmtDT(lb.approved_at).slice(0,10):"")}</span>`
    :`<span class="sm-st draft">${p&&p.rev?`변경안 (기준 v${p.rev})`:"작성 중"}</span>${diff}${rej}`;
  return `<div class="sm-pbar">${lbl}<span class="spacer"></span>${ed&&P.rows.length&&!(p&&p.status==="approved"&&!chg)?`<input data-rn class="sm-note" placeholder="요청 메모 (선택)" value="${esc(SP.reqNote||"")}"><button type="button" class="btn primary" data-sa="request">${p&&p.rev?"변경 승인 요청":"대표이사 승인 요청"}</button>`:""}${hist}</div>`}
function spPlanTab(){const y=SP.year,P=spPlanCalc(y),p=smPlan(y),ro=spRO()||(!!p&&p.status==="pending"),D=smD();
  const custs=[...new Set(P.rows.map(r=>r.customer||"(고객사 없음)").concat(P.extraWon.map(o=>o.customer||"(고객사 없음)")))].sort((a,b)=>a.localeCompare(b,"ko"));
  const tierOrd=["확정","유력","도전","보류","실주"],so=smSortGet("plan",spIsB()?"grp":"made"),flat=so!=="cust"&&so!=="grp";
  const made=r=>r.src==="opp"?String(r.opp.created_at||""):String(r.m.at||"0");
  const row=r=>{const id=r.src==="opp"?r.opp.id:r.m.id,dead=r.tier==="실주"||r.tier==="보류",cu=flat&&r.customer?`<small class="sm-pc">${esc(r.customer)}</small>`:"";
    return `<tr class="${dead?"dead":""}"><td><span class="sm-tier t-${r.tier}">${r.src==="opp"&&r.opp.stage==="stop"?"중단":r.tier}</span></td>
      <td>${r.src==="manual"&&!ro?`<input data-c="m|${id}|name" value="${esc(r.name)}" placeholder="사업">`:(r.src==="opp"?`<button type="button" class="sm-dn" data-det="${esc(id)}" title="상세 보기">${cu}${smNo(r.opp)?`<i class="sm-nob">${esc(smNo(r.opp))}</i>`:""}${esc(r.name)}${r.opp.stage==="lost"&&((r.opp.data||{}).lost||{}).lesson?`<small class="sm-lesson">Lessons Learned: ${esc(r.opp.data.lost.lesson)}</small>`:""}</button>`:`<span class="sg-t">${cu}${esc(r.name)}</span>`)}</td>
      <td><span class="sm-src ${r.src}">${r.src==="opp"?"수주계획":"직접 입력"}</span></td>
      <td class="num">${r.src==="manual"&&!ro?`<input data-c="m|${id}|order" class="num" inputmode="numeric" value="${esc(smW(r.order))}">`:smW(r.order)}</td><td class="num act">${r.oact==null?'<span class="dim">—</span>':smW(r.oact)}</td>
      <td class="num">${!ro&&r.src==="manual"&&!r.linked?`<input data-c="m|${id}|rev" class="num" inputmode="numeric" value="${esc(r.rev?smW(r.rev):"")}">`:`<span class="sm-auto" title="${esc(r.revWhy)}">${r.rev?smW(r.rev):'<span class="dim">0</span>'}</span>`}</td><td class="num act">${r.ract==null?'<span class="dim">—</span>':smW(r.ract)}</td>
      <td class="x">${ro?"":r.src==="opp"?`<button type="button" class="sm-lk" data-pout="${esc(id)}" title="수주계획의 '계획에 넣기'를 해제합니다">빼기</button>`:`<button type="button" class="sm-lk" data-mx="${esc(id)}">지우기</button>`}</td></tr>`};
  const xRow=o=>`<tr class="ex"><td><span class="sm-tier t-확정">수주</span></td><td><button type="button" class="sm-dn" data-det="${esc(o.id)}">${flat?`<small class="sm-pc">${esc(o.customer||"")}</small>`:""}${esc(o.name)}</button></td><td><span class="sm-src x">계획 밖</span></td><td></td><td class="num act">${smW(smWonAmt(o))}</td><td></td><td></td><td></td></tr>`;
  const cmpP={made:(a,b)=>made(a).localeCompare(made(b)),amt:(a,b)=>b.order-a.order,tier:(a,b)=>tierOrd.indexOf(a.tier)-tierOrd.indexOf(b.tier)||made(a).localeCompare(made(b))}[so]||((a,b)=>0);
  const lbG=smBases(y).slice(-1)[0],inB=new Set(lbG?(lbG.snap.plan.rows||[]).map(r=>r.key):[]),isDead=r=>r.tier==="실주"||r.tier==="보류";
  const grp=(title,sub,R,X)=>R.length||(X&&X.length)?`<tbody class="sm-pg"><tr class="gh"><td colspan="3"><i class="pdot"></i><b>${title}</b> <span class="dim">${sub}</span></td><td class="num">${smW(R.reduce((a,r)=>a+r.order,0))}</td><td class="num act">${smW(R.reduce((a,r)=>a+(r.oact||0),0)+(X||[]).reduce((a,o)=>a+smWonAmt(o),0))}</td><td class="num">${smW(R.reduce((a,r)=>a+r.rev,0))}</td><td></td><td></td></tr>${[...R].sort((a,b)=>made(a).localeCompare(made(b))).map(row).join("")}${(X||[]).map(xRow).join("")}</tbody>`:"";
  const body=so==="grp"?grp("계획 사업",lbG?`승인 기준 v${lbG.rev} 반영 사업`:"승인 전",P.rows.filter(r=>(!lbG||inB.has(r.key))&&!isDead(r)))+grp("추가 발굴 사업","승인 후 추가 · 계획 외 수주",lbG?P.rows.filter(r=>!inB.has(r.key)&&!isDead(r)):[],P.extraWon)+grp("실주 · 중단 사업","사유 및 Lessons Learned",P.rows.filter(isDead))
    :flat?`<tbody class="sm-pg">${[...P.rows].sort(cmpP).map(row).join("")}</tbody>${P.extraWon.length?`<tbody class="sm-pg"><tr class="gh"><td colspan="8"><i class="pdot"></i><b>계획 밖 수주</b> <span class="dim">${P.extraWon.length}건</span></td></tr>${P.extraWon.map(xRow).join("")}</tbody>`:""}`:custs.map(c=>{const R=P.rows.filter(r=>(r.customer||"(고객사 없음)")===c).sort((a,b)=>tierOrd.indexOf(a.tier)-tierOrd.indexOf(b.tier));const X=P.extraWon.filter(o=>(o.customer||"(고객사 없음)")===c);
    const so=R.reduce((a,r)=>a+r.order,0),sr=R.reduce((a,r)=>a+r.rev,0);
    return `<tbody class="sm-pg"><tr class="gh"><td colspan="3"><i class="pdot"></i><b>${esc(c)}</b> <span class="dim">${R.length?R.length+"건":"계획 밖 수주만"}</span></td><td class="num">${R.length?smW(so):""}</td><td></td><td class="num">${R.length?smW(sr):""}</td><td></td><td></td></tr>${R.map(row).join("")}
      ${X.map(xRow).join("")}</tbody>`}).join("");
  const tiers=["확정","유력","도전"].map(t=>{const R=P.rows.filter(r=>r.tier===t);return `<span class="sm-tier t-${t}">${t}</span> ${smW(R.reduce((a,r)=>a+r.order,0))}`}).join(" · ");
  const A=SP.pAdd||{};
  const add=ro?"":`<tbody class="sm-add"><tr><td><select data-pa="tier">${["확정","유력","도전"].map(t=>`<option${t===(A.tier||"도전")?" selected":""}>${t}</option>`).join("")}</select></td><td><input data-pa="name" value="${esc(A.name||"")}" placeholder="＋ 직접 추가 — 사업 이름"></td><td><input data-pa="customer" value="${esc(A.customer||"")}" placeholder="고객사" list="smCu2"></td><td><input data-pa="order" class="num" inputmode="numeric" value="${esc(A.order?smW(A.order):"")}" placeholder="수주 목표"></td><td><input type="month" data-pa="deliv" value="${esc(A.deliv||"")}" aria-label="납품 달" title="납품 달 — 적으면 매출 관리에 매출 예정으로 들어갑니다"></td><td><input data-pa="rev" class="num" inputmode="numeric" value="${esc(A.rev?smW(A.rev):"")}" placeholder="매출 금액"></td><td></td><td class="x"><button type="button" class="btn sm" data-sa="padd">넣기</button></td></tr></tbody>`;
  const lb=smBases(y).slice(-1)[0],miss=lb?(lb.snap.plan.rows||[]).map(r=>{const c=P.rows.find(x=>x.key===r.key);return c&&c.tier!=="실주"?null:Object.assign({},r,{why:!c?"계획 제외 · 삭제":`실주${((c.opp.data||{}).lost||{}).reason?" · "+c.opp.data.lost.reason:""}`})}).filter(Boolean):[],hold=D.opps.filter(o=>o.stage==="hold");
  const sug=so==="grp"&&!ro?D.opps.filter(o=>smOpen(o)&&!(o.data||{}).plan_year&&smOppY(o)===y):[];
  const sugH=sug.length?`<div class="sm-sug"><b>계획 미반영 사업 — ${y}년 수주 예상 ${sug.length}건</b>${sug.map(o=>`<span class="sm-sugi"><button type="button" class="sm-dn" data-det="${esc(o.id)}">${esc(o.name)}</button> <span class="dim">${esc(o.customer||"")} · ${smW(smAmt(o))}</span> <button type="button" class="btn sm" data-pin="${esc(o.id)}">＋ 계획 반영</button></span>`).join("")}</div>`:"";
  return `<div class="sm-plan-w">${spPlanBar(y)}${sugH}<div class="sm-tools sm-pt"><label class="sm-sort">정렬 <select data-ss="plan">${[["grp","계획 · 추가 · 실주 구분"],["made","작성순"],["cust","고객사별"],["amt","수주 목표순"],["tier","구분순"]].map(([k,l])=>`<option value="${k}"${k===so?" selected":""}>${l}</option>`).join("")}</select></label><span class="dim sm-help">사업명을 누르면 상세 정보 · 정렬 기준은 개인별로 저장됩니다</span></div>
  <div class="sg-w soft"><table class="sg sg-p"><colgroup><col class="c-ti"><col class="c-nm"><col class="c-src"><col class="c-m"><col class="c-m"><col class="c-m"><col class="c-m"><col class="c-x2"></colgroup>
    <thead><tr><th>구분</th><th>사업</th><th>출처</th><th class="n">수주 목표</th><th class="n">수주 실적</th><th class="n">매출 목표</th><th class="n">매출 실적</th><th></th></tr></thead>
    ${body||`<tbody><tr><td colspan="8" class="hint dim">${y}년 계획에 넣은 수주계획이 없습니다. 수주계획에서 '${y}년 계획에 넣기'를 체크하거나 아래에 직접 추가합니다.</td></tr></tbody>`}${add}
    <tfoot><tr><td colspan="3">합계 <span class="sm-tiers">${tiers}</span></td><td class="num">${smW(P.order)}</td><td class="num">${smW(P.oact)}${P.order?` <span class="pc">${smPct(P.oact,P.order)}%</span>`:""}</td><td class="num">${smW(P.rev)}</td><td class="num">${smW(P.ract)}${P.rev?` <span class="pc">${smPct(P.ract,P.rev)}%</span>`:""}</td><td></td></tr></tfoot></table></div>
  <datalist id="smCu2">${[...new Set(D.opps.map(o=>o.customer).filter(Boolean))].map(c=>`<option value="${esc(c)}">`).join("")}</datalist>
  <p class="dim sm-foot">구분은 단계에서 자동으로: 수주 = 확정 · 협상 · 입찰 = 유력 · 견적 · 발굴 = 도전. 매출 목표: 수주한 건 = 매출 관리의 매출 예정 · 수주 전 건 = 예상 금액(예상 납품 시기가 이 해일 때) · 직접 추가 = 납품 달을 적으면 매출 관리에도 들어갑니다. 수주 · 매출 실적은 그해 전체(계획 밖 포함)입니다.</p>
  <div class="sm-two"><label class="sm-memo"><b>전략 · 기획 메모</b><textarea data-c="p|memo|memo" rows="4" placeholder="올해 방향, 꼭 따낼 사업, 신규 고객 개척 등"${ro?" readonly":""}>${esc(P.d.memo||"")}</textarea></label>
    <div class="sm-memo"><b>실주 · 제외 분석 <span class="dim">${lb?`승인 기준 v${lb.rev} 대비 실주 · 제외 ${miss.length}건`:"승인된 기준 없음"}</span></b>${miss.length?`<table class="sm-mini"><tbody>${miss.map(r=>`<tr><td>${esc(r.customer||"")}</td><td>${esc(r.name)}<br><small class="dim">${esc(r.why)}</small></td><td class="num">${smW(r.order)}</td></tr>`).join("")}</tbody><tfoot><tr><td colspan="2">합계</td><td class="num">${smW(miss.reduce((a,r)=>a+smN(r.order),0))}</td></tr></tfoot></table>`:`<p class="dim">없습니다</p>`}${hold.length?`<p class="dim sm-hint">보류 ${hold.length}건: ${hold.map(o=>esc(o.name)).join(" · ")}</p>`:""}</div></div></div>`}
async function spPlanPut(y,mut,extra){const D=smD(),p=smPlan(y),d=JSON.parse(JSON.stringify((p&&p.data)||{}));d.manual=d.manual||[];d.rev_t=d.rev_t||{};if(mut)mut(d);
  const tmp=p?Object.assign({},p,{data:d}):{year:y,data:d,status:"draft",rev:0,cash:{}};const i0=D.plans.findIndex(x=>x.year===y);if(i0>=0)D.plans[i0]=tmp;else D.plans.push(tmp);
  const P=spPlanCalc(y);d.rows=spPlanFrozen(P);d.order_target=P.order;d.rev_target=P.rev;
  const row=Object.assign({year:y,data:d},extra||{});spLater();
  try{const r=await spSave(()=>api.salesPlanSave(row));const i=D.plans.findIndex(x=>x.year===y);if(i>=0)D.plans[i]=r;else D.plans.push(r);spLater();return r}catch(_){}}

/* ---------- 매출 관리 ---------- */
function spCell(c,v,o){o=o||{};const ro=o.ro||spRO(),cls=o.num?"num":"";
  if(o.opts){if(ro){const x=o.opts.find(z=>String(Array.isArray(z)?z[0]:z)===String(v||""));return `<span class="sg-t">${esc(Array.isArray(x)?x[1]:x||"")}</span>`}
    return `<select data-c="${c}">${o.blank!==false?`<option value="">${o.blank||""}</option>`:""}${o.opts.map(x=>{const [k,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(k)}"${String(k)===String(v||"")?" selected":""}>${esc(l)}</option>`}).join("")}</select>`}
  if(ro)return `<span class="sg-t ${cls}">${esc(o.num?smW(v):v||"")}</span>`;
  return `<input data-c="${c}" class="${cls}"${o.num?' inputmode="numeric"':""}${o.ph?` placeholder="${esc(o.ph)}"`:""} value="${esc(o.num?(v===""||v==null?"":smW(v)):v||"")}" autocomplete="off">`}
const spCellRO=(c,v,o)=>spCell(c,v,Object.assign({},o||{},{ro:true}));
function spRev(){const y=SP.year,so={opp:0,plan:1,me:2},R=smRevs(y).sort((a,b)=>String(a.data.customer||"").localeCompare(String(b.data.customer||""),"ko")||so[smRevSrc(a.data)]-so[smRevSrc(b.data)]||String(a.created_at||"").localeCompare(String(b.created_at||""))),ro=true,canUp=!spRO(),m=SP.mode,D=smD();
  const B=smBases(y),lb=B[B.length-1],bRows=lb?(lb.snap.rev_rows||[]):[],showB=m==="plan"&&!!lb,showC=m==="plan";
  const cm=y===new Date().getFullYear()?new Date().getMonth()+1:y<new Date().getFullYear()?13:0;
  const val=(r,i)=>{const x=(r.data.months||{})[i]||{};return m==="act"?(x.act==null?"":x.act):(x.plan||"")};
  const tot=r=>m==="act"?smRA(r.data):smRP(r.data);
  const src=r=>{const s=smRevSrc(r.data);if(s==="opp"){const o=D.opps.find(x=>x.id===r.data.opp_id);return `<button type="button" class="sm-rs opp" data-det="${esc(r.data.opp_id)}" title="${esc(o?`${smNo(o)} ${o.name}`:"수주 건")} — 누르면 상세">📈 ${esc(o&&smNo(o)||"수주 건")}</button>`}if(s==="plan")return `<button type="button" class="sm-rs plan" data-gop="1" title="연간 계획의 직접 추가 줄 — 누르면 연간 계획으로">📅 연간 계획</button>`;return `<span class="sm-rs me">✏️ 직접</span>`};
  const cgap=r=>{const o=smRevSrc(r.data)==="opp"&&D.opps.find(x=>x.id===r.data.opp_id);if(!o||o.stage!=="won")return '<span class="dim">—</span>';const A=smWonAmt(o),pa=smRevPlanAll(o.id),g=pa-A;return `<span title="계약 ${smW(A)}원 · 이 수주 건의 매출 예정 합계(모든 해) ${smW(pa)}원">${g?`<span class="${g>0?"up":"dn"}">${g>0?"+":""}${smW(g)}</span>`:'<span class="up">같음</span>'}</span>`};
  const dSpan=d=>d?`<span class="${d>0?"up":"dn"}">${d>0?"+":""}${smW(d)}</span>`:'<span class="dim">같음</span>';
  const row=(r,n)=>{const b=bRows.find(x=>x.id===r.id),bp=b?smRP(b.data):null;
    return `<tr class="s-${smRevSrc(r.data)}"><td class="rn">${n+1}</td><td>${spCellRO(`r|${r.id}|customer`,r.data.customer,{ph:"고객사"})}</td><td>${spCellRO(`r|${r.id}|name`,r.data.name,{ph:"사업"})}</td><td class="src">${src(r)}</td>
      ${Array.from({length:12},(_,i)=>`<td class="${i+1<cm?"past":""}">${spCellRO(`r|${r.id}|m${i+1}`,val(r,i+1),{num:1})}</td>`).join("")}
      <td class="num tot">${smW(tot(r))}</td>${showB?`<td class="num bd">${bp==null?'<span class="up">새로</span>':dSpan(smRP(r.data)-bp)}</td>`:""}${showC?`<td class="num bd">${cgap(r)}</td>`:""}
      <td>${spCellRO(`r|${r.id}|note`,r.data.note||"")}</td>${ro?"":`<td class="x"><button type="button" class="sg-x" data-rx="${esc(r.id)}" tabindex="-1" aria-label="이 줄 지우기">✕</button></td>`}</tr>`};
  const mt=i=>R.reduce((a,r)=>a+smN(val(r,i)),0);
  const cols=3+12+1+(showB?1:0)+(showC?1:0)+1;
  const bd=showB?R.reduce((a,r)=>a+smRP(r.data),0)-bRows.reduce((a,b)=>a+smRP(b.data),0):0;
  return `<div class="sm-tools"><span class="sm-seg" role="group" aria-label="무엇을 쓰나"><button type="button" data-sm="plan" aria-pressed="${m==="plan"}">예정</button><button type="button" data-sm="act" aria-pressed="${m==="act"}">실적</button></span>
    <span class="dim sm-help">${m==="plan"?`매출 <b>계획</b> — 조회 전용. 수정은 사업 화면(납품 일정) 또는 연간 계획에서${lb?` · 기준 대비 = 승인된 기준 v${lb.rev}`:""}`:"매출 <b>실적</b> — 사업 화면의 납품 일정 표 또는 엑셀 업로드로 입력"}</span><span class="spacer"></span>
    <button type="button" class="btn sm" data-sa="xl-down">⬇ 엑셀 내려받기</button>${!canUp?"":`<label class="btn sm" title="내려받은 파일에서 예정 · 실적을 고쳐 올립니다 (있는 줄만, 새 줄은 수주계획에서)">⬆ 엑셀 올리기<input type="file" accept=".xlsx,.csv" data-xl hidden></label>`}</div>
  <div class="sg-w"><table class="sg sg-r"><colgroup><col class="c-rn"><col class="c-cu"><col class="c-nm2"><col class="c-src">${Array.from({length:12},()=>'<col class="c-mm">').join("")}<col class="c-tt">${showB?'<col class="c-bd">':""}${showC?'<col class="c-bd">':""}<col class="c-no2">${ro?"":'<col class="c-x">'}</colgroup>
    <thead><tr><th class="rn"></th><th>고객사</th><th>사업 (매출 건)</th><th>출처</th>${Array.from({length:12},(_,i)=>`<th class="${i+1<cm?"past":""}">${i+1}월</th>`).join("")}<th>합계</th>${showB?`<th>기준 대비</th>`:""}${showC?`<th title="수주 건: 매출 예정 합계(모든 해) − 계약 금액">계약 대비</th>`:""}<th>비고 · 사유</th>${ro?"":"<th></th>"}</tr></thead>
    <tbody>${R.map(row).join("")}${ro?"":`<tr class="new"><td class="rn">＋</td><td>${spCellRO("r|new|customer","",{ph:"고객사"})}</td><td>${spCellRO("r|new|name","",{ph:"여기에 쓰면 새 매출 건"})}</td><td colspan="${cols-2+(ro?0:1)}" class="dim hint">고객사나 사업을 쓰고 Tab 을 누르면 새 줄이 생성됩니다 · Tab 다음 칸 · Enter 아래 칸</td></tr>`}</tbody>
    <tfoot><tr class="sum"><td></td><td colspan="3">${y}년 ${m==="act"?"실적":"예정"} 합계</td>${Array.from({length:12},(_,i)=>`<td class="num">${mt(i+1)?smW(mt(i+1)):""}</td>`).join("")}<td class="num tot">${smW(R.reduce((a,r)=>a+tot(r),0))}</td>${showB?`<td class="num bd">${bd?dSpan(bd):""}</td>`:""}${showC?"<td></td>":""}<td></td>${ro?"":"<td></td>"}</tr></tfoot></table></div>`}
async function spRevEdit(id,k,v){const D=smD(),y=SP.year;let r=id==="new"?null:D.rev.find(x=>x.id===id);const isNew=!r;
  if(isNew){if(!String(v||"").trim())return;r={id:smUid("rv"),year:y,data:{customer:"",name:"",months:{},note:""},created_at:new Date().toISOString()}}
  const d=r.data=JSON.parse(JSON.stringify(r.data||{}));d.months=d.months||{};
  if(/^m\d+$/.test(k)){const mi=k.slice(1),x=d.months[mi]=Object.assign({plan:0,act:null},d.months[mi]||{});if(SP.mode==="act")x.act=v===""?null:smN(v);else x.plan=v===""?0:smN(v);if(!x.plan&&x.act==null)delete d.months[mi]}
  else if(k==="opp_id"){d.opp_id=v||null;const o=v&&D.opps.find(x=>x.id===v);if(o){if(!d.customer)d.customer=o.customer||"";if(!d.name)d.name=o.name}}
  else d[k]=k==="customer"||k==="name"?String(v).trim():v;
  if(isNew){D.rev.push(r);SP.pendFocus=k==="customer"?`r|${r.id}|name`:`r|${r.id}|m1`}
  spLater();
  try{const s=await spSave(()=>api.salesRevSave({id:r.id,year:r.year,data:d},isNew));const i=D.rev.findIndex(x=>x.id===r.id);if(i>=0)D.rev[i]=Object.assign({},s,{data:d,created_at:s.created_at||r.created_at})}catch(_){}}
/* ---------- 엑셀 내려받기 · 올리기 (.xlsx — 압축 없이 묶고, 올릴 때는 브라우저의 deflate 풀기) ---------- */
const SM_XH=["번호 (지우지 마십시오)","고객사","사업 (매출 건)","출처",...Array.from({length:12},(_,i)=>[`${i+1}월 예정`,`${i+1}월 실적`]).flat(),"비고"];
const SM_CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function smCrc(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=SM_CRC[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
function smZip(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;
  for(const [name,text] of files){const nb=enc.encode(name),db=enc.encode(text),crc=smCrc(db),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,crc,true);h.setUint32(18,db.length,true);h.setUint32(22,db.length,true);h.setUint16(26,nb.length,true);parts.push(new Uint8Array(h.buffer),nb,db);
    const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint32(16,crc,true);c.setUint32(20,db.length,true);c.setUint32(24,db.length,true);c.setUint16(28,nb.length,true);c.setUint32(42,off,true);
    cen.push(new Uint8Array(c.buffer),nb);off+=30+nb.length+db.length}
  const cs=cen.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}
function spXlDown(){const y=SP.year,R=smRevs(y).sort((a,b)=>String(a.data.customer||"").localeCompare(String(b.data.customer||""),"ko")),D=smD();
  const x=s=>String(s==null?"":s).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"");
  const col=i=>{let s="";i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
  const S=(r,i,v,st)=>`<c r="${col(i)}${r}" t="inlineStr"${st?` s="${st}"`:""}><is><t xml:space="preserve">${x(v)}</t></is></c>`,N=(r,i,v)=>v===""||v==null?"":`<c r="${col(i)}${r}" s="2"><v>${smN(v)}</v></c>`;
  const rows=[`<row r="1">${SM_XH.map((h,i)=>S(1,i,h,1)).join("")}</row>`].concat(R.map((rv,j)=>{const r=j+2,d=rv.data,o=d.opp_id&&D.opps.find(z=>z.id===d.opp_id);
    const sv=smRevSrc(d),cells=[S(r,0,rv.id),S(r,1,d.customer),S(r,2,d.name),S(r,3,sv==="opp"?`수주 건${o?" · "+o.name:""}`:sv==="plan"?"연간 계획":"직접")];for(let mth=1;mth<=12;mth++){const mm=(d.months||{})[mth]||{};cells.push(N(r,2+mth*2,mm.plan||""),N(r,3+mth*2,mm.act==null?"":mm.act))}cells.push(S(r,28,d.note||""));return `<row r="${r}">${cells.join("")}</row>`}));
  const W=[14,16,30,22,...Array(24).fill(14),30];
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane xSplit="3" ySplit="1" topLeftCell="E2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${W.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"${i===0?' hidden="1"':""}/>`).join("")}</cols><sheetData>${rows.join("")}</sheetData></worksheet>`;
  const files=[["[Content_Types].xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${y}년 매출" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="10"/><name val="맑은 고딕"/></font><font><b/><sz val="10"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE1EAF0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ["xl/worksheets/sheet1.xml",sheet]];
  const b=smZip(files),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=`매출관리_${y}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast(`${y}년 매출 ${R.length}건을 엑셀로 받았습니다`)}
async function smUnzip(buf){const u=new Uint8Array(buf),dv=new DataView(buf);let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error("엑셀(.xlsx) 파일이 아닙니다");
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const out={},dec=new TextDecoder();
  for(let i=0;i<n;i++){const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=dec.decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
    if(!/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(name))continue;const ln=dv.getUint16(lo+26,true),le=dv.getUint16(lo+28,true),raw=u.subarray(lo+30+ln+le,lo+30+ln+le+csz);
    if(meth===0)out[name]=dec.decode(raw);else{if(typeof DecompressionStream==="undefined")throw new Error("이 브라우저는 엑셀 읽기를 못 합니다 (크롬 · 엣지 최신판을 써 주세요)");const s=new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));out[name]=await new Response(s).text()}}
  return out}
async function spXlRead(file){let rows;
  if(/\.csv$/i.test(file.name)){const t=await file.text();rows=t.replace(/\r/g,"").split("\n").filter(Boolean).map(l=>{const o=[];let cur="",q=false;for(const ch of l){if(ch==='"'){q=!q;continue}if(ch===","&&!q){o.push(cur);cur="";continue}cur+=ch}o.push(cur);return o})}
  else{const z=await smUnzip(await file.arrayBuffer()),P=new DOMParser(),ss=z["xl/sharedStrings.xml"]?[...P.parseFromString(z["xl/sharedStrings.xml"],"application/xml").getElementsByTagName("si")].map(s=>[...s.getElementsByTagName("t")].map(t=>t.textContent).join("")):[];
    const sh=P.parseFromString(z["xl/worksheets/sheet1.xml"]||"","application/xml"),cidx=r=>{const m=/^([A-Z]+)/.exec(r||"");let n=0;for(const ch of m?m[1]:"A")n=n*26+ch.charCodeAt(0)-64;return n-1};
    rows=[...sh.getElementsByTagName("row")].map(rw=>{const o=[];[...rw.getElementsByTagName("c")].forEach(c=>{const t=c.getAttribute("t"),v=c.getElementsByTagName("v")[0],is=c.getElementsByTagName("is")[0];o[cidx(c.getAttribute("r"))]=t==="s"?ss[+(v&&v.textContent)]||"":t==="inlineStr"?(is?[...is.getElementsByTagName("t")].map(x=>x.textContent).join(""):""):v?v.textContent:""});return o})}
  const H=(rows[0]||[]).map(h=>String(h||"").trim()),ix=k=>H.findIndex(h=>h.startsWith(k));
  const iId=ix("번호"),iC=ix("고객사"),iN=ix("사업"),iK=ix("계약"),iNo=ix("비고");if(iC<0||iN<0)throw new Error("첫 줄에 '고객사' · '사업' 칸이 있어야 합니다 (내려받은 양식을 써 주세요)");
  const D=smD(),y=SP.year,cur=smRevs(y),out=[];
  rows.slice(1).forEach(r=>{const cu=String(r[iC]||"").trim(),nm=String(r[iN]||"").trim();if(!cu&&!nm)return;const months={};
    for(let m=1;m<=12;m++){const pi=ix(`${m}월 예정`),ai=ix(`${m}월 실적`),pv=pi>=0?r[pi]:"",av=ai>=0?r[ai]:"";const p=pv===""||pv==null?0:smN(pv),a=av===""||av==null?null:smN(av);if(p||a!=null)months[m]={plan:p,act:a}}
    const id=iId>=0?String(r[iId]||"").trim():"",old=(id&&cur.find(x=>x.id===id))||cur.find(x=>x.data.customer===cu&&x.data.name===nm);
    const data=Object.assign({},old?old.data:{opp_id:null},{customer:cu,name:nm,contract:iK>=0&&SM_CONTRACT.includes(String(r[iK]||"").trim())?String(r[iK]).trim():(old?old.data.contract:undefined),months,note:iNo>=0?String(r[iNo]||""):(old?old.data.note:"")});
    const same=old&&JSON.stringify([old.data.customer,old.data.name,old.data.contract,old.data.months||{},old.data.note||""])===JSON.stringify([data.customer,data.name,data.contract,data.months,data.note]);
    out.push({id:old?old.id:null,data,kind:!old?"skip":same?"same":"chg",was:old?smRP(old.data)+"/"+smRA(old.data):""})});
  SP.imp={file:file.name,list:out,year:y};spRender()}
function spImpHtml(){const I=SP.imp,L=I.list,c=k=>L.filter(x=>x.kind===k).length;
  return `<div class="sm-scrim" data-sa="imp-x"></div><div class="sm-pop wide" role="dialog" aria-label="엑셀 올리기"><h3>엑셀 올리기 — ${I.year}년 매출</h3><p class="dim">${esc(I.file)} · 바뀌는 줄 <b>${c("chg")}</b> · 같은 줄 ${c("same")}${c("skip")?` · <b class="dn">건너뛰는 새 줄 ${c("skip")}</b> (새 매출은 수주계획에서 입력합니다)`:""}. 파일에 없는 줄은 그대로 둡니다.</p>
  <div class="sm-impl">${L.filter(x=>x.kind!=="same").map(x=>`<div class="sm-imr ${x.kind}"><span class="sm-tag">${x.kind==="skip"?"건너뜀":"바뀜"}</span><b>${esc(x.data.customer)} · ${esc(x.data.name)}</b><span class="dim">예정 ${smW(smRP(x.data))} · 실적 ${smW(smRA(x.data))}</span></div>`).join("")||`<p class="dim">바뀌는 줄이 없습니다</p>`}</div>
  <div class="sm-row"><button type="button" class="btn" data-sa="imp-x">취소</button><button type="button" class="btn primary" data-sa="imp-go"${c("chg")?"":" disabled"}>반영하기</button></div></div>`}
async function spImpGo(){const I=SP.imp;if(!I)return;const D=smD();let n=0;
  for(const x of I.list.filter(z=>z.kind==="chg")){const isNew=!x.id,id=x.id||smUid("rv");try{const s=await spSave(()=>api.salesRevSave({id,year:I.year,data:x.data},isNew));const i=D.rev.findIndex(r=>r.id===id);if(i>=0)D.rev[i]=s;else D.rev.push(s);n++}catch(_){break}}
  SP.imp=null;toast(`${n}줄을 반영했습니다`);spRender()}

/* ---------- 영업 담당 (대표이사 · 운영 관리자) ---------- */
/* ---------- 상세 창 (사업명을 누르면) ---------- */
function spDetHtml(){const o=smD().opps.find(x=>x.id===SP.det);if(!o)return "";const d=o.data||{},w=d.won||{},ls=d.lost||{},L=d.lines||[],A=smActs(o),M=[...(d.memos||[])].sort((a,b)=>String(b.at).localeCompare(String(a.at))),DL=smDels(o.id),c=d.cust||{};
  const won=o.stage==="won",rp=DL.reduce((a,x)=>a+x.plan,0),ra=DL.reduce((a,x)=>a+(x.act||0),0);
  const kv=(k,v)=>v?`<div><small>${k}</small><b>${v}</b></div>`:"";
  const nx=A.filter(a=>!a.done).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(0,3),dn=A.filter(a=>a.done).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,3);
  return `<div class="sm-scrim" data-sa="det-x"></div><div class="sm-pop wide sm-det" role="dialog" aria-label="상세"><div class="sm-dh">${spChip(o.stage)}<code class="sm-nob big">${esc(smNo(o))}</code><h3>${esc(o.name)}</h3><span class="spacer"></span><button type="button" class="sm-lk" data-sa="det-x" aria-label="닫기">✕</button></div>
    <p class="dim">${esc(o.customer||"")}${d.kind?` · ${esc(d.kind)}`:""}${smOwnerNm(o)?` · 담당 ${esc(smOwnerNm(o))}`:""}${c.contact?` · 고객 ${esc(c.contact)} ${esc(c.title||"")}${c.dept?` (${esc(c.dept)})`:""}`:""}${o.created_at?` · 등록 ${esc(fmtDT(o.created_at).slice(0,10))}`:""}</p>
    <div class="sm-dk">${kv("고객 예산",smN(d.budget)?smW(d.budget):"")}${kv("목표 금액",smW(smAmt(o)))}${kv("계약 금액",won?smW(w.amount):"")}${kv("매출 예정",DL.length?smW(rp):"")}${kv("매출 실적",DL.length?smW(ra):"")}${kv("수주 예상",smYM(d.close))}${kv("납품 예상",smYM(d.deliv))}${won?kv("계약일",esc(String(w.date||"").replace(/-/g,"."))):""}${o.stage==="lost"?kv("실주",esc([ls.reason,ls.winner?`낙찰 ${ls.winner}`:""].filter(Boolean).join(" · "))):""}</div>
    ${d.note?`<p class="sm-dnote">${esc(d.note)}</p>`:""}
    ${L.length?`<h4>품목</h4><table class="sm-mini"><tbody>${L.map(l=>`<tr><td>${esc(l.kind||"")}</td><td>${esc(l.name||"")}</td><td class="num">${smW(l.qty)} × ${smW(l.price)}</td><td class="num"><b>${smW(smN(l.qty)*smN(l.price))}</b></td></tr>`).join("")}</tbody></table>`:""}
    <div class="sm-two"><div><h4>활동</h4><ul class="sm-dl2">${nx.map(a=>`<li><b>${esc(smMD(a.date))}</b> <i class="sm-ak">${esc(a.kind)}</i> ${esc(a.title||"")} <em>${esc(smDday(a.date))}</em></li>`).join("")}${dn.map(a=>`<li class="done"><span>${esc(smMD(a.date))}</span> <i class="sm-ak">${esc(a.kind)}</i> ${esc(a.title||"")}</li>`).join("")||(nx.length?"":`<li class="dim">활동이 없습니다</li>`)}</ul></div>
      <div><h4>📝 메모 ${M.length}</h4><ul class="sm-dl2">${M.slice(0,5).map(m=>`<li><span class="dim">${esc(fmtDT(m.at).slice(2,10))} ${esc(m.name||"")}</span> ${esc(m.text)}</li>`).join("")||`<li class="dim">메모가 없습니다</li>`}</ul></div></div>
    ${DL.length?`<h4>납품 · 매출</h4><table class="sm-mini"><tbody>${DL.map(x=>`<tr><td>${esc(x.d?x.d.replace(/-/g,"."):smYM(x.ym))}</td><td class="num">예정 ${smW(x.plan)}</td><td class="num">${x.act==null?'<span class="dim">실적 —</span>':"실적 "+smW(x.act)}</td></tr>`).join("")}</tbody></table>`:""}
    <div class="sm-row"><button type="button" class="btn" data-sa="det-x">닫기</button><button type="button" class="btn primary" data-sa="det-edit">${spIsB()?"사업 화면에서 열기":spRO()?"수주계획에서 보기":"수주계획에서 수정"} →</button></div></div>`}

/* ---------- 📒 관리대장 (실주 포함 · 번호 연도별) ---------- */
const SP_BKF=[["all","전체"],["open","진행"],["won","수주"],["lost","실주"],["hold","보류"]];
function spBookList(){const B=SP.bk,q=B.q.trim().toLowerCase();return smD().opps.filter(o=>(B.y==="all"||smNo(o).startsWith(String(B.y).slice(2)+"-"))&&(B.f==="all"||(B.f==="open"?smOpen(o):o.stage===B.f))&&(!q||[smNo(o),o.name,o.customer,(o.data||{}).kind,smOwnerNm(o)].join(" ").toLowerCase().includes(q)))
  .sort({no:(a,b)=>smNo(a).split("-").pop().localeCompare(smNo(b).split("-").pop())||smNo(a).localeCompare(smNo(b)),new:(a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")),cust:(a,b)=>String(a.customer||"").localeCompare(String(b.customer||""),"ko")||smNo(a).localeCompare(smNo(b)),amt:(a,b)=>smAmt(b)-smAmt(a)}[B.sort]||(()=>0))}
const spBookRes=o=>{const d=o.data||{},w=d.won||{},l=d.lost||{};return o.stage==="won"?`계약 ${String(w.date||"").replace(/-/g,".")}${w.contract_no?` · ${w.contract_no}`:""}`:o.stage==="lost"?`${l.reason||"실주"}${l.winner?` · 낙찰 ${l.winner}`:""}`:o.stage==="hold"?`보류${l.reason?" · "+l.reason:""}`:(smNextAct(o)?`다음: ${smMD(smNextAct(o).date)} ${smNextAct(o).kind}`:"")};
function spBook(){const B=SP.bk,D=smD(),L=spBookList(),ys=[...new Set(D.opps.map(o=>smNo(o).slice(0,2)).filter(x=>/^\d\d$/.test(x)))].sort().map(x=>2000+ +x);
  const all=D.opps.filter(o=>B.y==="all"||smNo(o).startsWith(String(B.y).slice(2)+"-")),n=k=>all.filter(o=>k==="open"?smOpen(o):o.stage===k).length,wn=n("won"),ln=n("lost");
  return `<div class="sm-tools"><label class="sm-sort">번호 연도 <select data-by>${[["all","전체"],...ys.map(y=>[y,y+"년"])].map(([k,l])=>`<option value="${k}"${String(k)===String(B.y)?" selected":""}>${l}</option>`).join("")}</select></label>
    ${SP_BKF.map(([k,l])=>`<button type="button" class="sm-chip${B.f===k?" on":""}" data-bf="${k}">${l} <b>${k==="all"?all.length:n(k)}</b></button>`).join("")}
    <input type="search" class="sm-q" data-bq placeholder="찾기 (번호 · 사업 · 고객사 · 담당)" value="${esc(B.q)}" aria-label="찾기"><label class="sm-sort">정렬 <select data-bs>${[["no","관리번호순"],["new","최근 등록"],["cust","고객사별"],["amt","금액 큰 순"]].map(([k,l])=>`<option value="${k}"${k===B.sort?" selected":""}>${l}</option>`).join("")}</select></label><span class="spacer"></span><button type="button" class="btn sm" data-sa="book-xl">⬇ 엑셀 내려받기</button></div>
  <p class="sm-bksum">등록 <b>${all.length}</b>건 · 진행 ${n("open")} · 수주 ${wn} · 실주 ${ln} · 보류 ${n("hold")}${wn+ln?` · 결과 난 것 중 수주 <b>${Math.round(wn/(wn+ln)*100)}%</b>`:""}</p>
  <div class="sg-w soft"><table class="sg sg-b"><colgroup><col style="width:140px"><col style="width:92px"><col style="width:140px"><col><col style="width:96px"><col style="width:86px"><col style="width:128px"><col style="width:128px"><col style="width:128px"><col style="width:84px"><col style="width:210px"></colgroup>
    <thead><tr><th>관리번호</th><th>등록일</th><th>고객사</th><th>사업명</th><th>장비</th><th>단계</th><th class="n">고객 예산</th><th class="n">목표 금액</th><th class="n">계약 금액</th><th>담당</th><th>결과 · 다음</th></tr></thead>
    <tbody>${L.map(o=>{const d=o.data||{};return `<tr class="s-${o.stage}"><td><code class="sm-nob">${esc(smNo(o)||"—")}</code></td><td class="dim">${esc(fmtDT(o.created_at||"").slice(2,10))}</td><td>${esc(o.customer||"")}</td><td><button type="button" class="sm-dn" data-det="${esc(o.id)}">${esc(o.name||"")}</button></td><td>${esc(d.kind||"")}</td><td>${spChip(o.stage)}</td>
      <td class="num">${smN(d.budget)?smW(d.budget):""}</td><td class="num">${smW(smAmt(o))}</td><td class="num">${o.stage==="won"?`<b>${smW(smWonAmt(o))}</b>`:""}</td><td>${esc(smOwnerNm(o))}</td><td class="sm-bkr">${esc(spBookRes(o))}</td></tr>`}).join("")||`<tr><td colspan="11" class="hint dim">이 조건에 맞는 사업이 없습니다</td></tr>`}</tbody></table></div>
  <p class="dim sm-foot">관리번호 = 연도 - 업체 코드 - 장비 구분 - 그해 순번 (한 번 붙으면 바뀌지 않습니다) · 실주 · 보류도 남습니다 · 사업명을 누르면 상세</p>`}
function smXlsxDown(fname,sheet,H,rows,W){const x=v=>String(v==null?"":v).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"");
  const col=i=>{let s="";i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
  const cell=(r,i,v)=>typeof v==="number"?`<c r="${col(i)}${r}" s="2"><v>${v}</v></c>`:v===""||v==null?"":`<c r="${col(i)}${r}" t="inlineStr"${r===1?' s="1"':""}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const data=[H,...rows].map((row,j)=>`<row r="${j+1}">${row.map((v,i)=>cell(j+1,i,v)).join("")}</row>`).join("");
  const sh=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${W.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${data}</sheetData></worksheet>`;
  const st=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="10"/><name val="맑은 고딕"/></font><font><b/><sz val="10"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE1EAF0"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const files=[["[Content_Types].xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${x(sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels",`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml",st],["xl/worksheets/sheet1.xml",sh]];
  const b=smZip(files),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=fname;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function spBookXl(){const L=spBookList();smXlsxDown(`관리대장_${SP.bk.y==="all"?"전체":SP.bk.y}.xlsx`,"관리대장",["관리번호","등록일","고객사","사업명","장비 구분","단계","고객 예산","목표 금액","계약 금액","담당","결과 · 다음","품목"],
  L.map(o=>{const d=o.data||{};return [smNo(o),String(o.created_at||"").slice(0,10),o.customer||"",o.name||"",d.kind||"",smStNm(o.stage),smN(d.budget)||"",smAmt(o)||"",o.stage==="won"?smWonAmt(o):"",smOwnerNm(o),spBookRes(o),(d.lines||[]).map(l=>`${l.kind} ${l.name} ${l.qty}×${smW(l.price)}`).join(" / ")]}),[14,11,16,32,11,9,15,15,15,10,30,40]);toast(`관리대장 ${L.length}건을 엑셀로 받았습니다`)}

/* ---------- 🏷 코드 (업체 · 장비 구분) ---------- */
function spCodesHtml(){const C=SP.codes,D=smD(),uc=new Set(D.opps.map(o=>o.customer)),uk=new Set(D.opps.map(o=>(o.data||{}).kind).concat(D.opps.flatMap(o=>((o.data||{}).lines||[]).map(l=>l.kind))));
  const list=(k,title,used,ph)=>`<div class="sm-cdc"><h4>${title}</h4><ul>${C[k].map((x,i)=>{const u=used.has(x._o||x.name)&&!!x._o;return `<li><input data-cd="${k}|${i}|name" value="${esc(x.name)}" placeholder="${ph}"${u?' readonly title="쓰고 있는 이름은 바꿀 수 없습니다"':""}><input class="sm-cdk" data-cd="${k}|${i}|code" value="${esc(x.code)}" placeholder="코드" maxlength="4">${u?`<span class="dim sm-cdu">사용 중</span>`:`<button type="button" class="sm-lk" data-cdx="${k}|${i}" aria-label="빼기">✕</button>`}</li>`}).join("")}</ul><button type="button" class="btn sm ghost" data-cda="${k}">＋ 추가</button></div>`;
  return `<div class="sm-scrim" data-sa="codes-x"></div><div class="sm-pop wide" role="dialog" aria-label="코드"><h3>코드 관리 — 관리번호 체계</h3><p class="dim">관리번호 = 연도 - <b>업체 코드</b> - <b>장비 구분 코드</b> - 그해 순번 (예: ${esc(String(new Date().getFullYear()).slice(2))}-HS-CN-007). 코드는 영문 · 숫자 2~4자. 코드를 바꿔도 이미 붙은 번호는 그대로입니다.</p>
    <div class="sm-two">${list("customers","업체",uc,"고객사 이름")}${list("kinds","장비 구분 · 품목 구분",uk,"예: 콘솔")}</div>
    <div class="sm-row"><button type="button" class="btn" data-sa="codes-x">취소</button><button type="button" class="btn primary" data-sa="codes-save">저장</button></div></div>`}
async function spCodesSave(){const C=SP.codes,clean=a=>a.map(x=>({name:String(x.name||"").trim(),code:String(x.code||"").trim().toUpperCase()})).filter(x=>x.name||x.code);
  const out={customers:clean(C.customers),kinds:clean(C.kinds)};
  for(const k of ["customers","kinds"]){const L=out[k];if(L.some(x=>!x.name||!/^[A-Z0-9]{2,4}$/.test(x.code))){toast("이름과 코드(영문 · 숫자 2~4자)를 모두 적어 주세요");return}if(new Set(L.map(x=>x.code)).size<L.length||new Set(L.map(x=>x.name)).size<L.length){toast("같은 이름이나 코드가 두 번 있습니다");return}}
  try{const r=await spSave(()=>api.salesConfSave(out));SM.data.conf=r||out;SP.codes=null;toast("코드를 저장했습니다");spRender()}catch(_){}}
function spStaff(){const L=SM.staff||[],T=SM.teams||[],ca=!!SM.me.assign,team=L.filter(s=>s.via==="team"),pick=L.filter(s=>s.via!=="team");
  return `<div class="sm-scrim" data-sa="staff-x"></div><div class="sm-pop wide" role="dialog" aria-label="사용 권한"><h3>사용 권한</h3>
  <p class="dim">작성: 영업 조직 소속 전원 + 대표이사가 지정한 다른 조직 인원 · 열람: 영업 조직의 상위 조직장 · 대표이사${ca?"":" · 변경은 대표이사만 할 수 있습니다."}</p>
  <h4>영업 조직</h4><div class="sm-tchk">${T.map(t=>`<label class="${t.is_sales?"on":""}"><input type="checkbox" data-stm="${esc(t.id)}"${t.is_sales?" checked":""}${ca?"":" disabled"}> ${esc(t.name)}</label>`).join("")||`<span class="dim">팀 목록을 불러오지 못했습니다</span>`}</div>
  <p class="dim sm-hint">소속 인원 ${team.length}명${team.length?": "+team.map(s=>esc(s.name)).join(" · "):""}</p>
  <h4>지정 인원 <span class="dim">다른 조직</span></h4><ul>${pick.map(s=>`<li><b>${esc(s.name)}</b> <span class="dim">${esc(s.team_name||"")}</span>${ca?`<button type="button" class="btn sm ghost danger" data-sx="${esc(s.email)}">해제</button>`:""}</li>`).join("")||`<li class="dim">지정된 인원이 없습니다</li>`}</ul>
  <div class="sm-row"><button type="button" class="btn" data-sa="staff-x">닫기</button>${ca?`<button type="button" class="btn primary" data-sa="staff-add">조직도에서 지정</button>`:""}</div></div>`}
/* ---------- 이벤트 ---------- */
function spSetPath(o,path,v){const k=path.split(".");let x=o;for(let i=0;i<k.length-1;i++){x[k[i]]=x[k[i]]&&typeof x[k[i]]==="object"?x[k[i]]:{};x=x[k[i]]}x[k[k.length-1]]=v}
function spInput(e){const t=e.target;if(spIsB()&&typeof sbInput==="function"&&sbInput(e))return;if(t.matches("[data-sq]")){SP.q=t.value;const pos=t.selectionStart;spRender();const q=$("smPage").querySelector("[data-sq]");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}return}
  if(t.matches("[data-sn]")){SP.note=t.value;return}if(t.matches("[data-rn]")){SP.reqNote=t.value;return}
  if(t.dataset.na){SP.na=SP.na||{};SP.na[t.dataset.na]=t.value;return}
  if(t.dataset.ai&&SP.ed&&t.type!=="checkbox"){const [i,k]=t.dataset.ai.split("|"),a=SP.ed.data.acts[+i];if(a){a[k]=t.value;SP.ed._dirty=true}return}
  if(t.dataset.li&&SP.ed){const [i,k]=t.dataset.li.split("|"),l=(SP.ed.data.lines||[])[+i];if(l){l[k]=k==="qty"||k==="price"?smN(t.value):t.value;SP.ed._dirty=true}return}
  if(t.dataset.nc&&SP.ed&&SP.ed._nc){SP.ed._nc[t.dataset.nc]=t.value;return}
  if(t.matches("[data-mm]")){SP.memo=t.value;return}
  if(t.dataset.lz&&SP.lose){SP.lose[t.dataset.lz]=t.classList.contains("num")?smN(t.value):t.value;return}
  if(t.dataset.cd&&SP.codes){const [k,i,f]=t.dataset.cd.split("|"),x=SP.codes[k][+i];if(x)x[f]=f==="code"?t.value.toUpperCase():t.value;return}
  if(t.matches("[data-bq]")){SP.bk.q=t.value;const pos=t.selectionStart;spRender();const q=$("smPage").querySelector("[data-bq]");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}return}
  if(t.dataset.w&&SP.win){SP.win[t.dataset.w]=t.classList.contains("num")?smN(t.value):t.value;return}
  if(t.dataset.wd&&SP.win){const [i,k]=t.dataset.wd.split("|"),x=SP.win.dels[+i];if(x)x[k]=k==="amount"?smN(t.value):t.value;return}
  if(t.dataset.pa){SP.pAdd=SP.pAdd||{};SP.pAdd[t.dataset.pa]=t.classList.contains("num")?smN(t.value):t.value;return}
  if(t.dataset.e&&SP.ed&&t.type!=="checkbox"){spSetPath(SP.ed,t.dataset.e,t.classList.contains("num")?(t.value===""?"":smN(t.value)):t.value);SP.ed._dirty=true}}
function spFocus(e){const t=e.target;if(t.tagName==="INPUT"&&t.classList.contains("num")&&t.value){t.value=String(smN(t.value)||"");if(!t.readOnly)setTimeout(()=>{try{if(document.activeElement===t)t.select()}catch(_){}},0)}if(t.dataset&&t.dataset.c){t.dataset.v0=t.value;if(t.tagName==="INPUT")try{t.select()}catch(_){}}}
function spBlur(e){const t=e.target;if(t.tagName==="INPUT"&&t.classList&&t.classList.contains("num")&&t.value!=="")t.value=smW(t.value)}
async function spChange(e){const t=e.target;if(t.dataset&&t.dataset.stm!=null){const ids=[...$("smPage").querySelectorAll("[data-stm]")].filter(x=>x.checked).map(x=>x.dataset.stm);try{await spSave(()=>api.salesSetTeams(ids));[SM.teams,SM.staff]=await Promise.all([api.salesTeams(),api.salesStaff()]);toast("영업 조직을 변경했습니다")}catch(_){}spRender();return}if(spIsB()&&typeof sbChange==="function"&&await sbChange(e))return;
  if(t.matches("[data-sy]")){SP.year=+t.value;spRender();return}
  if(t.matches("[data-xl]")){const f=t.files&&t.files[0];t.value="";if(f)try{await spXlRead(f)}catch(x){toast(x.message||String(x))}return}
  if((t.dataset.w||t.dataset.wd)&&SP.win){spLater();return}
  if(t.dataset.ss){smSortSet(t.dataset.ss,t.value);spRender();return}
  if(t.matches("[data-by]")){SP.bk.y=t.value==="all"?"all":+t.value;spRender();return}
  if(t.matches("[data-bs]")){SP.bk.sort=t.value;spRender();return}
  if(t.dataset.lz&&SP.lose){SP.lose[t.dataset.lz]=t.classList.contains("num")?smN(t.value):t.value;return}
  if(t.dataset.li&&SP.ed){const [i,k]=t.dataset.li.split("|"),l=(SP.ed.data.lines||[])[+i];if(l){l[k]=k==="qty"||k==="price"?smN(t.value):t.value;SP.ed._dirty=true}if(k!=="name")spLater();return}
  if(t.dataset.ra){const [rid,m]=t.dataset.ra.split("|"),D=smD(),r=D.rev.find(x=>x.id===rid);if(!r)return;const data=JSON.parse(JSON.stringify(r.data));data.months=data.months||{};const x=data.months[m]=Object.assign({plan:0,act:null},data.months[m]||{});x.act=t.value===""?null:smN(t.value);
    try{const s2=await spSave(()=>api.salesRevSave({id:r.id,year:r.year,data},false));Object.assign(r,s2||{},{data});spLater()}catch(_){}return}
  if(t.dataset.e==="customer"&&SP.ed&&t.value==="__new"){SP.ed._nc={name:"",code:""};spRender();const f=$("smPage").querySelector('[data-nc="name"]');if(f)f.focus();return}
  if(t.dataset.na&&SP.na){SP.na[t.dataset.na]=t.value;return}
  if(t.dataset.ai&&SP.ed&&t.type==="checkbox"){const [i]=t.dataset.ai.split("|"),a=SP.ed.data.acts[+i];if(a){a.done=t.checked;SP.ed._dirty=true;spRender()}return}
  if(t.dataset.e&&SP.ed){if(t.dataset.e==="plan_year_on"){SP.ed.data.plan_year=t.checked?(smOppY(SP.ed)||SP.year):null;SP.ed._dirty=true;spRender();return}
    if(t.tagName==="SELECT"){spSetPath(SP.ed,t.dataset.e,t.value);SP.ed._dirty=true;if(t.dataset.e==="customer"||t.dataset.e==="data.kind")spLater()}return}
  const c=t.dataset.c;if(!c)return;if(t.tagName!=="SELECT"&&t.dataset.v0!=null&&t.dataset.v0===t.value)return;t.dataset.v0=t.value;
  const [sh,id,k]=c.split("|");let v=t.value;if(t.classList.contains("num"))v=v===""?"":String(smN(v));
  if(sh==="r")spRevEdit(id,k,v);
  else if(sh==="p")spPlanPut(SP.year,d=>{d.memo=v});
  else if(sh==="m")spPlanPut(SP.year,d=>{const m=d.manual.find(x=>x.id===id);if(m)m[k]=k==="name"?v:smN(v)})}
// 표(매출 관리 · 연간 계획): Enter = 아래 칸 · ↑↓ = 위아래 줄 / 펼친 수주계획: Enter = 저장
function spKey(e){const t=e.target;if(spIsB()&&typeof sbKey==="function"&&sbKey(e))return;if(e.isComposing||e.keyCode===229)return;
  if(t.dataset&&(t.dataset.w||t.dataset.wd)&&e.key==="Enter"&&SP.win){e.preventDefault();t.dispatchEvent(new Event("change",{bubbles:true}));setTimeout(spWinGo,0);return}
  if(t.dataset&&t.dataset.na&&e.key==="Enter"){e.preventDefault();const b=$("smPage").querySelector('[data-sa="act-add"]');if(b)b.click();return}
  if(t.dataset&&(t.dataset.e||t.dataset.ai||t.dataset.li)&&e.key==="Enter"&&t.tagName==="INPUT"&&!spRO()){e.preventDefault();spEdSave(true);return}
  if(t.dataset&&t.dataset.nc&&e.key==="Enter"){e.preventDefault();const b=$("smPage").querySelector('[data-sa="nc-add"]');if(b)b.click();return}
  if(t.dataset&&t.dataset.pa&&e.key==="Enter"){e.preventDefault();const b=$("smPage").querySelector('[data-sa="padd"]');if(b)b.click();return}
  if(!t.dataset||!t.dataset.c)return;const td=t.closest("td"),tr=t.closest("tr");if(!td||!tr)return;
  let dir=0;if(e.key==="Enter"&&t.tagName!=="TEXTAREA")dir=e.shiftKey?-1:1;else if((e.key==="ArrowDown"||e.key==="ArrowUp")&&t.tagName==="INPUT")dir=e.key==="ArrowDown"?1:-1;
  if(!dir)return;e.preventDefault();const ci=[...tr.children].indexOf(td);let r=dir>0?tr.nextElementSibling:tr.previousElementSibling;
  while(r){const cell=r.children[ci],f=cell&&cell.querySelector("[data-c]");if(f){const k=f.dataset.c;SP.pendFocus=k;f.focus();setTimeout(()=>{const n=$("smPage").querySelector(`[data-c="${CSS.escape(k)}"]`);if(n&&document.activeElement!==n)n.focus();SP.pendFocus=null},0);return}r=dir>0?r.nextElementSibling:r.previousElementSibling}
  const k0=t.dataset.c;SP.pendFocus=k0;t.blur();setTimeout(()=>{const n=$("smPage").querySelector(`[data-c="${CSS.escape(k0)}"]`);if(n&&document.activeElement!==n)n.focus();SP.pendFocus=null},0)}
async function spClick(e){const dpb=e.target.closest(".sm-dpb");if(dpb){smDPOpen(dpb);return}const vb=e.target.closest("[data-ver]");if(vb){if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 변경하시겠습니까?"))return;SP.ver=vb.dataset.ver;try{localStorage.setItem("wk-sm-ver",SP.ver)}catch(_){}SP.openId=null;SP.ed=null;if(typeof SB==="object")SB.form=null;if(SP.tab==="book"&&SP.ver==="B"){SP.tab="opps";SB.view="table"}spRender();return}
  if(spIsB()&&typeof sbClick==="function"&&await sbClick(e))return;const b=e.target.closest("[data-sa],[data-st],[data-sf],[data-sm],[data-oo],[data-stage],[data-go],[data-rx],[data-sx],[data-pout],[data-mx],[data-step],[data-ax],[data-win],[data-lose],[data-wx],[data-goo],[data-gop],[data-det],[data-lx],[data-mx2],[data-bf],[data-cda],[data-cdx],[data-pin]");if(!b)return;
  if(b.dataset.pin){const o=smD().opps.find(x=>x.id===b.dataset.pin);if(!o)return;const d=JSON.parse(JSON.stringify(o.data||{}));d.plan_year=SP.year;try{const r=await spSave(()=>smOppSave({id:o.id,name:o.name,customer:o.customer,stage:o.stage,owner_email:o.owner_email||null,data:d},false));const D=smD(),i=D.opps.findIndex(x=>x.id===r.id);if(i>=0)D.opps[i]=r;toast(`${SP.year}년 계획에 반영했습니다`);spRender()}catch(_){}return}
  if(b.dataset.det){SP.det=b.dataset.det;spRender();return}
  if(b.dataset.lx!=null&&SP.ed){SP.ed.data.lines.splice(+b.dataset.lx,1);SP.ed._dirty=true;spRender();return}
  if(b.dataset.mx2&&SP.ed){if(!await smAsk("이 메모를 삭제하시겠습니까?"))return;SP.ed.data.memos=(SP.ed.data.memos||[]).filter(m=>m.id!==b.dataset.mx2);SP.ed._dirty=true;if(SP.ed.id)await spEdSave(true);else spRender();return}
  if(b.dataset.bf){SP.bk.f=b.dataset.bf;spRender();return}
  if(b.dataset.cda&&SP.codes){SP.codes[b.dataset.cda].push({name:"",code:""});spRender();const f=$("smPage").querySelectorAll(`[data-cd^="${b.dataset.cda}|"][data-cd$="|name"]`);if(f.length)f[f.length-1].focus();return}
  if(b.dataset.cdx&&SP.codes){const [k,i]=b.dataset.cdx.split("|");SP.codes[k].splice(+i,1);spRender();return}
  if(b.dataset.step&&SP.ed){SP.step=b.dataset.step;spRender();return}
  if(b.dataset.win!=null){let id=b.dataset.win;if(!id&&SP.ed){const r=await spEdSave(true);if(!r)return;id=r.id}if(id)spWinOpen(id);return}
  if(b.dataset.lose!=null){const id=b.dataset.lose;if(!id){if(await smAsk("저장하지 않은 새 수주계획입니다. 삭제하시겠습니까?"))spCloseEd(true);return}if(SP.ed&&SP.ed.id===id&&SP.ed._dirty){const r=await spEdSave(true);if(!r)return}spLoseOpen(id);return}
  if(b.dataset.wx!=null&&SP.win){SP.win.dels.splice(+b.dataset.wx,1);spRender();return}
  if(b.dataset.goo){const o=smD().opps.find(x=>x.id===b.dataset.goo);if(!o)return;SP.tab="opps";SP.filt=spFok(o,SP.filt)?SP.filt:"all";spOpenEd(o);SP.step="result";spRender();const n=$("smPage").querySelector(".sm-row.open");if(n)n.scrollIntoView({block:"center"});return}
  if(b.dataset.gop){SP.tab="plan";spRender();return}
  if(b.dataset.ax!=null&&SP.ed){const a=SP.ed.data.acts[+b.dataset.ax];if(!a||!await smAsk(`'${a.title||a.kind}' 활동을 제외하시겠습니까?`))return;SP.ed.data.acts.splice(+b.dataset.ax,1);SP.ed._dirty=true;spRender();return}
  if(b.dataset.go){const [t,f]=b.dataset.go.split("|");if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 이동하시겠습니까?"))return;SP.openId=null;SP.ed=null;SP.tab=t;if(t==="opps"&&f)SP.filt=f;if(t==="rev"&&f)SP.mode=f;spRender();return}
  if(b.dataset.st){if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 이동하시겠습니까?"))return;SP.openId=null;SP.ed=null;SP.tab=b.dataset.st;spRender();return}
  if(b.dataset.sf){SP.filt=b.dataset.sf;spRender();return}
  if(b.dataset.sm){SP.mode=b.dataset.sm;spRender();return}
  if(b.dataset.oo){const id=b.dataset.oo;if(SP.openId===id){spCloseEd();return}if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 다른 줄을 여시겠습니까?"))return;const o=smD().opps.find(x=>x.id===id);if(o){spOpenEd(o);spRender();const f=$("smPage").querySelector(".sm-row.open [data-e]");if(f&&!spRO())f.focus()}return}
  if(b.dataset.stage&&SP.ed){const E=SP.ed,k=b.dataset.stage;if(!smOpen({stage:k}))SP.step="result";E.stage=k;if(k==="won"){E.data.won=E.data.won||{};if(!E.data.won.date)E.data.won.date=todayKey;if(E.data.won.amount==null||E.data.won.amount==="")E.data.won.amount=smAmt(E)}if(k==="lost"||k==="hold")E.data.lost=Object.assign({date:todayKey},E.data.lost||{});E._dirty=true;spRender();return}
  if(b.dataset.rx){const D=smD(),r=D.rev.find(x=>x.id===b.dataset.rx);if(!r||!await smAsk(`'${r.data.name||"매출 건"}' 줄을 삭제하시겠습니까?`))return;try{await spSave(()=>api.salesRevDel(r.id));D.rev=D.rev.filter(x=>x!==r);spRender()}catch(_){}return}
  if(b.dataset.pout){const D=smD(),o=D.opps.find(x=>x.id===b.dataset.pout);if(!o||!await smAsk(`'${o.name}'을(를) ${SP.year}년 계획에서 제외하시겠습니까? (수주계획은 그대로 남습니다)`))return;const d=Object.assign({},o.data,{plan_year:null});
    try{const r=await spSave(()=>smOppSave({id:o.id,data:d},false));Object.assign(o,r);spPlanPut(SP.year)}catch(_){}return}
  if(b.dataset.mx){const id=b.dataset.mx,D=smD(),L=D.rev.filter(r=>r.data&&r.data.plan_mid===id);if(!await smAsk(`이 줄을 삭제하시겠습니까?${L.length?" 매출 관리의 이 줄 예정도 같이 삭제합니다 (실적 있는 줄은 남깁니다).":""}`))return;
    for(const r of L){try{if(smRA(r.data)){const data=Object.assign({},r.data,{plan_mid:null});await spSave(()=>api.salesRevSave({id:r.id,year:r.year,data},false));r.data=data}else{await spSave(()=>api.salesRevDel(r.id));D.rev=D.rev.filter(x=>x!==r)}}catch(_){}}
    spPlanPut(SP.year,d=>{d.manual=d.manual.filter(x=>x.id!==id)});return}
  if(b.dataset.sx){const s=(SM.staff||[]).find(x=>x.email===b.dataset.sx);if(!s||!await smAsk(`${s.name}님의 지정을 해제하시겠습니까?`))return;try{await api.salesSetStaff(s.email,false);SM.staff=await api.salesStaff();spRender()}catch(x){toast((x&&x.hint)||errText(x))}return}
  const a=b.dataset.sa;
  if(a==="close"){closeSalesPage();return}
  if(a==="new"){if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 새로 작성하시겠습니까?"))return;spOpenEd(null);spRender();const f=$("smPage").querySelector('[data-e="customer"]');if(f)f.focus();return}
  if(a==="ed-x"){spCloseEd();return}if(a==="ed-save"){spEdSave();return}
  if(a==="act-add"&&SP.ed){const N=SP.na||{};if(!String(N.title||"").trim()){toast("무엇을 하는지 적어 주세요");const f=$("smPage").querySelector('[data-na="title"]');if(f)f.focus();return}
    SP.ed.data.acts=SP.ed.data.acts||[];SP.ed.data.acts.push({id:smUid("a"),date:N.date||"",kind:N.kind||"기타",title:N.title.trim(),done:!!(N.date&&N.date<todayKey)});SP.na={date:N.date||todayKey,kind:N.kind,title:""};SP.ed._dirty=true;
    if(SP.ed.id){await spEdSave(true)}else spRender();const f=$("smPage").querySelector('[data-na="title"]');if(f)f.focus();return}
  if(a==="win-x"){SP.win=null;spRender();return}
  if(a==="lose-x"){SP.lose=null;spRender();return}if(a==="lose-go"){spLostGo();return}
  if(a==="det-x"){SP.det=null;spRender();return}
  if(a==="det-edit"){const o=smD().opps.find(x=>x.id===SP.det);SP.det=null;if(!o){spRender();return}if(SP.ed&&SP.ed._dirty&&SP.ed.id!==o.id&&!await smAsk("저장하지 않은 내용이 있습니다. 이동하시겠습니까?")){spRender();return}SP.tab="opps";if(!spFok(o,SP.filt))SP.filt="all";spOpenEd(o);SP.step="info";spRender();const n=$("smPage").querySelector(".sm-row.open");if(n)n.scrollIntoView({block:"center"});return}
  if(a==="book-xl"){spBookXl();return}
  if(a==="codes"){const c=smConf();SP.codes={customers:c.customers.map(x=>({name:x.name,code:x.code,_o:x.name})),kinds:c.kinds.map(x=>({name:x.name,code:x.code,_o:x.name}))};spRender();return}
  if(a==="codes-x"){SP.codes=null;spRender();return}if(a==="codes-save"){spCodesSave();return}
  if(a==="li-add"&&SP.ed){const d=SP.ed.data;d.lines=d.lines||[];d.lines.push({id:smUid("l"),kind:d.kind||smConf().kinds[0].name,name:"",qty:1,price:0});SP.ed._dirty=true;spRender();const f=$("smPage").querySelectorAll('[data-li$="|name"]');if(f.length)f[f.length-1].focus();return}
  if(a==="memo-add"&&SP.ed){const t=String(SP.memo||"").trim();if(!t){toast("메모를 적어 주세요");return}const d=SP.ed.data;d.memos=d.memos||[];d.memos.push({id:smUid("mm"),at:new Date().toISOString(),by:smMe(),name:(st.me&&st.me.name)||"",text:t});SP.memo="";SP.ed._dirty=true;if(SP.ed.id)await spEdSave(true);else spRender();return}
  if(a==="memo-all"){SP.memoAll=!SP.memoAll;spRender();return}
  if(a==="nc-x"&&SP.ed){SP.ed._nc=null;spRender();return}
  if(a==="nc-add"&&SP.ed&&SP.ed._nc){const n=String(SP.ed._nc.name||"").trim(),c=String(SP.ed._nc.code||"").trim().toUpperCase(),C=smConf();if(!n||!/^[A-Z0-9]{2,4}$/.test(c)){toast("고객사 이름과 코드(영문 · 숫자 2~4자)를 적어 주세요");return}if(C.customers.some(x=>x.name===n||x.code===c)){toast("이미 있는 이름이나 코드입니다");return}
    const out={customers:C.customers.concat([{name:n,code:c}]),kinds:C.kinds};try{const r=await spSave(()=>api.salesConfSave(out));SM.data.conf=r||out;SP.ed.customer=n;SP.ed._nc=null;SP.ed._dirty=true;spRender()}catch(_){}return}if(a==="win-go"){spWinGo();return}
  if(a==="win-add"&&SP.win){const W=SP.win,last=W.dels[W.dels.length-1];if(last)last.amount=spWinRest();W.dels.push({date:"",amount:0});spRender();const f=$("smPage").querySelectorAll('.sm-wl input[type=date]');if(f.length)f[f.length-1].focus();return}
  if(a==="go-rev"&&SP.ed){const L=smDels(SP.ed.id);if(SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 이동하시겠습니까?"))return;SP.openId=null;SP.ed=null;SP.tab="rev";SP.mode="plan";if(L.length)SP.year=+L[0].ym.slice(0,4);spRender();return}
  if(a==="ed-del"&&SP.ed){const E=SP.ed;if(!await smAsk(`'${E.name}'을(를) 삭제하시겠습니까?`))return;try{await spSave(()=>api.salesOppDel(E.id));const D=smD();D.opps=D.opps.filter(x=>x.id!==E.id);SP.openId=null;SP.ed=null;spRender()}catch(_){}return}
  if(a==="padd"){const A=SP.pAdd||{};if(!String(A.name||"").trim()){toast("사업 이름을 적어 주세요");return}const m={id:smUid("pm"),at:new Date().toISOString(),customer:String(A.customer||"").trim(),name:String(A.name).trim(),tier:A.tier||"도전",order:smN(A.order),rev:smN(A.rev)};SP.pAdd={tier:A.tier};
    if(m.rev&&/^\d{4}-\d\d$/.test(A.deliv||"")){const [yy,mm]=A.deliv.split("-").map(Number),row={id:smUid("rv"),year:yy,data:{customer:m.customer,name:m.name,contract:"계획",plan_mid:m.id,months:{[mm]:{plan:m.rev,act:null,d:smME(A.deliv)}},note:"연간 계획에서"}};
      try{const s2=await spSave(()=>api.salesRevSave(row,true));smD().rev.push(Object.assign({},s2||row,{data:row.data}))}catch(_){}}
    spPlanPut(SP.year,d=>{d.manual.push(m)});return}
  if(a==="xl-down"){spXlDown();return}
  if(a==="imp-x"){SP.imp=null;spRender();return}if(a==="imp-go"){spImpGo();return}
  if(a==="staff"){try{[SM.teams,SM.staff]=await Promise.all([api.salesTeams(),api.salesStaff()])}catch(_){}SP.staffOpen=true;spRender();return}if(a==="staff-x"){SP.staffOpen=false;spRender();return}
  if(a==="staff-add"){const sel=await F("orgPick",{title:"다른 조직 인원 지정",max:20,have:(SM.staff||[]).map(s=>({email:s.email,name:s.name}))});if(!Array.isArray(sel))return;const have=new Set((SM.staff||[]).map(s=>String(s.email).toLowerCase()));
    try{for(const p of sel)if(p&&p.email&&!have.has(String(p.email).toLowerCase()))await api.salesSetStaff(p.email,true);SM.staff=await api.salesStaff();toast("지정 인원을 반영했습니다");spRender()}catch(x){toast((x&&x.hint)||errText(x))}return}
  if(a==="request"){if(!spPlanCalc(SP.year).rows.length){toast("계획에 넣은 줄이 없습니다");return}if(!await smAsk(`${SP.year}년 영업 계획을 대표이사에게 승인 요청하시겠습니까?`))return;
    const r=await spPlanPut(SP.year,null,{status:"pending",req_note:SP.reqNote||""});if(r){SP.reqNote="";toast("승인 요청을 보냈습니다 · 대표이사 🔔 해야 할 것에 올라갑니다");F("alertPaint")}return}
  if(a==="withdraw"){try{const r=await spSave(()=>api.salesPlanSave({year:SP.year,status:"draft"}));const D=smD(),i=D.plans.findIndex(p=>p.year===SP.year);if(i>=0)D.plans[i]=r;spRender();F("alertPaint")}catch(_){}return}
  if(a==="approve"||a==="reject"){const ok=a==="approve",note=String(SP.note||"").trim();if(!ok&&note.length<2){toast("반려 사유를 적어 주세요");const t=$("smPage").querySelector("[data-sn]");if(t)t.focus();return}
    if(ok&&!await smAsk(`${SP.year}년 영업 계획을 승인하시겠습니까? 지금의 계획 줄 · 매출 예정이 새 기준이 됩니다.`))return;
    try{const r=await spSave(()=>api.salesDecide(SP.year,ok,note));SP.note="";await F("salesLoad",true);toast(ok?`승인했습니다 · 기준 v${r}`:"반려했습니다");spRender();F("alertPaint")}catch(_){}return}}
