/* rhy:se — ✍ 결재 화면 + 공통 부품 (appr.js, v4.8.0, 12/20 · 열 때 불러옴 · 💳 경비 화면보다 먼저)
   공통 부품 (경비 화면도 씀): 결재선 apLineHtml · 참조 · 코멘트 apCmtHtml · 결재 단추 apTurnBtns · 결재 창 apAsk
     — 동작은 data-ap 로 이 파일이 받음 (어느 화면에 있든)
   화면 #apprPage: 결재함 · 참조 · 내가 올린 것 · 결재한 문서 · 전결 규정 + 하부 모듈 (💳 출장 · 경비 → exp.js 화면 · 📝 품의 → 이 화면)
   · 출장 · 경비 문서는 💳 경비 화면에서 열림 (apprOpen 이 나눔)
   · 전결 규정 기본값 = 중소 제조업에서 흔한 모양 (SQL 42 기본값) → 대표이사 · 운영 관리자가 고침 (12/20 사용자: "거기서부터 수정하면서") */
const AV={open:false,tab:"todo",doc:null,sel:{},flash:"",rf:null,save:null,saving:false,busy:false,bulkNote:""};
const AP_LV={leader:"팀장",boss:"상위 조직장",ceo:"대표이사"};
const apNm0=s=>String(s||"").trim().slice(0,1)||"?";
const apDT=s=>s?fmtDT(s).slice(2,16):"";
const apD=s=>s?String(s).slice(2,10).replace(/-/g,"."):"";
const apNum=v=>{const n=Number(String(v==null?"":v).replace(/[^0-9.-]/g,""));return Number.isFinite(n)?Math.round(n):0};
const apNum0=n=>n?(+n).toLocaleString("ko-KR"):"";
const apId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const apRules=()=>((XA.conf||{}).rules||[]);
const apRule=k=>apRules().find(r=>r.key===k);
const AP_HOOK={};   // 종류별 덧붙임 (경비 화면이 okHtml 을 넣음)
// ---------- 상태 이름 ----------
function apStat(d){const c=(d.line||[])[d.step||0]||{},who=c.name||AP_K[c.k]||"";
  if(d.del_req&&d.type!=="voucher")return ["🗑 삭제 요청 중 · 대표이사","s-back"];
  if(d.type==="voucher"){if(d.status==="draft")return ["전표 작성 중 · "+(d.owner_name||""),"s-draft"];if(d.status==="settle")return [`전표 결재 중 · ${who}`,"s-acct"];if(d.status==="back")return ["전표 반려 · 고쳐서 다시 올려 주세요","s-back"];if(d.status==="done")return ["전표 완료","s-done"];return [d.status,""]}
  if(d.status==="draft")return [d.type==="trip"?"계획서 작성 중":"작성 중","s-draft"];
  if(d.status==="plan")return [`계획서 결재 중 · ${who}`,"s-wait"];
  if(d.status==="go")return apRepDone(d)?["보고서 완료 · 정산 전","s-go"]:["출장 · 보고서 작성","s-go"];
  if(d.status==="settle")return [apIsExp(d)?`부서 결재 중 · ${who}`:`결재 중 · ${who}`,"s-wait"];
  if(d.status==="ready")return ["부서 결재 끝 · 경영지원팀으로 보내기 전","s-go"];
  if(d.status==="recv"){const t=apAcctTo(d);return ["경영지원팀 송부 · 접수 대기"+(t&&t.name?" · 담당 "+t.name:""),"s-acct"]}
  if(d.status==="acct"){const a=(d.data||{}).acct;return [`전표 처리 중${a&&a.name?" · "+a.name:""}`,"s-acct"]}
  if(d.status==="back"){const h=((d.data||{}).hist||[]).filter(x=>x.act==="back").pop()||{};return [h.k==="acct"?"경영지원팀에서 돌려보냄 · 고쳐서 다시 올려 주세요":"반려 · 고쳐서 다시 올려 주세요","s-back"]}
  if(d.status==="done")return [apIsExp(d)?"전표 완료":"완료","s-done"];return [d.status,""]}
// 전결 규정 → 결재선 미리 보기 (서버가 정하는 것과 같은 규칙. 쓴 사람이 그 자리면 건너뜀)
function apLevel(key,amt){const r=apRule(key);if(!r)return null;let lv="boss";for(const s of (r.steps||[])){lv=s.to||"boss";if(s.max==null||amt<=+s.max)break}return {rule:r,lv}}
function apPlanText(key,amt){const r0=apRule(key);if(r0&&r0.mode==="up"){const me=st.me||{},n=+r0.n||2,ch=(me.role==="leader"?["상위 조직장","대표이사"]:["팀장","상위 조직장","대표이사"]).slice(0,n);if(r0.final==="ceo"&&!ch.includes("대표이사"))ch.push("대표이사");return `쓴 사람 위로 ${n}단계 — ${ch.join(" → ")}${key==="trip_settle"||key==="expense"?" → 경영지원팀 접수 · 검토 → 경영지원팀장 → 대표이사":""}`}
  const x=apLevel(key,amt);if(!x)return "";const r=x.rule,me=st.me||{},rk={leader:1,boss:2,ceo:3}[x.lv];
  const P=[];if(me.role!=="leader")P.push("팀장");if(rk>=2)P.push("상위 조직장");if(rk>=3)P.push("대표이사");
  const last=P.length?P[P.length-1]:"";const out=P.map(p=>p===last?`<b>${p} 전결</b>`:p);
  if(r.check)out.push(`${r.check==="acct"?"경영지원팀":r.check} 확인`);if(r.final==="ceo"&&rk<3)out.push("대표이사 결재");
  return out.join(" → ")}
// ---------- 결재선 · 참조 ----------
const apPN=e=>{e=String(e||"").toLowerCase();const p=(st.people||[]).find(x=>String(x.email||"").toLowerCase()===e);return p?p.name:e};
const apKL=c=>c.k==="check"?"확인":c.k==="final"?"대표이사":c.k==="add"?"추가":AP_K[c.k]||c.k;
const AP_PH={plan:"계획서 결재",settle:"부서 결재",acct:"",one:"결재"};
function apStepsHtml(d,L,cur){return `<ol class="xp-steps">${L.map((c,i)=>`<li class="${c.st==="ok"?"ok":c.st==="back"?"bk":cur&&i===(d.step||0)&&d.stage?"on":""}"><span class="xp-sk">${apKL(c)}${c.added_by?` · ${esc(c.added_by)} 추가`:""}</span><b>${esc(c.by_name||c.name||"")}</b><small>${c.st==="ok"?"✓ "+apDT(c.at):c.st==="back"?"반려 "+apDT(c.at):cur&&i===(d.step||0)&&d.stage?"결재 차례":"대기"}</small>${c.note?`<em class="ap-note">“${esc(c.note)}”</em>`:""}</li>`).join("")}</ol>`}
function apCustomHtml(d,ph){const c=((d.data||{}).custom||{})[ph];if(!c)return "";
  const nm=(k,kn)=>(c[kn]&&c[kn].length?c[kn]:(c[k]||[]).map(apPN));
  return `<p class="ap-custom"><b>규정과 다름</b> 규정: ${esc(nm("def","def_n").join(" → ")||"없음")} → 고친 결재선: ${esc(nm("line","line_n").join(" → ")||"없음")}${(c.removed||[]).length?` · 뺀 사람 ${esc(nm("removed","removed_n").join(", "))}${c.reason?` (사유: ${esc(c.reason)})`:""}`:""}</p>`}
function apLineHtml(d,o){o=o||{};const L=d.line||[],H=(d.data||{}).hist||[],v=(d.data||{}).voucher,mine=apMine(d),Ls=(d.data||{}).lines||{};
  const cc=(d.cc||[]).map((e,i)=>({email:e,name:(d.cc_names||[])[i]||e}));
  const ccRow=mine&&d.status!=="done"&&typeof peopleBox==="function"?`<div class="ap-cc ap-cc2"><b>참조</b><div class="ap-ccbox">${peopleBox("cc:"+d.id,cc,{max:20,title:"참조자",ph:"참조자 이름으로 찾기 — ↑↓ 고르고 Enter"})}<small class="dim">참조자는 보고 코멘트만 남길 수 있어요</small></div></div>`:`<div class="ap-cc"><b>참조</b>${cc.length?cc.map(p=>`<span class="xp-chip">${esc(p.name)}${mine&&d.status!=="done"?`<button type="button" data-ap="cc-del" data-id="${esc(d.id)}" data-e="${esc(p.email)}" aria-label="${esc(p.name)} 빼기">✕</button>`:""}</span>`).join(""):`<span class="dim">없음</span>`}
    ${mine&&d.status!=="done"?`<button type="button" class="btn sm" data-ap="cc-pick" data-id="${esc(d.id)}">🏢 참조자 고르기</button>`:""}<small class="dim">참조자는 보고 코멘트만 남길 수 있어요</small></div>`;
  const blocks=[];["plan","settle","acct","one"].forEach(ph=>{const curPh=d.phase===ph&&["plan","settle","acct"].includes(d.status);const LL=curPh?L:(Ls[ph]||null);if(!LL||!LL.length)return;
    blocks.push(`<div class="ap-lb"><h4>${AP_PH[ph]}${ph==="acct"&&(d.data||{}).acct?` <small class="dim">담당 ${esc(d.data.acct.name||"")}</small>`:""}${curPh?` <small class="ap-now">진행 중</small>`:` <small class="dim">끝남</small>`}</h4>${apStepsHtml(d,LL,curPh)}${apCustomHtml(d,ph)}</div>`)});
  if(apIsExp(d)&&["ready","recv","acct","done"].includes(d.status)){const a=(d.data||{}).acct,vv=(d.data||{}).voucher,V=apVOf(d);
    blocks.push(`<div class="ap-lb"><h4>🧾 전표 처리 (경영지원팀) <small class="${d.status==="done"?"dim":"ap-now"}">${d.status==="ready"?"보내기 전":d.status==="recv"?"접수 대기":d.status==="acct"?"처리 중":"완료"}</small></h4>
      <p class="hint">${d.status==="ready"?(mine?"부서 결재가 끝났어요. 종이 영수증 원본을 챙겨 <b>경영지원팀으로 보내기</b>를 눌러 주세요.":"부서 결재가 끝났어요. 작성자가 경영지원팀으로 보내면 전표 처리가 시작돼요."):d.status==="recv"?`경영지원팀으로 송부됐어요${apAcctTo(d)?` · 배정된 담당 <b>${esc(apAcctTo(d).name||"")}</b>`:""}. 담당자가 접수하면 전표 처리가 시작돼요.`:d.status==="acct"?`담당 ${esc((a||{}).name||"")}${V?" · "+esc(apStat(V)[0]):""}`:`전표 번호 <b>${esc((vv||{}).no||"-")}</b> · ${esc((vv||{}).name||"")} ${apDT((vv||{}).at)}`}${V?` · <a href="#" data-apgo="doc|${esc(V.id)}">전표 문서 열기</a>`:""}</p></div>`)}
  // v4.9.0.2: 계획서 결재가 끝난 뒤(정산 올리기 전)에도 다음 결재선을 보고 바꿀 수 있게 — 끝난 결재선은 위에 그대로
  if(!blocks.length||(mine&&["go","back"].includes(d.status))){const pv=mine&&["draft","go","back"].includes(d.status)?apPv(d):null,pre=pv&&((d.data||{}).pre_line||{})[pv.phase],
      L2=pv?(pre&&pre.emails?pre.emails.map((e,i)=>({email:e,name:(pre.names||[])[i]||e,k:((pv.line||[]).find(c=>c.email===e)||{}).k||"add"})):(pv.line||[]).filter(c=>c.email)):[],
      tail=pv?(pv.line||[]).filter(c=>!c.email):[];
    const chips=pv?`<div class="ap-pre"><span class="ap-pc me"><small>기안</small><b>${esc(d.owner_name||"")}</b></span>${L2.map(c=>`<i aria-hidden="true">→</i><span class="ap-pc"><small>${esc(apKL(c)||"")}</small><b>${esc(c.name||"")}</b></span>`).join("")}
        ${tail.map(c=>`<i aria-hidden="true">→</i><span class="ap-pc dim"><small>${esc(apKL(c)||"")}</small><b>${esc(c.name||AP_K[c.k]||"")}</b></span>`).join("")}${pv.phase==="settle"&&apIsExp(d)?`<i aria-hidden="true">→</i><span class="ap-pc dim"><small>그다음</small><b>경영지원팀 송부 · 전표 처리</b></span>`:""}</div>
      ${pre&&pre.emails?`<p class="ap-custom-t">규정과 다름${pre.reason?" · 사유: "+esc(pre.reason):""}</p>`:""}
      <div class="ap-prebar"><small class="dim">${pv.name?`전결 규정: ${esc(pv.name)} — `:""}올리면 이 결재선으로 가요.</small>${apMine(d)?`<button type="button" class="btn sm" data-ap="line-pre" data-id="${esc(d.id)}">결재선 바꾸기</button>${pre?`<button type="button" class="btn sm ghost" data-ap="line-reset" data-id="${esc(d.id)}">규정대로</button>`:""}`:""}</div>`
      :`<p class="hint">${o.hint||"올리면 전결 규정대로 결재선이 정해져요."}</p>`;
    const inner=`${blocks.length?`${blocks.join("")}<h4 class="ap-nexth">${pv&&pv.phase==="settle"?"다음 결재 — 경비 정산":"다음 결재"}</h4>`:""}${chips}${ccRow}`;
    if(o.foldKey)return `<details class="xp-sec xp-box xp-line xp-fold" data-fold="${esc(o.foldKey)}"${o.foldOpen?" open":""}><summary><h3>결재선</h3><span class="xp-fsum">${esc(L2.map(c=>c.name).join(" → ")||"")}</span></summary>${inner}</details>`;
    return `<section class="xp-sec xp-box xp-line"><h3>결재선</h3>${inner}</section>`}
  return `<section class="xp-sec xp-box xp-line"><h3>결재선 ${d.rule_key&&apRule(d.rule_key)?`<small class="dim">· 전결 규정: ${esc(apRule(d.rule_key).name)}</small>`:""}</h3>
    ${blocks.join("")}
    ${v&&v.no?`<p class="xp-vline">전표 번호 <b>${esc(v.no)}</b> · ${esc(v.name||"")} ${apDT(v.at)}</p>`:""}
    ${ccRow}
    ${H.length?`<details class="xp-hist"><summary>기록 ${H.length}</summary><ul>${H.slice().reverse().map(x=>`<li>${apDT(x.at)} · ${esc(x.name||x.by||"")} · ${{submit:"올림",ok:"승인",back:"반려",recall:"되돌림",recv:"접수",resend:"다시 올림 (경영지원팀으로 바로)",send:"경영지원팀으로 보냄",add:"다음 결재자 추가",docno:"번호 바꿈",del_req:"🗑 삭제 요청",del_cancel:"삭제 요청 취소",del_no:"삭제 요청 반려",del_ok:"🗑 삭제 승인"}[x.act]||x.act}${x.k&&x.act!=="back"?` (${apKL(x)})`:x.k==="acct"?" (경영지원팀 → 실행부서)":""}${x.phase&&AP_PH[x.phase]&&x.phase!=="one"?" · "+AP_PH[x.phase]:""}${x.custom?" · 결재선 고침":""}${x.note?` — ${esc(x.note)}`:""}</li>`).join("")}</ul></details>`:""}</section>`}
// ---------- 코멘트 (문서마다 · 영수증 · 일자 꼬리표 · 지우기 = 취소선) ----------
function apCmtHtml(d,refs){refs=refs||[];const M=apCmtsOf(d.id),me=apEm(),ceo=String(((typeof CO!=="undefined"&&CO&&CO.ceo)||{}).email||"").toLowerCase();
  apMarkSeen(d);
  return `<section class="xp-sec xp-box"><h3>💬 코멘트 <em>${M.filter(m=>!m.del_at).length}</em></h3>
    ${M.length?`<div class="ap-cmts">${M.map(m=>{const mine=String(m.by_email).toLowerCase()===me,isCeo=ceo&&String(m.by_email).toLowerCase()===ceo;return `<div class="ap-cm${mine?" me":""}${m.del_at?" del":""}" id="apc-${esc(m.id)}"><span class="ap-av${isCeo?" ceo":""}" aria-hidden="true">${esc(apNm0(m.by_name))}</span><div class="ap-cb"><div class="ap-ch"><b>${esc(m.by_name||"")}</b>${isCeo?"<span>대표이사 코멘트</span>":""}<span>${apDT(m.created_at)}</span><span class="fl-sp"></span>${mine?(m.del_at?`<button type="button" data-ap="cmt-res" data-c="${esc(m.id)}">되살리기</button>`:`<button type="button" data-ap="cmt-del" data-c="${esc(m.id)}">지우기</button>`):""}</div>
      <div class="ap-ct">${m.ref&&m.ref.label?`<span class="ap-ref">${esc(m.ref.label)}</span>`:""}${esc(m.body||"")}${m.del_at?` <small class="dim">(지움)</small>`:""}</div></div></div>`}).join("")}</div>`:`<p class="hint">결재 전에 묻고 답할 것을 남기세요. 쓴 사람 · 결재선 · 참조자에게 🔔 로 알려요.</p>`}
    <div class="ap-new"><textarea id="apCmt-${esc(d.id)}" rows="1" maxlength="2000" placeholder="코멘트 남기기 — 예: 접대 참석자를 적어 주세요" aria-label="코멘트"></textarea>
      ${refs.length?`<select id="apRef-${esc(d.id)}" aria-label="꼬리표"><option value="">문서 전체</option>${refs.map((r,i)=>`<option value="${i}">${esc(r.label)}</option>`).join("")}</select>`:""}
      <button type="button" class="btn" data-ap="cmt" data-id="${esc(d.id)}">남기기</button></div></section>`}
// 항목(영수증 · 일자) 코멘트: 그 자리에서 펼치는 대화
function apItemThread(d,ref){const M=apCmtsOf(d.id).filter(m=>m.ref&&m.ref.kind===ref.kind&&m.ref.id===ref.id),me=apEm(),key=ref.kind+"-"+ref.id;
  return `<div class="ap-it" data-stop="1">${M.map(m=>{const mine=String(m.by_email).toLowerCase()===me;return `<div class="ap-cm${mine?" me":""}${m.del_at?" del":""}"><span class="ap-av" aria-hidden="true">${esc(apNm0(m.by_name))}</span><div class="ap-cb"><div class="ap-ch"><b>${esc(m.by_name||"")}</b><span>${apDT(m.created_at)}</span><span class="fl-sp"></span>${mine?(m.del_at?`<button type="button" data-ap="cmt-res" data-c="${esc(m.id)}">되살리기</button>`:`<button type="button" data-ap="cmt-del" data-c="${esc(m.id)}">지우기</button>`):""}</div><div class="ap-ct">${esc(m.body||"")}${m.del_at?` <small class="dim">(지움)</small>`:""}</div></div></div>`}).join("")}
    <div class="ap-new"><textarea id="apIt-${esc(d.id)}-${esc(key)}" rows="1" maxlength="2000" placeholder="이 ${ref.kind==="rcpt"?"영수증":"일자"}에 코멘트 — 예: 참석자를 적어 주세요" aria-label="코멘트"></textarea><button type="button" class="btn sm" data-ap="cmt" data-id="${esc(d.id)}" data-rk="${esc(ref.kind)}" data-ri="${esc(ref.id)}" data-rl="${esc(ref.label||"")}">남기기</button></div></div>`}
const apItemN=(d,kind,id)=>apCmtsOf(d.id).filter(m=>!m.del_at&&m.ref&&m.ref.kind===kind&&m.ref.id===id);
function apMarkSeen(d){if(!d)return;const s=apSeen(),me=apEm(),n=apCmtsOf(d.id).filter(m=>!m.del_at&&String(m.by_email).toLowerCase()!==me).length;
  if(n&&(+s["m"+d.id]||0)<n)apSeenSet("m"+d.id,n);if(apIsCc(d)&&!s["cc"+d.id])apSeenSet("cc"+d.id,1);if(apMine(d)&&(d.status==="go"||d.status==="done")&&s["d"+d.id]!==d.status)apSeenSet("d"+d.id,d.status);if(apMine(d)&&["recv","acct"].includes(d.status)&&!s["r"+d.id])apSeenSet("r"+d.id,1)}
// 결재 단추 (지금 내 차례일 때) · 되돌리기
// 🗑 삭제 = 원본 작성자 · 전표 담당 요청 → 대표이사 승인 (v4.16 · SQL 55, 12/30 사용자). 원본 + 전표가 함께 목록에서 빠지고 기록은 번호 대장에 남음
const apDelO=d=>d&&d.type==="voucher"&&(d.data||{}).src&&apDoc(d.data.src)||d;
function apDelCanReq(d){const o=apDelO(d);if(!o||!(XA.me||{}).del||o.del_req||(o.type!=="voucher"&&o.status==="draft"))return false;const v=apVOf(o);return apMine(o)||!!(v&&apMine(v))}
function apDelBtns(d){const o=apDelO(d),r=o&&o.del_req,B=[];if(!o||!(XA.me||{}).del)return B;
  if(r){const v=o.type!=="voucher"&&apVOf(o);
    B.push(`<div class="xp-delnote" role="status"><b>🗑 삭제 요청 중</b> · ${esc(r.name||"")} · ${apDT(r.at)}<br>사유: ${esc(r.reason||"")}<small>대표이사가 승인하면 이 문서${v?"와 전표":""}가 목록 · 결재함에서 빠지고, 기록은 번호 대장에 '삭제됨'으로 남아요.</small></div>`);
    if((XA.me||{}).ceo)B.push(`<button type="button" class="btn ghost" data-ap="delno" data-id="${esc(o.id)}">삭제 반려</button><button type="button" class="btn danger" data-ap="delok" data-id="${esc(o.id)}">🗑 삭제 승인</button>`);
    if(String(r.by||"").toLowerCase()===apEm())B.push(`<button type="button" class="btn ghost" data-ap="delcancel" data-id="${esc(o.id)}">삭제 요청 취소</button>`)}
  else if(apDelCanReq(d))B.push(`<button type="button" class="btn ghost danger sm ap-delbtn" data-ap="delreq" data-id="${esc(o.id)}" title="대표이사가 승인하면 삭제돼요">🗑 삭제 요청</button>`);
  return B}
function apTurnBtns(d){const B=[],cur=(d.line||[])[d.step||0]||{},me=apEm(),aby=apAcctBy(d);
  B.push(...apDelBtns(d));
  if(apMine(d)&&["plan","settle"].includes(d.status)&&!(d.line||[]).some(c=>c.st==="ok"))B.push(`<button type="button" class="btn ghost" data-ap="recall" data-id="${esc(d.id)}">${apIsV(d)?"상신 되돌리기":"올린 것 되돌리기"}</button>`);
  if(apSendMine(d))B.push(`<button type="button" class="btn primary" data-ap="send" data-id="${esc(d.id)}">📤 경영지원팀으로 보내기</button>`);
  if(apRecvMine(d))B.push(`<button type="button" class="btn primary" data-ap="recv" data-id="${esc(d.id)}">전표 처리 접수</button>`);
  if(apIsExp(d)&&d.status==="acct"&&XA.me&&XA.me.acct){const V=apVOf(d);if(V&&!apMine(V)&&["draft","back"].includes(V.status))B.push(`<button type="button" class="btn" data-ap="recv" data-id="${esc(d.id)}">내가 맡기 (지금 ${esc(V.owner_name||"")})</button>`);else if(V)B.push(`<button type="button" class="btn" data-apgo="doc|${esc(V.id)}">🧾 전표 문서 열기</button>`)}
  if(apMyTurn(d)){if(cur.k!=="check")B.push(`<button type="button" class="btn ghost" data-ap="add-next" data-id="${esc(d.id)}" title="내 다음에 결재할 사람을 넣어요">＋ 다음 결재자</button>`);
    B.push(`<button type="button" class="btn primary" data-ap="ok" data-id="${esc(d.id)}">${cur.k==="check"?"확인":cur.k==="ceo"||cur.k==="final"?"대표이사 결재":"승인"}</button><button type="button" class="btn ghost danger" data-ap="back" data-id="${esc(d.id)}">반려</button>`)}
  return B}
// ---------- 결재선 고치기 창 (올리기 · 상신 때) — 규정 결재선에서 시작, 추가 · 바꾸기 · 빼기 · 순서, 규정 결재자를 빼면 사유
function apLineEdit(o){return new Promise(ok=>{const old=$("apLE");if(old)old.remove();
  const def=(o.line||[]).filter(c=>c.email),tail=(o.line||[]).filter(c=>!c.email),defE=def.map(c=>c.email);let L=(o.start||def).map(c=>({email:c.email,name:c.name,k:c.k||((def.find(x=>x.email===c.email)||{}).k)||"add"}));
  const w=document.createElement("div");w.id="apLE";w.className="xp-ov";
  const paint=()=>{const E=L.map(x=>x.email),removed=defE.filter(e=>!E.includes(e)),changed=E.join()!==defE.join();
    w.innerHTML=`<div class="xp-modal" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><header><h3>${esc(o.title)}</h3><button type="button" class="xp-x" data-k="no" aria-label="닫기">✕</button></header><div class="xp-mb">
      ${o.html?`<p>${o.html}</p>`:""}
      <div class="ap-le-h"><b>결재선</b>${changed?`<span class="ap-custom-t">규정과 다름</span>`:`<span class="dim">규정대로</span>`}<span class="fl-sp"></span>${changed?`<button type="button" class="btn sm ghost" data-k="reset">규정대로 되돌리기</button>`:""}</div>
      <ol class="ap-le">${o.me?`<li class="me"><span class="ap-le-n">기안</span><b>${esc(o.me)}</b></li>`:""}${L.map((x,i)=>`<li><span class="ap-le-n">${i+1}</span><b>${esc(x.name)}</b><small class="dim">${defE.includes(x.email)?esc(apKL(x)):"추가"}</small><span class="fl-sp"></span>
        <button type="button" class="xp-x" data-k="up" data-i="${i}" aria-label="위로"${i?"":" disabled"}>↑</button><button type="button" class="xp-x" data-k="dn" data-i="${i}" aria-label="아래로"${i<L.length-1?"":" disabled"}>↓</button><button type="button" class="btn sm ghost" data-k="swap" data-i="${i}">바꾸기</button><button type="button" class="xp-x" data-k="del" data-i="${i}" aria-label="빼기">✕</button></li>`).join("")}
        ${tail.map(c=>`<li class="tail"><span class="ap-le-n">·</span><b>${esc(c.name)}</b><small class="dim">${esc(apKL(c))} — 규정대로 붙음</small></li>`).join("")}${o.after?`<li class="tail"><span class="ap-le-n">·</span><span class="dim">${esc(o.after)}</span></li>`:""}</ol>
      <button type="button" class="btn sm" data-k="add">＋ 결재자 추가</button>
      ${removed.length?`<label class="xp-f" style="margin-top:10px"><span>규정 결재자를 뺀 사유 (${esc(removed.map(e=>(def.find(c=>c.email===e)||{}).name||apPN(e)).join(", "))})</span><textarea id="apLEr" rows="2" placeholder="예: 본부장 출장 중 · 대표이사 직접 결재">${esc(w._r||"")}</textarea></label>`:""}
      ${o.extra||""}<p class="ap-ask-x">결재선을 바꾸면 '규정과 다름'으로 표시되고 결재자 모두에게 보여요.</p></div>
      <footer><span class="fl-sp"></span><button type="button" class="btn ghost" data-k="no">취소</button><button type="button" class="btn primary" data-k="ok">${esc(o.ok||"올리기")}</button></footer></div>`};
  const keepV=()=>{const r=$("apLEr");if(r)w._r=r.value;w._v={};w.querySelectorAll("[data-v]").forEach(i=>w._v[i.dataset.v]=i.value)};
  const restV=()=>{Object.entries(w._v||{}).forEach(([k,v])=>{const i=w.querySelector(`[data-v="${k}"]`);if(i)i.value=v})};
  const done=v=>{w.remove();document.removeEventListener("keydown",key,true);ok(v)};const key=e=>{if(e.key==="Escape"){e.stopPropagation();e.preventDefault();done(null)}};
  w.addEventListener("click",async e=>{const b=e.target.closest("[data-k]");if(e.target===w){done(null);return}if(!b)return;const k=b.dataset.k,i=+b.dataset.i;keepV();
    if(k==="no"){done(null);return}
    if(k==="up"&&i>0){[L[i-1],L[i]]=[L[i],L[i-1]]}if(k==="dn"&&i<L.length-1){[L[i+1],L[i]]=[L[i],L[i+1]]}if(k==="del")L.splice(i,1);
    if(k==="reset"){L=def.map(c=>({email:c.email,name:c.name,k:c.k}));w._r=""}
    if(k==="add"||k==="swap"){const r=await F("orgPick",{max:1,have:[],title:k==="add"?"결재자 추가":"결재자 바꾸기"});const p=r&&r[0];if(p){const e2=String(p.email).toLowerCase();
      if(e2===String(o.self||"").toLowerCase())toast("본인은 결재선에 넣을 수 없어요");else if(L.some(x=>x.email===e2))toast("이미 결재선에 있어요");else{const it={email:e2,name:p.name,k:"add"};if(k==="add")L.push(it);else L[i]=it}}}
    if(k==="ok"){const E=L.map(x=>x.email),removed=defE.filter(x=>!E.includes(x)),reason=(w._r||"").trim();if(!E.length&&!o.allowEmpty){toast("결재자를 한 명 이상 넣어 주세요");return}
      if(removed.length&&!reason){toast("규정 결재자를 뺀 사유를 적어 주세요");paint();restV();const r=$("apLEr");if(r)r.focus();return}
      done({emails:E.join()===defE.join()?null:E,names:L.map(x=>x.name),reason,v:w._v||{}});return}
    paint();restV()});
  document.addEventListener("keydown",key,true);paint();document.body.appendChild(w)})}
// 올리기 공통: 규정 결재선 미리 보기 → 고치기 창 → 올리기
async function apSubmitFlow(d,o){o=o||{};let pv;try{pv=await api.apprPreview(d.id,"submit")}catch(e){toast(errText(e));return false}
  if(pv.skip){if(!await apAsk({title:"경영지원팀으로 다시 올리기",html:`금액 · 영수증이 그대로라 실행부서 결재 없이 <b>경영지원팀으로 바로</b> 올라가요.`,ok:"올리기"}))return false;return apRun(()=>api.apprSubmit(d.id),"경영지원팀으로 다시 올렸어요")}
  const pre=((d.data||{}).pre_line||{})[pv.phase],names=pre&&pre.emails?pre.names||pre.emails:(pv.line||[]).filter(c=>c.email).map(c=>c.name);
  const tail=(pv.line||[]).filter(c=>!c.email).map(c=>c.name||AP_K[c.k]);
  if(!await apAsk({title:o.title||"결재 올리기",html:`${o.html?o.html+"<br><br>":""}결재선: <b>${esc([(st.me||{}).name||"",...names,...tail].join(" → "))}</b>${pv.phase==="settle"&&apIsExp(d)?" → 경영지원팀 송부":""}${pre&&pre.emails?`<br><small class="dim">규정과 다름${pre.reason?" · "+esc(pre.reason):""}</small>`:""}<br><small class="dim">바꾸려면 취소하고 결재선 칸의 [결재선 바꾸기]를 눌러 주세요.</small>`,ok:"올리기"}))return false;
  return apRun(()=>api.apprSubmit(d.id,pre&&pre.emails?pre.emails:null,pre&&pre.reason||""),"결재를 올렸어요",[d.id])}
// 쓰는 중 결재선 미리 보기 (실제 사람) — 문서가 바뀌면 다시 받음
const AP_PV={};
function apPv(d){const sig=[d.status,d.phase,d.cat,d.amount,(d.data||{}).budget,typeof xvRcOf==="function"&&apIsExp(d)?xvRcOf(d.id).length:0].join("|"),c=AP_PV[d.id];
  if(c&&c.sig===sig)return c.v;if(!c||c.sig!==sig){AP_PV[d.id]={sig,v:c?c.v:null};api.apprPreview(d.id,"peek").then(v=>{AP_PV[d.id]={sig,v};apRepaint()}).catch(()=>{})}
  return c?c.v:null}
function apRepaint(){if(document.documentElement.classList.contains("exp-on")&&typeof window.expPageRefresh==="function")window.expPageRefresh();else if(typeof apRender==="function"&&document.documentElement.classList.contains("appr-on")&&!document.activeElement.closest("#apprPage input,#apprPage textarea,#apprPage select"))apRender()}
async function apSaveData(d){try{const row=await api.apprSave({id:d.id,type:d.type,cat:d.cat||"",title:d.title,proj_name:d.proj_name||"",proj_code:d.proj_code||"",amount:d.amount,data:d.data});apPut(row);if(typeof xvPut==="function")xvPut("docs",row)}catch(e){toast(errText(e))}}
// ---------- 결재 창 (브라우저 confirm 대신, 어느 화면 위에서나) ----------
function apAsk(o){return new Promise(ok=>{const old=$("apAsk");if(old)old.remove();
  const w=document.createElement("div");w.id="apAsk";w.className="xp-ov";
  w.innerHTML=`<div class="xp-modal xp-ask" role="alertdialog" aria-modal="true" aria-label="${esc(o.title)}"><header><h3>${esc(o.title)}</h3></header><div class="xp-mb"><p>${o.html||esc(o.text||"")}</p>${o.extra||""}${o.input?`<textarea id="apAskIn" rows="3" maxlength="500" placeholder="${esc(o.ph||"")}"></textarea>${o.note?`<p class="ap-ask-x">${esc(o.note)}</p>`:""}`:""}</div>
    <footer><span class="fl-sp"></span><button type="button" class="btn ghost" data-k="no">취소</button><button type="button" class="btn ${o.danger?"danger":"primary"}" data-k="ok">${esc(o.ok||"확인")}</button></footer></div>`;
  const done=v=>{w.remove();document.removeEventListener("keydown",key,true);ok(v)};
  const key=e=>{if(e.key==="Escape"){e.stopPropagation();e.preventDefault();done(null)}};
  w.addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(e.target===w){done(null);return}if(!b)return;
    if(b.dataset.k==="no"){done(null);return}
    const text=(($("apAskIn")||{}).value||"").trim();if(o.need&&!text){toast(o.need);$("apAskIn").focus();return}
    const v={};w.querySelectorAll("[data-v]").forEach(i=>v[i.dataset.v]=String(i.value||"").trim());done(o.input||o.extra?{text,v}:true)});
  document.addEventListener("keydown",key,true);document.body.appendChild(w);
  setTimeout(()=>{const t=w.querySelector("[data-v]")||$("apAskIn")||w.querySelector(".btn.primary,.btn.danger");if(t)t.focus()},40)})}
// 🔔 푸시: 결재 동작 전후를 비교해서 다음 사람에게 (v4.14.0) — 차례 · 반려 · 완료 · 경영지원팀 송부
const apPkTurn=d=>{if(!d||!["plan","settle","acct"].includes(d.status))return "";const c=(d.line||[])[d.step||0];return c?(c.k==="check"?"@acct":String(c.email||"").toLowerCase()):""};
const apPkSnap=ids=>{const o={};(ids||[]).forEach(id=>{const d=apDoc(id);o[id]=d?{st:d.status,t:apPkTurn(d)}:null});return o};
const apPkAcct=()=>{const a=((XA.conf||{}).depts||{}).acct;return Array.isArray(a)&&a.length?a:(st.teams||[]).filter(t=>/경영지원/.test(t.name||"")).map(t=>t.id)};
function apPkSend(B){try{Object.keys(B||{}).forEach(id=>{const b=B[id],a=apDoc(id);if(!a)return;const t=apPkTurn(a),k=apKind(a),who=`${a.owner_name||""} · ${a.title||k}`,go="appr:"+id,own=a.owner_email;
    if(t&&t!==(b&&b.t)){if(t==="@acct")F("wkPush",[],"acct","🧾 확인할 결재 — "+k,who,go,{teams:apPkAcct()});else F("wkPush",t,"appr_turn","✍ 결재 차례 — "+k,who,go)}
    if(b&&b.st===a.status)return;
    if(a.status==="back")F("wkPush",own,"appr_back","↩ 반려 · 돌려받음 — "+k,a.title||k,go);
    else if(a.status==="ready")F("wkPush",own,"appr_turn","부서 결재가 끝났어요 — 경영지원팀으로 보내 주세요",a.title||k,go);
    else if(a.status==="recv"){const to=apAcctTo(a);F("wkPush",to&&to.email?to.email:[],"acct","🧾 경영지원팀으로 온 경비 — "+k,who,go,to&&to.email?{}:{teams:apPkAcct()})}
    else if(a.status==="go"||a.status==="done"){if(a.type==="voucher"){const o=((a.data||{}).src&&apDoc((a.data||{}).src))||(XA.docs||[]).find(x=>((x.data||{}).voucher_id===id)||((x.data||{}).voucher||{}).doc===id);if(o)F("wkPush",o.owner_email,"appr_done","✅ 전표 처리 완료 — "+apKind(o),o.title||"","appr:"+o.id)}
      else F("wkPush",own,"appr_done",(a.status==="go"?"✅ 계획서 승인 — ":"✅ 결재 완료 — ")+k,a.title||k,go)}
  })}catch(_){}}
function apDelRow(d,ed){const i=d.del_info||{},tip=`삭제 — 요청 ${i.name||""} · 사유: ${i.reason||""} · 승인 ${i.ok_name||""} ${apD(d.del_at)}${i.note?" · "+i.note:""}`;
  return `<tr class="ap-deleted" title="${esc(tip)}"><td class="m b">${esc(d.docno)}</td><td>${esc(apKind(d))}</td><td>${esc(teamName(d.team_id)||"")}</td><td class="w"><s>${esc(d.title||"")}</s><small class="ap-delwhy">사유: ${esc(i.reason||"")} · 승인 ${esc(i.ok_name||"")} ${esc(apD(d.del_at))}</small></td><td>${esc(d.owner_name||"")}</td><td class="m">${esc(apD(d.submitted_at))}</td><td><span class="ap-delpill">🗑 삭제됨</span></td>${ed?"<td></td>":""}</tr>`}
function apDelGone(id){const gone=x=>x&&(x===id||!apDoc(x));if(AV.doc&&gone(AV.doc)){AV.doc=null;if(AV.open)apRender()}if(typeof XV!=="undefined"&&XV&&XV.doc&&gone(XV.doc)){XV.doc=null;if(typeof window.expPageRender==="function")window.expPageRender()}}
async function apRun(fn,msg,ids){if(AV.busy)return false;AV.busy=true;let okk=true;const B=ids?apPkSnap(ids):null;try{await fn();if(msg)toast(msg)}catch(e){okk=false;toast(errText(e))}finally{AV.busy=false}await apprLoad(true);if(okk&&B)apPkSend(B);if(typeof window.expPageRender==="function")window.expPageRender();if(AV.open)apRender();return okk}
// ---------- 공통 동작 (data-ap) ----------
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-ap]");if(!b)return;const a=b.dataset.ap,d=b.dataset.id&&apDoc(b.dataset.id);
  if(a==="delreq"&&d){const v=d.type!=="voucher"&&apVOf(d);
    const r=await apAsk({title:"삭제 요청",html:`<b>${esc(d.title||apKind(d))}</b>${d.docno?` · ${esc(d.docno)}`:""}<br>대표이사가 승인하면 이 문서${v?"와 전표":""}가 목록 · 결재함 · 분석에서 빠져요. 기록은 번호 대장에 남아요.`,input:1,need:"삭제 사유를 적어 주세요.",ph:"예: 테스트로 올린 문서 · 같은 건을 두 번 올림",ok:"삭제 요청",danger:1});if(!r)return;
    if(await apRun(()=>api.apprDelReq(d.id,r.text),"🗑 대표이사에게 삭제 승인을 요청했어요")){const ce=(typeof CO!=="undefined"&&CO&&CO.ceo&&CO.ceo.email)||"";if(ce)F("wkPush",ce,"appr_turn","🗑 삭제 승인 요청 — "+apKind(d),`${st.me.name} · ${d.title||""} — ${r.text}`,"appr:"+d.id)}return}
  if(a==="delcancel"&&d){await apRun(()=>api.apprDelCancel(d.id),"삭제 요청을 취소했어요");return}
  if(a==="delok"&&d){const q=d.del_req||{},v=d.type!=="voucher"&&apVOf(d);
    const r=await apAsk({title:"삭제 승인",html:`<b>${esc(d.title||apKind(d))}</b>${d.docno?` · ${esc(d.docno)}`:""}<br>요청 ${esc(q.name||"")} · 사유: ${esc(q.reason||"")}<br>승인하면 이 문서${v?"와 전표":""}가 목록 · 결재함 · 분석에서 빠지고 되돌릴 수 없어요. 기록은 번호 대장에 남아요.`,input:1,ph:"한마디 (선택)",ok:"삭제 승인",danger:1});if(!r)return;
    const by=q.by;if(await apRun(()=>api.apprDelDecide(d.id,true,r.text),"🗑 삭제했어요 — 기록은 번호 대장에 남아요")){if(by)F("wkPush",by,"appr_done","🗑 삭제 승인 — "+apKind(d),d.title||"","appr");apDelGone(d.id)}return}
  if(a==="delno"&&d){const q=d.del_req||{};const r=await apAsk({title:"삭제 요청 반려",html:`<b>${esc(d.title||apKind(d))}</b><br>요청 ${esc(q.name||"")} · 사유: ${esc(q.reason||"")}`,input:1,need:"반려 사유를 적어 주세요.",ph:"예: 반려 · 회수로 처리해 주세요",ok:"반려"});if(!r)return;
    const by=q.by;if(await apRun(()=>api.apprDelDecide(d.id,false,r.text),"삭제 요청을 반려했어요")&&by)F("wkPush",by,"appr_back","↩ 삭제 요청 반려 — "+apKind(d),`${d.title||""} — ${r.text}`,"appr:"+d.id);return}
  if(a==="ok"&&d){const cur=d.line[d.step]||{},chk=cur.k==="check",big=cur.k==="ceo"||cur.k==="final",hk=AP_HOOK[d.type]||{};
    const r=await apAsk({title:chk?(apIsExp(d)?"확인 · 전표 처리":"확인"):big?"대표이사 결재":"승인",html:`${esc(d.owner_name)} · ${esc(apKind(d))}<br><b>${esc(d.title||"")}</b> · ${apWon(d.amount)}${hk.okHtml?hk.okHtml(d):""}`,
      extra:"",
      input:1,ph:"한마디 (선택) — 예: 다녀오세요 / 단가 한 번 더 확인 바랍니다",note:"적은 말은 결재선에 남고 쓴 사람에게 보여요.",ok:chk?"처리":big?"결재":"승인"});
    if(!r)return;apRun(()=>api.apprDecide(d.id,true,r.text,{}),big?"결재했어요":chk?"처리했어요":"승인했어요",[d.id]);return}
  if(a==="add-next"&&d){const r=await F("orgPick",{max:1,have:[],title:"다음 결재자 추가"});const p=r&&r[0];if(!p)return;
    if(!await apAsk({title:"다음 결재자 추가",html:`내 다음에 <b>${esc(p.name)}</b>님이 결재하도록 넣을까요?<br><small class="dim">결재선에 '추가'로 표시되고 기록에 남아요.</small>`,ok:"추가"}))return;
    apRun(()=>api.apprAddNext(d.id,p.email),"다음 결재자를 넣었어요",[d.id]);return}
  if(a==="send"&&d){if(!await apAsk({title:"경영지원팀으로 보내기",text:"부서 결재가 끝난 정산을 경영지원팀으로 보내요. 종이 영수증 원본도 경영지원팀에 내 주세요.",ok:"보내기"}))return;
    await apRun(()=>api.apprSend(d.id),"경영지원팀으로 보냈어요",[d.id]);return}
  if(a==="recv"&&d){const V=apVOf(d);if(V&&!await apAsk({title:"내가 맡기",text:`지금 ${V.owner_name}님이 전표를 작성 중이에요. 내가 맡을까요?`,ok:"내가 맡기"}))return;
    let v=null;const ok2=await apRun(async()=>{v=await api.apprRecv(d.id)},V?"전표를 맡았어요":"접수했어요 — 전표 문서에서 검토하고 결재를 올리세요");if(ok2&&v)F("expOpen","doc",v.id);return}
  if(a==="return"&&d){const r=await apAsk({title:"부서로 돌려보내기",text:"쓴 사람에게 돌려보내요. 금액 · 영수증을 고치지 않고 설명만 보태 다시 올리면 바로 경영지원팀으로 와요.",input:1,need:"돌려보내는 사유를 적어 주세요",ph:"예: 접대비 참석자 · 종이 영수증 원본 확인 필요",ok:"돌려보내기",danger:1});if(!r)return;
    const ok3=await apRun(()=>api.apprReturn(d.id,r.text),"돌려보냈어요",[d.id]);if(ok3&&typeof window.expGoAcct==="function")window.expGoAcct();return}

  if(a==="back"&&d){const r=await apAsk({title:"반려",text:"반려 사유를 적어 주세요. 쓴 사람에게 그대로 보여요.",input:1,need:"반려 사유를 적어 주세요",ph:"예: 접대비 참석자를 적어 주세요",ok:"반려",danger:1});if(!r)return;
    apRun(()=>api.apprDecide(d.id,false,r.text),"반려했어요",[d.id]);return}
  if(a==="docno"&&d){if(!(XA.me||{}).num)return;const r=await apAsk({title:"문서 번호 고치기",html:`지금 번호 <b>${esc(d.docno||"(없음)")}</b><br><small class="dim">겹치는 번호는 저장되지 않아요. 고친 기록이 문서에 남아요.</small>`,input:1,ph:d.docno||"예: 2612-영업-출장-007",ok:"바꾸기"});
    if(!r||!String(r.text||"").trim())return;let row=null;const ok=await apRun(async()=>{row=await api.apprSetDocno(d.id,String(r.text).trim())},"번호를 바꿨어요");if(ok&&row){apPut(row);if(typeof xvPut==="function")xvPut("docs",row);apRepaint()}return}
  if(a==="line-pre"&&d){const pv=apPv(d);if(!pv){toast("결재선을 불러오는 중이에요");return}const pre=((d.data||{}).pre_line||{})[pv.phase];
    const r=await apLineEdit({title:"결재선 바꾸기",html:pv.name?`<small class="dim">전결 규정: ${esc(pv.name)}</small>`:"",line:pv.line,start:pre&&pre.emails?pre.emails.map((e,i)=>({email:e,name:(pre.names||[])[i]||e})):null,me:(st.me||{}).name,self:apEm(),
      after:pv.phase==="settle"&&apIsExp(d)?"이 결재가 끝나면 경영지원팀으로 송부돼요 (전표 처리)":"",ok:"이 결재선으로",allowEmpty:true});if(!r)return;
    const P=Object.assign({},(d.data||{}).pre_line||{});if(r.emails&&r.emails.length)P[pv.phase]={emails:r.emails,names:r.names||r.emails,reason:r.reason||""};else delete P[pv.phase];
    d.data=Object.assign({},d.data,{pre_line:P});await apSaveData(d);apRepaint();toast(r.emails?"결재선을 바꿨어요 — 올릴 때 이대로 가요":"규정대로 가요");return}
  if(a==="line-reset"&&d){const pv=apPv(d);const P=Object.assign({},(d.data||{}).pre_line||{});if(pv)delete P[pv.phase];d.data=Object.assign({},d.data,{pre_line:P});await apSaveData(d);apRepaint();toast("규정대로 가요");return}
  if(a==="recall"&&d){if(!await apAsk({title:apIsV(d)?"상신 되돌리기":"올린 것 되돌리기",text:"아직 아무도 결재하지 않았어요. 되돌려서 고칠까요?",ok:"되돌리기"}))return;apRun(()=>api.apprRecall(d.id),"되돌렸어요");return}
  if(a==="cc-pick"&&d){const have=(d.cc||[]).map((e2,i)=>({email:e2,name:(d.cc_names||[])[i]||e2}));const r=await F("orgPick",{max:20,have,title:"참조자"});if(!r)return;
    apRun(()=>api.apprSetCc(d.id,r.map(p=>p.email)),"참조자를 정했어요");return}
  if(a==="cc-del"&&d){apRun(()=>api.apprSetCc(d.id,(d.cc||[]).filter(x=>x!==b.dataset.e)),"참조에서 뺐어요");return}
  if(a==="cmt"&&d){const it=b.dataset.rk?{kind:b.dataset.rk,id:b.dataset.ri,label:b.dataset.rl}:null,t=$(it?`apIt-${d.id}-${it.kind}-${it.id}`:"apCmt-"+d.id),body=String((t||{}).value||"").trim();if(!body){toast("코멘트를 적어 주세요");if(t)t.focus();return}
    const sel=$("apRef-"+d.id),refs=(window.apRefsFor&&window.apRefsFor(d))||[],ref=it||(sel&&sel.value!==""?refs[+sel.value]:null);
    const pk=[d.owner_email].concat(apCmtsOf(d.id).map(m=>m.by_email),apPkTurn(d)&&apPkTurn(d)!=="@acct"?[apPkTurn(d)]:[]);
    apRun(async()=>{await api.apprCmtAdd({id:apId("c"),doc_id:d.id,body,ref:ref||null});F("wkPush",pk,"cmt","💬 "+(st.me.name||"")+" — "+(d.title||apKind(d)),body,"appr:"+d.id)},"코멘트를 남겼어요");return}
  if(a==="cmt-del"){if(!await apAsk({title:"코멘트 지우기",text:"지운 코멘트는 줄이 그어진 채로 남고, 되살릴 수 있어요.",ok:"지우기",danger:1}))return;apRun(()=>api.apprCmtDel(b.dataset.c,false),"지웠어요");return}
  if(a==="cmt-res"){apRun(()=>api.apprCmtDel(b.dataset.c,true),"되살렸어요");return}});
// ---------- ✍ 결재 화면 ----------
async function openApprPage(tab,id){if(!st.me)return;AV.open=true;AV.flash="";
  if(tab==="doc"&&id)AV.doc=id;else{AV.doc=null;if(tab&&tab!=="doc")AV.tab=tab}
  let pg=$("apprPage");if(!pg){pg=document.createElement("section");pg.id="apprPage";pg.setAttribute("aria-label","결재");document.body.appendChild(pg);
    pg.addEventListener("click",avClick);pg.addEventListener("input",avInput);pg.addEventListener("change",avChange);
    pg.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches("[data-av][tabindex]")){e.preventDefault();e.target.click()}})}
  if(typeof closeExpPage==="function"&&document.documentElement.classList.contains("exp-on"))closeExpPage();
  pg.hidden=false;document.documentElement.classList.add("appr-on");pg.scrollTop=0;
  if(!XA.docs)pg.innerHTML=`<div class="xp-wrap"><div class="mp-empty">불러오는 중…</div></div>`;
  await apprLoad(true);if(AV.doc&&!apDoc(AV.doc)){AV.doc=null;toast("볼 수 없는 문서예요")}
  {const dd=AV.doc&&apDoc(AV.doc),m=dd&&apModOf(dd.type);if(m&&m.open){AV.doc=null;closeApprPage();m.open("doc",dd.id);return}}
  apRender()}
function closeApprPage(){AV.open=false;const pg=$("apprPage");if(pg)pg.hidden=true;document.documentElement.classList.remove("appr-on");F("apprPaint",true)}
window.openApprPage=openApprPage;window.closeApprPage=closeApprPage;
window.apprPageRefresh=()=>{if(AV.open&&!AV.saving&&!$("apAsk")&&!document.activeElement.closest("#apprPage input,#apprPage textarea,#apprPage select"))apRender()};
document.addEventListener("keydown",e=>{if(e.key!=="Escape"||!AV.open||$("apAsk"))return;if(document.querySelector(".sc-pop"))return;e.stopPropagation();if(AV.doc){AV.doc=null;apRender();return}closeApprPage()},true);
// ✍ 결재 · 💳 출장 · 경비 공통 탭 한 줄 — 어느 화면에서든 늘 보이고 바로 넘어감 (12/21 사용자)
// 탭 줄 (v4.12 · 12/22 사용자): ✍ 결재 = 모든 결재가 꽂히는 틀 (할 일 · 내 문서 · 참조 · 결재한 문서 · 규정) │ 💳 하부 모듈 화면. 회계는 🧾 회계 화면으로 따로
const apAcctWork=d=>apRecvMine(d)||apVDraft(d);   // 회계 일(접수 · 전표 작성)은 🧾 회계에서
function apMyTodo(){const D=XA.docs||[],L=apTodo().filter(d=>!apAcctWork(d));if(typeof xvRepDue==="function"&&typeof xvDocs==="function")xvDocs().filter(d=>apMine(d)&&xvRepDue(d)&&!L.includes(d)).forEach(d=>L.push(d));return L}
const apAcctSee=()=>{const M=XA.me||{};return !!(M.acct||M.ceo||M.conf)};
const apAnaOnly=()=>{const M=XA.me||{};return !!(M.boss&&!M.acct&&!M.ceo)};   // 상위 조직장: 회계 화면 없이 경비 분석만 (결재 탭 줄)
function apNavHtml(where){const D=XA.docs||[],M=XA.me||{},cur=where==="exp"?"exp:"+((typeof XV!=="undefined"&&XV.tab)||"trip"):"appr:"+AV.tab;
  const A=[["todo","할 일",apMyTodo().length],["mine","내 문서",D.filter(d=>apMine(d)&&d.status==="back").length],["cc","참조",D.filter(d=>apIsCc(d)&&d.status!=="draft"&&!apSeen()["cc"+d.id]).length],["past","결재한 문서",0],["rules","규정",0]];
  const n=typeof xvCounts==="function"&&typeof XV!=="undefined"?xvCounts():{};
  const E=apModOn("exp")?[["trip","✈ 출장 · 외근",n.trip],["settle","경비 정산",n.settle]].concat(apAnaOnly()?[["ana","📊 경비 분석",0]]:[]):[];
  const ac=D.filter(apAcctWork).length;
  const btn=(g,[k,l,c])=>`<button type="button" role="tab" aria-selected="${cur===g+":"+k}" class="${cur===g+":"+k?"on":""}" data-apnav="${g}|${k}">${l}${c?`<em>${c}</em>`:""}</button>`;
  return `<nav class="xp-tabs xp-ftabs ap-nav" role="tablist"><span class="ap-ng">✍ 결재</span>${A.map(x=>btn("appr",x)).join("")}${E.length?`<span class="xp-tsep" aria-hidden="true"></span><span class="ap-ng">💳</span>${E.map(x=>btn("exp",x)).join("")}`:""}<span class="fl-sp"></span>${apModOn("exp")&&apAcctSee()?`<button type="button" class="ap-jump" data-apnav="acct|${M.acct||M.ceo?"acct":"conf"}">🧾 회계${ac?`<em>${ac}</em>`:""}</button>`:""}</nav>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-apnav]");if(!b)return;e.preventDefault();const [g,k]=b.dataset.apnav.split("|"),H=document.documentElement.classList;
  let G=g,K=k;if(G==="exp"&&(K==="todo"||K==="ing")){G="appr";K=K==="todo"?"todo":"mine"}
  if(G==="appr"){if(H.contains("exp-on")&&typeof closeExpPage==="function")closeExpPage();if(H.contains("appr-on")&&!$("apprPage").hidden){AV.tab=K;AV.doc=null;AV.sel={};AV.flash="";apRender();return}openApprPage(K)}
  else{if(H.contains("exp-on")&&typeof XV!=="undefined"&&XV.open){XV.tab=K;XV.doc=null;XV.sel={};XV.flash="";xvRender();return}if(H.contains("appr-on"))closeApprPage();F("expOpen",K)}});
const AP_TABN={todo:"할 일",cc:"참조",mine:"내 문서",past:"결재한 문서",rules:"규정"};
function apHeadL(){const d=AV.doc&&apDoc(AV.doc);return wkHead({home:'data-av="close"',ico:"✍",name:"결재",nameAt:'data-apnav="appr|todo"',
  path:[[AP_TABN[AV.tab]||"",d?`data-apnav="appr|${AV.tab}"`:""],d?[d.docno||d.title||"문서"]:null]})}
function apRender(){const pg=$("apprPage");if(!pg)return;if(typeof xvCounts!=="function"&&apModOn("exp")&&!AV.expLoad){AV.expLoad=1;wkPart("exp").then(()=>{if(AV.open)apRender()}).catch(()=>{})}
  const head=`<div class="mp-top"><div class="mp-bar">${apHeadL()}<span class="fl-sp"></span></div><div class="xp-tabrow">${apNavHtml("appr")}</div></div>`;
  if(XA.off){pg.innerHTML=head+`<div class="xp-wrap"><div class="mp-empty">결재가 아직 준비되지 않았어요. 운영 관리자에게 알려 주세요. (서버에 42-approval.sql)</div></div>`;return}
  let body="";try{body=AV.doc?apDocHtml(apDoc(AV.doc)):AV.tab==="rules"?apNumHtml()+apRulesHtml()+apTripRuleHtml():(AV.tab==="cc"?apRowHead()+apCcHtml():AV.tab==="mine"?apMineHtml():AV.tab==="past"?apRowHead()+apPastHtml():apTodoHtml())}catch(e){console.error(e);body=`<div class="mp-empty">화면을 그리지 못했어요 (${esc(e.message)})</div>`}
  pg.innerHTML=head+`<div class="xp-wrap">${AV.flash?`<div class="fl-flash">${AV.flash}</div>`:""}${body}</div>`}
/* 목록 한 줄 (v4.9, 12/21 사용자: "목록도 너무 하찮아") — 결재 · 출장 · 경비 목록이 모두 이 모양
   [구분 · 번호] [제목 / 방문처 · 사업] [기간 · 날짜] [쓴 사람] [금액] [작은 진행 띠 · 지금 단계] [상태 · 할 일] */
function apRow(o){return `<article class="xr" ${o.attrs} tabindex="0">${o.pick||""}
    <div class="xr-k"><span class="xp-kind">${esc(o.kind)}</span>${o.no?`<span class="xr-no">${esc(o.no)}</span>`:`<span class="xr-no dim">번호 전</span>`}</div>
    <div class="xr-t"><b>${esc(o.title)}</b>${o.sub?`<span>${o.sub}</span>`:""}</div>
    <div class="xr-d">${o.per||""}</div>
    <div class="xr-w">${o.who||""}</div>
    <div class="xr-a">${o.amt!=null?`<b>${o.amt}</b>${o.amtLbl?`<small>${esc(o.amtLbl)}</small>`:""}`:""}</div>
    <div class="xr-m">${o.mini||""}</div>
    <div class="xr-s"><span class="xp-st ${o.st[1]}">${esc(o.st[0])}</span>${o.cta?`<span class="xr-cta">${esc(o.cta)} →</span>`:""}</div></article>`}
function apRowHead(){return `<div class="xr xr-h" aria-hidden="true"><div class="xr-k">구분 · 번호</div><div class="xr-t">제목</div><div class="xr-d">기간 · 날짜</div><div class="xr-w">쓴 사람</div><div class="xr-a">금액</div><div class="xr-m">진행</div><div class="xr-s">상태</div></div>`}
// 작은 진행 띠: 결재선 칸마다 점 (끝난 칸 · 지금 칸 · 남은 칸) + 지금 누구 차례
function apMini(d){if(apIsExp(d)&&typeof xvMiniHtml==="function")return xvMiniHtml(d);
  const L=(d.line||[]),cur=d.status==="done"?L.length:["plan","settle","one"].includes(d.stage)||["plan","settle"].includes(d.status)?(d.step||0):-1;
  const now=d.status==="draft"?"작성 중":d.status==="back"?"반려 · 고치기":d.status==="done"?"완료":(L[d.step||0]||{}).name?((L[d.step||0]||{}).name+" 차례"):"";
  return `<span class="xr-dots">${(L.length?L:[{}]).map((x,i)=>`<i class="${d.status==="done"||i<cur?"ok":i===cur?"on":""}" title="${esc(x.name||"")}"></i>`).join("")}</span><small>${esc(now)}</small>`}
function apCard(d,o){o=o||{};const [sl,sc]=apStat(d),nc=apCmtsOf(d.id).filter(m=>!m.del_at).length;
  return apRow({attrs:`data-av="doc" data-id="${esc(d.id)}"`,pick:o.pick?`<label class="xp-pick" data-stop="1"><input type="checkbox" data-avsel="${esc(d.id)}"${AV.sel[d.id]?" checked":""} aria-label="고르기"></label>`:"",
    kind:apKind(d),no:d.docno,title:d.title||"(제목 없음)",sub:[d.proj_name?esc(d.proj_name):"",nc?`💬 ${nc}`:"",(d.cc||[]).length?`참조 ${(d.cc||[]).length}`:""].filter(Boolean).join(" · "),
    per:d.submitted_at?`<span>${apD(d.submitted_at)}</span><small>올림</small>`:`<small>작성 중</small>`,who:`<span>${esc(d.owner_name||"")}</span><small>${esc(d.team_id?teamName(d.team_id):"")}</small>`,
    amt:+d.amount?apWon(d.amount):"",mini:apMini(d),st:[sl,sc],cta:o.cta})}
function apNewBtns(){const M=XA.me||{},mods=apModsOn();if(!mods.length)return "";
  if(!M.write)return `<p class="hint">대표이사가 정한 사용 조직만 새 문서를 쓸 수 있어요. 결재 · 참조는 그대로 돼요.</p>`;
  const N=[];mods.forEach(m=>(m.news||[]).forEach(([k,l,sub])=>N.push({m,k,l,sub})));
  return `<div class="xp-acts">${N.map((x,i)=>`<button type="button" class="xp-big${i===0?" pri":""}" data-av="new" data-m="${esc(x.m.key)}" data-k="${esc(x.k)}"><span class="ap-bico" aria-hidden="true">${x.m.ico}</span><span><b>${esc(x.l)}</b><small>${esc(x.sub||"")}</small></span></button>`).join("")}</div>`}
function apTodoHtml(){const D=XA.docs||[],turn=D.filter(apMyTurn),big=turn.filter(d=>["ceo","final"].includes((d.line[d.step]||{}).k)),chk=turn.filter(d=>(d.line[d.step]||{}).k==="check");
  const L=apMyTodo().filter(d=>!big.includes(d)&&!chk.includes(d)),why=d=>apDelWait(d)?"🗑 삭제 승인 요청":typeof xvTodoWhy==="function"&&apIsExp(d)?xvTodoWhy(d):apMyTurn(d)?"결재할 차례":d.status==="back"?"반려 · 고쳐서 다시":"";
  const sel=big.filter(d=>AV.sel[d.id]),sum=sel.reduce((a,d)=>a+(+d.amount||0),0),ac=D.filter(apAcctWork).length;
  return `${apNewBtns()}
    ${big.length?`<section class="xp-sec"><h3>대표이사 결재 <em>${big.length}</em></h3><p class="hint">전결권자 결재가 끝난 문서 · 전표예요. 골라서 한 번에 결재할 수 있어요.</p>
      <div class="xp-bulk"><label class="coev"><input type="checkbox" data-av="selall"${sel.length===big.length?" checked":""}> 모두 고르기</label><span class="dim">${sel.length?`${sel.length}건 · ${apWon(sum)}`:"고른 문서 없음"}</span><button type="button" class="btn primary" data-av="bulk"${sel.length?"":" disabled"}>고른 ${sel.length}건 결재</button></div>
      ${apRowHead()}${big.map(d=>apCard(d,{pick:1})).join("")}</section>`:""}
    <section class="xp-sec"><h3>내가 할 일 <em>${L.length}</em></h3><p class="hint">결재할 차례 · 반려된 내 문서 · 보고서 쓸 차례 · 정산할 출장 · 경영지원팀으로 보낼 것을 한곳에 모았어요.</p>${L.length?apRowHead()+L.map(d=>apCard(d,{cta:why(d)})).join(""):`<div class="xp-none">지금 할 일이 없어요</div>`}</section>
    ${ac?`<div class="ap-acctnote">🧾 회계에서 처리할 것이 <b>${ac}건</b> 있어요. <button type="button" class="btn sm" data-apnav="acct|${D.some(apVDraft)?"acct_ing":"acct"}">🧾 회계로</button></div>`:""}
    ${chk.length?`<section class="xp-sec"><h3>경영지원팀 확인 <em>${chk.length}</em></h3>${apRowHead()}${chk.map(d=>apCard(d)).join("")}</section>`:""}`}
// 출장 규정 (v4.12: 💳 경비 설정에서 옮김 — 회사 규정이라 전결 규정 옆에). 고치기 = 대표이사 · 운영 관리자 · 경영지원팀 (서버 conf_save 권한 그대로)
function apTripRuleHtml(){if(!apModOn("exp"))return "";const C=XA.conf||{},R={rule_meal:+C.rule_meal||10000,rule_snack:+C.rule_snack||10000,rule_stay:+C.rule_stay||60000},ed=!!(XA.me||{}).conf;
  return `<section class="xp-sec xp-box"><h3>출장 규정</h3><p class="hint">출장 계획서의 '규정대로 채우기'와 일자별 한도 표시에 써요. 동행 인원수만큼 곱해요. 넘어도 막지는 않고 결재자에게 '규정 초과'로 보여요. 외근은 숙박 · 간식비가 없어요.</p>
    <div class="xp-grid">${[["rule_meal","식비 한 끼 (1인)"],["rule_snack","간식비 하루 (1인, 1박 이상)"],["rule_stay","숙박 1박 (1인)"]].map(([k,l])=>`<label class="xp-f"><span>${l}</span>${ed?`<input inputmode="numeric" data-trule="${k}" value="${apNum0(R[k])}">`:`<b class="mono">${apWon(R[k])}</b>`}</label>`).join("")}<div class="xp-f"><span>교통</span><p class="dim" style="margin:8px 0 0">제한 없음 · 대중교통 권장</p></div></div>
    ${ed?`<div class="ap-tsave"><button type="button" class="btn primary sm" data-av="trule-save">출장 규정 저장</button></div>`:""}</section>`}
function apCcHtml(){const L=(XA.docs||[]).filter(d=>apIsCc(d)&&d.status!=="draft");
  return `<p class="fl-lead">참조로 받은 문서예요. 보고 코멘트를 남길 수 있어요.</p>${L.length?L.map(d=>apCard(d)).join(""):`<div class="xp-none">참조로 받은 문서가 없어요</div>`}`}
function apMineHtml(){const L=(XA.docs||[]).filter(d=>apMine(d)&&!apIsV(d)),act=L.filter(d=>d.status!=="done"),done=L.filter(d=>d.status==="done"),me=apEm();
  const where=d=>{const c=(d.line||[])[d.step||0]||{};return ["plan","settle"].includes(d.status)&&c.name?`${c.name} 결재 차례`:""};
  const C=(XA.docs||[]).filter(d=>!apMine(d)&&d.type==="trip"&&((d.data||{}).with||[]).some(w=>String(w.email||"").toLowerCase()===me)&&!["draft","done"].includes(d.status));
  return `${apNewBtns()}<section class="xp-sec"><h3>진행 중 <em>${act.length}</em></h3><p class="hint">내가 올린 문서가 지금 어느 단계 · 누구에게 있는지 보여요.</p>${act.length?apRowHead()+act.map(d=>apCard(d,{who:0,cta:where(d)})).join(""):`<div class="xp-none">진행 중인 문서가 없어요</div>`}</section>
    ${C.length?`<section class="xp-sec"><h3>동행한 출장 · 외근 <em>${C.length}</em></h3><p class="hint">승인된 출장은 일정을 각자 내 주간 업무로 가져가세요.</p>${apRowHead()}${C.slice(0,20).map(d=>apCard(d)).join("")}</section>`:""}
    ${done.length?`<details class="xp-sec"><summary><h3>완료 <em>${done.length}</em></h3></summary>${done.slice(0,60).map(d=>apCard(d,{who:0})).join("")}</details>`:""}`}
function apPastHtml(){const me=apEm(),L=(XA.docs||[]).filter(d=>!apMine(d)&&!apMyTurn(d)&&((d.data||{}).hist||[]).some(h=>String(h.by||"").toLowerCase()===me&&(h.act==="ok"||h.act==="back"))).slice(0,80);
  return L.length?L.map(d=>apCard(d)).join(""):`<div class="xp-none">결재한 문서가 없어요</div>`}
// ---------- 품의서 ----------
function apDraftKeys(cur){return apRules().filter(r=>/^draft_/.test(r.key)&&(!r.off||r.key===cur))}
function apDocHtml(d){if(!d)return `<div class="mp-empty">문서를 찾을 수 없어요</div>`;
  const mine=apMine(d),open=mine&&["draft","back"].includes(d.status),dd=d.data||{},[sl,sc]=apStat(d),key="draft_"+(d.cat||"gen"),back=((dd.hist||[]).filter(h=>h.act==="back").pop());
  const L=d.line||[],steps=[["작성",d.status==="draft"||d.status==="back"],...(L.length?L.map((c,i)=>[c.k==="check"?"확인":c.k==="final"?"전표 결재":AP_K[c.k]||c.k,i===(d.step||0)&&!!d.stage,c.st==="ok"]):[]),["완료",d.status==="done"]];
  const cur=Math.max(0,steps.findIndex(s=>s[1]));
  let h=`<div class="xp-dochead">${d.docno?`<span class="xp-no">${esc(d.docno)}</span>${(XA.me||{}).num?`<button type="button" class="btn sm ghost" data-ap="docno" data-id="${esc(d.id)}" title="번호 고치기">✏</button>`:""}`:""}<span class="xp-kind">${esc(apKind(d))}</span><span class="xp-st ${sc}">${esc(sl)}</span><span class="fl-sp"></span><button type="button" class="btn sm ghost" data-av="print">🖨 인쇄</button></div>
    <div class="xp-titlebox">${open?`<input class="xp-title" data-f="title" value="${esc(d.title)}" maxlength="160" placeholder="예: 3차원 측정기 프로브 교체 구매" aria-label="제목">`:`<h2 class="xp-title">${esc(d.title||"(제목 없음)")}</h2>`}
      <div class="xp-who">${esc(d.owner_name)} · ${esc(d.team_id?teamName(d.team_id):"")}${d.submitted_at?` · 올림 ${apDT(d.submitted_at)}`:""}${AV.saving?` · <span class="dim">저장 중…</span>`:""}</div></div>
    <ol class="xp-track${d.status==="back"?" back":""}" aria-label="진행 단계">${steps.map((s,i)=>`<li class="${d.status==="done"||i<cur||s[2]?"ok":i===cur?"on":""}"><i aria-hidden="true"></i><span>${esc(s[0])}</span></li>`).join("")}</ol>
    ${back&&d.status==="back"?`<div class="xp-backnote" role="alert"><b>반려 · ${esc(back.name||"")}</b> ${apDT(back.at)}<br>${esc(back.note||"")}</div>`:""}`;
  const K=apDraftKeys(key),proj=open?`<datalist id="apProj">${apProjOpts()}</datalist>`:"";
  if(open)h+=`<section class="xp-sec xp-box"><h3><span class="xp-n">1</span>품의 내용</h3><div class="xp-grid">
      <label class="xp-f"><span>구분</span><select data-f="cat">${K.map(r=>`<option value="${esc(r.key.slice(6))}"${r.key===key?" selected":""}>${esc(r.name)}</option>`).join("")}</select></label>
      <label class="xp-f"><span>금액 (부가세 포함)</span><input inputmode="numeric" data-f="amount" value="${apNum0(d.amount)}" placeholder="0"></label>
      <label class="xp-f"><span>희망 일자</span><input type="date" data-f="due" value="${esc(dd.due||"")}"></label>
      <label class="xp-f"><span>거래처 · 업체</span><input data-f="vendor" value="${esc(dd.vendor||"")}" placeholder="예: ○○정밀"></label>
      <label class="xp-f wide"><span>사업 (선택)</span><input data-f="proj_name" list="apProj" value="${esc(d.proj_name||"")}" placeholder="사업 이름 · 관리번호"></label>
      <label class="xp-f wide"><span>내용</span><textarea data-f="body" rows="7" placeholder="목적 · 품목 · 수량 · 견적 비교 · 납기 등">${esc(dd.body||"")}</textarea></label></div>${proj}
      <div class="ap-prev" id="apPrev">${apPrevHtml(d)}</div></section>`;
  else h+=`<section class="xp-sec xp-box"><h3><span class="xp-n">1</span>품의 내용</h3><dl class="xp-dl"><div><dt>구분</dt><dd>${esc((apRule(key)||{}).name||apKind(d))}</dd></div><div><dt>금액</dt><dd><b>${apWon(d.amount)}</b></dd></div><div><dt>희망 일자</dt><dd>${esc(dd.due||"-")}</dd></div><div><dt>거래처 · 업체</dt><dd>${esc(dd.vendor||"-")}</dd></div><div class="wide"><dt>사업</dt><dd>${esc(d.proj_name||"-")}${d.proj_code?` <small class="dim">${esc(d.proj_code)}</small>`:""}</dd></div><div class="wide"><dt>내용</dt><dd class="ap-body">${esc(dd.body||"")}</dd></div></dl></section>`;
  h+=apLineHtml(d,{hint:`전결 규정: ${apPlanText(key,+d.amount||0)}`})+apCmtHtml(d);
  const B=[];if(open){B.push(`<button type="button" class="btn primary" data-av="submit">결재 올리기</button>`);if(!d.to_check)B.push(`<button type="button" class="btn ghost danger" data-av="del">지우기</button>`)}
  B.push(...apTurnBtns(d));if(B.length)h+=`<div class="xp-foot">${B.join("")}</div>`;return h}
function apPrevHtml(d){const key="draft_"+(d.cat||"gen"),r=apRule(key);if(!r)return "";return `<b>${esc(r.name)}</b> · ${apWon(d.amount)} → ${apPlanText(key,+d.amount||0)}<br><small class="dim">쓴 사람이 그 자리면 건너뛰고 한 단계 위에서 결재해요. 결재선은 올릴 때 확정돼요.</small>`}
function apProjOpts(){const S=new Set(),O=[];const add=(n,c)=>{n=String(n||"").trim();if(!n||S.has(n))return;S.add(n);O.push([n,c||""])};
  try{if(typeof SM!=="undefined"&&SM.data)(SM.data.opps||[]).filter(o=>!["lost","stop"].includes(o.stage)).forEach(o=>add(o.name,(o.data||{}).no))}catch(_){}
  try{if(typeof PJ!=="undefined")(PJ.list||[]).forEach(p=>add(p.name,(p.data||{}).code))}catch(_){}
  (XA.docs||[]).forEach(d=>add(d.proj_name,d.proj_code));return O.slice(0,200).map(([n,c])=>`<option value="${esc(n)}">${esc(c)}</option>`).join("")}
function apProjCode(name){name=String(name||"").trim();if(!name)return "";try{if(typeof SM!=="undefined"&&SM.data){const o=(SM.data.opps||[]).find(x=>x.name===name);if(o&&o.data&&o.data.no)return o.data.no}}catch(_){}
  try{if(typeof PJ!=="undefined"){const p=(PJ.list||[]).find(x=>x.name===name);if(p&&p.data&&p.data.code)return p.data.code}}catch(_){}const d=(XA.docs||[]).find(x=>x.proj_name===name&&x.proj_code);return d?d.proj_code:""}
function apPatch(d,fn){fn(d);AV.saving=true;clearTimeout(AV.save);AV.save=setTimeout(()=>apSave(d.id),600)}
async function apSave(id){const d=apDoc(id);if(!d)return;try{const row=await api.apprSave({id:d.id,type:d.type,cat:d.cat||"gen",title:d.title,amount:+d.amount||0,proj_name:d.proj_name||"",proj_code:apProjCode(d.proj_name)||d.proj_code||"",data:d.data||{}});apPut(row)}
  catch(e){toast(errText(e))}finally{AV.saving=false;const w=document.querySelector("#apprPage .xp-who .dim");if(w)w.remove()}}
function apPut(row){if(!row)return;const L=XA.docs||(XA.docs=[]);const i=L.findIndex(x=>x.id===row.id);if(i>=0)L[i]=row;else L.unshift(row);F("apprPaint",true)}
// ---------- 전결 규정 (모두 보기 · 대표이사 · 운영 관리자가 고침) ----------
// ---------- 문서 번호 규칙 · 번호 대장 (12/21 사용자: 결재마다 번호 저절로 · 기준 = 대표이사와 대표이사가 정한 번호 담당) ----------
const AP_NTOK=[["{YYMM}","연월 2612"],["{YYYY}","연도 2026"],["{YY}","연도 26"],["{MM}","월 12"],["{DEPT}","부서 코드"],["{TYPE}","결재 종류 코드"],["{SEQ}","순번 001"]];
const AP_NTYPES=[["trip","국내 · 해외 출장","출장"],["trip_out","외근","외근"],["expense","경비 정산","경비"],["voucher","전표 처리","전표"],["draft_gen","일반 품의","품의"],["draft_buy","구매 품의","구매"],["draft_out","외주 · 용역","외주"],["draft_asset","설비 · 자산","자산"],["draft_contract","계약 · 협약","계약"],["draft_edu","교육 · 세미나","교육"]];
const apNumConf=()=>Object.assign({fmt:"{YYMM}-{DEPT}-{TYPE}-{SEQ}",digits:3,depts:{},types:{},mgrs:[]},(XA.conf||{}).num||{});
const apTeamCode=(c,tid)=>(c.depts||{})[tid]||String(teamName(tid)||"").replace(/팀$/,"")||"X";
const apTypeCode=(c,k)=>(c.types||{})[k]||(AP_NTYPES.find(x=>x[0]===k)||[0,0,"결재"])[2];
function apNumSample(c,tid,k,n){const t=new Date(),y=String(t.getFullYear()),m=String(t.getMonth()+1).padStart(2,"0");let f=c.fmt||"{SEQ}";if(!f.includes("{SEQ}"))f+="-{SEQ}";
  return f.replace("{YYYY}",y).replace("{YYMM}",y.slice(2)+m).replace("{YY}",y.slice(2)).replace("{MM}",m).replace("{DEPT}",apTeamCode(c,tid)).replace("{TYPE}",apTypeCode(c,k)).replace("{SEQ}",String(n||1).padStart(Math.min(5,Math.max(2,+c.digits||3)),"0"))}
const apNumOk=v=>/^[0-9A-Za-z가-힣]{1,8}$/.test(String(v||""));
// 결재 종류 코드 줄: 고정 종류(출장 · 외근 · 경비 · 전표) + 전결 규정의 품의 구분(추가한 것 · 숨긴 것 포함)
function apNumTypes(){const base=AP_NTYPES.filter(x=>!/^draft_/.test(x[0])),dr=apRules().filter(r=>/^draft_/.test(r.key)).map(r=>[r.key,r.name,(AP_NTYPES.find(x=>x[0]===r.key)||[0,0,"결재"])[2],!!r.off]);
  return base.concat(dr.length?dr:AP_NTYPES.filter(x=>/^draft_/.test(x[0])))}
function apNumHtml(){const M=XA.me||{},ed=!!M.num,c=ed?(AV.nf||(AV.nf=JSON.parse(JSON.stringify(apNumConf())))):apNumConf(),T=[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko")),my=(st.me||{}).team_id||(T[0]||{}).id;
  const D=(XA.docs||[]).concat((XA.deleted||[]).map(x=>Object.assign({_del:1},x))).filter(d=>d.docno).sort((a,b)=>String(b.submitted_at||b.updated_at).localeCompare(String(a.submitted_at||a.updated_at)));
  const q=String(AV.nq||"").trim(),DL=q?D.filter(d=>(d.docno+" "+d.title+" "+d.owner_name).includes(q)):D;
  const bad=[...Object.values(c.depts||{}),...Object.values(c.types||{})].filter(v=>v&&!apNumOk(v));
  return `<section class="xp-sec xp-box ap-num"><h3>🔢 문서 번호 규칙 <small class="dim">${ed?"고칠 수 있어요":"대표이사 · 번호 담당이 정해요"}</small></h3>
    <p class="hint">결재를 처음 올릴 때 번호가 저절로 붙어요. 출장은 계획서 올릴 때 한 번 붙어 정산까지 같은 번호예요. 순번은 <b>{SEQ}를 뺀 앞부분이 같은 것끼리</b> 세요 — 연월이 들어 있으면 달마다 001부터. 규칙을 바꿔도 이미 붙은 번호는 그대로예요.</p>
    <div class="ap-nfmt"><label class="xp-f"><span>번호 모양</span>${ed?`<input id="apNFmt" data-nf="fmt" value="${esc(c.fmt)}" maxlength="40" aria-label="번호 모양">`:`<b class="mono">${esc(c.fmt)}</b>`}</label>
      <label class="xp-f"><span>순번 자릿수</span>${ed?`<select data-nf="digits">${[2,3,4,5].map(n=>`<option${(+c.digits||3)===n?" selected":""}>${n}</option>`).join("")}</select>`:`<b>${+c.digits||3}</b>`}</label></div>
    ${ed?`<div class="ap-ntok">${AP_NTOK.map(([t,l])=>`<button type="button" class="btn sm ghost" data-av="ntok" data-t="${t}" title="${esc(l)}">${t} <small class="dim">${esc(l)}</small></button>`).join("")}</div>`:""}
    ${!String(c.fmt||"").includes("{SEQ}")?`<p class="xp-overnote">{SEQ}(순번)가 꼭 있어야 해요.</p>`:""}
    <div class="ap-nprev"><b>예시</b> ${AP_NTYPES.slice(0,3).map(([k,l])=>`<span><small>${esc(l)}</small> <code>${esc(apNumSample(c,my,k,1))}</code></span>`).join("")}</div>
    <div class="ap-ngrid"><div><h4>부서 코드 <small class="dim">조직도의 팀이 저절로 · 비우면 팀 이름(‘팀’ 뺀)</small></h4>
      ${ed?`<div class="ap-nbtns"><button type="button" class="btn sm ghost" data-av="nd-up" title="조직도에서 팀 바로 위 조직 이름을 코드로 (예: 영업1팀 · 영업2팀 → 영업본부)">상위 조직 이름으로 채우기</button><button type="button" class="btn sm ghost" data-av="nd-clear">모두 팀 이름으로</button></div>`:""}
      <table class="xp-mtb">${T.map(t=>`<tr><td>${esc(t.name)}</td><td>${ed?`<input class="ap-ncode${(c.depts||{})[t.id]&&!apNumOk(c.depts[t.id])?" bad":""}" data-nd="${esc(t.id)}" value="${esc((c.depts||{})[t.id]||"")}" placeholder="${esc(String(t.name).replace(/팀$/,""))}" maxlength="8">${(c.depts||{})[t.id]?`<button type="button" class="xp-x" data-av="nd-del" data-t="${esc(t.id)}" title="지우기 — 팀 이름으로" aria-label="${esc(t.name)} 코드 지우기">✕</button>`:""}`:`<code>${esc(apTeamCode(c,t.id))}</code>`}</td></tr>`).join("")}</table></div>
      <div><h4>결재 종류 코드 <small class="dim">품의 구분 추가 · 이름 · 숨기기는 전결 규정에서</small></h4><table class="xp-mtb">${apNumTypes().map(([k,l,dft,off])=>`<tr class="${off?"ap-off":""}"><td>${esc(l)}${off?` <small class="dim">숨김</small>`:""}</td><td>${ed?`<input class="ap-ncode${(c.types||{})[k]&&!apNumOk(c.types[k])?" bad":""}" data-nt="${k}" value="${esc((c.types||{})[k]||"")}" placeholder="${esc(dft)}" maxlength="8">`:`<code>${esc(apTypeCode(c,k))}</code>`}</td></tr>`).join("")}</table></div></div>
    <p class="hint">코드는 한글 · 영문 · 숫자 1~8자(띄어쓰기 · 기호 없이). 번호 끼리 겹치지 않게 서버가 막아요.</p>
    <div class="ap-nmgr"><b>번호 담당</b>${(c.mgrs||[]).length?(c.mgrs||[]).map((e,i)=>`<span class="xp-chip">${esc((c.mgr_names||[])[i]||((st.people||[]).find(p=>String(p.email).toLowerCase()===String(e).toLowerCase())||{}).name||e)}${M.ceo?`<button type="button" data-av="nmgr-del" data-i="${i}" aria-label="빼기">✕</button>`:""}</span>`).join(""):`<span class="dim">없음 — 대표이사만</span>`}${M.ceo?`<button type="button" class="btn sm" data-av="nmgr-add">🏢 조직도에서 고르기</button>`:""}<small class="dim">번호 담당은 대표이사가 정해요. 규칙 · 코드를 고치고 문서 번호를 바로잡을 수 있어요.</small></div>
    ${ed?`<div class="xp-foot">${bad.length?`<small class="xp-overnote">코드 ${bad.length}개가 규칙에 안 맞아요</small>`:""}<button type="button" class="btn ghost" data-av="num-reset">고친 것 버리기</button><button type="button" class="btn primary" data-av="num-save">번호 규칙 저장</button></div>`:""}
  </section>
  <section class="xp-sec xp-box"><h3>📒 번호 대장 <em>${D.length}</em></h3><div class="ap-nsearch"><input data-av-nq value="${esc(AV.nq||"")}" placeholder="번호 · 제목 · 쓴 사람 찾기" aria-label="번호 대장 찾기"></div>
    ${DL.length?`<div class="xp-tblwrap"><table class="xp-rtb"><thead><tr><th>문서 번호</th><th>종류</th><th>부서</th><th>제목</th><th>쓴 사람</th><th>올린 날</th><th>상태</th>${ed?"<th></th>":""}</tr></thead><tbody>${DL.slice(0,200).map(d=>d._del?apDelRow(d,ed):`<tr data-av="doc" data-id="${esc(d.id)}" tabindex="0"><td class="m b">${esc(d.docno)}</td><td>${esc(apKind(d))}</td><td>${esc(teamName(d.team_id)||"")}</td><td class="w">${esc(d.title||"")}</td><td>${esc(d.owner_name||"")}</td><td class="m">${esc(apD(d.submitted_at))}</td><td>${esc(apStat(d)[0])}</td>${ed?`<td data-stop="1"><button type="button" class="btn sm ghost" data-ap="docno" data-id="${esc(d.id)}">✏ 고치기</button></td>`:""}</tr>`).join("")}</tbody></table></div>`:`<div class="xp-none">번호가 붙은 문서가 없어요</div>`}
    <p class="hint">내가 볼 수 있는 문서만 보여요. 고친 번호는 문서 기록에 '번호 바꿈'으로 남아요.</p></section>`}
function apRulesHtml(){const M=XA.me||{},ed=!!M.rules,edT=!!(M.teams||M.rules),R=ed?(AV.rf||(AV.rf=JSON.parse(JSON.stringify(apRules())))):apRules(),C=XA.conf||{},T=[...(st.teams||[])].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));
  const acct=AV.rfAcct||(AV.rfAcct=[...(((C.depts||{}).acct)||[])]),pilot=AV.rfPilot||(AV.rfPilot=[...(C.pilot_teams||[])]),auto=C.acct_team_ids||[];
  const ruleOn=r=>{let m=AP_MODS.find(x=>typeof x.rules==="function"?x.rules(r.key):(x.rules||[]).includes(r.key));if(m&&m.fixed)m=AP_MODS.find(x=>x.key===m.fixed);const mods=AV.rfMods||((XA.conf||{}).mods)||{};return !m||(mods[m.key]==null?m.key==="exp":!!mods[m.key])};
  const lvSel=(i,j,v)=>`<select data-rs="${i}|${j}|to" aria-label="결재권자">${Object.entries(AP_LV).map(([k,l])=>`<option value="${k}"${v===k?" selected":""}>${l}</option>`).join("")}</select>`;
  const steps=(r,i)=>r.mode==="up"?(ed?`<div class="ap-step"><small>쓴 사람 위로</small> <input class="amt" style="width:56px" inputmode="numeric" data-rn2="${i}" value="${+r.n||2}" aria-label="단계 수"> <small>단계</small> <button type="button" class="btn sm ghost" data-av="rm-mode" data-i="${i}" data-m="amt">금액 구간으로</button></div>`:`<span class="lv">쓴 사람 위로 <b>${+r.n||2}단계</b></span>`):ed?(r.steps||[]).map((s,j,A)=>`<div class="ap-step">${j<A.length-1?`<input class="amt" inputmode="numeric" data-rs="${i}|${j}|max" value="${apNum0(s.max)}" aria-label="금액"> <small>원 이하 →</small>`:`<small>${A.length>1?"그 이상 →":"금액 무관 →"}</small>`} ${lvSel(i,j,s.to)} <small>전결</small>${A.length>1?`<button type="button" class="xp-x" data-av="rs-del" data-i="${i}" data-j="${j}" aria-label="구간 빼기">✕</button>`:""}</div>`).join("")+`<button type="button" class="btn sm ghost" data-av="rs-add" data-i="${i}">＋ 금액 구간</button> <button type="button" class="btn sm ghost" data-av="rm-mode" data-i="${i}" data-m="up">위로 n단계로</button>`
    :(r.steps||[]).map((s,j,A)=>`<span class="lv">${s.max!=null?`~${apNum0(s.max)}원`:A.length>1?"그 이상":"금액 무관"} <b>${AP_LV[s.to]||s.to}</b></span>`).join("");
  return `<p class="fl-lead">문서마다 기본 결재선을 정해요. <b>쓴 사람 위로 n단계</b>(팀원 → 팀장 → 상위 조직장 / 팀장 → 상위 조직장 → 대표이사 …) 또는 <b>금액 구간별 전결권자</b>까지. 출장 · 경비는 실행부서 결재가 끝나면 경영지원팀(접수 · 검토 → 경영지원팀장 → 대표이사)으로 이어져요.</p>
    <div class="ap-legend"><span>· 올릴 때 결재선을 바꿀 수 있어요 — '규정과 다름'으로 표시 · 빼면 사유</span><span>· 결재 중인 사람은 다음 결재자를 추가할 수 있어요</span><span>· 위임(대리 결재) 없음 — 휴대폰으로 결재</span><span>· 이 표는 모든 직원이 볼 수 있어요</span></div>
    ${ed?`<p class="hint">처음 값은 모두 3단 결재(쓴 사람 위로 2단계)예요. 품의는 중소 제조업 일반형 금액 구간이에요. 회사 상황에 맞게 고쳐 주세요.</p>`:`<p class="hint">결재선 단수는 대표이사가 정해요.</p>`}
    <section class="xp-sec xp-box" style="padding:0;overflow:hidden"><table class="ap-rules"><thead><tr><th>문서</th><th>결재선 (위로 n단계 · 금액 구간)</th><th>확인 부서</th><th>끝에 대표이사</th></tr></thead><tbody>
      ${R.map((r,i)=>!ruleOn(r)?"":`<tr class="${r.off?"ap-off":""}"><td>${ed?`<input class="nm" data-rn="${i}" value="${esc(r.name)}" aria-label="문서 이름">`:`<b>${esc(r.name)}</b>`}${/^draft_/.test(r.key)?(ed?`<button type="button" class="btn sm ghost ap-hide" data-av="rule-off" data-i="${i}" title="숨기면 새 품의에서 고를 수 없어요 (이미 쓴 문서 · 번호는 그대로)">${r.off?"보이기":"숨기기"}</button>`:r.off?` <small class="dim">숨김</small>`:""):""}</td><td>${steps(r,i)}</td>
        <td>${ed?`<select data-rc2="${i}|check" aria-label="확인 부서"><option value="">없음</option><option value="acct"${r.check==="acct"?" selected":""}>경영지원팀</option></select>`:r.check==="acct"?"경영지원팀":"-"}</td>
        <td>${ed?`<select data-rc2="${i}|final" aria-label="대표이사 전표 결재"><option value="">없음</option><option value="ceo"${r.final==="ceo"?" selected":""}>대표이사</option></select>`:r.final==="ceo"?"대표이사":"-"}</td></tr>`).join("")}</tbody></table>${ed&&ruleOn({key:"draft_gen"})?`<div class="ap-radd"><button type="button" class="btn sm" data-av="rule-add">＋ 품의 구분 추가</button><small class="dim">새 구분은 기본 3단(위로 2단계)으로 생겨요. 문서 번호 코드는 🔢 문서 번호 규칙에서 정해요.</small></div>`:""}</section>
    ${ed?`<section class="xp-sec xp-box"><h3>사용할 결재 종류</h3><p class="hint">결재 안의 하부 모듈이에요. 켠 것만 새 문서를 쓸 수 있고, 위 표에도 켠 것만 보여요. 이미 올린 문서는 그대로 결재돼요.</p><div class="xp-teams">${AP_MODS.filter(m=>!m.fixed).map(m=>{const mods=AV.rfMods||((XA.conf||{}).mods)||{},on=mods[m.key]==null?m.key==="exp":!!mods[m.key];return `<label class="coev"><input type="checkbox" data-rm="${esc(m.key)}"${on?" checked":""}> ${m.ico} ${esc(m.name)} <small class="dim">${esc(m.sub||"")}</small></label>`}).join("")}</div></section>`:""}
    ${edT?`<section class="xp-sec xp-box"><h3>경영지원팀 (전표 처리)</h3><p class="hint">송부된 경비를 접수해 전표를 처리하는 조직이에요. 고르지 않으면 이름에 '경영지원'이 들어간 팀(지금: ${esc(auto.map(t=>teamName(t)).join(" · ")||"없음")}).</p>${typeof teamChips==="function"?F("teamChips",acct,{empty:"고르지 않음 — 이름으로 찾음",attr:'data-av="tp" data-k="rfAcct" data-t="경영지원팀 (전표 처리)"'}):`<div class="xp-teams">${T.map(t=>`<label class="coev"><input type="checkbox" data-rt="acct" value="${esc(t.id)}"${acct.includes(t.id)?" checked":""}> ${esc(t.name)}</label>`).join("")}</div>`}</section>
      <section class="xp-sec xp-box"><h3>사용 조직 <small class="dim">대표이사가 정해요</small></h3><p class="hint">고른 조직만 ✍ 결재 · 💳 출장 · 경비를 쓸 수 있어요(S&M 처럼). 아무것도 고르지 않으면 대표이사만 써요. 다른 조직 사람도 결재선 · 참조로 받은 문서는 결재하고 볼 수 있어요.</p>${typeof teamChips==="function"?F("teamChips",pilot,{empty:"고른 조직 없음 — 대표이사만 써요",attr:M.ceo?'data-av="tp" data-k="rfPilot" data-t="결재 사용 조직"':""}):`<div class="xp-teams">${T.map(t=>`<label class="coev"><input type="checkbox" data-rt="pilot" value="${esc(t.id)}"${pilot.includes(t.id)?" checked":""}${M.ceo?"":" disabled"}> ${esc(t.name)}</label>`).join("")}</div>`}</section>
      <div class="xp-foot"><button type="button" class="btn ghost" data-av="rules-reset">고친 것 버리기</button><button type="button" class="btn primary" data-av="rules-save">전결 규정 저장</button></div>`:""}`}
// ---------- 인쇄 (품의서) ----------
function apPrint(d){const dd=d.data||{},L=d.line||[],box=$("apPrint")||document.body.appendChild(Object.assign(document.createElement("div"),{id:"apPrint"}));
  const cols=[["담당",{by_name:d.owner_name,at:d.submitted_at,st:"ok"}],...L.map(c=>[c.k==="check"?"확인":c.k==="final"?"전표 결재":AP_K[c.k]||c.k,c])];
  box.innerHTML=`<div class="xpp"><div class="xpp-h"><h1>품의서</h1><table class="xpp-sign"><tr>${cols.map(([k])=>`<th>${esc(k)}</th>`).join("")}</tr><tr>${cols.map(([,c])=>`<td>${c.st==="ok"?`<b>${esc(c.by_name||c.name||"")}</b><small>${esc(apD(c.at))}</small>`:c.st==="back"?"반려":""}</td>`).join("")}</tr></table></div>
    <table class="xpp-t"><tr><th>제목</th><td colspan="3">${esc(d.title)}</td></tr><tr><th>구분</th><td>${esc((apRule("draft_"+(d.cat||"gen"))||{}).name||"")}</td><th>금액</th><td>${apWon(d.amount)}</td></tr>
      <tr><th>작성</th><td>${esc(d.owner_name)} (${esc(d.team_id?teamName(d.team_id):"")})</td><th>희망 일자</th><td>${esc(dd.due||"-")}</td></tr><tr><th>거래처</th><td>${esc(dd.vendor||"-")}</td><th>사업</th><td>${esc(d.proj_name||"-")}</td></tr>
      ${(d.cc_names||[]).length?`<tr><th>참조</th><td colspan="3">${esc(d.cc_names.join(", "))}</td></tr>`:""}<tr><th>내용</th><td colspan="3" class="pre">${esc(dd.body||"")}</td></tr></table>
    ${L.some(c=>c.note)?`<h2>결재 의견</h2><table class="xpp-t">${L.filter(c=>c.note).map(c=>`<tr><th>${esc(c.by_name||"")}</th><td>${esc(c.note)}</td></tr>`).join("")}</table>`:""}
    <p class="xpp-foot">rhy:se 결재 · 출력 ${esc(fmtDT(new Date().toISOString()))}</p></div>`;
  const H=document.documentElement;H.classList.add("xp-printing","ap-pr");const done=()=>{H.classList.remove("xp-printing","ap-pr");removeEventListener("afterprint",done)};addEventListener("afterprint",done);window.print();setTimeout(done,1500)}
// ---------- 동작 ----------
async function avClick(e){const b=e.target.closest("[data-av]");if(!b)return;const a=b.dataset.av;
  const stop=e.target.closest("[data-stop]");if(stop&&stop!==b&&b.contains(stop))return;
  if(a==="back"){if(typeof NAV!=="undefined"&&NAV.idx>0){history.back();return}if(AV.doc){AV.doc=null;apRender();return}closeApprPage();return}
  if(a==="close"){closeApprPage();return}
  if(a==="tab"){AV.tab=b.dataset.k;AV.doc=null;AV.sel={};AV.flash="";apRender();$("apprPage").scrollTop=0;return}
  if(a==="list"){AV.doc=null;apRender();return}
  if(a==="doc"){const d=apDoc(b.dataset.id),m=d&&apModOf(d.type);if(m&&m.open){closeApprPage();m.open("doc",d.id);return}AV.doc=b.dataset.id;AV.sel={};apRender();$("apprPage").scrollTop=0;return}
  if(a==="mod"){const m=AP_MODS.find(x=>x.key===b.dataset.k);if(m&&m.open){closeApprPage();m.open()}return}
  if(a==="new"&&b.dataset.m!=="draft"){const m=AP_MODS.find(x=>x.key===b.dataset.m);if(m&&m.open){closeApprPage();m.open("new",b.dataset.k)}return}
  if(a==="new"&&b.dataset.m==="draft"){const id=apId("q");try{const row=await api.apprSave({id,type:"draft",cat:"gen",title:"",amount:0,data:{body:"",due:"",vendor:""}});apPut(row);AV.doc=id;apRender();setTimeout(()=>{const t=document.querySelector("#apprPage .xp-title");if(t)t.focus()},40)}catch(er){toast(errText(er))}return}
  if(a==="bulk"){const L=(XA.docs||[]).filter(x=>AV.sel[x.id]&&apMyTurn(x)&&["ceo","final"].includes((x.line[x.step]||{}).k));if(!L.length)return;
    const r=await apAsk({title:"한 번에 결재",html:`고른 <b>${L.length}건</b> · ${apWon(L.reduce((s,x)=>s+(+x.amount||0),0))}을 결재할까요?`,input:1,ph:"한마디 (선택) — 고른 문서 모두에 같이 남아요",ok:"결재"});if(!r)return;
    apRun(async()=>{let n=0;for(const x of L){await api.apprDecide(x.id,true,r.text,{});n++}AV.sel={};AV.flash=`✓ ${n}건을 결재했어요`},"",L.map(x=>x.id));return}
  if(a==="rm-mode"){const r=AV.rf[+b.dataset.i];r.mode=b.dataset.m;if(r.mode==="up"&&!r.n)r.n=2;if(r.mode==="amt"&&!(r.steps||[]).length)r.steps=[{max:null,to:"boss"}];apRender();return}
  if(a==="rs-add"){const r=AV.rf[+b.dataset.i];const S=r.steps||(r.steps=[]);const last=S[S.length-1]||{to:"ceo"};S.splice(Math.max(0,S.length-1),0,{max:(S.length>1?+S[S.length-2].max*5:1000000)||1000000,to:last.to==="ceo"?"boss":"leader"});apRender();return}
  if(a==="rs-del"){const r=AV.rf[+b.dataset.i];r.steps.splice(+b.dataset.j,1);if(r.steps.length)r.steps[r.steps.length-1].max=null;apRender();return}
  if(a==="nd-del"&&AV.nf){delete (AV.nf.depts||{})[b.dataset.t];apRender();return}
  if(a==="nd-clear"&&AV.nf){AV.nf.depts={};apRender();toast("모두 팀 이름으로 — [번호 규칙 저장]을 눌러야 적용돼요");return}
  if(a==="nd-up"&&AV.nf){let U=[];try{U=await api.units()||[]}catch(x){toast(errText(x));return}const by=new Map(U.map(u=>[u.id,u]));let n=0;AV.nf.depts=AV.nf.depts||{};
    U.filter(u=>u.team_id).forEach(u=>{const p=by.get(u.parent_id);if(!p||!p.name||p.team_id)return;const code=String(p.name).replace(/\s+/g,"").replace(/[^0-9A-Za-z가-힣]/g,"").slice(0,8);if(code){AV.nf.depts[u.team_id]=code;n++}});
    apRender();toast(n?`${n}개 팀을 상위 조직 이름으로 채웠어요 — [번호 규칙 저장]을 눌러야 적용돼요`:"조직도에서 팀 위 조직을 찾지 못했어요");return}
  if(a==="rule-off"){const r=AV.rf[+b.dataset.i];r.off=!r.off;apRender();return}
  if(a==="rule-add"){const nm=await apAsk({title:"품의 구분 추가",text:"새 품의 구분 이름을 적어 주세요.",input:1,ph:"예: 채용 품의",ok:"추가",need:"이름을 적어 주세요"});const nmv=nm&&nm.text;if(!nmv)return;
    AV.rf.push({key:"draft_c"+Date.now().toString(36),name:nmv.slice(0,40),mode:"up",n:2,check:"",final:"",custom:true});apRender();toast("추가했어요. [전결 규정 저장]을 눌러야 적용돼요");return}
  if(a==="tp"){const k=b.dataset.k;const v=await F("teamPick",{title:b.dataset.t,have:AV[k]||[]});if(v){AV[k]=v;apRender();toast("바꾼 뒤 아래 [전결 규정 저장]을 눌러 주세요")}return}
  if(a==="trule-save"){const p={};document.querySelectorAll("#apprPage [data-trule]").forEach(e=>{p[e.dataset.trule]=+String(e.value).replace(/[^\d]/g,"")||0});
    if(!p.rule_meal||!p.rule_stay){toast("식비 · 숙박 금액을 적어 주세요");return}apRun(async()=>{await api.apprConfSave(p)},"출장 규정을 저장했어요");return}
  if(a==="rules-reset"){AV.rf=null;AV.rfAcct=null;AV.rfPilot=null;AV.rfMods=null;apRender();return}
  if(a==="ntok"&&AV.nf){const inp=$("apNFmt"),t=b.dataset.t;let v=AV.nf.fmt||"";if(inp&&inp.selectionStart!=null){const p=inp.selectionStart;v=v.slice(0,p)+t+v.slice(inp.selectionEnd)}else v+=t;AV.nf.fmt=v.slice(0,40);apRender();return}
  if(a==="num-reset"){AV.nf=null;apRender();return}
  if(a==="nmgr-add"&&AV.nf){const have=(AV.nf.mgrs||[]).map(e=>({email:e}));const r=await F("orgPick",{max:5,have,title:"번호 담당"});if(!r)return;AV.nf.mgrs=r.map(p=>p.email);AV.nf.mgr_names=r.map(p=>p.name||p.email);apRender();toast("번호 담당을 골랐어요 — [번호 규칙 저장]을 눌러야 적용돼요");return}
  if(a==="nmgr-del"&&AV.nf){const di=+b.dataset.i;AV.nf.mgrs=(AV.nf.mgrs||[]).filter((_,i)=>i!==di);AV.nf.mgr_names=(AV.nf.mgr_names||[]).filter((_,i)=>i!==di);apRender();return}
  if(a==="num-save"&&AV.nf){const c=AV.nf;if(!String(c.fmt||"").includes("{SEQ}")){toast("번호 모양에 {SEQ}(순번)가 있어야 해요");return}
    const bad=[...Object.values(c.depts||{}),...Object.values(c.types||{})].filter(v=>v&&!apNumOk(v));if(bad.length){toast("코드는 한글 · 영문 · 숫자 1~8자로 적어 주세요");return}
    if(!await apAsk({title:"번호 규칙 저장",html:`앞으로 올리는 문서부터 <code>${esc(apNumSample(c,(st.me||{}).team_id,"trip",1))}</code> 모양으로 번호가 붙어요. 이미 붙은 번호는 그대로예요.`,ok:"저장"}))return;
    apRun(async()=>{await api.apprConfSave({num:{fmt:c.fmt,digits:+c.digits||3,depts:c.depts||{},types:c.types||{},mgrs:c.mgrs||[],mgr_names:c.mgr_names||[]}});await apprLoad(true);AV.nf=null},"번호 규칙을 저장했어요");return}
  if(a==="rules-save"){const X=r=>Object.assign(r.off?{off:true}:{},r.custom?{custom:true}:{}),R=(AV.rf||[]).map(r=>Object.assign(r.mode==="up"?{key:r.key,name:String(r.name||"").trim()||r.key,mode:"up",n:Math.max(1,Math.min(5,+r.n||2)),check:r.check||"",final:r.final||""}:{key:r.key,name:String(r.name||"").trim()||r.key,mode:"amt",steps:(r.steps||[]).map((s,j,A)=>({max:j<A.length-1?apNum(s.max):null,to:s.to})),check:r.check||"",final:r.final||""},X(r)));
    for(const r of R){const S=r.steps||[];for(let j=1;j<S.length-1;j++)if(S[j].max<=S[j-1].max){toast(`'${r.name}' 금액 구간이 작은 것부터 커지게 적어 주세요`);return}}
    if(!await apAsk({title:"전결 규정 저장",text:"저장하면 지금부터 올리는 문서에 적용돼요. 이미 결재 중인 문서는 그대로예요.",ok:"저장"}))return;
    const P={rules:R,depts:{acct:AV.rfAcct||[]},pilot_teams:AV.rfPilot||[]};if(!(XA.me||{}).rules){delete P.rules}if(AV.rfMods)P.mods=Object.assign({},(XA.conf||{}).mods||{},AV.rfMods);
    apRun(async()=>{await api.apprConfSave(P);AV.rf=null;AV.rfAcct=null;AV.rfPilot=null;AV.rfMods=null},"전결 규정을 저장했어요");return}
  const d=AV.doc&&apDoc(AV.doc);
  if(a==="print"&&d){apPrint(d);return}
  if(a==="submit"&&d){clearTimeout(AV.save);await apSave(d.id);const x=apDoc(d.id);
    if(!String(x.title||"").trim()){toast("제목을 적어 주세요");return}if(!String((x.data||{}).body||"").trim()){toast("내용을 적어 주세요");return}
    if(!(+x.amount>0)&&!await apAsk({title:"금액 없음",text:"금액이 0원이에요. 그대로 올릴까요?",ok:"그대로 올리기"}))return;
    apSubmitFlow(x,{title:"품의 결재 올리기",html:`${esc((apRule("draft_"+(x.cat||"gen"))||{}).name||"")} · <b>${apWon(x.amount)}</b>${(x.cc||[]).length?`<br>참조 ${esc((x.cc_names||[]).join(", "))}`:""}`});return}
  if(a==="del"&&d){if(!await apAsk({title:"지우기",text:"이 품의서를 지울까요?",ok:"지우기",danger:1}))return;apRun(async()=>{await api.apprDel(d.id);AV.doc=null},"지웠어요");return}}
function avChange(e){const t=e.target;
  if(t.dataset.nf==="digits"&&AV.nf){AV.nf.digits=+t.value;apRender();return}
  if(t.dataset.nf==="fmt"&&AV.nf)return;
  if(t.dataset.avsel){AV.sel[t.dataset.avsel]=t.checked;apRender();return}
  if(t.dataset.av==="selall"){(XA.docs||[]).filter(x=>apMyTurn(x)&&["ceo","final"].includes((x.line[x.step]||{}).k)).forEach(x=>AV.sel[x.id]=t.checked);apRender();return}
  if(t.dataset.rc2){const [i,k]=t.dataset.rc2.split("|");AV.rf[+i][k]=t.value;return}
  if(t.dataset.rs){avInput(e);return}
  if(t.dataset.rm){AV.rfMods=Object.assign({},AV.rfMods||((XA.conf||{}).mods)||{},{[t.dataset.rm]:t.checked});apRender();return}
  if(t.dataset.rt){const k=t.dataset.rt==="acct"?"rfAcct":"rfPilot";AV[k]=t.checked?[...new Set([...(AV[k]||[]),t.value])]:(AV[k]||[]).filter(x=>x!==t.value);return}
  if(t.dataset.f==="cat"){avInput(e);const p=$("apPrev"),d=apDoc(AV.doc);if(p&&d)p.innerHTML=apPrevHtml(d);return}
  avInput(e)}
function avInput(e){const t=e.target;
  if(t.dataset.nf==="fmt"&&AV.nf){AV.nf.fmt=t.value.replace(/\s/g,"");const p=document.querySelector(".ap-nprev");if(p){const tmp=document.createElement("div");tmp.innerHTML=apNumHtml();const np=tmp.querySelector(".ap-nprev");if(np)p.innerHTML=np.innerHTML}return}
  if(t.dataset.nd!=null&&AV.nf){AV.nf.depts=Object.assign({},AV.nf.depts);const v=t.value.trim();if(v)AV.nf.depts[t.dataset.nd]=v;else delete AV.nf.depts[t.dataset.nd];t.classList.toggle("bad",!!v&&!apNumOk(v));return}
  if(t.dataset.nt!=null&&AV.nf){AV.nf.types=Object.assign({},AV.nf.types);const v=t.value.trim();if(v)AV.nf.types[t.dataset.nt]=v;else delete AV.nf.types[t.dataset.nt];t.classList.toggle("bad",!!v&&!apNumOk(v));return}
  if(t.hasAttribute&&t.hasAttribute("data-av-nq")){AV.nq=t.value;clearTimeout(AV.nqT);AV.nqT=setTimeout(()=>{apRender();const x=document.querySelector("[data-av-nq]");if(x){x.focus();x.setSelectionRange(x.value.length,x.value.length)}},250);return}
  if(t.dataset.rn!=null){AV.rf[+t.dataset.rn].name=t.value;return}
  if(t.dataset.rn2!=null){AV.rf[+t.dataset.rn2].n=apNum(t.value)||2;return}
  if(t.dataset.rs){const [i,j,k]=t.dataset.rs.split("|"),s=AV.rf[+i].steps[+j];if(k==="max"){const n=apNum(t.value);if(e.type==="input")t.value=n?n.toLocaleString("ko-KR"):"";s.max=n}else s.to=t.value;return}
  const d=AV.doc&&apDoc(AV.doc);if(!d||!apMine(d)||!["draft","back"].includes(d.status)||!t.dataset.f)return;const k=t.dataset.f;
  if(k==="amount"){const n=apNum(t.value);if(e.type==="input"){const pos=t.value.length-t.selectionStart;t.value=n?n.toLocaleString("ko-KR"):"";try{const p=Math.max(0,t.value.length-pos);t.setSelectionRange(p,p)}catch(_){}}apPatch(d,x=>{x.amount=n});const p=$("apPrev");if(p)p.innerHTML=apPrevHtml(d);return}
  apPatch(d,x=>{if(k==="title"||k==="proj_name"||k==="cat")x[k]=t.value;else x.data=Object.assign({},x.data,{[k]:t.value})})}
// 참조자 칸 (v4.15.1 peopleBox — 이름으로 찾기 · Enter · 조직도 보조) → 바로 저장
document.addEventListener("pbchange",async e=>{const k=e.detail.key||"";if(!k.startsWith("cc:"))return;const id=k.slice(3);
  try{await api.apprSetCc(id,e.detail.sel.map(p=>p.email));await F("apprLoad",1);if(typeof XV!=="undefined"&&XV.open&&typeof xvRender==="function")xvRender();else if(typeof apRender==="function")apRender();if(typeof peopleBoxFocus==="function")peopleBoxFocus(k)}catch(x){toast(errText(x))}});
