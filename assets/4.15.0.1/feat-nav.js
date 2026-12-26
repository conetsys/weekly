/* ← 뒤로가기 (v4.3.0.5, 12/1 사용자 요청: "회의록도 그렇고 다른 모듈에서도 다 뒤로가기 하면 라이즈로 넘어가")
   회의록 · ITS · 명함 · 관리 · ✍ 결재 · 💳 출장 · 경비 · 📐 사업관리(/pm/) 안에서 화면이 바뀔 때마다 브라우저 기록에 한 칸씩 남김.
   - 뒤로가기 = 바로 앞 화면 (예: 회의록 한 건 → 회의록 목록 → rhy:se). 앞으로가기도 됨. 주소는 그대로(상태만 남김)
   - 화면 안의 ✕ · 닫기로 나가면 기록을 한 칸 되돌림(다음 뒤로가기에 닫은 화면이 다시 열리지 않게)
   - 쓰는 중(회의록 · ITS · 명함 고치기)에는 뒤로가기를 막고 안내만
   - 📖 사용법(#guide) · 📊 보고서(#report)는 원래대로 각자 주소로 함
   - 이 파일이 고장 나도 앱은 그대로 (뒤로가기만 예전처럼) */
const NAV={cur:"",idx:0,stack:[""],busy:false,skip:false,init:false};
const NAV_MODS=[
  {k:"pm",on:()=>typeof PJ!=="undefined"&&PJ.open&&typeof pjRender==="function",
   snap:()=>({v:PJ.view,p:PJ.view==="proj"?PJ.pid||null:null}),key:s=>"pm:"+s.v+"|"+(s.p||""),edit:()=>false,
   go(s){if(s.v==="proj"&&!(typeof pjProj==="function"&&pjProj(s.p)))return;PJ.view=s.v==="new"?"list":s.v;PJ.pid=s.p||PJ.pid;PJ.info=false;PJ.pick=null;PJ.nmode=null;pjRender();window.scrollTo(0,0)},
   close(){}},
  {k:"meet",on:()=>typeof MP!=="undefined"&&MP.open,snap:()=>({v:MP.view||null}),key:s=>"meet:"+(s.v||""),edit:()=>!!MP.edit,
   async go(s){if(typeof openMeetPage!=="function")await wkPart("meet");if(!MP.open){await openMeetPage(s.v||null);return}
     MP.view=s.v||null;MP.edit=null;mpRender();const p=$("meetPage");if(p)p.scrollTop=0},
   close(){if(typeof closeMeetPage==="function")closeMeetPage()}},
  {k:"chat",on:()=>typeof CV!=="undefined"&&CV.open,snap:()=>({r:CV.room||null}),key:s=>"chat:"+(s.r||""),edit:()=>!!CV.draft,
   async go(s){if(typeof openChatPage!=="function")await wkPart("chat");if(!CV.open){await openChatPage(s.r||null);return}chGo(s.r||null)},
   close(){if(typeof closeChatPage==="function")closeChatPage()}},
  {k:"its",on:()=>typeof IP!=="undefined"&&IP.open,snap:()=>({t:IP.topic==null?"":IP.topic,v:IP.view||null}),key:s=>"its:"+s.t+"|"+(s.v||""),
   edit:()=>!!(IP.edit||IP.draft||IP.erow||IP.ans),
   async go(s){if(typeof openItsPage!=="function")await wkPart("its");if(!IP.open)await openItsPage();
     IP.topic=s.t;IP.view=s.v||null;IP.focus=null;ipRender();const p=$("itsPage");if(p)p.scrollTop=0},
   close(){if(typeof closeItsPage==="function")closeItsPage()}},
  {k:"card",on:()=>!!$("cardPage")&&!$("cardPage").hidden&&typeof CD!=="undefined",
   snap:()=>({s:CD.scr==="detail"||CD.scr==="confirm"?"detail":CD.scr==="capture"?"capture":"list",c:CD.scr==="detail"||CD.scr==="confirm"?CD.cur:null}),
   key:s=>"card:"+s.s+"|"+(s.c||""),edit:()=>!!CD.edit,
   async go(s){if(typeof openCardPage!=="function")await wkPart("card");if($("cardPage")&&$("cardPage").hidden||!$("cardPage"))openCardPage();
     if(typeof cdCamStop==="function"&&s.s!=="capture")cdCamStop();
     if(s.s==="detail"&&s.c&&typeof cdById==="function"&&cdById(s.c)){CD.cur=s.c;CD.scr="detail"}else CD.scr="list";
     CD.edit=null;cdRender()},
   close(){if(typeof cdClose==="function")cdClose()}},
  // ✍ 결재 · 💳 출장 · 경비 (12/21 사용자: "뭐만 클릭하면 전 화면으로 넘어갈 수가 없어")
  {k:"appr",on:()=>typeof AV!=="undefined"&&AV.open&&!!$("apprPage")&&!$("apprPage").hidden,snap:()=>({t:AV.tab,d:AV.doc||null}),key:s=>"appr:"+s.t+"|"+(s.d||""),edit:()=>!!$("apLE")||!!$("apAsk"),
   async go(s){if(typeof openApprPage!=="function")await wkPart("appr");if(!AV.open||$("apprPage").hidden){await openApprPage(s.t,s.d||null);if(!s.d){AV.doc=null;apRender()}return}
     AV.tab=s.t;AV.doc=s.d||null;apRender();const p=$("apprPage");if(p)p.scrollTop=0},
   close(){if(typeof closeApprPage==="function")closeApprPage()}},
  {k:"exp",on:()=>typeof XV!=="undefined"&&XV.open&&!!$("expPage")&&!$("expPage").hidden,snap:()=>({t:XV.tab,d:XV.doc||null}),key:s=>"exp:"+s.t+"|"+(s.d||""),edit:()=>!!XV.rc||!!XV.ask||!!$("apLE")||!!$("apAsk"),
   async go(s){if(typeof openExpPage!=="function"||!XV.open||$("expPage").hidden){await F("expOpen",s.d?"doc":s.t,s.d||null);if(s.d)XV.tab=s.t;return}
     XV.tab=s.t;XV.doc=s.d||null;xvRender();const p=$("expPage");if(p)p.scrollTop=0},
   close(){if(typeof closeExpPage==="function")closeExpPage()}},
  // 📈 S&M · 📁 자료실 (v4.9: 머리 통일 때 ← 뒤로가 앞 화면으로 가게)
  // S&M: 탭 · 펼친 사업 · 상세 창 · 추진 현황/관리대장 보기까지 한 칸씩 (12/21 사용자: "S&M 에서 뒤로가기 누르면 바로 rhy:se 로")
  {k:"sm",on:()=>typeof SP!=="undefined"&&SP.open&&!!$("smPage")&&!$("smPage").hidden,
   snap:()=>({t:SP.tab,o:SP.openId&&SP.openId!=="new"?SP.openId:null,d:SP.det||null,v:typeof SB==="object"&&SB.view||""}),key:s=>"sm:"+s.t+"|"+(s.o||"")+"|"+(s.d||"")+"|"+s.v,edit:()=>!!(SP.ed&&SP.ed._dirty),
   async go(s){if(typeof openSalesPage!=="function"||!SP.open)await F("salesOpen",s.t);
     SP.tab=s.t;SP.det=s.d||null;if(typeof SB==="object"&&s.v)SB.view=s.v;
     const o=s.o&&typeof smD==="function"&&(smD().opps||[]).find(x=>x.id===s.o);if(o&&typeof spOpenEd==="function"){spOpenEd(o);spRender();return}SP.openId=null;SP.ed=null;if(typeof SB==="object")SB.form=null;spRender()},
   close(){if(typeof closeSalesPage==="function")closeSalesPage()}},
  {k:"files",on:()=>typeof FP!=="undefined"&&FP.open&&!!$("filesPage")&&!$("filesPage").hidden,snap:()=>({e:FP.edit?1:0}),key:s=>"files:"+s.e,edit:()=>!!FP.edit,
   async go(){if(typeof openFilesPage!=="function"||!FP.open)await F("filesOpen");else{FP.edit=null;fpRender()}},
   close(){if(typeof closeFilesPage==="function")closeFilesPage()}},
  {k:"admin",on:()=>!!$("adminPanel")&&!$("adminPanel").hidden,snap:()=>({}),key:()=>"admin",edit:()=>false,
   async go(){if(typeof openAdmin!=="function")await wkPart("admin");if($("adminPanel").hidden)await openAdmin()},
   close(){const b=$("adClose");if(b&&b.onclick)b.onclick()}}];
const navOn=m=>{try{return!!m.on()}catch(_){return false}};
function navSnap(){const o={};NAV_MODS.forEach(m=>{if(navOn(m))o[m.k]=m.snap()});return o}
function navKey(o){o=o||navSnap();return NAV_MODS.filter(m=>o[m.k]).map(m=>m.key(o[m.k])).join(" ")}
const navAside=()=>/^#(guide|report)$/.test(location.hash);
const navState=(k,o,i)=>Object.assign({},history.state&&typeof history.state==="object"?history.state:{},{wkNav:o,navKey:k,navIdx:i});
function navSync(){if(NAV.busy||navAside()||typeof st==="undefined"||!st.me)return;let o,k;try{o=navSnap();k=navKey(o)}catch(_){return}
  if(k===NAV.cur)return;
  try{
    if(!NAV.init){history.replaceState(navState(k,o,NAV.idx),"");NAV.stack[NAV.idx]=k;NAV.cur=k;return}   // 손대기 전에 저절로 열린 화면(/pm/ 첫 화면 등)은 지금 칸으로
    if(NAV.idx>0&&NAV.stack[NAV.idx-1]===k){NAV.skip=true;NAV.idx--;NAV.cur=k;history.back();return}         // ✕ 로 닫음 → 한 칸 되돌림
    history.pushState(navState(k,o,NAV.idx+1),"")}catch(_){return}
  NAV.stack=NAV.stack.slice(0,NAV.idx+1);NAV.stack.push(k);NAV.idx++;NAV.cur=k}
async function navGo(o,i){NAV.busy=true;
  try{for(const m of NAV_MODS){const want=o[m.k],on=navOn(m);
    try{if(want){if(!on||m.key(m.snap())!==m.key(want))await m.go(want)}else if(on)m.close()}catch(x){console.warn("nav",m.k,x)}}}
  finally{NAV.busy=false;NAV.idx=i;try{NAV.cur=navKey()}catch(_){NAV.cur=""}NAV.stack[i]=NAV.cur}}
window.addEventListener("popstate",e=>{if(navAside())return;if(NAV.skip){NAV.skip=false;return}
  const S=e.state&&typeof e.state==="object"?e.state:{},k=S.navKey||"",o=S.wkNav||{},i=S.navIdx||0;
  if(k===NAV.cur){NAV.idx=i;return}
  const ed=NAV_MODS.find(m=>navOn(m)&&(()=>{try{return m.edit()}catch(_){return false}})());
  if(ed){try{history.pushState(navState(NAV.cur,navSnap(),i+1),"")}catch(_){}NAV.idx=i+1;NAV.stack=NAV.stack.slice(0,i+1);NAV.stack[i]=k;NAV.stack.push(NAV.cur);
    if(typeof toast==="function")toast("쓰는 중이에요. 저장하거나 취소한 뒤 뒤로 가 주세요.");return}
  navGo(o,i)});
{const S=history.state;if(S&&typeof S==="object"&&S.navIdx){NAV.idx=S.navIdx;NAV.stack=new Array(S.navIdx+1).fill(null);NAV.stack[S.navIdx]="";try{history.replaceState(navState("",{},S.navIdx),"")}catch(_){}}}   // 새로 고침: 지금 칸부터
["pointerdown","keydown"].forEach(t=>document.addEventListener(t,()=>{NAV.init=true},true));
document.addEventListener("click",()=>setTimeout(navSync,80),true);
setInterval(navSync,300);
wkFeat("nav",{navSync});
