/* ============================================================
   🔔 푸시 알림 (v4.14.0, 12/26 사용자 결정 · SQL 53-push · 서버 함수 wk-push)
   · PC · 휴대폰 알림창에 rhy:se 알림을 띄움. 기기마다 받을 종류를 고름 — 처음엔 모든 종류 받기
   · 이 설정은 '밖에 띄울지'만 정함. 앱 안 🔔 알림 창에는 늘 그대로 올라감
   · 보내기 = 일이 생기는 곳에서 wkPush(받는 사람, 종류, 제목, 내용, go) 한 줄 — 서버가 기기 · 끈 종류를 보고 걸러 보냄
   · 누르면 go 로 그 화면을 엶: alerts · appr:문서 · proj:사업 · meet:회의 · its:이슈 · sales:사업 · files:자료 · notice
   ============================================================ */
const PU={subs:null,cur:null,key:null,ready:false,busy:false,err:"",edit:null,saveT:{}};
// 종류: [키, 아이콘, 이름, 묶음(todo 해야 할 것 · know 알아 둘 것), 보일 조건]
const PU_KINDS=[
  ["appr_turn","✍","결재 차례","todo",()=>puHas("apprBtn")],
  ["appr_back","↩","결재 반려 · 돌려받음","todo",()=>puHas("apprBtn")],
  ["meet","📅","회의 초대 · 💬 채팅 회의 초대 · 회의록 완성","todo",()=>true],
  ["cowork","🤝","Co-work 요청","todo",()=>true],
  ["its","🧾","ITS Action 받음","todo",()=>puHas("itsBtn")],
  ["proj_req","📐","사업 추가 · 삭제 요청 · 함께하는 팀 제안","todo",()=>puHas("projBtn")],
  ["acct","🧾","경영지원팀으로 온 경비 · 전표 담당 배정","todo",()=>typeof XA!=="undefined"&&XA.me&&(XA.me.acct||XA.me.ceo)],
  ["appr_done","✅","내가 올린 결재 완료","know",()=>puHas("apprBtn")],
  ["cmt","💬","코멘트 · 채팅 회의에서 나를 @언급","know",()=>true],
  ["notice","📢","전체 공지","know",()=>true],
  ["files","📁","회사 자료실 새 자료","know",()=>puHas("filesBtn")],
  ["sales_cmt","📈","S&M 경과 기록 코멘트","know",()=>puHas("salesBtn")],
];
function puHas(id){const b=$(id);return !!b&&!b.hidden}
function puMe(){return String(st.me&&st.me.email||"").toLowerCase()}
function puDemo(){return !!api.pushDemo}
function puIOS(){return /iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)}
function puStandalone(){return (window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true}
function puSupported(){return "serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window&&location.protocol==="https:"}
function puLabel(){const u=navigator.userAgent;
  if(/iPhone/.test(u))return "내 아이폰";if(/iPad/.test(u)||(puIOS()&&!/iPhone/.test(u)))return "내 아이패드";if(/Android/.test(u))return /Mobile/.test(u)?"내 휴대폰":"내 태블릿";
  const os=/Windows/.test(u)?"Windows":/Mac OS X|Macintosh/.test(u)?"Mac":/Linux/.test(u)?"Linux":"PC";
  const br=/Edg\//.test(u)?"Edge":/Whale\//.test(u)?"웨일":/Chrome\//.test(u)?"Chrome":/Firefox\//.test(u)?"Firefox":/Safari\//.test(u)?"Safari":"";
  return os+(br?" · "+br:"")}
function puUnb64(s){s=String(s).replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";const b=atob(s),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o}
function puSameKey(a,b){if(!a||!b)return false;const x=new Uint8Array(a);if(x.length!==b.length)return false;for(let i=0;i<x.length;i++)if(x[i]!==b[i])return false;return true}

// ---- 보내기 (다른 기능 파일이 F("wkPush", …) 로 부름) ----
// to: 메일 하나 · 메일 배열 · "all" / opt: {teams: 팀 id 배열, leaders: true 면 그 팀 팀장만, tag}
function wkPush(to,kind,title,body,go,opt){try{
    if(!st.me||!kind||!title)return;const o=opt||{};let T=to==="all"?"all":[].concat(to||[]).map(e=>String(e||"").toLowerCase().trim()).filter(Boolean);
    if(T!=="all"){T=[...new Set(T)].filter(e=>e!==puMe());if(!T.length&&!(o.teams&&o.teams.length))return}
    api.pushSend({to:T,teams:o.teams||undefined,leaders:o.leaders||undefined,kind,title:String(title).slice(0,80),body:String(body||"").slice(0,240),go:go||"alerts",tag:o.tag||undefined}).catch(()=>{});
  }catch(_){}}

// ---- 이 기기 ----
async function puCurSub(){if(puDemo())return PU.demoCur||null;if(!puSupported())return null;try{const reg=await navigator.serviceWorker.getRegistration();return reg?await reg.pushManager.getSubscription():null}catch(_){return null}}
async function puEnable(){if(PU.busy)return;PU.busy=true;PU.err="";puRender();
  try{
    if(puDemo()){const id=await api.pushSubSave("https://demo/this-"+Date.now(),"x","y","이 기기 (미리보기)","미리보기");PU.demoCur={endpoint:(await api.pushSubs()).find(s=>s.id===id).endpoint};toast("🔔 (미리보기) 이 기기를 등록했어요");return}
    if(!puSupported()){PU.err=puIOS()&&!puStandalone()?"ios":"nosupport";return}
    const perm=await Notification.requestPermission();if(perm!=="granted"){PU.err="denied";return}
    const key=PU.key||(PU.key=await api.pushKey());if(!key){PU.err="noserver";return}
    const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();const k=puUnb64(key);
    if(sub&&!puSameKey(sub.options&&sub.options.applicationServerKey,k)){try{await sub.unsubscribe()}catch(_){}sub=null}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});
    const j=sub.toJSON();await api.pushSubSave(j.endpoint,j.keys.p256dh,j.keys.auth,puLabel(),navigator.userAgent.slice(0,300));
    toast("🔔 이 기기에서 알림을 받아요. [시험 알림]으로 확인해 보세요");
  }catch(e){PU.err=String(e&&e.message||e).slice(0,120)||"fail"}
  finally{PU.busy=false;await puLoad()}}
async function puLoad(){try{PU.subs=await api.pushSubs()}catch(e){PU.subs=null;PU.err=errText(e)}
  const c=await puCurSub();PU.cur=c&&c.endpoint||null;
  // 이 기기가 등록돼 있으면 열쇠 · 주인을 새로 맞춤(다른 사람이 같은 PC 로 로그인했거나 열쇠가 바뀐 경우)
  if(!puDemo()&&c&&PU.subs&&!PU.subs.some(s=>s.endpoint===c.endpoint)&&Notification.permission==="granted"&&!PU.synced){PU.synced=1;try{const j=c.toJSON();await api.pushSubSave(j.endpoint,j.keys.p256dh,j.keys.auth,puLabel(),navigator.userAgent.slice(0,300));PU.subs=await api.pushSubs()}catch(_){}}
  PU.ready=true;puRender()}

// ---- 설정 창 ----
function puOpen(){const um=$("userMenu");if(um)um.hidden=true;let m=$("puModal");
  if(!m){m=document.createElement("div");m.id="puModal";m.className="modal pum";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");m.setAttribute("aria-labelledby","puTitle");m.hidden=true;document.body.appendChild(m);
    m.addEventListener("click",puClick);m.addEventListener("change",puChange);m.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("[data-pulabel]")){e.preventDefault();e.target.blur()}});m.addEventListener("focusout",e=>{if(e.target.matches("[data-pulabel]"))puLabelSave(e.target)})}
  PU.ready=false;PU.err="";puRender();$("mscrim").hidden=false;m.hidden=false;puLoad()}
function puClose(){const m=$("puModal");if(m)m.hidden=true;wkScrimSync()}
function puKinds(){return PU_KINDS.filter(k=>{try{return k[4]()}catch(_){return false}})}
function puDevHead(s){const me=PU.cur&&s.endpoint===PU.cur;
  return `<th class="pu-dev${s.paused?" off":""}"><div class="pu-dn">${PU.edit===s.id?`<input class="pu-lab" data-pulabel="${esc(s.id)}" value="${esc(s.label||"")}" maxlength="40" aria-label="기기 이름">`:`<b title="${esc(s.ua||"")}">${esc(s.label||"이름 없는 기기")}</b><button type="button" class="pu-ic" data-pu="ren" data-id="${esc(s.id)}" title="이름 바꾸기" aria-label="이름 바꾸기">✎</button>`}</div>
    ${me?'<em class="pu-me">이 기기</em>':`<em class="pu-ua">${esc(String(s.ua||"").replace(/^Mozilla\/[^ ]+ /,"").slice(0,24))}</em>`}
    <label class="pu-pause" title="이 기기 알림 전체 켜고 끄기"><span class="switch sm"><input type="checkbox" data-pupause="${esc(s.id)}"${s.paused?"":" checked"}><i></i></span><span>${s.paused?"쉬는 중":"받는 중"}</span></label>
    <div class="pu-dact"><button type="button" class="pu-ln" data-pu="test" data-id="${esc(s.id)}">시험</button><button type="button" class="pu-ln" data-pu="all" data-id="${esc(s.id)}">모두 켜기</button><button type="button" class="pu-ln danger" data-pu="del" data-id="${esc(s.id)}" title="이 기기 지우기">지우기</button></div></th>`}
function puThisHtml(){
  const reg=PU.cur&&PU.subs&&PU.subs.some(s=>s.endpoint===PU.cur);
  const errs={ios:"아이폰 · 아이패드는 <b>홈 화면에 rhy:se 를 추가</b>한 뒤, 그 앱에서 켤 수 있어요. (iOS 16.4 이상)",nosupport:"이 브라우저는 알림을 받을 수 없어요. Chrome · Edge · 휴대폰의 홈 화면 앱에서 켜 주세요.",
    denied:"브라우저에서 rhy:se 알림이 <b>차단</b>돼 있어요. 주소창 왼쪽 자물쇠(🔒) › 알림 › 허용으로 바꾼 뒤 다시 눌러 주세요.",noserver:"알림 서버가 아직 준비되지 않았어요. 운영 관리자에게 알려 주세요.",fail:"등록하지 못했어요. 잠시 뒤 다시 해 주세요."};
  const er=PU.err?`<p class="pu-err">${errs[PU.err]||esc(PU.err)}</p>`:"";
  if(reg)return `<div class="pu-this ok"><span class="pu-dot"></span><div><b>이 기기에서 받는 중</b><small>아래 표에서 이 기기 칸을 고르면 돼요.</small></div><span class="spacer"></span><button type="button" class="btn sm" data-pu="test" data-id="${esc(PU.subs.find(s=>s.endpoint===PU.cur).id)}">🔔 시험 알림</button><button type="button" class="btn sm ghost" data-pu="local" title="서버를 거치지 않고 이 기기에서 바로 알림을 띄워 봐요 — 이것도 안 보이면 기기 · 브라우저 알림 설정 문제예요">이 기기에서 바로 띄워 보기</button></div>${er}`;
  const ios=!puDemo()&&puIOS()&&!puStandalone();
  return `<div class="pu-this"><span class="pu-dot no"></span><div><b>이 기기는 아직 받지 않아요</b><small>${ios?"아이폰은 홈 화면에 추가한 rhy:se 앱에서만 켤 수 있어요.":"한 번 '허용'을 누르면 이 기기 알림창에 rhy:se 알림이 떠요."}</small></div><span class="spacer"></span>
    ${ios?`<button type="button" class="btn sm" data-pu="install">📲 홈 화면에 추가하는 법</button>`:`<button type="button" class="btn sm primary" data-pu="on"${PU.busy?" disabled":""}>${PU.busy?"등록하는 중…":"이 기기에서 받기"}</button>`}</div>${er}`}
// 알림이 안 뜰 때 (12/30 사용자: 서버는 보냈는데 Windows 알림 설정 때문에 안 떴음 — 다른 직원도 겪을 수 있어서)
function puOS(){const u=navigator.userAgent||"";return /iPhone|iPad|iPod/.test(u)?"ios":/Android/.test(u)?"and":/Mac OS X/.test(u)?"mac":/Windows/.test(u)?"win":"etc"}
function puHelpHtml(){const os=puOS(),O=[
  ["win","Windows PC",["<b>Win + N</b> 으로 알림 센터를 열어 rhy:se 알림이 쌓여 있는지 봐요. 쌓여 있으면 배너만 꺼진 거예요.","설정 › 시스템 › 알림 › <b>Google Chrome</b>(Edge 를 쓰면 Microsoft Edge) 켜기 · <b>알림 배너 표시</b> 체크. rhy:se 를 앱으로 설치했다면 목록의 <b>rhy:se</b> 도 켜기.","설정 › 시스템 › 알림 맨 위 <b>방해 금지</b> 끄기 · <b>집중</b> 세션이 켜져 있지 않은지 확인."]],
  ["mac","Mac",["시스템 설정 › 알림 › <b>Google Chrome</b>(또는 rhy:se 앱) › 알림 허용 · 알림 스타일 <b>배너</b> 또는 <b>알림</b>.","제어 센터의 <b>집중 모드</b>(방해 금지)가 꺼져 있는지 확인."]],
  ["ios","아이폰",["Safari 탭이 아니라 <b>홈 화면에 추가한 rhy:se 앱</b>에서 [이 기기에서 받기]를 눌러야 해요.","설정 › 알림 › <b>rhy:se</b> › 알림 허용 · 잠금 화면 · 배너 켜기.","<b>집중 모드</b>(방해 금지 · 수면)가 켜져 있으면 rhy:se 를 허용 앱에 넣거나 끄기."]],
  ["and","안드로이드",["설정 › 애플리케이션 › <b>Chrome</b>(또는 rhy:se 앱) › 알림 허용.","<b>방해 금지</b> 모드와 절전 모드에서 Chrome 이 제한되지 않았는지 확인."]],
  ["web","브라우저 (모든 기기)",["주소창 왼쪽 아이콘 › 사이트 설정 › <b>알림: 허용</b>.","Chrome · Edge 를 완전히 끄면 PC 에서는 받지 못해요(창은 닫아도 백그라운드는 켜 두기)."]]];
  const L=O.filter(x=>x[0]===os||x[0]==="web").concat(O.filter(x=>x[0]!==os&&x[0]!=="web"));
  return `<details class="pu-help"${PU.help?" open":""} data-puhelp><summary>알림이 안 뜨나요? 확인할 것</summary>
    <ol class="pu-steps"><li>위의 <b>[🔔 시험 알림]</b> 을 눌러요. '전달 성공'이면 서버는 정상이고, 기기 설정만 보면 돼요.</li>
      <li><b>[이 기기에서 바로 띄워 보기]</b> 도 안 보이면 아래 기기 설정 문제예요.</li>
      <li>내가 한 일(내가 쓴 코멘트 · 내가 올린 결재 등)은 <b>나에게는 푸시가 가지 않아요</b>. 상대에게만 가요.</li></ol>
    ${L.map(([k,t,a])=>`<div class="pu-os${k===os?" me":""}"><b>${t}${k===os?" <small>· 지금 이 기기</small>":""}</b><ul>${a.map(x=>`<li>${x}</li>`).join("")}</ul></div>`).join("")}
    <p class="hint">그래도 안 되면 💡 의견함에 기기 이름과 함께 알려 주세요.</p></details>`}
document.addEventListener("toggle",e=>{if(e.target&&e.target.matches&&e.target.matches("[data-puhelp]"))PU.help=e.target.open},true);
function puRender(){const m=$("puModal");if(!m)return;
  const S=PU.subs,K=puKinds();
  let body;
  if(!PU.ready)body=`<p class="hint">불러오는 중…</p>`;
  else if(S===null)body=`<p class="pu-err">푸시 알림 서버가 아직 준비되지 않았어요. (53-push SQL · wk-push 서버 함수)</p>`;
  else{
    const grp=(g,t)=>{const L=K.filter(k=>k[3]===g);return L.length?`<tr class="pu-g"><th colspan="${S.length+1}">${t}</th></tr>`+L.map(k=>`<tr><th class="pu-k"><span>${k[1]}</span>${esc(k[2])}</th>${S.map(s=>`<td><label class="pu-cb${s.paused?" dim":""}"><input type="checkbox" data-puk="${esc(s.id)}|${k[0]}"${s.off&&s.off[k[0]]?"":" checked"}${s.paused?" disabled":""} aria-label="${esc((s.label||"기기")+" · "+k[2])}"></label></td>`).join("")}</tr>`).join(""):""};
    body=puThisHtml()+puHelpHtml()+(S.length?`<div class="pu-wrap"><table class="pu-tb"><thead><tr><th class="pu-k0">받을 것</th>${S.map(puDevHead).join("")}</tr></thead><tbody>${grp("todo","해야 할 것")}${grp("know","알아 둘 것")}</tbody></table></div>`
      :`<p class="hint" style="margin:10px 2px">등록된 기기가 없어요. PC 와 휴대폰에서 각각 [이 기기에서 받기]를 눌러 주세요.</p>`);
  }
  m.innerHTML=`<div class="mtop"><span class="mtag" id="puTitle">🔔 푸시 알림</span><span class="spacer"></span><button class="btn icon" type="button" data-pu="close" aria-label="닫기">✕</button></div>
    <p class="pu-lead">PC · 휴대폰 <b>알림창에 띄울 것</b>을 기기마다 골라요. 처음엔 모두 받기예요. 꺼도 rhy:se 안 🔔 알림 창에는 그대로 올라와요.</p>
    ${body}
    <div class="mfoot"><span class="hint">기기는 PC · 휴대폰에서 각각 한 번씩 등록해요. 바꾼 휴대폰은 [지우기].</span><span class="spacer"></span><button type="button" class="btn primary" data-pu="close">닫기</button></div>`;
  if(PU.edit){const i=m.querySelector("[data-pulabel]");if(i){i.focus();i.select()}}}
async function puClick(e){const b=e.target.closest("[data-pu]");if(!b)return;const a=b.dataset.pu,id=b.dataset.id;
  if(a==="close"){puClose();return}
  if(a==="on"){puEnable();return}
  if(a==="install"){puClose();const i=$("miInstall");if(i)i.click();return}
  if(a==="ren"){PU.edit=id;puRender();return}
  if(a==="test"){b.disabled=true;try{const r=await api.pushTest(id);
      toast(r&&r.sent?"🔔 시험 알림을 보냈어요 (서버 → Google · Apple 전달 성공). 1분 안에 안 뜨면 [이 기기에서 바로 띄워 보기]를 눌러 보세요"
        :r&&r.devices?"서버가 보냈지만 Google · Apple 쪽에서 받지 않았어요. 이 기기 칸을 지우고 다시 '받기'를 눌러 주세요"
        :"보낼 기기가 없었어요 — 이 기기 칸이 '받는 중'인지 확인해 주세요")}catch(er){toast(errText(er))}b.disabled=false;return}
  // 서버를 거치지 않고 이 기기에서 바로 — 기기 · 브라우저 알림 설정을 가르는 시험 (12/30)
  if(a==="local"){try{if(puDemo()){toast("(미리보기) 이 기기에서 바로 띄우는 시험이에요");return}
      if(!("Notification" in window)||Notification.permission!=="granted"){toast("이 브라우저가 rhy:se 알림을 막고 있어요. 주소창 왼쪽 자물쇠 › 알림 › 허용으로 바꿔 주세요");return}
      const reg=await navigator.serviceWorker.ready;await reg.showNotification("rhy:se 화면 시험",{body:"이 알림이 보이면 기기 설정은 정상이에요.",icon:"icon-192.png",tag:"wk-local-test",lang:"ko"});
      toast("이 기기에서 알림을 띄웠어요. 화면 구석이나 알림 센터에 안 보이면 기기의 알림 설정을 확인해 주세요")}catch(er){toast("이 기기에서 띄우지 못했어요: "+((er&&er.message)||er))}return}
  if(a==="all"){const s=PU.subs.find(x=>x.id===id);if(!s)return;s.off={};s.paused=false;puRender();try{await api.pushSubSet(id,{off:{},paused:false})}catch(er){toast(errText(er))}return}
  if(a==="del"){if(b.dataset.arm!=="1"){b.dataset.arm="1";b.textContent="정말 지우기";setTimeout(()=>{if(b.isConnected){b.dataset.arm="";b.textContent="지우기"}},3000);return}
    try{await api.pushSubDel(id);const s=PU.subs.find(x=>x.id===id);if(s&&PU.cur&&s.endpoint===PU.cur&&!puDemo()){try{const c=await puCurSub();if(c)await c.unsubscribe()}catch(_){}}if(puDemo()&&s&&PU.demoCur&&s.endpoint===PU.demoCur.endpoint)PU.demoCur=null;toast("기기를 지웠어요")}catch(er){toast(errText(er))}puLoad();return}}
function puChange(e){const t=e.target;
  if(t.dataset.puk){const [id,k]=t.dataset.puk.split("|"),s=PU.subs.find(x=>x.id===id);if(!s)return;const off=Object.assign({},s.off||{});if(t.checked)delete off[k];else off[k]=true;s.off=off;
    clearTimeout(PU.saveT[id]);PU.saveT[id]=setTimeout(()=>api.pushSubSet(id,{off:s.off}).catch(er=>toast(errText(er))),350);return}
  if(t.dataset.pupause){const s=PU.subs.find(x=>x.id===t.dataset.pupause);if(!s)return;s.paused=!t.checked;puRender();api.pushSubSet(s.id,{paused:s.paused}).catch(er=>toast(errText(er)))}}
async function puLabelSave(i){const id=i.dataset.pulabel,s=PU.subs&&PU.subs.find(x=>x.id===id);PU.edit=null;if(!s){puRender();return}const v=i.value.trim().slice(0,40);if(v!==s.label){s.label=v;try{await api.pushSubSet(id,{label:v})}catch(er){toast(errText(er))}}puRender()}

// ---- 알림을 눌렀을 때: 그 화면 열기 ----
function puGo(go){go=String(go||"alerts");const i=go.indexOf(":"),k=i<0?go:go.slice(0,i),id=i<0?"":go.slice(i+1);
  const sw=f=>{if(WKF.tnSwitch)F("tnSwitch",f);else f()};
  const wait=(ok,f,n)=>{if(ok()||(n||0)>40){f();return}setTimeout(()=>wait(ok,f,(n||0)+1),250)};
  if(k==="appr"&&id)return wait(()=>typeof XA!=="undefined"&&XA.docs,()=>sw(()=>F("apprOpen","doc",id)));
  if(k==="proj")return sw(()=>F("pjOpen",id||undefined));
  if(k==="meet")return sw(()=>F("meetOpen",id||undefined));
  if(k==="chat")return sw(()=>F("chatOpen",id||undefined));
  if(k==="its")return wait(()=>typeof ITS!=="undefined"&&ITS.loaded!==false,()=>sw(()=>F("itsOpen",id||undefined)));
  if(k==="sales")return sw(()=>F("salesOpen",null,id||undefined));
  if(k==="files")return sw(()=>F("filesOpen",id||undefined));
  if(k==="notice"){try{openNotice(null,false,"all")}catch(_){}return}
  const ab=$("alertBtn");if(ab)ab.click()}
function puBoot(){
  // 앱이 닫혀 있다가 알림으로 열린 경우: 주소의 ?go=
  try{const u=new URL(location.href),g=u.searchParams.get("go");if(g){u.searchParams.delete("go");history.replaceState(history.state,"",u.toString());const run=()=>{if(st.me&&st.loaded)setTimeout(()=>puGo(g),600);else setTimeout(run,300)};run()}}catch(_){}
  // 앱이 열려 있을 때: 서비스워커가 보내는 말
  if("serviceWorker" in navigator)navigator.serviceWorker.addEventListener("message",e=>{const d=e.data||{};if(d.wkGo&&st.me)puGo(d.wkGo)});
  const mi=$("miPush");if(mi){mi.hidden=false;mi.onclick=puOpen}}
puBoot();
wkFeat("push",{wkPush,puOpen,puGo});
