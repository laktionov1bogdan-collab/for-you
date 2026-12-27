const $ = s => document.querySelector(s);
const button = $('button'), video = $('video'), letter = $('#letter');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
let context, piano;
function prepareMusic(){
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
    context.resume().catch(()=>{});
    piano = fetch('assets/piano.mp3').then(r=>r.arrayBuffer())
      .then(data=>context.decodeAudioData(data)).catch(()=>null);
  } catch { context=null; }
}
async function playMusic(){
  if(!context)return;
  await context.resume();
  const buffer=await piano;
  if(!buffer)return;
  const source=context.createBufferSource();
  source.buffer=buffer;
  source.connect(context.destination);
  source.start();
}
const lines = [
  'Я знаю, что сделал тебе больно.',
  'Я знаю, что разрушил твоё доверие.',
  'И я не ищу себе оправданий.',
  'Если бы я мог вернуться назад,\nя бы поступил иначе.',
  'Я не прошу тебя забыть всё,\nчто произошло.',
];
setTimeout(() => button.disabled = false, 4500);
button.onclick = async () => {
  button.disabled = true;
  prepareMusic();
  document.body.classList.add('watch');
  video.hidden = false;
  // Keep playback inside the tap event for iOS.
  video.play().catch(() => video.controls = true);
  await wait(850);
  video.classList.add('visible');
  await wait(400);
  $('section').hidden = true;
};
video.onended = async () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen();
  video.controls = false;
  video.style.transitionDuration = '2s';
  video.classList.remove('visible');
  document.body.classList.remove('watch');
  await wait(2000);
  video.hidden = true;
  playMusic().catch(()=>{});
  for (const line of lines) {
    letter.textContent = line;
    const duration = line.includes('\n') ? 8500 : 7100;
    await letter.animate([{opacity:0},{opacity:1,offset:.24},
      {opacity:1,offset:.74},{opacity:0}],{duration,easing:'linear'}).finished;
    letter.textContent = '';
    if (line !== lines.at(-1)) await wait(580);
  }
  await wait(3000);
  letter.textContent = 'Навсегда твой Богдан.';
  letter.className = 'signature';
};
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const sky = document.createElement('canvas'), bg = sky.getContext('2d');
const rand = Math.random;
let w,h,drops,beads,last=0;
function resize(){
  const scale = Math.min(devicePixelRatio,2);
  w=canvas.clientWidth; h=canvas.clientHeight;
  canvas.width=sky.width=w*scale;
  canvas.height=sky.height=h*scale;
  ctx.scale(scale,scale);
  bg.scale(scale,scale);
  bg.fillStyle='#080B12';
  bg.fillRect(0,0,w,h);
  function light(x,y,rx,ry,color){
    bg.save();
    bg.translate(x*w,y*h);
    bg.scale(rx*w,ry*h);
    const g=bg.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    bg.fillStyle=g;bg.fillRect(-1,-1,2,2);
    bg.restore();
  }
  light(.35,.47,.77,.71,'#182333');
  light(.10,.74,.45,.32,'#31537188');
  light(.88,.77,.36,.25,'#af5c302e');
  for(let i=0;i<80;i++){
    const x=rand(),r=1+rand()**3*16;
    if(x>.29 && x<.72)continue;
    light(x,.78+(rand()-.5)*.11,r/w,r/h,x>.72?'#ffac6455':'#8bcaff40');
  }
  // Out-of-focus lights refracted through the wet window.
  for(let i=0;i<42;i++){
    const warm=rand()>.48, x=warm?.81+.24*rand():.23*rand()-.05;
    const y=.72+.18*rand(),r=3+rand()**3*29;
    light(x,y,4*r/w,4*r/h,warm?'#ffac6414':'#81caff14');
    const cone=bg.createRadialGradient(x*w,y*h,0,x*w,y*h,r);
    const tint=warm?'241,164,103':'144,196,233';
    for(const [pos,a] of [[0,.09],[.62,.12],[.78,.14],[1,0]])
      cone.addColorStop(pos,'rgba('+tint+','+a+')');
    bg.fillStyle=cone;bg.fillRect(x*w-r,y*h-r,2*r,2*r);
  }
  beads=Array.from({length:Math.round(w*h/1350)},()=>({
    x:rand()*w,y:rand()*h,r:.45+rand()**4*3.4,phase:rand()*20,trail:0
  }));
  const pixels=bg.getImageData(0,0,sky.width,sky.height),data=pixels.data;
  for(let i=0;i<data.length;i+=4){
    const n=(rand()-.5)*7;
    data[i]+=n;data[i+1]+=n;data[i+2]+=n;
  }
  bg.putImageData(pixels,0,0);
  drops=Array.from({length:Math.max(145,w*h/3250)},()=>({
    x:rand()*w,y:rand()*h,z:rand()**2,phase:rand()*6.28
  }));
}
function rain(t){
  requestAnimationFrame(rain);
  if(document.body.classList.contains('watch') && !video.paused && video.currentTime>2)return;
  if(t-last<24)return;
  const dt=Math.min(.06,(t-last)/1000);last=t;
  ctx.drawImage(sky,0,0,w,h);
  for(const d of drops){
    const speed=110+385*d.z,len=3+d.z*17;
    const wind=.065+.024*Math.sin(t*.0005+d.phase);
    d.y+=dt*speed;d.x-=dt*speed*wind;
    if(d.y>h+len){d.y=0;d.x=rand()*w}
    if(d.x<0)d.x+=w;
    const g=ctx.createLinearGradient(0,d.y-len,0,d.y);
    g.addColorStop(0,'#a4cfff00');g.addColorStop(1,'#c7e4ff');
    ctx.globalAlpha=(.065+.15*d.z)*(.75+.25*Math.sin(t*.001+d.phase));
    ctx.strokeStyle=g;ctx.lineWidth=.48+d.z*.62;
    ctx.beginPath();ctx.moveTo(d.x+wind*len,d.y-len);ctx.lineTo(d.x,d.y);ctx.stroke();
  }
  // Surface tension holds small droplets still while heavier ones slip.
  for(const b of beads){
    const slip=b.r>2.65?Math.max(0,Math.sin(t*.0016+b.phase))**6:0;
    const dy=slip*dt*b.r*27;
    b.y+=dy;b.x+=dy*.055*Math.sin(b.y*.21+b.phase);
    b.trail=Math.min(60,b.trail+dy)*Math.exp(-dt*.75);
    if(b.y>h+65){b.y=-5;b.x=rand()*w;b.trail=0}
    const edge=Math.min(1,Math.hypot((b.x/w-.5)*2,(b.y/h-.5)*2));
    ctx.globalAlpha=.12+.62*edge*edge;
    ctx.save();ctx.translate(b.x,b.y);
    if(b.trail>1){
      const tail=ctx.createLinearGradient(0,-b.trail,0,0);
      tail.addColorStop(0,'#a1caff00');tail.addColorStop(1,'#a1caff2a');
      ctx.fillStyle=tail;ctx.fillRect(-.65,-b.trail,1.3,b.trail);
    }
    ctx.scale(b.r,b.r*(1.12+slip*.68));
    const lens=ctx.createRadialGradient(-.2,.35,.04,0,0,1.04);
    lens.addColorStop(0,b.x>w*.7&&b.y>h*.55?'#ffcb9099':'#c6e7ff88');
    lens.addColorStop(.43,'#63809d44');lens.addColorStop(.8,'#020611bc');lens.addColorStop(1,'#b1d1ef36');
    ctx.fillStyle=lens;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e2f1ff88';ctx.beginPath();ctx.ellipse(-.34,-.6,.24,.1,-.55,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha=1;
}
resize();addEventListener('resize',resize);requestAnimationFrame(rain);
