/* rhy:se · 📈 Sales & Marketing — 버전 B (12/15 저녁 사용자: "사업을 발굴하면 끝 마무리를 해야되니까, 이야기 형식으로 마무리까지의 프로세스를 한번에")
   · sm.js(버전 A)의 데이터 · 도우미 · 창(✓ 수주 · ✗ 실주 · 🏷 코드 · 상세 · 자세히의 입력 칸)을 그대로 쓰고 화면만 다름
     → sm.js 의 spRender 가 SP.ver==="B" 면 sbPage() 를 그리고, 이벤트는 sbClick · sbInput · sbChange · sbKey 가 먼저 받음(처리 못 하면 A 로)
   · 트랙 6칸: 📡 발굴 → 📨 견적 요청 → 📝 견적 제출 → 🤝 협상 → 🏁 결과(✓ 수주 · ✗ 실주 · ⏸ 중단) → 💰 매출
     stage: lead · req · quote(bid) · nego → won · lost · stop(예전 hold 도 중단으로 봄)
   · 📝 기록 하나로 (사용자: "기록으로 통일") = data.logs [{id,kind:'note'|'step'|'negoon'|'cut',step,date,text,plan,done,at,by,name,from,to,pct}]
     미래 날짜 = 다음 할 일 · 지난 날짜 = 있었던 일. 예전 활동(data.acts) · 메모(data.memos)도 같이 보여 줌
   · 견적 회차 = data.quotes [{id,date,amount,lines,why}] — 마지막 견적이 목표 금액 · 품목이 됨
   · ⚠ 멈춤 = 진행 중인데 15일 동안 기록 · 단계 변화가 없음 (사용자: 15일)
   · ✂ 네고 반영 = 계약 금액을 % 또는 새 금액으로, 매출 예정도 같은 비율로 (미리 보고 반영 · 실적은 그대로)
   · 관리대장 = 사업 탭의 [▦ 표로 보기] (A 의 spBook) · 올해 계획 = A 의 연간 계획을 '계획 · 새로 도전 · 놓친 것' 묶음으로 */
const SB={view:"list",filt:"open",form:null,more:false,note:"",ndate:"",kind:"",res:{},who:"",le:null,copen:{},cdraft:{},cle:null};
/* ---------- 💬 경과 기록 코멘트 (12/17 사용자 · SQL 40) — 기록 한 건마다, S&M 을 보는 사람 모두 쓰기, 쓴 사람만 고치기 · 지우기(취소선) ---------- */
const sbCms=()=>(SM.data&&SM.data.cmts)||[];
const sbCmOff=()=>!SM.data||!!SM.data.cmtOff;
const sbIsCeoE=e=>!!(typeof CO!=="undefined"&&CO&&CO.ceo&&CO.ceo.email&&String(CO.ceo.email).toLowerCase()===String(e||"").toLowerCase());
const sbCmT=v=>{const t=new Date(v);if(isNaN(t))return "";const p=n=>String(n).padStart(2,"0");return `${String(t.getFullYear()).slice(2)}.${p(t.getMonth()+1)}.${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}`};
function sbOppCm(o){const L=sbCms().filter(c=>c.opp_id===o.id&&!c.del_at),seen=smSeen()["co"+o.id]||"",me=smMe();return {n:L.length,nw:L.filter(c=>String(c.by_email).toLowerCase()!==me&&String(c.created_at)>seen).length}}
function sbSeenOpp(id){smSeenSet("co"+id,new Date().toISOString());F("alertPaint")}
function sbCmtHtml(x){if(sbCmOff()||!x.src||!x.id||!SP.openId)return "";const oid=SP.openId,C=sbCms().filter(c=>c.opp_id===oid&&c.log_id===x.id),live=C.filter(c=>!c.del_at),open=!!SB.copen[x.id],me=smMe();
  const tog=`<button type="button" class="sb-ctog${live.length?" has":""}${open?" on":""}" data-sbct="${esc(x.id)}" aria-expanded="${open}">${live.length?`코멘트 ${live.length}`:"+ 코멘트"}</button>`;
  const chb=FS("chatSalesBtn",oid,x.id);
  if(!open)return `<div class="sb-cm">${tog}${chb}</div>`;
  const one=c=>{const mine=String(c.by_email).toLowerCase()===me,ceo=sbIsCeoE(c.by_email);
    if(SB.cle&&SB.cle.id===c.id)return `<div class="sb-c ed"><textarea rows="2" data-sbced="${esc(c.id)}" aria-label="코멘트 수정">${esc(SB.cle.body)}</textarea><div class="sb-edb"><button type="button" class="btn sm" data-sba="ce-x">취소</button><button type="button" class="btn sm primary" data-sba="ce-save">수정 저장</button></div></div>`;
    return `<div class="sb-c${c.del_at?" del":""}${ceo?" ceo":""}"><div class="sb-ch"><b>${esc(c.by_name||"")}</b>${ceo?`<i class="sb-ceo">대표이사 코멘트</i>`:""}<small>${esc(sbCmT(c.created_at))}${c.updated_at&&!c.del_at?" · 수정됨":""}${c.del_at?` · 삭제 ${esc(sbCmT(c.del_at))}`:""}</small>
      <span class="sb-cx">${mine?(c.del_at?`<button type="button" class="rv" data-sbcu="${esc(c.id)}">되살리기</button>`:`<button type="button" data-sbce="${esc(c.id)}" aria-label="코멘트 수정" title="수정">✎</button><button type="button" data-sbcx="${esc(c.id)}" aria-label="코멘트 삭제" title="삭제">✕</button>`):""}</span></div>
      <p>${c.del_at?`<s>${esc(c.body)}</s>`:esc(c.body)}</p></div>`};
  return `<div class="sb-cm open">${tog}${chb}<div class="sb-cl">${C.map(one).join("")||`<p class="dim sb-c0">아직 코멘트가 없습니다.</p>`}
    <div class="sb-cin"><textarea rows="1" data-sbcin="${esc(x.id)}" placeholder="코멘트 입력 — Enter 등록, Shift+Enter 줄바꿈" aria-label="코멘트 입력">${esc(SB.cdraft[x.id]||"")}</textarea><button type="button" class="btn sm primary" data-sbcadd="${esc(x.id)}">등록</button></div></div></div>`}
// 다른 사람이 단 코멘트를 1분마다 새로 받음 (S&M 화면이 열려 있을 때만)
setInterval(async()=>{if(!SP.open||sbCmOff()||document.visibilityState!=="visible")return;try{const r=await api.salesCmts();if(JSON.stringify(r)===JSON.stringify(sbCms()))return;SM.data.cmts=r;if(SP.openId&&SP.openId!=="new")smSeenSet("co"+SP.openId,new Date().toISOString());const a=document.activeElement;if(!(a&&a.closest&&a.closest("#smPage")&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))spRender();F("alertPaint")}catch(_){}},60000);
// 12/16 사용자: 기록 삭제는 취소선으로 남김(x.del = {at,by,name}, 되살리기) · 작성자 늘 표시 · 일정마다 담당(who — 작성자와 다를 수 있음)
const sbStaffNm=e=>{e=String(e||"").toLowerCase();const p=(SM.staff||[]).find(x=>String(x.email).toLowerCase()===e);return p?p.name:(typeof personName==="function"&&e?personName(e):"")||e};
const sbStaffOpts=sel=>{const me=smMe(),L=[...(SM.staff||[]).map(x=>[String(x.email).toLowerCase(),x.name])];if(!L.some(x=>x[0]===me))L.unshift([me,(st.me&&st.me.name)||me]);return L.map(([e,n])=>`<option value="${esc(e)}"${e===sel?" selected":""}>${esc(n)}${e===me?" (나)":""}</option>`).join("")};
// 경과 기록 구분 (12/15 사용자) — 활동은 기록만, 단계 전환은 고르면 필요한 칸이 열리고 [등록]하면 트랙이 넘어감 (조치 단추 줄 없앰)
const SB_ACTK=["고객 면담","기술 협의","현장 실사","통화","메일","내부 검토","문서 제출","기타"];
const SB_SHORT={"고객 면담":"면담","기술 협의":"기술","현장 실사":"실사","통화":"통화","메일":"메일","내부 검토":"검토","문서 제출":"문서","기타":"기록","고객 미팅":"면담","기술 설명":"기술","견적서 제출":"견적","제안서 제출":"제안","입찰":"입찰","가격 협상":"협상"};
const sbShort=k=>SB_SHORT[k]||(k?String(k).slice(0,2):"기록");
function sbStepKinds(o){const s=o.stage,d=o.data||{},n=(d.quotes||[]).length+1,K=[];
  if(s==="lead")K.push(["req","RFQ 접수"],["quote","견적 제출"]);
  if(s==="req")K.push(["quote","견적 제출"]);
  if(s==="quote"||s==="bid")K.push(["nego","가격 협상 착수"],["quote",`${n}차 견적 제출`],["win","수주 확정"],["lose","실주 처리"]);
  if(s==="nego")K.push(["quote",`${n}차 견적 제출`],["win","수주 확정"],["lose","실주 처리"]);
  if(smOpen(o))K.push(["stop","추진 중단"]);
  if(s==="won")K.push(d.nego_open?["negooff","계약 후 가격 협상 종료"]:["negoon","계약 후 가격 협상"],["cut","가격 조정 반영"],["redo","납품 일정 변경"]);
  if(["lost","stop","hold"].includes(s))K.push(["reopen","재추진"]);
  return K}
const SB_PH={req:"요청 내용 (예: 개발시제 콘솔 10식 · 캐비닛 2식, 도면 접수)",quote:"견적 산정 근거 (예: 고객 단가 5% 조정 요청 일부 반영)",nego:"협상 내용 (예: 고객 구매팀 단가 추가 조정 요청)",stop:"중단 사유 (필수)",reopen:"재추진 사유",negoon:"고객 요청 내용 (예: 추가 3% 인하 요청)",negooff:"협상 결과 (예: 계약 금액 변동 없음)",cut:"조정 사유 (예: 양산 물량 확정 조건으로 3% 인하 합의)",win:"메모 (선택) — [등록]하면 수주 확정 창이 열립니다",lose:"메모 (선택) — [등록]하면 실주 처리 창이 열립니다",redo:"[등록]하면 납품 일정 변경 창이 열립니다"};
const SB_NEXT={lead:"다음 단계: RFQ 접수 또는 견적 제출",req:"다음 단계: 견적 제출",quote:"다음 단계: 가격 협상 착수 · 수주 확정 · 실주 처리",bid:"다음 단계: 가격 협상 착수 · 수주 확정 · 실주 처리",nego:"다음 단계: 수주 확정 · 실주 처리 (필요하면 재견적)",won:"수주 후: 계약 후 가격 협상 · 가격 조정 반영 · 납품 일정 변경",lost:"종결 (실주) — 필요하면 재추진",stop:"종결 (추진 중단) — 필요하면 재추진",hold:"종결 (보류) — 필요하면 재추진"};
const SB_STEPS=[["lead","1","사업 발굴"],["req","2","RFQ 접수"],["quote","3","견적 제출"],["nego","4","가격 협상"],["result","5","수주 결과"],["rev","6","매출"]];
const SB_STALL=15;
const sbIdx=o=>({lead:0,req:1,quote:2,bid:2,nego:3}[o.stage]??4);
const sbEnd=o=>["won","lost","stop","hold"].includes(o.stage);
const sbAmt=o=>o.stage==="won"?smWonAmt(o):smAmt(o)||smN((o.data||{}).budget);
const sbAmtL=o=>o.stage==="won"?"계약":smAmt(o)?"목표":smN((o.data||{}).budget)?"고객 예산":"목표";
const sbDd=v=>{v=String(v||"");return /^\d{4}-\d\d-\d\d/.test(v)?`${v.slice(2,4)}.${v.slice(5,7)}.${v.slice(8,10)}`:/^\d{4}-\d\d$/.test(v)?smYM(v):v};

/* ---------- 이야기 (있었던 일 · 다음 할 일) ---------- */
function sbItems(o){const d=o.data||{},w=d.won||{},ls=d.lost||{},t=todayKey,S=[],Q=d.quotes||[];
  S.push({k:"lead",ic:"발굴",t:"사업 발굴",date:String(o.created_at||todayKey).slice(0,10),x:d.note||"",amt:smN(d.budget)?`고객 예산 ${smW(d.budget)}원`:""});
  Q.forEach((q,i)=>{const p=i?smN(Q[i-1].amount):smN(d.budget),g=p?Math.round((smN(q.amount)-p)/p*1000)/10:null;
    S.push({k:"quote",ic:"견적",t:`${i+1}차 견적 제출`,date:q.date,x:q.why?`산정 근거: ${q.why}`:"",amt:`${smW(q.amount)}원${g!=null&&g?` (${i?"전 차수":"고객 예산"} 대비 ${g>0?"+":""}${g}%)`:""}`})});
  const MS={req:["RFQ","RFQ 접수"],nego:["협상","가격 협상 착수"],stop:["중단","추진 중단"],reopen:["재추진","재추진"]};
  (d.logs||[]).forEach(l=>{const plan=l.kind==="note"&&!l.done&&(!!l.plan||String(l.date)>t);const m=l.kind==="step"?MS[l.step]||["기록","경과 기록"]:l.kind==="negoon"?["협상","계약 후 가격 협상"]:l.kind==="cut"?["조정","가격 조정 반영"]:["기록","경과 기록"];
    const isN=l.kind==="note";S.push({src:"log",isN,edN:(l.edited||{}).name||"",id:l.id,k:l.kind==="step"?l.step:l.kind,ic:isN&&l.cat?sbShort(l.cat):m[0],t:isN&&l.cat?l.cat:m[1],date:l.date||String(l.at||"").slice(0,10),x:l.text||"",res:l.result||"",amt:l.kind==="cut"?`${smW(l.from)} → ${smW(l.to)}원 (${l.pct>0?"+":""}${l.pct}%)`:"",by:l.name||"",byE:l.by||"",who:l.who||"",whoN:l.who_name||"",resN:l.result_name||"",resE:l.result_by||"",del:l.del||null,plan:plan&&!l.del,mine:l.by===smMe()})});
  (d.acts||[]).forEach(a=>S.push({src:"act",id:a.id,k:"note",ic:sbShort(a.kind),t:a.kind||"경과 기록",date:a.date,x:a.title||"",res:a.result||"",by:a.name||"",byE:a.by||"",who:a.who||"",whoN:a.who_name||"",resN:a.result_name||"",resE:a.result_by||"",del:a.del||null,plan:!a.done&&!a.del,mine:true}));
  (d.memos||[]).forEach(m=>S.push({src:"memo",id:m.id,k:"note",ic:"기록",t:"경과 기록",date:String(m.at||"").slice(0,10),x:m.text||"",by:m.name||"",byE:m.by||"",del:m.del||null,mine:m.by===smMe()}));
  if((o.stage==="stop"||o.stage==="hold")&&!(d.logs||[]).some(l=>l.step==="stop"))S.push({k:"stop",ic:"중단",t:"추진 중단",date:(d.stop||{}).date||String(o.updated_at||"").slice(0,10),x:(d.stop||{}).reason||ls.reason||""});
  if(o.stage==="won"){const DL=smDels(o.id).filter(x=>x.plan);S.push({k:"won",ic:"수주",t:"수주 확정",date:w.date||"",x:DL.length?`매출 계획 ${DL.map(x=>`${smYM(x.ym)} ${smEok(x.plan)}`).join(" · ")}`:"매출 계획 미등록 — '납품 일정 변경'에서 등록",amt:`계약 ${smW(w.amount)}원`,cls:"won"})}
  if(o.stage==="won")sbDL(o).filter(x=>x.done).forEach(x=>S.push({k:"deliv",ic:"납품",t:`${x.n}차 납품 완료`,date:x.dd||x.date,amt:`매출 ${smW(x.act)}원`,x:x.dd&&x.dd!==x.date?`예정 ${sbDd(x.date)}`:""}));
  if(o.stage==="lost")S.push({k:"lost",ic:"실주",t:"실주",date:ls.date||"",x:[ls.reason,ls.winner?`낙찰 ${ls.winner}${ls.win_price?` ${smW(ls.win_price)}원`:""}`:"",ls.note].filter(Boolean).join(" · "),lesson:ls.lesson||"",cls:"lost"});
  return S.sort((a,b)=>String(a.date).localeCompare(String(b.date)))}
const sbNext=o=>smOpen(o)||o.stage==="won"?sbItems(o).filter(x=>x.plan).sort((a,b)=>String(a.date).localeCompare(String(b.date)))[0]||null:null;
function sbLast(o){return sbItems(o).filter(x=>!x.plan&&!x.del&&x.date&&x.date<=todayKey).map(x=>x.date).sort().pop()||""}
function sbStall(o){if(!smOpen(o))return 0;const l=sbLast(o);if(!l)return 0;const n=Math.floor((new Date(todayKey)-new Date(l))/864e5);return n>=SB_STALL?n:0}

/* ---------- 트랙 ---------- */
function sbRail(o,big){const i=sbIdx(o),e=o.stage,won=e==="won",d=o.data||{},full=won&&smRevOf(o.id).length&&smBal(o)<=0,I=big?sbItems(o):null;
  const fd=k=>{const x=I&&I.find(z=>z.k===k&&!z.plan);return x?x.date:""};
  const cells=SB_STEPS.map(([k,ic,lb],j)=>{let c=j<i?"done":j===i?"now":"todo",lab=lb,icon=ic,dt="";
    if(j===4&&sbEnd(o)){c=won?"done win":e==="lost"?"done lose":"done stop";lab=won?"수주":e==="lost"?"실주":"추진 중단";icon=won?"✓":e==="lost"?"✗":"■"}
    else if(c==="done")icon="✓";
    if(j===5)c=won?(full?"done":"now"):sbEnd(o)?"off":"todo";
    if(big){dt=j===0?String(o.created_at||"").slice(0,10):j===1?fd("req"):j===2?fd("quote"):j===3?fd("nego"):j===4?(won?(d.won||{}).date:e==="lost"?(d.lost||{}).date:sbEnd(o)?((d.stop||{}).date||fd("stop")):""):(won?(full?"매출 완료":`잔고 ${smEok(smBal(o))}`):"");
      if(j>0&&j<4&&j<i&&!dt)c+=" skip"}
    return `<span class="sb-st ${c}" title="${esc(lab)}"><i>${icon}</i>${big?`<b>${esc(lab)}</b><small>${esc(sbDd(dt))}</small>`:""}</span>`});
  return `<div class="sb-rail${big?" big":""}" aria-label="진행: ${esc(SB_STEPS[Math.min(i,5)][2])}">${cells.join('<em aria-hidden="true"></em>')}</div>`}

/* ---------- 지금 할 일 ---------- */
const sbCutTo=o=>{const F=SB.form,X=smWonAmt(o);if(!F)return X;if(F.mode==="amt")return smN(F.val)||X;const p=parseFloat(String(F.val||"").replace(/[^\d.\-]/g,""));return isFinite(p)&&p?Math.round(X*(1-p/100)):X};
function sbCutPlan(o,Y){const X=smWonAmt(o),DL=smDels(o.id).filter(x=>x.plan);if(!X||!DL.length)return DL.map(x=>x.plan);const r=Y/X,tot=DL.reduce((a,x)=>a+x.plan,0),want=Math.round(tot*r),P=DL.map(x=>Math.round(x.plan*r));P[P.length-1]+=want-P.reduce((a,v)=>a+v,0);return P}
function sbQGap(o,amt){const d=o.data||{},Q=d.quotes||[],last=Q.length?smN(Q[Q.length-1].amount):0,bg=smN(d.budget),g=(a,b)=>`${a>b?"+":""}${Math.round((a-b)/b*1000)/10}%`;
  if(!amt)return `<span class="dim">금액 입력 시 표시</span>`;return [last?`전 차수 ${smW(last)} 대비 <b>${g(amt,last)}</b>`:"",bg?`고객 예산 ${smW(bg)} 대비 <b>${g(amt,bg)}</b>`:""].filter(Boolean).join("<br>")||`<span class="dim">비교 대상 없음</span>`}
function sbFormHtml(o){const F=SB.form;if(!F||F.id!==o.id)return "";
  const inp=(k,ph,type,num)=>`<input${type?` type="${type}"`:""}${num?' class="num" inputmode="numeric"':""} data-sbf="${k}" value="${esc(num?(F[k]?smW(F[k]):""):F[k]||"")}"${ph?` placeholder="${esc(ph)}"`:""}>`;
  const lab=(l,h)=>`<label class="sm-f"><span>${l}</span>${h}</label>`,box=(t,h)=>`<div class="sb-form"><h4>${t} <span class="dim">— 위 내용과 함께 [등록]하면 단계가 바뀝니다</span></h4>${h}</div>`;
  if(F.k==="req")return box("RFQ 접수",`<div class="sm-g3">${lab("견적 마감일 <em>예정 일정에 등록</em>",inp("due","","date"))}</div>`);
  if(F.k==="quote"){const L=F.lines,sum=L.reduce((a,l)=>a+smN(l.qty)*smN(l.price),0),C=smConf();
    return box(`${F.n}차 견적 제출`,`<div class="sm-g3">${L.length?lab("견적 금액 (원) <em>품목 합계</em>",`<input class="num" value="${esc(smW(sum))}" readonly tabindex="-1">`):lab("견적 금액 (원)",inp("amount","","",1))}<div class="sm-f"><span>전 차수 · 고객 예산 대비</span><p class="sm-wg">${sbQGap(o,L.length?sum:smN(F.amount))}</p></div><div></div></div>
    <table class="sm-lt"><colgroup><col style="width:130px"><col><col style="width:90px"><col style="width:160px"><col style="width:170px"><col style="width:34px"></colgroup><thead><tr><th>구분</th><th>품명</th><th class="n">수량</th><th class="n">단가 (원)</th><th class="n">금액</th><th></th></tr></thead>
    <tbody>${L.map((l,i)=>`<tr><td><select data-sbl="${i}|kind">${C.kinds.map(k=>`<option${k.name===l.kind?" selected":""}>${esc(k.name)}</option>`).join("")}</select></td><td><input data-sbl="${i}|name" value="${esc(l.name||"")}" placeholder="예: 다기능 콘솔"></td><td class="num"><input class="num" inputmode="numeric" data-sbl="${i}|qty" value="${esc(l.qty?smW(l.qty):"")}"></td><td class="num"><input class="num" inputmode="numeric" data-sbl="${i}|price" value="${esc(l.price?smW(l.price):"")}"></td><td class="num"><b>${smW(smN(l.qty)*smN(l.price))}</b></td><td><button type="button" class="sm-lk" data-sblx="${i}" aria-label="빼기">✕</button></td></tr>`).join("")||`<tr><td colspan="6" class="dim">품목 없이 총액만 입력할 수 있습니다</td></tr>`}</tbody>
    <tfoot><tr><td colspan="6"><button type="button" class="btn sm ghost" data-sba="ql-add">＋ 품목</button></td></tr></tfoot></table>`)}
  if(F.k==="reopen")return box("재추진",`<div class="sm-g3">${lab("재추진 단계",`<select data-sbf="to">${[["lead","사업 발굴"],["req","RFQ 접수"],["quote","견적 제출"],["nego","가격 협상"]].map(([k,l])=>`<option value="${k}"${k===F.to?" selected":""}>${l}</option>`).join("")}</select>`)}</div>`);
  if(F.k==="cut"){const X=smWonAmt(o),Y=sbCutTo(o),DL=smDels(o.id).filter(x=>x.plan),pv=sbCutPlan(o,Y);
    return box("가격 조정 반영",`<div class="sm-g3">${lab("방식",`<select data-sbf="mode"><option value="pct"${F.mode!=="amt"?" selected":""}>인하율 (%)</option><option value="amt"${F.mode==="amt"?" selected":""}>변경 계약 금액 (원)</option></select>`)}${F.mode==="amt"?lab("변경 계약 금액 (원)",inp("val","","",1)):lab("인하율 (%)",inp("val","예: 3"))}<div class="sm-f"><span>계약 금액</span><p class="sm-wg">${smW(X)} → <b>${smW(Y)}</b>${X&&Y!==X?` <b class="${Y>X?"up":"dn"}">${Y>X?"+":"−"}${smW(Math.abs(Y-X))} (${Math.round((Y-X)/X*1000)/10}%)</b>`:""}</p></div></div>
    ${DL.length?`<p class="dim sm-hint">매출 계획도 같은 비율로 조정됩니다 (실적은 변동 없음)</p><table class="sm-mini sb-cut">${DL.map((x,i)=>`<tr><td>${esc(x.d?sbDd(x.d):smYM(x.ym))}</td><td class="num">${smW(x.plan)}</td><td>→</td><td class="num"><b>${smW(pv[i])}</b></td></tr>`).join("")}</table>`:`<p class="dim sm-hint">등록된 매출 계획이 없어 계약 금액만 변경됩니다.</p>`}`)}
  return ""}
function sbFormGo(){return smQ(sbFormGo0)}
async function sbFormGo0(){const F=SB.form;if(!F)return;F.date=SB.ndate||todayKey;F.text=SB.note;F.why=SB.note;const D=smD(),o=D.opps.find(x=>x.id===F.id);if(!o)return;const now=new Date().toISOString(),txt=String(F.text||"").trim();
  const lg=(kind,text,ex)=>Object.assign({id:smUid("lg"),kind,date:F.date||todayKey,text:String(text||"").trim(),at:now,by:smMe(),name:(st.me&&st.me.name)||""},ex||{});
  let stage=o.stage,msg="저장했습니다";const d=JSON.parse(JSON.stringify(o.data||{}));d.logs=d.logs||[];
  if(F.k==="req"){stage="req";d.logs.push(lg("step",txt,{step:"req"}));if(F.due)d.logs.push(Object.assign(lg("note","견적 마감"),{date:F.due,plan:true,cat:"문서 제출"}));msg="RFQ 접수로 변경했습니다"}
  else if(F.k==="quote"){const L=F.lines.filter(l=>String(l.name||"").trim()||smN(l.qty)*smN(l.price)),sum=L.reduce((a,l)=>a+smN(l.qty)*smN(l.price),0),amt=L.length?sum:smN(F.amount);if(!amt){toast("견적 금액을 입력해 주세요");return}
    (d.logs||[]).forEach(l=>{if(l.kind==="note"&&!l.done&&/견적 마감/.test(l.text||"")){l.done=true;l.plan=false;l.result=`${(d.quotes||[]).length+1}차 견적 제출 완료 (마감 ${sbDd(l.date)})`;if(String(l.date)>(F.date||todayKey))l.date=F.date||todayKey}});d.quotes=d.quotes||[];d.quotes.push({id:smUid("q"),date:F.date||todayKey,amount:amt,lines:L,why:String(F.why||"").trim()});d.lines=L;d.amount=amt;if(stage==="lead"||stage==="req")stage="quote";msg=`${d.quotes.length}차 견적을 등록했습니다`}
  else if(F.k==="nego"){stage="nego";d.logs.push(lg("step",txt,{step:"nego"}));msg="가격 협상 단계로 변경했습니다"}
  else if(F.k==="stop"){if(!txt){toast("중단 사유를 입력해 주세요");return}stage="stop";d.stop={date:todayKey,reason:txt};d.logs.push(lg("step",txt,{step:"stop"}));msg="추진 중단으로 종결했습니다"}
  else if(F.k==="reopen"){stage=F.to||"quote";d.logs.push(lg("step",txt||`${smStNm(stage)} 단계로 재추진`,{step:"reopen"}));msg="재추진으로 변경했습니다"}
  else if(F.k==="negoon"){d.nego_open=true;d.logs.push(lg("negoon",txt||"계약 후 가격 협상 착수"));msg="가격 협상 중으로 표시했습니다"}
  else if(F.k==="cut"){const X=smWonAmt(o),Y=sbCutTo(o);if(!Y||Y===X){toast("변경되는 금액이 없습니다");return}const pv=sbCutPlan(o,Y),DL=smDels(o.id).filter(x=>x.plan);
    try{for(const r of smRevOf(o.id)){const mine=DL.map((x,i)=>[x,i]).filter(([x])=>x.rid===r.id);if(!mine.length)continue;const data=JSON.parse(JSON.stringify(r.data));mine.forEach(([x,i])=>{data.months[x.m].plan=pv[i]});const s2=await spSave(()=>api.salesRevSave({id:r.id,year:r.year,data},false));Object.assign(r,s2||{},{data})}}catch(_){return}
    d.won=Object.assign({},d.won||{},{amount:Y});d.nego_open=false;d.logs.push(lg("cut",txt,{from:X,to:Y,pct:Math.round((Y-X)/X*1000)/10}));msg=`계약 금액을 ${smW(Y)}원으로 변경하고 매출 계획을 조정했습니다`}
  try{const r=await spSave(()=>smOppSave({id:o.id,name:o.name,customer:o.customer,stage,owner_email:o.owner_email||null,data:d},false));const i=D.opps.findIndex(x=>x.id===r.id);if(i>=0)D.opps[i]=r;if(SP.ed&&SP.ed.id===r.id)spOpenEd(r);SB.form=null;SB.kind="";SB.note="";SB.ndate="";toast(msg);spRender()}catch(_){}}
function sbSaveData(o,mut,msg){return smQ(()=>sbSaveData0(smD().opps.find(x=>x.id===o.id)||o,mut,msg))}
async function sbSaveData0(o,mut,msg){const D=smD(),d=JSON.parse(JSON.stringify(o.data||{}));mut(d);
  try{const r=await spSave(()=>smOppSave({id:o.id,name:o.name,customer:o.customer,stage:o.stage,owner_email:o.owner_email||null,data:d},false));const i=D.opps.findIndex(x=>x.id===r.id);if(i>=0)D.opps[i]=r;if(SP.ed&&SP.ed.id===r.id&&!SP.ed._dirty)spOpenEd(r);else if(SP.ed&&SP.ed.id===r.id){["logs","acts","memos","nego_open"].forEach(k=>{SP.ed.data[k]=r.data[k]})}if(msg)toast(msg);spRender();return true}catch(_){return false}}

/* ---------- 한 사업 펼침 ---------- */
function sbWho(x){const p=[];if(x.by)p.push(`작성 ${esc(x.by)}`);if(x.who&&x.who!==x.byE)p.push(`<b class="sb-who">담당 ${esc(x.whoN||sbStaffNm(x.who))}</b>`);if(x.res&&x.resN&&x.resE!==x.byE)p.push(`결과 입력 ${esc(x.resN)}`);if(x.edN)p.push(`수정 ${esc(x.edN)}`);return p.length?`<small class="sb-by">${p.join(" · ")}</small>`:""}
const sbCanEd=x=>!spRO()&&x.src==="log"&&x.isN&&!x.del&&(x.mine||x.who===smMe());
function sbEdRow(x,key){const E=SB.le;return `<li class="ed k-${esc(x.k)}"><span class="sb-d"><input type="date" data-sble="date" value="${esc(E.date)}" aria-label="날짜"></span><span class="sb-ic">${esc(x.ic)}</span>
    <div class="sb-tx"><select data-sble="cat" aria-label="구분">${SB_ACTK.map(k=>`<option${k===E.cat?" selected":""}>${esc(k)}</option>`).join("")}</select><textarea rows="2" data-sble="text" aria-label="내용">${esc(E.text)}</textarea>${E.done?`<small class="sb-lb">결과</small><textarea rows="2" data-sble="res" aria-label="결과">${esc(E.res)}</textarea>`:""}
      <div class="sb-edb"><button type="button" class="btn sm" data-sba="le-x">취소</button><button type="button" class="btn sm primary" data-sba="le-save">수정 저장</button></div></div><span class="sb-ix"></span></li>`}
function sbItem(x,isPlan){const ro=spRO(),late=isPlan&&x.date&&x.date<todayKey,key=`${x.src}|${x.id}`,me=smMe();if(SB.le&&SB.le.key===key)return sbEdRow(x,key);const edB=sbCanEd(x)?`<button type="button" data-sble2="${esc(key)}" aria-label="수정" title="수정">✎</button>`:"";
  if(x.del)return `<li class="del k-${esc(x.k)}"><span class="sb-d">${esc(sbDd(x.date))}</span><span class="sb-ic">${esc(x.ic)}</span>
    <div class="sb-tx"><s><b>${esc(x.t)}</b>${x.amt?` ${esc(x.amt)}`:""}${x.x?` — ${esc(x.x)}`:""}${x.res?` → ${esc(x.res)}`:""}</s><small class="sb-by">${x.by?`작성 ${esc(x.by)} · `:""}<b class="sb-delm">삭제 · ${esc(x.del.name||"")} · ${esc(sbDd(String(x.del.at||"").slice(0,10)))}</b></small></div>
    <span class="sb-ix">${!ro&&x.src&&(x.del.by===me||x.mine)?`<button type="button" class="rv" data-sbu="${esc(key)}" title="되살리기">되살리기</button>`:""}</span></li>`;
  if(isPlan){const rv=SB.res[key]!=null?SB.res[key]:x.res||"",canW=!ro&&x.src==="log";
    return `<li class="pl k-${esc(x.k)}${late?" late":""}${x.who===me?" mine":""}"><span class="sb-d">${esc(sbDd(x.date))}<em>${late?"결과 미입력":esc(smDday(x.date))}</em></span><span class="sb-ic">${esc(x.ic)}</span>
      <div class="sb-tx"><small class="sb-lb">계획</small><b>${esc(x.t)}</b>${x.x?`<p>${esc(x.x)}</p>`:""}<small class="sb-by">${x.by?`작성 ${esc(x.by)} · `:""}${canW?`담당 <select class="sb-wsel" data-sbw="${esc(key)}" aria-label="담당">${sbStaffOpts(x.who||x.byE||me)}</select>`:x.who?`<b class="sb-who">담당 ${esc(x.whoN||sbStaffNm(x.who))}</b>`:""}</small>${sbCmtHtml(x)}</div>
      <div class="sb-res">${ro?(rv?`<small class="sb-lb">결과</small><p>${esc(rv)}</p>`:`<span class="dim">결과 미입력</span>`):`<small class="sb-lb">결과</small><textarea rows="1" data-sbr="${esc(key)}" placeholder="한 일 · 결과 입력 후 ✓">${esc(rv)}</textarea>`}</div>
      <span class="sb-ix">${!ro&&x.src?`<button type="button" class="ok" data-sbd="${esc(key)}" title="결과 저장 · 완료 처리">✓</button>`:""}${edB}${x.src&&!ro&&(x.mine||x.who===me)?`<button type="button" data-sbx="${esc(key)}" aria-label="삭제">✕</button>`:""}</span></li>`}
  return `<li class="k-${esc(x.k)}${x.cls?" "+x.cls:""}"><span class="sb-d">${esc(sbDd(x.date))}</span><span class="sb-ic">${esc(x.ic)}</span>
    <div class="sb-tx"><b>${esc(x.t)}</b>${x.amt?` <span class="sb-amt">${esc(x.amt)}</span>`:""}${x.res?`${x.x?`<p><small class="sb-lb">계획</small> ${esc(x.x)}</p>`:""}<p class="sb-rp"><small class="sb-lb">결과</small> ${esc(x.res)}</p>`:x.x?`<p>${esc(x.x)}</p>`:""}${x.lesson?`<p class="sb-les">Lessons Learned · ${esc(x.lesson)}</p>`:""}${sbWho(x)}${sbCmtHtml(x)}</div>
    <span class="sb-ix">${edB}${x.src&&!ro&&(x.mine||x.who===me)?`<button type="button" data-sbx="${esc(key)}" aria-label="삭제">✕</button>`:""}</span></li>`}
function sbAddRow(o){const K=sbStepKinds(o);if(SB.kind&&SB.kind.startsWith("s:")&&!K.some(k=>"s:"+k[0]===SB.kind))SB.kind="";const kd=SB.kind||"a:"+SB_ACTK[0],st=kd.startsWith("s:")?kd.slice(2):"",fut=(SB.ndate||todayKey)>todayKey;
  const ph=st?SB_PH[st]||"내용":fut?"계획 내용 — 미래 날짜는 예정 일정으로 등록됩니다":"경과 내용 — 미래 날짜를 고르면 예정 일정(계획)으로 등록됩니다";
  return `<div class="sb-addw"><h4>경과 기록</h4><div class="sb-add${st?" step":""}"><input type="date" data-sbn="date" value="${esc(SB.ndate||todayKey)}" aria-label="날짜">
    <select data-sbk aria-label="구분"><optgroup label="활동">${SB_ACTK.map(k=>`<option value="a:${esc(k)}"${kd==="a:"+k?" selected":""}>${esc(k)}</option>`).join("")}</optgroup>${K.length?`<optgroup label="단계 전환">${K.map(([k,l])=>`<option value="s:${k}"${kd==="s:"+k?" selected":""}>▶ ${esc(l)}</option>`).join("")}</optgroup>`:""}</select>
    <input data-sbn="text" value="${esc(SB.note||"")}" placeholder="${esc(ph)}">${st?`<span></span>`:`<select class="sb-wsel" data-sbwho aria-label="담당" title="담당 — 이 일을 하는 사람 (작성자와 다를 수 있습니다)">${sbStaffOpts(SB.who||smMe())}</select>`}<button type="button" class="btn primary sm" data-sba="note-add">등록</button></div>${sbFormHtml(o)}</div>`}
/* ---------- 납품 일정 (12/16 사용자: 분할 납품이 눈에 안 띔) — 매출 관리 줄의 달 = 한 차수, 실적을 넣으면 납품 완료 ---------- */
const sbDL=o=>o.stage==="won"?smDels(o.id).filter(x=>x.plan>0).map((x,i)=>Object.assign({},x,{n:i+1,date:x.d||smME(x.ym),done:x.act!=null})):[];
function sbDlvSum(o){const L=sbDL(o);if(!L.length)return null;const dn=L.filter(x=>x.done).length,nx=L.find(x=>!x.done);return {L,dn,tot:L.length,nx,late:nx&&nx.date<todayKey}}
const sbDlvSoon=o=>{const S=sbDlvSum(o);if(!S||!S.nx)return false;const t=parseKey(todayKey),e=new Date(t.getFullYear(),t.getMonth()+2,0);return S.nx.date<=`${e.getFullYear()}-${String(e.getMonth()+1).padStart(2,"0")}-${String(e.getDate()).padStart(2,"0")}`};
function sbDlvHtml(o){const L=sbDL(o),ro=spRO(),A=smWonAmt(o),ra=L.reduce((a,x)=>a+(x.act||0),0);
  if(!L.length)return `<div class="sb-dlv empty"><h4>납품 일정</h4><p class="dim">등록된 납품 일정이 없습니다.${ro?"":` <button type="button" class="btn sm" data-win="${esc(o.id)}">납품 일정 등록</button>`}</p></div>`;
  const dn=L.filter(x=>x.done).length;
  return `<div class="sb-dlv"><h4>납품 일정 <span class="dim">${L.length>1?`분할 납품 ${L.length}회`:"일괄 납품"} · 완료 ${dn}/${L.length} · 계약 ${smW(A)}원 · 매출 실적 ${smW(ra)}원 · <b>수주잔고 ${smW(smBal(o))}원</b></span></h4>
    <table class="sm-mini sb-dlt"><thead><tr><th>차수</th><th>납품 예정일</th><th class="n">매출 예정</th><th>상태</th><th>납품 완료</th><th class="n">매출 실적</th></tr></thead><tbody>${L.map(x=>{const late=!x.done&&x.date<todayKey,k=`${x.rid}|${x.m}`;
      return `<tr class="${x.done?"done":late?"late":""}"><td><b>${x.n}차</b></td><td>${!ro&&!x.done?`<input type="date" data-sbdd="${esc(k)}" value="${esc(x.date)}" aria-label="${x.n}차 납품 예정일">`:esc(sbDd(x.date))}</td><td class="num">${smW(x.plan)}</td>
        <td>${x.done?`<span class="sb-dok">✓ 완료${x.dd?` · ${esc(sbDd(x.dd))}`:""}</span>`:late?`<span class="sb-dlate">${esc(smDday(x.date))} — 납품 지연</span>`:`<span class="dim">${esc(smDday(x.date))}</span>`}</td>
        <td><label class="sb-dck"><input type="checkbox" data-sbdc="${esc(k)}"${x.done?" checked":""}${ro?" disabled":""}> ${x.done?"완료":"완료 처리"}</label></td>
        <td class="num">${ro?(x.done?smW(x.act):'<span class="dim">—</span>'):`<input class="num" inputmode="numeric" data-ra="${esc(k)}" value="${x.act==null?"":esc(smW(x.act))}" placeholder="실적" title="실제 매출 금액 — 매출 예정과 다를 때만 고칩니다">`}</td></tr>`}).join("")}</tbody></table>
    <div class="sb-dlf">${ro?"":`<button type="button" class="btn sm" data-win="${esc(o.id)}">납품 일정 변경 (차수 · 금액)</button>`}<button type="button" class="btn sm ghost" data-sa="go-rev">매출 현황 보기 →</button><span class="dim">납품 완료를 체크하면 매출 예정 금액이 실적으로 계상되고 수주잔고가 줄어듭니다</span></div></div>`}
async function sbDlvSet(o,k,f){const [rid,m]=k.split("|"),D=smD(),r=D.rev.find(x=>x.id===rid);if(!r)return;const data=JSON.parse(JSON.stringify(r.data));data.months=data.months||{};const x=data.months[m]=Object.assign({plan:0,act:null},data.months[m]||{});f(x);
  try{const s2=await spSave(()=>api.salesRevSave({id:r.id,year:r.year,data},false));Object.assign(r,s2||{},{data})}catch(_){}spRender()}
async function sbDlvDate(o,k,v){if(!/^\d{4}-\d\d-\d\d$/.test(v))return;const L=sbDL(o);const dels=L.map(x=>({date:`${x.rid}|${x.m}`===k?v:x.date,amount:x.plan}));
  try{await spSyncRev(o,dels);toast("납품 예정일을 변경했습니다 — 매출 계획도 같은 달로 옮겨집니다")}catch(_){}spRender()}
function sbCard(o){const d=o.data||{},I=sbItems(o),past=I.filter(x=>!x.plan),plan=I.filter(x=>x.plan).sort((a,b)=>String(a.date).localeCompare(String(b.date))),ro=spRO(),stall=sbStall(o);
  const moreLbl=`상세 정보 ▾ — 사업 · 고객 · 품목${o.stage==="won"?" · 계약 조건 · 납품 · 매출 실적":o.stage==="lost"?" · 실주 내용":""}`;
  return `<div class="sb-card">${sbRail(o,true)}
    <div class="sb-stat"><span class="dim">${esc(SB_NEXT[o.stage]||"")}${ro?"":" — 아래 경과 기록의 구분에서 선택합니다"}</span><span class="spacer"></span>${d.nego_open?`<span class="sb-neg">가격 협상 중</span>`:""}${stall?`<span class="sb-stall">⚠ ${stall}일 미진행 — 경과를 기록하거나 단계를 갱신해 주세요</span>`:""}</div>
    ${o.stage==="won"?sbDlvHtml(o):""}
    <div class="sb-story"><h4>추진 경과</h4><ol class="sb-tl">${past.map(x=>sbItem(x)).join("")}</ol>
      ${plan.length?`<h4>예정 일정 <span class="dim">계획 | 결과 — 결과를 입력하고 ✓ 하면 추진 경과로 옮겨집니다</span></h4><ol class="sb-tl plan">${plan.map(x=>sbItem(x,1)).join("")}</ol>`:""}
      ${ro?"":sbAddRow(o)}</div>
    <div class="sb-more"><button type="button" class="sm-lk" data-sba="more">${SB.more?"상세 정보 접기 ▴":moreLbl}</button>
      ${SB.more&&SP.ed?`<div class="sb-moreb">${spEdInfo()}${o.stage==="won"||o.stage==="lost"?spEdResult():""}<div class="sm-ef">${SP.ed._dirty?`<span class="sm-dirty">저장하지 않음</span>`:""}<span class="spacer"></span>${ro?"":`<button type="button" class="btn sm" data-sa="ed-del">지우기</button><button type="button" class="btn primary" data-sba="more-save">저장</button>`}</div></div>`:""}</div></div>`}
function sbNewCard(){const E=SP.ed,C=smConf(),known=!E.customer||C.customers.some(c=>c.name===E.customer);
  const cust=`<label class="sm-f"><span>고객사</span><select data-e="customer">${!E.customer?`<option value="">고르기</option>`:""}${C.customers.map(c=>`<option value="${esc(c.name)}"${c.name===E.customer?" selected":""}>${esc(c.name)} · ${esc(c.code)}</option>`).join("")}${known?"":`<option value="${esc(E.customer)}" selected>${esc(E.customer)} (코드 없음)</option>`}<option value="__new">＋ 새 고객사…</option></select></label>`;
  const nc=E._nc?`<div class="sm-span2"><div class="sm-newcu"><input data-nc="name" value="${esc(E._nc.name||"")}" placeholder="고객사 이름"><input data-nc="code" value="${esc(E._nc.code||"")}" placeholder="코드 (예: HS)" maxlength="4"><button type="button" class="btn sm primary" data-sa="nc-add">넣기</button><button type="button" class="btn sm" data-sa="nc-x">취소</button></div></div>`:"";
  return `<div class="sb-card new"><div class="sb-rail big">${SB_STEPS.map(([k,ic,lb],j)=>`<span class="sb-st ${j?"todo":"now"}"><i>${ic}</i><b>${lb}</b><small></small></span>`).join('<em aria-hidden="true"></em>')}</div>
    <div class="sb-form"><h4>신규 사업 등록 <span class="dim">등록 시 관리번호 부여: <b class="sm-nob">${esc(smNextNo(E.customer,E.data.kind))}</b></span></h4>
      <div class="sm-g2">${cust}${spF("name","사업명",{ph:"예: 해경 3,000톤급 경비함 콘솔 교체"})}${nc}${spF("data.kind","장비 구분",{opts:C.kinds.map(k=>[k.name,`${k.name} · ${k.code}`]),blank:"고르기"})}${spF("data.budget","예상 사업 규모 (원)",{num:1,em:"고객 예산 기준"})}${spF("data.close","수주 예상 시기",{type:"month"})}${spF("data.deliv","납품 예상 시기",{type:"month"})}</div>
      ${spF("data.note","정보 출처 · 사업 개요",{ta:1,rows:2,ph:"예: 방산전시회 고객 면담 — 3,000톤급 경비함 콘솔 교체, 차년도 하반기 공고 예정"})}
      <div class="sm-row"><button type="button" class="btn" data-sa="ed-x">취소</button><button type="button" class="btn primary" data-sba="new-save">등록</button></div></div></div>`}

/* ---------- 사업 목록 ---------- */
const SB_F=[["open","추진 중"],["mine","내 담당 일정"],["stall","⚠ 미진행"],["won","수주"],["dlv","납품 예정"],["end","종결"],["all","전체"]];
const sbMine=o=>sbItems(o).some(x=>x.plan&&(x.who?x.who===smMe():x.byE===smMe()));
const sbFok=(o,f)=>f==="all"?true:f==="mine"?sbMine(o):f==="open"?smOpen(o):f==="stall"?!!sbStall(o):f==="won"?o.stage==="won":f==="dlv"?sbDlvSoon(o):f==="end"?["lost","stop","hold"].includes(o.stage):f.startsWith("s:")?smOpen(o)&&sbIdx(o)===SB_STEPS.findIndex(s=>s[0]===f.slice(2)):true;
const SB_SORT=[["cust","고객사별"],["next","예정 일정순"],["stall","미진행 기간순"],["new","최근 등록순"],["no","관리번호순"],["amt","금액순"]];
function sbRow(o,showCust){const d=o.data||{},open=SP.openId===o.id,won=o.stage==="won",nx=sbNext(o),stl=sbStall(o),amt=sbAmt(o);
  const right=stl?`<span class="sb-stall">⚠ ${stl}일 미진행</span>`:o.stage==="lost"?`<span class="dim">✗ 실주 · ${esc((d.lost||{}).reason||"")}</span>`:(o.stage==="stop"||o.stage==="hold")?`<span class="dim">■ 중단 · ${esc(((d.stop||{}).reason||(d.lost||{}).reason||"").slice(0,22))}</span>`
    :won?(d.nego_open?`<span class="sb-neg">가격 협상 중</span> `:"")+((S=>!S?`<span class="sb-dlate">납품 일정 미등록</span>`:!S.nx?`<span class="dim">납품 완료 ${S.tot}/${S.tot} · 매출 완료</span>`:`<span class="sb-dsum${S.late?" late":""}"><b>납품 ${S.dn}/${S.tot}차</b> · ${S.late?"지연 ":"다음 "}<em>${esc(smMD(S.nx.date))}</em> · 잔고 <b>${smEok(smBal(o))}</b></span>`)(sbDlvSum(o)))
    :nx?`<span><em${nx.date<todayKey?' class="late"':""}>${esc(smMD(nx.date))}</em> ${esc(nx.x||nx.t)}${nx.who&&nx.who!==smMe()?` <small class="dim">· ${esc(nx.whoN||sbStaffNm(nx.who))}</small>`:""}</span>`:`<span class="dim">예정 일정 없음</span>`;
  return `<div class="sb-row${open?" open":""}${stl?" stall":""} s-${o.stage}"><button type="button" class="sb-rh" data-sbo="${esc(o.id)}" aria-expanded="${open}">
      <span class="sb-rt"><b>${smNo(o)?`<i class="sm-nob">${esc(smNo(o))}</i>`:""}${esc(o.name||"(이름 없음)")}</b><small>${[showCust?esc(o.customer||""):"",esc(d.kind||""),smOwnerNm(o)?`담당 ${esc(smOwnerNm(o))}`:"",(d.quotes||[]).length?`견적 ${(d.quotes||[]).length}차`:""].filter(Boolean).join(" · ")}${(c=>c.n?` <i class="sb-cmn${c.nw?" new":""}" title="코멘트 ${c.n}건${c.nw?` · 새 코멘트 ${c.nw}건`:""}">코멘트 ${c.n}${c.nw?` · 새 ${c.nw}`:""}</i>`:"")(sbOppCm(o))}</small></span>
      ${sbRail(o)}<span class="sb-ra">${smW(amt)}<small>${sbAmtL(o)}</small></span><span class="sb-rn">${right}</span></button>${open?sbCard(o):""}</div>`}
function sbOpps(){const D=smD(),q=SP.q.trim().toLowerCase(),ro=spRO(),so=smSortGet("bopps","cust");
  const viewT=`<span class="sb-view" role="group" aria-label="보기"><button type="button" data-sbv="list" class="${SB.view!=="table"?"on":""}">☰ 추진 현황</button><button type="button" data-sbv="table" class="${SB.view==="table"?"on":""}">▦ 관리대장</button></span>`;
  if(SB.view==="table")return `<div class="sm-tools sb-tt">${viewT}<span class="dim sm-help">실주 · 중단 사업 포함 · 사업명을 누르면 상세 정보</span></div>${spBook()}`;
  const L=D.opps.filter(o=>o.id===SP.openId||(sbFok(o,SB.filt)&&(!q||[smNo(o),o.name,o.customer,(o.data||{}).note,((o.data||{}).cust||{}).contact,((o.data||{}).lines||[]).map(l=>l.name).join(" ")].join(" ").toLowerCase().includes(q))));
  const chips=SB_F.map(([k,l])=>`<button type="button" class="sm-chip${SB.filt===k?" on":""}${k==="stall"?" sb-cst":""}" data-sbfl="${k}">${l} <b>${D.opps.filter(o=>sbFok(o,k)).length}</b></button>`).join("")+(SB.filt.startsWith("s:")?`<button type="button" class="sm-chip on" data-sbfl="open">${esc((SB_STEPS.find(s=>s[0]===SB.filt.slice(2))||[,,""])[2])} 단계 ✕</button>`:"");
  const ord=o=>sbIdx(o),amt=sbAmt,nxd=o=>{if(SB.filt==="dlv"){const S=sbDlvSum(o);return S&&S.nx?S.nx.date:"9999"}const n=sbNext(o);return n?n.date:"9999"};
  const cmp={cust:(a,b)=>ord(b)-ord(a)||nxd(a).localeCompare(nxd(b)),next:(a,b)=>nxd(a).localeCompare(nxd(b)),stall:(a,b)=>sbStall(b)-sbStall(a)||nxd(a).localeCompare(nxd(b)),new:(a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")),no:(a,b)=>smNo(a).split("-").pop().localeCompare(smNo(b).split("-").pop()),amt:(a,b)=>amt(b)-amt(a)}[so]||(()=>0);
  const newRow=SP.openId==="new"&&SP.ed?`<section class="sm-band"><div class="sm-bh"><i class="pdot"></i><b>신규 사업</b></div>${sbNewCard()}</section>`:"";let bands="";
  if(so==="cust"){const cs=[...new Set(L.map(o=>o.customer||"(고객사 없음)"))].sort((a,b)=>a.localeCompare(b,"ko"));
    bands=cs.map(c=>{const R=L.filter(o=>(o.customer||"(고객사 없음)")===c).sort(cmp);return `<section class="sm-band"><div class="sm-bh"><i class="pdot"></i><b>${esc(c)}</b>${smCC(c)?`<code class="sm-cc">${esc(smCC(c))}</code>`:""}<span class="dim">${R.length}건</span><span class="spacer"></span><span class="sm-bs">${smW(R.reduce((a,o)=>a+amt(o),0))}원</span></div>${R.map(o=>sbRow(o)).join("")}</section>`}).join("")}
  else if(L.length){const R=[...L].sort(cmp);bands=`<section class="sm-band"><div class="sm-bh"><i class="pdot"></i><b>${esc((SB_SORT.find(x=>x[0]===so)||[,""])[1])}</b><span class="dim">${R.length}건</span><span class="spacer"></span><span class="sm-bs">${smW(R.reduce((a,o)=>a+amt(o),0))}원</span></div>${R.map(o=>sbRow(o,true)).join("")}</section>`}
  return `<div class="sm-tools">${viewT}${chips}<input type="search" class="sm-q" data-sq placeholder="찾기 (번호 · 사업 · 고객사 · 품목)" value="${esc(SP.q)}" aria-label="찾기"><label class="sm-sort">정렬 <select data-ss="bopps">${SB_SORT.map(([k,l])=>`<option value="${k}"${k===so?" selected":""}>${l}</option>`).join("")}</select></label><span class="spacer"></span>${ro?"":`<button type="button" class="btn primary" data-sba="new">＋ 신규 사업 등록</button>`}</div>
    ${newRow}${bands||(newRow?"":`<div class="sm-empty">${D.opps.length?"조건에 맞는 사업이 없습니다.":"등록된 사업이 없습니다. ＋ 신규 사업 등록으로 시작하십시오."}</div>`)}
    <p class="dim sm-foot">추진 단계: 사업 발굴 → RFQ 접수 → 견적 제출 → 가격 협상 → 수주 결과 → 매출 · 종결 구분: 수주 · 실주 · 추진 중단 · 추진 중 ${SB_STALL}일 이상 경과 기록이 없으면 ⚠ 미진행으로 표시</p>`}

/* ---------- 연간 계획 — 묶어 보기 · 그래프 (12/16 사용자: 고객사별 · 아이템별 등 구분에 따라 묶어서, 그래프로. 기본 = 고객사별)
   사람별 달성률 · 순위는 만들지 않음(앱 원칙) — 담당자 묶음 없음 */
const SB_VZ=[["cust","고객사별"],["kind","장비 구분별"],["tier","확정도별"],["qtr","분기별"]];
function sbAgg(y,by){const D=smD(),P=spPlanCalc(y),A={},add=(k,f,v)=>{v=+v||0;if(!v)return;k=k||"미정";(A[k]=A[k]||{key:k,ot:0,oa:0,rt:0,ra:0})[f]+=v};
  const split=o=>{if(!o)return {"직접 추가":1};const d=o.data||{},L=(d.lines||[]).filter(l=>smN(l.qty)*smN(l.price));if(L.length){const t=L.reduce((a,l)=>a+smN(l.qty)*smN(l.price),0),m={};L.forEach(l=>{const k=l.kind||"기타";m[k]=(m[k]||0)+smN(l.qty)*smN(l.price)/t});return m}return {[d.kind||"기타"]:1}};
  const q=v=>{const m=+String(v||"").slice(5,7);return m?`${Math.ceil(m/3)}분기`:"미정"},tk=t=>t==="실주"||t==="보류"?"실주 · 중단":t,R=smRevs(y);
  P.rows.forEach(r=>{const o=r.opp,each=(f,v)=>{if(by==="cust")add(r.customer,f,v);else if(by==="tier")add(tk(r.tier),f,v);else if(by==="kind")Object.entries(split(o)).forEach(([k,w])=>add(k,f,v*w))};
    if(by==="qtr")add(o?q((o.data||{}).close):"미정","ot",r.order);else each("ot",r.order);
    if(r.rev){if(by==="qtr"){const L=o?R.filter(x=>x.data.opp_id===o.id):R.filter(x=>r.m&&x.data.plan_mid===r.m.id);if(L.length)L.forEach(x=>Object.entries(x.data.months||{}).forEach(([m,v])=>add(`${Math.ceil(m/3)}분기`,"rt",smN(v&&v.plan))));else add(o?q((o.data||{}).deliv||(o.data||{}).close):"미정","rt",r.rev)}else each("rt",r.rev)}});
  D.opps.filter(o=>o.stage==="won"&&smWonY(o)===y).forEach(o=>{const v=smWonAmt(o);if(by==="cust")add(o.customer,"oa",v);else if(by==="tier")add("확정","oa",v);else if(by==="qtr")add(q(((o.data||{}).won||{}).date),"oa",v);else Object.entries(split(o)).forEach(([k,w])=>add(k,"oa",v*w))});
  R.forEach(x=>{const o=x.data.opp_id?D.opps.find(z=>z.id===x.data.opp_id):null;Object.entries(x.data.months||{}).forEach(([m,v])=>{const a=v&&v.act!=null?smN(v.act):0;if(!a)return;
    if(by==="cust")add(x.data.customer||(o&&o.customer),"ra",a);else if(by==="tier")add(o?(o.stage==="won"?"확정":tk(SM_TIER[o.stage]||"기타")):"기타","ra",a);else if(by==="qtr")add(`${Math.ceil(m/3)}분기`,"ra",a);else Object.entries(o?split(o):{"기타":1}).forEach(([k,w])=>add(k,"ra",a*w))})});
  const L=Object.values(A),ord={tier:["확정","유력","도전","실주 · 중단","기타"],qtr:["1분기","2분기","3분기","4분기","미정"]}[by];
  return ord?L.sort((a,b)=>(ord.indexOf(a.key)+99)%104-(ord.indexOf(b.key)+99)%104):L.sort((a,b)=>(b.ot+b.oa)-(a.ot+a.oa))}
const sbPctBar=(a,t)=>{const p=t?Math.round(a/t*100):null;return `<span class="vz-bar" title="${p==null?"목표 없음":p+"%"}"><i style="width:${p==null?0:Math.min(100,p)}%"></i>${p!=null&&p>100?`<em style="left:${Math.min(100,10000/p)}%"></em>`:""}</span><b class="vz-p">${p==null?"—":p+"%"}</b>`};
function sbLineSvg(title,cum,goal,upto,color){const W=420,H=170,L=46,Rm=10,T=14,B=24,iw=W-L-Rm,ih=H-T-B,mx=Math.max(goal||0,...cum,1)*1.12,x=i=>L+iw*(i/11),yv=v=>T+ih*(1-v/mx);
  const pts=cum.slice(0,upto).map((v,i)=>`${x(i).toFixed(1)},${yv(v).toFixed(1)}`).join(" "),ticks=[0,.5,1].map(f=>mx/1.12*f);
  return `<figure class="vz-fig"><figcaption>${title}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">
    ${ticks.map(v=>`<line x1="${L}" x2="${W-Rm}" y1="${yv(v)}" y2="${yv(v)}" class="vz-grid"/><text x="${L-6}" y="${yv(v)+4}" class="vz-ax" text-anchor="end">${smEok(v)}</text>`).join("")}
    ${[0,2,5,8,11].map(i=>`<text x="${x(i)}" y="${H-6}" class="vz-ax" text-anchor="middle">${i+1}월</text>`).join("")}
    ${goal?`<line x1="${L}" x2="${W-Rm}" y1="${yv(goal)}" y2="${yv(goal)}" class="vz-goal"/><text x="${W-Rm}" y="${yv(goal)-5}" class="vz-ax" text-anchor="end">목표 ${smEok(goal)}</text>`:""}
    ${upto?`<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>${cum.slice(0,upto).map((v,i)=>`<circle cx="${x(i)}" cy="${yv(v)}" r="4.5" fill="${color}" stroke="var(--surface)" stroke-width="2"><title>${i+1}월 누적 ${smW(v)}원</title></circle>`).join("")}`:""}
    ${upto?`<text x="${x(upto-1)}" y="${yv(cum[upto-1])-10}" class="vz-lab" text-anchor="${upto>9?"end":"middle"}">${smEok(cum[upto-1])}</text>`:""}</svg></figure>`}
function sbPlanViz(y){const D=smD(),by=smSortGet("pviz","cust"),G=sbAgg(y,by),P=spPlanCalc(y),tot=G.reduce((a,g)=>({ot:a.ot+g.ot,oa:a.oa+g.oa,rt:a.rt+g.rt,ra:a.ra+g.ra}),{ot:0,oa:0,rt:0,ra:0});
  const cur=String(y)===todayKey.slice(0,4),upto=cur?+todayKey.slice(5,7):String(y)<todayKey.slice(0,4)?12:0;
  const mo=Array(12).fill(0),mr=Array(12).fill(0);D.opps.filter(o=>o.stage==="won"&&smWonY(o)===y).forEach(o=>{const m=+String(((o.data||{}).won||{}).date||"").slice(5,7);if(m)mo[m-1]+=smWonAmt(o)});
  smRevs(y).forEach(x=>Object.entries(x.data.months||{}).forEach(([m,v])=>{if(v&&v.act!=null)mr[m-1]+=smN(v.act)}));const cum=a=>a.reduce((r,v,i)=>(r.push((r[i-1]||0)+v),r),[]);
  // 분기별 파이프라인 (확정 · 유력 · 도전)
  const QS=["1분기","2분기","3분기","4분기"],TS=[["확정","var(--done)"],["유력","var(--accent)"],["도전","var(--wait)"]],pq={};P.rows.filter(r=>r.tier!=="실주"&&r.tier!=="보류").forEach(r=>{const o=r.opp,dv=o?(o.stage==="won"?((o.data||{}).won||{}).date:(o.data||{}).close):"";const m=+String(dv||"").slice(5,7);if(!m)return;const k=QS[Math.ceil(m/3)-1];(pq[k]=pq[k]||{})[r.tier]=((pq[k]||{})[r.tier]||0)+r.order});
  const qmax=Math.max(1,...QS.map(k=>TS.reduce((a,[t])=>a+((pq[k]||{})[t]||0),0)));
  const qbar=`<figure class="vz-fig"><figcaption>분기별 수주 파이프라인 <span class="dim">수주 예상 시기 기준 · 수주 건은 계약일</span></figcaption><div class="vz-legend">${TS.map(([t,c])=>`<span><i style="background:${c}"></i>${t}</span>`).join("")}</div>
    <div class="vz-qs">${QS.map(k=>{const v=pq[k]||{},sum=TS.reduce((a,[t])=>a+(v[t]||0),0);return `<div class="vz-q"><div class="vz-qcol" style="height:${Math.round(sum/qmax*120)}px" title="${k} ${smW(sum)}원">${TS.filter(([t])=>v[t]).map(([t,c])=>`<i style="flex:${v[t]};background:${c}" title="${t} ${smW(v[t])}원"></i>`).join("")}</div><b>${sum?smEok(sum):"—"}</b><small>${k}</small></div>`}).join("")}</div></figure>`;
  // 실주 사유
  const lost=D.opps.filter(o=>o.stage==="lost"&&String(((o.data||{}).lost||{}).date||"").startsWith(String(y))),lr={};lost.forEach(o=>{const k=((o.data||{}).lost||{}).reason||"미기재";lr[k]=lr[k]||{n:0,a:0};lr[k].n++;lr[k].a+=smAmt(o)});const lmax=Math.max(1,...Object.values(lr).map(v=>v.a));
  const lbar=`<figure class="vz-fig"><figcaption>${y}년 실주 사유 <span class="dim">${lost.length}건</span></figcaption>${Object.keys(lr).length?`<div class="vz-hb">${Object.entries(lr).sort((a,b)=>b[1].a-a[1].a).map(([k,v])=>`<div><span>${esc(k)}</span><span class="vz-hbt"><i style="width:${Math.round(v.a/lmax*100)}%"></i></span><b>${v.n}건 · ${smEok(v.a)}</b></div>`).join("")}</div>`:`<p class="dim">실주 건이 없습니다.</p>`}</figure>`;
  return `<section class="vz"><div class="vz-h"><b>${y}년 연간 계획 분석</b><span class="sb-view" role="group" aria-label="묶음 기준">${SB_VZ.map(([k,l])=>`<button type="button" data-sbvz="${k}" class="${k===by?"on":""}">${l}</button>`).join("")}</span><span class="spacer"></span><span class="dim">수주 실적 · 매출 실적은 그해 전체(계획 외 포함)</span></div>
    <div><div class="vz-tbl"><table><thead><tr><th>${esc((SB_VZ.find(x=>x[0]===by)||[,""])[1].replace("별",""))}</th><th class="n">수주 목표</th><th class="n">수주 실적</th><th>달성률</th><th class="n">매출 목표</th><th class="n">매출 실적</th><th>달성률</th></tr></thead>
      <tbody>${G.map(g=>`<tr><td>${esc(g.key)}</td><td class="num">${smEok(g.ot)}</td><td class="num"><b>${smEok(g.oa)}</b></td><td>${sbPctBar(g.oa,g.ot)}</td><td class="num">${smEok(g.rt)}</td><td class="num"><b>${smEok(g.ra)}</b></td><td>${sbPctBar(g.ra,g.rt)}</td></tr>`).join("")||`<tr><td colspan="7" class="dim">자료가 없습니다.</td></tr>`}</tbody>
      <tfoot><tr><td>합계</td><td class="num">${smEok(tot.ot)}</td><td class="num"><b>${smEok(tot.oa)}</b></td><td>${sbPctBar(tot.oa,tot.ot)}</td><td class="num">${smEok(tot.rt)}</td><td class="num"><b>${smEok(tot.ra)}</b></td><td>${sbPctBar(tot.ra,tot.rt)}</td></tr></tfoot></table></div>
      </div>
    <div class="vz-grid4">${sbLineSvg("월별 누적 수주 실적",cum(mo),P.order,upto,"var(--accent)")}${sbLineSvg("월별 누적 매출 실적",cum(mr),P.rev,upto,"var(--done)")}${qbar}${lbar}</div></section>`}

/* ---------- 머리 · 흐름 띠 ---------- */
function sbFlow(){const D=smD(),y=SP.year,O=D.opps.filter(o=>smOpen(o)),P=spPlanCalc(y),won=D.opps.filter(o=>o.stage==="won"&&smWonY(o)===y),lost=D.opps.filter(o=>o.stage==="lost"&&String(((o.data||{}).lost||{}).date||"").startsWith(String(y)));
  const wA=won.reduce((a,o)=>a+smWonAmt(o),0),rA=smRevs(y).reduce((a,r)=>a+smRA(r.data),0),bal=D.opps.filter(o=>smBal(o)>0).reduce((a,o)=>a+smBal(o),0),stl=O.filter(o=>sbStall(o)).length;
  const st=k=>O.filter(o=>sbIdx(o)===k);
  const node=(j)=>{const R=st(j),[k,ic,lb]=SB_STEPS[j],on=SB.filt==="s:"+k&&SP.tab==="opps";return `<button type="button" class="sb-fn${on?" on":""}" data-sbg="s:${k}"><small>${ic}. ${lb}</small><b>${R.length}</b><span>${smEok(R.reduce((a,o)=>a+sbAmt(o),0))}</span></button>`};
  return `<div class="sb-flow">${[0,1,2,3].map(node).join('<em aria-hidden="true"></em>')}<em aria-hidden="true"></em>
    <button type="button" class="sb-fn res" data-sbg="won"><small>${y} 수주 실적</small><b><span class="up">✓ ${won.length}</span> <span class="dn">✗ ${lost.length}</span></b><span>${smEok(wA)}${P.order?` · 목표 대비 ${smPct(wA,P.order)}%`:""}</span></button><em aria-hidden="true"></em>
    <button type="button" class="sb-fn rev" data-sbg="rev"><small>${y} 매출 실적</small><b>${smEok(rA)}</b><span>${P.rev?`목표 대비 ${smPct(rA,P.rev)}% · `:""}수주잔고 ${smEok(bal)}</span></button>
    ${stl?`<button type="button" class="sb-fst" data-sbg="stall">⚠ 미진행 ${stl}건</button>`:""}</div>`}
function sbPage(){const T=[["opps","수주계획"],["plan","연간 계획"],["rev","매출 현황"]],tab=SP.tab==="book"?"opps":SP.tab;
  const body=tab==="plan"?sbPlanViz(SP.year)+spPlanTab():tab==="rev"?spRev():sbOpps();
  return spHead(T,sbFlow(),tab)+`<div class="sm-wrap">${body}</div>`}

/* ---------- 이벤트 (sm.js 가 먼저 불러 줌, 처리하면 true) ---------- */
function sbFormStart(o,k){const d=o.data||{},base={id:o.id,k,date:todayKey,text:""};
  SB.form=k==="quote"?Object.assign(base,{n:(d.quotes||[]).length+1,lines:JSON.parse(JSON.stringify(d.lines||[])),amount:(d.lines||[]).length?0:smAmt(o),why:""}):k==="reopen"?Object.assign(base,{to:(d.quotes||[]).length?"quote":"lead"}):k==="cut"?Object.assign(base,{mode:"pct",val:""}):base}
function sbOpen(id){const o=smD().opps.find(x=>x.id===id);if(!o)return;spOpenEd(o);sbSeenOpp(id);SB.cle=null;SB.form=null;SB.more=false;SB.note="";SB.ndate="";SB.kind="";SB.res={};SB.who="";SB.le=null}
async function sbClick(e){const b=e.target.closest("[data-sbct],[data-sbcadd],[data-sbce],[data-sbcx],[data-sbcu],[data-sble2],[data-sbvz],[data-sbo],[data-sba],[data-sbd],[data-sbx],[data-sbu],[data-sbv],[data-sbfl],[data-sbg],[data-sblx]");if(!b||!b.closest("#smPage"))return false;
  const ro=spRO(),D=smD(),o=SP.ed&&SP.ed.id?D.opps.find(x=>x.id===SP.ed.id):null;
  if(b.dataset.sbo){const id=b.dataset.sbo;if(SP.openId===id){if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 닫으시겠습니까?"))return true;SP.openId=null;SP.ed=null;SB.form=null;spRender();return true}
    if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 이동하시겠습니까?"))return true;sbOpen(id);spRender();return true}
  if(b.dataset.sbct){const id=b.dataset.sbct;SB.copen[id]=!SB.copen[id];spRender();if(SB.copen[id]){const f=$("smPage").querySelector(`[data-sbcin="${CSS.escape(id)}"]`);if(f)f.focus()}return true}
  if(b.dataset.sbcadd){const lid=b.dataset.sbcadd,body=String(SB.cdraft[lid]||"").trim();if(!body){toast("코멘트 내용을 입력해 주세요");return true}if(!SP.openId)return true;SB.cdraft[lid]="";
    try{const r=await spSave(()=>api.salesCmtAdd({id:smUid("cm"),opp_id:SP.openId,log_id:lid,body}));try{const o=(smD().opps||[]).find(x=>x.id===SP.openId)||{},d=o.data||{},l=[].concat(d.logs||[],d.acts||[]).find(x=>x.id===lid)||{};F("wkPush",[l.by,l.who].concat(sbCms().filter(c=>c.opp_id===SP.openId&&c.log_id===lid).map(c=>c.by_email)),"sales_cmt","📈 경과 기록 코멘트 — "+(o.name||""),(st.me.name||"")+" · "+body,"sales:"+SP.openId)}catch(_){}SM.data.cmts=sbCms();SM.data.cmts.push(r);sbSeenOpp(SP.openId);toast("코멘트를 등록했습니다")}catch(_){SB.cdraft[lid]=body}spRender();const f=$("smPage").querySelector(`[data-sbcin="${CSS.escape(lid)}"]`);if(f)f.focus();return true}
  if(b.dataset.sbce){const c=sbCms().find(z=>z.id===b.dataset.sbce);if(c){SB.cle={id:c.id,body:c.body};spRender();const f=$("smPage").querySelector("[data-sbced]");if(f)f.focus()}return true}
  if(b.dataset.sbcx||b.dataset.sbcu){const id=b.dataset.sbcx||b.dataset.sbcu,del=!!b.dataset.sbcx;if(del&&!await smAsk("코멘트를 삭제하시겠습니까? 취소선으로 남고 되살릴 수 있습니다."))return true;
    try{const r=await spSave(()=>api.salesCmtSave(id,{del_at:del?new Date().toISOString():null}));const C=sbCms(),i=C.findIndex(z=>z.id===id);if(i>=0)C[i]=r;toast(del?"코멘트를 삭제했습니다":"코멘트를 되살렸습니다")}catch(_){}spRender();return true}
  if(b.dataset.sble2){const key=b.dataset.sble2,id=key.split("|")[1],l=o&&((o.data||{}).logs||[]).find(z=>z.id===id);if(!l)return true;SB.le={key,id,date:l.date||todayKey,cat:l.cat||SB_ACTK[SB_ACTK.length-1],text:l.text||"",res:l.result||"",done:!!l.done};spRender();const f=$("smPage").querySelector('[data-sble="text"]');if(f)f.focus();return true}
  if(b.dataset.sbvz){smSortSet("pviz",b.dataset.sbvz);spRender();return true}
  if(b.dataset.sbv){SB.view=b.dataset.sbv;SP.openId=null;SP.ed=null;SB.form=null;spRender();return true}
  if(b.dataset.sbfl){SB.filt=b.dataset.sbfl;spRender();return true}
  if(b.dataset.sbg){const g=b.dataset.sbg;if(g==="rev"){SP.tab="rev";SP.mode="act"}else{SP.tab="opps";SB.view="list";SB.filt=g}SP.openId=null;SP.ed=null;SB.form=null;spRender();return true}
  if(b.dataset.sblx!=null&&SB.form){SB.form.lines.splice(+b.dataset.sblx,1);spRender();return true}
  if(b.dataset.sbd){const key=b.dataset.sbd,[src,id]=key.split("|");if(!o)return true;const ta=$("smPage").querySelector(`[data-sbr="${CSS.escape(key)}"]`),res=String(SB.res[key]!=null?SB.res[key]:ta?ta.value:"").trim();if(!res){toast("결과를 입력해 주세요");if(ta)ta.focus();return true}
    await sbSaveData(o,d=>{const L=src==="log"?(d.logs||[]):(d.acts||[]),x=L.find(z=>z.id===id);if(x){x.result=res;x.result_by=smMe();x.result_name=(st.me&&st.me.name)||"";x.done=true;x.plan=false;x.done_at=new Date().toISOString();if(String(x.date)>todayKey)x.date=todayKey}},"결과를 저장하고 완료 처리했습니다");delete SB.res[key];return true}
  if(b.dataset.sbx){const [src,id]=b.dataset.sbx.split("|");if(!o||!await smAsk("이 기록을 삭제하시겠습니까? 취소선으로 남고 되살릴 수 있습니다."))return true;await sbSaveData(o,d=>{const k=src==="log"?"logs":src==="act"?"acts":"memos",x=(d[k]||[]).find(z=>z.id===id);if(x)x.del={at:new Date().toISOString(),by:smMe(),name:(st.me&&st.me.name)||""}},"삭제했습니다 (취소선으로 보존)");return true}
  if(b.dataset.sbu){const [src,id]=b.dataset.sbu.split("|");if(!o)return true;await sbSaveData(o,d=>{const k=src==="log"?"logs":src==="act"?"acts":"memos",x=(d[k]||[]).find(z=>z.id===id);if(x)delete x.del},"되살렸습니다");return true}
  const a=b.dataset.sba;if(!a)return false;
  if(a==="new"){if(SP.ed&&SP.ed._dirty&&!await smAsk("저장하지 않은 내용이 있습니다. 새로 작성하시겠습니까?"))return true;spOpenEd(null);SP.ed.stage="lead";SB.form=null;spRender();const f=$("smPage").querySelector('[data-e="customer"]');if(f)f.focus();return true}
  if(a==="new-save"){const r=await spEdSave(true);if(r){SB.more=false;SB.form=null;spRender()}return true}
  if(a==="more"){SB.more=!SB.more;spRender();return true}
  if(a==="more-save"){await spEdSave(true);return true}
  if(a==="ce-x"){SB.cle=null;spRender();return true}
  if(a==="ce-save"){const E=SB.cle;if(!E)return true;const body=String(E.body||"").trim();if(!body){toast("코멘트 내용을 입력해 주세요");return true}
    try{const r=await spSave(()=>api.salesCmtSave(E.id,{body}));const C=sbCms(),i=C.findIndex(z=>z.id===E.id);if(i>=0)C[i]=r;SB.cle=null;toast("코멘트를 수정했습니다")}catch(_){}spRender();return true}
  if(a==="le-x"){SB.le=null;spRender();return true}
  if(a==="le-save"){const E=SB.le;if(!E||!o)return true;if(!String(E.text||"").trim()){toast("내용을 입력해 주세요");return true}if(E.done&&!String(E.res||"").trim()){toast("결과를 입력해 주세요");return true}
    const ok=await sbSaveData(o,d=>{const x=(d.logs||[]).find(z=>z.id===E.id);if(!x)return;x.date=E.date||x.date;x.cat=E.cat;x.text=String(E.text).trim();if(E.done)x.result=String(E.res).trim();else if(x.date>todayKey)x.plan=true;x.edited={at:new Date().toISOString(),by:smMe(),name:(st.me&&st.me.name)||""}},"기록을 수정했습니다");if(ok){SB.le=null;spRender()}return true}
  if(a==="form-x"){SB.form=null;spRender();return true}
  if(a==="form-go"){await sbFormGo();return true}
  if(a==="ql-add"&&SB.form){const C=smConf();SB.form.lines.push({id:smUid("l"),kind:(o&&(o.data||{}).kind)||C.kinds[0].name,name:"",qty:1,price:0});spRender();const f=$("smPage").querySelectorAll('[data-sbl$="|name"]');if(f.length)f[f.length-1].focus();return true}
  if(a==="note-add"){if(!o)return true;const kd=SB.kind||"a:"+SB_ACTK[0],t=String(SB.note||"").trim(),dt=SB.ndate||todayKey;
    if(kd.startsWith("s:")){const k=kd.slice(2);if(ro)return true;if(SP.ed&&SP.ed._dirty){const r=await spEdSave(true);if(!r)return true}
      if(k==="win"||k==="redo"){spWinOpen(o.id);if(SP.win&&k==="win"&&SB.ndate)SP.win.date=SB.ndate;SB.kind="";spRender();return true}
      if(k==="lose"){spLoseOpen(o.id);if(SP.lose)SP.lose.note=t;SB.kind="";SB.note="";spRender();return true}
      if(k==="negooff"){await sbSaveData(o,d=>{d.nego_open=false;d.logs=d.logs||[];d.logs.push({id:smUid("lg"),kind:"negoon",date:dt,text:t||"계약 후 가격 협상 종료 — 계약 금액 변동 없음",at:new Date().toISOString(),by:smMe(),name:(st.me&&st.me.name)||""})},"가격 협상 종료로 처리했습니다");SB.kind="";SB.note="";SB.ndate="";spRender();return true}
      if(!SB.form||SB.form.id!==o.id||SB.form.k!==k)sbFormStart(o,k);await sbFormGo();return true}
    if(!t){toast("기록 내용을 입력해 주세요");return true}const cat=kd.slice(2);
    const who=SB.who||smMe();SB.note="";SB.ndate="";const r0=await sbSaveData(o,d=>{d.logs=d.logs||[];d.logs.push({id:smUid("lg"),kind:"note",cat,date:dt,text:t,plan:dt>todayKey,at:new Date().toISOString(),by:smMe(),name:(st.me&&st.me.name)||"",who,who_name:sbStaffNm(who)})},dt>todayKey?"예정 일정에 등록했습니다":"경과를 기록했습니다");if(r0===false&&!SB.note){SB.note=t;SB.ndate=dt===todayKey?"":dt}spRender();return true}
  if(!o||ro)return true;
  if(SP.ed&&SP.ed._dirty){const r=await spEdSave(true);if(!r)return true}
  const o2=smD().opps.find(x=>x.id===o.id)||o;
  if(a==="win"){spWinOpen(o2.id);return true}
  if(a==="lose"){spLoseOpen(o2.id);return true}
  if(a==="redo"){spWinOpen(o2.id);return true}
  if(a==="negooff"){await sbSaveData(o2,d=>{d.nego_open=false;d.logs=d.logs||[];d.logs.push({id:smUid("lg"),kind:"negoon",date:todayKey,text:"계약 후 가격 협상 종료 — 계약 금액 변동 없음",at:new Date().toISOString(),by:smMe(),name:(st.me&&st.me.name)||""})},"가격 협상 종료로 처리했습니다");return true}
  const base={id:o2.id,k:a,date:todayKey,text:""};
  if(a==="quote"){const d=o2.data||{};SB.form=Object.assign(base,{n:(d.quotes||[]).length+1,lines:JSON.parse(JSON.stringify(d.lines||[])),amount:(d.lines||[]).length?0:smAmt(o2),why:""})}
  else if(a==="reopen")SB.form=Object.assign(base,{to:(o2.data.quotes||[]).length?"quote":"lead"});
  else if(a==="cut")SB.form=Object.assign(base,{mode:"pct",val:""});
  else SB.form=base;
  spRender();const f=$("smPage").querySelector(".sb-form textarea,.sb-form input:not([type=date]):not([readonly])");if(f)f.focus();return true}
function sbInput(e){const t=e.target;
  if(t.dataset.sbcin!=null){SB.cdraft[t.dataset.sbcin]=t.value;return true}
  if(t.dataset.sbced!=null&&SB.cle){SB.cle.body=t.value;return true}
  if(t.dataset.sble&&SB.le){SB.le[t.dataset.sble]=t.value;return true}
  if(t.dataset.sbf&&SB.form){SB.form[t.dataset.sbf]=t.classList.contains("num")?smN(t.value):t.value;return true}
  if(t.dataset.sbl&&SB.form){const [i,k]=t.dataset.sbl.split("|"),l=SB.form.lines[+i];if(l)l[k]=k==="qty"||k==="price"?smN(t.value):t.value;return true}
  if(t.dataset.sbn){if(t.dataset.sbn==="text")SB.note=t.value;else SB.ndate=t.value;return true}
  if(t.dataset.sbr){SB.res[t.dataset.sbr]=t.value;t.style.height="auto";t.style.height=Math.min(120,t.scrollHeight)+"px";return true}
  return false}
async function sbChange(e){const t=e.target;
  if(t.dataset.sble&&SB.le){SB.le[t.dataset.sble]=t.value;return true}
  if(t.dataset.sbdc||t.dataset.sbdd){const o=SP.ed&&SP.ed.id?smD().opps.find(x=>x.id===SP.ed.id):null;if(!o||spRO())return true;
    if(t.dataset.sbdd){await smQ(()=>sbDlvDate(o,t.dataset.sbdd,t.value));return true}
    const on=t.checked;await smQ(()=>sbDlvSet(o,t.dataset.sbdc,x=>{if(on){if(x.act==null)x.act=smN(x.plan);x.dd=todayKey}else{x.act=null;delete x.dd}}));toast(on?"납품 완료로 처리했습니다 — 매출 실적에 계상됩니다":"납품 완료를 취소했습니다");return true}
  if(t.dataset.sbf&&SB.form){SB.form[t.dataset.sbf]=t.classList.contains("num")?smN(t.value):t.value;if(["mode","val","amount","to"].includes(t.dataset.sbf))spLater();return true}
  if(t.dataset.sbl&&SB.form){const [i,k]=t.dataset.sbl.split("|"),l=SB.form.lines[+i];if(l)l[k]=k==="qty"||k==="price"?smN(t.value):t.value;if(k!=="name")spLater();return true}
  if(t.dataset.sbn){if(t.dataset.sbn==="date"){SB.ndate=t.value;spLater()}return true}
  if(t.matches("[data-sbk]")){SB.kind=t.value;const o=SP.ed&&SP.ed.id?smD().opps.find(x=>x.id===SP.ed.id):null;const k=t.value.startsWith("s:")?t.value.slice(2):"";if(o&&["req","quote","nego","stop","reopen","negoon","cut"].includes(k))sbFormStart(o,k);else SB.form=null;spRender();const f=$("smPage").querySelector('[data-sbn="text"]');if(f)f.focus();return true}
  if(t.dataset.sbr){SB.res[t.dataset.sbr]=t.value;return true}
  if(t.matches("[data-sbwho]")){SB.who=t.value;return true}
  if(t.dataset.sbw){const [src,id]=t.dataset.sbw.split("|"),o=SP.ed&&SP.ed.id?smD().opps.find(x=>x.id===SP.ed.id):null;if(!o||src!=="log")return true;const v=t.value;await sbSaveData(o,d=>{const x=(d.logs||[]).find(z=>z.id===id);if(x){x.who=v;x.who_name=sbStaffNm(v)}},`담당을 ${sbStaffNm(v)}(으)로 지정했습니다`);return true}
  return false}
function sbKey(e){const t=e.target;if(e.isComposing||e.keyCode===229||e.key!=="Enter")return false;
  if(t.dataset&&t.dataset.sbcin!=null&&!e.shiftKey){e.preventDefault();const b=$("smPage").querySelector(`[data-sbcadd="${CSS.escape(t.dataset.sbcin)}"]`);if(b)b.click();return true}
  if(t.dataset&&t.dataset.sbced!=null&&!e.shiftKey){e.preventDefault();const b=$("smPage").querySelector('[data-sba="ce-save"]');if(b)b.click();return true}
  if(t.dataset&&t.dataset.sbr&&!e.shiftKey){e.preventDefault();const b=$("smPage").querySelector(`[data-sbd="${CSS.escape(t.dataset.sbr)}"]`);if(b)b.click();return true}
  if(t.dataset&&t.dataset.sbn==="text"){e.preventDefault();const b=$("smPage").querySelector('[data-sba="note-add"]');if(b)b.click();return true}
  if(t.dataset&&(t.dataset.sbf||t.dataset.sbl)&&t.tagName==="INPUT"){e.preventDefault();t.dispatchEvent(new Event("change",{bubbles:true}));setTimeout(()=>{const b=$("smPage").querySelector('[data-sba="note-add"]');if(b)b.click()},0);return true}
  return false}
window.sbPage=sbPage;
