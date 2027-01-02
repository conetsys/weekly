/* rhy:se Weekly Plan — 모든 사람이 쓰는 화면 (업무 작성·점검·공지·로그인) */
/* ---------- 기능 파일 연결 (v3.13.1) ----------
   오늘 이후 기능은 feat-*.js 따로 파일. core는 F("이름",...)로만 부름 → 기능 파일이 고장 나도 그 기능만 꺼지고 업무 쓰기 · 보고서는 그대로.
   기능 파일은 맨 끝에서 wkFeat("이름",{함수들})로 등록 (중간에 고장 나면 등록이 안 돼서 '없는 기능'으로 처리) */
const VSHOW=String(APP_VERSION),VGRP=VSHOW.split(".").slice(0,3).join(".");   // 화면에 네 자리 그대로 보임 (11/14 사용자 요청: 헷갈림). 바뀐 기록 묶음은 앞 세 자리(VGRP)
const WKF={},WK_FEATS={},WK_FEAT_NAMES={top:"위쪽 메뉴",push:"🔔 푸시 알림",chat:"💬 채팅 회의",appr:"✍ 결재",exp:"💳 경비 · 출장",date:"📅 날짜 입력",sales:"📈 Sales & Marketing",files:"📁 회사 자료실",ws:"▦ 바로가기",scope:"🧭 범위 배지",nav:"← 뒤로가기",its:"🧾 ITS",fair:"📐 FAIR 성적서",hr:"👤 인사 담당",pmco:"🤝 사업관리 팀 함께 쓰기",lab:"🧪 실험실",exec:"🔒 상위 조직장 공유",card:"📇 명함",wait:"📦 입고·회신 대기",mods:"🧩 기능 더하기",pull:"↺ 지난 업무 가져오기",account:"🔑 계정 (비밀번호 요청 · 팀원 추가)",peer:"👥 팀원끼리 일정 보기",share:"🤝 Co-work",mtab:"📱 휴대폰 화면",alerts:"🔔 알림",export:"💾 내 일정 내려받기",board:"💡 의견 보내기",dual:"🔀 겸직",proj:"📐 사업관리",cmt:"💬 대표이사 코멘트",find:"🔎 사람 찾기",org:"🏢 조직도 보기",quote:"🌿 이번 주의 글",meet:"📝 회의록"};
// 📖 기능별 사용법: 기능 파일이 자기 사용법을 함께 등록 → 사용법 화면이 모아서 보여 줌 (기능을 고치면 사용법도 같은 파일에서 고침)
const WK_GUIDE=[];function wkGuideAdd(feat,parts){WK_GUIDE.push(Object.assign({feat},parts))}
function wkFeat(feat,fns){WK_FEATS[feat]=true;for(const k in fns)WKF[k]={f:fns[k],feat}}
const wkFeatWarned={};
function wkFeatErr(feat,e){try{console.error("[rhy:se 기능 오류]",feat,e)}catch(_){}if(wkFeatWarned[feat])return;wkFeatWarned[feat]=1;setTimeout(()=>{try{toast(`${WK_FEAT_NAMES[feat]||feat}에 문제가 있어 잠시 꺼 두었어요. 업무 쓰기 · 보고서는 그대로 쓸 수 있어요.`)}catch(_){}},800)}
function F(name,...a){const x=WKF[name];if(!x)return undefined;try{return x.f(...a)}catch(e){wkFeatErr(x.feat,e);return undefined}}
const FA=(name,...a)=>{const v=F(name,...a);return Array.isArray(v)?v:[]};
const FS=(name,...a)=>{const v=F(name,...a);return typeof v==="string"?v:""};
let REPORT_BG="img/report-bg.jpg";


/* ================= 주간 업무 보고서 (별도 화면) =================
   팀원: 내 보고서 → 보고용 체크(업무에 report[주] 표시)
   팀장: 팀 보고서 → 최종 보고 체크(wk_reports) → PPT 내보내기
   금요일 작성 기준: 작성 주(W) = 보고서의 '지난주 실적', 다음 주(N) = '이번주 계획' */
let RP_DEPTS=["영업","구매","생산기술","가공","연구소","생산본부","원가관리","고객품질","구미기술","경영지원"];
var rp={open:false,tab:"mine",week:null,final:null,finalFor:"",saving:0,busy:false};

const CATS=["수검","출장검사","성적서","고객사 대응","불량·클레임","시정조치","품보","심사·감사","기타"];
// 📅 회의 업무는 공통 정보를 비워 두므로 화면에서만 '회의' · 장소로 보여 줌 (v3.28.0)
const wkIsMeet=it=>!!(it&&it.meet&&it.meet.on);
const wkCat=it=>it.category||(wkIsMeet(it)?"📅 회의":"");
const wkProj=it=>it.project||(wkIsMeet(it)?(it.meet.place||"회의"):"");
const DEFAULT_LISTS={members:[],customers:["한화시스템","STX엔진","한화에어로스페이스","미래시스템","유니온","동아일렉콤","머큐리","국방기술진흥연구소","기타업체","내부"],vendors:[],cats:[...CATS]};
// 3주 간트 보기: 코드와 데이터는 그대로 두고 화면에서만 숨김 (다시 보이게 하려면 true)
const PALETTE_N=12;
// 공휴일 (날짜만 빨간색) — 출처: kholidayz.com 2026·2027
const HOLIDAYS=new Set(["2026-01-01","2026-02-16","2026-02-17","2026-02-18","2026-03-01","2026-03-02","2026-05-01","2026-05-05","2026-05-24","2026-05-25","2026-06-03","2026-06-06","2026-07-17","2026-08-15","2026-08-17","2026-09-24","2026-09-25","2026-09-26","2026-10-03","2026-10-05","2026-10-09","2026-12-25",
"2027-01-01","2027-02-06","2027-02-07","2027-02-08","2027-02-09","2027-03-01","2027-05-01","2027-05-03","2027-05-05","2027-05-13","2027-06-06","2027-07-17","2027-07-19","2027-08-15","2027-08-16","2027-09-14","2027-09-15","2027-09-16","2027-10-03","2027-10-04","2027-10-09","2027-10-11","2027-12-25","2027-12-27"]);
// 담당자 색: 목록 관리에서 고른 색 + 아직 안 고른 사람은 남은 색을 차례로
function personColors(){
  const ex=st.lists.colors||{},out={},used=new Set();
  st.lists.members.forEach(m=>{const c=ex[m];if(Number.isInteger(c)&&c>=0&&c<PALETTE_N&&!used.has(c)){out[m]=c;used.add(c)}});
  let k=0;st.lists.members.forEach(m=>{if(out[m]!=null)return;while(used.has(k%PALETTE_N)&&used.size<PALETTE_N)k++;out[m]=k%PALETTE_N;used.add(k%PALETTE_N);k++});
  return out;
}
const pcol=(map,name)=>map[name]!=null?map[name]:PALETTE_N-1;
const catsList=()=>st.lists.cats&&st.lists.cats.length?st.lists.cats:CATS;
const LIST_INFO={projects:{label:"대상사업",field:"project",hint:"",ph:"새 대상사업"},members:{label:"팀원 색",field:"owner",hint:"팀원 명단은 운영 관리자(팀원 추가는 팀장도)가 관리해요. 여기서는 내 색만 고를 수 있고, 고른 색은 모두에게 똑같이 보여요.",ph:""},
  customers:{label:"고객사",field:"customer",hint:"'내부'는 고객사가 없는 팀 내부 업무용이라 지울 수 없어요.",ph:"새 고객사 이름"},
  vendors:{label:"협력사",field:"vendor",hint:"업무를 쓸 때 협력사 칸에서 고르는 목록이에요. 가나다순으로 보여요.",ph:"새 협력사 이름"},
  cats:{label:"구분",field:"category",hint:"업무를 쓸 때 고르는 구분이에요. ↑↓로 고르는 순서를 바꿀 수 있어요.",ph:"새 구분 이름"},
  reasons:{label:"미룬 이유",field:"",hint:"업무 종료일을 뒤로 미룰 때 눌러서 고르는 이유예요. 나만 쓰는 목록이라 자유롭게 바꿔도 돼요.",ph:"새 이유"},
  waitTypes:{label:"대기 종류",field:"",hint:"📦 입고·회신 대기에서 고르는 종류예요. 나만 쓰는 목록이라 자유롭게 바꿔도 돼요.",ph:"새 종류 (예: 샘플 입고)"}};
const WHY0=["고객 요청","자료·회신 대기","우선순위 변경","예상보다 오래 걸림","기타"];
const $=id=>document.getElementById(id);
/* ---------- 부드러운 전환 (v3.6.2) ----------
   · 열릴 때: CSS 애니메이션 (base.css 의 '부드러운 전환')
   · 닫힐 때: 창을 바로 숨기고, 똑같이 생긴 '잔상'을 잠깐 남겨 흐려지게 함 → 코드 흐름은 그대로, 눈에만 부드럽게
   · 화면 안 내용이 바뀔 때: wkIn(요소, 방향) 으로 옆에서 밀려 들어오거나 살짝 겹쳐 바뀜 */
const wkCalm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const WK_FX_SEL=".modal,.mscrim,.scrim,.drawer,.umenu-pop,.pop,.vpop,.toast,.admin,.rpk";
/* v4.13 어두운 막(#mscrim): 창을 닫을 때마다 이것만 부름 — 진짜로 열린 창(.modal)이 하나도 없으면 걷음.
   닫히며 사라지는 중인 복사본(.wkghost)은 세지 않음 (조직도를 닫아도 막이 남던 원인). 막을 보이게 하는 일은 하지 않음. */
function wkScrimSync(){const s=$("mscrim");if(!s||s.hidden)return;if(![...document.querySelectorAll(".modal")].some(m=>!m.hidden&&!m.classList.contains("wkghost")))s.hidden=true}
const WK_OUT={modal:[{opacity:1,scale:1},{opacity:0,scale:.97}],drawer:[{opacity:1,transform:"none"},{opacity:0,transform:"translateX(28px)"}],
  sheet:[{opacity:1,transform:"none"},{opacity:0,transform:"translateY(28px)"}],fade:[{opacity:1},{opacity:0}],pop:[{opacity:1,scale:1},{opacity:0,scale:.96}]};
function wkGhost(el){
  const c=el.matches(".modal")?"modal":el.matches(".drawer")?"drawer":el.matches(".umenu-pop,.pop,.vpop,.rpk")?"pop":"fade";
  const g=el.cloneNode(true);g.removeAttribute("id");g.setAttribute("aria-hidden","true");g.inert=true;
  Object.assign(g.style,{pointerEvents:"none",animation:"none"});g.querySelectorAll("[id]").forEach(x=>x.removeAttribute("id"));
  const sc=el.scrollTop;el.after(g);g.scrollTop=sc;
  g.classList.add("wkghost");const fx=F("ghostFx",el,c);   // 기능이 닫힘 모양을 바꿀 수 있게 (휴대폰: 오른쪽으로 밀려 나감)
  const a=g.animate(fx?fx.k:WK_OUT[c],fx?fx.o:{duration:c==="fade"?200:170,easing:"cubic-bezier(.4,0,1,1)",fill:"forwards"});a.onfinish=a.oncancel=()=>g.remove();setTimeout(()=>g.remove(),600)}
(()=>{const d=Object.getOwnPropertyDescriptor(HTMLElement.prototype,"hidden");if(!d||!d.set)return;
  Object.defineProperty(HTMLElement.prototype,"hidden",{configurable:true,enumerable:d.enumerable,get(){return d.get.call(this)},
    set(v){try{if(v&&!d.get.call(this)&&this.isConnected&&this.animate&&!wkCalm()&&this.matches(WK_FX_SEL)&&this.getClientRects().length)wkGhost(this)}catch(_){}d.set.call(this,v)}})})();
// 화면 안 내용이 바뀔 때: dir -1(왼쪽에서) · 1(오른쪽에서) · 0(제자리에서 살짝 겹쳐)
function wkIn(el,dir){if(!el||el.hidden||!el.animate||wkCalm())return;el.getAnimations().forEach(a=>a.id==="wkIn"&&a.cancel());
  const a=el.animate(dir?[{transform:`translate3d(${dir*26}px,0,0)`,opacity:0},{transform:"none",opacity:1}]:[{opacity:.25},{opacity:1}],{duration:dir?340:240,easing:"cubic-bezier(.22,1,.36,1)"});a.id="wkIn"}
const wkCur=()=>st.view==="review"?$("reviewView"):$({month:"monthView",table:"tableView",list:"listView",share:"shareView"}[st.layout])||$("writeView");
const pad=n=>String(n).padStart(2,"0");
const keyOf=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parseKey=k=>{const [y,m,d]=k.split("-").map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const mondayOf=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const rangeOf=k=>{const m=parseKey(k),f=addDays(m,4);return `${m.getFullYear()}.${pad(m.getMonth()+1)}.${pad(m.getDate())} ~ ${pad(f.getMonth()+1)}.${pad(f.getDate())}`};
const shortRange=k=>{const m=parseKey(k),f=addDays(m,4);return `${pad(m.getMonth()+1)}.${pad(m.getDate())}–${pad(f.getMonth()+1)}.${pad(f.getDate())}`};
const shortDate=s=>{if(!s)return"";const [,m,d]=s.split("-");return `${+m}/${+d}`};
const weeksBetween=(a,b)=>Math.round((parseKey(b)-parseKey(a))/6048e5);
// 찾기 칸 다시 그리기 (v3.27.0.2): 한글 조합 중이면 미루고, 입력이 멈춘 뒤 한 번만 → '이ㅓ' 처럼 다음 글자가 깨지지 않게
const WK_IME={on:false,t:{}};
document.addEventListener("compositionstart",()=>{WK_IME.on=true},true);
document.addEventListener("compositionend",()=>{WK_IME.on=false},true);
function wkTypeLater(key,fn,ms){clearTimeout(WK_IME.t[key]);if(WK_IME.on){const again=()=>{document.removeEventListener("compositionend",again,true);setTimeout(()=>wkTypeLater(key,fn,ms),0)};document.addEventListener("compositionend",again,true);return}const run=()=>{if(WK_IME.on){WK_IME.t[key]=setTimeout(run,200);return}fn()};WK_IME.t[key]=setTimeout(run,ms||250)}
// 다시 그린 뒤 같은 칸 · 같은 글자 위치로
function wkRefocus(id,pos){const q=$(id);if(q&&document.activeElement!==q){q.focus();try{q.setSelectionRange(pos,pos)}catch(_){}}}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* 모든 모듈 화면 머리 왼쪽 (v4.9, 12/21 사용자: "모듈마다 rhy:se 가기 · 뒤로가기 위치와 모양이 달라 — 통일")
   [rhy:se 로고] [← 뒤로] 모듈 이름 › 위치 …  — 로고 = 주간 업무로(home 속성의 단추를 누름), 뒤로 = 앞 화면(기록 없으면 home)
   wkHead({home:'data-mpa="close"', ico:"📝", name:"회의록", nameAt:'data-…' (모듈 이름을 누르면 그 첫 화면), path:[["목록",'data-…'],["이 문서"]]}) */
const WK_LOGO='<svg viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#0A0E0C"/><rect x="76" y="76" width="360" height="360" rx="86" fill="none" stroke="#F4F7F6" stroke-width="30"/><g transform="translate(134,168) scale(1.6267)"><circle cx="12" cy="62" r="16" fill="#F4F7F6"/><path d="M12 62 H48 L60 22 L76 86 L90 46 L98 62 H138" fill="none" stroke="#F4F7F6" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><circle cx="138" cy="62" r="16" fill="#F4F7F6"/></g></svg>';
function wkHead(o){const P=(o.path||[]).filter(x=>x&&x[0]);
  const nm=`<span class="wkh-ico" aria-hidden="true">${o.ico||""}</span>${esc(o.name)}${o.sub?` <small>${esc(o.sub)}</small>`:""}`;
  return `<span class="wkh"><button type="button" class="wkh-logo" ${o.home} title="rhy:se 주간 업무로">${WK_LOGO}<span>rhy:se</span></button>`+
    `<button type="button" class="wkh-back" data-wkback="1" title="앞 화면으로 (브라우저 뒤로가기와 같아요)">← 뒤로</button>`+
    `<nav class="wkh-path" aria-label="지금 위치">${o.nameAt&&P.length?`<button type="button" class="wkh-m" ${o.nameAt}>${nm}</button>`:`<b class="wkh-m">${nm}</b>`}`+
    P.map((x,i)=>`<span class="wkh-sep" aria-hidden="true">›</span>${x[1]&&i<P.length-1?`<button type="button" class="wkh-c" ${x[1]}>${esc(x[0])}</button>`:`<span class="wkh-c cur">${esc(x[0])}</span>`}`).join("")+`</nav></span>`}
document.querySelectorAll(".wkh-slot[data-wkh]").forEach(x=>{try{x.outerHTML=wkHead(JSON.parse(x.dataset.wkh))}catch(_){}});   // index.html 안의 고정 머리(보고서 · 관리)
document.addEventListener("click",e=>{const w=e.target.closest("[data-wkclick]");if(w){const t=$(w.dataset.wkclick);if(t)t.click();return}});
document.addEventListener("click",e=>{const b=e.target.closest("[data-wkback]");if(!b)return;e.preventDefault();
  if(typeof NAV!=="undefined"&&NAV.idx>0){history.back();return}
  const h=b.closest(".wkh")&&b.closest(".wkh").querySelector(".wkh-logo");if(h)h.click()});
const todayKey=keyOf(new Date());
const CUR=keyOf(mondayOf(new Date()));
const prevKey=k=>keyOf(addDays(parseKey(k),-7));
const nextKey=k=>keyOf(addDays(parseKey(k),7));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};

const st={items:[],loaded:false,lists:DEFAULT_LISTS,week:CUR,owner:store.get("wk-owner")||"전체",cat:"전체",cust:"전체",status:null,q:"",
  view:store.get("wk-view")==="review"?"review":"write",moreOpen:false,layout:(v=>v==="cal"||v==="month"?"month":v==="gantt"?"month":v==="list"?"list":v==="share"?"share":"table")(store.get("wk-layout")),month:null,mSel:null,doneMode:["hide","recent","all"].includes(store.get("wk-done"))?store.get("wk-done"):(store.get("wk-alldone")==="1"?"all":"recent"),canWrite:true,db:null,editing:null,popFor:null,me:null,team:null,teams:[],people:[]};
const isMine=it=>!!it&&!!st.me&&it._email===st.me.email;
const canEdit=it=>isMine(it)&&!it.co;   // 🤝 Co-work 로 넣은 계획(it.co)은 보낸 사람 것 → 보기 전용
const isMineId=id=>canEdit(st.items.find(i=>i._id===id));
/* 🔀 겸직 (v3.20.0): 주 소속 + 겸직 팀 하나. 겸직 팀 화면도 내 팀처럼 쓰고 봄 */
const myTeams=()=>st.me?[st.me.team_id,st.me.extra_team].filter((t,i,a)=>t&&a.indexOf(t)===i):[];
const isMyTeam=t=>myTeams().includes(t);
const canAddHere=()=>!!st.me&&isMyTeam(st.team);
/* 조직장 보기 (v3.11.0): 본부장·대표이사는 하부 팀을 '볼 수만' 있음. st.vteams = 서버가 알려준 볼 수 있는 팀 */
// v4.3.0.3: 운영 관리자(is_admin)는 업무 데이터를 보지 않음 — 내 팀 · 위 조직 규칙만 (12/1 결정)
/* 조직장 호칭 (1/2 사용자: "왜 본부장한테 팀장 표시가 되냐") — 역할이 leader 인 사람을 '팀장'으로 못 박지 않고 조직도 자리 이름으로: 칸의 직책 → 조직 종류+장(본부장 · 연구소장 · 파트장) */
function wkUnitHeadTitle(u){const t=u&&u.head&&String(u.head.title||"").trim();if(t&&t!=="-")return t;const lv=String((u&&u.level)||"").trim();return lv?(/장$/.test(lv)?lv:lv+"장"):(u&&u.team_id?"팀장":"조직장")}
function wkLeadTitle(email,team,units){const U=units||st.units||[],em=String(email||"").toLowerCase(),mine=U.filter(u=>u.head&&String(u.head.email||"").toLowerCase()===em);
  const u=mine.find(x=>team&&x.team_id===team)||mine.find(x=>x.team_id)||mine[0];return u?wkUnitHeadTitle(u):"팀장"}
const canViewTeam=t=>!!st.me&&(isMyTeam(t)||(st.vteams||[]).includes(t));
const isBoss=()=>!!st.me&&((st.me.role==="leader"&&st.team===st.me.team_id)||(st.vteams||[]).includes(st.team));
function teamTree(){   // 조직도 순서대로 팀 + "상위 조직 › 팀" 이름
  const U=st.units||[],kids=pid=>U.filter(u=>(u.parent_id||null)===pid).sort((a,b)=>(a.sort||0)-(b.sort||0)||String(a.name).localeCompare(b.name,"ko"));
  const out=[],seen=new Set(),walk=(pid,path)=>kids(pid).forEach(u=>{if(u.team_id&&!seen.has(u.team_id)){seen.add(u.team_id);const t=st.teams.find(x=>x.id===u.team_id);if(t)out.push({id:t.id,label:(path.length?path[path.length-1]+" › ":"")+t.name})}walk(u.id,u.team_id?path:[...path,u.name])});
  walk(null,[]);st.teams.forEach(t=>{if(!seen.has(t.id))out.push({id:t.id,label:t.name})});return out}

/* ---------- derived rows ---------- */
function buildRows(){
  const W=st.week,P=prevKey(W),N=nextKey(W);
  const out=[];
  for(const it of st.items){
    const w=it.weeks||{};
    let prev=w[P]||null,prevWk=P;
    if(!prev){const ks=Object.keys(w).filter(k=>k<P).sort();if(ks.length){prevWk=ks[ks.length-1];prev=w[prevWk]}}
    let cur=w[W]||null;
    if(!cur&&prev&&prev.status!=="완료")cur={task:prev.task,due:prev.due,status:prev.status,memo:"",carried:true,start:prev.start,plan:prev.plan,chg:prev.chg};
    const nxt=w[N]||null;
    if(!cur&&!w[P]&&!nxt&&!FA("openWaits",it).length){
      // 끝난 일: 실제 이번주 기준 최근 2주 안에 끝난 건 앞으로의 주에서도 보이고, 스위치를 켜면 전부 보임
      if(!prev)continue;
      const anchorP=prevKey(W<CUR?W:CUR);
      if(!(st.doneMode==="all"||prevWk>=anchorP))continue;
    }
    const late=!it.co&&!!(cur&&cur.due&&cur.due<todayKey&&cur.status!=="완료");   // Co-work 계획은 내 목표가 아님
    // 대기 연속 주수
    let waitN=0;
    if(cur&&cur.status==="대기"){
      const ks=Object.keys(w).filter(k=>k<=W).sort().reverse();
      let start=W;
      for(const k of ks){if(w[k].status==="대기")start=k;else break}
      waitN=weeksBetween(start,W)+1;
    }
    const isNew=!!it.createdAt&&keyOf(mondayOf(new Date(it.createdAt)))===W;
    out.push({it,prev,prevWk,stale:!!prev&&prevWk!==P,cur,nxt,late,waitN,isNew});
  }
  const mi=n=>{const i=st.lists.members.indexOf(n);return i<0?999:i};
  // 담당자 안에서: 남은 일을 '언제까지'가 가까운 순으로, 끝난 일은 맨 아래
  // 0: 남은 일, 1: 이번주에 완료한 일, 2: 그 전에 끝난 일
  const doneGrp=r=>(r.cur&&r.cur.status!=="완료")||(!r.cur&&r.nxt)?0:(r.cur&&r.cur.status==="완료")?1:2;
  const dueOf=r=>(r.cur&&r.cur.status!=="완료"&&r.cur.due)||(!r.cur&&r.nxt&&r.nxt.due)||(r.cur&&r.cur.due)||(r.prev&&r.prev.due)||"9999-12-31";
  out.sort((a,b)=>mi(a.it.owner)-mi(b.it.owner)||(a.it.owner||"").localeCompare(b.it.owner||"","ko")||doneGrp(a)-doneGrp(b)||dueOf(a).localeCompare(dueOf(b))||(a.it.owner||"").localeCompare(b.it.owner||"","ko")||(a.it.customer||"").localeCompare(b.it.customer||"","ko")||(a.it.project||"").localeCompare(b.it.project||"","ko")||(a.it.po||"").localeCompare(b.it.po||""));
  return out;
}
function passFilters(r,ignoreStatus){
  const it=r.it;
  if(st.owner!=="전체"&&it.owner!==st.owner)return false;
  if(st.cat!=="전체"&&it.category!==st.cat)return false;
  if(st.cust!=="전체"&&it.customer!==st.cust)return false;
  if(st.q){const hay=[it.project,it.part,it.po,it.vendor,it.customer,r.cur&&r.cur.task,r.prev&&r.prev.task,r.nxt&&r.nxt.task].join(" ").toLowerCase();if(!hay.includes(st.q.toLowerCase()))return false}
  if(!ignoreStatus&&st.status){
    if(st.status==="이월")return !!(r.cur&&r.cur.carried);
    if(st.status==="신규")return r.isNew;
    if(st.status==="기한 지남")return r.late;
    if(st.status==="오래 대기")return r.waitN>=2;
    return !!(r.cur&&r.cur.status===st.status);
  }
  return true;
}
const pill=(s,sm)=>s?`<span class="pill ${esc(s)}${sm?" sm":""}">${esc(s)}</span>`:"";
const vendorHtml=v=>v==="확인 필요"?`<span class="ck">협력사 미입력</span>`:esc(v);

/* ---------- render ---------- */
function render(){
  if(typeof rp!=="undefined"&&rp&&rp.open){renderReport();return}
  F("mobPre");   // 📱 휴대폰 화면: 캘린더 · 내 일정으로
  const W=st.week,P=prevKey(W);
  const diff=weeksBetween(CUR,W);
  $("weekTitle").textContent=diff===0?"이번주":diff<0?`${-diff}주 전`:`${diff}주 후`;
  $("weekRange").textContent=rangeOf(W);
  $("tab-write").setAttribute("aria-selected",st.view==="write");$("tab-review").setAttribute("aria-selected",st.view==="review");
  $("writeView").hidden=st.view!=="write";$("reviewView").hidden=st.view!=="review";
  const owners=["전체",...st.lists.members];
  paintOwnerChips(owners);F("dualPaint");F("projPaint");F("orgPaint");F("quotePaint");F("meetPaint");F("chPaint");F("cardPaint");F("fairPaint");F("itsPaint");F("execPaint");F("labPaint");F("mobRender");
  fillSelect($("catFilter"),["전체",...new Set([...catsList(),...st.items.map(i=>i.category).filter(Boolean)])],st.cat);
  fillSelect($("custFilter"),["전체",...new Set([...st.lists.customers,...st.items.map(i=>i.customer).filter(Boolean)])],st.cust);
  const nf=(st.cat!=="전체")+(st.cust!=="전체");
  $("moreBtn").textContent=nf?`필터 ${nf}`:"필터";
  $("moreBtn").setAttribute("aria-expanded",st.moreOpen);$("moreFilters").hidden=!st.moreOpen;

  document.querySelectorAll("[data-done]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.done===st.doneMode));
  const all=buildRows();
  const base=all.filter(r=>passFilters(r,true));
  if(st.view==="review"){renderReview(base);return}

  const cnt={진행:0,대기:0,완료:0,"신규":0,"이월":0,"기한 지남":0,"오래 대기":0};
  for(const r of base){if(r.cur)cnt[r.cur.status]++;if(r.isNew)cnt["신규"]++;if(r.cur&&r.cur.carried)cnt["이월"]++;if(r.late)cnt["기한 지남"]++;if(r.waitN>=2)cnt["오래 대기"]++}
  const cls={진행:"prog",대기:"wait",완료:"done","신규":"new","이월":"need","기한 지남":"late","오래 대기":"wait"};
  $("summary").innerHTML=Object.keys(cnt).map(k=>`<button class="stat ${cls[k]}" aria-pressed="${st.status===k}" data-status="${esc(k)}"><b class="mono">${cnt[k]}</b><span>${esc(k)}</span></button>`).join("")+(st.status?`<button class="btn ghost" data-status="">전체 보기</button>`:"");
  $("sampleBanner").hidden=true;
  $("clearSamples").disabled=!st.canWrite;

  // header
  const N=nextKey(W),isCur=W===CUR;
  $("thead").innerHTML="";
  const headRow=`<tr class="group ghead"><th><b>업무</b>사업 · 품목 · 협력사</th>
    <th class="sep"><b>${isCur?"지난주":"이전 주"}</b><span class="mono">${shortRange(P)}</span></th>
    <th class="sep wk"><b>${isCur?"이번주":"선택한 주"}</b><span class="mono">${shortRange(W)}</span></th>
    <th class="sep nx"><b>${isCur?"다음주":"다음 주"}</b><span class="mono">${shortRange(N)}</span></th></tr>`;
  const cols=4;
  if(!st.loaded)return;
  const shown=base.filter(r=>passFilters(r,false));
  // 끝난 일 숨기기: 이번주 완료 + 예전에 끝난 일 (단, '완료' 요약을 눌렀을 때는 보여줌)
  const isDoneRow=r=>!FA("openWaits",r.it).length&&((r.cur&&r.cur.status==="완료")||(!r.cur&&!r.nxt));
  const rows=st.doneMode==="hide"&&st.status!=="완료"?shown.filter(r=>!isDoneRow(r)):shown;
  const extra=[...new Set(rows.map(r=>r.it.owner).filter(o=>o&&!st.lists.members.includes(o)))];
  const groups=st.owner!=="전체"?[st.owner]:[...st.lists.members,...extra];
  document.querySelectorAll("[data-layout]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.layout===st.layout));
  if(st.layout==="share"&&!WKF.renderShare)st.layout="list";
  $("tableView").hidden=st.layout!=="table";$("monthView").hidden=st.layout!=="month";$("listView").hidden=st.layout!=="list";$("shareView").hidden=st.layout!=="share";F("shareBtnPaint");

  $("weekNav").hidden=false;$("thisWeek").textContent=st.layout==="month"?"이번달로":"이번주로";$("prevWeek").setAttribute("aria-label",st.layout==="month"?"이전 달":"이전 주");$("nextWeek").setAttribute("aria-label",st.layout==="month"?"다음 달":"다음 주");
  if(st.layout==="month"){renderMonth();if(typeof fitMonth==="function")fitMonth();return}
  if(st.layout==="list"){renderList(rows);return}
  if(st.layout==="share"){F("renderShare");return}
  let html="";const pc=personColors();
  for(const o of groups){
    const rs=rows.filter(r=>r.it.owner===o);
    if(st.status&&!rs.length)continue;
    const hiddenN=shown.filter(r=>r.it.owner===o).length-rs.length;
    const bc={p:0,w:0,d:0,l:0};shown.filter(r=>r.it.owner===o).forEach(r=>{if(r.cur){if(r.cur.status==="진행")bc.p++;else if(r.cur.status==="대기")bc.w++;else bc.d++}if(r.late)bc.l++});
    html+=`${html?`<tr class="ggap"><td colspan="${cols}"></td></tr>`:""}<tr class="band"><td colspan="${cols}"><div class="bin"><span class="bn"><i class="pdot" style="background:var(--pc${pcol(pc,o)})"></i>${esc(o)}</span><span class="bc"><span class="p"><b>${bc.p}</b>진행</span><span class="w"><b>${bc.w}</b>대기</span><span class="d"><b>${bc.d}</b>완료</span>${bc.l?`<span class="l"><b>${bc.l}</b>기한 지남</span>`:""}</span>${canAddHere()&&o===st.me.name?`<button class="addbtn sm" type="button" data-add="${esc(o)}"><b>+</b>업무 추가</button>`:""}${hiddenN?`<span class="hid">끝난 일 ${hiddenN}건 숨김</span>`:""}</div></td></tr>${headRow}`;
    rs.forEach((r,i)=>{html+=rowHtml(r,i===0)});
    html+=`<tr class="addrow"><td colspan="${cols}">${canAddHere()&&o===st.me.name
      ?`<button class="addbtn" type="button" data-add="${esc(o)}"><b>+</b>${rs.length?"업무 추가":"첫 업무 추가"}</button>`
      :`<span class="dim">${rs.length?"":"표시할 업무가 없어요"}</span>`}</td></tr>`;
  }
  if(!html)html=st.me&&st.me.is_admin&&!st.me.team_id?`<tr><td colspan="${cols}" class="empty"><b>운영 관리 계정이에요</b>직원 업무는 보지 않아요. 회사 설정 · 사람 · 조직 · 공지는 👤 내 이름 › ⚙ 관리에서 해요.</td></tr>`:`<tr><td colspan="${cols}" class="empty"><b>조건에 맞는 업무가 없어요</b>위의 '전체 보기'를 누르거나 필터를 바꿔보세요.</td></tr>`;
  $("rows").innerHTML=html;
}
/* ---------- 월 달력 보기 ---------- */
// 화면(데스크톱/휴대폰)과 계산을 나눠둠: monthModel()이 데이터를, renderMonth()가 그리기를 맡음
function itemPass(it){
  const mp=F("mobPeople");if(mp){if(!mp.includes(it.owner))return false}   // 📱 휴대폰 '함께 보기'
  else if(st.owner!=="전체"&&it.owner!==st.owner)return false;
  if(st.cat!=="전체"&&it.category!==st.cat)return false;
  if(st.cust!=="전체"&&it.customer!==st.cust)return false;
  if(st.q){const w=it.weeks||{};const hay=[it.project,it.part,it.po,it.vendor,it.customer,...Object.values(w).map(e=>e.task)].join(" ").toLowerCase();if(!hay.includes(st.q.toLowerCase()))return false}
  return true;
}
function monthEvents(){
  const ev=[];
  for(const it of st.items){
    if(!itemPass(it))continue;
    const w=it.weeks||{},ks=Object.keys(w).sort();
    const lastK=ks.filter(k=>k<=CUR).pop();
    ks.forEach(wk=>{
      const e=w[wk];if(!e||!e.task)return;
      const fri=keyOf(addDays(parseKey(wk),4));
      const wIso=writtenOf(it,e,wk);
      let start=e.start||(e.planned||!wIso?wk:keyOf(new Date(wIso)));if(start<wk)start=wk;
      let end=e.due||fri;
      // 다음 주 기록이 있으면 이 주 막대는 그 주 전날까지만 (기한이 다음 주로 넘어가도 다음 주 기록이 이어받음 — 다음 주에 완료했는데 지난주 '진행' 막대가 겹쳐 남던 문제, v3.31.0.2)
      {const nk=ks.find(k=>k>wk);if(nk){const cap=keyOf(addDays(parseKey(nk),-1));if(end>cap)end=cap}}
      const done=e.status==="완료"||ks.some(k=>k>wk&&w[k]&&w[k].status==="완료");   // 나중 주에 완료했으면 지난 주 막대도 취소선 (v3.31.0.2)
      const late=!it.co&&!done&&e.due&&e.due<todayKey&&wk===lastK&&!w[CUR];
      const lateCur=!it.co&&!done&&e.due&&e.due<todayKey&&wk===CUR;
      if(lateCur)end=todayKey;
      // 기한이 이 주보다 앞인데 이 주에 완료한 일(늦게 끝냄): 지난주로 옮기지 말고 이 주에 끝낸 날 칸에 (v3.31.0.3)
      if(end<wk&&e.status==="완료"){const dd=e.done_at&&e.done_at>=wk&&e.done_at<=keyOf(addDays(parseKey(wk),6))?e.done_at:wk;start=end=dd}
      if(end<start)start=end;
      ev.push({it,e,wk,start,end,done,late:lateCur,planned:!!e.planned&&wk>CUR,written:wIso});
      if(late){ // 지난주에서 끝나지 않고 넘어온 일: 이번주 월요일 ~ 오늘
        ev.push({it,e:Object.assign({},e,{carried:true}),wk:CUR,start:CUR,end:todayKey<CUR?CUR:todayKey,done:false,late:true,planned:false,carried:true});
      }
    });
  }
  return st.doneMode==="hide"?ev.filter(x=>!x.done):ev;
}
function monthModel(){
  const today=new Date();
  if(!st.month)st.month=keyOf(new Date(today.getFullYear(),today.getMonth(),1));
  const m1=parseKey(st.month),y=m1.getFullYear(),mo=m1.getMonth();
  const dim=new Date(y,mo+1,0).getDate(),lead=m1.getDay();
  const gridStart=addDays(m1,-lead),nWeeks=Math.ceil((lead+dim)/7);
  const evs=monthEvents().sort((a,b)=>(a.done-b.done)||a.start.localeCompare(b.start)||b.end.localeCompare(a.end));
  const weeks=[];
  for(let r=0;r<nWeeks;r++){
    const days=[...Array(7)].map((_,i)=>keyOf(addDays(gridStart,r*7+i)));
    const rs=days[0],re=days[6];
    const segs=[],lanes=[];
    evs.forEach(x=>{
      if(x.end<rs||x.start>re)return;
      const s=days.indexOf(x.start<rs?rs:x.start),t=days.indexOf(x.end>re?re:x.end);
      // 빈 줄 찾기: 그 날짜 칸이 비어 있는 줄이면 위쪽부터 채움 (완료한 일이 뒤에 와도 빈 칸에 들어가게 — 비어 있는데 '+N건'으로 숨던 문제, v3.31.0.3)
      let li=lanes.findIndex(l=>l.every(([a,b])=>t<a||s>b));if(li<0){li=lanes.length;lanes.push([])}lanes[li].push([s,t]);
      segs.push({x,s,t,lane:li,contL:x.start<rs,contR:x.end>re});
    });
    weeks.push({days,segs,lanes:lanes.length});
  }
  return {y,mo,weeks,evs};
}
function eventsOn(evs,day){return evs.filter(x=>x.start<=day&&x.end>=day)}
function renderMonth(){
  const M=monthModel(),pc=personColors(),MAXL=st.mLanes??3;   // 한 주 줄에 보이는 일정 칸 수 (fitMonth 가 화면 높이에 맞춰 정함)
  const one=st.owner!=="전체";
  const dow=["일","월","화","수","목","금","토"];
  if(!st.mSel||!st.mSel.startsWith(`${M.y}-${pad(M.mo+1)}`))st.mSel=todayKey.startsWith(`${M.y}-${pad(M.mo+1)}`)?todayKey:`${M.y}-${pad(M.mo+1)}-01`;
  const segHtml=(g)=>{const x=g.x,c=pcol(pc,x.it.owner);
    const label=`${FS("coMark",x.it)}${x.carried?"↻ ":""}${one?"":x.it.owner+" · "}${x.e.task}`;
    const tip=`${x.it.owner} · ${x.it.project}${x.it.part?" "+x.it.part:""}\n${x.e.task}\n${x.written?shortDate(keyOf(new Date(x.written)))+" 작성 → ":""}~${shortDate(x.e.due)||"기한 없음"} · ${x.planned?"다음주 계획":x.e.status}${x.late?" · 기한 지남":""}`;
    return `<button type="button" class="mseg${x.done?" done":""}${x.late?" late":""}${x.planned?" planned":""}${g.contL?" cl":""}${g.contR?" cr":""}" data-id="${esc(x.it._id)}" title="${esc(tip)}" style="--c:var(--pc${c});--b:var(--pb${c});left:calc(${g.s} * 100% / 7 + 2px);width:calc(${g.t-g.s+1} * 100% / 7 - 4px);top:calc(${g.lane} * var(--lh))">${x.late?'<b class="lmark">!</b>':""}${esc(label)}</button>`};
  let grid="";
  M.weeks.forEach(w=>{
    const shownL=Math.min(w.lanes,MAXL);
    const cells=w.days.map((d,i)=>{
      const dt=parseKey(d),other=dt.getMonth()!==M.mo,red=i===0||HOLIDAYS.has(d);
      const hidden=w.segs.filter(g=>g.lane>=MAXL&&g.s<=i&&g.t>=i).length;
      const n=w.segs.filter(g=>g.s<=i&&g.t>=i).length;
      return `<button type="button" class="mday${other?" other":""}${d===todayKey?" today":""}${d===st.mSel?" sel":""}" data-day="${d}" aria-label="${dt.getMonth()+1}월 ${dt.getDate()}일 일정 ${n}건"><span class="dn${red?" red":""}">${dt.getDate()}</span>${FS("waitDayMark",d)}${FS("shareDayMark",d)}${n?`<span class="dot" aria-hidden="true"></span>`:""}${hidden?`<span class="more" data-more="${d}" role="button" title="이날 업무 모두 보기">+${hidden}건</span>`:""}${canAddHere()?`<span class="dadd" data-addday="${d}" role="button" title="${dt.getMonth()+1}/${dt.getDate()} 기한으로 업무 추가">+ 추가</span>`:""}</button>`}).join("");
    grid+=`<div class="mrow" style="--lanes:${shownL}"><div class="mdays">${cells}</div><div class="msegs">${w.segs.filter(g=>g.lane<MAXL).map(segHtml).join("")}</div></div>`;
  });
  // 선택한 날짜 목록
  const sel=st.mSel,sd=parseKey(sel),list=sortDay(eventsOn(M.evs,sel)),wl=FA("waitsOnDay",sel);
  const dayList=FS("waitDayList",wl,one)+FS("shareDayList",sel)+(list.length?list.map(x=>mItemHtml(x,pc)).join("")
    :wl.length?"":`<div class="mnone">이 날에 걸친 업무가 없어요.</div>`);
  const legend=st.lists.members.filter(m=>!one||m===st.owner).map(m=>`<span class="mleg"><i style="background:var(--pc${pcol(pc,m)})"></i>${esc(m)}</span>`).join("");
  st._mEvs=M.evs;
  $("monthView").innerHTML=`<div class="mhead">
      <button type="button" class="btn" data-mnav="today">오늘</button>
      <button type="button" class="btn icon" data-mnav="-1" aria-label="이전 달">◀</button>
      <h2 class="mtitle mono">${M.y}.${pad(M.mo+1)}</h2>
      <button type="button" class="btn icon" data-mnav="1" aria-label="다음 달">▶</button>
      <div class="mlegend">${legend}<span class="mleg st"><i class="dash"></i>다음주 계획</span><span class="mleg st"><b class="lmark">!</b>기한 지남</span><span class="mleg st">↻ 넘어온 일</span></div>
    </div>
    <div class="mcal">
      <div class="mdow">${dow.map((d,i)=>`<div class="${i===0?"red":""}">${d}</div>`).join("")}</div>
      ${grid}
    </div>
    <section class="mlist" aria-live="polite">
      <h3>${sd.getMonth()+1}월 ${sd.getDate()}일 (${MDOW[sd.getDay()]}) <span class="dim">${list.length}건${wl.length?` · ◆ ${wl.length}`:""}</span>${canAddHere()?`<button type="button" class="btn" data-addday="${st.mSel||todayKey}">+ 이날 업무 추가</button>`:""}</h3>
      <div class="mitems">${dayList}</div>
    </section>`;
  paintMonthNav();
  {const lg=$("monthView").querySelector(".mlegend"),ps=lg?[...lg.querySelectorAll(".mleg:not(.st)")]:[];
   if(ps.length>8){ps.forEach(x=>x.classList.add("p"));lg.classList.toggle("lfold",!st.legOpen);lg.classList.toggle("lopen",!!st.legOpen);
     lg.insertAdjacentHTML("afterbegin",`<button type="button" class="mleg-more" data-legtog="1">${st.legOpen?"담당자 색 접기 ▴":`담당자 색 ${ps.length}명 ▾`}</button>`)}}
  if(st.mPop)openMpop(st.mPop,true);
}
const MDOW=["일","월","화","수","목","금","토"];
function sortDay(list){return list.sort((a,b)=>st.lists.members.indexOf(a.it.owner)-st.lists.members.indexOf(b.it.owner)||(a.end).localeCompare(b.end))}
function mItemHtml(x,pc){const c=pcol(pc,x.it.owner);return `<button type="button" class="mitem" data-id="${esc(x.it._id)}" style="--c:var(--pc${c});--b:var(--pb${c})">
      <span class="mbar"></span><span class="mwho">${esc(x.it.owner)}</span>
      <span class="mtask">${FS("coTag",x.it)}${FS("dualTag",x.it)}${FS("pmTag",x.it)+FS("meetTag",x.it)+FS("itsTag",x.it)+FS("apprTag",x.it)+FS("cmtTag",x.it)+FS("clapTag",x.it)}${x.carried?"↻ ":""}${esc(x.e.task)}<span class="mproj">${esc(wkProj(x.it))}${x.it.part?" · "+esc(x.it.part):""}</span></span>
      <span class="mwhen mono">${shortDate(x.start)}${x.end!==x.start?"–"+shortDate(x.end):""}</span>
      <span>${x.planned?'<span class="pill sm plan">계획</span>':pill(x.e.status,true)}${x.late?'<span class="pill sm latep">기한 지남</span>':""}</span></button>`}
function closeMpop(){st.mPop=null;const p=$("monthView").querySelector(".mpop");if(p)p.remove()}
function openMpop(k,keep){
  const mv=$("monthView");mv.querySelector(".mpop")?.remove();
  const cell=mv.querySelector(`.mday[data-day="${k}"]`);if(!cell||!st._mEvs){st.mPop=null;return}
  st.mPop=k;
  const pc=personColors(),d=parseKey(k),list=sortDay(eventsOn(st._mEvs,k));
  const el=document.createElement("div");el.className="mpop";el.setAttribute("role","dialog");el.setAttribute("aria-label",`${d.getMonth()+1}월 ${d.getDate()}일 업무`);
  el.innerHTML=`<div class="mpop-h"><h4>${d.getMonth()+1}월 ${d.getDate()}일 (${MDOW[d.getDay()]})</h4><span class="dim">${list.length}건</span><button type="button" class="btn icon x" data-mpclose aria-label="닫기">✕</button></div>
    <div class="mitems">${list.map(x=>mItemHtml(x,pc)).join("")||'<div class="mnone">이 날에 걸친 업무가 없어요.</div>'}</div>
    ${canAddHere()?`<div class="mpop-f"><button type="button" class="btn" data-addday="${k}">+ 이날 업무 추가</button></div>`:""}`;
  mv.appendChild(el);
  const mr=mv.getBoundingClientRect(),cr=cell.getBoundingClientRect();
  let left=cr.left-mr.left,top=cr.top-mr.top;
  left=Math.max(8,Math.min(left,mv.clientWidth-el.offsetWidth-8));
  el.style.left=left+"px";el.style.top=top+"px";
  if(!keep){const vb=window.innerHeight-el.getBoundingClientRect().bottom;if(vb<8)window.scrollBy({top:-vb+16,behavior:"smooth"});setTimeout(()=>el.querySelector("[data-mpclose]").focus(),20)}
}

/* ---------- 캘린더(간트) 보기: 작성일 → 언제까지 ---------- */
function workCell(it,isNew){
  const missing=!it.vendor||it.vendor==="확인 필요";
  const vendor=!missing?esc(it.vendor):"";
  return `<div class="wkcell">
    <div class="catcol"><span class="cat">${esc(wkCat(it))}</span>${it.sample?'<span class="ex">예시</span>':""}</div>
    <div class="wkmain">
      <div class="w1">${isNew?'<span class="newb">신규</span>':""}${FS("pmTag",it)+FS("meetTag",it)+FS("itsTag",it)+FS("apprTag",it)+FS("cmtTag",it)+FS("clapTag",it)}<b>${esc(wkProj(it))}</b>${it.part?`<span class="part">${esc(it.part)}</span>`:""}</div>
      <div class="w2">${it.customer?`<span class="mk"><i>고객</i>${esc(it.customer)}</span>`:""}${vendor?`<span class="mk"><i>협력</i>${vendor}</span>`:""}${it.po?`<span class="po mono">${esc(it.po)}</span>`:""}</div>
      ${FS("waitChipsHtml",it)}${FS("shareChip",it)}${FS("dualChip",it)}
    </div></div>`;
}
function statusCell(r){
  const c=r.cur;
  const s=canEdit(r.it)?`<button class="pill ${esc(c.status)}" type="button" data-qs="${esc(r.it._id)}" aria-haspopup="menu" aria-label="상태 ${esc(c.status)}, 바꾸기">${esc(c.status)}</button>`:pill(c.status);
  return s+(r.waitN>=2?`<span class="waitn">대기 ${r.waitN}주째</span>`:"");
}
// 작성일: 주별 할일을 처음 적은 시각 (예전 기록은 그 주에 만든·고친 날짜로 대신)
function writtenOf(it,e,wk){
  if(!e||e.carried)return null;
  if(e.writtenAt)return e.writtenAt;
  const inWk=iso=>iso&&keyOf(mondayOf(new Date(iso)))===wk;
  if(inWk(it.createdAt))return it.createdAt;
  if(inWk(it.updatedAt))return it.updatedAt;
  return null;
}
const wdateHtml=iso=>{if(!iso)return"";const d=new Date(iso);if(isNaN(d))return"";const t=`${d.getMonth()+1}/${d.getDate()}`;return `<span class="wdate mono" title="${t} 작성">${t} 작성</span>`};
const dueHtml=(d,late,s,e)=>{if(!d)return"";const c=e&&e.chg&&e.chg.length?e.chg.length:0,f=c&&e.plan?e.plan.d:"";
  return `<span class="duev mono${late?" late":""}">${s&&s<d?esc(shortDate(s)):""}~${esc(shortDate(d))}</span>${c?`<span class="chgm" title="일정 ${c}번 바뀜 · 처음 종료일 ${esc(shortDate(f))}">↻${c}</span>`:""}`};
/* ---------- 작성일 · 시작일 → 종료일 (v3.8.0) ---------- */
const isoDay=iso=>{if(!iso)return"";const d=new Date(iso);return isNaN(d)?"":keyOf(d)};
function d3Fill(p,it,e,wk){   // e: 그 주에 이미 저장된 기록 (없으면 새로 쓰는 중)
  const wrote=(e&&isoDay(writtenOf(it||{},e,wk)))||todayKey,mon=wk,fri=keyOf(addDays(parseKey(wk),4));
  const defStart=e&&e.planned?wk:(wrote<mon?mon:wrote>fri?mon:wrote);
  $(p+"-start").value=(e&&e.start)||(p==="n"?wk:defStart);$(p+"-why").dataset.v="";histPaint(p,e);d3Hint(p)}
/* ---------- 일정 변경 기록 (v3.9.0) ----------
   plan: 처음 정한 시작·종료 {s,d,at} · chg: 바꾼 기록 [{at,s0,d0,s1,d1,why}]
   작성한 날에 고친 건 계획을 다듬는 것으로 보고 기록하지 않음 (plan 이 같이 바뀜) */
const whyList=()=>st.lists&&st.lists.reasons&&st.lists.reasons.length?st.lists.reasons:WHY0;
const graceOf=prev=>!prev||((!prev.chg||!prev.chg.length)&&isoDay((prev.plan&&prev.plan.at)||prev.writtenAt)===todayKey&&!prev.carried);
function planNext(prev,s1,d1,why){const now=new Date().toISOString();
  if(!prev||!prev.due)return {plan:{s:s1||"",d:d1,at:now},chg:[]};
  const plan=prev.plan?{...prev.plan}:{s:prev.start||"",d:prev.due,at:prev.writtenAt||now},chg=Array.isArray(prev.chg)?prev.chg.slice():[];
  const s0=prev.start||"",d0=prev.due,moved=d0!==d1||(!!s0&&!!s1&&s0!==s1);
  if(!moved)return {plan,chg};
  if(graceOf(prev))return {plan:{s:s1||"",d:d1,at:plan.at||now},chg};
  chg.push({at:now,s0,d0,s1:s1||"",d1,why:d1>d0?(why||""):""});return {plan,chg}}
const whyOf=p=>($(p+"-why")&&!$(p+"-why").hidden&&$(p+"-why").dataset.v)||"";
const dDiff=(a,b)=>Math.round((parseKey(b)-parseKey(a))/864e5);
function histPaint(p,e){const h=$(p+"-hist");if(!h)return;const c=(e&&e.chg)||[];
  if(!c.length){h.hidden=true;h.innerHTML="";return}
  const first=(e.plan&&e.plan.d)||c[0].d0,n=dDiff(first,e.due);
  h.hidden=false;h.innerHTML=`<button type="button" class="ph-sum" data-phist="${p}" aria-expanded="false">↻ 일정 변경 <b>${c.length}회</b> · 처음 ${esc(shortDate(first))} → 지금 ${esc(shortDate(e.due))}${n?` <span class="${n>0?"late":"ok"}">(${n>0?"+":""}${n}일)</span>`:""}<i>기록 ▾</i></button>
    <ol class="ph-list" hidden>${c.map(x=>{const dn=x.d0&&x.d1?dDiff(x.d0,x.d1):0;return `<li><span class="mono">${esc(shortDate(isoDay(x.at)))}</span> 종료 ${esc(shortDate(x.d0))} → <b>${esc(shortDate(x.d1))}</b>${dn?` <span class="${dn>0?"late":"ok"}">${dn>0?"+":""}${dn}일</span>`:""}${x.s0&&x.s1&&x.s0!==x.s1?` · 시작 ${esc(shortDate(x.s0))} → ${esc(shortDate(x.s1))}`:""}${x.why?` <span class="ph-why">${esc(x.why)}</span>`:""}</li>`}).join("")}</ol>`}
document.addEventListener("click",e=>{const b=e.target.closest("[data-phist]");if(b){const l=b.nextElementSibling,o=l.hidden;l.hidden=!o;b.setAttribute("aria-expanded",o);b.querySelector("i").textContent=o?"기록 ▴":"기록 ▾";return}
  const w=e.target.closest("[data-why]");if(w){const box=w.closest(".why"),v=w.dataset.why;box.dataset.v=box.dataset.v===v?"":v;box.querySelectorAll("[data-why]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.why===box.dataset.v))}});
function whyPaint(p){const box=$(p+"-why");if(!box)return;const prev=st.d3prev&&st.d3prev[p],d=$(p+"-due").value;
  const show=!!(prev&&prev.due&&d&&d>prev.due&&!graceOf(prev)&&st.editing);
  if(show&&box.hidden){$(p+"-whyc").innerHTML=whyList().map(x=>`<button type="button" class="why-b" data-why="${esc(x)}" aria-pressed="${box.dataset.v===x}">${esc(x)}</button>`).join("")}
  box.hidden=!show;if(!show)box.dataset.v=""}
function d3Wrote(p,prevIso){return prevIso||new Date().toISOString()}   // 작성일은 자동: 처음 쓴 순간
const DOWK=["일","월","화","수","목","금","토"];
const dLabel=k=>{if(!k)return"";const d=parseKey(k);return `${d.getMonth()+1}/${d.getDate()} (${DOWK[d.getDay()]})`};
function d3Hint(p){const s=$(p+"-start").value,d=$(p+"-due").value,h=$(p+"-d3hint");if(typeof whyPaint==="function")whyPaint(p);
  if($(p+"-rs")){$(p+"-rs").textContent=s?dLabel(s):"-";$(p+"-re").textContent=d?dLabel(d):"고르기";const b=$(p+"-rng");b.classList.toggle("empty",!d);
    b.toggleAttribute("aria-invalid",$(p+"-due").getAttribute("aria-invalid")==="true"||$(p+"-start").getAttribute("aria-invalid")==="true")}
  if(!h)return;
  if(s&&d){const n=Math.round((parseKey(d)-parseKey(s))/864e5)+1;h.textContent=n>0?`${n}일 동안`:"시작일이 종료일보다 늦어요";h.classList.toggle("bad",n<=0)}else{h.textContent="";h.classList.remove("bad")}}
/* ---------- 여행 앱처럼: 달력 하나에서 시작일 → 종료일 (v3.8.0) ---------- */
const RPK={p:null,s:"",e:"",phase:"s",m:null,hover:""};
function rpkOpen(p,side){
  RPK.p=p;RPK.s=$(p+"-start").value;RPK.e=$(p+"-due").value;RPK.hover="";
  RPK.phase=side==="e"&&RPK.s?"e":"s";
  const base=parseKey((side==="e"?RPK.e:RPK.s)||RPK.s||(p==="w"?st.week:nextKey(st.week)));RPK.m=new Date(base.getFullYear(),base.getMonth(),1);
  rpkPaint();const pk=$("rpk");pk.hidden=false;rpkPlace();
  setTimeout(()=>{const t=pk.querySelector(".rd.sel,.rd.today")||pk.querySelector(".rd:not(.out)");if(t)t.focus({preventScroll:true})},30)}
function rpkPlace(){const pk=$("rpk"),b=$(RPK.p+"-rng");if(!b)return;
  if(innerWidth<=640){Object.assign(pk.style,{left:"",top:"",right:"",bottom:""});pk.classList.add("sheet");return}
  pk.classList.remove("sheet");const r=b.getBoundingClientRect(),w=pk.offsetWidth,h=pk.offsetHeight;
  let x=Math.min(Math.max(12,r.right-w),innerWidth-w-12),y=r.bottom+6;if(y+h>innerHeight-8)y=Math.max(8,r.top-h-6);
  Object.assign(pk.style,{left:x+"px",top:y+"px"})}
function rpkClose(apply){const pk=$("rpk");if(pk.hidden)return;
  if(apply&&RPK.s){const p=RPK.p;$(p+"-start").value=RPK.s;if(RPK.e)$(p+"-due").value=RPK.e;
    ["start","due"].forEach(k=>$(p+"-"+k).removeAttribute("aria-invalid"));d3Hint(p)}
  pk.hidden=true;const b=$(RPK.p+"-rng");if(b)b.focus({preventScroll:true})}
function rpkMonth(m){
  const y=m.getFullYear(),mo=m.getMonth(),first=new Date(y,mo,1),start=addDays(first,-first.getDay());
  const wkS=RPK.p==="w"?st.week:nextKey(st.week),wkE=keyOf(addDays(parseKey(wkS),4));
  const lo=RPK.s,hi=RPK.e||(RPK.phase==="e"&&RPK.hover&&RPK.hover>=RPK.s?RPK.hover:"");
  let cells="";for(let i=0;i<42;i++){const d=addDays(start,i),k=keyOf(d),out=d.getMonth()!==mo;
    if(i>=35&&out&&d.getDate()<8)break;
    const c=["rd"];if(out)c.push("out");if(d.getDay()===0)c.push("sun");if(d.getDay()===6)c.push("sat");if(k===todayKey)c.push("today");
    if(k>=wkS&&k<=wkE)c.push("thiswk");
    if(lo&&k===lo)c.push("sel","s");if(hi&&k===hi)c.push("sel","e");if(lo&&hi&&k>lo&&k<hi)c.push("in");if(lo&&hi&&lo!==hi)c.push("has");
    cells+=out?`<span class="rd out"></span>`:`<button type="button" class="${c.join(" ")}" data-rd="${k}" aria-pressed="${k===lo||k===hi}" aria-label="${dLabel(k)}"><span>${d.getDate()}</span></button>`}
  return `<div class="rpk-m"><div class="rpk-mt">${y}년 ${mo+1}월</div><div class="rpk-dow">${DOWK.map((x,i)=>`<span class="${i===0?"sun":i===6?"sat":""}">${x}</span>`).join("")}</div><div class="rpk-g">${cells}</div></div>`}
function rpkPaint(){
  const two=innerWidth>640?[RPK.m,new Date(RPK.m.getFullYear(),RPK.m.getMonth()+1,1)]:[RPK.m,new Date(RPK.m.getFullYear(),RPK.m.getMonth()+1,1)];
  $("rpkMonths").innerHTML=two.map(rpkMonth).join("");
  const n=RPK.s&&RPK.e?Math.round((parseKey(RPK.e)-parseKey(RPK.s))/864e5)+1:0;
  $("rpkStep").textContent=RPK.phase==="s"?"시작일을 눌러 주세요":RPK.e?"다시 누르면 시작일부터 새로 골라요":"종료일을 눌러 주세요";
  $("rpkSum").textContent=RPK.s?`${dLabel(RPK.s)} → ${RPK.e?dLabel(RPK.e):"…"}${n?` · ${n}일`:""}`:"";
  $("rpkOk").disabled=!(RPK.s&&RPK.e)}
$("rpkMonths").addEventListener("click",e=>{const b=e.target.closest("[data-rd]");if(!b)return;const k=b.dataset.rd;
  if(RPK.phase==="s"||(RPK.s&&RPK.e)){RPK.s=k;RPK.e="";RPK.phase="e";rpkPaint();return}
  if(k<RPK.s){RPK.s=k;rpkPaint();return}
  RPK.e=k;RPK.phase="s";rpkPaint();setTimeout(()=>rpkClose(true),280)});
$("rpkMonths").addEventListener("mouseover",e=>{if(RPK.phase!=="e"||RPK.e)return;const b=e.target.closest("[data-rd]");const k=b?b.dataset.rd:"";if(k!==RPK.hover){RPK.hover=k;
  document.querySelectorAll("#rpkMonths .rd[data-rd]").forEach(x=>{const d=x.dataset.rd;x.classList.toggle("in",!!k&&d>RPK.s&&d<k);x.classList.toggle("hv",!!k&&d===k&&k>=RPK.s);x.classList.toggle("has",!!k&&k>RPK.s)})}});
$("rpkPrev").onclick=()=>{RPK.m=new Date(RPK.m.getFullYear(),RPK.m.getMonth()-1,1);rpkPaint()};
$("rpkNext").onclick=()=>{RPK.m=new Date(RPK.m.getFullYear(),RPK.m.getMonth()+1,1);rpkPaint()};
$("rpkToday").onclick=()=>{const t=new Date();RPK.m=new Date(t.getFullYear(),t.getMonth(),1);rpkPaint()};
$("rpkOk").onclick=()=>rpkClose(true);$("rpkCancel").onclick=()=>rpkClose(false);$("rpkX").onclick=()=>rpkClose(false);
document.addEventListener("click",e=>{const b=e.target.closest("[data-rpk]");if(b){if(b.closest("fieldset:disabled"))return;const sd=e.target.closest("[data-rpk-side]");rpkOpen(b.dataset.rpk,sd?sd.dataset.rpkSide:"s");return}
  if(!$("rpk").hidden&&!e.target.closest("#rpk"))rpkClose(false)},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("rpk").hidden){e.stopImmediatePropagation();rpkClose(false)}},true);
addEventListener("resize",()=>{if(!$("rpk").hidden){rpkPaint();rpkPlace()}});

document.addEventListener("click",e=>{const b=e.target.closest("[data-dq]");if(!b)return;const [p,k]=b.dataset.dq.split(":");
  const wk=p==="w"?st.week:nextKey(st.week),fri=keyOf(addDays(parseKey(wk),4)),nfri=keyOf(addDays(parseKey(wk),11));
  const v=k==="today"?todayKey:k==="fri"?fri:nfri;$(p+"-due").value=v;if($(p+"-start").value>v)$(p+"-start").value=v;d3Hint(p);$(p+"-due").removeAttribute("aria-invalid")});
function rowHtml(r,first){
  const it=r.it,p=r.prev,c=r.cur,n=r.nxt;
  const W0=st.week;
  const prevCell=p?`<td class="sep wkc">${wdateHtml(writtenOf(it,p,r.prevWk))}${esc(p.task)}<div class="t2">${dueHtml(p.due,false,p.start,p)}${pill(p.status,true)}</div>${p.memo?`<div class="t3">${esc(p.memo)}</div>`:""}${r.stale?`<span class="oldwk mono">${shortRange(r.prevWk)} 기록</span>`:""}</td>`
    :`<td class="sep wkc dim">—</td>`;
  const curCell=c?`<td class="sep wk wkc">${wdateHtml(writtenOf(it,c,W0))}${c.carried?'<span class="carry">이월</span>':""}${esc(c.task)}<div class="t2">${dueHtml(c.due,r.late,c.start,c)}${statusCell(r)}</div>${c.carried?'<div class="t3">이번주 메모 없음</div>':c.memo?`<div class="t3">${esc(c.memo)}</div>`:""}</td>`
    :`<td class="sep wk wkc dim">${p&&p.status==="완료"?(r.stale?`${shortRange(r.prevWk)} 주에 완료`:"지난주 완료"):"—"}</td>`;
  const nextCell=n?`<td class="sep nx wkc">${wdateHtml(writtenOf(it,n,nextKey(W0)))}${esc(n.task)}<div class="t2">${dueHtml(n.due,false,n.start,n)}${n.planned?"":pill(n.status,true)}</div>${n.memo?`<div class="t3">${esc(n.memo)}</div>`:""}</td>`
    :`<td class="sep nx wkc">${canEdit(it)&&c&&c.status!=="완료"?`<button class="planbtn" type="button" data-plan="${esc(it._id)}">+ 계획</button>`:""}</td>`;
  const done=(!c||c.status==="완료")&&!n;
  const sc=r.late?"s-late":c?({진행:"s-prog",대기:"s-wait",완료:"s-done"}[c.status]||""):"";
  return `<tr data-id="${esc(it._id)}" class="${sc}${done?" done":""}${r.isNew?" isnew":""}" tabindex="0">
    <td class="work">${workCell(it,r.isNew)}</td>${prevCell}${curCell}${nextCell}</tr>`;
}

function renderReview(base){
  const owners=[...st.lists.members,...new Set(base.map(r=>r.it.owner).filter(o=>o&&!st.lists.members.includes(o)))].filter(o=>st.owner==="전체"||o===st.owner);
  const keys=["진행","대기","완료","이월","기한 지남","오래 대기"];
  const stat=r=>({진행:r.cur&&r.cur.status==="진행",대기:r.cur&&r.cur.status==="대기",완료:r.cur&&r.cur.status==="완료",이월:r.cur&&r.cur.carried,"기한 지남":r.late,"오래 대기":r.waitN>=2});
  const tot=Object.fromEntries(keys.map(k=>[k,0]));
  const ownerRows=owners.map(o=>{
    const c=Object.fromEntries(keys.map(k=>[k,0]));
    base.filter(r=>r.it.owner===o).forEach(r=>{const s=stat(r);keys.forEach(k=>{if(s[k]){c[k]++;tot[k]++}})});
    return `<tr><td><b>${esc(o)}</b></td>${keys.map(k=>`<td class="mono ${c[k]?(k==="기한 지남"?"hot":k==="오래 대기"||k==="이월"?"warm":""):"z"}">${c[k]}</td>`).join("")}</tr>`;
  }).join("");
  // v3.17.4: 같은 업무가 세 목록에 반복되던 것 → '확인할 업무' 하나로 (태그로 구분)
  const tags=r=>[r.late?'<span class="rtag late">기한 지남</span>':"",r.waitN>=2?`<span class="rtag wait">대기 ${r.waitN}주째</span>`:"",r.cur&&r.cur.carried?'<span class="rtag carry">이월</span>':""].join("");
  const item2=r=>`<button class="ritem" type="button" data-id="${esc(r.it._id)}">
      <span class="o">${esc(r.it.owner)}</span>
      <span class="t"><b>${esc(r.it.project)}</b>${r.it.part?` · ${esc(r.it.part)}`:""}<span class="w2" style="display:block">${[esc(r.it.customer),r.it.vendor?vendorHtml(r.it.vendor):""].filter(Boolean).join(" · ")}</span></span>
      <span class="t">${esc(r.cur?r.cur.task:"")}<span class="rtags">${tags(r)}</span></span>
      <span class="d mono ${r.late?"due late":""}">${esc(shortDate(r.cur&&r.cur.due))}</span>
      <span>${r.cur?pill(r.cur.status):""}</span></button>`;
  const need=base.filter(r=>!r.it.co&&(r.late||r.waitN>=2||(r.cur&&r.cur.carried)))
    .sort((a,b)=>(b.late-a.late)||(b.waitN-a.waitN)||(a.cur&&a.cur.due||"9").localeCompare(b.cur&&b.cur.due||"9"));
  const self=st.me&&isMyTeam(st.team)&&st.owner===st.me.name;   // 내 것만 볼 땐 '내 리듬 → 먼저 할 일'과 겹치므로 생략
  const fold=k=>{try{return localStorage.getItem("wk-fold-"+k)==="1"}catch(_){return false}};
  const P=(k,title,desc,body)=>`<div class="panel rfold${fold(k)?" fold":""}" data-fold="${k}"><h2 role="button" tabindex="0" aria-expanded="${!fold(k)}">${title}<span>${desc}</span><i class="rfi" aria-hidden="true">▾</i></h2><div class="rfb">${body}</div></div>`;
  const cnt3=k=>need.filter(r=>k==="late"?r.late:k==="wait"?r.waitN>=2:r.cur&&r.cur.carried).length;
  $("reviewView").innerHTML=`${myRhythmHtml(base)}${FS("waitReviewHtml")}
    ${st.owner==="전체"?P("owners",`담당자별 현황`,esc(rangeOf(st.week)),`<div class="scroll"><table class="otable">
      <thead><tr><th>담당자</th>${keys.map(k=>`<th>${k}</th>`).join("")}</tr></thead>
      <tbody>${ownerRows}<tr><td><b>합계</b></td>${keys.map(k=>`<td class="mono"><b>${tot[k]}</b></td>`).join("")}</tr></tbody></table></div>`):""}
    ${self?"":P("need",`확인할 업무 <span class="n">${need.length}</span>`,`기한 지남 ${cnt3("late")} · 오래 대기 ${cnt3("wait")} · 이월 ${cnt3("carry")} — 급한 순서`,`<div class="rlist">${need.length?need.map(item2).join(""):`<div class="rempty">챙길 업무가 없어요. 좋은 흐름이에요.</div>`}</div>`)}`;
}
$("reviewView").addEventListener("click",e=>{const h=e.target.closest(".rfold>h2");if(!h)return;const p=h.parentNode,on=!p.classList.contains("fold");p.classList.toggle("fold",on);h.setAttribute("aria-expanded",!on);try{localStorage.setItem("wk-fold-"+p.dataset.fold,on?"1":"0")}catch(_){}});
$("reviewView").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches(".rfold>h2")){e.preventDefault();e.target.click()}});
function fillSelect(el,opts,val){
  const html=opts.map(o=>`<option value="${esc(o)}"${o===val?" selected":""}>${esc(o)}</option>`).join("");
  if(el.dataset.h!==html){el.innerHTML=html;el.dataset.h=html}
  el.value=val;
}

/* ---------- quick status ---------- */
function openPop(btn){
  const pop=$("pop");st.popFor=btn.dataset.qs;pop.hidden=false;
  const r=btn.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
  let left=Math.min(r.left,window.innerWidth-pw-12),top=r.bottom+4;
  if(top+ph>window.innerHeight-12)top=r.top-ph-4;
  pop.style.left=Math.max(12,left)+"px";pop.style.top=Math.max(12,top)+"px";
  pop.querySelector("button").focus();
}
function closePop(){$("pop").hidden=true;st.popFor=null}
function quickStatus(id,s){if(!isMineId(id)){closePop();toast("담당자 본인만 고칠 수 있어요.");return}return quickStatus_(id,s)}
async function quickStatus_(id,status){
  closePop();
  const it=st.items.find(i=>i._id===id);if(!it||!st.db)return;
  const r=buildRows().find(x=>x.it._id===id);if(!r||!r.cur)return;
  const W=st.week;
  const entry={task:r.cur.task,due:r.cur.due||"",status,memo:r.cur.carried?"":(r.cur.memo||""),writtenAt:r.cur.carried?new Date().toISOString():(writtenOf(it,r.cur,W)||new Date().toISOString())};
  ["start","plan","chg"].forEach(k=>{if(r.cur[k])entry[k]=r.cur[k]});
  const {_id,...rest}=it;
  const body=Object.assign({},rest,{weeks:Object.assign({},it.weeks||{},{[W]:entry}),updatedAt:new Date().toISOString()});
  delete body.sample;
  try{await st.db.doc("items/"+id).set(body);toast(`'${it.project}' ${status}(으)로 바꿨어요`)}catch(e){handleWriteErr(e)}
}

/* ---------- drawer ---------- */
function setDatalists(){
  const uniq=f=>[...new Set(st.items.map(i=>i[f]).filter(v=>v&&v!=="확인 필요"))].sort((a,b)=>a.localeCompare(b,"ko"));
  const mine=st.lists.projects||[];
  $("dl-project").innerHTML=[...mine,...uniq("project").filter(v=>!mine.includes(v))].map(v=>`<option value="${esc(v)}">`).join("");
  $("dl-part").innerHTML=uniq("part").map(v=>`<option value="${esc(v)}">`).join("");
  $("dl-vendor").innerHTML=uniq("vendor").map(v=>`<option value="${esc(v)}">`).join("");
}
function sortKo(a){return [...a].sort((x,y)=>x.localeCompare(y,"ko"))}
function fillVendor(val){
  const vs=sortKo(st.lists.vendors||[]);
  const opts=[["","선택하세요"],["없음","협력사 없음 (직접 수행)"],...(val&&val!=="없음"&&!vs.includes(val)?[[val,val+" (목록에 없음)"]]:[]),...vs.map(v=>[v,v]),["__new","+ 새 협력사…"]];
  $("f-vendor").innerHTML=opts.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join("");
  $("f-vendor").value=val;$("f-vendor-new").hidden=true;$("f-vendor-new").value="";
}
function fillCat(val){
  const cs=catsList();
  const opts=[...(val?[]:[["","선택하세요"]]),...(val&&!cs.includes(val)?[[val,val+" (목록에 없음)"]]:[]),...cs.map(c=>[c,c]),["__new","+ 새 구분…"]];
  $("f-cat").innerHTML=opts.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join("");
  $("f-cat").value=val;$("f-cat-new").hidden=true;$("f-cat-new").value="";
}
function openDrawer(id,presetOwner,focusNext){
  closePop();
  const it=id?st.items.find(i=>i._id===id):null;
  if(id&&!it)return;
  st.editing=it?it._id:"__new";
  const W=st.week;
  const ow=it?it.owner:(st.me?st.me.name:"");
  $("dTitle").textContent=it?`${it.project||"업무"}${it.po?" · "+it.po:""}`:`${ow} · 새 업무`;
  fillSelect($("f-owner"),[ow],ow);$("f-owner").disabled=true;
  const custs=[...new Set([...st.lists.customers,it?.customer].filter(Boolean))];
  fillSelect($("f-customer"),custs,it?.customer||custs[0]);
  $("f-customer").insertAdjacentHTML("beforeend",'<option value="__new">+ 새 고객사…</option>');$("f-customer").value=it?.customer||custs[0];
  $("f-customer-new").hidden=true;$("f-customer-new").value="";
  $("f-project").value=it?.project||"";$("f-part").value=it?.part||"";$("f-po").value=it?.po||"";
  fillVendor(it&&it.vendor!=="확인 필요"?it.vendor||"":"");
  fillCat(it?.category||catsList()[0]);
  const w=it?.weeks||{};
  const ks=Object.keys(w).filter(k=>k<W).sort();const last=ks.length?w[ks[ks.length-1]]:null;
  const carried=!w[W]&&last&&last.status!=="완료";
  const cur=w[W]||(carried?{task:last.task,due:last.due,status:last.status,memo:"",start:last.start,plan:last.plan,chg:last.chg}:null);
  st.d3prev={w:cur&&cur.due?cur:null,n:w[nextKey(W)]||null};
  $("wLegend").textContent=W===CUR?"이번주 할 일":"선택한 주 할 일";$("wDates").textContent=rangeOf(W);
  $("w-task").value=cur?.task||"";$("w-due").value=cur?.due||"";$("w-memo").value=cur?.memo||"";
  ["w-start","w-due","n-start","n-due"].forEach(i=>$(i).removeAttribute("aria-invalid"));
  d3Fill("w",it,w[W]?cur:null,W);
  if(carried&&cur){const sv=cur.start||"";if(sv)$("w-start").value=sv;else if(cur.due&&$("w-start").value>cur.due)$("w-start").value=cur.due;d3Hint("w")}   // 이월: 원래 시작일 유지 (기한 지난 일이 '시작일이 늦어요'로 보이지 않게)
  const s=cur?.status||"진행";document.querySelectorAll('input[name="w-status"]').forEach(r=>r.checked=r.value===s);
  if(carried){$("carryHint").hidden=false;$("carryHint").innerHTML=`<span class="carry">이월</span>지난주에 끝나지 않아 그대로 넘어온 내용이에요. 이번주 기준으로 고치고 저장하면 이번주 기록이 됩니다.`}
  else $("carryHint").hidden=true;
  const N=nextKey(W),nx=w[N];
  $("nLegend").textContent=W===CUR?"다음주 계획":"다음 주 계획";$("nDates").textContent=rangeOf(N);
  $("carryNextMsg").hidden=true;
  $("n-task").value=nx?.task||"";$("n-due").value=nx?.due||"";$("n-memo").value=nx?.memo||"";
  d3Fill("n",it,nx,N);
  const hk=Object.keys(w).filter(k=>k!==W&&k!==N).sort().reverse();
  $("historyBox").hidden=!hk.length;
  $("history").innerHTML=hk.map(k=>{const e=w[k];return `<div class="hrow"><div class="hw mono">${rangeOf(k)}</div><div class="ht">${esc(e.task)} ${pill(e.status)}${e.due?` <span class="mono dim" style="font-size:12px">~${shortDate(e.due)}</span>`:""}</div>${e.memo?`<div class="hm">${esc(e.memo)}</div>`:""}</div>`}).join("");
  $("formErr").hidden=true;document.querySelectorAll("[aria-invalid]").forEach(e=>e.removeAttribute("aria-invalid"));
  const ro=!!it&&!canEdit(it);
  $("roNote").hidden=!ro;if(F("waitEditOpen",it,ro)===undefined)$("waitSec").hidden=true;
  $("form").querySelectorAll("input,select,textarea,button").forEach(x=>{if(x.id!=="f-owner")x.disabled=ro});
  $("delBtn").hidden=!it||ro;$("delConfirm").hidden=true;
  // 이 주 비우기 (v3.28.2): 그 주에 내용이 있는 내 업무만. 누르면 칸을 접고, 저장할 때 그 주만 지움
  wkClr("w",false);wkClr("n",false);st.doneAsked=false;st.clrAhead=false;st.doneFut=null;$("doneAsk").hidden=true;$("wClr").hidden=!it||ro||!w[W];$("nClr").hidden=!it||ro||!w[N];
  $("saveBtn").hidden=ro;$("saveBtn").disabled=ro;
  st.pulled=false;$("pullBox").hidden=true;$("pullBtn").hidden=true;$("cloneBtn").hidden=true;F("pullDrawerOpen",it,ro);
  if(F("shareEditOpen",it,ro)===undefined)$("shareSec").hidden=true;
  F("dualEditOpen",it,ro);F("mobEditOpen",it,ro);F("pmEditOpen",it,ro);F("meetEditOpen",it,ro);F("itsEditOpen",it,ro);F("cmtEditOpen",it,ro);F("clapEditOpen",it,ro);
  setDatalists();
  $("scrim").hidden=false;$("drawer").hidden=false;
  setTimeout(()=>{(focusNext?$("n-task"):it&&it.vendor==="확인 필요"?$("f-vendor"):it?$("w-task"):$("f-project")).focus()},30);
}
/* ---------- 업무 요약 창 ---------- */
function rowFor(id){
  const r=buildRows().find(x=>x.it._id===id);if(r)return r;
  const it=st.items.find(i=>i._id===id);if(!it)return null;
  const w=it.weeks||{},W=st.week,ks=Object.keys(w).filter(k=>k<W).sort();
  return {it,prev:ks.length?w[ks[ks.length-1]]:null,prevWk:ks[ks.length-1],stale:true,cur:w[W]||null,nxt:w[nextKey(W)]||null,late:false,waitN:0,isNew:false};
}
function openSummary(id){
  closePop();
  const it=st.items.find(i=>i._id===id);if(!it)return;
  st.sumFor=id;st.fromSum=null;
  ["drawer","settings","copyDrawer"].forEach(i=>$(i).hidden=true);
  renderSummary();
  $("scrim").hidden=false;$("sumDrawer").hidden=false;
  setTimeout(()=>($("sumEdit").hidden?$("sumClose2"):$("sumEdit")).focus(),30);
}
function renderSummary(){
  const r=rowFor(st.sumFor);if(!r){closeAll();return}
  const it=r.it,W=st.week,P=prevKey(W),N=nextKey(W),isCur=W===CUR;
  $("sumTitle").innerHTML="업무 요약"+FS("coTag",it)+FS("dualTag",it)+FS("pmTag",it)+FS("meetTag",it)+FS("itsTag",it)+FS("apprTag",it)+FS("cmtTag",it);
  const card=(label,dates,e,cls,extra)=>{
    if(!e)return `<div class="wcard wnone ${cls}"><div class="wl">${label}<span>${dates}</span></div><div class="wt">${cls==="cur"?"이번주 할 일이 없어요":cls==="nxt"?"아직 계획이 없어요":"기록이 없어요"}</div>${extra||""}</div>`;
    return `<div class="wcard ${cls}"><div class="wl">${label}<span>${dates}</span></div>
      <div class="wt">${e.carried?'<span class="carry">이월</span>':""}${esc(e.task)}</div>
      <div class="wm">${e.due?`<span class="mono">~${esc(shortDate(e.due))}</span>`:""}${e.planned?"<span>계획</span>":pill(e.status)}</div>
      ${e.memo?`<div class="wn">${esc(e.memo)}</div>`:e.carried?'<div class="wn">지난주에서 넘어왔어요. 이번주 메모는 아직 없어요.</div>':""}${extra||""}</div>`;
  };
  const qs=canEdit(it)&&r.cur?`<div class="qs-row"><span class="lab">상태 바꾸기</span>${["진행","대기","완료"].map(s=>`<button type="button" class="${s}" data-sumqs="${s}" aria-pressed="${r.cur.status===s}">${s}</button>`).join("")}</div>`:"";
  const flags=[r.late?'<span class="flag late">기한 지남</span>':"",r.waitN>=2?`<span class="flag wait">대기 ${r.waitN}주째</span>`:"",r.cur&&r.cur.carried?'<span class="flag carry">이월 확인 전</span>':""].join("");
  const w=it.weeks||{};
  const older=Object.keys(w).filter(k=>k<P&&k!==r.prevWk).sort().reverse();
  const prevLabel=r.stale&&r.prev?"마지막 기록":isCur?"지난주":"이전 주";
  const prevDates=r.stale&&r.prev&&r.prevWk?shortRange(r.prevWk):shortRange(P);
  $("sumBody").innerHTML=`
    <div class="sh">
      <div class="tags">${r.isNew?'<span class="newb">신규</span>':""}<span class="cat">${esc(wkCat(it))}</span>${it.sample?'<span class="ex">예시</span>':""}<span class="own">담당 ${esc(it.owner)}</span></div>
      <h3>${esc(it.project)}${it.part?` <span>· ${esc(it.part)}</span>`:""}</h3>
      ${flags?`<div class="flags">${flags}</div>`:""}
    </div>
    <dl class="meta">${canEdit(it)&&canAddHere()?'<button type="button" class="fpull metaclone" data-sumclone title="고객사·대상사업·품목을 가져와 새 업무를 써요">↺ 이 정보로 새 업무</button>':""}
      <dt>고객사</dt><dd>${esc(it.customer)||"—"}</dd>
      <dt>협력사</dt><dd>${it.vendor&&it.vendor!=="확인 필요"?esc(it.vendor):"—"}</dd>
      <dt>관리번호</dt><dd class="mono">${esc(it.po)||"—"}</dd>
    </dl>
    ${FS("itsSumHtml",it)}${FS("waitSummaryHtml",it)}
    <div class="wcards">
      ${card(prevLabel,prevDates,r.prev,"prev")}
      ${card(isCur?"이번주":"선택한 주",shortRange(W),r.cur,"cur",qs)}
      ${card(isCur?"다음주":"다음 주",shortRange(N),r.nxt,"nxt")}
    </div>
    ${FS("clapSumHtml",it)}
    ${older.length?`<div><p class="sec-t">이전 기록</p><div class="history">${older.map(k=>{const e=w[k];return `<div class="hrow"><div class="hw mono">${rangeOf(k)}</div><div class="ht">${esc(e.task)} ${pill(e.status)}${e.due?` <span class="mono dim" style="font-size:12px">~${shortDate(e.due)}</span>`:""}</div>${e.memo?`<div class="hm">${esc(e.memo)}</div>`:""}</div>`}).join("")}</div></div>`:""}`;
  $("sumEdit").hidden=!canEdit(it);$("sumRO").hidden=canEdit(it);$("sumRO").textContent=it.co?"🤝 Co-work 계획이에요. 고치는 건 보낸 분이 해요":"담당자 본인만 고칠 수 있어요";
}
function closeAll(){if($("rpk")&&!$("rpk").hidden)$("rpk").hidden=true;["drawer","settings","copyDrawer","sumDrawer","scrim"].forEach(i=>$(i).hidden=true);st.editing=null;st.sumFor=null;st.fromSum=null;closePop();
  if(st.weekBack){st.week=st.weekBack;st.weekBack=null;render()}}
function cancelEdit(){const back=st.fromSum;closeAll();if(back&&st.items.some(i=>i._id===back))openSummary(back)}

async function save(){
  if(!st.db||!st.me)return;
  if(st.editing!=="__new"&&!isMineId(st.editing)){toast("담당자 본인만 고칠 수 있어요.");return}
  if(st.editing==="__new"&&!canAddHere())return;
  const W=st.week,MM=F("meetSaveMode");   // 📅 회의면 {task,date}: 공통 정보 · 할일 칸은 쓰지 않고 비워 둠 (v3.28.0)
  const vSel=$("f-vendor").value,isNewVendor=vSel==="__new";
  const v={owner:st.editing==="__new"?st.me.name:(st.items.find(i=>i._id===st.editing)||{}).owner,customer:($("f-customer").value==="__new"?$("f-customer-new").value:$("f-customer").value).trim(),project:$("f-project").value.trim(),part:$("f-part").value.trim(),po:$("f-po").value.trim(),vendor:(isNewVendor?$("f-vendor-new").value:vSel).trim(),category:($("f-cat").value==="__new"?$("f-cat-new").value:$("f-cat").value).trim()};
  if(MM)Object.assign(v,{customer:"",project:"",part:"",po:"",vendor:"",category:""});
  const CL=st.clr||{},task=MM?(MM.task||""):CL.w?"":$("w-task").value.trim(),due=MM?(MM.date||""):$("w-due").value,memo=MM?"":$("w-memo").value.trim();
  const status=(document.querySelector('input[name="w-status"]:checked')||{}).value||"진행";
  const errs=[],bad=[];
  if(MM){if(MM.err){errs.push(MM.err);bad.push(MM.bad)}}else{
  if(!v.project){errs.push("대상사업");bad.push("f-project")}
  if(isNewVendor&&!v.vendor){errs.push("새 협력사 이름");bad.push("f-vendor-new")}
  if(!$("f-cat").value){errs.push("구분");bad.push("f-cat")}else if(!v.category){errs.push("새 구분 이름");bad.push("f-cat-new")}
  if(st.pulled&&st.editing==="__new"&&!vSel){errs.unshift("협력사 (없으면 '협력사 없음')");bad.unshift("f-vendor")}
  if(!v.customer){errs.push("새 고객사 이름");bad.push("f-customer-new")}}
  const isNew=st.editing==="__new";
  const existing=isNew?null:st.items.find(i=>i._id===st.editing);
  const N=nextKey(W);
  const nTask=MM||CL.n?"":$("n-task").value.trim(),nDue=$("n-due").value,nMemo=$("n-memo").value.trim();
  if(!MM&&isNew&&!task&&!nTask){errs.push("이번주 또는 다음주 할 일");bad.push("w-task")}
  if(task&&!due){errs.push("종료일");bad.push("w-due")}
  if(nTask&&!nDue){errs.push("다음주 종료일");bad.push("n-due")}
  const wS=MM?(MM.date||""):$("w-start").value,nS=$("n-start").value;
  if(task&&wS&&due&&wS>due){errs.push("시작일이 종료일보다 늦지 않게");bad.push("w-start")}
  if(nTask&&nS&&nDue&&nS>nDue){errs.push("다음주 시작일이 종료일보다 늦지 않게");bad.push("n-start")}
  const wc=MM?{}:(F("waitEditCollect",isNew?null:existing)||{});if(wc.bad){errs.push("입고·회신 대기의 종류와 예정일");bad.push("waitAdd")}
  document.querySelectorAll("[aria-invalid]").forEach(e=>e.removeAttribute("aria-invalid"));
  if(errs.length){bad.forEach(id=>$(id).setAttribute("aria-invalid","true"));d3Hint("w");d3Hint("n");$("formErr").textContent=`${errs.join(", ")}을(를) 채워주세요.`;$("formErr").hidden=false;$(bad[0]).focus();return}
  // 이번주를 완료로 바꿔 저장할 때 미리 세운 다음주 계획이 있으면 한 번 물음 (v3.28.2)
  // 이번주를 완료로 바꿔 저장할 때 미리 세운 계획(다음주 · 사업관리에서 넘어온 그 뒤 주들)이 있으면 한 번 물음 (v3.28.2 · v3.29.0 여러 주)
  const fut=!MM&&!st.doneAsked&&!CL.w&&!CL.n&&existing&&status==="완료"&&!(existing.weeks&&existing.weeks[W]&&existing.weeks[W].status==="완료")&&existing.weeks?Object.keys(existing.weeks).filter(k=>k>W&&(k!==N||nTask)&&existing.weeks[k]&&existing.weeks[k].status!=="완료").sort():[];
  if(fut.length){
    const mdOf=k=>{if(!k)return "";const d=parseKey(k);return `${d.getMonth()+1}/${d.getDate()}`},a=existing.weeks[fut[0]],z=existing.weeks[fut[fut.length-1]],s0=a.start||fut[0],e0=z.due||z.start||"",rg=s0&&e0&&s0!==e0?`${mdOf(s0)}~${mdOf(e0)}`:mdOf(e0||s0);
    st.doneFut=fut;$("doneAskMsg").textContent=fut.length===1&&fut[0]===N?`이번주에 끝났어요. 미리 세운 다음주 계획${rg?`(${rg})`:""}은 지울까요?`:`이번주에 끝났어요. 남은 미리 세운 계획 ${fut.length}주${rg?`(${rg})`:""}는 지울까요?`;
    $("doneAsk").hidden=false;$("saveBtn").hidden=true;$("cancelBtn").hidden=true;$("delBtn").hidden=true;$("doneDel").focus();return}
  st.doneAsked=false;
  const weeks=Object.assign({},existing?.weeks||{});
  if(task){const pv=st.d3prev&&st.d3prev.w,pn=planNext(pv,wS,due,whyOf("w"));weeks[W]={task,due,status,memo,writtenAt:d3Wrote("w",(existing&&writtenOf(existing,weeks[W],W))||null),plan:pn.plan};if(pn.chg.length)weeks[W].chg=pn.chg;if(wS)weeks[W].start=wS;if(existing&&existing.weeks&&existing.weeks[W]&&existing.weeks[W].done_at)weeks[W].done_at=existing.weeks[W].done_at}
  const oldN=weeks[N];
  if(nTask){const pn=planNext(oldN,nS,nDue,whyOf("n"));weeks[N]={task:nTask,due:nDue,memo:nMemo,status:oldN?oldN.status:"진행",writtenAt:d3Wrote("n",(existing&&writtenOf(existing,oldN,N))||null),plan:pn.plan};if(pn.chg.length)weeks[N].chg=pn.chg;if(nS)weeks[N].start=nS;if(!oldN||oldN.planned)weeks[N].planned=true}
  else if(oldN&&oldN.planned)delete weeks[N];
  if(CL.w&&!MM)delete weeks[W];if(CL.n)delete weeks[N];if(st.clrAhead){Object.keys(weeks).filter(k=>k>N).forEach(k=>delete weeks[k]);st.clrAhead=false}
  if((CL.w||CL.n)&&!Object.keys(weeks).length){$("formErr").textContent="남는 주가 없어요. 업무를 지우려면 아래 '업무 전체 삭제'를 눌러 주세요.";$("formErr").hidden=false;return}
  const rest=existing?(({_id,...r})=>r)(existing):{createdAt:new Date().toISOString()};
  const body=Object.assign({},rest,v,{weeks,updatedAt:new Date().toISOString()});if(wc.waits!==undefined)body.waits=wc.waits;{const mx=F("meetCollect");if(mx)body.meet=mx;else if(mx===null)delete body.meet}
  if(isNew)Object.assign(body,F("shareBodyExtra")||{},F("pmBodyExtra")||{},F("meetBodyExtra")||{},F("itsBodyExtra")||{},F("apprBodyExtra")||{});
  delete body.sample;
  $("saveBtn").disabled=true;
  try{
    const sid=isNew?newId():existing._id,ref=st.db.doc("items/"+sid);
    await ref.set(body);
    try{await F("shareAfterSave",sid,body)}catch(_){}
    try{await F("meetAfterSave",sid,body)}catch(_){}
    try{await F("itsAfterSave",sid,body)}catch(_){}
    const addV=v.vendor&&v.vendor!=="없음"&&!(st.lists.vendors||[]).includes(v.vendor),addC=v.category&&!catsList().includes(v.category),addP=v.project&&!(st.lists.projects||[]).includes(v.project),addU=v.customer&&!(st.lists.customers||[]).includes(v.customer);
    if(addV||addC||addP||addU){
      const nl=Object.assign({},st.lists,{cats:[...catsList()]});
      if(addP)nl.projects=[...(st.lists.projects||[]),v.project];
      if(addU)nl.customers=[...(st.lists.customers||[]),v.customer];
      if(addV)nl.vendors=[...(st.lists.vendors||[]),v.vendor];
      if(addC)nl.cats=[...nl.cats,v.category];
      try{await st.db.doc("config/lists").set(nl)}catch(_){}
    }
    closeAll();toast("저장했어요");
  }catch(e){handleWriteErr(e)}
  finally{$("saveBtn").disabled=!st.canWrite}
}
async function del(){
  const id=st.editing;if(!id||id==="__new")return;
  try{await st.db.doc("items/"+id).delete();try{await F("shareItemDeleted",id)}catch(_){}closeAll();toast("삭제했어요")}catch(e){handleWriteErr(e)}
}
function handleWriteErr(e){
  const code=e&&e.code;
  if(code==="not_allowed"||code==="42501"){toast("담당자 본인 업무만 저장할 수 있어요.");return}
  if(code==="no_session"){toast("로그인이 끝났어요. 다시 로그인해 주세요.");showLogin();return}
  if(code==="invalid_argument"){st.canWrite=false;toast("이 화면에서는 저장 권한이 없어요. 공유 설정에서 편집 권한을 받아주세요.");render()}
  else if(code==="quota_exceeded")toast("저장 공간이 가득 찼어요. 오래된 업무를 지운 뒤 다시 저장해주세요.");
  else toast("저장하지 못했어요. 잠시 후 다시 눌러주세요.");
}
let tt;function toast(m){const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200)}

/* ---------- report copy ---------- */
function reportTSV(){
  const W=st.week,P=prevKey(W);
  const rows=buildRows().filter(r=>passFilters(r,true));
  const clean=s=>String(s??"").replace(/[\t\r\n]+/g," ").trim();
  const lines=[`고객품질팀 주간 업무 보고\t(${rangeOf(W)})`,"",
    ["담당자","고객사","대상사업","품목","관리번호","협력사","구분",`지난주 할 일 (${shortRange(P)})`,"상태","메모",`이번주 할 일 (${shortRange(W)})`,"언제까지","상태","메모",`다음주 할 일 (${shortRange(nextKey(W))})`,"언제까지","메모"].join("\t")];
  let last=null;
  for(const r of rows){
    const it=r.it,p=r.prev,c=r.cur,n=r.nxt;
    lines.push([it.owner===last?"":it.owner,it.customer,it.project,it.part,it.po,it.vendor,it.category,
      p?p.task:"",p?p.status:"",p?p.memo:"",
      c?(c.carried?"(이월) ":"")+c.task:"",c?shortDate(c.due):"",c?c.status:"",c&&!c.carried?c.memo:"",
      n?n.task:"",n?shortDate(n.due):"",n?n.memo:""].map(clean).join("\t"));
    last=it.owner;
  }
  return lines.join("\n");
}
function copyReport(){
  const text=reportTSV();
  const fallback=()=>{$("copyText").value=text;$("scrim").hidden=false;$("copyDrawer").hidden=false;setTimeout(()=>{$("copyText").focus();$("copyText").select()},30)};
  try{navigator.clipboard.writeText(text).then(()=>toast("표를 복사했어요. 엑셀이나 메일에 붙여넣으세요."),fallback)}catch(e){fallback()}
}

/* ---------- settings ---------- */
let sEdit=null,sTab="members",sColor0=null;
function openSettings(){
  $("sTabWait").hidden=!F("waitOn");
  if(!canAddHere()){toast("내 목록은 내 팀 화면에서 고칠 수 있어요.");return}
  sEdit={};sRenAsk=null;renAskHide();
  for(const k of Object.keys(LIST_INFO))sEdit[k]=(st.lists[k]||[]).map(x=>({orig:x,val:x}));
  {const pc=personColors();sEdit.members.forEach(x=>x.color=pcol(pc,x.orig));}sColorOpen=null;
  const mine=sEdit.members.find(x=>x.orig===st.me.name);sColor0=mine?mine.color:null;
  sTab="members";renderSettings();
  $("sSave").disabled=false;
  $("scrim").hidden=false;$("settings").hidden=false;setTimeout(()=>$("sSave").focus(),30);
}
function renderSettings(){
  const info=LIST_INFO[sTab],mem=sTab==="members";
  document.querySelectorAll("#sTabs [data-list]").forEach(b=>{const k=b.dataset.list;b.setAttribute("aria-selected",k===sTab);b.textContent=`${LIST_INFO[k].label} ${sEdit[k].length}`});
  $("sHint").textContent=mem?info.hint:`${info.label} 목록이에요. 안 쓰는 건 지우고(✕), 자주 쓰는 건 위로(↑) 올려두세요.`;
  $("s-new").placeholder=mem?"":`새 ${info.label} 이름`;
  document.querySelector("#settings .addline").hidden=mem;$("sFoot").hidden=mem;$("sReset").hidden=mem;
  let arr=sEdit[sTab].map((x,i)=>({...x,i}));
  if(sTab==="vendors")arr.sort((a,b)=>a.val.localeCompare(b.val,"ko"));
  const used=n=>info.field?myItemsWith(info.field,n).length:0;
  $("s-list").innerHTML=arr.length?arr.map((x,pos)=>{
    if(mem){const me_=x.orig===st.me.name;
      return `<div class="li" data-i="${x.i}"><span class="num mono">${pos+1}</span>
        ${me_?`<button type="button" class="swatch" data-sw="${x.i}" style="background:var(--pc${x.color})" aria-label="내 색 고르기" aria-expanded="${sColorOpen===x.i}"></button>`:`<span class="swatch" style="background:var(--pc${x.color});cursor:default" aria-hidden="true"></span>`}
        <span style="flex:1;font-weight:${me_?700:500}">${esc(x.val)}${me_?' <span class="rtag">나</span>':""}</span>
        ${me_?'<span class="use">색을 눌러 바꾸기</span>':""}</div>${sColorOpen===x.i?palRow(x):""}`}
    const lock=sTab==="customers"&&x.orig==="내부";const n=x.orig?used(x.orig):0;
    return `<div class="li" data-i="${x.i}">
      <span class="num mono">${pos+1}</span>
      <input value="${esc(x.val)}" data-edit="${x.i}" aria-label="${esc(info.label)} 이름" ${lock?"readonly":""}>
      ${!x.orig?`<span class="chg">새로 추가</span>`:x.val.trim()&&x.val.trim()!==x.orig?`<span class="chg">✏️ 이름 바꿈${n?` · 내 업무 ${n}건`:""}</span>`:n?`<span class="use">내 업무 ${n}건</span>`:""}
      ${sTab==="customers"||sTab==="cats"||sTab==="projects"?`<button class="ib" type="button" data-up="${x.i}" aria-label="위로" ${pos===0?"disabled":""}>↑</button><button class="ib" type="button" data-down="${x.i}" aria-label="아래로" ${pos===arr.length-1?"disabled":""}>↓</button>`:""}
      <button class="ib del" type="button" data-del="${x.i}" aria-label="삭제" ${lock?"disabled":""}>✕</button></div>`}).join("")
    :`<div class="none">아직 ${esc(info.label)}가 없어요. 위에서 추가하세요.</div>`;
}
let sColorOpen=null;
function palRow(x){
  const taken=new Map(sEdit.members.filter((m,k)=>k!==x.i&&m.val.trim()&&st.lists.colors&&st.lists.colors[m.orig]!=null).map(m=>[m.color,m.val]));
  return `<div class="palrow" role="group" aria-label="내 색">${[...Array(PALETTE_N)].map((_,c)=>{const who=taken.get(c);return `<button type="button" class="pal${c===x.color?" on":""}" data-pick="${c}" style="background:var(--pc${c})" ${who?`disabled title="${esc(who)} 님이 쓰는 색"`:`title="이 색 고르기"`} aria-label="${who?esc(who)+" 님이 쓰는 색":"색 "+(c+1)}">${who?"✕":c===x.color?"✓":""}</button>`}).join("")}<span class="hint" style="margin:0">✕는 같은 팀 다른 사람이 쓰는 색이에요.</span></div>`;
}
// 비슷한 이름 찾기: 띄어쓰기, (주), 주식회사, 대소문자 무시
const normName=v=>String(v||"").toLowerCase().replace(/\(주\)|㈜|주식회사|\s+/g,"");
function similarIn(list,v){const n=normName(v);return list.find(x=>normName(x)===n&&x!==v)||null}
function addListItem(){
  const v=$("s-new").value.trim();if(!v||sTab==="members")return;
  if(sEdit[sTab].some(x=>x.val.trim()===v)){toast(`'${v}'은(는) 이미 목록에 있어요.`);return}
  const team=(st.teams.find(t=>t.id===st.team)||{}).lists||{};
  const pool=[...new Set([...(team[sTab]||[]),...sEdit[sTab].map(x=>x.val),...st.items.map(i=>i[LIST_INFO[sTab].field]).filter(Boolean)])];
  const sim=similarIn(pool,v);
  if(sim&&$("s-new").dataset.sim!==v){$("s-new").dataset.sim=v;toast(`혹시 '${sim}'인가요? 그대로 추가하려면 한 번 더 누르세요.`);return}
  delete $("s-new").dataset.sim;
  sEdit[sTab].push({orig:null,val:v});$("s-new").value="";renderSettings();$("s-new").focus();
}
// ✏️ 목록 이름을 바꾸면 그 이름으로 쓴 '내 업무'도 함께 바꿀지 묻기 (v3.29.0) — 내 업무만 · 📌 확정 보고는 따로 보관돼 그대로
const myItemsWith=(field,v)=>st.items.filter(it=>it[field]===v&&st.me&&it._email===st.me.email&&!it.sample);
function listRenames(){const out=[];for(const k of ["projects","customers","vendors","cats"]){const f=LIST_INFO[k].field;(sEdit[k]||[]).forEach(x=>{const v=x.val.trim();if(x.orig&&v&&v!==x.orig){const its=myItemsWith(f,x.orig);if(its.length)out.push({k,f,from:x.orig,to:v,its})}})}return out}
let sRenAsk=null;
function renAskShow(R){let b=$("sRen");if(!b){b=document.createElement("div");b.id="sRen";b.className="sren";$("settings").querySelector(".dfoot").insertAdjacentElement("beforebegin",b)}
  const n=new Set(R.flatMap(r=>r.its.map(i=>i._id))).size;
  b.innerHTML=`<p><b>✏️ 이름을 바꾼 항목이 있어요.</b> 그 이름으로 쓴 <b>내 업무 ${n}건</b>(지난 주 포함)도 함께 바꿀까요?</p><ul>${R.map(r=>`<li><span class="dim">${esc(LIST_INFO[r.k].label)}</span> '${esc(r.from)}' → '<b>${esc(r.to)}</b>' <span class="dim">· ${r.its.length}건</span></li>`).join("")}</ul><p class="hint" style="margin:0">내 업무만 바뀌어요. 다른 사람 업무와 📌 확정한 보고서는 그대로예요.</p><div class="sren-b"><button class="btn primary" type="button" data-sren="all">모두 바꾸기</button><button class="btn" type="button" data-sren="list">목록만 바꾸기</button><button class="btn ghost" type="button" data-sren="back">돌아가기</button></div>`;
  b.hidden=false;$("sSave").hidden=true;$("sCancel").hidden=true;$("sReset").hidden=true;b.querySelector("[data-sren=all]").focus()}
function renAskHide(){const b=$("sRen");if(b)b.hidden=true;$("sSave").hidden=false;$("sCancel").hidden=false;$("sReset").hidden=sTab==="members"}
document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("[data-sren]");if(!x)return;const k=x.dataset.sren;renAskHide();if(k==="back"){sRenAsk=null;return}sRenAsk=k;saveSettings()});
async function renApply(R){let ok=0,fail=0;const by=new Map();R.forEach(r=>r.its.forEach(it=>{const p=by.get(it._id)||{};p[r.f]=r.to;by.set(it._id,p)}));
  for(const [id,patch] of by){const it=st.items.find(i=>i._id===id);if(!it)continue;const {_id,...rest}=it;
    try{await st.db.doc("items/"+id).set(Object.assign({},rest,patch,{updatedAt:new Date().toISOString()}));Object.assign(it,patch);ok++}catch(_){fail++}}
  return {ok,fail}}
async function saveSettings(){
  const ren=sRenAsk;sRenAsk=null;const R=listRenames();
  if(R.length&&!ren){renAskShow(R);return}
  const lists={};
  for(const k of ["projects","customers","vendors","cats","reasons",...(F("waitOn")?["waitTypes"]:[])]){
    const vals=sEdit[k].map(x=>x.val.trim()).filter(Boolean);
    const dup=vals.find((v,i)=>vals.indexOf(v)!==i);
    if(dup){sTab=k;renderSettings();toast(`${LIST_INFO[k].label} '${dup}'이(가) 두 번 있어요.`);return}
    lists[k]=vals;
  }
  if(!lists.cats.length){sTab="cats";renderSettings();toast("구분을 하나 이상 남겨주세요.");return}
  if(!lists.customers.includes("내부"))lists.customers.push("내부");
  const pm=st.me.my_lists||{};if(!lists.waitTypes&&Array.isArray(pm.waitTypes))lists.waitTypes=pm.waitTypes;if(Array.isArray(pm.order))lists.order=pm.order;if(pm.mods)lists.mods=pm.mods;
  const mine=sEdit.members.find(x=>x.orig===st.me.name);
  const newColor=mine&&mine.color!==sColor0?mine.color:null;
  $("sSave").disabled=true;
  try{
    await api.setPrefs(newColor,lists);
    let rr=null;if(ren==="all"&&R.length){$("sSave").textContent="내 업무 바꾸는 중…";rr=await renApply(R)}
    st.me.my_lists=lists;applyLists();setDatalists();closeAll();render();toast(rr?(rr.fail?`목록을 저장하고 내 업무 ${rr.ok}건을 바꿨어요. ${rr.fail}건은 바꾸지 못했어요`:`목록을 저장하고 내 업무 ${rr.ok}건도 새 이름으로 바꿨어요`):"목록을 저장했어요. 업무 쓸 때 바로 골라 쓸 수 있어요");refreshSoon();
  }catch(e){toast(e&&e.code==="color_taken"?"같은 팀의 다른 사람이 쓰는 색이에요. 다른 색을 골라주세요.":errText(e))}
  finally{$("sSave").disabled=false;$("sSave").textContent="저장"}
}
$("sReset").onclick=()=>{
  const team=(st.teams.find(t=>t.id===st.team)||{}).lists||{};
  for(const k of ["projects","customers","vendors","cats"]){const src=Array.isArray(team[k])&&team[k].length?team[k]:(k==="cats"?CATS:k==="projects"?usedProjects():DEFAULT_LISTS[k]||[]);sEdit[k]=src.map(x=>({orig:x,val:x}))}
  sEdit.reasons=WHY0.map(x=>({orig:x,val:x}));
  sEdit.waitTypes=FA("waitDefaults").map(x=>({orig:x,val:x}));
  renderSettings();toast("팀 기본 목록을 불러왔어요. 저장을 눌러야 적용돼요.");
};
async function clearSamples(){
  const ids=st.items.filter(i=>i.sample).map(i=>i._id);
  $("clearConfirm").hidden=true;
  try{for(const id of ids)await st.db.doc("items/"+id).delete();toast(`예시 ${ids.length}건을 지웠어요`)}catch(e){handleWriteErr(e)}
}

/* ---------- events ---------- */
$("tab-write").onclick=()=>{if(st.view==="write")return;st.view="write";store.set("wk-view","write");render();wkIn($("writeView"),-1)};
$("tab-review").onclick=()=>{if(st.view==="review")return;st.view="review";store.set("wk-view","review");render();wkIn($("reviewView"),1)};
function paintMonthNav(){
  if(st.layout!=="month")return;const t=new Date(),m=st.month?parseKey(st.month):new Date(t.getFullYear(),t.getMonth(),1);
  const diff=(m.getFullYear()-t.getFullYear())*12+m.getMonth()-t.getMonth();
  $("weekTitle").textContent=`${m.getFullYear()}년 ${m.getMonth()+1}월`;
  $("weekRange").textContent=diff===0?"이번달":diff<0?`${-diff}달 전`:`${diff}달 후`;
}
function monthNav(v){const t=new Date();
  if(v==="today"){st.month=keyOf(new Date(t.getFullYear(),t.getMonth(),1));st.mSel=todayKey}
  else{const m=st.month?parseKey(st.month):new Date(t.getFullYear(),t.getMonth(),1);st.month=keyOf(new Date(m.getFullYear(),m.getMonth()+v,1));st.mSel=null}
  render()}
$("prevWeek").onclick=()=>{if(st.layout==="month")monthNav(-1);else{st.week=prevKey(st.week);render()}wkIn(wkCur(),-1)};
$("nextWeek").onclick=()=>{if(st.layout==="month")monthNav(1);else{st.week=keyOf(addDays(parseKey(st.week),7));render()}wkIn(wkCur(),1)};
$("thisWeek").onclick=()=>{const m=st.layout==="month",was=m?st.month:st.week;if(m)monthNav("today");else{st.week=CUR;render()}
  const now=m?st.month:st.week;if(was!==now)wkIn(wkCur(),String(was)<String(now)?1:-1)};
function recentOwners(){try{return JSON.parse(store.get("wk-recent-owners")||"[]")}catch(_){return []}}
// 칩 줄에 이미 보이는 사람을 누르면 순서를 바꾸지 않음 (v3.26.2): 🔎 목록에서 고른 사람만 최근 본 사람에 올림
function pickOwner(o,pop){const ch=o!==st.owner;st.owner=o;store.set("wk-owner",o);if(o!=="전체"&&pop){const r=[o,...recentOwners().filter(x=>x!==o)].slice(0,6);store.set("wk-recent-owners",JSON.stringify(r))}ownerPopOpen=false;render();if(ch)wkIn(wkCur(),0)}
let ownerPopOpen=false,ownerQ="";
function paintOwnerChips(owners){
  const box=$("ownerChips"),me=st.me&&owners.includes(st.me.name)?st.me.name:null,pc=personColors();
  const chip=o=>`<button class="chip" aria-pressed="${o===st.owner}" data-owner="${esc(o)}">${o===me?esc(o)+' <span class="hint" style="margin:0;font-size:11px">나</span>':esc(o)}</button>`;
  const ordered=me?["전체",me,...owners.filter(o=>o!=="전체"&&o!==me)]:owners;
  box.innerHTML=ordered.map(chip).join("");
  // 보이는 사람 수: 넓은 PC 8명, 좁은 PC 5명, 휴대폰 4명 (+N명). 한 명만 남으면 그냥 다 보여줌
  const one=()=>box.scrollHeight<=box.firstElementChild.offsetHeight*1.6;
  const cap=innerWidth>=1280?8:innerWidth>700?5:4;
  const people=ordered.filter(o=>o!=="전체");
  if(!box.firstElementChild||(people.length<=cap+1&&one())){if(!ownerPopOpen)return}
  const rest=owners.filter(o=>o!=="전체"&&o!==me);
  const rec=recentOwners().filter(o=>rest.includes(o));
  const cand=[...rec,...rest.filter(o=>!rec.includes(o))];   // 최근 본 사람 먼저, 그다음 팀 순서
  for(let k=Math.min(cand.length,cap-(me?1:0));k>=0;k--){
    const vis=cand.slice(0,k),sel=st.owner!=="전체"&&st.owner!==me&&rest.includes(st.owner);if(sel&&k&&!vis.includes(st.owner))vis[k-1]=st.owner;   // 고른 사람이 숨어 있으면 맨 끝 자리에만 넣음
    const shown=["전체",...(me?[me]:[]),...vis.sort((a,b)=>rest.indexOf(a)-rest.indexOf(b))],hid=rest.filter(o=>!shown.includes(o));   // 보이는 칩은 늘 팀 순서
    box.innerHTML=shown.map(chip).join("")+`<span class="ochip-more"><button class="chip" type="button" data-omore="1" aria-expanded="${ownerPopOpen}" title="사람 찾기">🔎 +${hid.length}명 <span aria-hidden="true">▾</span></button>${ownerPopOpen?`<div class="opop" role="dialog" aria-label="담당자 고르기"><input id="ownerQ" placeholder="이름 찾기" autocomplete="off" value="${esc(ownerQ)}"><div class="ogrid">${ownerGrid(rest,pc)}</div></div>`:""}</span>`;
    if(one())break;
  }
  if(ownerPopOpen){const q=$("ownerQ");if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}}
}
function ownerGrid(rest,pc){const q=ownerQ.trim();const list=rest.filter(o=>!q||o.includes(q));
  return list.length?list.map(o=>`<button type="button" data-opick="${esc(o)}" aria-pressed="${o===st.owner}"><i style="background:var(--pc${pcol(pc,o)})"></i>${esc(o)}</button>`).join(""):`<div class="onone">'${esc(q)}'(이)라는 사람이 없어요</div>`}
$("ownerChips").onclick=e=>{
  if(e.target.closest("#ownerQ"))return;
  const mo=e.target.closest("[data-omore]");if(mo){ownerPopOpen=!ownerPopOpen;ownerQ="";render();return}
  const pk=e.target.closest("[data-opick]");if(pk){pickOwner(pk.dataset.opick,true);return}
  const b=e.target.closest("[data-owner]");if(!b)return;pickOwner(b.dataset.owner)};
$("ownerChips").addEventListener("input",e=>{if(e.target.id!=="ownerQ")return;ownerQ=e.target.value;const g=$("ownerChips").querySelector(".ogrid");
  const owners=["전체",...st.lists.members];const me=st.me&&owners.includes(st.me.name)?st.me.name:null;
  if(g)g.innerHTML=ownerGrid(owners.filter(o=>o!=="전체"&&o!==me),personColors())});
$("ownerChips").addEventListener("keydown",e=>{if(e.target.id==="ownerQ"&&e.key==="Enter"){const f=$("ownerChips").querySelector("[data-opick]");if(f)pickOwner(f.dataset.opick,true)}});
document.addEventListener("click",e=>{if(ownerPopOpen&&!e.target.closest(".ochip-more")){ownerPopOpen=false;render()}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&ownerPopOpen){ownerPopOpen=false;render()}});
addEventListener("resize",()=>{if(st.me&&!$("ownerChips").closest("[hidden]"))paintOwnerChips(["전체",...st.lists.members])});
$("moreBtn").addEventListener("click",()=>requestAnimationFrame(()=>{if(st.me)paintOwnerChips(["전체",...st.lists.members])}));
$("summary").onclick=e=>{const b=e.target.closest("[data-status]");if(!b)return;const s=b.dataset.status;st.status=!s||st.status===s?null:s;render()};
$("moreBtn").onclick=()=>{st.moreOpen=!st.moreOpen;render()};
$("resetFilters").onclick=()=>{st.cat="전체";st.cust="전체";render()};
$("catFilter").onchange=e=>{st.cat=e.target.value;render()};
$("custFilter").onchange=e=>{st.cust=e.target.value;render()};
$("q").oninput=e=>{st.q=e.target.value.trim();render()};
$("rows").onclick=e=>{
  const fv=e.target.closest("[data-fixv]");if(fv){e.stopPropagation();openVpop(fv);return}
  const q=e.target.closest("[data-qs]");if(q){e.stopPropagation();st.popFor===q.dataset.qs?closePop():openPop(q);return}
  const a=e.target.closest("[data-add]");if(a){if(canAddHere())openDrawer(null,st.me.name);return}
  const pl=e.target.closest("[data-plan]");if(pl){openDrawer(pl.dataset.plan,null,true);return}
  const tr=e.target.closest("tr[data-id]");if(tr)openSummary(tr.dataset.id)};
$("rows").onkeydown=e=>{if(e.key==="Enter"&&e.target.matches("tr[data-id]"))openSummary(e.target.dataset.id)};
$("reviewView").onclick=e=>{const ad=e.target.closest("[data-rhadd]");const rw=e.target.closest("[data-rhwho]");if(rw){pickOwner(rw.dataset.rhwho);return}if(ad){st.view="write";store.set("wk-view","write");render();if(canAddHere())openDrawer(null,st.me.name);return}const b=e.target.closest("[data-id]");if(b)openSummary(b.dataset.id)};
$("pop").onclick=e=>{const b=e.target.closest("[data-set]");if(b&&st.popFor)quickStatus(st.popFor,b.dataset.set)};
document.addEventListener("click",e=>{if(!$("pop").hidden&&!e.target.closest("#pop")&&!e.target.closest("[data-qs]"))closePop();
  if(!$("vpop").hidden&&!e.target.closest("#vpop")&&!e.target.closest("[data-fixv]"))closeVpop()});
window.addEventListener("scroll",e=>{closePop();if(!$("vpop").hidden&&!(e.target&&e.target.closest&&e.target.closest("#vpop")))closeVpop()},true);window.addEventListener("resize",()=>{closePop();closeVpop()});
/* ---------- 협력사 미입력 바로 수정 ---------- */
let vpFor=null;
function openVpop(btn){
  closePop();
  const it=st.items.find(i=>i._id===btn.dataset.fixv);if(!canEdit(it))return;
  vpFor=it._id;
  const vs=[...st.lists.vendors||[]].sort((a,b)=>a.localeCompare(b,"ko"));
  $("vp-sel").innerHTML=[["","선택하세요"],...vs.map(v=>[v,v]),["__new","+ 새 협력사…"]].map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join("");
  $("vp-new").hidden=true;$("vp-new").value="";$("vp-err").hidden=true;
  $("vp-what").textContent=`${it.project}${it.part?" · "+it.part:""}`;
  const pop=$("vpop");pop.hidden=false;
  const r=btn.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
  let top=r.bottom+6;if(top+ph>innerHeight-12)top=r.top-ph-6;
  pop.style.left=Math.max(12,Math.min(r.left,innerWidth-pw-12))+"px";pop.style.top=Math.max(12,top)+"px";
  $("vp-sel").focus();
}
function closeVpop(){$("vpop").hidden=true;vpFor=null}
async function saveVpop(){
  const it=st.items.find(i=>i._id===vpFor);if(!it||!st.db)return;
  const sel=$("vp-sel").value,v=(sel==="__new"?$("vp-new").value:sel).trim();
  if(!v){$("vp-err").textContent="협력사를 고르거나 이름을 적어주세요.";$("vp-err").hidden=false;(sel==="__new"?$("vp-new"):$("vp-sel")).focus();return}
  const {_id,...rest}=it;
  const body=Object.assign({},rest,{vendor:v,updatedAt:new Date().toISOString()});delete body.sample;
  $("vp-save").disabled=true;
  try{
    await st.db.doc("items/"+_id).set(body);
    if(!(st.lists.vendors||[]).includes(v)){try{await st.db.doc("config/lists").set(Object.assign({},st.lists,{vendors:[...(st.lists.vendors||[]),v]}))}catch(_){}}
    closeVpop();toast(`'${it.project}' 협력사를 ${v}(으)로 입력했어요`);
  }catch(e){handleWriteErr(e)}
  finally{$("vp-save").disabled=false}
}
$("vp-sel").onchange=e=>{const n=e.target.value==="__new";$("vp-new").hidden=!n;if(n)$("vp-new").focus()};
$("vp-cancel").onclick=closeVpop;$("vp-save").onclick=saveVpop;
$("vpop").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.tagName!=="BUTTON"){e.preventDefault();saveVpop()}});
$("dClose").onclick=cancelEdit;$("cancelBtn").onclick=cancelEdit;
$("doneMode").onclick=e=>{const b=e.target.closest("[data-done]");if(!b)return;st.doneMode=b.dataset.done;store.set("wk-done",st.doneMode);render()};
$("carryNext").onclick=()=>{
  const task=$("w-task").value.trim(),msg=$("carryNextMsg");
  if(!task){msg.textContent="이번주 할 일이 비어 있어서 가져올 내용이 없어요.";msg.hidden=false;$("w-task").focus();return}
  const N=nextKey(st.week),nFri=keyOf(addDays(parseKey(N),4)),due=$("w-due").value;
  $("n-task").value=task;
  $("n-due").value=due&&due>=N?due:nFri;$("n-start").value=N;d3Hint("n");
  msg.textContent=due&&due>=N?"이번주 할 일과 기한을 그대로 가져왔어요. 필요하면 고친 뒤 저장하세요.":`이번주 할 일을 가져오고, 기한은 다음주 금요일(${shortDate(nFri)})로 맞췄어요. 필요하면 고친 뒤 저장하세요.`;
  msg.hidden=false;$("n-task").focus();
};
$("sumClose").onclick=closeAll;$("sumClose2").onclick=closeAll;
$("sumEdit").onclick=()=>{const id=st.sumFor;$("sumDrawer").hidden=true;st.sumFor=null;openDrawer(id);st.fromSum=id};
$("sumBody").onclick=e=>{const fv=e.target.closest("[data-fixv]");if(fv){e.stopPropagation();openVpop(fv);return}const b=e.target.closest("[data-sumqs]");if(b&&st.sumFor)quickStatus(st.sumFor,b.dataset.sumqs)};$("scrim").onclick=closeAll;$("cClose").onclick=closeAll;
$("saveBtn").onclick=save;$("form").onsubmit=e=>{e.preventDefault();save()};
$("delBtn").onclick=()=>{const two=!$("wClr").hidden&&!$("nClr").hidden;$("delNext").hidden=!two;
  $("delMsg").textContent=two?"이번주 · 다음주가 모두 지워집니다. 다음주 계획만 지울까요, 업무 전체를 지울까요?":"이 업무와 모든 주간 기록을 삭제할까요?";$("delConfirm").hidden=false;$("delBtn").hidden=true};
$("delNext").onclick=()=>{$("delConfirm").hidden=true;$("delBtn").hidden=false;wkClr("n",true);save()};
function doneAskEnd(del){$("doneAsk").hidden=true;$("saveBtn").hidden=false;$("cancelBtn").hidden=false;$("delBtn").hidden=false;st.doneAsked=true;const fut=st.doneFut||[],N=nextKey(st.week);st.doneFut=null;if(del){if(fut.includes(N))wkClr("n",true);st.clrAhead=fut.some(k=>k>N)}save()}
$("doneDel").onclick=()=>doneAskEnd(true);$("doneKeep").onclick=()=>doneAskEnd(false);
function wkClr(k,on){st.clr=Object.assign({},st.clr,{[k]:on});$(k+"Fs").hidden=on;$(k+"ClrNote").hidden=!on;const b=$(k+"Clr");if(b)b.classList.toggle("on",on)}
$("form").addEventListener("click",e=>{const c=e.target.closest("[data-wkclr]");if(c){wkClr(c.dataset.wkclr,true);return}const u=e.target.closest("[data-wkundo]");if(u)wkClr(u.dataset.wkundo,false)});
$("delNo").onclick=()=>{$("delConfirm").hidden=true;$("delBtn").hidden=false};
$("delYes").onclick=del;
$("copyReport").onclick=copyReport;
document.querySelector(".viewmode").onclick=e=>{const b=e.target.closest("[data-layout]");if(!b)return;st.layout=b.dataset.layout;store.set("wk-layout",st.layout);render()};
$("monthView").onclick=e=>{
  if(e.target.closest("[data-legtog]")){st.legOpen=!st.legOpen;renderMonth();return}
  const nv=e.target.closest("[data-mnav]");
  if(nv){const v=nv.dataset.mnav,t=new Date();
    if(v==="today"){st.month=keyOf(new Date(t.getFullYear(),t.getMonth(),1));st.mSel=todayKey}
    else{const m=parseKey(st.month);st.month=keyOf(new Date(m.getFullYear(),m.getMonth()+(+v),1));st.mSel=null}
    renderMonth();return}
  if(e.target.closest("[data-mpclose]")){closeMpop();return}
  const ad=e.target.closest("[data-addday]");if(ad){e.stopPropagation();closeMpop();addOnDay(ad.dataset.addday);return}
  const mo=e.target.closest("[data-more]");
  if(mo&&!matchMedia("(max-width:720px)").matches&&innerWidth<1000){e.stopPropagation();const k=mo.dataset.more;if(st.mPop===k){closeMpop();return}st.mSel=k;st.mPop=null;renderMonth();openMpop(k);return}
  if(e.target.closest(".mpop")&&!e.target.closest("[data-id]"))return;
  if(st.mPop&&!e.target.closest("[data-id]")){closeMpop()}
  const seg=e.target.closest("[data-id]");if(seg){openSummary(seg.dataset.id);return}
  const d=e.target.closest("[data-day]");if(d){const k=d.dataset.day;if(k.slice(0,7)!==st.month.slice(0,7))st.month=k.slice(0,8)+"01";st.mSel=k;renderMonth();
    if(matchMedia("(max-width:720px)").matches)setTimeout(()=>$("monthView").querySelector(".mlist").scrollIntoView({behavior:"smooth",block:"start"}),30)}
};
function addOnDay(k){
  // 그 날짜가 속한 주를 '이번주'로 잡고, 언제까지에 그 날짜를 미리 넣어 새 업무 창을 연다
  st.mSel=k;
  const wk=keyOf(mondayOf(parseKey(k)));
  if(wk!==st.week){st.weekBack=st.week;st.week=wk}
  if(!canAddHere())return;
  openDrawer(null,st.me.name);
  $("w-due").value=k;if($("w-start").value>k)$("w-start").value=k;d3Hint("w");
}
document.addEventListener("mousedown",e=>{if(st.mPop&&!e.target.closest(".mpop")&&!e.target.closest("[data-more]")&&!e.target.closest("#sumDrawer")&&!e.target.closest("#drawer"))closeMpop()});
$("f-customer").onchange=e=>{const n=e.target.value==="__new";$("f-customer-new").hidden=!n;if(n)$("f-customer-new").focus()};
$("f-cat").onchange=e=>{const n=e.target.value==="__new";$("f-cat-new").hidden=!n;if(n)$("f-cat-new").focus()};
$("f-vendor").onchange=e=>{const n=e.target.value==="__new";$("f-vendor-new").hidden=!n;if(n)$("f-vendor-new").focus()};
$("sTabs").onclick=e=>{const b=e.target.closest("[data-list]");if(!b)return;sTab=b.dataset.list;renderSettings()};
$("s-add").onclick=addListItem;
$("s-new").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();addListItem()}};
$("s-list").oninput=e=>{const i=e.target.dataset.edit;if(i==null)return;sEdit[sTab][+i].val=e.target.value};
$("s-list").addEventListener("change",e=>{if(e.target.dataset.edit!=null)renderSettings()});
$("s-list").onclick=e=>{
  const sw=e.target.closest("[data-sw]");if(sw){const i=+sw.dataset.sw;sColorOpen=sColorOpen===i?null:i;renderSettings();return}
  const pk=e.target.closest("[data-pick]");if(pk&&sColorOpen!=null){sEdit.members[sColorOpen].color=+pk.dataset.pick;sColorOpen=null;renderSettings();return}
  const d=e.target.closest("[data-del]"),u=e.target.closest("[data-up]"),w=e.target.closest("[data-down]");
  const a=sEdit[sTab];
  if(d){a.splice(+d.dataset.del,1);renderSettings()}
  else if(u){const i=+u.dataset.up;if(i>0){[a[i-1],a[i]]=[a[i],a[i-1]];renderSettings()}}
  else if(w){const i=+w.dataset.down;if(i<a.length-1){[a[i+1],a[i]]=[a[i],a[i+1]];renderSettings()}}
};
$("openSettings").onclick=openSettings;$("sClose").onclick=closeAll;$("sCancel").onclick=closeAll;$("sSave").onclick=saveSettings;
$("clearSamples").onclick=()=>{$("clearConfirm").hidden=false};
$("clearNo").onclick=()=>{$("clearConfirm").hidden=true};
$("clearYes").onclick=clearSamples;
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(st.mPop&&$("drawer").hidden&&$("sumDrawer").hidden){closeMpop();return}if(!$("vpop").hidden){closeVpop();return}if(!$("pop").hidden){closePop();return}if(!$("drawer").hidden){cancelEdit();return}if(!$("settings").hidden||!$("copyDrawer").hidden||!$("sumDrawer").hidden)closeAll()});

render();

/* ---------- 데이터·로그인 (Supabase. 주소가 없으면 체험용 브라우저 저장) ---------- */
const CONFIGURED=!!(SUPABASE_URL&&SUPABASE_ANON_KEY&&window.supabase);
const DEFAULT_PIN="0426";
const DEMO_ITEMS=[];
function pinProblem(pin){
  if(!/^\d{6}$/.test(pin))return "숫자 6자리로 입력해 주세요.";
  if(/^(\d)\1{5}$/.test(pin))return "같은 숫자만 반복할 수는 없어요.";
  const d=[...pin].map(Number);
  if(d.every((v,i)=>i===0||v===(d[i-1]+1)%10)||d.every((v,i)=>i===0||v===(d[i-1]+9)%10))return "123456처럼 이어지는 숫자는 쓸 수 없어요.";
  if(pin.startsWith(DEFAULT_PIN))return "처음 비밀번호(0426)로 시작하는 번호는 쓸 수 없어요.";
  return null;
}
const mkErr=(code,message,extra)=>Object.assign(new Error(message||code),{code},extra||{});
function errText(e){
  if(!e)return "처리하지 못했어요. 잠시 후 다시 해주세요.";
  if(e.hint)return e.hint;
  if(e.code==="42501"||e.code==="not_allowed")return "이 작업을 할 권한이 없어요.";
  if(e.code==="23505")return "이미 등록된 값이에요.";
  if(e.message&&/[가-힣]/.test(e.message))return e.message;
  return "처리하지 못했어요. 인터넷 연결을 확인하고 다시 해주세요.";
}
const stripPriv=d=>{const o={};for(const k in d)if(k[0]!=="_")o[k]=d[k];delete o.sample;return o};

/* ----- 실제 서버 ----- */
const sb=CONFIGURED?window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:"wk-auth"}}):null;
const FN_URL=SUPABASE_URL.replace(/\/+$/,"")+"/functions/v1/wk-auth";
const chk=r=>{if(r.error)throw r.error;return r.data};
// v4.10.0.2: Supabase 는 한 번에 1,000줄까지만 줌 → 1,000줄씩 끝까지 나눠 받기 (사업관리 공정 · 주차 기록 · 팀 업무가 잘려 '공정이 없어요'로 보이던 문제)
// v4.10.0.3: 서버 한도(Max rows)가 1,000보다 작아도 되게 — 받은 만큼 넘기고, 빈 쪽이 올 때까지
async function sbAll(mk){const out=[];let i=0;for(let k=0;k<400;k++){const r=await mk().range(i,i+999);if(r.error)return i?{data:out,error:null}:r;const d=r.data||[];if(!d.length)break;out.push(...d);i+=d.length}return {data:out,error:null}}
const remote={
  async sessionEmail(){const {data}=await sb.auth.getSession();return data.session&&data.session.user&&data.session.user.email?data.session.user.email.toLowerCase():null},
  async fn(action,body,withAuth){
    const h={"Content-Type":"application/json",apikey:SUPABASE_ANON_KEY};
    if(withAuth){const {data}=await sb.auth.getSession();if(data.session)h.Authorization="Bearer "+data.session.access_token}
    let r;try{r=await fetch(FN_URL,{method:"POST",headers:h,body:JSON.stringify(Object.assign({action},body))})}catch(_){throw mkErr("network","서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.")}
    let j={};try{j=await r.json()}catch(_){}
    if(!r.ok)throw mkErr(j.error||"server",j.message||"서버에서 문제가 생겼어요. 잠시 후 다시 해주세요.",{left:j.left,seconds:j.seconds});
    return j;
  },
  async login(email,pin){const j=await this.fn("login",{email,pin});const r=await sb.auth.setSession(j.session);if(r.error)throw r.error;return j},
  async changePin(oldPin,newPin){return this.fn("change_pin",{old_pin:oldPin,new_pin:newPin},true)},
  async resetPin(email){return this.fn("reset_pin",{email},true)},
  async requestPin(email){const r=await sb.rpc("wk_request_pin_reset",{p_email:email});if(r.error)throw r.error},   // 로그인 전에도 됨 (요청만 남김)
  async pinRequests(){const r=await sb.from("wk_pin_requests").select("*").order("created_at");return r.error?[]:(r.data||[])},
  async delPinRequest(email){chk(await sb.from("wk_pin_requests").delete().eq("email",email))},
  async setPeerView(on){const r=await sb.rpc("wk_set_peer_view",{p_on:!!on});if(r.error)throw r.error},
  async orgPeople(){const r=await sb.rpc("wk_org_people");if(r.error)throw Object.assign(r.error,r.error.code==="PGRST202"?{hint:"서버 준비가 안 됐어요. 운영 관리자가 SQL 21-org-view.sql 을 실행해야 해요."}:{});return r.data||[]},
  async directory(){const r=await sb.rpc("wk_directory");return r.error?[]:(r.data||[])},
  // 📐 사업 관리 (17-projects.sql 안 돌렸으면 빈 목록)
  // 📅 납기 달력 (37-due-calendar.sql): 회사 전체 납기만 · 서버 함수가 없으면 nofn 표시 → 화면이 지금 볼 수 있는 사업으로 대신
  async dueList(from,to){const r=await sb.rpc("wk_due_list",{p_from:from,p_to:to});if(r.error)throw Object.assign(r.error,{nofn:r.error.code==="PGRST202"||/wk_due_list/.test(r.error.message||"")});return Array.isArray(r.data)?r.data:[]},
  async projReqs(team){const r=await sb.from("wk_proj_requests").select("*").eq("team_id",team).order("created_at",{ascending:false}).limit(100);if(r.error)throw r.error;return r.data||[]},   // v4.6.0.1 🔔 사업 추가 요청 새로 받기
  async projList(team){const a=await sb.from("wk_projects").select("*").eq("team_id",team).order("created_at");if(a.error)throw a.error;const P=a.data||[];
    const rq=await sb.from("wk_proj_requests").select("*").eq("team_id",team).order("created_at",{ascending:false}).limit(100),reqs=rq.error?[]:(rq.data||[]);
    // 🤝 참여 팀 (28-proj-cowork.sql): 우리 팀이 받은 제안 + 우리 팀 사업에 낸 제안 · 수락한 사업은 함께 불러옴
    const [l1,l2]=await Promise.all([sb.from("wk_proj_teams").select("*").eq("team_id",team),sb.from("wk_proj_teams").select("*").eq("host_team",team)]);
    const links=[...(l1.error?[]:l1.data||[]),...(l2.error?[]:l2.data||[]).filter(x=>x.team_id!==team)];
    const pids=[...new Set(links.filter(l=>l.team_id===team&&l.status==="accepted").map(l=>l.project_id))].filter(id=>!P.some(p=>p.id===id));
    if(pids.length){const c=await sb.from("wk_projects").select("*").in("id",pids);if(!c.error)P.push(...(c.data||[]))}
    const lp=[...new Set(links.map(l=>l.project_id))],tk=lp.length?await sb.from("wk_proj_talk").select("*").in("project_id",lp).order("created_at"):{data:[]},talk=tk.error?[]:(tk.data||[]);
    const ids=P.map(p=>p.id);
    if(!ids.length)return {projects:[],items:[],weeks:[],notes:[],log:[],notices:[],requests:reqs,links,talk};
    const [b,c,d,e,f,g]=await Promise.all([sbAll(()=>sb.from("wk_proj_items").select("*").in("project_id",ids).order("id")),sbAll(()=>sb.from("wk_proj_weeks").select("*").in("project_id",ids).order("item_id").order("week")),sbAll(()=>sb.from("wk_proj_notes").select("*").in("project_id",ids).order("created_at").order("id")),sb.from("wk_proj_log").select("*").in("project_id",ids).order("at",{ascending:false}).limit(400),sb.from("wk_proj_notices").select("*").eq("team_id",team).order("created_at",{ascending:false}).limit(100),pids.length?sb.from("wk_proj_notices").select("*").in("project_id",pids).order("created_at",{ascending:false}).limit(100):Promise.resolve({data:[]})]);
    if(b.error)throw Object.assign(b.error,{hint:"서버 준비가 안 됐어요. 운영 관리자가 SQL 18-projects-v2.sql 을 실행해야 해요."});
    return {projects:P,items:b.data||[],weeks:c.error?[]:(c.data||[]),notes:d.error?[]:(d.data||[]),log:e.error?[]:(e.data||[]),notices:[...(f.error?[]:(f.data||[])),...(g.error?[]:(g.data||[]))],requests:reqs,links,talk}},
  // 🤝 제안 · 답 · 의견 (서버 wk_proj_co_act 가 순서 · 권한을 지킴)
  async projCo(pid,team,kind,body,scope){const r=await sb.rpc("wk_proj_co_act",{p_project:pid,p_team:team,p_kind:kind,p_body:body||"",p_scope:scope==null?null:scope});
    if(r.error){const m={scope_needed:"요청 내용(맡을 대공정 · 범위 · 기간)을 5자 이상 적어 주세요",reason_needed:"사유를 적어 주세요",leader_only:"참여 팀 팀장만 할 수 있어요",host_only:"주관 팀장 · 책임자 · 상위 조직장만 할 수 있어요",bad_state:"이미 처리된 제안이에요. 새로 고침 해 주세요",already_in:"이미 함께하는 팀이에요",same_team:"주관 팀은 고를 수 없어요"}[r.error.message];
      if(m)r.error.hint=m;else if(/wk_proj_co_act/.test(r.error.message||""))r.error.hint="서버 준비가 안 됐어요. 운영 관리자가 SQL 28-proj-cowork.sql 을 실행해야 해요.";throw r.error}return r.data},
  async projSave(row,isNew){if(isNew){chk(await sb.from("wk_projects").insert(row));return}const {id,...patch}=row;delete patch.team_id;delete patch.created_by;const r=chk(await sb.from("wk_projects").update(patch).eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  // 공정은 한 줄씩: 새로 넣기 · 바꾼 칸만 고치기 · 지우기 (여러 명이 동시에 고쳐도 서로 덮어쓰지 않게)
  async projItemAdd(rows){chk(await sb.from("wk_proj_items").insert(rows))},
  async projItemSet(id,patch){const r=chk(await sb.from("wk_proj_items").update(patch).eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async projItemDel(ids){chk(await sb.from("wk_proj_items").delete().in("id",ids))},
  async projWeekSave(row){chk(await sb.from("wk_proj_weeks").upsert(row,{onConflict:"item_id,week"}))},
  // 📣 사업별 공지 (팀장) · ✋ 사업 추가 요청 (팀원 → 팀장 수락)
  async projNoticeSave(row,isNew){if(isNew){chk(await sb.from("wk_proj_notices").insert(row));return}const {id,...patch}=row;const r=chk(await sb.from("wk_proj_notices").update(patch).eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async projNoticeDel(id){const r=chk(await sb.from("wk_proj_notices").delete().eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async projReqAdd(row){chk(await sb.from("wk_proj_requests").insert(row))},
  async projReqSet(id,patch){const r=chk(await sb.from("wk_proj_requests").update(patch).eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  // 사업 삭제 결재 (상급자 · 대표) · 휴지통 · 받은 요청 (v3.23.0)
  async canApprove(team){const r=await sb.rpc("wk_can_approve",{p_team:team});return !r.error&&!!r.data},
  async projApprover(team){const r=await sb.rpc("wk_proj_approver",{p_team:team});return r.error?null:r.data},
  async projDelete(id,req){const r=await sb.rpc("wk_proj_delete",{p_id:id,p_req:req||null});if(r.error)throw r.error},
  async projTrash(){const r=await sb.rpc("wk_proj_trash");if(r.error)throw r.error;return r.data||[]},
  async projRestore(tid){const r=await sb.rpc("wk_proj_restore",{p_trash:tid});if(r.error)throw r.error;return r.data},
  async projInbox(){const r=await sb.from("wk_proj_requests").select("*").eq("kind","delete").order("created_at",{ascending:false}).limit(200);return r.error?[]:(r.data||[])},
  // 📝 회의록 (SQL 22)
  async meetList(){const r=await sb.from("wk_meetings").select("*").order("mdate",{ascending:false}).order("updated_at",{ascending:false}).limit(300);if(r.error){if(/wk_meetings/.test(r.error.message||""))return null;throw r.error}return r.data||[]},
  async meetSave(row,summary){const r=await sb.rpc("wk_meet_save",{p:row,p_summary:summary||null});if(r.error)throw r.error;return r.data},
  async meetDelete(id){const r=await sb.rpc("wk_meet_delete",{p_id:id});if(r.error)throw r.error},
  async meetTrash(){const r=await sb.rpc("wk_meet_trash");return r.error?[]:(r.data||[])},
  async meetRestore(tid){const r=await sb.rpc("wk_meet_restore",{p_trash:tid});if(r.error)throw r.error},
  async meetLog(id){const r=await sb.from("wk_meet_log").select("*").eq("meeting_id",id).order("rev",{ascending:false});if(r.error)throw r.error;return r.data||[]},
  async meetCmts(ids){if(!ids.length)return [];const r=await sb.from("wk_meet_cmts").select("*").in("meeting_id",ids).order("created_at");return r.error?[]:(r.data||[])},
  async meetCmtAdd(row){chk(await sb.from("wk_meet_cmts").insert(row))},
  async meetCmtDel(id){const r=chk(await sb.from("wk_meet_cmts").delete().eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async meetPulls(ids){if(!ids.length)return [];const r=await sb.from("wk_meet_pulls").select("*").in("meeting_id",ids);return r.error?[]:(r.data||[])},
  async meetPull(row){chk(await sb.from("wk_meet_pulls").upsert(row))},
  async meetRsvp(ids){if(!ids.length)return [];const r=await sb.from("wk_meet_rsvp").select("*").in("meeting_id",ids);return r.error?[]:(r.data||[])},
  async meetRsvpNotes(ids){if(!ids.length)return [];const r=await sb.from("wk_meet_rsvp_note").select("*").in("meeting_id",ids);return r.error?[]:(r.data||[])},
  async meetRsvpSet(id,status,reason){const r=await sb.rpc("wk_meet_rsvp_set",{p_id:id,p_status:status,p_reason:reason||null});if(r.error)throw Object.assign(r.error,r.error.code==="PGRST202"?{hint:"서버 준비가 안 됐어요. 운영 관리자가 SQL 23-meet-plus.sql 을 실행해야 해요."}:{})},
  // 🧾 ITS (SQL 31) — 읽기는 표에서, 쓰기는 모두 서버 함수로 (권한은 서버가 확인)
  async itsList(){const r=await sb.from("wk_its").select("*").order("last_at",{ascending:false}).limit(500);if(r.error){if(/wk_its/.test(r.error.message||"")||r.error.code==="42P01")return null;throw r.error}return r.data||[]},
  async itsActs(ids){return this.itsChunk(ids,c=>sb.from("wk_its_act").select("*").in("its_id",c).order("sort"))},
  async itsChunk(ids,q){const out=[];for(let k=0;k<ids.length;k+=120){const r=await q(ids.slice(k,k+120));if(r.error)return out;out.push(...(r.data||[]))}return out},   // 주소가 너무 길어지지 않게 120개씩
  async itsLogs(ids){const L=await this.itsChunk(ids,c=>sb.from("wk_its_log").select("*").in("its_id",c).order("at"));return L.sort((a,b)=>String(a.at).localeCompare(String(b.at)))},
  async itsPulls(){const r=await sb.from("wk_its_pulls").select("*");return r.error?[]:(r.data||[])},
  async itsRpc(fn,args){const r=await sb.rpc(fn,args);if(r.error)throw Object.assign(r.error,r.error.code==="PGRST202"?{hint:"서버 준비가 안 됐어요. 운영 관리자가 SQL 31-its.sql 을 실행해야 해요."}:{});return r.data},
  async itsSave(p){return this.itsRpc("wk_its_save",{p})},
  async itsActSet(id,p){return this.itsRpc("wk_its_act_set",{p_id:id,p})},
  async itsLogAdd(p){return this.itsRpc("wk_its_log_add",{p})},
  async itsRowAdd(p){return this.itsRpc("wk_its_row_add",{p})},
  async itsMeetSync(mid,p){return this.itsRpc("wk_its_meet_sync",{p_meet:mid,p})},
  async itsPull(aid,item){return this.itsRpc("wk_its_pull",{p_act:aid,p_item:item})},
  async itsTopics(){const r=await sb.from("wk_its_topic").select("*").order("created_at");return r.error?[]:(r.data||[])},
  async itsTopicSave(p){return this.itsRpc("wk_its_topic_save",{p})},
  // 🔒 대표 · 임원 공유 대상 (SQL 26)
  async execList(){const r=await sb.from("wk_people").select("email").eq("is_exec",true);return r.error?null:(r.data||[]).map(x=>x.email)},
  async execShares(){const r=await sb.from("wk_exec_shares").select("viewer_email,kind").eq("owner_email",st.me.email);if(r.error)throw Object.assign(r.error,r.error.code==="42P01"||r.error.code==="PGRST205"?{hint:"서버 준비가 안 됐어요. 운영 관리자가 SQL 26-exec.sql 을 실행해야 해요."}:{});return r.data||[]},
  async execShareSet(kind,emails){chk(await sb.from("wk_exec_shares").delete().eq("owner_email",st.me.email).eq("kind",kind));if(emails.length)chk(await sb.from("wk_exec_shares").insert(emails.map(e=>({owner_email:st.me.email,viewer_email:e,kind}))))},
  async execSharedToMe(){const r=await sb.rpc("wk_exec_shared_to_me");return r.error?[]:(r.data||[])},
  async execItems(email){return chk(await sb.from("wk_items").select("id,owner_email,team_id,data").eq("owner_email",email))},
  async execComments(kind,ids){if(!ids.length)return [];const r=await sb.from("wk_exec_comments").select("*").eq("kind",kind).in("target_id",ids).order("created_at");return r.error?[]:(r.data||[])},
  async execCommentsMine(){const r=await sb.from("wk_exec_comments").select("*").eq("owner_email",st.me.email).neq("author_email",st.me.email).order("created_at",{ascending:false}).limit(60);return r.error?[]:(r.data||[])},
  async execCommentAdd(row){chk(await sb.from("wk_exec_comments").insert(row))},
  async execCommentDel(id){chk(await sb.from("wk_exec_comments").delete().eq("id",id))},
  async unitItems(teams){if(!teams.length)return [];return chk(await sbAll(()=>sb.from("wk_items").select("id,owner_email,team_id,data").in("team_id",teams).order("id")))},
  // 📇 명함 (SQL 25 · 파일 저장소 wk-card · 서버 함수 wk-card-read)
  async cardList(){const r=await sb.from("wk_cards").select("*").order("created_at",{ascending:false}).limit(3000);if(r.error)throw Object.assign(r.error,r.error.code==="42P01"||r.error.code==="PGRST205"?{hint:"서버 준비가 안 됐어요. 운영 관리자가 SQL 25-cards.sql 을 실행해야 해요."}:{});return r.data||[]},
  async cardAdd(row){chk(await sb.from("wk_cards").insert(row))},
  async cardSet(id,patch){const r=chk(await sb.from("wk_cards").update(patch).eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async cardDel(id){const r=chk(await sb.from("wk_cards").delete().eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed","받은 사람이나 팀장만 지울 수 있어요")},
  // 📁 회사 자료실 (v4.5.0 · SQL 36) — 표가 없으면 null (단추 숨김)
  /* ▦ 바로가기 (v4.13 · SQL 52-links): 회사 링크(kind co, 운영 관리자만 고침) · 내 링크(kind me, 본인만) · 사람마다 순서 */
  async linksLoad(){const me=String(st.me&&st.me.email||"").toLowerCase();const [a,b]=await Promise.all([sb.from("wk_links").select("*").order("created_at"),sb.from("wk_link_order").select("ids").eq("email",me).maybeSingle()]);
    if(a.error){if(/wk_links|does not exist|schema cache|relation/i.test(a.error.message||""))return null;throw a.error}return {links:a.data||[],order:(b&&!b.error&&b.data&&b.data.ids)||[]}},
  async linkSave(r){const x=r.isNew?await sb.from("wk_links").insert({id:r.id,kind:r.kind,name:r.name,url:r.url,color:r.color||""}):await sb.from("wk_links").update({name:r.name,url:r.url,color:r.color||""}).eq("id",r.id);if(x.error)throw x.error;return true},
  async linkDel(id){const x=await sb.from("wk_links").delete().eq("id",id);if(x.error)throw x.error;return true},
  async linkOrder(ids){const x=await sb.from("wk_link_order").upsert({email:String(st.me.email).toLowerCase(),ids,updated_at:new Date().toISOString()});if(x.error)throw x.error;return true},
  // 🔔 푸시 알림 (SQL 53-push · 서버 함수 wk-push) — 표나 함수가 없으면 null (설정 단추만 안내)
  async pushFn(body,keep){const h={"Content-Type":"application/json",apikey:SUPABASE_ANON_KEY};const {data}=await sb.auth.getSession();if(data.session)h.Authorization="Bearer "+data.session.access_token;
    let r;try{r=await fetch(SUPABASE_URL.replace(/\/+$/,"")+"/functions/v1/wk-push",{method:"POST",headers:h,body:JSON.stringify(body),keepalive:!!keep})}catch(_){throw mkErr("network","알림 서버에 연결하지 못했어요.")}
    if(r.status===404)return null;let j={};try{j=await r.json()}catch(_){}if(!r.ok)throw mkErr(j.error||"server",j.message||"알림 서버에서 문제가 생겼어요.");return j},
  async pushKey(){const j=await this.pushFn({action:"key"});return j&&j.pub||null},
  async pushSubs(){const r=await sb.from("wk_push_subs").select("id,label,ua,off,paused,endpoint,created_at,seen_at").order("created_at");if(r.error){if(/wk_push_subs|does not exist|schema cache|relation/i.test(r.error.message||""))return null;throw r.error}return r.data||[]},
  async pushSubSave(endpoint,p256dh,auth,label,ua){const r=await sb.rpc("wk_push_sub_save",{p_endpoint:endpoint,p_p256dh:p256dh,p_auth:auth,p_label:label||"",p_ua:ua||""});if(r.error)throw r.error;return r.data},
  async pushSubSet(id,patch){const x=await sb.from("wk_push_subs").update(patch).eq("id",id);if(x.error)throw x.error;return true},
  async pushSubDel(id){const x=await sb.from("wk_push_subs").delete().eq("id",id);if(x.error)throw x.error;return true},
  async pushTest(id){return await this.pushFn({action:"test",id:id||undefined})},
  async pushSend(o){return await this.pushFn(Object.assign({action:"send"},o),true)},
  // 💬 채팅 회의 (SQL 54-chat-meet · AI 요약은 서버 함수 wk-card-read kind=chat) — 함수가 없으면 chatLoad 가 null (단추 숨김)
  async chatRpc(fn,args){const r=await sb.rpc(fn,args);if(r.error)throw r.error;return r.data},
  async chatLoad(room){const r=await sb.rpc("wk_chat_load",{p_room:room||null});if(r.error){if(/wk_chat_load|does not exist|schema cache|function/i.test(r.error.message||""))return null;throw r.error}return r.data},
  async chatPoll(room,since){return this.chatRpc("wk_chat_poll",{p_room:room,p_since:since||null})},
  async chatOpen(p){return this.chatRpc("wk_chat_open",{p})},
  async chatSend(room,body,mentions){return this.chatRpc("wk_chat_send",{p_room:room,p_body:body,p_mentions:mentions||[]})},
  async chatDel(id,restore){return this.chatRpc("wk_chat_del",{p_msg:id,p_restore:!!restore})},
  async chatSet(room,p){return this.chatRpc("wk_chat_set",{p_room:room,p})},
  async chatShareCands(room){return this.chatRpc("wk_chat_share_cands",{p_room:room})},
  async chatShare(room,emails){return this.chatRpc("wk_chat_share",{p_room:room,p_emails:emails||[]})},
  async chatExtend(room,days){return this.chatRpc("wk_chat_extend",{p_room:room,p_days:days})},
  async chatClose(room){return this.chatRpc("wk_chat_close",{p_room:room})},
  async chatFinish(room,mode,meet){return this.chatRpc("wk_chat_finish",{p_room:room,p_mode:mode,p_meet:meet||null})},
  async chatSum(room){const h={"Content-Type":"application/json",apikey:SUPABASE_ANON_KEY};const {data}=await sb.auth.getSession();if(data.session)h.Authorization="Bearer "+data.session.access_token;
    let r;try{r=await fetch(SUPABASE_URL.replace(/\/+$/,"")+"/functions/v1/wk-card-read",{method:"POST",headers:h,body:JSON.stringify({kind:"chat",room})})}catch(_){throw mkErr("network","AI 요약 서버에 연결하지 못했어요. 회의록을 직접 써 주세요.")}
    let j={};try{j=await r.json()}catch(_){}if(!r.ok)throw mkErr(j.error||"server",j.message||"AI 요약을 만들지 못했어요. 회의록을 직접 써 주세요.");if(j&&j.company!==undefined)throw mkErr("old_fn","AI 요약 서버 함수가 예전 판이에요. 운영 관리자에게 wk-card-read 를 새로 올려 달라고 알려 주세요.");return j},
  async filesList(){const r=await sb.from("wk_files").select("*").order("created_at",{ascending:false});if(r.error){if(/wk_files|does not exist|schema cache|relation/i.test(r.error.message||""))return null;throw r.error}return r.data||[]},
  async fileSave(row,isNew){const r=isNew?await sb.from("wk_files").insert(row).select().maybeSingle():await sb.from("wk_files").update(row).eq("id",row.id).select().maybeSingle();if(r.error)throw r.error;return r.data},
  async fileDel(id,path){const r=await sb.from("wk_files").delete().eq("id",id);if(r.error)throw r.error;if(path){try{await sb.storage.from("wk-files").remove([path])}catch(_){}}},
  async fileUp(path,file){const r=await sb.storage.from("wk-files").upload(path,file,{contentType:file.type||"application/octet-stream",upsert:false});if(r.error)throw r.error},
  async fileRm(path){await sb.storage.from("wk-files").remove([path])},
  async fileUrl(path,name){const r=await sb.storage.from("wk-files").createSignedUrl(path,600,{download:name||true});if(r.error)throw r.error;return r.data.signedUrl},
  async filesUsage(){const r=await sb.rpc("wk_files_usage");return r.error?null:r.data},
  // 📈 Sales & Marketing (v4.7.0 · SQL 38) — 함수가 없으면 null (단추 숨김)
  // ✍ 결재 엔진 + 💳 경비 · 출장 (SQL 42-approval · 저장소 wk-exp · 서버 함수 wk-card-read kind=receipt) — 함수가 없으면 null (단추 숨김)
  async apprLoad(){const r=await sb.rpc("wk_appr_load");if(r.error){if(/wk_appr_load|does not exist|schema cache|function/i.test(r.error.message||""))return null;throw r.error}const d=r.data||null;
    if(d&&d.me){try{const x=await sb.rpc("wk_appr_me_extra");if(!x.error&&x.data)Object.assign(d.me,x.data,{v49:true})}catch(_){}}return d},
  async apprSend(id){const r=await sb.rpc("wk_appr_send",{p_id:id});if(r.error)throw r.error;return r.data},
  async apprAcctConf(staff,map){const r=await sb.rpc("wk_appr_acct_conf",{p_staff:staff||[],p_map:map||{}});if(r.error)throw r.error},
  async apprSave(p){const r=await sb.rpc("wk_appr_save",{p});if(r.error)throw r.error;return r.data},
  async apprDel(id){chk(await sb.rpc("wk_appr_del",{p_id:id}))},
  async apprSetCc(id,emails){const r=await sb.rpc("wk_appr_set_cc",{p_id:id,p_emails:emails||[]});if(r.error)throw r.error;return r.data},
  async apprSubmit(id,line,reason){const r=await sb.rpc("wk_appr_submit",{p_id:id,p_line:Array.isArray(line)?line:null,p_reason:reason||""});if(r.error)throw r.error;return r.data},
  async apprPreview(id,forK){const r=await sb.rpc("wk_appr_preview",{p_id:id,p_for:forK||"submit"});if(r.error)throw r.error;return r.data},
  async apprAddNext(id,email){const r=await sb.rpc("wk_appr_add_next",{p_id:id,p_email:email});if(r.error)throw r.error;return r.data},
  async apprRecv(id){const r=await sb.rpc("wk_appr_recv",{p_id:id});if(r.error)throw r.error;return r.data},
  async apprReturn(id,note){const r=await sb.rpc("wk_appr_return",{p_id:id,p_note:note||""});if(r.error)throw r.error;return r.data},
  async apprDecide(id,ok,note,extra){const r=await sb.rpc("wk_appr_decide",{p_id:id,p_ok:!!ok,p_note:note||"",p_extra:extra||{}});if(r.error)throw r.error;return r.data},
  async apprRecall(id){chk(await sb.rpc("wk_appr_recall",{p_id:id}))},
  // 결재 문서 삭제 = 원본 작성자 · 전표 담당 요청 → 대표이사 승인 (v4.16, SQL 55)
  async apprDelReq(id,reason){const r=await sb.rpc("wk_appr_del_req",{p_id:id,p_reason:reason||""});if(r.error)throw r.error;return r.data},
  async apprDelCancel(id){const r=await sb.rpc("wk_appr_del_cancel",{p_id:id});if(r.error)throw r.error;return r.data},
  async apprDelDecide(id,ok,note){const r=await sb.rpc("wk_appr_del_decide",{p_id:id,p_ok:!!ok,p_note:note||""});if(r.error)throw r.error;return r.data},
  async apprCmtAdd(p){const r=await sb.rpc("wk_appr_cmt_add",{p});if(r.error)throw r.error;return r.data},
  async apprCmtDel(id,restore){chk(await sb.rpc("wk_appr_cmt_del",{p_id:id,p_restore:!!restore}))},
  async apprSetDocno(id,no){return chk(await sb.rpc("wk_appr_set_docno",{p_id:id,p_no:no}))},
  async apprConfSave(p){chk(await sb.rpc("wk_appr_conf_save",{p}))},
  async expRcptSave(p){const r=await sb.rpc("wk_exp_rcpt_save",{p});if(r.error)throw r.error;return r.data},
  async expRcptDel(id){const r=await sb.rpc("wk_exp_rcpt_del",{p_id:id});if(r.error)throw r.error;return r.data||""},
  async expRcptAcct(id,p){chk(await sb.rpc("wk_exp_rcpt_acct",{p_id:id,p}))},
  async expImgUp(path,blob){const r=await sb.storage.from("wk-exp").upload(path,blob,{contentType:blob.type||"image/jpeg",upsert:false});if(r.error)throw Object.assign(r.error,{hint:"영수증 사진을 올리지 못했어요"+(r.error.message?` (${r.error.message})`:"")+"."})},
  async expImgUrl(path){const r=await sb.storage.from("wk-exp").createSignedUrl(path,1800);if(r.error)throw r.error;return r.data.signedUrl},
  async expImgDel(path){await sb.storage.from("wk-exp").remove([path])},
  async expRead(b64,accounts){const h={"Content-Type":"application/json",apikey:SUPABASE_ANON_KEY};const {data}=await sb.auth.getSession();if(data.session)h.Authorization="Bearer "+data.session.access_token;
    let r;try{r=await fetch(SUPABASE_URL.replace(/\/+$/,"")+"/functions/v1/wk-card-read",{method:"POST",headers:h,body:JSON.stringify({kind:"receipt",image:b64,accounts:accounts||[]})})}catch(_){throw mkErr("network","글자 읽기 서버에 연결하지 못했어요. 칸을 직접 채워 주세요.")}
    let j={};try{j=await r.json()}catch(_){}if(!r.ok)throw mkErr(j.error||"server",j.message||"영수증을 읽지 못했어요. 칸을 직접 채워 주세요.");if(j&&j.company!==undefined&&j.amount===undefined)throw mkErr("old_fn","글자 읽기 서버 함수가 예전 판이에요. 운영 관리자에게 wk-card-read 를 새로 올려 달라고 알려 주세요.");return j},
  async salesMe(){const r=await sb.rpc("wk_sales_me");if(r.error){if(/wk_sales_me|does not exist|schema cache|function/i.test(r.error.message||""))return null;throw r.error}return r.data||null},
  async salesStaff(){const r=await sb.rpc("wk_sales_staff");if(r.error)throw r.error;return r.data||[]},
  async salesSetStaff(email,on){chk(await sb.rpc("wk_set_sales",{p_email:email,p_on:!!on}))},
  async salesTeams(){const r=await sb.rpc("wk_sales_teams_list");if(r.error)throw r.error;return r.data||[]},
  async salesSetTeams(ids){chk(await sb.rpc("wk_set_sales_teams",{p_ids:ids||[]}))},
  async salesLoad(){const [o,p,v,b,c,m]=await Promise.all([sb.from("wk_sales_opps").select("*").order("updated_at",{ascending:false}).limit(3000),sb.from("wk_sales_plans").select("*"),sb.from("wk_sales_rev").select("*").limit(5000),sb.from("wk_sales_base").select("*").order("approved_at",{ascending:true}),sb.from("wk_sales_conf").select("*").eq("id",1).maybeSingle(),sb.from("wk_sales_cmt").select("*").order("created_at",{ascending:true}).limit(5000)]);
    for(const r of [o,p,v,b])if(r.error)throw r.error;return {opps:o.data||[],plans:p.data||[],rev:v.data||[],base:b.data||[],conf:(c&&!c.error&&c.data&&c.data.data)||null,cmts:(m&&!m.error&&m.data)||[],cmtOff:!!(m&&m.error)}},
  async salesCmts(){const r=await sb.from("wk_sales_cmt").select("*").order("created_at",{ascending:true}).limit(5000);if(r.error)throw r.error;return r.data||[]},
  async salesCmtAdd(row){const r=await sb.from("wk_sales_cmt").insert(row).select().maybeSingle();if(r.error)throw r.error;if(!r.data)throw mkErr("not_allowed");return r.data},
  async salesCmtSave(id,patch){const r=await sb.from("wk_sales_cmt").update(patch).eq("id",id).select().maybeSingle();if(r.error)throw r.error;if(!r.data)throw mkErr("not_allowed");return r.data},
  async salesConfSave(data){const r=await sb.from("wk_sales_conf").upsert({id:1,data,updated_at:new Date().toISOString(),updated_name:(st.me&&st.me.name)||""},{onConflict:"id"}).select().maybeSingle();if(r.error)throw r.error;return (r.data&&r.data.data)||data},
  async salesOppSave(row,isNew){const r=isNew?await sb.from("wk_sales_opps").insert(row).select().maybeSingle():await sb.from("wk_sales_opps").update(row).eq("id",row.id).select().maybeSingle();if(r.error)throw r.error;if(!r.data)throw mkErr("not_allowed");return r.data},
  async salesOppDel(id){const r=chk(await sb.from("wk_sales_opps").delete().eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async salesPlanSave(row){const r=await sb.from("wk_sales_plans").upsert(row,{onConflict:"year"}).select().maybeSingle();if(r.error)throw r.error;return r.data},
  async salesRevSave(row,isNew){const r=isNew?await sb.from("wk_sales_rev").insert(row).select().maybeSingle():await sb.from("wk_sales_rev").update(row).eq("id",row.id).select().maybeSingle();if(r.error)throw r.error;if(!r.data)throw mkErr("not_allowed");return r.data},
  async salesRevDel(id){const r=chk(await sb.from("wk_sales_rev").delete().eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async salesDecide(year,ok,note){const r=await sb.rpc("wk_sales_decide",{p_year:year,p_ok:!!ok,p_note:note||""});if(r.error)throw r.error;return r.data},
  async cardImgUp(path,blob){const r=await sb.storage.from("wk-card").upload(path,blob,{contentType:"image/jpeg",upsert:false});if(r.error)throw Object.assign(r.error,{hint:"명함 사진을 올리지 못했어요"+(r.error.message?` (${r.error.message})`:"")+". 운영 관리자에게 알려 주세요."})},   // upsert 는 읽기 권한까지 필요 → 명함 줄을 먼저 만들고 새로 올리기만 (v3.30.0.3)
  async cardImgUrl(path){const r=await sb.storage.from("wk-card").createSignedUrl(path,1800);if(r.error)throw r.error;return r.data.signedUrl},
  async cardImgDel(path){await sb.storage.from("wk-card").remove([path])},
  async cardRead(b64){const h={"Content-Type":"application/json",apikey:SUPABASE_ANON_KEY};const {data}=await sb.auth.getSession();if(data.session)h.Authorization="Bearer "+data.session.access_token;
    let r;try{r=await fetch(SUPABASE_URL.replace(/\/+$/,"")+"/functions/v1/wk-card-read",{method:"POST",headers:h,body:JSON.stringify({image:b64})})}catch(_){throw mkErr("network","글자 읽기 서버에 연결하지 못했어요. 칸을 직접 채워 주세요.")}
    let j={};try{j=await r.json()}catch(_){}if(!r.ok)throw mkErr(j.error||"server",j.message||(r.status===404?"글자 읽기 서버 함수(wk-card-read)가 아직 없어요. 운영 관리자에게 알려 주세요.":"명함을 읽지 못했어요. 칸을 직접 채워 주세요."));return j},
  // 💬 의견 캡처 (SQL 23 · 파일 저장소 wk-fb)
  async fbImgUpload(path,blob){const r=await sb.storage.from("wk-fb").upload(path,blob,{contentType:blob.type||"image/jpeg",upsert:false});if(r.error)throw r.error},
  async fbImgUrl(path){const r=await sb.storage.from("wk-fb").createSignedUrl(path,600);if(r.error)throw r.error;return r.data.signedUrl},
  async fbPrivAdd(row){chk(await sb.from("wk_feedback_private").insert(row))},
  async fbPriv(ids){if(!ids.length)return [];const r=await sb.from("wk_feedback_private").select("*").in("fb_id",ids);return r.error?[]:(r.data||[])},
  // 대표 의견 (rhy:se 업무 · 팀 보고서)
  async cmtList(teams){const r=await sb.from("wk_cmts").select("*").in("team_id",teams).order("created_at",{ascending:false}).limit(500);return r.error?[]:(r.data||[])},
  async cmtAdd(row){chk(await sb.from("wk_cmts").insert(row))},
  async cmtDel(id){const r=chk(await sb.from("wk_cmts").delete().eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async projReqDel(id){const r=chk(await sb.from("wk_proj_requests").delete().eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async projNoteAdd(row){chk(await sb.from("wk_proj_notes").insert(row))},
  async projNoteDel(id){chk(await sb.from("wk_proj_notes").delete().eq("id",id))},
  async dualCounts(team,week){const r=await sb.rpc("wk_dual_counts",{p_team:team,p_week:week});return r.error?[]:(r.data||[])},   // 16-dual-team.sql 안 돌렸으면 빈 목록
  async shares(){const r=await sb.from("wk_shares").select("*").order("created_at",{ascending:false});return r.error?[]:(r.data||[])},
  async addShares(rows){chk(await sb.from("wk_shares").insert(rows))},
  async updShare(id,patch){chk(await sb.from("wk_shares").update(patch).eq("id",id))},
  async fbList(){const [a,b,c]=await Promise.all([sb.from("wk_feedback").select("*").order("created_at",{ascending:false}).limit(300),sb.from("wk_feedback_likes").select("fb_id,email"),sb.from("wk_feedback_comments").select("*").order("created_at",{ascending:true}).limit(3000)]);if(a.error)throw a.error;return {list:a.data||[],likes:b.error?[]:(b.data||[]),comments:c.error?null:(c.data||[])}},
  async fbCmtAdd(row){chk(await sb.from("wk_feedback_comments").insert(row))},
  async fbCmtDel(id){chk(await sb.from("wk_feedback_comments").delete().eq("id",id))},
  // 🧪 👏 박수 (27-claps.sql, v3.32.0)
  async clapUsers(){const r=await sb.rpc("wk_clap_users");if(r.error)throw r.error;return (r.data||[]).map(x=>typeof x==="string"?x:Object.values(x)[0])},
  async clapList(since){return chk(await sb.from("wk_claps").select("item_id,from_email,from_name,to_email,created_at").gte("created_at",since))},
  async clapAdd(item_id){chk(await sb.from("wk_claps").insert({item_id,from_email:st.me.email}))},
  async clapDel(item_id){chk(await sb.from("wk_claps").delete().eq("item_id",item_id).eq("from_email",st.me.email))},
  // 📊 기능 사용 기록 (29-feature-use.sql, v3.34.0) — 사람별로는 아무도 못 읽고, 관리자는 모아 센 숫자만
  async featPing(list){const r=await sb.rpc("wk_feat_ping",{p_features:list});if(r.error)throw r.error},
  async featStats(){const r=await sb.rpc("wk_feature_stats");if(r.error)throw r.error;return r.data||{}},
  // 👤 인사 담당 (30-hr.sql, v4.1.0)
  async hrList(){const r=await sb.rpc("wk_hr_list");if(r.error)throw r.error;return r.data||[]},
  async hrSet(email,on){const r=await sb.rpc("wk_set_hr",{p_email:email,p_on:!!on});if(r.error)throw r.error},
  async hrLeave(email,to){const r=await sb.rpc("wk_hr_leave",{p_email:email,p_to:to||null});if(r.error)throw r.error;return r.data||{}},
  async orgMetaSave(p){const r=await sb.rpc("wk_org_meta_save",{p});if(r.error)throw r.error},
  async hrLog(since){let q=sb.from("wk_hr_log").select("*").order("id",{ascending:false}).limit(300);if(since)q=q.gt("id",since);const r=await q;if(r.error)throw r.error;return r.data||[]},
  async fbAdd(row){chk(await sb.from("wk_feedback").insert(row))},
  async fbLike(id,on){if(on)chk(await sb.from("wk_feedback_likes").insert({fb_id:id,email:st.me.email}));else chk(await sb.from("wk_feedback_likes").delete().eq("fb_id",id).eq("email",st.me.email))},
  async fbUpdate(id,patch){const r=chk(await sb.from("wk_feedback").update(patch).eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async fbDel(id){chk(await sb.from("wk_feedback").delete().eq("id",id))},
  async coComments(){const r=await sb.from("wk_share_comments").select("*").order("created_at");return r.error?[]:(r.data||[])},   // 13-cowork.sql 안 돌렸으면 빈 목록
  async addCoComment(row){let r=await sb.from("wk_share_comments").insert(row);if(r.error&&row.kind&&/kind/.test(r.error.message||"")){const o=Object.assign({},row);delete o.kind;r=await sb.from("wk_share_comments").insert(o)}chk(r)},   // kind(📈 진행) = 37 · 없으면 그냥 코멘트로
  async delCoComment(id){chk(await sb.from("wk_share_comments").delete().eq("id",id))},
  async logout(){try{await sb.auth.signOut()}catch(_){}},
  async me(email){return chk(await sb.from("wk_people").select("*").eq("email",email).maybeSingle())},
  async teams(){const r=chk(await sb.from("wk_teams").select("*").order("sort").order("name"))||[];st.teamsAll=r;return r.filter(t=>!t.closed_at)},   // 🔀 닫힌 팀(조직 개편)은 고르기 목록에서 뺌 — 이름은 st.teamsAll
  async orgScan(){const r=await sb.rpc("wk_org_scan");if(r.error){if(/wk_org_scan/.test(r.error.message||""))throw mkErr("no_org_setup","조직 개편 정리(45-org-reorg.sql)가 아직 Supabase에 실행되지 않았습니다.");throw r.error}return r.data},
  async orgApply(plan,dry){const r=await sb.rpc("wk_org_apply",{p:plan,p_dry:!!dry});if(r.error)throw r.error;return r.data},
  async load(team){
    const dual=!!(st.me&&st.me.extra_team),other=dual&&isMyTeam(team)?myTeams().find(t=>t!==team):null;
    const [it,pp,ox]=await Promise.all([
      sbAll(()=>sb.from("wk_items").select("id,owner_email,team_id,data").eq("team_id",team).order("id")),
      ("extra_team" in (st.me||{}))?sb.from("wk_people").select("email,name,team_id,extra_team,role,active,color").or(`team_id.eq.${team},extra_team.eq.${team}`)
        :sb.from("wk_people").select("email,name,team_id,role,active,color").eq("team_id",team),
      other?sb.from("wk_items").select("id,owner_email,team_id,data").eq("team_id",other).eq("owner_email",st.me.email):Promise.resolve({data:[]})]);
    const rows=chk(it);(ox.error?[]:ox.data||[]).forEach(r=>{if(!rows.some(x=>x.id===r.id))rows.push(Object.assign(r,{_x:1}))});   // 🔀 내 다른 팀 업무도 내 화면에
    return {rows,people:chk(pp)};
  },
  async setItem(id,data,isNew){
    const tm=itemTeamFor(id,isNew);
    if(isNew){chk(await sb.from("wk_items").insert({id,team_id:tm,owner_email:st.me.email,data}));return}
    const cur=(st.items.find(i=>i._id===id)||{})._team;
    const r=chk(await sb.from("wk_items").update(tm&&cur&&tm!==cur?{data,team_id:tm}:{data}).eq("id",id).select("id"));
    if(!r||!r.length)throw mkErr("not_allowed");
  },
  async delItem(id){const r=chk(await sb.from("wk_items").delete().eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed")},
  async setPrefs(color,lists){const r=await sb.rpc("wk_set_my_prefs",{p_color:color==null?null:color,p_lists:lists||null,p_clear_color:false});if(r.error)throw Object.assign(r.error,{code:/color_taken/.test(r.error.message)?"color_taken":r.error.code})},
  async notices(){return chk(await sb.from("wk_notices").select("*").order("created_at",{ascending:false}))},
  async saveNotice(n,isNew){
    if(isNew){chk(await sb.from("wk_notices").insert(n));return}
    const {id,...patch}=n;const r=chk(await sb.from("wk_notices").update(patch).eq("id",id).select("id"));if(!r||!r.length)throw mkErr("not_allowed");
  },
  // 관리
  async people(){return chk(await sb.from("wk_people").select("*").order("team_id").order("name"))},
  async addPeople(rows){chk(await sb.from("wk_people").insert(rows))},
  async updatePerson(email,patch){const r=chk(await sb.from("wk_people").update(patch).eq("email",email).select("email"));if(!r||!r.length)throw mkErr("not_allowed")},
  async deletePerson(email){const r=chk(await sb.from("wk_people").delete().eq("email",email).select("email"));if(!r||!r.length)throw mkErr("not_allowed")},
  async overview(){return chk(await sb.rpc("wk_auth_overview"))||[]},
  async unlock(email){chk(await sb.rpc("wk_unlock",{p_email:email}))},
  async units(){const r=await sb.from("wk_units").select("*").order("sort");return r.error?null:r.data},
  async viewTeams(){const r=await sb.rpc("wk_view_teams");return r.error?[]:(r.data||[])},   // 8-org-view.sql 안 돌렸으면 빈 목록
  async saveUnit(u,isNew){if(isNew)chk(await sb.from("wk_units").insert(u));else{const {id,...patch}=u;chk(await sb.from("wk_units").update(patch).eq("id",id))}},
  async delUnit(id){chk(await sb.from("wk_units").delete().eq("id",id))},
  async company(){const r=await sb.from("wk_company").select("*").eq("id",1).maybeSingle();return r.error?null:r.data},
  async saveCompany(c){chk(await sb.from("wk_company").upsert(Object.assign({id:1},c,{updated_by:st.me.email,updated_at:new Date().toISOString()})))},
  async setupNeeded(){const r=await sb.rpc("wk_setup_needed");return !r.error&&r.data===true},
  async bootstrap(o){const r=await sb.rpc("wk_bootstrap",{p_company:o.company,p_domain:o.domain,p_team:o.team,p_name:o.name,p_email:o.email});if(r.error)throw r.error;return r.data},
  async reportGet(team,week){return chk(await sb.from("wk_reports").select("*").eq("team_id",team).eq("week",week).maybeSingle())},
  async reportSave(team,week,data){chk(await sb.from("wk_reports").upsert({team_id:team,week,data,updated_by:st.me.email,updated_at:new Date().toISOString()},{onConflict:"team_id,week"}))},
  async saveTeam(t,isNew){if(isNew)chk(await sb.from("wk_teams").insert(t));else{const {id,...patch}=t;chk(await sb.from("wk_teams").update(patch).eq("id",id))}},
  async importLegacy(src,team,dry,reset){return chk(await sb.rpc("wk_import_legacy",{p_src:src,p_team:team,p_dry:dry,p_reset:reset}))},
  async trashList(){const r=await sb.rpc("wk_trash_list",{p_limit:300});if(r.error){if(/wk_trash_list/.test(r.error.message||""))throw mkErr("no_trash_setup","휴지통 설정(3-trash.sql)이 아직 Supabase에 실행되지 않았어요.");throw r.error}return r.data||[]},
  async trashRestore(id){const r=await sb.rpc("wk_trash_restore",{p_id:id});if(r.error)throw r.error;return r.data}
};
const api=CONFIGURED?remote:(typeof local!=="undefined"?local:remote);

/* ----- 화면 ↔ 저장소 연결 (예전 코드와 같은 모양) ----- */
// 🔀 저장할 팀: 업무 창에서 고른 팀(겸직) → 지금 보는 팀이 내 팀이면 그 팀 → 주 소속
function itemTeamFor(id,isNew){const pick=F("dualPick",id);if(pick&&isMyTeam(pick))return pick;
  if(!isNew)return (st.items.find(i=>i._id===id)||{})._team||null;return isMyTeam(st.team)?st.team:st.me.team_id}
const newId=()=>"i"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const dbShim={
  doc(path){const [c,id]=path.split("/");return {
    async set(data){
      if(c==="items"){const isNew=!st.items.some(i=>i._id===id);await api.setItem(id,stripPriv(wkStampDone(data,st.items.find(i=>i._id===id))),isNew)}
      else{const l=Object.assign({},st.me&&st.me.my_lists||{},{projects:data.projects||st.lists.projects||[],customers:data.customers||st.lists.customers,vendors:data.vendors||st.lists.vendors,cats:data.cats||st.lists.cats});if(st.me&&st.me.my_lists&&Array.isArray(st.me.my_lists.reasons))l.reasons=st.me.my_lists.reasons;if(st.me&&st.me.my_lists&&Array.isArray(st.me.my_lists.waitTypes))l.waitTypes=st.me.my_lists.waitTypes;if(st.me&&st.me.my_lists&&st.me.my_lists.mods)l.mods=st.me.my_lists.mods;if(st.me&&st.me.my_lists&&Array.isArray(st.me.my_lists.order))l.order=st.me.my_lists.order;await api.setPrefs(null,l);if(st.me)st.me.my_lists=l}
      refreshSoon()},
    async delete(){await api.delItem(id);refreshSoon()},
    async update(patch){const it=st.items.find(i=>i._id===id);if(!it)return;await api.setItem(id,stripPriv(wkStampDone(Object.assign({},it,patch),it)),false);refreshSoon()}
  }},
  collection(c){return {doc(){return dbShim.doc(c+"/"+newId())}}}
};
// 팀 업무에 쓰인 대상사업 (내 목록이 아직 없을 때 처음 목록)
function usedProjects(){const m=new Map();st.items.forEach(i=>{if(i.project)m.set(i.project,(m.get(i.project)||0)+1)});return [...m.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"ko")).map(x=>x[0])}
const personOrder=(a,b)=>(a.role==="leader"?0:1)-(b.role==="leader"?0:1)||a.name.localeCompare(b.name,"ko");
function applyLoad(d){
  if(F("peerLimit")&&st.me)d={rows:d.rows.filter(r=>r.owner_email===st.me.email),people:d.people.filter(p=>p.email===st.me.email)};   // 팀원끼리 보기 꺼짐: 내 업무만 (서버도 같은 규칙)
  d.people=d.people.map(p=>p.team_id!==st.team?Object.assign({},p,{role:"member",_dual:p.team_id}):p);   // 🔀 이 팀 겸직자 (팀장 표시는 주 소속에서만)
  st.people=d.people;
  const by=Object.fromEntries(d.people.map(p=>[p.email,p]));
  const act=d.people.filter(p=>p.active).sort(personOrder);
  st.items=d.rows.map(r=>{const o=Object.assign({},r.data,{_id:r.id,_email:r.owner_email,_team:r.team_id});if(r._x)o._xteam=1;const p=by[r.owner_email];if(p)o.owner=p.name;return o});
  applyLists(d.people);
}
// 업무 쓸 때 고르는 목록: 내 목록(개인)이 있으면 그것, 없으면 팀 기본 목록
function applyLists(people){
  people=people||st.people||[];const act=people.filter(p=>p.active).sort(personOrder);
  const team=st.teams.find(t=>t.id===st.team)||{lists:{}};
  const base=team.lists||{},mine=isMyTeam(st.team)&&st.me.my_lists?st.me.my_lists:null;
  const pick=k=>mine&&Array.isArray(mine[k])?mine[k]:Array.isArray(base[k])&&base[k].length?base[k]:k==="cats"?CATS:k==="projects"?usedProjects():(DEFAULT_LISTS[k]||[]);
  st.lists={members:act.map(p=>p.name),projects:[...pick("projects")],customers:[...pick("customers")],vendors:[...pick("vendors")],cats:[...pick("cats")],reasons:mine&&Array.isArray(mine.reasons)&&mine.reasons.length?[...mine.reasons]:[...WHY0],waitTypes:FA("waitTypes"),
    colors:Object.fromEntries(people.filter(p=>Number.isInteger(p.color)).map(p=>[p.name,p.color]))};
  if(!st.lists.customers.includes("내부"))st.lists.customers.push("내부");
  if(!st.lists.cats.length)st.lists.cats=[...CATS];
}
let loading=false,again=false,rt=null;
async function refresh(){
  if(!st.me)return;
  if(loading){again=true;return}
  loading=true;
  try{
    const me=await api.me(st.me.email);
    if(!me||!me.active){await doLogout("사용할 수 없는 계정이에요. 운영 관리자에게 문의해 주세요.");return}
    if(me.must_change){st.me=me;showPinForm(true);return}
    st.me=me;paintUser();
    const d=await api.load(st.team);
    {const xf=F("execHide");if(xf&&d&&d.rows)d.rows=d.rows.filter(r=>r.owner_email===st.me.email||!xf.has(String(r.owner_email).toLowerCase()))}   // 🔒 상위 조직장 업무는 팀 화면 · 보고서에 안 나옴 (v3.31.0)
    applyLoad(d);st.loaded=true;render();F("shareLoad");
    if(st.sumFor&&!$("sumDrawer").hidden)renderSummary();
  }catch(e){
    st.loaded=true;
    if(!st.items.length)$("rows").innerHTML=`<tr><td colspan="4" class="empty"><b>업무 목록을 불러오지 못했어요</b>인터넷 연결을 확인하고 잠시 후 다시 열어주세요.</td></tr>`;
    else toast("서버에 연결하지 못했어요. 잠시 후 다시 시도할게요.");
  }finally{loading=false;if(again){again=false;refresh()}}
}
function refreshSoon(){clearTimeout(rt);rt=setTimeout(refresh,150)}
/* ---------- 공지사항 (전체 공지: 관리자, 팀 공지: 팀장) ---------- */
let notices=[],noticeShownOnce=false,ntQ=[],ntI=0,ntPopup=false,ntScope="all";
const NSEEN=()=>"wk-notice-seen-"+(st.me?st.me.email:"");
function seenSet(){try{const v=localStorage.getItem(NSEEN());return new Set(v?JSON.parse(v):[])}catch(e){return new Set()}}
function markSeen(id){const s_=seenSet();s_.add(id);try{localStorage.setItem(NSEEN(),JSON.stringify([...s_].slice(-300)))}catch(e){}}
const fmtDT=iso=>{const d=new Date(iso);return isNaN(d)?"":`${d.getFullYear()}.${pad(d.getMonth()+1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const teamName=id=>(st.teams.find(t=>t.id===id)||(st.teamsAll||[]).find(t=>t.id===id)||{}).name||id;
const myTeamScope=()=>st.me?st.me.team_id:"";
function normRow(n){return {id:n.id,scope:n.scope,title:n.title,body:n.body||"",popup:n.popup!==false,pinned:!!n.pinned,active:n.active!==false,createdAt:n.created_at,updatedAt:n.updated_at,authorEmail:n.author_email||"",authorLabel:n.author_label||""}}
// 보이는 공지: 전체 공지 + 내 팀 공지 (관리자도 팀 탭에는 내 팀 것만)
// 공지는 관리자가 쓰는 전체 공지 하나의 목록만 써요 (팀 공지는 보이지 않음)
// 📌 고정 공지가 맨 위, 그다음 최신 순
const activeNotices=sc=>notices.filter(n=>n.active&&n.title&&(sc==="team"?isMyTeam(n.scope):n.scope==="all"))
  .sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||(b.createdAt||"").localeCompare(a.createdAt||""));
const unseenNotices=sc=>{const ss=seenSet();return activeNotices(sc).filter(n=>!ss.has(n.id))};
// 📣 팀 공지(머리 단추): 우리 팀 공지 + 입고·회신 대기 알림 · 📢 전체 공지는 내정보 메뉴 안
function paintNoticeDot(){const all=unseenNotices("all").length,fx=!WKF.alertPaint;$("noticeDot").hidden=!(unseenNotices("team").length||(fx&&(F("waitAlertCount")||F("shareAlertCount"))));$("userDot").hidden=!all;$("miNoticeDot").hidden=!all;F("alertPaint")}
// v4.3.0.4: 📢 전체 공지 = 대표이사 · 👤 인사 담당 · ⚙ 운영 관리자. 고치기는 쓴 사람만, 운영 관리자는 남의 공지를 내리기만 (SQL 34)
const canWriteNotice=scope=>!!st.me&&(scope==="all"?!!(st.me.is_admin||st.me.is_registrar||isCeo()):scope===myTeamScope()&&st.me.role==="leader");
const ntMine=n=>!n||n.scope!=="all"||String(n.authorEmail||n.author_email||"").toLowerCase()===String(st.me&&st.me.email||"").toLowerCase();
const ntCanEdit=n=>!!n&&canWriteNotice(n.scope)&&(ntMine(n)||!!st.me.is_admin);
const ntLabel=sc=>{const m=st.me;if(!m)return "";if(sc!=="all")return "팀장 "+m.name;if(isCeo())return "대표이사 "+m.name;if(m.is_registrar)return "인사 담당 "+m.name;return "운영 관리자"};
const ntBy=n=>n.authorLabel||n.author_label||"";
async function loadNotice(){
  if(!st.me)return;
  try{
    const n=(await api.notices()).map(normRow);
    const changed=JSON.stringify(n)!==JSON.stringify(notices);
    notices=n;paintNoticeDot();
    const ss=seenSet();
    const pop=[...activeNotices("all"),...activeNotices("team")].filter(x=>x.popup!==false&&!ss.has(x.id));
    if(!noticeShownOnce&&pop.length&&!anyModalOpen())openNotice(pop,true);
    else if(changed&&!$("noticeModal").hidden&&!ntPopup)fillNotice();
    noticeShownOnce=true;
  }catch(e){}
}
function anyModalOpen(){return !$("noticeModal").hidden||!$("noticeEdit").hidden||!$("authScreen").hidden||!$("adminPanel").hidden}
let ntMode="view";
function fillBoard(){
  const act=activeNotices(ntScope),ss=seenSet(),tm=ntScope==="team";
  $("ntTag").textContent=tm?`📣 ${teamName(myTeamScope())} 공지`:"📢 전체 공지";$("ntAlerts").innerHTML=tm&&!WKF.alertPaint?FS("shareAlertsHtml")+FS("waitAlertsHtml"):"";   // v3.18.0: 알림은 🔔 알림 창으로 (알림 기능이 꺼졌을 때만 여기)
  $("ntTabs").hidden=true;
  document.querySelectorAll("#ntTabs [data-ns]").forEach(b=>{const k=b.dataset.ns,l=activeNotices(k),un=l.filter(n=>!ss.has(n.id)).length;
    b.setAttribute("aria-selected",k===ntScope);b.innerHTML=`${k==="all"?"전체 공지":esc(teamName(myTeamScope()))+" 공지"}<span class="cnt">${l.length}${un?` · 새 글 ${un}`:""}</span>`});
  $("ntView").hidden=true;$("ntNav").hidden=true;$("ntBack").hidden=true;$("ntHideWrap").hidden=true;
  $("ntBoard").hidden=!act.length;$("ntEmpty").hidden=act.length>0;
  $("ntEmpty").textContent=tm?"우리 팀 공지가 없어요.":"올라와 있는 공지가 없어요.";
  const plain=act.filter(n=>!n.pinned);
  $("ntRows").innerHTML=act.map((n,i)=>`<button type="button" class="nrow${ss.has(n.id)?" read":""}${n.pinned?" pin":""}" data-ni="${i}"><span class="nno mono">${n.pinned?'<span class="npin" title="고정 공지">📌</span>':plain.length-plain.indexOf(n)}</span><span class="nt">${esc(n.title)}${ss.has(n.id)?"":'<span class="nnew">NEW</span>'}</span><span class="nd mono">${esc(fmtDT(n.createdAt).slice(0,10))}</span></button>`).join("");
  $("ntOk").textContent="닫기";$("ntAdmin").hidden=!canWriteNotice(tm?myTeamScope():"all");$("ntAdmin").textContent=tm?"팀 공지 쓰기·고치기":"공지 쓰기·고치기";
}
function fillNotice(){
  if(ntMode==="board"){fillBoard();return}
  $("ntAlerts").innerHTML="";
  $("ntBoard").hidden=true;$("ntBack").hidden=false;
  const n=ntQ[ntI],ok=!!n;
  $("ntView").hidden=!ok;$("ntEmpty").hidden=ok;$("ntHideWrap").hidden=!ok||!ntPopup;
  if(ok){$("ntTag").textContent=n.scope==="all"?"📢 전체 공지":`📣 ${teamName(n.scope)} 공지`;$("ntTitle").textContent=n.title;
    $("ntBody").className="nbody fmt";$("ntBody").innerHTML=fmtNotice(n.body||"");$("ntDate").textContent=(ntBy(n)?ntBy(n)+" · ":"")+fmtDT(n.createdAt)+" 게시"+(n.updatedAt&&n.createdAt&&n.updatedAt.slice(0,16)!==n.createdAt.slice(0,16)?` · ${fmtDT(n.updatedAt)} 수정`:"");
    $("ntNew").hidden=seenSet().has(n.id);if(!ntPopup){markSeen(n.id);paintNoticeDot()}}
  const many=ntQ.length>1;$("ntNav").hidden=!many;$("ntPos").textContent=`${ntI+1} / ${ntQ.length}`;
  $("ntPrev").disabled=ntI===0;$("ntNext").disabled=ntI>=ntQ.length-1;
  const last=ntI>=ntQ.length-1;
  $("ntOk").textContent=ntPopup&&!last?`다음 공지 (${ntI+2}/${ntQ.length})`:"확인";
  $("ntAdmin").hidden=!(n&&canWriteNotice(n.scope));
  $("ntHide").checked=false;
}
// list 를 주면 그 공지들을 차례로(팝업), 없으면 게시판
function fmtInline(t){
  let h=esc(t);
  h=h.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>");
  h=h.replace(/\[\[켜기:([a-z]+)\]\]/g,(_,k)=>FS("modOnButton",k));
  h=h.replace(/\[\[사용법\]\]/g,'<button type="button" class="nguide" data-guide>📖 사용법 바로 열기</button>');
  h=h.replace(/(https?:\/\/[^\s<]+[^\s<.,)])/g,'<a href="$1" target="_blank" rel="noopener">$1</a>');
  return h;
}
function fmtNotice(body){
  const lines=String(body||"").replace(/\r/g,"").split("\n");
  let out="",sec=null,list=null,para=[],gap=false;
  const flushP=()=>{if(para.length){const h=(sec?"<p>":'<p class="nend">')+para.map(fmtInline).join("<br>")+"</p>";if(sec)sec.c+=h;else out+=h;para=[]}};
  const flushL=()=>{if(list){const h="<ul>"+list.map(x=>"<li>"+fmtInline(x)+"</li>").join("")+"</ul>";if(sec)sec.c+=h;else out+=h;list=null}};
  const flushS=()=>{flushP();flushL();if(sec){out+=`<div class="nsec"><span class="nn">${esc(sec.n)}</span><div class="nc"><h4>${fmtInline(sec.t)}</h4>${sec.c}</div></div>`;sec=null}};
  for(const raw of lines){
    const l=raw.trim();
    let m;
    if(!l){flushP();flushL();gap=true;continue}
    if((m=l.match(/^(\d{1,2})[.)]\s+(.+)$/))){flushS();sec={n:m[1],t:m[2].replace(/^\*\*(.+)\*\*$/,"$1"),c:""};gap=false;continue}
    if((m=l.match(/^[-•·*]\s+(.+)$/))){flushP();(list=list||[]).push(m[1]);gap=false;continue}
    if(gap&&sec&&sec.c){flushS()}
    gap=false;flushL();
    para.push(l);
  }
  flushS();
  return out;
}
function openNotice(list,popup,sc){
  if(sc)ntScope=sc;else if(!Array.isArray(list))ntScope="team";
  if(Array.isArray(list)&&list[0])ntScope=list[0].scope==="all"?"all":"team";
  $("ntTag").textContent=ntScope==="team"?`📣 ${teamName(myTeamScope())} 공지`:"📢 전체 공지";$("ntAlerts").innerHTML="";
  ntPopup=!!popup;ntQ=Array.isArray(list)?list:activeNotices(ntScope);ntI=0;ntMode=popup?"view":"board";
  fillNotice();$("noticeEdit").hidden=true;$("mscrim").hidden=false;$("noticeModal").hidden=false;$("noticeModal").scrollTop=0;setTimeout(()=>{$("ntOk").focus({preventScroll:true});$("noticeModal").scrollTop=0},30)}
function leaveCurrent(){if(ntMode!=="view")return;const n=ntQ[ntI];if(n&&(!ntPopup||$("ntHide").checked))markSeen(n.id)}
function stepNotice(d){leaveCurrent();ntI=Math.max(0,Math.min(ntQ.length-1,ntI+d));fillNotice();$("noticeModal").scrollTop=0}
function closeNotice(){
  if(!$("noticeModal").hidden)leaveCurrent();
  $("noticeModal").hidden=true;$("noticeEdit").hidden=true;wkScrimSync();paintNoticeDot();
}
let neWant="",neEditId="";
function openNoticeEdit(){
  neWant=(!$("noticeModal").hidden&&ntMode==="view"&&ntQ[ntI])?ntQ[ntI].id:"";
  const want=notices.find(n=>n.id===neWant);
  const scopes=(ntScope==="team"?[[myTeamScope(),teamName(myTeamScope())+" 공지"]]:[["all","전체 공지"]]).filter(([k])=>canWriteNotice(k));
  if(!scopes.length)return;
  $("ne-scope").innerHTML=scopes.map(([k,l])=>`<option value="${esc(k)}">${esc(l)}</option>`).join("");
  $("ne-scope").value=want&&canWriteNotice(want.scope)?want.scope:(ntMode==="board"&&ntScope==="team"&&canWriteNotice(myTeamScope())?myTeamScope():scopes[0][0]);
  $("ne-scope").closest(".f").hidden=true;
  $("noticeModal").hidden=true;$("mscrim").hidden=false;$("noticeEdit").hidden=false;$("neErr").hidden=true;
  fillNoticeForm(want&&canWriteNotice(want.scope)?want.id:"");
  setTimeout(()=>$("ne-title").focus(),30);
}
function fillNoticeForm(pick){setTimeout(()=>F("scopePaint"),0);
  const sc=$("ne-scope").value;
  const act=notices.filter(n=>n.active&&n.scope===sc&&ntCanEdit(n)).sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||""));
  neEditId=act.some(n=>n.id===pick)?pick:"";
  $("ne-pick").innerHTML=`<option value="">+ 새 공지 쓰기</option>`+act.map(n=>`<option value="${esc(n.id)}">${n.pinned?"📌 ":""}${esc(fmtDT(n.createdAt).slice(5,10))} · ${esc(n.title)}${ntMine(n)?"":" ("+esc(ntBy(n)||"다른 사람")+")"}</option>`).join("");
  $("ne-pick").value=neEditId;
  const n=act.find(x=>x.id===neEditId);
  $("ne-title").value=n?n.title:"";$("ne-body").value=n?(n.body||""):"";$("ne-prev").innerHTML=fmtNotice($("ne-body").value);
  $("ne-pop").checked=n?n.popup!==false:true;$("ne-pin").checked=!!(n&&n.pinned);$("neRemove").hidden=!n;
  $("neSave").textContent=n?"수정 저장":"게시";
  const ro=!!n&&!ntMine(n);["ne-title","ne-body","ne-pop","ne-pin"].forEach(k=>{$(k).disabled=ro});$("neSave").hidden=ro;
  $("neHint").textContent=ro?`쓴 사람: ${ntBy(n)||"다른 사람"} — 고치는 건 쓴 사람만 하고, 운영 관리자는 내리기만 할 수 있어요.`:n?"고친 내용은 바로 반영돼요. 이미 읽은 사람에게 다시 팝업으로 뜨지는 않아요.":sc==="all"?"모든 사람에게 보여요. 안 읽은 사람에게는 접속할 때 팝업으로 떠요.":`${teamName(sc)} 사람에게만 보여요. 안 읽은 사람에게는 접속할 때 팝업으로 떠요.`;
  $("neErr").hidden=true;
}
$("ne-scope").onchange=()=>fillNoticeForm("");
$("ne-pick").onchange=e=>{fillNoticeForm(e.target.value);$("ne-title").focus()};
$("noticeBtn").onclick=()=>openNotice(null,false,"team");
$("miNotice").onclick=()=>{$("userMenu").hidden=true;openNotice(null,false,"all")};
$("miMods").onclick=()=>{$("userMenu").hidden=true;if(F("openMods")===undefined&&!WK_FEATS.mods)toast("🧩 기능 더하기를 지금 열 수 없어요. 새로고침해 보세요.")};
$("ntTabs").onclick=e=>{const b=e.target.closest("[data-ns]");if(!b)return;ntScope=b.dataset.ns;fillBoard()};
$("ntRows").onclick=e=>{const r=e.target.closest("[data-ni]");if(!r)return;ntPopup=false;ntQ=activeNotices(ntScope);ntI=+r.dataset.ni;ntMode="view";fillNotice();$("ntBack").focus()};
$("ntBack").onclick=()=>{leaveCurrent();ntPopup=false;ntMode="board";fillNotice()};
$("ntPrev").onclick=()=>stepNotice(-1);$("ntNext").onclick=()=>stepNotice(1);
$("ntOk").onclick=()=>{if(ntPopup&&ntI<ntQ.length-1)stepNotice(1);else closeNotice()};$("ntClose").onclick=closeNotice;
$("ntAdmin").onclick=openNoticeEdit;
$("ne-body").addEventListener("input",()=>{$("ne-prev").innerHTML=fmtNotice($("ne-body").value)});
$("neClose").onclick=closeNotice;$("neCancel").onclick=closeNotice;
$("mscrim").onclick=closeNotice;
$("neForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const title=$("ne-title").value.trim(),body=$("ne-body").value.trim(),scope=$("ne-scope").value;
  if(!title||!body){$("neErr").textContent="제목과 내용을 모두 적어주세요.";$("neErr").hidden=false;(title?$("ne-body"):$("ne-title")).focus();return}
  $("neSave").disabled=true;
  try{
    if(neEditId)await api.saveNotice({id:neEditId,title,body,popup:$("ne-pop").checked,pinned:$("ne-pin").checked},false);
    else{const nid="n"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),row={id:nid,scope,title,body,popup:$("ne-pop").checked,pinned:$("ne-pin").checked,active:true,author_email:st.me.email,author_label:ntLabel(scope)};
      try{await api.saveNotice(row,true)}catch(x){if(x&&(x.code==="PGRST204"||x.code==="42703")){delete row.author_label;await api.saveNotice(row,true)}else throw x}   // SQL 34 전이면 쓴 사람 표시 없이
      markSeen(nid);F("wkPush",scope==="all"?"all":[],"notice",(scope==="all"?"📢 전체 공지 — ":"📣 팀 공지 — ")+title,String(body||"").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim().slice(0,160),"notice",scope==="all"?{}:{teams:[scope]})}
    closeNotice();toast(neEditId?"공지를 고쳤어요":"공지를 게시했어요");await loadNotice();
  }catch(x){$("neErr").textContent=x&&(x.code==="not_allowed"||x.code==="42501")?"이 공지를 쓸 권한이 없어요.":"저장하지 못했어요. 잠시 후 다시 눌러주세요.";$("neErr").hidden=false}
  finally{$("neSave").disabled=false}
});
$("neRemove").onclick=async()=>{
  try{await api.saveNotice({id:neEditId,active:false},false);closeNotice();toast("공지를 내렸어요");await loadNotice()}
  catch(x){$("neErr").textContent="처리하지 못했어요. 잠시 후 다시 눌러주세요.";$("neErr").hidden=false}
};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&(!$("noticeModal").hidden||!$("noticeEdit").hidden)){e.stopImmediatePropagation();closeNotice()}},true);
/* ---------- 바탕화면에 추가 (앱 설치) ---------- */
let installEvt=null;
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")){navigator.serviceWorker.register("sw.js").catch(()=>{})}
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installEvt=e;paintInstall()});
window.addEventListener("appinstalled",()=>{installEvt=null;paintInstall();closeInstall();toast("앱으로 설치했어요")});
// 앱(설치된 아이콘)으로 열었으면 설치 버튼을 숨김
const isApp=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const devKind=()=>{const u=navigator.userAgent;return /iPhone|iPad|iPod/i.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?"ios":/Android/i.test(u)?"android":"pc"};
function paintInstall(){$("installBtn").hidden=isApp();if($("miInstall"))$("miInstall").hidden=isApp();$("liInstall").hidden=isApp();document.querySelectorAll("[data-insnow]").forEach(b=>b.hidden=!installEvt)}
function insTab(k){document.querySelectorAll("[data-ins]").forEach(b=>b.setAttribute("aria-selected",b.dataset.ins===k));document.querySelectorAll("[data-ip]").forEach(p=>p.hidden=p.dataset.ip!==k)}
let qrDone=false;
function drawQr(){
  if(qrDone)return;const url=location.href.split("#")[0];$("insUrl").textContent=url;
  const go=()=>{try{new QRCode($("insQr"),{text:url,width:120,height:120,correctLevel:QRCode.CorrectLevel.M});qrDone=true}catch(_){}};
  if(window.QRCode){go();return}
  const sc=document.createElement("script");sc.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";sc.onload=go;sc.onerror=()=>{$("insQr").textContent="QR을 불러오지 못했어요"};document.head.appendChild(sc);
}
function openInstall(){paintInstall();insTab(devKind());drawQr();$("insScrim").hidden=false;$("installModal").hidden=false;setTimeout(()=>$("insClose").focus(),30)}
function closeInstall(){$("installModal").hidden=true;$("insScrim").hidden=true}
$("insClose").onclick=closeInstall;$("insScrim").onclick=closeInstall;
document.querySelector(".instabs").onclick=e=>{const b=e.target.closest("[data-ins]");if(b){insTab(b.dataset.ins);if(b.dataset.ins==="pc")drawQr()}};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("installModal").hidden){e.stopImmediatePropagation();closeInstall()}},true);
$("liInstall").onclick=openInstall;
document.querySelectorAll("[data-insnow]").forEach(b=>b.onclick=async()=>{
  if(!installEvt)return;
  installEvt.prompt();
  try{await installEvt.userChoice}catch(_){}
  installEvt=null;paintInstall();
});
paintInstall();
$("miInstall").onclick=()=>{$("userMenu").hidden=true;$("installBtn").click()};
$("installBtn").onclick=()=>{openInstall();
};
/* ---------- 로그인 화면 ---------- */
const LAST_EMAIL="wk-last-email";
// 숫자 비밀번호 상자: 숨은 입력칸 하나 + 보이는 6칸
const pinBoxes=[...document.querySelectorAll("[data-pin]")].map(box=>{
  const inp=box.querySelector("input"),cells=[...box.querySelectorAll("i")];
  const paint=()=>{const v=inp.value.replace(/\D/g,"").slice(0,6);if(v!==inp.value)inp.value=v;const n=v.length,f=document.activeElement===inp;
    cells.forEach((c,k)=>{c.classList.toggle("fill",k<n);c.classList.toggle("cur",f&&k===Math.min(n,5))})};
  ["input","focus","blur"].forEach(ev=>inp.addEventListener(ev,paint));
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();inp.form.requestSubmit()}});
  paint();return paint;
});
const paintPins=()=>pinBoxes.forEach(f=>f());
const mailOf=v=>{v=String(v||"").trim().toLowerCase();return v&&!v.includes("@")&&MAIL_DOMAIN?v+"@"+MAIL_DOMAIN:v};
const idOf=email=>MAIL_DOMAIN&&email.endsWith("@"+MAIL_DOMAIN)?email.slice(0,-(MAIL_DOMAIN.length+1)):email;
function paintHero(){
  const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
  const u=new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));u.setUTCDate(u.getUTCDate()+4-(u.getUTCDay()||7));
  const y=u.getUTCFullYear(),wk=Math.ceil(((u-Date.UTC(y,0,1))/864e5+1)/7);
  const dow=now.getDay(),seg=96,MN=["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"],DN=["SUN","MON","TUE","WED","THU","FRI","SAT"];
  const sp=k=>{const x=k*seg;return k>=1&&k<=5?` H${x+30} L${x+40} 14 L${x+50} 62 L${x+58} 34 L${x+63} 46 H${x+seg}`:` H${x+seg}`};
  let full="M0 46",done="M0 46";for(let k=0;k<7;k++){full+=sp(k);if(k<=dow)done+=sp(k)}
  const nth=Math.ceil((now.getDate()+new Date(now.getFullYear(),now.getMonth(),1).getDay())/7),cx=dow*seg+seg-6;
  const days=DN.map((n,k)=>{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-dow+k);return `<div class="${k===dow?"td":k===0||k===6?"we":""}"><b>${n}</b><span>${pad(d.getMonth()+1)}.${pad(d.getDate())}</span></div>`}).join("");
  $("aWeek").innerHTML=`<div class="rz-wl"><b>${MN[now.getMonth()]} ${now.getFullYear()} · WEEK ${nth}</b><span>W${String(wk).padStart(2,"0")}</span></div><svg class="rz-tl" viewBox="0 0 672 70"><path class="bg" d="${full}"></path><path class="rz-draw" pathLength="1" d="${done}"></path><circle class="rz-halo" cx="${cx}" cy="46" r="6"></circle><circle class="rz-dot" cx="${cx}" cy="46" r="6"></circle></svg><div class="rz-days">${days}</div>`;
  $("aVer").textContent="v"+VSHOW;if($("bVer"))$("bVer").textContent="v"+VSHOW;
}
$("liDom").textContent=MAIL_DOMAIN?"@"+MAIL_DOMAIN:"";
$("li-email").placeholder=MAIL_DOMAIN?"아이디":"회사 메일 주소";
$("liTipBtn").onclick=()=>{const t=$("liTip");t.hidden=!t.hidden;$("liTipBtn").setAttribute("aria-expanded",!t.hidden)};
function showLogin(msg){
  st.me=null;closeAll();closeNotice();$("adminPanel").hidden=true;$("userMenu").hidden=true;
  paintHero();
  $("authScreen").hidden=false;$("loginForm").hidden=false;$("pinForm").hidden=true;if($("setupForm"))$("setupForm").hidden=true;
  $("liErr").hidden=!msg;if(msg)$("liErr").textContent=msg;
  $("li-pin").value="";$("li-email").value=$("li-email").value||idOf(store.get(LAST_EMAIL)||"");paintPins();
  $("authTrial").hidden=CONFIGURED;
  if(!CONFIGURED)$("authTrial").innerHTML="체험 화면이에요. 아이디 <code>admin</code>(운영 관리자) · <code>han</code>(팀장) · <code>kim</code>(팀원)으로 들어가 보세요. 처음 비밀번호는 모두 <b>0426</b>이에요.";
  setTimeout(()=>($("li-email").value?$("li-pin"):$("li-email")).focus(),30);
}
let pinForced=false;
function showPinForm(forced){wkBootDone(true);
  pinForced=!!forced;closeAll();$("userMenu").hidden=true;paintHero();
  $("authScreen").hidden=false;$("loginForm").hidden=true;$("pinForm").hidden=false;$("authTrial").hidden=true;
  const knowOld=forced&&st._loginPin;
  $("pfOldWrap").hidden=!!knowOld;$("pf-old").value=knowOld?st._loginPin:"";$("pf-new").value="";$("pf-new2").value="";$("pfErr").hidden=true;paintPins();
  $("pinTitle").textContent=forced?"새 비밀번호 정하기":"비밀번호 바꾸기";
  $("pinLead").textContent=forced?(knowOld?`${st.me.name} 님, 처음 비밀번호(0426)로 로그인했어요. 나만 아는 숫자 6자리로 바꾸면 업무 화면이 열려요.`:`${st.me.name} 님, 비밀번호가 0426으로 초기화됐어요. 지금 비밀번호에 0426을 넣고 새 6자리를 정해주세요.`):"지금 비밀번호와 새로 쓸 숫자 6자리를 넣어주세요.";
  $("pfCancel").textContent=forced?"로그아웃":"취소";
  setTimeout(()=>($("pfOldWrap").hidden?$("pf-new"):$("pf-old")).focus(),30);
}
$("loginForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const email=mailOf($("li-email").value),pin=$("li-pin").value.trim();
  const err=m=>{$("liErr").textContent=m;$("liErr").hidden=false};
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){err(MAIL_DOMAIN?"회사 메일 아이디를 넣어주세요.":"회사 메일 주소를 정확히 넣어주세요.");$("li-email").focus();return}
  if(!/^\d{4,6}$/.test(pin)){err("비밀번호는 숫자로 넣어주세요. 처음이면 0426이에요.");$("li-pin").focus();return}
  $("liBtn").disabled=true;$("liBtn").classList.add("busy");$("liBtn").innerHTML=WK_BEAT;$("liBtn").setAttribute("aria-label","확인하는 중");
  try{
    const r=await api.login(email,pin);
    store.set(LAST_EMAIL,email);st._loginPin=r.must_change?pin:null;
    await afterLogin(email);
  }catch(x){
    err(x.code==="bad_login"&&x.left!=null&&x.left<=2?`${x.message} (${x.left}번 더 틀리면 10분 동안 잠겨요)`:x.message||errText(x));
    $("li-pin").value="";paintPins();$("li-pin").focus();
  }finally{$("liBtn").disabled=false;$("liBtn").classList.remove("busy");$("liBtn").removeAttribute("aria-label");$("liBtn").textContent="로그인"}
});
$("pinForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const o=$("pf-old").value.trim(),n=$("pf-new").value.trim(),n2=$("pf-new2").value.trim();
  const err=(m,f)=>{$("pfErr").textContent=m;$("pfErr").hidden=false;if(f){if(f.id==="pf-old")f.value="";else{$("pf-new").value="";$("pf-new2").value="";f=$("pf-new")}paintPins();f.focus()}};
  if(!$("pfOldWrap").hidden&&!o){err("지금 비밀번호를 넣어주세요.",$("pf-old"));return}
  const pr=pinProblem(n);if(pr){err(pr,$("pf-new"));return}
  if(n!==n2){err("새 비밀번호 두 칸이 서로 달라요.",$("pf-new2"));return}
  $("pfBtn").disabled=true;
  try{
    await api.changePin(o,n);st._loginPin=null;
    toast("비밀번호를 바꿨어요");
    if(pinForced){await afterLogin(st.me.email)}else{$("authScreen").hidden=true}
  }catch(x){
    if(x.code==="no_session"){showLogin("다시 로그인해 주세요.");return}
    if(x.code==="locked"){await doLogout(x.message);return}
    if(x.code==="bad_old"){$("pfOldWrap").hidden=false}
    err(x.message||errText(x),x.code==="bad_old"?$("pf-old"):$("pf-new"));
  }finally{$("pfBtn").disabled=false}
});
$("pfCancel").onclick=()=>{if(pinForced)doLogout();else $("authScreen").hidden=true};
async function afterLogin(email){
  wkPreload();
  const me=await api.me(email);
  if(!me||!me.active){await doLogout("사용할 수 없는 계정이에요. 운영 관리자에게 문의해 주세요.");return}
  st.me=me;
  if(me.must_change){showPinForm(true);return}
  await startApp();
}
async function doLogout(msg){
  if(typeof closeGuide==="function")closeGuide();document.querySelectorAll(".gd-ask").forEach(x=>x.remove());
  if(rp.open){rp.open=false;$("reportPage").hidden=true;document.querySelector("header.top").hidden=false;document.querySelector("main.wrap").hidden=false}rp.final=null;rp.finalFor="";
  await api.logout();st.me=null;st.items=[];st.people=[];notices=[];noticeShownOnce=false;
  render();showLogin(msg||"");
  if(!msg)wkIntro();   // 직접 로그아웃하면 첫 화면 인트로를 다시 보여 줌 (안내 문구가 있을 땐 생략)
}

/* ---------- 내 메뉴 · 팀 바꾸기 ---------- */
function paintUser(){
  const m=st.me;if(!m)return;
  const tn=teamName(st.team);
  const ttl=TITLE_FORMAT.replace("{앱}",APP_TITLE).replace("{팀}",tn||"");$("brandTitle").textContent=ttl;document.title=ttl;
  $("userName").textContent=`👤 ${m.name}`;
  const reg=!!(m.is_admin||m.is_registrar);   // v4.1.0: 👤 인사 담당(is_registrar)도 관리 화면(사람 · 조직도 · 팀 · 인사 기록)
  {const rb=$("reportBtn");if(rb)rb.hidden=!!m.is_admin}   // 운영 관리자: 팀 보고서 없음
  F("hrPaint");F("scopePaint");F("filesPaint");F("salesPaint");F("apprPaint");F("expPaint");F("wsPaint");F("tnPaint");$("miAdmin").hidden=!reg;$("miAdmin").textContent=m.is_admin?"⚙ 관리":"👤 인사 관리";F("acctPaint");F("peerPaint");
  $("openSettings").hidden=!canAddHere();
  const vis=teamTree().filter(t=>canViewTeam(t.id));
  const multi=vis.length>1;
  $("teamSwitch").hidden=!multi;
  if(multi||FS("execTeamOpts")){$("teamSwitch").hidden=false;$("teamSwitch").innerHTML=FS("execTeamOpts")+vis.sort((x,y)=>(y.id===m.team_id)-(x.id===m.team_id)).map(t=>`<option value="${esc(t.id)}">${esc(t.label)}${t.id===m.team_id?" (내 팀)":t.id===m.extra_team?" (겸직)":""}</option>`).join("");$("teamSwitch").value=st.team}
  const vb=$("viewBadge");if(vb){const ro=!isMyTeam(st.team)&&!m.is_admin;vb.hidden=!ro;vb.textContent=ro?"👁 보기 전용":"";vb.title=ro?"하부 조직의 업무를 보고 있어요. 고치는 건 담당자 본인만 해요.":""}
  $("userMeta").innerHTML=`<b>${esc(m.name)}${m.role==="leader"?`<span class="rtag">${esc(wkLeadTitle(m.email,m.team_id))}</span>`:""}${m.is_admin?'<span class="rtag adm">운영 관리자</span>':m.is_registrar?'<span class="rtag reg">인사 담당</span>':""}</b><span>${esc(m.email)}</span><br><span>${m.team_id?esc(teamName(m.team_id))+(m.extra_team&&m.extra_team!==m.team_id?" · 🔀 겸직 "+esc(teamName(m.extra_team)):""):"운영 관리 계정 (팀 없음 · 직원 업무는 보지 않아요)"}</span>`;
}
$("teamSwitch").onchange=e=>{setTimeout(()=>wkIn(wkCur(),0),0);st.team=e.target.value;store.set("wk-team-"+st.me.email,st.team);st.owner=isMyTeam(st.team)?st.me.name:"전체";st.items=[];closeAll();paintUser();render();refresh()};
$("userBtn").onclick=e=>{
  const m=$("userMenu");if(!m.hidden){m.hidden=true;$("userBtn").setAttribute("aria-expanded","false");return}
  m.hidden=false;$("userBtn").setAttribute("aria-expanded","true");
  const r=$("userBtn").getBoundingClientRect();m.style.top=(r.bottom+6)+"px";m.style.left=Math.max(12,Math.min(r.right-m.offsetWidth,innerWidth-m.offsetWidth-12))+"px";
  m.querySelector("button:not([hidden])").focus();
};
document.addEventListener("click",e=>{if(!$("userMenu").hidden&&!e.target.closest("#userMenu")&&!e.target.closest("#userBtn")){$("userMenu").hidden=true;$("userBtn").setAttribute("aria-expanded","false")}});
$("miPin").onclick=()=>{$("userMenu").hidden=true;showPinForm(false)};
$("miLogout").onclick=()=>{$("userMenu").hidden=true;doLogout()};
$("miGuide").onclick=()=>{$("userMenu").hidden=true;wkGuide()};
$("liGuide").onclick=()=>wkGuide();
/* 📖 사용법: 열 때만 불러옴. 공지의 [[사용법]] 단추 · 주소 #guide 로도 열림 */
function wkGuide(tab){return wkPart("guide").then(()=>openGuide(tab)).catch(()=>{})}
document.addEventListener("click",e=>{const g=e.target.closest("[data-guide]");if(!g)return;e.preventDefault();if($("noticeModal").hidden){wkGuide(g.dataset.guide||"");return}closeNotice();setTimeout(()=>wkGuide(g.dataset.guide||""),180)});
window.addEventListener("popstate",()=>{if(location.hash==="#guide"&&!document.querySelector("#guidePage:not([hidden])"))wkGuide()});
// 처음 한 번: "처음이시면 사용법을 30초만 봐 주세요" (이 기기에서 사용법을 열었거나 '나중에'를 누르면 다시 안 나옴)
function guideAsk(){
  if(store.get("wk-guide-seen"))return;
  let n=0;const t=setInterval(()=>{
    if(++n>40||!st.me||store.get("wk-guide-seen")){clearInterval(t);return}
    if(document.querySelector(".modal:not([hidden]),.drawer:not([hidden]),#guidePage:not([hidden]),.rzi,.rze")||!$("authScreen").hidden)return;
    clearInterval(t);
    const a=document.createElement("div");a.className="gd-ask";a.setAttribute("role","status");
    a.innerHTML=`<span>📖 처음이시면 <b>사용법</b>을 30초만 봐 주세요</span><button type="button" class="btn primary" data-a="go">보기</button><button type="button" class="btn ghost" data-a="no">나중에</button>`;
    document.body.appendChild(a);
    a.onclick=e=>{const b=e.target.closest("[data-a]");if(!b)return;store.set("wk-guide-seen","1");a.hidden=true;setTimeout(()=>a.remove(),400);if(b.dataset.a==="go")wkGuide();else toast("사용법은 👤 내 이름 ▾ → 📖 사용법에서 언제든 볼 수 있어요")};
  },1500);
}
$("miAdmin").onclick=()=>{$("userMenu").hidden=true;wkPart("admin").then(()=>openAdmin())};
$("reportBtn").onclick=()=>wkPart("report").then(()=>openReport());

/* ---------- 실험: 캘린더를 화면 아래 끝까지 ---------- */
function fitMonth(){
  const mv=$("monthView");if(!mv)return;
  if(mv.hidden||innerWidth<1000){mv.classList.remove("fit");mv.style.height="";if((st.mLanes??3)!==3){st.mLanes=3;if(!mv.hidden)renderMonth()}return}
  /* v4.13 달력 전체가 한 화면에 (달력 안 스크롤 없음): 화면 높이 − 위에 붙어 있는 머리(위쪽 줄 · 주간 업무 머리) − 여백.
     높이가 모자라면 한 주 줄에 보여 줄 일정 칸(최대 3)을 줄이고 나머지는 '+n건' 으로 */
  /* 12/23 사용자 "전체 화면이 스크롤해야 하잖아" → 붙어 있는 머리만이 아니라 달력 위의 모든 것(머리 · 띠 · 거르기 줄)을 빼서 페이지도 스크롤 없이 */
  const top=mv.getBoundingClientRect().top+scrollY;
  const head=mv.querySelector(".mhead"),dow=mv.querySelector(".mdow"),cal=mv.querySelector(".mcal"),n=mv.querySelectorAll(".mrow").length||5;
  const fixed=(head?head.offsetHeight:0)+(dow?dow.offsetHeight:0)+4;
  const H=Math.max(380,innerHeight-top-14),row=(H-fixed)/n;   // 화면 아래 여백 14px (너무 낮은 화면이면 380 — 그때만 페이지 스크롤)
  const lh=cal&&parseFloat(getComputedStyle(cal).getPropertyValue("--lh"))||22;
  const L=Math.max(0,Math.min(3,Math.floor((row-50)/lh)));
  if(L!==(st.mLanes??3)){st.mLanes=L;renderMonth();return}   // 다시 그리면 위 MutationObserver 가 한 번 더 맞춤
  mv.classList.add("fit");mv.style.height=Math.round(H)+"px";
}
// 같은 업무 함께 강조
let hlId=null;
function setHl(id,from){
  const mv=$("monthView");if(id===hlId)return;hlId=id;
  mv.querySelectorAll(".hl").forEach(el=>el.classList.remove("hl"));
  if(!id)return;
  const sel=`[data-id="${CSS.escape(id)}"]`;
  mv.querySelectorAll(".mseg"+sel+",.mitem"+sel).forEach(el=>el.classList.add("hl"));
}
$("monthView").addEventListener("mouseover",e=>{const t=e.target.closest(".mseg[data-id],.mitem[data-id]");setHl(t?t.dataset.id:null,t&&t.classList.contains("mseg")?"cal":"list")});
$("monthView").addEventListener("mouseleave",()=>setHl(null));
$("monthView").addEventListener("focusin",e=>{const t=e.target.closest(".mseg[data-id],.mitem[data-id]");if(t)setHl(t.dataset.id,t.classList.contains("mseg")?"cal":"list")});
new MutationObserver(()=>{hlId=null}).observe($("monthView"),{childList:true});
new MutationObserver(()=>requestAnimationFrame(fitMonth)).observe($("monthView"),{childList:true,attributes:true,attributeFilter:["hidden"]});
/* 안전장치: 어떤 창이든 닫히면(hidden) 잠시 뒤 어두운 막을 다시 확인 — 막만 남는 일이 없게 */
{let t=0;new MutationObserver(ms=>{if(ms.some(m=>m.target.classList&&m.target.classList.contains("modal")&&m.target.hidden)){clearTimeout(t);t=setTimeout(wkScrimSync,260)}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:["hidden"]})}
addEventListener("resize",fitMonth);
try{let fmT=0;const ro=new ResizeObserver(()=>{if(fmT)return;fmT=requestAnimationFrame(()=>{fmT=0;if(!$("monthView").hidden)fitMonth()})});["main.wrap","#writeView"].forEach(q=>{const e=document.querySelector(q);if(e)ro.observe(e)})}catch(_){}   // 달력 위 띠가 늦게 생기거나 사라져도 다시 맞춤
/* ---------- 시작 ---------- */
let timersOn=false;
async function startApp(){
  const fromLogin=!$("authScreen").hidden;
  try{st.teams=await api.teams()}catch(_){st.teams=[]}
  try{st.vteams=await api.viewTeams()}catch(_){st.vteams=[]}
  if(st.me.is_admin||st.vteams.length){try{st.units=(await api.units())||[]}catch(_){st.units=[]}}else st.units=[];
  const saved=store.get("wk-team-"+st.me.email);
  // 팀 없는 관리 계정(admin): 고른 팀 → 없으면 첫 팀
  st.team=saved&&st.teams.some(t=>t.id===saved)&&canViewTeam(saved)?saved:st.me.team_id;
  if(!st.team&&st.teams.length)st.team=st.teams[0].id;
  st.owner=isMyTeam(st.team)?st.me.name:"전체";
  st.db=dbShim;st.canWrite=true;st.items=[];
  paintUser();render();
  noticeShownOnce=false;
  await Promise.race([refresh(),new Promise(r=>setTimeout(r,8000))]);
  if(fromLogin)await wkEnter();else{$("authScreen").hidden=true;wkBootDone(true)}
  loadNotice();
  if(location.hash==="#report")wkPart("report").then(()=>openReport());
  else if(location.hash==="#guide")wkGuide();else guideAsk();
  if(!timersOn){timersOn=true;
    setInterval(()=>{if(document.visibilityState==="visible")loadNotice()},60000);
    setInterval(()=>{if(document.visibilityState==="visible")refresh()},15000);
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")refresh()});}
}

/* ---------- 목록 보기: 한 업무 한 줄, 기한 순. 체크하면 '완료' ---------- */
let lvSort={key:"",dir:1};
const LV_SORTS=[["","기본 순서"],["wrote","작성일"],["due","기한"],["flag","일정 상태"],["cat","구분"],["proj","대상사업"],["cust","고객사"],["own","담당"]];
function renderList(rows){
  const W=st.week,N=nextKey(W),isCur=W===CUR,pc=personColors(),all=st.owner==="전체";
  const canDrag=!lvSort.key;
  const myOrd=(st.me&&st.me.my_lists&&Array.isArray(st.me.my_lists.order))?st.me.my_lists.order:[];
  const list=[];let i=0;
  for(const r of rows){
    if(r.cur)list.push({r,e:r.cur,k:"cur",i:i++});
    if(r.nxt&&!r.nxt.carried)list.push({r,e:r.nxt,k:"nxt",i:i++});
  }
  if(myOrd.length){const pos=new Map(lvKeys(myOrd).map((key,k)=>[key,k]));
    list.sort((a,b)=>{const A=pos.get(a.r.it._id+"|"+a.k)??1e6+a.i,B=pos.get(b.r.it._id+"|"+b.k)??1e6+b.i;return A-B});list.forEach((x,k)=>x.i=k)}
  // 일정 상태: 0 기한 지남, 1 오늘까지, 2 이번주, 3 다음주 계획, 4 완료
  const flagOf=x=>{const e=x.e;if(x.k==="nxt")return 3;if(e.status==="완료")return 4;if(isCur&&e.due&&e.due<todayKey)return 0;if(isCur&&e.due===todayKey)return 1;return 2};
  list.forEach(x=>{x.f=flagOf(x);x.w=(x.e.carried?writtenOf(x.r.it,x.r.prev,x.r.prevWk):writtenOf(x.r.it,x.e,x.k==="cur"?W:N))||""});
  const FL=[["late","기한 지남"],["today","오늘까지"],["week",isCur?"이번주":"이 주"],["next",isCur?"다음주 계획":"다음 주 계획"],["done","완료"]];
  const stRank={대기:0,진행:1,완료:2};
  const val={wrote:x=>x.w||"0000",due:x=>x.e.due||"9999",flag:x=>x.f,cat:x=>x.r.it.category||"",proj:x=>x.r.it.project||"",cust:x=>x.r.it.customer||"",own:x=>x.r.it.owner||"",task:x=>x.e.task||"",part:x=>x.r.it.part||"",st:x=>x.k==="nxt"?3:stRank[x.e.status]??1};
  if(lvSort.key&&val[lvSort.key]){const f=val[lvSort.key],d=lvSort.dir;
    list.sort((a,b)=>{const A=f(a),B=f(b);const c=typeof A==="number"?A-B:String(A).localeCompare(String(B),"ko");return c*d||(a.e.due||"9999").localeCompare(b.e.due||"9999")||a.i-b.i})}
  const line=x=>{const {r,e,k}=x;
    const it=r.it,mine=canEdit(it),done=x.f===4;
    const ck=k==="nxt"?`<span class="lv-plan">계획</span>`
      :`<button type="button" class="lv-ck${done?" on":""}" data-lvck="${esc(it._id)}" ${mine?"":"disabled"} aria-pressed="${done}" aria-label="${esc(e.task)} ${done?"완료 취소":"완료로 표시"}" title="${mine?(done?"체크를 풀면 '진행'으로 돌아가요":"체크하면 '완료'가 돼요"):"담당자 본인만 체크할 수 있어요"}"><i>✓</i></button>`;
    const stc={진행:"prog",대기:"wait",완료:"done"}[e.status]||"prog";
    const stHtml=(e.carried?'<span class="lv-st carry">이월</span>':"")+(k==="nxt"?"":`<span class="lv-st ${stc}">${esc(e.status||"진행")}</span>`);
    const [fc,fl]=FL[x.f];
    return `<tr class="lv-row${done?" done":""}" data-lvopen="${esc(it._id)}" data-lvkey="${esc(it._id+"|"+k)}" tabindex="0"><td class="c-drag"><span class="lv-hd${canDrag?"":" off"}" data-lvdrag="1" title="${canDrag?"끌어서 순서 바꾸기":"기본 순서에서 끌어서 옮길 수 있어요"}" aria-label="끌어서 순서 바꾸기">⠿</span></td>
      <td class="c-cat"><span class="cat">${esc(wkCat(it)||"-")}</span></td>
      <td class="c-task">${FS("coTag",it)}${FS("dualTag",it)}${FS("pmTag",it)+FS("meetTag",it)+FS("itsTag",it)+FS("apprTag",it)+FS("cmtTag",it)+FS("clapTag",it)}${esc(e.task)}</td>
      <td class="c-proj">${esc(it.project||"")}</td><td class="c-cust">${esc(it.customer||"")}</td><td class="c-part">${esc(it.part||"")}</td>
      <td class="c-wrote">${x.w?esc(shortDate(keyOf(new Date(x.w)))):(e.carried?'<span class="lv-dim">이월</span>':"")}</td>
      <td class="c-due">${e.due?`<span class="dd">~${esc(shortDate(e.due))}</span>`:""}<span class="lv-f ${fc}">${fl}</span></td>
      <td class="c-st">${stHtml}</td>
      ${all?`<td class="c-own"><i class="pdot" style="background:var(--pc${pcol(pc,it.owner)})"></i>${esc(it.owner||"")}</td>`:""}<td class="c-ck">${ck}</td></tr>`;
  };
  const th=(key,label,cls)=>{const on=lvSort.key===key;return `<th class="${cls||""}${on?" on":""}"><button type="button" class="lv-sh" data-lvsort="${key}" aria-sort="${on?(lvSort.dir>0?"ascending":"descending"):"none"}">${label}<span class="ar">${on?(lvSort.dir>0?"▲":"▼"):"↕"}</span></button></th>`};
  const head=`<thead><tr><th class="c-drag" title="⠿를 끌어서 내 순서를 정할 수 있어요"></th>${th("cat","구분","c-cat")}${th("task","할 일")}${th("proj","대상사업")}${th("cust","고객사","c-cust")}${th("part","품목","c-part")}${th("wrote","작성일","c-wrote")}${th("due","기한","c-due")}${th("st","상태")}${all?th("own","담당"):""}<th class="c-ck">완료</th></tr></thead>`;
  const cnt=[0,0,0,0,0];list.forEach(x=>cnt[x.f]++);
  const sortBar=`<div class="lv-sort" role="group" aria-label="정렬"><span class="dlab">정렬</span>${LV_SORTS.map(([k,l])=>`<button type="button" data-lvsort="${k}" aria-pressed="${lvSort.key===k}">${l}${lvSort.key===k&&k?(lvSort.dir>0?" ▲":" ▼"):""}</button>`).join("")}${myOrd.length?'<button type="button" data-lvreset="1" title="끌어서 바꾼 내 순서를 지워요">↺ 내 순서 지우기</button>':""}</div>`;
  const sum=`<span class="lv-sum">${cnt[0]?`<span class="lv-f late">기한 지남 ${cnt[0]}</span>`:""}${cnt[1]?`<span class="lv-f today">오늘까지 ${cnt[1]}</span>`:""}</span>`;
  $("listView").innerHTML=`<div class="lvbox"><div class="lv-top">${canAddHere()?`<button class="btn" type="button" data-lvadd="1">+ 업무 추가</button>`:""}${sum}<span class="spacer" style="flex:1"></span><span class="hint" style="margin:0">⠿를 끌어서 내 순서로 바꿀 수 있어요${canDrag?"":" (기본 순서에서)"}${myOrd.length&&canDrag?' · <button type="button" class="lv-reset" data-lvreset="1">순서 처음대로</button>':""}</span>${sortBar}</div>`
    +(list.length?`<div class="lvwrap"><table class="lvt">${head}<tbody>${list.map(line).join("")}${canAddHere()?`<tr class="lv-addrow"><td colspan="${all?12:11}"><button type="button" class="lv-addbtn" data-lvadd="1">+ 업무 추가</button></td></tr>`:""}</tbody></table></div>`:`<div class="lv-empty"><b>이 주에 할 일이 없어요</b><br>${canAddHere()?'<button type="button" class="lv-addbtn" data-lvadd="1" style="margin-top:10px">+ 업무 추가</button>':""}</div>`)+`</div>`;
}
$("listView").addEventListener("click",e=>{
  const ck=e.target.closest("[data-lvck]");
  if(ck){e.stopPropagation();if(ck.disabled)return;const on=ck.classList.contains("on");quickStatus(ck.dataset.lvck,on?"진행":"완료");return}
  if(e.target.closest("[data-lvreset]")){saveMyOrder([]);return}
  if(e.target.closest("[data-lvdrag]")||lvDragJust)return;
  const so=e.target.closest("[data-lvsort]");if(so){const k=so.dataset.lvsort;if(!k)lvSort={key:"",dir:1};else if(lvSort.key===k)lvSort.dir*=-1;else lvSort={key:k,dir:k==="wrote"?-1:1};render();return}
  if(e.target.closest("[data-lvadd]")){if(canAddHere())openDrawer(null,st.me.name);return}
  const row=e.target.closest("[data-lvopen]");
  if(row)openSummary(row.dataset.lvopen)
});
let lvDrag=null,lvDragJust=false;
// 저장된 순서: 줄 단위("업무id|cur" 이번주 할 일, "업무id|nxt" 다음주 계획). 예전처럼 업무id만 있으면 두 줄로 풀어서 읽음
const lvKeys=a=>a.flatMap(x=>String(x).includes("|")?[x]:[x+"|cur",x+"|nxt"]);
async function saveMyOrder(order){
  const prev=st.me.my_lists||null;
  const l=Object.assign({},prev||{});if(order.length)l.order=order;else delete l.order;
  st.me.my_lists=Object.keys(l).length?l:null;render();
  try{await api.setPrefs(null,st.me.my_lists||{order:[]});if(!order.length)toast("처음 순서로 돌아왔어요")}catch(e){st.me.my_lists=prev;render();toast(errText(e))}
}
/* 부드럽게 끌기: 잡은 줄은 손가락을 따라오고, 나머지 줄은 미끄러지듯 자리를 비켜줌 */
const lvReduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
function lvFlip(rows,mutate){
  const before=new Map(rows.map(r=>[r,r.getBoundingClientRect().top]));
  mutate();
  for(const r of rows){const d=before.get(r)-r.getBoundingClientRect().top;if(!d||lvReduce)continue;
    r.style.transition="none";r.style.transform=`translateY(${d}px)`;r.getBoundingClientRect();
    r.style.transition="transform .18s cubic-bezier(.2,.8,.2,1)";r.style.transform=""}
}
function lvFollow(){const d=lvDrag;if(!d)return;
  d.group.forEach(r=>{r.style.transition="none";r.style.transform=""});
  const top=d.group[0].getBoundingClientRect().top;const dy=d.y-d.grab-top;
  d.group.forEach(r=>r.style.transform=`translateY(${dy}px)`);
}
function lvTick(){const d=lvDrag;if(!d)return;
  const edge=70,vh=innerHeight;let v=0;if(d.y>vh-edge)v=Math.min(14,(d.y-(vh-edge))/4);else if(d.y<edge)v=-Math.min(14,(edge-d.y)/4);
  if(v){scrollBy(0,v);lvPlace()}
  d.raf=requestAnimationFrame(lvTick);
}
function lvPlace(){const d=lvDrag;if(!d)return;
  const others=[...d.tb.querySelectorAll("tr.lv-row")].filter(r=>!d.group.includes(r));
  const mid=d.y-d.grab+d.h/2;let before=null;
  for(const r of others){const b=r.getBoundingClientRect(),t=b.top-(parseFloat((r.style.transform.match(/-?[\d.]+/)||[0])[0])||0);if(mid<t+b.height/2){before=r;break}}
  const cur=d.group[d.group.length-1].nextElementSibling;
  if(before!==cur&&before!==d.group[0]){lvFlip(others,()=>d.group.forEach(r=>d.tb.insertBefore(r,before)));d.moved=true}
  lvFollow();
}
$("listView").addEventListener("pointerdown",e=>{
  const h=e.target.closest("[data-lvdrag]");if(!h||e.button>0)return;
  if(lvSort.key){toast("'기본 순서'를 누르면 끌어서 옮길 수 있어요");return}
  e.preventDefault();const tr=h.closest("tr");const tb=tr.parentElement;
  const id=tr.dataset.lvkey;const group=[tr];
  const top=group[0].getBoundingClientRect().top,bot=group[group.length-1].getBoundingClientRect().bottom;
  group.forEach(r=>r.classList.add("lv-dragging","lv-lift"));document.body.classList.add("lv-grabbing");
  lvDrag={id,group,tb,y:e.clientY,y0:e.clientY,grab:e.clientY-top,h:bot-top,moved:false,raf:0};
  try{h.setPointerCapture(e.pointerId)}catch(_){}
  lvDrag.raf=requestAnimationFrame(lvTick);
});
$("listView").addEventListener("pointermove",e=>{
  const d=lvDrag;if(!d)return;d.y=e.clientY;if(Math.abs(d.y-d.y0)>3)d.moved=true;lvPlace();
});
function lvDrop(){
  const d=lvDrag;if(!d)return;lvDrag=null;cancelAnimationFrame(d.raf);document.body.classList.remove("lv-grabbing");
  d.group.forEach(r=>{r.style.transition=lvReduce?"none":"transform .2s cubic-bezier(.2,.8,.2,1)";r.style.transform="";r.classList.remove("lv-lift")});
  setTimeout(()=>d.group.forEach(r=>r.classList.remove("lv-dragging")),lvReduce?0:220);
  if(!d.moved)return;lvDragJust=true;setTimeout(()=>lvDragJust=false,50);
  const vis=[...d.tb.querySelectorAll("tr.lv-row")].map(r=>r.dataset.lvkey);
  const old=lvKeys((st.me.my_lists&&Array.isArray(st.me.my_lists.order))?st.me.my_lists.order:[]);
  const has=x=>st.items.some(i=>i._id===x.split("|")[0]);
  const nat=[];buildRows().forEach(r=>{nat.push(r.it._id+"|cur",r.it._id+"|nxt")});
  const base=[...old.filter(has),...nat.filter(x=>!old.includes(x))];
  const visSet=new Set(vis);let k=0;const full=base.map(x=>visSet.has(x)?vis[k++]:x);
  vis.slice(k).forEach(x=>{if(!full.includes(x))full.push(x)});
  // 내려앉는 움직임이 끝난 뒤 저장(다시 그리기)
  setTimeout(()=>saveMyOrder([...new Set([...full,...old.filter(x=>!has(x))])].slice(0,800)),lvReduce?0:230);
}
$("listView").addEventListener("pointerup",lvDrop);
$("listView").addEventListener("pointercancel",lvDrop);
$("listView").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("[data-lvopen]"))e.target.click()});

(()=>{const segs=[document.querySelector("#writeView>.bar>.viewmode"),$("doneMode")].filter(Boolean);
  const paint=el=>{let ind=el.querySelector(".seg-ind");if(!ind){ind=document.createElement("span");ind.className="seg-ind";ind.setAttribute("aria-hidden","true");el.prepend(ind)}
    const on=el.querySelector('button[aria-pressed="true"]');if(!on||!on.offsetWidth){ind.style.opacity=0;return}
    ind.style.opacity=1;ind.style.width=on.offsetWidth+"px";ind.style.height=on.offsetHeight+"px";ind.style.transform=`translate(${on.offsetLeft}px,${on.offsetTop}px)`;
    if(!el.classList.contains("seg-ready"))requestAnimationFrame(()=>el.classList.add("seg-ready"))};
  const mo=new MutationObserver(()=>segs.forEach(paint));
  segs.forEach(el=>mo.observe(el,{subtree:true,attributes:true,attributeFilter:["aria-pressed"]}));
  addEventListener("resize",()=>segs.forEach(paint));
  document.fonts&&document.fonts.ready.then(()=>segs.forEach(paint));
  setTimeout(()=>segs.forEach(paint),0);
})();
/* 아이폰처럼 넘어가기: 지금 화면은 옆으로 밀려나며 흐려지고, 새 화면이 반대쪽에서 들어옴 */
(()=>{const V={month:"monthView",table:"tableView",list:"listView",share:"shareView"},ORD=["month","table","list","share"];
  const reduce=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE="cubic-bezier(.32,.72,0,1)",DUR=380;
  let busy=null;
  function swap(change,dir){
    const host=$("writeView"),old=$(V[st.layout]);
    if(busy){busy();busy=null}
    if(reduce()||!old||old.hidden||!old.animate){change();return}
    if(!dir){ // 같은 화면 안에서 내용만 바뀜: 살짝 겹쳐 바뀌기
      change();const now=$(V[st.layout]);if(now)now.animate([{opacity:.35},{opacity:1}],{duration:260,easing:"ease-out"});return}
    const hr=host.getBoundingClientRect(),r=old.getBoundingClientRect(),sc=old.scrollLeft;
    const dx=Math.min(140,r.width*.16);
    change();                                   // 새 화면 그리기 (옛 화면은 숨겨짐)
    const now=$(V[st.layout]);
    // 옛 화면을 다시 꺼내 같은 자리에 겹쳐 두고 밀어내기 (복사하지 않아 가벼움)
    const oldCss=old.style.cssText;
    old.hidden=false;
    Object.assign(old.style,{position:"absolute",left:(r.left-hr.left)+"px",top:(r.top-hr.top)+"px",width:r.width+"px",height:r.height+"px",margin:"0",pointerEvents:"none",zIndex:"1",willChange:"transform,opacity"});
    old.scrollLeft=sc;old.setAttribute("aria-hidden","true");
    const nowCss=now?now.style.cssText:"";
    if(now){now.style.position=getComputedStyle(now).position==="static"?"relative":now.style.position;now.style.zIndex="2";now.style.willChange="transform,opacity"}
    const a1=old.animate([{transform:"translate3d(0,0,0)",opacity:1},{transform:`translate3d(${-dir*dx}px,0,0)`,opacity:0}],{duration:DUR*.75,easing:EASE,fill:"forwards"});
    const a2=now?now.animate([{transform:`translate3d(${dir*dx}px,0,0)`,opacity:0},{transform:"translate3d(0,0,0)",opacity:1}],{duration:DUR,easing:EASE}):null;
    const done=()=>{a1.cancel();old.style.cssText=oldCss;old.removeAttribute("aria-hidden");old.hidden=V[st.layout]!==old.id;if(now)now.style.cssText=nowCss};
    busy=done;
    (a2||a1).onfinish=()=>{if(busy===done){done();busy=null}};
  }
  const vm=document.querySelector("#writeView>.bar>.viewmode");
  if(vm)vm.onclick=e=>{const b=e.target.closest("[data-layout]");if(!b||b.dataset.layout===st.layout)return;
    const a=ORD.indexOf(st.layout),z=ORD.indexOf(b.dataset.layout);
    swap(()=>{st.layout=b.dataset.layout;store.set("wk-layout",st.layout);render()},z>a?1:-1)};
  $("doneMode").onclick=e=>{const b=e.target.closest("[data-done]");if(!b||b.dataset.done===st.doneMode)return;
    swap(()=>{st.doneMode=b.dataset.done;store.set("wk-done",st.doneMode);render()},0)};
})();
(()=>{const q=$("q");if(!q)return;const slot=document.createElement("div");slot.id="filtSlot";q.parentNode.insertBefore(slot,q);slot.append($("moreFilters"),$("moreBtn"),q)})();


/* ---------- 회사 설정: 로그인 전에도 쓰이는 값 (회사 이름·로고·메일 도메인·보고서 팀 탭·배경) ---------- */
let CO=null,CO0=null;
const isCeo=()=>!!(st.me&&CO&&CO.ceo&&CO.ceo.email&&String(CO.ceo.email).toLowerCase()===String(st.me.email).toLowerCase());   // 대표 = ⚙ 관리 → 조직도 맨 위 대표이사 메일 (v3.23.0)
function applyCompany(co){
  const img=document.querySelector("#authScreen .afull");
  if(!CO0)CO0={dom:MAIL_DOMAIN,depts:RP_DEPTS,bg:REPORT_BG,logo:img?img.src:""};
  CO=co||null;
  MAIL_DOMAIN=(co&&co.mail_domain)||CO0.dom;
  RP_DEPTS=co&&Array.isArray(co.report_depts)&&co.report_depts.length?co.report_depts:CO0.depts;
  REPORT_BG=(co&&co.report_bg)||CO0.bg;
  if(img){img.src=(co&&co.logo)||CO0.logo;img.alt=(co&&co.name)||"회사 로고"}
  $("liDom").textContent=MAIL_DOMAIN?"@"+MAIL_DOMAIN:"";$("li-email").placeholder=MAIL_DOMAIN?"아이디":"회사 메일 주소";
}
function showSetup(){showLogin("");$("loginForm").hidden=true;$("setupForm").hidden=false;$("authTrial").hidden=true;$("suErr").hidden=true;
  const c=CO||{},u=c.setup||{},put=(id,v)=>{if(v&&!$(id).value)$(id).value=v};
  put("su-co",c.name);put("su-dom",c.mail_domain);put("su-team",u.team);put("su-name",u.name);put("su-id",u.email?String(u.email).replace("@"+(c.mail_domain||"#"),""):"");
  paintSu();setTimeout(()=>$("suBtn").focus(),40)}
$("liSetup").addEventListener("click",showSetup);
$("suBack").addEventListener("click",()=>showLogin(""));
function paintSu(){const d=$("su-dom").value.replace(/^@+/,"").trim().toLowerCase();$("suDom").textContent=d?"@"+d:"";if($("suAdminDom"))$("suAdminDom").textContent=d?"@"+d:"@회사메일"}
$("su-dom").addEventListener("input",paintSu);
$("setupForm").addEventListener("submit",async e=>{
  e.preventDefault();const v=id=>$(id).value.trim();
  const o={company:v("su-co"),domain:v("su-dom").replace(/^@+/,"").toLowerCase(),team:v("su-team"),name:v("su-name"),email:v("su-id").toLowerCase()};
  const err=m=>{$("suErr").textContent=m;$("suErr").hidden=false};$("suErr").hidden=true;
  if(!o.company||!o.team||!o.domain){err("회사 이름 · 회사 메일 주소 뒷부분 · 첫 팀 이름을 모두 채워주세요.");return}
  o.name="운영 관리자";o.email="admin@"+o.domain;
  $("suBtn").disabled=true;
  try{const em=await api.bootstrap(o);try{applyCompany(await api.company())}catch(_){}
    $("liSetup").hidden=true;showLogin("");$("li-email").value=idOf(em);$("li-pin").value="";paintPins();toast("설정이 끝났어요. 처음 비밀번호 0426으로 로그인하세요.");setTimeout(()=>$("li-pin").focus(),60)}
  catch(x){err(errText(x))}
  finally{$("suBtn").disabled=false}
});
// 보고서 위쪽 팀 탭: 조직도(팀 순서)에서 자동
function rpDeptsNow(){const ts=[...(st.teams||[])].sort((a,b)=>(+a.sort||0)-(+b.sort||0));return ts.length>1?ts.map(t=>t.name.replace(/팀$/,"")):RP_DEPTS}

/* ---------- 완료 날짜 기록 ---------- */
function wkStampDone(data,prev){
  if(!data||!data.weeks)return data;
  // 나중 주에 완료하면, 같은 일로 이어 온 바로 앞 주들(진행 · 대기)도 완료로 (11/18 사용자 결정 · 보고서 기록도 바뀜)
  {const w=Object.assign({},data.weeks),tk=e=>String(e&&e.task||"").trim();
    Object.keys(w).sort().reverse().forEach(K=>{const e=w[K];if(!e||typeof e!=="object"||e.status!=="완료"||!tk(e))return;let k=prevKey(K);
      while(w[k]&&typeof w[k]==="object"&&w[k].status!=="완료"&&!w[k].planned&&tk(w[k])===tk(e)){w[k]=Object.assign({},w[k],{status:"완료",done_at:e.done_at||todayKey});k=prevKey(k)}});
    data=Object.assign({},data,{weeks:w})}
  const out=Object.assign({},data,{weeks:{}});
  Object.entries(data.weeks).forEach(([k,e])=>{if(!e||typeof e!=="object"){out.weeks[k]=e;return}const x=Object.assign({},e),pe=prev&&prev.weeks&&prev.weeks[k];
    if(x.status==="완료"){if(!x.done_at)x.done_at=(pe&&pe.status==="완료"&&pe.done_at)||todayKey}else delete x.done_at;out.weeks[k]=x});
  return out}
/* ---------- 점검 → 내 리듬 (개인) ---------- */
// 누구의 리듬을 볼지: 본인은 항상, 팀장은 내 팀원, 관리자는 모든 팀의 사람
function rhCanSee(name){if(!st.me)return false;if(isBoss())return true;if(!isMyTeam(st.team))return false;return name===st.me.name}
function myRhythmHtml(base){
  if(!st.me)return "";
  const self=isMyTeam(st.team)?st.me.name:null,boss=isBoss();
  const pick=st.owner&&st.owner!=="전체"?st.owner:null;
  const who=pick?(rhCanSee(pick)?pick:null):self;
  const strip=boss&&!pick?rhStrip(base):"";
  if(!who)return strip?`<div class="panel rhythm none"><h2>팀원 리듬 <span>${esc(rangeOf(st.week))} · 이름을 누르면 그 사람의 리듬을 자세히 봐요</span></h2>${strip}</div>`:"";
  return rhPanel(base,who,strip);
}
function rhLevel(base,name){const dd=d=>d?Math.round((parseKey(d)-parseKey(todayKey))/864e5):null;
  const rows=(base||[]).filter(r=>r.it.owner===name&&!r.it.co&&r.cur&&r.cur.task),open=rows.filter(r=>r.cur.status!=="완료");
  const late=open.filter(r=>r.late||(r.cur.due&&dd(r.cur.due)<0)).length,soon=open.filter(r=>!r.late&&r.cur.due&&dd(r.cur.due)>=0&&dd(r.cur.due)<=2).length;
  return {t:rows.length,d:rows.length-open.length,late,lv:!rows.length?"none":late>=2?"red":(late===1||soon>=2)?"yellow":"green"}}
function rhStrip(base){const names=[...new Set([...(st.lists.members||[]),...(base||[]).map(r=>r.it.owner).filter(Boolean)])];
  const L=names.map(n=>({n,...rhLevel(base,n)})).filter(x=>x.t||(st.lists.members||[]).includes(x.n));
  const ord={red:0,yellow:1,green:2,none:3};L.sort((a,b)=>ord[a.lv]-ord[b.lv]||a.n.localeCompare(b.n,"ko"));
  const cnt=k=>L.filter(x=>x.lv===k).length;
  return `<div class="rteam"><span class="rsub" style="margin:0 4px 0 0;min-height:0">팀원 리듬</span><span class="rtsum"><i class="red"></i>${cnt("red")} <i class="yellow"></i>${cnt("yellow")} <i class="green"></i>${cnt("green")}</span>
    ${L.map(x=>`<button type="button" class="rchip ${x.lv}" data-rhwho="${esc(x.n)}" title="${x.t?`${x.d}/${x.t}건 완료${x.late?` · 기한 지남 ${x.late}건`:""}`:"이번 주 할 일 없음"}"><i></i>${esc(x.n)}<small>${x.t?`${x.d}/${x.t}`:"-"}</small></button>`).join("")}</div>`}
function rhPanel(base,me,strip){
  const W=st.week,mine=st.items.filter(it=>it.owner===me&&!it.co),isMe=me===st.me.name&&isMyTeam(st.team);
  const dd=d=>d?Math.round((parseKey(d)-parseKey(todayKey))/864e5):null;
  const stat=k=>{let t=0,d=0,on=0,dn=0;mine.forEach(it=>{const e=(it.weeks||{})[k];if(!e||!e.task)return;t++;if(e.status==="완료"){d++;if(e.done_at&&e.due){dn++;if(e.done_at<=e.due)on++}}});return {k,t,d,on,dn,r:t?d/t:null}};
  const ks=[];let k=W;for(let i=0;i<8;i++){ks.unshift(k);k=prevKey(k)}
  // 이번 주는 점검 화면과 같은 목록(이월 포함)으로 셈
  const rows=(base||[]).filter(r=>r.it.owner===me&&!r.it.co&&r.cur&&r.cur.task);
  const S=ks.map(stat);S[S.length-1]=Object.assign(S[S.length-1],{t:rows.length,d:rows.filter(r=>r.cur.status==="완료").length});S[S.length-1].r=S[S.length-1].t?S[S.length-1].d/S[S.length-1].t:null;
  const cur=S[S.length-1],past=S.slice(-5,-1).filter(x=>x.t),avg=past.length?past.reduce((a,x)=>a+x.r,0)/past.length:null;
  const open=rows.filter(r=>r.cur.status!=="완료").map(r=>({it:r.it,e:r.cur,late:r.late}));
  const late=open.filter(x=>x.late||(x.e.due&&dd(x.e.due)<0)),soon=open.filter(x=>!x.late&&x.e.due&&dd(x.e.due)>=0&&dd(x.e.due)<=2);
  const isCur=W===CUR;
  const lv=!cur.t?"none":late.length>=2?"red":(late.length===1||soon.length>=2)?"yellow":"green";
  const head={none:"이번 주 할 일이 아직 없어요",red:"밀리고 있어요",yellow:"조금 서둘러야 해요",green:"좋은 리듬이에요"}[lv];
  const pct=x=>Math.round(x*100);
  const lines=[];
  if(cur.t){lines.push(`이번 주 할 일 <b>${cur.t}건</b> 중 <b>${cur.d}건</b> 완료 (${pct(cur.r)}%)`);
    const ended=W<CUR||(W===CUR&&[0,6].includes(new Date().getDay()));
    if(!ended)lines.push(W>CUR?`다음 주 예정 · 할 일 <b>${cur.t-cur.d}건</b>`:`주 중간이에요 · 남은 일 <b>${cur.t-cur.d}건</b>`);
    else if(avg!==null){const g=cur.r-avg;lines.push(`최근 4주 평균 ${pct(avg)}%${Math.abs(g)<.05?"과 비슷해요":g>0?`보다 <b class="up">${pct(g)}%p 높아요</b>`:`보다 <b class="down">${pct(-g)}%p 낮아요</b>`}`)}}
  if(late.length)lines.push(`<b class="down">기한 지난 일 ${late.length}건</b>이 있어요`);
  if(soon.length)lines.push(`이틀 안에 끝내야 할 일 <b>${soon.length}건</b>`);
  if(!cur.t)lines.push(W>=CUR?(isMe?"이번 주 할 일을 먼저 써 두면 리듬을 보여드려요.":"이번 주에 쓴 할 일이 아직 없어요."):"이 주에 쓴 할 일이 없어요.");
  const allDn=S.reduce((a,x)=>a+x.dn,0),allOn=S.reduce((a,x)=>a+x.on,0);
  // 먼저 할 일 (기한 기준)
  const top=[...open].sort((a,b)=>{const x=a.e.due||"9999",y=b.e.due||"9999";return x.localeCompare(y)||(b.e.carried?1:0)-(a.e.carried?1:0)}).slice(0,5);
  const why=e=>{const d=dd(e.due);const c=[];
    if(d===null)c.push('<i class="g">기한 없음</i>');else if(d<0)c.push(`<i class="r">기한 지남 ${-d}일</i>`);else if(d===0)c.push('<i class="o">오늘까지</i>');else if(d===1)c.push('<i class="o">내일까지</i>');else if(d<=6)c.push(`<i class="y">D-${d}</i>`);else c.push(`<i class="g">${shortDate(e.due)}까지</i>`);
    if(e.status==="대기")c.push('<i class="g">대기</i>');if(e.carried)c.push('<i class="g">이월</i>');return c.join("")};
  const topHtml=top.length?top.map((x,i)=>`<button type="button" class="rtop" data-id="${esc(x.it._id)}"><span class="rn">${i+1}</span><span class="rt"><b>${esc(x.e.task)}</b><span>${esc([x.it.project,x.it.customer].filter(Boolean).join(" · "))}</span></span><span class="rw">${why(x.e)}</span></button>`).join("")
    :`<div class="rempty">${cur.t?"남은 일이 없어요. 수고했어요!":"이번 주 할 일이 없어요."}</div>`;
  // 리듬 그래프 (맥박선 모양)
  const Wd=320,H=96,px=i=>16+i*(Wd-32)/(S.length-1),py=r=>H-20-(r*(H-38));
  const pts=S.map((x,i)=>x.r===null?null:[px(i),py(x.r)]);
  let path="";pts.forEach((pt,i)=>{if(!pt)return;const prevPt=pts.slice(0,i).reverse().find(Boolean);path+=(prevPt&&pts[i-1]?"L":"M")+pt[0].toFixed(1)+" "+pt[1].toFixed(1)+" "});
  const avgY=avg!==null?py(avg):null;
  const svg=`<svg class="rpulse" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="최근 8주 완료율">
    <line x1="16" x2="${Wd-16}" y1="${py(1)}" y2="${py(1)}" class="gl"/><line x1="16" x2="${Wd-16}" y1="${py(.5)}" y2="${py(.5)}" class="gl"/><line x1="16" x2="${Wd-16}" y1="${py(0)}" y2="${py(0)}" class="gl"/>
    ${avgY!==null?`<line x1="16" x2="${Wd-16}" y1="${avgY}" y2="${avgY}" class="av"/>`:""}
    <path d="${path}" class="ln"/>
    ${pts.map((pt,i)=>pt?`<circle cx="${pt[0]}" cy="${pt[1]}" r="${i===S.length-1?5:3.2}" class="${i===S.length-1?"cur":"pt"}"><title>${shortRange(S[i].k)} · ${S[i].d}/${S[i].t}건 완료 (${pct(S[i].r)}%)</title></circle>`:"").join("")}
    ${S.map((x,i)=>`<text x="${px(i)}" y="${H-4}" class="lb${i===S.length-1?" on":""}">${shortDate(x.k)}</text>`).join("")}
    <text x="${Wd-16}" y="${py(1)-4}" class="ax">100%</text></svg>`;
  return `<div class="panel rhythm ${lv}"><h2>${isMe?"내 리듬":`${esc(me)} 님의 리듬`} <span>${isMe?esc(me)+" · ":""}${esc(rangeOf(W))}</span>${!isMe?`<button type="button" class="btn ghost rback" data-rhwho="전체">← 전체로</button>`:""}</h2>
    ${strip}<div class="rhgrid">
      <div class="rcol rsig"><div class="rsub">${W===CUR?"이번 주":W>CUR?"다음 주":shortRange(W)} 상태</div><div class="rlamp"><i></i><b>${head}</b></div><ul>${lines.map(l=>`<li>${l}</li>`).join("")}</ul>
        ${!cur.t&&W>=CUR&&isMe?`<button class="btn primary rhadd" type="button" data-rhadd="1">+ ${W===CUR?"이번 주":"다음 주"} 할 일 작성하기</button>`:""}
        ${allDn?`<p class="rnote">최근 8주 기한 안에 끝낸 비율 <b>${pct(allOn/allDn)}%</b> <span>(완료 날짜가 기록된 ${allDn}건 기준)</span></p>`:`<p class="rnote">완료 날짜를 오늘부터 기록해요. 쌓이면 '기한 안에 끝낸 비율'도 보여드려요.</p>`}</div>
      <div class="rcol rgraph"><div class="rsub">최근 8주 완료율 <span>— 점선은 4주 평균</span></div>${svg}</div>
      <div class="rcol rtops"><div class="rsub">먼저 할 일 <span>— 기한이 가까운 순서</span></div>${topHtml}</div>
    </div>${planHtml(me,isMe)}</div>`;
}
// 계획 대비: 처음 정한 종료일을 지켰는지 (본인은 이유까지, 팀장·관리자는 횟수·지킴률만)
function planHtml(me,isMe){
  const W=st.week,from=keyOf(addDays(parseKey(W),-49)),mine=st.items.filter(it=>it.owner===me);
  let g=0,y=0,r=0;const why={},recent=[];
  mine.forEach(it=>{const w=it.weeks||{},ks=Object.keys(w).filter(k=>k>=from&&k<=W).sort();
    const done=ks.map(k=>w[k]).filter(e=>e&&e.status==="완료"&&e.done_at&&e.plan&&e.plan.d).pop();
    if(done){if(done.done_at<=done.plan.d)g++;else if(done.done_at<=done.due)y++;else r++}
    const seen=new Set();ks.forEach(k=>(w[k].chg||[]).forEach(c=>{if(seen.has(c.at)||!(c.d1>c.d0))return;seen.add(c.at);
      const day=isoDay(c.at);if(day>=from){const k2=c.why||"이유 안 고름";why[k2]=(why[k2]||0)+1}
      if(day>=W&&day<=keyOf(addDays(parseKey(W),6)))recent.push({it,c,task:w[k].task})}))});
  const tot=g+y+r,pct=tot?Math.round(g/tot*100):null,nw=Object.values(why).reduce((a,b)=>a+b,0);
  if(!tot&&!nw)return `<div class="rplan"><div class="rsub">계획 대비 <span>— 처음 정한 종료일을 지켰는지</span></div><p class="rnote" style="margin:0">아직 일정을 바꾼 기록이 없어요. 업무 종료일을 미루면 여기에 쌓여요.</p></div>`;
  return `<div class="rplan"><div class="rsub">계획 대비 <span>— 최근 8주 · 처음 정한 종료일 기준</span></div>
    <div class="pl3">${pct!==null?`<span class="rate">계획 지킴률 <b>${pct}%</b></span>`:""}<span class="g"><i></i>계획대로 <b>${g}</b></span><span class="y"><i></i>미뤄서 완료 <b>${y}</b></span><span class="r"><i></i>미룬 날도 넘김 <b>${r}</b></span>${nw?`<span class="n">일정 미룬 횟수 <b>${nw}</b></span>`:""}</div>
    ${recent.length?`<div class="pl-list"><div class="pl-h">이번 주에 미룬 일 ${recent.length}건</div>${recent.map(x=>{const dn=dDiff(x.c.d0,x.c.d1);return `<button type="button" class="pl-it" data-id="${esc(x.it._id)}"><b>${esc(x.task)}</b><span class="mono">${esc(shortDate(x.c.d0))} → ${esc(shortDate(x.c.d1))} <em>+${dn}일</em></span>${isMe&&x.c.why?`<span class="ph-why">${esc(x.c.why)}</span>`:""}</button>`}).join("")}</div>`:""}
    ${isMe&&nw?`<div class="pl-why"><span class="pl-h">내가 미룬 이유</span>${Object.entries(why).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<span class="ph-why">${esc(k)} <b>${v}</b></span>`).join("")}</div>`:""}
  </div>`}

/* ---------- 필요할 때만 불러오는 화면 (관리·보고서) ---------- */
const WK_PARTS={};
// 배포본은 assets/버전/ 한 폴더, 원본(src)은 js/ · css/ 폴더
const wkUrl=(n,ext)=>window.WK_BASE?window.WK_BASE+n+"."+ext:(ext==="css"?"css/":"js/")+n+"."+ext;
function wkLoad(tag,attrs){return new Promise((ok,no)=>{const el=document.createElement(tag);Object.assign(el,attrs);el.onload=()=>ok();el.onerror=()=>no(new Error("load "+(attrs.src||attrs.href)));document.head.appendChild(el)})}
function wkPart(n){return WK_PARTS[n]||(WK_PARTS[n]=Promise.all([wkLoad("link",{rel:"stylesheet",href:wkUrl(n,"css")}),wkLoad("script",{src:wkUrl(n,"js")})])
  .catch(e=>{delete WK_PARTS[n];toast("화면을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.");throw e}))}
// 로그인하고 잠시 뒤 미리 받아 두기 → 버튼을 누르면 바로 열림
function wkPreload(){setTimeout(()=>{wkPart("report").catch(()=>{});if(st.me&&st.me.is_admin)wkPart("admin").catch(()=>{})},1200)}
// 로그인 → 업무 화면: 어두운 영역이 덮고 → 로고 두근 → 열리면서 화면이 차례로 (1초 안쪽)
const WK_BEAT='<svg class="rz-btnbeat" viewBox="0 0 150 40" aria-hidden="true"><path pathLength="1" d="M4 22 H44 L54 6 L68 36 L80 14 L88 22 H146"></path></svg>';
function wkEnter(){
  const auth=$("authScreen"),hero=auth.querySelector(".ahero"),real=auth.querySelector(".rz-wm");
  const items=()=>{const top=document.querySelector("header.top"),list=[];if(top&&!top.hidden)list.push(top);
    document.querySelectorAll("main.wrap > *").forEach(e=>{if(e.hidden||!e.offsetParent)return;
      if(e.tagName==="SECTION")[...e.children].forEach(c=>{if(!c.hidden&&c.offsetParent)list.push(c)});else list.push(e)});
    return list.slice(0,14)};
  if(!hero||!real||!document.body.animate||matchMedia("(prefers-reduced-motion: reduce)").matches){auth.hidden=true;return Promise.resolve()}
  return new Promise(done0=>{const done=()=>{wkLock(false);done0()};wkLock(true);
    const h=hero.getBoundingClientRect(),r=real.getBoundingClientRect(),W=document.documentElement.clientWidth||innerWidth,H=document.documentElement.clientHeight||innerHeight;
    const ov=document.createElement("div");ov.className="rze";ov.setAttribute("aria-hidden","true");
    ov.innerHTML=`<b class="rzi-bg"></b><div class="rz-wm">${real.innerHTML}<i></i></div>`;
    document.body.appendChild(ov);
    const wm=ov.querySelector(".rz-wm"),bg=ov.querySelector(".rzi-bg");wm.style.fontSize=getComputedStyle(real).fontSize;wm.style.left=r.left+"px";wm.style.top=r.top+"px";
    const ring=wm.querySelector("i"),c1=wm.querySelector("svg circle"),wr=wm.getBoundingClientRect(),cr=c1.getBoundingClientRect();
    ring.style.left=(cr.left+cr.width/2-wr.left)+"px";ring.style.top=(cr.top+cr.height/2-wr.top)+"px";
    const io="cubic-bezier(.65,0,.35,1)",out="cubic-bezier(.22,1,.36,1)";
    bg.animate([{transform:`translate(${h.left}px,${h.top}px) scale(${Math.min(1,h.width/W)},${Math.min(1,h.height/H)})`},{transform:"none"}],{duration:420,easing:io,fill:"both"});
    real.style.visibility="hidden";
    wm.animate([{translate:"0 0"},{translate:`${(W-r.width)/2-r.left}px ${(H-r.height)/2-r.top}px`}],{duration:460,easing:io,fill:"forwards"});
    wm.animate([{scale:1},{scale:1.08,offset:.3},{scale:.99,offset:.65},{scale:1}],{duration:380,delay:430,easing:"ease-out"});
    ring.animate([{opacity:.6,transform:"scale(1)"},{opacity:0,transform:"scale(12)"}],{duration:700,delay:440,easing:out,fill:"both"});
    setTimeout(()=>{
      auth.hidden=true;real.style.visibility="";wkLock(false);
      ov.animate([{opacity:1},{opacity:0}],{duration:320,easing:"ease",fill:"forwards"}).onfinish=()=>{ov.remove();done()};
      items().forEach((e,i)=>e.animate([{opacity:0,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:420,delay:80+i*40,easing:out,fill:"backwards"}));
    },660);
  });
}
// 시작 가림막 걷기 (fade=true 면 부드럽게)
const wkLock=on=>document.documentElement.classList.toggle("wk-lock",!!on);
// 펄스가 매번 한 번은 그려지게: 화면을 연 뒤 1초 전에는 걷지 않고 기다림 (로그인 인트로로 넘길 때는 바로)
const WK_BOOT_MIN=1000;
function wkBootDone(fade,keepLock){if(!keepLock)wkLock(false);const b=$("wkBoot");if(!b||b.dataset.off)return;
  const qk=document.documentElement.classList.contains("wk-quick"),w=fade&&!qk?WK_BOOT_MIN-performance.now():0;if(w>0){if(!b.dataset.wait){b.dataset.wait="1";setTimeout(()=>{delete b.dataset.wait;wkBootDone(true,true)},w)}return}
  b.dataset.off="1";
  if(fade&&b.animate)b.animate([{opacity:1},{opacity:0}],{duration:qk?200:320,easing:"ease",fill:"forwards"}).onfinish=()=>b.remove();else b.remove()}
// 첫 화면 인트로: 점이 두근두근 → 심박 선 → rhy:se → 제자리로 (앱을 열 때 로그인 화면이면 한 번)
function wkIntro(){
  const real=document.querySelector("#authScreen .rz-wm");
  if(!real||!document.body.animate||matchMedia("(prefers-reduced-motion: reduce)").matches){wkBootDone(true);return}
  const q=s=>document.querySelector("#authScreen "+s);
  const kb=q(".rz-kb"),tg=q(".rz-tg"),br=q(".abrand"),wk=q(".rz-week"),side=q(".aside");
  const fx=[br,kb,tg,wk,side].filter(Boolean);
  const E={io:"cubic-bezier(.65,0,.35,1)",out:"cubic-bezier(.22,1,.36,1)"};
  let ov=null,timer=0,ended=false;
  real.style.visibility="hidden";fx.forEach(e=>e.style.opacity=0);wkLock(true);
  const go=()=>{
    ov=document.createElement("div");ov.className="rzi";ov.setAttribute("aria-hidden","true");
    ov.innerHTML=`<b class="rzi-bg"></b><div class="rz-wm">${real.innerHTML}<i></i><i></i><i></i></div><div class="rzi-skip">TAP TO SKIP</div>`;
    document.body.appendChild(ov);wkBootDone(false,true);
    const wm=ov.querySelector(".rz-wm");wm.style.fontSize=getComputedStyle(real).fontSize;
    const [rhy,se]=wm.querySelectorAll("span"),svg=wm.querySelector("svg"),[c1,c2]=svg.querySelectorAll("circle"),path=svg.querySelector("path"),rings=[...wm.querySelectorAll("i")];
    path.setAttribute("pathLength","1");path.style.strokeDasharray="1";path.style.strokeDashoffset="1";
    [c1,c2].forEach(c=>{c.style.transformBox="fill-box";c.style.transformOrigin="center"});
    c2.style.opacity=0;rhy.style.opacity=0;se.style.opacity=0;
    const wr=wm.getBoundingClientRect(),cr=c1.getBoundingClientRect(),cx=cr.left+cr.width/2;
    rings.forEach(r=>{r.style.left=(cx-wr.left)+"px";r.style.top=(cr.top+cr.height/2-wr.top)+"px"});
    const shift=innerWidth/2-cx;
    const A=(el,kf,o)=>el.animate(kf,{fill:"both",...o});
    A(wm,[{transform:`translateX(${shift}px)`},{transform:"translateX(0)"}],{duration:640,delay:1480,easing:E.io});
    A(c1,[{transform:"scale(0)"},{transform:"scale(1)"}],{duration:260,easing:E.out});
    [380,1000].forEach((t,i)=>{
      A(c1,[{transform:"scale(1)"},{transform:"scale(1.7)",offset:.18},{transform:"scale(1)",offset:.42},{transform:"scale(1.4)",offset:.6},{transform:"scale(1)"}],{duration:560,delay:t,easing:"ease-out",fill:"none"});
      A(rings[i],[{opacity:.7,transform:"scale(.6)"},{opacity:0,transform:"scale(4)"}],{duration:900,delay:t+60,easing:E.out});
    });
    A(path,[{strokeDashoffset:1},{strokeDashoffset:0}],{duration:620,delay:1500,easing:E.io});
    A(c2,[{opacity:0,transform:"scale(0)"},{opacity:1,transform:"scale(1.5)",offset:.6},{opacity:1,transform:"scale(1)"}],{duration:320,delay:2060,easing:E.out});
    A(rhy,[{opacity:0,transform:"translateX(.35em)",filter:"blur(6px)"},{opacity:1,transform:"none",filter:"blur(0)"}],{duration:520,delay:2120,easing:E.out});
    A(se,[{opacity:0,transform:"translateX(-.35em)",filter:"blur(6px)"},{opacity:1,transform:"none",filter:"blur(0)"}],{duration:520,delay:2180,easing:E.out});
    A(rings[2],[{opacity:.6,transform:"scale(1)"},{opacity:0,transform:"scale(14)"}],{duration:1100,delay:2700,easing:E.out});
    A(wm,[{scale:1},{scale:1.07,offset:.25},{scale:.99,offset:.6},{scale:1}],{duration:560,delay:2700,easing:"ease-out",fill:"none"});
    timer=setTimeout(land,3350);
    ov.addEventListener("click",skip,{once:true});
  };
  function land(){
    // 한 번에 갈라지기: 어두운 막이 왼쪽(휴대폰은 위쪽) 영역으로 줄어드는 동시에 오른쪽 로그인 칸이 들어옴
    const wm=ov.querySelector(".rz-wm"),bg=ov.querySelector(".rzi-bg"),a=wm.getBoundingClientRect(),b=real.getBoundingClientRect(),hero=q(".ahero"),h=hero?hero.getBoundingClientRect():null,W=ov.clientWidth||innerWidth,H=ov.clientHeight||innerHeight;
    wm.animate([{translate:"0 0"},{translate:`${b.left-a.left}px ${b.top-a.top}px`}],{duration:700,easing:E.io,fill:"forwards"});
    // 어두운 막은 transform 으로만 줄임 (화면 전체를 다시 그리지 않아 끊기지 않음)
    if(h)bg.animate([{transform:"none"},{transform:`translate(${h.left}px,${h.top}px) scale(${Math.min(1,h.width/W)},${Math.min(1,h.height/H)})`}],{duration:620,delay:80,easing:E.io,fill:"forwards"});
    // 막이 왼쪽 영역에 딱 맞춰지면 치움 (같은 색이라 눈에 안 보임) → 그 아래 글자들이 보이기 시작
    bg.animate([{opacity:1},{opacity:0}],{duration:1,delay:h?720:300,fill:"forwards"});
    ov.lastElementChild.remove();
    const side=q(".aside"),mob=h&&h.bottom<H*0.7&&h.right>=W-2;
    setTimeout(()=>wkLock(false),mob?120:240);   // 오른쪽 로그인 칸이 들어올 때 스크롤바 자리도 밝게
    fx.forEach(e=>{let an;
      if(e===side)an=e.animate([{opacity:0,transform:mob?"translateY(18px)":"translateX(18px)"},{opacity:1,transform:"none"}],{duration:560,delay:220,easing:E.out,fill:"forwards"});
      else if(e===kb)an=e.animate([{opacity:1,clipPath:"inset(-10% 100% -10% 0)",transform:"translateX(-12px)"},{opacity:1,clipPath:"inset(-10% 0 -10% 0)",transform:"none"}],{duration:560,delay:760,easing:"cubic-bezier(.77,0,.18,1)",fill:"forwards"});
      else if(e===tg||e===br)an=e.animate([{opacity:0},{opacity:1}],{duration:380,delay:1120,easing:"ease-out",fill:"forwards"});
      else{if(e===wk)setTimeout(()=>{e.innerHTML=e.innerHTML},860);an=e.animate([{opacity:0,transform:"translateY(10px)"},{opacity:1,transform:"none"}],{duration:520,delay:900,easing:E.out,fill:"forwards"})}
      an.onfinish=()=>{e.style.opacity="";an.cancel()};
    });
    timer=setTimeout(end,1650);
  }
  function skip(){clearTimeout(timer);fx.forEach(e=>{e.getAnimations().forEach(x=>x.cancel());e.style.opacity=""});ov.animate([{opacity:1},{opacity:0}],{duration:240,fill:"forwards"}).onfinish=end}
  function end(){wkBootDone(true);wkLock(false);if(ended)return;ended=true;clearTimeout(timer);real.style.visibility="";fx.forEach(e=>{e.getAnimations().forEach(x=>x.cancel());e.style.opacity=""});if(ov)ov.remove();ov=null}
  (document.fonts?Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,800))]):Promise.resolve()).then(()=>{if($("authScreen").hidden){end();return}go()});
  setTimeout(()=>{if(!ended&&!ov)end()},2500);
}
/* ---------- 업데이트 기록: 버전을 누르면 보임 (v3.7.0) ---------- */
const WK_LOG=[["4.0.0", "2026-11-21", ["정리 버전: 겉모습은 그대로, 속을 정리해서 더 가볍고 튼튼해졌어요", "📐 사업관리 화면은 처음 열 때만 받아요 (주간 업무가 조금 더 빨리 열려요)"]],
  ["3.34.0", "2026-11-21", ["🧪 🖥 새 화면 (시험판): PC에서 왼쪽 메뉴가 있는 새 모양을 먼저 써 봐요 (언제든 예전 화면으로)", "📝 회의 참석 요청을 🏢 조직도에서 골라요 (조직장 · 팀 전체를 한 번에)", "📝 회의록 목록이 제목 · 날짜 · 시간 · 작성자 · 참석 인원으로 정리됐어요", "관리: ⚙ 관리 › 📊 사용 현황에서 기능을 몇 %가 쓰는지 봐요 (이름 없이)"]],
  ["3.33.0", "2026-11-19", ["🤝 📐 사업관리를 다른 팀과 함께 써요: 참여 팀을 제안하고, 참여 팀장이 수락하면 함께해요", "🤝 Co-work 탭에서 받은 제안 · 함께하는 사업 · 협의 내용을 봐요", "참여 팀원은 맡은 대공정 아래에 내 업무를 넣고, 내 줄만 고쳐요", "연구소장도 사업을 만들어요. 사업관리는 모든 팀이 써요", "📖 사업관리 사용법을 새로 정리했어요"]],
  ["3.32.0", "2026-11-16", ["🧪 실험실: 다듬는 중인 기능을 나만 켜서 먼저 써 봐요 (📅 한 주 돌아보기 · 👏 박수 · 🌿 이번 주의 글)", "🧩 기능 더하기를 '나에게만 · 우리 팀'으로 나눴어요", "이번 주에 완료하면, 지난주에 이어 온 같은 일도 완료로 바뀌어요"]],
  ["3.31.0", "2026-11-15", ["🔒 대표 · 임원은 아래 조직을 보고, 내 업무 · 명함은 고른 사람에게만 공유해요", "📅 달력: 완료한 일은 취소선으로, 늦게 끝낸 일은 끝낸 날에 보여요"]],
  ["3.30.0", "2026-11-14", ["📇 명함: 휴대폰으로 찍으면 내용을 읽어 저장하고, 회사 · 받은 사람 · 행사별로 모아 봐요 (기능 더하기에서 켬)", "PC에서는 표로 정렬하고 엑셀로 받아요"]],
  ["3.29.0", "2026-11-14", ["📐 → rhy:se 보내기가 사업관리 일정 그대로 주마다 들어가요", "💬 의견 보내기에 누구나 답글을 이어 달아요", "내 업무의 사업 · 고객사 이름을 한 번에 바꿔요", "화면 버전이 네 자리로 보여요"]],
  ["3.28.0", "2026-11-10", ["📝 회의록: 회의 일정을 잡고, 회의록을 쓰고, 회의에서 나온 일을 내 업무로 가져와요", "업무 창에서 이번 주 · 다음 주 칸을 따로 비울 수 있어요", "📖 사용법을 장별로 정리하고 🔍 찾기 · 🗺 전체 지도를 넣었어요"]],
  ["3.27.0", "2026-11-10", ["📝 팀 회의록을 시작했어요", "찾기 칸에서 한글이 끊기던 것을 고쳤어요"]],
  ["3.26.0", "2026-11-09", ["📖 사용법을 최신으로 고치고 📐 사업관리 매뉴얼을 따로 만들었어요", "이름 칩 순서가 바뀌지 않게 고정했어요"]],
  ["3.25.0", "2026-11-09", ["🌿 이번 주의 글: 한 주를 여는 글귀를 업무 화면 위에 보여 줘요 (켜서 씀)"]],
  ["3.24.0", "2026-11-09", ["🏢 조직도를 모든 직원이 봐요 (그림 · 목록, 이름 · 팀 · 메일로 찾기)", "📱 휴대폰 캘린더를 옆으로 밀어 달 · 주를 넘겨요", "화면을 열 때 rhy:se 심박 선이 그려져요"]],
  ["3.23.0", "2026-11-09", ["📐 사업 삭제는 상급자 · 대표가 해요. 팀장 · 책임자는 사유와 함께 삭제를 요청해요", "지운 사업은 90일 동안 되살릴 수 있어요", "👔 대표 의견을 남길 수 있어요"]],
  ["3.22.0", "2026-11-08", ["📐 사업관리를 팀이 함께 써요: 공정 · 일정 · 담당을 누구나 바로 고쳐요", "주차별 계획 · 실적, 간트, 🕘 바뀐 기록, 📣 사업 공지, ✋ 사업 추가 요청"]],
  ["3.21.0", "2026-11-05", ["📐 사업관리를 시작했어요 (따로 열리는 화면, 필요한 일정만 rhy:se로)", "📱 휴대폰 화면을 새로 만들었어요: 캘린더 · 점검 · 업무추가 · 알림 · 나"]],
  ["3.20.0", "2026-11-05", ["🔀 겸직: 두 팀 일을 계정 하나로 쓰고, 일마다 어느 팀 일인지 골라요"]],
  ["3.19.0", "2026-11-04", ["📌 팀장이 팀 보고를 확정하면 그대로 보관되고, 팀원 모두 확정 보고를 봐요", "↺ 지난주 보고를 이어받아요"]],
  ["3.18.0", "2026-11-04", ["🔔 알림 하나에 Co-work · 공지 · 답변 · 대기 알림이 모여요", "💬 의견 보내기 · 💾 내 일정 내려받기가 생겼어요"]],
  ["3.17.0", "2026-11-04", ["🤝 Co-work: 내 계획을 다른 사람(다른 팀도)과 함께 보고 코멘트를 남겨요", "📱 휴대폰 아래 메뉴로 자주 쓰는 단추를 모았어요"]],
  ["3.16.0", "2026-11-04", ["📌 내 계획을 다른 사람에게 참고로 알려요", "👥 팀장이 팀원끼리 서로의 업무를 볼지 정해요"]],
  ["3.15.0", "2026-11-02", ["비밀번호를 잊으면 로그인 화면에서 초기화를 요청해요", "팀장은 우리 팀에 새 팀원을 바로 넣어요"]],
  ["3.14.0", "2026-11-02", ["📖 사용법과 캡처를 최신 화면으로 고쳤어요", "📦 대기 종류를 바로 새로 만들어요"]],
  ["3.13.0", "2026-11-02", ["🧩 기능 더하기: 필요한 기능을 내가 골라 켜요", "📦 입고·회신 대기: 밖에서 올 것을 예정일과 함께 챙겨요", "한 기능에 문제가 생겨도 업무 쓰기 · 보고서는 그대로 써요"]],
  ["3.12.0", "2026-11-02", ["↺ 지난 업무에서 고객사 · 사업 · 품목을 가져와 새 업무를 써요"]],
  ["3.11.0", "2026-11-02", ["본부장 · 대표이사는 아래 팀의 업무 · 보고서를 볼 수 있어요 (보기 전용)"]],
  ["3.10.0", "2026-11-02", ["📖 사용법이 생겼어요 (내정보 ▾ · 로그인 화면)"]],
  ["3.9.0", "2026-11-02", ["일정을 미루면 이유를 남기고, 점검에서 계획 지킴률을 봐요"]],
  ["3.8.0", "2026-11-02", ["달력 하나에서 시작일 → 종료일을 골라요"]],
  ["3.7.0", "2026-11-02", ["버전을 누르면 이 업데이트 기록이 보여요"]],
  ["3.6.0", "2026-11-02", ["창 · 메뉴가 부드럽게 열리고 닫혀요", "관리: 조직도 · 사람 · 팀 설정이 서로 이어져요"]],
  ["3.5.0", "2026-11-01", ["📌 중요한 공지를 맨 위에 고정해요", "rhy:se 인트로와 함께 열리고, 더 빨리 열려요"]],
  ["3.2.0", "2026-11-01", ["💚 점검 → 내 리듬: 이번 주 상태와 최근 8주 흐름", "팀장은 팀원 리듬을 봐요"]],
  ["3.0.0", "2026-11-01", ["회사 설정과 🏢 조직도가 생겼어요"]],
  ["2.19", "2026-11-01", ["앱 이름이 rhy:se · Weekly Plan 이 됐어요", "새 로그인 화면 — '당신의 처음 10분 · 마지막 10분'"]],
  ["2.12", "2026-10-31", ["📝 주간 보고서와 📥 PPT 내보내기", "☰ 목록 보기, 끌어서 내 순서 정하기"]],
  ["2.4", "2026-10-30", ["🗑 휴지통: 지운 업무 되살리기", "팀 관리, 여러 명 한꺼번에 등록"]],
  ["2.0", "2026-10-30", ["🔐 로그인 버전 시작: 회사 메일 + 숫자 비밀번호", "팀별 화면 · 휴대폰과 PC에 앱으로 설치"]],
  ["1.2", "2026-10-26", ["▦ 캘린더 보기 · 📢 공지사항 · 회사 로고"]],
  ["1.0", "2026-10-22", ["🌱 처음 시작: 이번 주 할 일 · 다음 주 계획 표"]]];
function openVer(){
  const g=v=>+v.split(".")[0],era={3:"회사 단위로",2:"로그인 · 여러 팀",1:"주간업무 표"};let last=0;
  // 네 자리 번호(3.19.0.2)는 앞 세 자리(3.19.0)로 묶어서 보여 줌 — 팀원에게는 공지 단위로만 보이게 (2026-11-04 규칙)
  const G=[];WK_LOG.forEach(([v,d,items])=>{const k=v.split(".").slice(0,3).join("."),x=G.find(y=>y[0]===k);if(x)x[2]=x[2].concat(items);else G.push([k,d,items.slice()])});
  $("verBody").innerHTML=G.map(([v,d,items])=>{const head=g(v)!==last?(last=g(v),`<div class="vera">v${last} · ${era[last]||""}</div>`):"";
    return head+`<div class="vere${v===VGRP?" now":""}"><div class="verh"><b>v${esc(v)}</b><span>${esc(d.slice(5).replace("-","."))}</span>${v===VGRP?'<i>지금 버전</i>':""}</div><ul>${items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`}).join("");
  $("verNow").textContent=`2026.10.22 시작 · 지금 v${VSHOW}`;
  $("verScrim").hidden=false;$("verModal").hidden=false;$("verModal").scrollTop=0;setTimeout(()=>$("verOk").focus({preventScroll:true}),30)}
function closeVer(){$("verModal").hidden=true;$("verScrim").hidden=true}
["bVer","aVer"].forEach(id=>{const e=$(id);if(!e)return;e.setAttribute("role","button");e.tabIndex=0;e.title="업데이트 기록 보기";e.classList.add("verbtn");
  e.addEventListener("click",ev=>{ev.stopPropagation();openVer()});e.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();openVer()}})});
$("verClose").onclick=closeVer;$("verOk").onclick=closeVer;$("verScrim").onclick=closeVer;
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("verModal").hidden){e.stopImmediatePropagation();closeVer()}},true);
$("localNote").hidden=CONFIGURED;
if($("bVer"))$("bVer").textContent="v"+VSHOW;   // 저장된 로그인으로 바로 열려도 버전 표시
// 시작은 모든 스크립트(기능 파일 포함)를 읽은 뒤에
async function wkStart(){
  const miss=Object.keys(WK_FEAT_NAMES).filter(k=>!WK_FEATS[k]);if(miss.length)miss.forEach(k=>wkFeatErr(k,new Error("기능 파일을 읽지 못함")));
  try{applyCompany(await api.company())}catch(_){applyCompany(null)}
  try{const email=await api.sessionEmail();if(email){await afterLogin(email);return}}catch(_){}
  showLogin("");wkIntro();
  if(location.hash==="#guide")setTimeout(()=>wkGuide(),400);
  try{$("liSetup").hidden=!(await api.setupNeeded())}catch(_){}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",wkStart);else setTimeout(wkStart,0);
setTimeout(()=>wkBootDone(true),10000);   // 무슨 일이 있어도 10초 뒤엔 가림막을 걷음
