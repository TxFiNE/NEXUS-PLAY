const $=s=>document.querySelector(s);
const roomModal=$("#roomModal"),settingsModal=$("#settingsModal"),gameScreen=$("#gameScreen");
let roomMode="create", roomCode="", player={name:localStorage.nexusName||"بازیکن"};
$("#playerName").value=player.name;
$("#sbUrl").value=localStorage.nexusSbUrl||""; $("#sbKey").value=localStorage.nexusSbKey||"";
function open(m){m.classList.remove("hidden")} function close(m){m.classList.add("hidden")}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>{close(roomModal);close(settingsModal)});
$("#settingsBtn").onclick=()=>open(settingsModal);
$("#saveSettings").onclick=()=>{localStorage.nexusName=$("#playerName").value.trim()||"بازیکن";localStorage.nexusSbUrl=$("#sbUrl").value.trim();localStorage.nexusSbKey=$("#sbKey").value.trim();player.name=localStorage.nexusName;alert("تنظیمات ذخیره شد.");close(settingsModal)};
function showRoom(mode){roomMode=mode;$("#modalTitle").textContent=mode==="create"?"ساخت اتاق جدید":"ورود به اتاق";$("#roomCode").style.display=mode==="create"?"block":"none";$("#roomInput").style.display=mode==="join"?"block":"none";$("#roomCode").textContent=mode==="create"?"N-"+Math.random().toString(36).slice(2,6).toUpperCase():"";$("#roomStatus").textContent="برای چندنفره آنلاین، ابتدا آدرس و کلید عمومی Supabase را در تنظیمات وارد کن.";open(roomModal)}
$("#createRoom").onclick=$("#createRoom2").onclick=()=>showRoom("create");
$("#joinRoom").onclick=()=>showRoom("join");
$("#confirmRoom").onclick=()=>{const code=roomMode==="create"?$("#roomCode").textContent:$("#roomInput").value.trim().toUpperCase();if(!code){$("#roomStatus").textContent="کد اتاق را وارد کن.";return}localStorage.nexusLastRoom=code;$("#roomStatus").textContent="کد اتاق: "+code+" — بخش اتصال آنلاین در نسخه بعدی با سرور تنظیم‌شده فعال می‌شود."};
$("#quickPlay").onclick=$("#footballPlay").onclick=()=>startGame();
function startGame(){close(roomModal);gameScreen.classList.remove("hidden");initGame()}
$("#exitGame").onclick=()=>{gameScreen.classList.add("hidden");running=false};
const canvas=$("#pitch"),ctx=canvas.getContext("2d");let running=false,keys={},playerX=300,playerY=310,ballX=550,ballY=310,scoreA=0,scoreB=0,shooting=false;
function initGame(){running=true;playerX=300;playerY=310;ballX=550;ballY=310;scoreA=scoreB=0;draw();requestAnimationFrame(loop)}
function draw(){ctx.clearRect(0,0,1100,620);ctx.fillStyle="#147b45";ctx.fillRect(0,0,1100,620);for(let i=0;i<11;i++){ctx.fillStyle=i%2?"#16834b":"#137641";ctx.fillRect(i*100,0,100,620)}ctx.strokeStyle="#c8f5d6";ctx.lineWidth=4;ctx.strokeRect(35,30,1030,560);ctx.beginPath();ctx.moveTo(550,30);ctx.lineTo(550,590);ctx.stroke();ctx.beginPath();ctx.arc(550,310,90,0,Math.PI*2);ctx.stroke();ctx.strokeRect(35,190,145,240);ctx.strokeRect(920,190,145,240);ctx.fillStyle="#eaf5ed";ctx.font="bold 34px sans-serif";ctx.fillText(scoreA+"  -  "+scoreB,510,75);ctx.fillStyle="#e94e54";ctx.beginPath();ctx.arc(playerX,playerY,22,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(ballX,ballY,12,0,Math.PI*2);ctx.fill();ctx.fillStyle="#1b5fae";ctx.beginPath();ctx.arc(790,300,22,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.font="16px sans-serif";ctx.fillText("YOU",playerX-18,playerY-32)}
function loop(){if(!running)return;let s=3.4;if(keys.ArrowUp||keys.w)playerY-=s;if(keys.ArrowDown||keys.s)playerY+=s;if(keys.ArrowLeft||keys.a)playerX-=s;if(keys.ArrowRight||keys.d)playerX+=s;playerX=Math.max(60,Math.min(1040,playerX));playerY=Math.max(55,Math.min(565,playerY));if(Math.hypot(playerX-ballX,playerY-ballY)<38){ballX+=(ballX-playerX)*.08;ballY+=(ballY-playerY)*.08}if(shooting){ballX=Math.min(1060,ballX+9);shooting=false;if(ballX>1035){scoreA++;ballX=550;ballY=310;$("#score").textContent=scoreA+" — "+scoreB}}draw();requestAnimationFrame(loop)}
window.addEventListener("keydown",e=>{keys[e.key]=true;if(e.code==="Space"){shooting=true;e.preventDefault()}});
window.addEventListener("keyup",e=>keys[e.key]=false);
document.querySelectorAll("[data-move]").forEach(b=>{const k={up:"ArrowUp",down:"ArrowDown",left:"ArrowLeft",right:"ArrowRight"}[b.dataset.move];b.onpointerdown=e=>{e.preventDefault();keys[k]=true};["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false))});
$("#shootBtn").onpointerdown=()=>shooting=true;