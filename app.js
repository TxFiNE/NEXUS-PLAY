const DEFAULT_SUPABASE_URL="https://qqchdzgjafkthwpotypl.supabase.co";
const DEFAULT_SUPABASE_KEY="sb_publishable_xy4yy2icKGPTLXbtbnpcTg_ixcwCUwm";
let createClientFn=null;
const $=s=>document.querySelector(s);
const roomModal=$("#roomModal"),settingsModal=$("#settingsModal"),gameScreen=$("#gameScreen"),controllerScreen=$("#controllerScreen"),deviceWelcomeModal=$("#deviceWelcomeModal");
const DEVICE_TYPES=["mobile","desktop","tv"];
function currentDevice(){return document.body.dataset.device||localStorage.nexusDeviceType||"desktop"}
function updateDeviceActions(){const mobile=currentDevice()==="mobile";["quickPlay","footballPlay","drivePlay","createRoom","createRoom2"].forEach(id=>{const el=$("#"+id);if(el){el.disabled=mobile;el.style.display=mobile?"none":""}});if($("#quickPlay"))$("#quickPlay").title=mobile?"این دستگاه فقط دسته بازی است":"";if($("#roomGameLabel"))$("#roomGameLabel").style.display=mobile?"none":"";}
function detectDeviceType(){return matchMedia("(max-width: 720px)").matches?"mobile":"desktop"}
function applyDeviceType(type,save=true){if(!DEVICE_TYPES.includes(type))type=detectDeviceType();document.body.dataset.device=type;localStorage.nexusDeviceType=type;if($("#deviceTypeSelect"))$("#deviceTypeSelect").value=type;if($("#roomDeviceSelect"))$("#roomDeviceSelect").value=type;if(save)localStorage.nexusDeviceChosen="1";updateDeviceActions()}
applyDeviceType(localStorage.nexusDeviceType||detectDeviceType(),false);
if(!localStorage.nexusDeviceChosen)deviceWelcomeModal.classList.remove("hidden");
document.querySelectorAll("[data-device-choice]").forEach(button=>button.addEventListener("click",()=>{applyDeviceType(button.dataset.deviceChoice);close(deviceWelcomeModal)}));
$("#deviceTypeSelect").value=document.body.dataset.device;
$("#roomDeviceSelect").value=document.body.dataset.device;
$("#roomDeviceSelect").addEventListener("change",e=>applyDeviceType(e.target.value));
const futsalOverlay=$("#futsalOverlay"),futsalFrame=$("#futsalFrame"),futsalStatus=$("#futsalStatus");
const driveOverlay=$("#driveOverlay"),driveFrame=$("#driveFrame"),driveStatus=$("#driveStatus");
const FUTSAL_URL="https://txfine.github.io/nexus-futsal/";
const DRIVE_URL="https://txfine.github.io/car-drift/";
const FUTSAL_ORIGIN="https://txfine.github.io";
let lastNetworkInputAt=0,lastDriveStateAt=0,remoteDrivers=[];
const controllerAssignments=new Map();
const controllerSlots=["away_def","away_mid_l","away_mid_r","home_def","home_mid_l","home_mid_r"];
let controllerId=localStorage.nexusControllerId||(localStorage.nexusControllerId=crypto.randomUUID());
let controllerPlayerId=null,localFutsalPlayerId=null,pendingPhoneSide=null;
let futsalReadyLocal=false,remoteFutsalReady=false,futsalStartAnnounced=false,futsalStartAt=0,futsalStartTimer=null,networkMatchStarted=false;
function syncRemoteInputToGame(){if(!futsalFrame?.contentWindow||futsalFrame.src==="about:blank")return;futsalFrame.contentWindow.postMessage({type:"NEXUS_INPUT",moveX:remoteInput.moveX,moveZ:remoteInput.moveY,shoot:remoteInput.shoot,pass:remoteInput.pass,sprint:remoteInput.sprint,switchPlayer:remoteInput.switchPlayer},"*");}
function sendRoomGame(payload){if(roomChannel&&(roomRole==="host"||roomRole==="guest"))roomChannel.send({type:"broadcast",event:"game",payload}).catch(()=>{});}
function applyPendingPhoneSide(){if(!pendingPhoneSide||!futsalReadyLocal||!futsalFrame?.contentWindow)return;const side=pendingPhoneSide;const hostPlayerId=side==="home"?"away_fwd":"home_fwd";futsalFrame.contentWindow.postMessage({type:"NEXUS_PHONE_SIDE_SELECTED",side,hostPlayerId,mode:"quick"},"*");pendingPhoneSide=null;}
function openFutsal(broadcast=true){
 if(currentDevice()==="mobile"){alert("این دستگاه فقط برای کنترل بازی است؛ بازی را روی تلویزیون یا کامپیوتر اجرا کن.");return}
 if(roomRole==="host"){roomGame="futsal";$("#roomGameSelect").value="futsal";}
 close(roomModal);driveOverlay.classList.add("hidden");futsalOverlay.classList.remove("hidden");
 if(broadcast&&roomRole==="host")roomChannel?.send({type:"broadcast",event:"host",payload:{kind:"start",game:"futsal"}}).catch(()=>{});
 if(futsalFrame.src==="about:blank"){futsalStatus.textContent="در حال بارگذاری بازی سه‌بعدی...";futsalFrame.onload=()=>futsalFrame.contentWindow?.postMessage({type:"NEXUS_SET_DISPLAY_ONLY",value:true},"*");futsalFrame.src=FUTSAL_URL+"?nexusDisplayOnly=1";}
 else if(roomRole==="host"||roomRole==="guest")announceFutsalReady();
}
function scheduleFutsalNetworkStart(){
 if(!futsalReadyLocal||!futsalStartAt||networkMatchStarted)return;
 if(futsalStartTimer)clearTimeout(futsalStartTimer);
 const delay=Math.max(0,futsalStartAt-Date.now());
 futsalStartTimer=setTimeout(()=>{
  const api=futsalFrame.contentWindow?.NexusFutsalAPI;if(!api)return;
  if(futsalFrame.contentWindow.NexusSideSelector)futsalFrame.contentWindow.NexusSideSelector.open("quick");else{api.startQuickMatch();api.setLocalPlayerId?.(roomRole==="host"?"home_fwd":"away_fwd");}
  networkMatchStarted=true;
  futsalStatus.textContent="چندنفره فعال · "+(roomRole==="host"?"تیم میزبان":"تیم مهمان");
 },delay);
}
function announceFutsalReady(){
 if(roomRole!=="host"&&roomRole!=="guest")return;
 futsalReadyLocal=true;
 sendRoomGame({kind:"futsal-ready",playerId:roomRole==="host"?"home_fwd":"away_fwd"});
 if(roomRole==="host"&&remoteFutsalReady&&!futsalStartAnnounced){
  futsalStartAnnounced=true;futsalStartAt=Date.now()+2500;
  sendRoomGame({kind:"futsal-start",startAt:futsalStartAt});
  scheduleFutsalNetworkStart();
 }
 if(futsalStartAt)scheduleFutsalNetworkStart();
}
function closeFutsal(){futsalFrame.contentWindow?.postMessage({type:"NEXUS_CLEAR_INPUT"},"*");futsalFrame.contentWindow?.postMessage({type:"NEXUS_CLEAR_NETWORK_INPUT"},"*");futsalFrame.src="about:blank";futsalOverlay.classList.add("hidden");futsalStatus.textContent="بازی بسته شد";futsalReadyLocal=false;networkMatchStarted=false;if(futsalStartTimer)clearTimeout(futsalStartTimer);}
$("#closeFutsal").onclick=closeFutsal;
function openDrive(broadcast=true){
 if(currentDevice()==="mobile"){alert("این دستگاه فقط برای کنترل بازی است؛ بازی را روی تلویزیون یا کامپیوتر اجرا کن.");return}
 if(roomRole==="host"){roomGame="drive";$("#roomGameSelect").value="drive";}
 close(roomModal);futsalOverlay.classList.add("hidden");driveOverlay.classList.remove("hidden");
 if(broadcast&&roomRole==="host")roomChannel?.send({type:"broadcast",event:"host",payload:{kind:"start",game:"drive"}}).catch(()=>{});
 if(driveFrame.src==="about:blank"){driveStatus.textContent="در حال بارگذاری REAL DRIVE...";driveFrame.onload=()=>driveFrame.contentWindow?.postMessage({type:"NEXUS_SET_DISPLAY_ONLY",value:true},"*");driveFrame.src=DRIVE_URL+"?nexusDisplayOnly=1";}
}
function closeDrive(){driveFrame.contentWindow?.postMessage({type:"NEXUS_CLEAR_REMOTE_DRIVERS"},"*");driveFrame.src="about:blank";driveOverlay.classList.add("hidden");driveStatus.textContent="بازی بسته شد";remoteDrivers=[];}
$("#closeDrive").onclick=closeDrive;
window.addEventListener("message",e=>{
 if(e.origin!==FUTSAL_ORIGIN)return;
 if(e.source===futsalFrame?.contentWindow){
  if(e.data?.type==="NEXUS_FUTSAL_READY"){
   futsalStatus.textContent="بازی آماده است · نسخه "+(e.data.version||"3D");
   if(roomRole==="host"||roomRole==="guest")announceFutsalReady();
   applyPendingPhoneSide();
  }
  if(e.data?.type==="NEXUS_FUTSAL_SIDE_SELECTED"){
   // In hosted rooms, only the phone controller is allowed to choose a side.
   if(roomRole==="host"||roomRole==="guest")return;
   localFutsalPlayerId=e.data.playerId;
  }
  if(e.data?.type==="NEXUS_FUTSAL_LOCAL_INPUT"&&(roomRole==="host"||roomRole==="guest")){
   const now=Date.now();if(now-lastNetworkInputAt>16){lastNetworkInputAt=now;sendRoomGame({kind:"input",playerId:localFutsalPlayerId||(roomRole==="host"?"home_fwd":"away_fwd"),state:e.data.state});}
  }
 }
 if(e.source===driveFrame?.contentWindow){
  if(e.data?.type==="NEXUS_DRIVE_READY"){
   driveStatus.textContent="REAL DRIVE آماده است";
   if(roomRole==="host"||roomRole==="guest")driveFrame.contentWindow?.postMessage({type:"NEXUS_ROOM_INIT",playerId:roomRole==="host"?"host":"guest",name:player.name},"*");
   driveFrame.contentWindow?.postMessage({type:"NEXUS_REMOTE_DRIVERS",drivers:remoteDrivers},"*");
  }
  if(e.data?.type==="NEXUS_DRIVE_STATE"&&(roomRole==="host"||roomRole==="guest")){
   const now=Date.now();if(now-lastDriveStateAt>33){lastDriveStateAt=now;sendRoomGame({kind:"drive-state",driver:e.data.driver});}
  }
 }
});
futsalFrame?.addEventListener("load",syncRemoteInputToGame);
driveFrame?.addEventListener("load",()=>{
 if(roomRole==="host"||roomRole==="guest")driveFrame.contentWindow?.postMessage({type:"NEXUS_ROOM_INIT",playerId:roomRole==="host"?"host":"guest",name:player.name},"*");
 driveFrame.contentWindow?.postMessage({type:"NEXUS_REMOTE_DRIVERS",drivers:remoteDrivers},"*");
});
let roomMode="create",roomCode="",roomGame="futsal",player={name:localStorage.nexusName||"بازیکن"};
let supabase=null,roomChannel=null,roomRole=null,remoteKeys={},remoteInput={moveX:0,moveY:0,shoot:false,pass:false,sprint:false,switchPlayer:false},running=false,keys={},playerX=300,playerY=310,ballX=550,ballY=310,scoreA=0,scoreB=0,shooting=false,passing=false;
$("#playerName").value=player.name;
const playerNameInput=$("#playerName");
function persistPlayerName(){
 const value=playerNameInput.value.trim().slice(0,18);
 if(!value)return;
 player.name=value;
 localStorage.nexusName=value;
}
playerNameInput.addEventListener("change",persistPlayerName);
playerNameInput.addEventListener("blur",persistPlayerName);
playerNameInput.addEventListener("keydown",event=>{if(event.key==="Enter"){persistPlayerName();playerNameInput.blur();}});
$("#sbUrl").value=localStorage.nexusSbUrl||DEFAULT_SUPABASE_URL;
$("#sbKey").value=localStorage.nexusSbKey||DEFAULT_SUPABASE_KEY;
function open(m){m.classList.remove("hidden")}
function close(m){m.classList.add("hidden")}
function setRoomStatus(t){$("#roomStatus").textContent=t}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>{close(roomModal);close(settingsModal)});
$("#settingsBtn").onclick=()=>{$("#deviceTypeSelect").value=document.body.dataset.device;open(settingsModal)};
$("#saveSettings").onclick=()=>{applyDeviceType($("#deviceTypeSelect").value);persistPlayerName();localStorage.nexusSbUrl=$("#sbUrl").value.trim().replace(/\/$/,"");localStorage.nexusSbKey=$("#sbKey").value.trim();player.name=localStorage.nexusName;supabase=null;alert("تنظیمات ذخیره شد.");close(settingsModal)};
async function getSupabase(){
 const url=(localStorage.nexusSbUrl||DEFAULT_SUPABASE_URL).trim(),key=(localStorage.nexusSbKey||DEFAULT_SUPABASE_KEY).trim();
 if(!url||!key)throw new Error("تنظیمات اتصال Supabase کامل نیست.");
 if(!supabase){if(!createClientFn){const sdk=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");createClientFn=sdk.createClient;}supabase=createClientFn(url,key,{auth:{persistSession:false},realtime:{params:{eventsPerSecond:60}}});}
 return supabase;
}
async function removeRoomChannel(){
 if(roomChannel&&supabase){try{await supabase.removeChannel(roomChannel)}catch{}}
 roomChannel=null;roomRole=null;remoteKeys={};
}
async function connectRoomChannel(code,role){
 const client=await getSupabase();
 await removeRoomChannel();
 const channel=client.channel("nexus-room-"+code,{config:{broadcast:{self:false}}});
 channel.on("broadcast",{event:"controller"},({payload})=>{
  if(role!=="host"||!payload)return;
  if(payload.kind==="hello"&&payload.clientId){
   let playerId=controllerAssignments.get(payload.clientId);
   if(!playerId){playerId=controllerSlots.find(id=>![...controllerAssignments.values()].includes(id));if(!playerId)return;controllerAssignments.set(payload.clientId,playerId);}
   channel.send({type:"broadcast",event:"host",payload:{kind:"controller-assign",clientId:payload.clientId,playerId,game:roomGame}}).catch(()=>{});
   $("#roomStatus").textContent="🎮 کنترلر متصل شد · "+playerId;return;
  }
  if(payload.kind==="side-select"&&payload.clientId&&["home","away"].includes(payload.side)&&roomGame==="futsal"){
   const selectedId=payload.side+"_fwd";
   pendingPhoneSide=payload.side;
   const hostSideOpposite=payload.side==="home"?"away":"home";
   localFutsalPlayerId=hostSideOpposite+"_fwd";
   applyPendingPhoneSide();
   controllerAssignments.set(payload.clientId,selectedId);
   channel.send({type:"broadcast",event:"host",payload:{kind:"controller-assign",clientId:payload.clientId,playerId:selectedId,game:"futsal"}}).catch(()=>{});
   sendRoomGame({kind:"side-selected",playerId:selectedId,side:payload.side,mode:"quick",role:"host"});
   $("#roomStatus").textContent="🎮 کنترلر تیم "+(payload.side==="home"?"میزبان":"مهمان")+" را انتخاب کرد";
   return;
  }
  if(payload.kind==="input"&&payload.state&&payload.clientId){
   const playerId=controllerAssignments.get(payload.clientId);if(!playerId)return;
   if(roomGame==="drive"){
    driveFrame.contentWindow?.postMessage({type:"NEXUS_DRIVE_CONTROLLER_INPUT",clientId:payload.clientId,state:payload.state},"*");
   }else{
    const futsalState={...payload.state,moveZ:Number(payload.state.moveZ??payload.state.moveY)||0};
    futsalFrame.contentWindow?.postMessage({type:"NEXUS_NETWORK_PLAYER_INPUT",playerId,state:futsalState},"*");
    sendRoomGame({kind:"input",playerId,state:futsalState});
   }
  }
 });
 channel.on("broadcast",{event:"peer"},({payload})=>{
  if(role==="host"&&payload?.kind==="hello"){
   $("#roomStatus").textContent="بازیکن دوم متصل شد · "+(payload.name||"مهمان");
   channel.send({type:"broadcast",event:"host",payload:{kind:"room-config",game:roomGame}}).catch(()=>{});
  }
 });
 channel.on("broadcast",{event:"host"},({payload})=>{
  if(role==="guest"&&payload?.kind==="room-config"){
   roomGame=payload.game==="drive"?"drive":"futsal";
   $("#roomGameSelect").value=roomGame;
   $("#roomStatus").textContent="به اتاق متصل شدی · "+(roomGame==="drive"?"REAL DRIVE":"NEXUS FUTSAL");
  }
  if(role==="guest"&&payload?.kind==="start"){
   if(payload.game==="drive")openDrive(false);else openFutsal(false);
  }
  if(role==="controller"&&payload?.kind==="ready")$("#controllerStatus").textContent="متصل به میزبان · "+code;
  if(role==="controller"&&payload?.kind==="controller-assign"&&payload.clientId===controllerId){controllerPlayerId=payload.playerId;roomGame=payload.game==="drive"?"drive":"futsal";controllerLayoutGame=roomGame;applyControllerLayout();$("#controllerStatus").textContent=roomGame==="drive"?"کنترل REAL DRIVE":"کنترل بازیکن: "+controllerPlayerId;$("#controllerShoot").textContent=roomGame==="drive"?"ترمز دستی":"شوت";$("#controllerPass").textContent=roomGame==="drive"?"ترمز":"پاس";$("#controllerSprint").textContent=roomGame==="drive"?"گاز":"سرعت";$("#controllerSwitch").textContent=roomGame==="drive"?"دوربین":"تعویض بازیکن";}
 });
 channel.on("broadcast",{event:"game"},({payload})=>{
  if(!payload)return;
  if(payload.kind==="side-selected"&&role==="guest"&&payload.role==="host"){
   const opposite=payload.side==="home"?"away":"home";
   localFutsalPlayerId=payload.mode==="training"?(opposite==="away"?"away_gk":"home_fwd"):(opposite+"_fwd");
   futsalFrame.contentWindow?.postMessage({type:"NEXUS_FORCE_SIDE",side:opposite,playerId:localFutsalPlayerId},"*");
  }
  if(payload.kind==="input"&&payload.playerId!==(localFutsalPlayerId||(role==="host"?"home_fwd":"away_fwd"))){
   futsalFrame.contentWindow?.postMessage({type:"NEXUS_NETWORK_PLAYER_INPUT",playerId:payload.playerId,state:{...payload.state,moveZ:Number(payload.state.moveZ??payload.state.moveY)||0}},"*");
  }
  if(payload.kind==="futsal-ready"&&role==="host"){
   remoteFutsalReady=true;
   if(futsalReadyLocal&&!futsalStartAnnounced){
    futsalStartAnnounced=true;futsalStartAt=Date.now()+2500;
    sendRoomGame({kind:"futsal-start",startAt:futsalStartAt});
    scheduleFutsalNetworkStart();
   }
  }
  if(payload.kind==="futsal-start"&&role==="guest"){
   futsalStartAt=Number(payload.startAt)||0;scheduleFutsalNetworkStart();
  }
  if(payload.kind==="drive-state"&&payload.driver){
   const d=payload.driver;
   remoteDrivers=remoteDrivers.filter(x=>x.playerId!==d.playerId);
   remoteDrivers.push(d);
   driveFrame.contentWindow?.postMessage({type:"NEXUS_REMOTE_DRIVERS",drivers:remoteDrivers},"*");
  }
 });
 await new Promise((resolve,reject)=>{
  let settled=false;
  const timer=setTimeout(()=>{if(!settled){settled=true;reject(new Error("زمان اتصال تمام شد؛ اینترنت یا تنظیمات Supabase را بررسی کن."))}},12000);
  channel.subscribe(status=>{
   if(status==="SUBSCRIBED"&&!settled){settled=true;clearTimeout(timer);roomChannel=channel;resolve()}
   if((status==="CHANNEL_ERROR"||status==="TIMED_OUT"||status==="CLOSED")&&!settled){settled=true;clearTimeout(timer);reject(new Error("اتصال به کانال ناموفق بود: "+status))}
  });
 });
 roomRole=role;
 if(role==="guest"){
  await channel.send({type:"broadcast",event:"peer",payload:{kind:"hello",name:player.name}});
  showRoomConnected(code);
 }else if(role==="controller"){
  await channel.send({type:"broadcast",event:"controller",payload:{kind:"hello",name:player.name,clientId:controllerId}});
  showController(code);
 }else{
  await channel.send({type:"broadcast",event:"host",payload:{kind:"room-config",game:roomGame}});
 }
}
function makeRoomCode(){const a=new Uint32Array(1);crypto.getRandomValues(a);return String(a[0]%1000000).padStart(6,"0")}
async function showRoom(mode){
 const device=currentDevice();
 if(mode==="create"&&device==="mobile"){alert("گوشی فقط دسته بازی است؛ اتاق را از تلویزیون یا کامپیوتر بساز.");return}
 roomMode=mode;
 $("#roomDeviceSelect").value=device;
 futsalReadyLocal=false;remoteFutsalReady=false;futsalStartAnnounced=false;futsalStartAt=0;networkMatchStarted=false;
 if(futsalStartTimer){clearTimeout(futsalStartTimer);futsalStartTimer=null;}
 remoteDrivers=[];
 if(mode==="create")roomGame=$("#roomGameSelect").value||"futsal";
 $("#modalTitle").textContent=mode==="create"?"کد اتصال اتاق تو":"اتصال به اتاق دوستت";
 $("#roomCode").style.display=mode==="create"?"block":"none";
 $("#copyRoomCode").style.display=mode==="create"?"block":"none";
 $("#roomInput").style.display=mode==="join"?"block":"none";
 $("#roomInput").value="";
 roomCode=mode==="create"?makeRoomCode():"";
 $("#roomCode").textContent=roomCode;
 setRoomStatus(mode==="create"?"در حال آماده‌سازی اتاق...":"کد ۶ رقمی را از میزبان بگیر و وارد کن.");
 open(roomModal);
 if(mode==="create"){
  try{await connectRoomChannel(roomCode,"host");setRoomStatus("اتاق آنلاین آماده است! کد را برای دوستت بفرست؛ سپس بازی انتخاب‌شده را اجرا کن.")}
  catch(e){setRoomStatus(e.message)}
 }
}
$("#createRoom").onclick=$("#createRoom2").onclick=()=>showRoom("create");
$("#joinRoom").onclick=()=>showRoom("join");
$("#copyRoomCode").onclick=async()=>{if(!roomCode)return;try{await navigator.clipboard.writeText(roomCode);setRoomStatus("کد ۶ رقمی کپی شد؛ برای دوستت بفرست.")}catch{setRoomStatus("کد را دستی یادداشت کن: "+roomCode)}};
$("#confirmRoom").onclick=async()=>{
 const code=$("#roomInput").value.trim();
 if(roomMode!=="join")return;
 if(!/^\d{6}$/.test(code)){setRoomStatus("لطفاً یک کد دقیقاً ۶ رقمی وارد کن.");return}
 setRoomStatus("در حال اتصال به اتاق...");
 try{await connectRoomChannel(code,currentDevice()==="mobile"?"controller":"guest");close(roomModal)}
 catch(e){setRoomStatus(e.message)}
};
function showRoomConnected(code){close(roomModal);$("#roomStatus").textContent="بازیکن مهمان متصل شد · "+code;}
const CONTROLLER_LAYOUT_DEFAULTS={mode:"classic",buttonScale:100,analogScale:100,analogX:12,analogY:48,buttonsX:87,buttonsY:42};
const CONTROLLER_LAYOUT_PROFILES={futsal:{...CONTROLLER_LAYOUT_DEFAULTS},drive:{...CONTROLLER_LAYOUT_DEFAULTS,analogX:12,analogY:48,buttonsX:87,buttonsY:42}};
try{const saved=JSON.parse(localStorage.nexusControllerLayouts||"{}");for(const game of ["futsal","drive"])CONTROLLER_LAYOUT_PROFILES[game]={...CONTROLLER_LAYOUT_DEFAULTS,...CONTROLLER_LAYOUT_PROFILES[game],...(saved[game]||{})}}catch{}
let controllerLayoutGame=roomGame==="drive"?"drive":"futsal";
let controllerLayout=CONTROLLER_LAYOUT_PROFILES[controllerLayoutGame];
let controllerPositionEditing=false;
function saveControllerProfiles(){localStorage.nexusControllerLayouts=JSON.stringify(CONTROLLER_LAYOUT_PROFILES)}
function ensureControllerDragHandles(){
 for(const [selector,label] of [["#phoneAnalog","آنالوگ"],["#controllerScreen .action-pad","دکمه‌ها"]]){
  const el=document.querySelector(selector);if(!el||el.querySelector(".layout-drag-handle"))continue;
  const handle=document.createElement("button");handle.type="button";handle.className="layout-drag-handle";handle.textContent="⠿ "+label;handle.setAttribute("aria-label","جابجایی "+label);el.appendChild(handle);
  let pointer=null;
  handle.addEventListener("pointerdown",e=>{if(!controllerPositionEditing)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;handle.setPointerCapture(pointer)});
  handle.addEventListener("pointermove",e=>{
   if(pointer!==e.pointerId||!controllerPositionEditing)return;
   const area=document.querySelector("#controllerScreen .controller-layout").getBoundingClientRect();
   const rect=el.getBoundingClientRect();
   const halfW=rect.width/area.width*50,halfH=rect.height/area.height*50;
   const x=Math.max(halfW,Math.min(100-halfW,((e.clientX-area.left)/area.width)*100));
   const y=Math.max(halfH,Math.min(100-halfH,((e.clientY-area.top)/area.height)*100));
   if(selector==="#phoneAnalog"){controllerLayout.analogX=Math.round(x);controllerLayout.analogY=Math.round(y)}
   else{controllerLayout.buttonsX=Math.round(x);controllerLayout.buttonsY=Math.round(y)}
   applyControllerLayout();
  });
  const finish=()=>{if(pointer!==null){pointer=null;saveControllerProfiles()}};
  ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>handle.addEventListener(ev,finish));
 }
}
function applyControllerLayout(){
 const screen=$("#controllerScreen");if(!screen)return;
 controllerLayout=CONTROLLER_LAYOUT_PROFILES[controllerLayoutGame];
 screen.dataset.layout=controllerLayout.mode==="mirrored"?"mirrored":"classic";
 screen.dataset.layoutGame=controllerLayoutGame;
 const drive=controllerLayoutGame==="drive";
 $("#controllerStatus").textContent=drive?"کنترل REAL DRIVE":"کنترل بازی فوتبال";
 $("#controllerHelp").textContent=drive?"آنالوگ برای فرمان؛ دکمه سبز گاز، آبی ترمز، قرمز ترمز دستی و دوربین.":"با آنالوگ حرکت کن و با دکمه‌ها بازی کن.";
 $("#controllerBodyTitle").textContent=drive?"رانندگی با گوشی":"دسته بازی شما آماده است";
 $("#controllerShoot").textContent=drive?"ترمز دستی":"شوت";
 $("#controllerPass").textContent=drive?"ترمز":"پاس";
 $("#controllerSprint").textContent=drive?"گاز":"سرعت";
 $("#controllerSwitch").textContent=drive?"دوربین":"تعویض بازیکن";
 screen.classList.toggle("editing-layout",controllerPositionEditing);
 screen.style.setProperty("--controller-button-scale",String(Math.max(75,Math.min(135,controllerLayout.buttonScale))/100));
 screen.style.setProperty("--controller-analog-scale",String(Math.max(75,Math.min(135,controllerLayout.analogScale))/100));
 screen.style.setProperty("--analog-x",controllerLayout.analogX+"%");
 screen.style.setProperty("--analog-y",controllerLayout.analogY+"%");
 screen.style.setProperty("--buttons-x",controllerLayout.buttonsX+"%");
 screen.style.setProperty("--buttons-y",controllerLayout.buttonsY+"%");
 const bs=$("#controllerButtonScale"),as=$("#controllerAnalogScale"),gs=$("#controllerLayoutGame");
 if(bs)bs.value=String(controllerLayout.buttonScale);if(as)as.value=String(controllerLayout.analogScale);if(gs)gs.value=controllerLayoutGame;
 $("#controllerButtonScaleValue").textContent=controllerLayout.buttonScale+"٪";
 $("#controllerAnalogScaleValue").textContent=controllerLayout.analogScale+"٪";
 document.querySelectorAll("[data-controller-layout]").forEach(b=>b.classList.toggle("active",b.dataset.controllerLayout===controllerLayout.mode));
 const edit=$("#toggleControllerPosition");if(edit)edit.classList.toggle("active",controllerPositionEditing);
 ensureControllerDragHandles();
}
function saveControllerLayout(){saveControllerProfiles();applyControllerLayout()}
$("#openControllerLayout").onclick=()=>{applyControllerLayout();open($("#controllerLayoutTools"))};
$("#closeControllerLayout").onclick=()=>{controllerPositionEditing=false;applyControllerLayout();close($("#controllerLayoutTools"))};
$("#controllerLayoutGame").addEventListener("change",e=>{controllerLayoutGame=e.target.value==="drive"?"drive":"futsal";controllerPositionEditing=false;applyControllerLayout()});
$("#toggleControllerPosition").onclick=()=>{controllerPositionEditing=!controllerPositionEditing;applyControllerLayout()};
document.querySelectorAll("[data-controller-layout]").forEach(b=>b.addEventListener("click",()=>{controllerLayout.mode=b.dataset.controllerLayout;if(controllerLayout.mode==="mirrored"){controllerLayout.analogX=87;controllerLayout.buttonsX=12}else{controllerLayout.analogX=12;controllerLayout.buttonsX=87}saveControllerLayout()}));
$("#controllerButtonScale").addEventListener("input",e=>{controllerLayout.buttonScale=Number(e.target.value);saveControllerLayout()});
$("#controllerAnalogScale").addEventListener("input",e=>{controllerLayout.analogScale=Number(e.target.value);saveControllerLayout()});
$("#resetControllerLayout").onclick=()=>{CONTROLLER_LAYOUT_PROFILES[controllerLayoutGame]={...CONTROLLER_LAYOUT_DEFAULTS,...(controllerLayoutGame==="drive"?{analogX:12,analogY:48,buttonsX:87,buttonsY:42}:{})};controllerPositionEditing=false;saveControllerLayout()};
$("#openControllerSide").onclick=()=>{if(roomGame!=="futsal"){alert("انتخاب تیم فقط برای بازی فوتبال فعال است.");return}open($("#controllerSideTools"))};
$("#closeControllerSide").onclick=()=>close($("#controllerSideTools"));
document.querySelectorAll("[data-controller-side]").forEach(b=>b.addEventListener("click",()=>{sendControl({kind:"side-select",side:b.dataset.controllerSide});close($("#controllerSideTools"));$("#controllerStatus").textContent="درخواست انتخاب تیم ارسال شد..."}));
applyControllerLayout();
function showController(code){
 document.querySelector(".topbar").classList.add("hidden");
 try{if(screen.orientation?.lock)screen.orientation.lock("landscape").catch(()=>{});}catch{}
 $("main").classList.add("hidden");
 controllerScreen.classList.remove("hidden");
 controllerLayoutGame=roomGame==="drive"?"drive":"futsal";applyControllerLayout();
 $("#controllerStatus").textContent="متصل · اتاق "+code;
}
async function leaveController(){
 try{screen.orientation?.unlock?.()}catch{}
 stopControllerSending();
 if(roomChannel&&roomRole==="controller")await removeRoomChannel();
 roomRole=null;controllerScreen.classList.add("hidden");
 document.querySelector(".topbar").classList.remove("hidden");$("main").classList.remove("hidden");
}
$("#leaveController").onclick=leaveController;
async function sendControl(payload){
 if(roomChannel&&roomRole==="controller"){
  try{await roomChannel.send({type:"broadcast",event:"controller",payload:{...payload,clientId:controllerId,playerId:controllerPlayerId}})}catch{}
 }
}

const controllerState={moveX:0,moveY:0,shoot:false,pass:false,sprint:false,switchPlayer:false};
let controllerSendTimer=null;
function beginControllerSending(){if(controllerSendTimer)return;controllerSendTimer=setInterval(()=>sendControl({kind:"input",state:{...controllerState}}),100)}
function stopControllerSending(){if(controllerSendTimer){clearInterval(controllerSendTimer);controllerSendTimer=null}controllerState.moveX=controllerState.moveY=0;sendControl({kind:"input",state:{...controllerState}})}
function bindAnalog(rootId){const root=$(rootId);if(!root)return;const thumb=root.querySelector(".analog-thumb");let activeId=null;
 const move=e=>{if(activeId!==e.pointerId)return;const r=root.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,limit=r.width*.31;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy);if(len>limit){dx=dx/len*limit;dy=dy/len*limit}controllerState.moveX=Math.max(-1,Math.min(1,dx/limit));controllerState.moveY=controllerLayoutGame==='drive'?0:Math.max(-1,Math.min(1,dy/limit));if(controllerLayoutGame==='drive'){const ring=root.querySelector(".analog-ring");if(ring)ring.style.transform=`rotate(${controllerState.moveX*135}deg)`;thumb.style.transform="translate(0,0)"}else{thumb.style.transform=`translate(${dx}px,${dy}px)`;}};
 const release=e=>{if(activeId!==e.pointerId)return;activeId=null;controllerState.moveX=controllerState.moveY=0;thumb.style.transform="translate(0,0)";const ring=root.querySelector(".analog-ring");if(ring)ring.style.transform="rotate(0deg)";sendControl({kind:"input",state:{...controllerState}});};
 root.addEventListener("pointerdown",e=>{e.preventDefault();activeId=e.pointerId;root.setPointerCapture(e.pointerId);beginControllerSending();move(e)});
 root.addEventListener("pointermove",e=>{e.preventDefault();move(e)});
 ["pointerup","pointercancel","lostpointercapture"].forEach(ev=>root.addEventListener(ev,release));
}
function bindAction(id,field){const b=$(id);if(!b)return;b.addEventListener("pointerdown",e=>{e.preventDefault();controllerState[field]=true;if(id.startsWith("#game")||id==="#shootBtn"){if(field==="shoot")shooting=true;if(field==="pass")passing=true;}beginControllerSending();sendControl({kind:"input",state:{...controllerState}})});const up=e=>{e.preventDefault();controllerState[field]=false;sendControl({kind:"input",state:{...controllerState}})};["pointerup","pointercancel","lostpointercapture"].forEach(ev=>b.addEventListener(ev,up));}
bindAnalog("#phoneAnalog");bindAnalog("#gameAnalog");
bindAction("#controllerShoot","shoot");bindAction("#controllerPass","pass");bindAction("#controllerSprint","sprint");bindAction("#controllerSwitch","switchPlayer");
bindAction("#shootBtn","shoot");bindAction("#gamePass","pass");bindAction("#gameSprint","sprint");
$("#quickPlay").onclick=$("#footballPlay").onclick=()=>openFutsal();
$("#drivePlay").onclick=()=>openDrive();
function startGame(){openFutsal()}
$("#exitGame").onclick=()=>{gameScreen.classList.add("hidden");running=false};
const canvas=$("#pitch"),ctx=canvas.getContext("2d");
function initGame(){running=true;playerX=300;playerY=310;ballX=550;ballY=310;scoreA=scoreB=0;$("#score").textContent="۰ — ۰";draw();requestAnimationFrame(loop)}
function draw(){
 ctx.clearRect(0,0,1100,620);ctx.fillStyle="#147b45";ctx.fillRect(0,0,1100,620);
 for(let i=0;i<11;i++){ctx.fillStyle=i%2?"#16834b":"#137641";ctx.fillRect(i*100,0,100,620)}
 ctx.strokeStyle="#c8f5d6";ctx.lineWidth=4;ctx.strokeRect(35,30,1030,560);ctx.beginPath();ctx.moveTo(550,30);ctx.lineTo(550,590);ctx.stroke();ctx.beginPath();ctx.arc(550,310,90,0,Math.PI*2);ctx.stroke();ctx.strokeRect(35,190,145,240);ctx.strokeRect(920,190,145,240);
 ctx.fillStyle="#eaf5ed";ctx.font="bold 34px sans-serif";ctx.fillText(scoreA+"  -  "+scoreB,510,75);
 ctx.fillStyle="#e94e54";ctx.beginPath();ctx.arc(playerX,playerY,22,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(ballX,ballY,12,0,Math.PI*2);ctx.fill();
 ctx.fillStyle="#1b5fae";ctx.beginPath();ctx.arc(790,300,22,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.font="16px sans-serif";ctx.fillText("YOU",playerX-18,playerY-32);
}
function loop(){
 if(!running)return;
 const kx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),ky=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 const mx=remoteInput.moveX||controllerState.moveX||kx,my=remoteInput.moveY||controllerState.moveY||ky;
 const sprint=keys.Shift||remoteInput.sprint||controllerState.sprint;const s=sprint?5.1:3.4;playerX+=mx*s;playerY+=my*s;
 playerX=Math.max(60,Math.min(1040,playerX));playerY=Math.max(55,Math.min(565,playerY));
 if(Math.hypot(playerX-ballX,playerY-ballY)<38){ballX+=(ballX-playerX)*.08;ballY+=(ballY-playerY)*.08}
 if(remoteInput.shoot){shooting=true;remoteInput.shoot=false;}if(controllerState.shoot&&roomRole!=="controller"){shooting=true;controllerState.shoot=false;}if(shooting){ballX=Math.min(1060,ballX+9);shooting=false;if(ballX>1035){scoreA++;ballX=550;ballY=310;$("#score").textContent=scoreA+" — "+scoreB}}
 if(remoteInput.pass){passing=true;remoteInput.pass=false;}if(controllerState.pass&&roomRole!=="controller"){passing=true;controllerState.pass=false;}if(passing){ballX=Math.min(1060,ballX+4);passing=false;}
 draw();requestAnimationFrame(loop);
}
window.addEventListener("keydown",e=>{keys[e.key]=true;if(e.code==="Space"){shooting=true;e.preventDefault()}});
window.addEventListener("keyup",e=>keys[e.key]=false);
window.addEventListener("beforeunload",()=>{if(roomChannel&&supabase)supabase.removeChannel(roomChannel)});
