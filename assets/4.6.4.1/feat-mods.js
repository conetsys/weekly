/* rhy:se Weekly Plan — 🧩 기능 더하기 (feat-mods.js)
   개인이 골라 켜는 기능 목록 · 켜고 끄기 · 팀장 '우리 팀에 추천' · 공지의 [[켜기:기능]] 단추
   core.js 다음에 읽힘. core는 F("함수 이름")로만 부르고, 이 파일이 고장 나면 이 기능만 꺼짐.
   맨 끝 wkFeat(...) 에 등록한 함수만 바깥(core)에서 씀
   v3.32.0: 팀장은 [🙋 나에게만 | 👥 우리 팀] 탭, 팀원은 개인 기능 + 우리 팀 설정 한 줄(보기 전용). 실험 기능은 🧪 실험실(feat-lab)로 */
const MODS=[
  {k:"wait",icon:"📦",name:"입고·회신 대기",desc:"밖에서 와야 하는 것(견적서 · 제품)을 업무에 붙여 예정일을 챙겨요. 날짜가 다가오면 🔔 알림에서 알려 드려요.",who:"구매 · 발주 · 회신을 기다리는 일이 많은 분"},
  {k:"card",icon:"📇",name:"명함",desc:"전시회 · 고객 미팅에서 받은 명함을 휴대폰으로 찍으면 AI가 회사 · 이름 · 연락처를 채워요. 팀 명함첩에 같이 모여 회사별로 보고, 후속 연락을 챙기고, 엑셀로 받을 수 있어요. 켜면 내 이름 메뉴에 📇 명함이 생겨요.",who:"전시회 · 고객 미팅이 많은 분"}];
const modFind=k=>MODS.find(x=>x.k===k)||F("labFind",k);   // 실험실 기능도 [[켜기:…]] 단추로 켤 수 있게
const modOn=k=>!!(st.me&&st.me.my_lists&&st.me.my_lists.mods&&st.me.my_lists.mods[k]);
async function setMod(k,on){
  const l=Object.assign({},st.me.my_lists||{});l.mods=Object.assign({},l.mods||{},{[k]:!!on});
  await api.setPrefs(null,l);st.me.my_lists=l;applyLists();render();paintNoticeDot();if(!$("modsModal").hidden)paintMods();F("labPaint")}
/* 📊 실제로 쓴 날 기록 (v3.34.0, 29-feature-use.sql): 기능마다 하루 한 번만 서버에 '썼음'을 남김 (내용 없음, 몇 초 모아서 보냄) */
const UM={q:new Set(),t:0};
function useMark(k){if(!st.me||st.me.is_admin||!k)return;const day=todayKey,key="wk-use-"+st.me.email+"-"+k;try{if(localStorage.getItem(key)===day)return;localStorage.setItem(key,day)}catch(_){return}
  UM.q.add(k);clearTimeout(UM.t);UM.t=setTimeout(()=>{const l=[...UM.q];UM.q.clear();if(l.length&&api.featPing)api.featPing(l).catch(()=>{l.forEach(x=>{try{localStorage.removeItem("wk-use-"+st.me.email+"-"+x)}catch(_){}})})},2500)}
let modTab="me";
function paintMods(){
  const team=FS("peerModCard")+FS("projModCard");   // 팀장에게만 내용이 있음
  const mine=MODS.map(m=>{const on=modOn(m.k);return `<div class="modc${on?" on":""}">
    <div class="modi">${m.icon}</div><div class="modb"><b>${esc(m.name)}</b><p>${esc(m.desc)}</p><span class="hint" style="margin:0">이런 분께: ${esc(m.who)}</span>
    ${team?`<button type="button" class="btn sm ghost" data-modrec="${m.k}">👥 우리 팀에 추천</button>`:""}</div>
    <label class="modt"><span class="switch"><input type="checkbox" data-mod="${m.k}"${on?" checked":""}><i></i></span><span>${on?"켜짐":"꺼짐"}</span></label></div>`}).join("");
  const lab=FS("labModLine");
  if(team){if(modTab!=="team")modTab="me";
    $("modsList").innerHTML=`<div class="modtabs" role="tablist"><button type="button" role="tab" data-modtab="me" aria-selected="${modTab==="me"}">🙋 나에게만</button><button type="button" role="tab" data-modtab="team" aria-selected="${modTab==="team"}">👥 우리 팀 <small>팀장만</small></button></div>`+
      (modTab==="team"?`<p class="modlead">여기서 바꾸면 <b>우리 팀 모두</b>에게 적용되고, 📣 팀 공지로 알려져요.</p>${team}`:`<p class="modlead">내 화면에만 적용돼요.</p>${mine}${lab}`);return}
  const tl=[FS("peerTeamText"),FS("projTeamText")].filter(Boolean);
  $("modsList").innerHTML=mine+lab+(tl.length?`<div class="modteam"><b>👥 우리 팀 설정</b><span>${tl.map(esc).join(" · ")}</span><small>팀장이 정해요 · 바뀌면 📣 팀 공지로 알려 드려요</small></div>`:"")}
$("modsList").addEventListener("click",e=>{const t=e.target.closest("[data-modtab]");if(!t)return;modTab=t.dataset.modtab;paintMods()});
function openMods(){paintMods();$("mscrim").hidden=false;$("modsModal").hidden=false;setTimeout(()=>$("modsClose").focus(),30)}
function closeMods(){$("modsModal").hidden=true;$("mscrim").hidden=true}
$("modsClose").onclick=closeMods;$("modsOk").onclick=closeMods;
// 팀 설정 스위치(data-peer · data-pjteam)는 feat-peer · feat-proj 가 처리
$("modsList").addEventListener("change",async e=>{const k=e.target.dataset.mod;if(!k)return;const on=e.target.checked;e.target.disabled=true;
  try{await setMod(k,on);const m=modFind(k)||{icon:"",name:k};toast(`${m.icon} ${m.name}을(를) ${on?"켰어요":"껐어요"}`)}catch(x){e.target.checked=!on;toast(errText(x))}finally{e.target.disabled=false}});
// 👥 우리 팀에 추천: 팀 공지로 올리고, 공지 안의 [[켜기:기능]] 단추로 팀원이 바로 켬
$("modsList").addEventListener("click",async e=>{const b=e.target.closest("[data-modrec]");if(!b)return;const m=MODS.find(x=>x.k===b.dataset.modrec);if(!m)return;
  if(!confirmTwice(b,"한 번 더 누르면 팀 공지로 올라가요"))return;
  b.disabled=true;
  try{await api.saveNotice({id:"rec-"+m.k+"-"+Date.now().toString(36),scope:myTeamScope(),title:`${m.icon} ${m.name}, 써 보세요`,body:`${st.me.name} 팀장님이 추천한 기능입니다.\n\n${m.desc}\n\n[[켜기:${m.k}]]\n\n나중에 끄려면 👤 내 이름 ▾ → 🧩 기능 더하기에서 끌 수 있습니다.`,popup:true,pinned:false,active:true,author_email:st.me.email},true);
    await loadNotice();toast("팀 공지로 추천했어요. 팀원이 접속하면 보여요");b.textContent="✓ 추천함"}
  catch(x){b.disabled=false;toast(errText(x))}});
function confirmTwice(b,msg){if(b.dataset.arm==="1"){b.dataset.arm="";return true}b.dataset.arm="1";const t=b.textContent;b.textContent=msg;setTimeout(()=>{if(b.dataset.arm==="1"){b.dataset.arm="";b.textContent=t}},3500);return false}
document.addEventListener("click",async e=>{const b=e.target.closest("[data-modon]");if(!b)return;e.preventDefault();const k=b.dataset.modon,m=modFind(k);if(!m||!st.me)return;
  if(modOn(k)){toast(`${m.icon} ${m.name}은(는) 이미 켜져 있어요`);return}
  b.disabled=true;try{await setMod(k,true);b.textContent=`✓ ${m.name} 켜짐`;toast(`${m.icon} ${m.name}을(를) 켰어요`)}catch(x){b.disabled=false;toast(errText(x))}});

function modOnButton(k){const x=modFind(k);return x?`<button type="button" class="nguide" data-modon="${k}">${x.icon} ${x.name} 켜기</button>`:""}
// 📖 사용법
wkGuideAdd("mods",{
  member:[{after:"m8",sec:["x-mods","기능 더하기",[
    ["p","모두에게 필요하지는 않은 기능은 필요한 사람만 골라 켭니다. 나에게만 적용되고, 꺼도 넣어 둔 기록은 지워지지 않습니다."],
    ["img","g12_mods","👤 내 이름 ▾ → 🧩 기능 더하기"],
    ["ol",["위쪽 **👤 내 이름 ▾**를 누르고 **🧩 기능 더하기**를 누릅니다.","쓰고 싶은 기능의 스위치를 켭니다. 바로 적용됩니다.","**닫기**를 누릅니다. 끄고 싶으면 같은 곳에서 스위치를 끕니다."]],
    ["ul",["팀장이 기능을 추천하면 📣 팀 공지로 안내가 오고, 공지 안의 **켜기** 단추 하나로 켤 수 있습니다.","지금 고를 수 있는 기능: 📦 입고·회신 대기 · 📇 명함. 팀장은 **[🙋 나에게만 | 👥 우리 팀]** 탭으로 나뉘고, 팀원은 아래에 우리 팀 설정이 한 줄로 보입니다(보기 전용).","시험 중인 기능은 **🧪 실험실**에 따로 있습니다. (아래 '🧪 실험실')"]]]]},
   {after:"x-mods",sec:["x-lab","🧪 실험실",[
    ["p","아직 시험 중인 기능을 **각자** 골라 켜 봅니다. 팀장 추천이나 팀 설정 없이, 나에게만 적용됩니다. **👤 내 이름 ▾ → 🧪 실험실**에서 켜고 끕니다."],
    ["ul",["🌿 **이번 주의 글**: 업무 화면 위쪽에 한 주를 여는 글귀 한 줄.","📅 **한 주 돌아보기**: 금요일 오후에 이번 주 박자를 나만 보는 카드 한 장으로.","🖥 **새 화면 (시험판)**: PC에서 왼쪽 메뉴가 있는 새 모양. 기능은 같고, **예전 화면으로**를 누르면 언제든 돌아갑니다.","🧾 **ITS (이슈 트래킹)**: 부서끼리 이어지는 이슈를 한 줄씩 끝까지 추적합니다. 나에게 온 이슈는 **→ rhy:se**로 내 업무로 가져옵니다.","👏 **박수**: 팀원이 끝낸 일에 박수. 켠 사람끼리만 주고받고, 개수 순위는 없습니다."]],
    ["tip","반응이 좋은 기능은 나중에 모든 직원에게 기본으로 넓힙니다. 실험실 단추에 💬로 의견을 남길 수 있습니다."]]]}],
  leader:[{after:"l3b",sec:["x-mods-l","우리 팀에 기능 추천하기",[
    ["p","팀에 꼭 쓰면 좋을 기능이 있으면 팀원에게 추천합니다. 켜는 건 각자 합니다."],
    ["ol",["**👤 내 이름 ▾ → 🧩 기능 더하기**를 누르고 **👥 우리 팀** 탭을 엽니다.","추천할 기능 카드의 **👥 우리 팀에 추천**을 누르고, 한 번 더 누릅니다.","우리 팀 공지로 올라가고, 팀원이 접속하면 팝업으로 뜹니다. 팀원은 공지 안의 **켜기** 단추로 바로 켭니다."]]]]}],
  faq:[["기능 더하기에서 켠 기능은 팀원에게도 켜지나요?","아니요. 나에게만 켜집니다. 팀 전체가 쓰면 좋겠다면 팀장이 '우리 팀에 추천'을 하면 됩니다."]]});
wkFeat("mods",{useMark,modOn,setMod,openMods,modOnButton,closeMods});
