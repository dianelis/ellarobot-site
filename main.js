"use strict";
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const header = $("header"), menu = $("#menu");
function setMenu(expanded) {
  menu.setAttribute("aria-expanded", expanded);
  header.classList.toggle("open", expanded);
}
menu.onclick = () => setMenu(!header.classList.contains("open"));
document.addEventListener("click", e => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && header.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
$$(".accordion details").forEach((el, i, steps) => {
  el.addEventListener("toggle", () => {
    if (el.open) {
      for (const other of steps) if (other !== el) other.open = false;
    }
  });
});

// Give the product a small amount of inertia as it moves through the viewport.
const scene = $(".dream"), charm = $(".pendant");
const product = $(".product"), lens = $(".lens"), stage = $(".stage");
const links = $$("#nav a");
const sections = links.map(link => $(link.hash));
let ticker=0, velocity=0, progress=0, lastTime=0;
function move(t){
  const h = Math.max(1,stage.offsetHeight);
  const target = reduced.matches ? 0 : Math.min(1, Math.max(0, (window.scrollY - scene.offsetHeight) / (h*1.2)));
  const dt = Math.min(1/30,(t-lastTime)/1000);
  lastTime=t;
  velocity += ((target-progress)*132 - velocity*20)*dt;
  progress += dt*velocity;
  if (Math.abs(target-progress)<.0008 && Math.abs(velocity)<.003){
    progress=target;velocity=0;
  }
  product.style.setProperty("--lift",(-progress*6)+"%");
  lens.style.transform=reduced.matches ? "none" : "scale("+(1+Math.min(1,Math.max(0,-lens.getBoundingClientRect().top/h))*.055)+")";
  ticker=progress!==target ? requestAnimationFrame(move) : 0;
}
function scrollState(){
  header.classList.toggle("scrolled",window.scrollY>40);
  let active=-1;
  sections.forEach((section,i)=>{
    if(section.getBoundingClientRect().top<innerHeight*.31)active=i;
  });
  links.forEach((link,i)=>{
    if(i===active)link.setAttribute("aria-current","location");
    else link.removeAttribute("aria-current");
  });
  if(!ticker)ticker=requestAnimationFrame(move);
}
for(const event of ["scroll","resize","hashchange","load"])addEventListener(event,scrollState,{passive:true});
reduced.addEventListener("change",scrollState);
scrollState();

const shades=[
  ["Ultraviolet","#6915e2"],["Lilac","#b39af8"],["Ice Blue","#73b9ff"],
  ["Lagoon","#07c6bf"],["Moonstone","#e3e7fa"],["Midnight","#272050"]
];
// A self-contained illustration of the brush path. Positions are in the
// SVG viewBox, so the wrist and the colored part of the nail align at any size.
const demo=$(".demo"), nail=$(".demo-nail canvas"), replay=$("#replay");
const swatch=$(".demo-nail img"), scan=$(".scan");
const upper=$(".upper-link"), lower=$(".lower-link"), wrist=$(".wrist");

function makeLayer(){
  const canvas=document.createElement("canvas");
  canvas.width=nail.width;canvas.height=nail.height;
  return canvas.getContext("2d",{willReadFrequently:true});
}
const pigment=makeLayer(), mask=makeLayer();
const samples=new Map();
let selected=0, frame=0, ready=false, canRead=true, hasRun=false;
const filters=["none","saturate(.7) brightness(1.6)","hue-rotate(-51deg) brightness(1.6)","hue-rotate(-88deg) brightness(1.62)","saturate(.22) brightness(2.3)","hue-rotate(-16deg) saturate(.55) brightness(.56)"];

// Preserve the specular highlights of the nail when changing the polish.
function prepareColor(){
  if(!canRead){
    nail.style.filter=filters[selected];
    return;
  }
  if(!samples.has(selected)){
    const data=samples.get(0).data;
    const layer=pigment.createImageData(nail.width,nail.height);
    const color=[1,3,5].map(c=>parseInt(shades[selected][1].slice(c,c+2),16));
    for(let i=0;i<data.length;i+=4){
      if(!data[i+3])continue;
      const r=data[i],g=data[i+1],b=data[i+2];
      const glint=Math.min(1,Math.max(0,(g-8)/247));
      const depth=Math.min(1.1,(b*.7+r*.3)/179);
      const pearl=selected===4 ? Math.sin(i/data.length*10)*.07 : 0;
      for(let c=0;c<3;c++){
        layer.data[i+c]=color[c]*(depth+pearl*[1,-1,0][c])*(1-glint)+glint*255;
      }
      layer.data[i+3]=data[i+3];
    }
    samples.set(selected,layer);
  }
  pigment.putImageData(samples.get(selected),0,0);
}

const clamp=n=>Math.min(1,Math.max(0,n));
const ease=n=>n*n*(3-2*n);
// Free edge of each nail and its angle toward the cuticle on hand.svg.
// Coordinates are in the arm's 704 × 500 viewBox, from pinky to thumb.
const template=nail.parentElement;
const surfaces=[
  {x:432, y:263, length:26, width:15, angle:8},
  {x:395, y:290, length:31, width:18, angle:4},
  {x:378, y:326, length:34, width:19, angle:1},
  {x:395, y:366, length:32, width:19, angle:-5},
  {x:478, y:418, length:35, width:20, angle:-21}
].map((surface,index)=>{
  const {x,y,length,width,angle}=surface;
  const box=index ? template.cloneNode(true) : template;
  if(index)demo.insertBefore(box,scan);
  box.style.left=100*x/704+"%";
  box.style.top=100*y/500+"%";
  box.style.width=100*width/704+"%";
  box.style.height=100*length/500+"%";
  box.style.setProperty("--angle",angle+"deg");
  const radians=angle*Math.PI/180;
  return {...surface,cos:Math.cos(radians),sin:Math.sin(radians),ctx:box.querySelector("canvas").getContext("2d")};
});
function project({x,y,cos,sin,length,width},{u,v}){
  const along=v/nail.height*length, across=(.5-u/nail.width)*width;
  return {x:x+along*cos-across*sin, y:y+along*sin+across*cos};
}
function nearNail(point,surface){
  const {x,y,cos,sin,length,width}=surface;
  const dx=point.x-x,dy=point.y-y;
  const along=dx*cos+dy*sin,across=dy*cos-dx*sin;
  return along>=-12 && along<=length+12 && Math.abs(across)<=width/2+10;
}
const scanFrom=Math.min(...surfaces.map(n=>n.x))-10;
const scanTo=Math.max(...surfaces.map(n=>n.x+n.length*n.cos))+10;
const home={x:430,y:208};
let currentTip=home;
const between=(a,b,t,lift=0)=>({
  x:a.x+(b.x-a.x)*ease(t),
  y:a.y+(b.y-a.y)*ease(t)-lift*Math.sin(t*Math.PI)
});

// Solve both joint angles from the brush position, keeping link lengths
// fixed and the camera and brush assembly vertical.
const armGeometry={
  lowerLength:lower.querySelector("rect").width.baseVal.value,
  upperLength:upper.querySelector("rect").width.baseVal.value,
  headScale:.7,
  tipX:36,tipY:150
};
function positionArm({x,y}){
  const {lowerLength:a,upperLength:b,headScale,tipX,tipY}=armGeometry;
  const ax=206,ay=326;
  // Keep the wrist on the arm when a drag reaches beyond both links.
  const ux=x-tipX*headScale-ax,uy=y-tipY*headScale-ay;
  const distance=Math.hypot(ux,uy);
  const d=Math.min(distance,a+b);
  const wx=ax+ux*d/distance,wy=ay+uy*d/distance;
  currentTip={x:wx+tipX*headScale,y:wy+tipY*headScale};
  const shoulder=Math.atan2(uy,ux)-Math.acos(Math.max(-1,Math.min(1,(d*d+a*a-b*b)/(2*a*d))));
  const ex=ax+a*Math.cos(shoulder),ey=ay+a*Math.sin(shoulder);
  const elbow=Math.atan2(wy-ey,wx-ex);
  const degrees=180/Math.PI;
  lower.setAttribute("transform","translate("+ax+" "+ay+") rotate("+(shoulder*degrees)+")");
  upper.setAttribute("transform","translate("+ex+" "+ey+") rotate("+(elbow*degrees)+")");
  wrist.setAttribute("transform","translate("+wx+" "+wy+") scale("+headScale+")");
}
// Two adjacent sweeps cover a nail. Lift between sweeps and reach across
// to the next fingertip without dragging the brush across the rest.
function brushPoint(pass,t){
  const side=pass===0?-1:1;
  const offset=79-74*Math.pow(t,3)-23*Math.pow(1-t,9);
  return {u:nail.width/2+side*offset,v:nail.height-20-719*t};
}
const scanTime=725, returnTime=420, sweepTime=325;
const strokes=surfaces.flatMap(surface=>[0,1].map(pass=>({
  surface,pass,travel:pass===1?165:surface===surfaces[0]?340:265,
  start:project(surface,brushPoint(pass,0)),end:project(surface,brushPoint(pass,1))
})));
let activeStroke=0, strokeStart=0;
function fillNail({ctx}){
  ctx.clearRect(0,0,nail.width,nail.height);
  ctx.drawImage(pigment.canvas,0,0);
}
function paintSweep({surface,pass},fraction){
  const {ctx}=surface;
  // Keep each stroke's wet edge at the brush. Only the current sample
  // is repainted per frame, using a shared full-resolution polish texture.
  mask.clearRect(0,0,nail.width,nail.height);
  mask.lineWidth=211;mask.lineCap=mask.lineJoin="round";mask.strokeStyle="white";
  for(let i=0;i<=pass;i++){
    const t=i===pass ? fraction : 1;
    mask.save();
    mask.beginPath();
    mask.rect(0,brushPoint(i,t).v-16,nail.width,nail.height);
    mask.clip();
    mask.beginPath();
    for(let k=0;k<=34;k++){
      const pt=brushPoint(i,Math.min(k/34,t));
      mask.lineTo(pt.u,pt.v);
      if(k/34>=t)break;
    }
    mask.stroke();mask.restore();
  }
  fillNail(surface);
  ctx.globalCompositeOperation="destination-in";
  ctx.drawImage(mask.canvas,0,0);
  ctx.globalCompositeOperation="source-over";
  positionArm(project(surface,brushPoint(pass,fraction)));
}
function coat(elapsed){
  // Complete all skipped strokes too, e.g. when resuming a background tab.
  while(activeStroke<strokes.length){
    const stroke=strokes[activeStroke];
    const ms=elapsed-strokeStart;
    const {travel,pass,surface,start}=stroke;
    if(ms<travel){
      const from=activeStroke ? strokes[activeStroke-1].end : home;
      positionArm(between(from,start,ms/travel,pass===1?28:42));
      return false;
    }
    if(ms<travel+sweepTime){
      paintSweep(stroke,ease((ms-travel)/sweepTime));
      return false;
    }
    if(pass===1)fillNail(surface);
    else paintSweep(stroke,1);
    strokeStart+=travel+sweepTime;
    activeStroke++;
  }
  const progress=clamp((elapsed-strokeStart)/returnTime);
  positionArm(between(strokes[strokes.length-1].end,home,progress,18));
  return progress===1;
}
function phase(label){
  if(replay.firstElementChild.textContent!==label)replay.firstElementChild.textContent=label;
}
function finishPainting(){
  cancelAnimationFrame(frame);frame=0;
  scan.style.opacity=0;positionArm(home);
  if(ready)surfaces.forEach(fillNail);
  demo.classList.remove("running");
  replay.disabled=false;phase("Replay");
}
function runDemo(){
  if(!ready)return;
  if(steering){
    arm.releasePointerCapture(steering.id);
    steering=null;
    arm.classList.remove("steering");
  }
  hasRun=true;
  cancelAnimationFrame(frame);
  prepareColor();
  if(reduced.matches){finishPainting();return}
  demo.classList.add("running");
  positionArm(home);
  activeStroke=0;strokeStart=0;
  for(const {ctx} of surfaces)ctx.clearRect(0,0,nail.width,nail.height);
  replay.disabled=true;phase("Mapping nails…");
  const start=performance.now();
  function tick(now){
    const ms=now-start;
    if(ms<scanTime){
      const t=clamp(ms/scanTime);
      const x=scanFrom+(scanTo-scanFrom)*ease(t);
      scan.style.left=100*x/704+"%";
      scan.style.opacity=Math.min(1,5*Math.sin(t*Math.PI));
    }else{
      scan.style.opacity=0;phase("Painting…");
      if(coat(ms-scanTime)){finishPainting();return}
    }
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
function pick(i){
  selected=i;
  const [name,value]=shades[i];
  $("#shade-name").textContent=name;
  $(".colors").style.setProperty("--tone",value);
  demo.style.setProperty("--tone",value);
  $$(".sample").forEach((button,j)=>button.setAttribute("aria-pressed",j===i));
  demo.setAttribute("aria-label","Ella Robot painting all five nails on a hand in "+name+".");
  runDemo();
}

// Measure the droplet itself so grabbing the cap, tilting the brush and
// scrolling the page all leave the stroke in the right place.
function polishTrail(brush,tip){
  const canvas=$(".polish-trail");
  const ctx=canvas.getContext("2d");
  let prev, width, fade, direction, length, radius;
  function point(){
    const drop=tip.getBoundingClientRect(), area=canvas.getBoundingClientRect();
    return {x:drop.left-area.left,y:drop.top-area.top};
  }
  function start(){
    prev=point();
    width=Math.max(12,brush.offsetWidth*.47);
    direction=null;
    length=0;
    radius=.32*width;
  }
  function paint(){
    const next=point(), dx=next.x-prev.x, dy=next.y-prev.y;
    const distance=Math.hypot(dx,dy);
    if(distance<.5)return;
    if(fade){
      fade.cancel();
      fade=null;
    }
    if(!canvas.width){
      const scale=Math.min(devicePixelRatio,2,4096/Math.max(canvas.clientWidth,canvas.clientHeight));
      canvas.width=Math.round(canvas.clientWidth*scale);
      canvas.height=Math.round(canvas.clientHeight*scale);
      ctx.scale(scale,scale);
      ctx.lineCap="round";
      canvas.classList.add("painting");
    }
    // A flat brush fans out on a downstroke and narrows as it sweeps
    // sideways. Blend turns in short steps to keep the wet edge continuous.
    const target=Math.atan2(dy,dx);
    direction??=target;
    const count=Math.min(600,Math.ceil(distance/1.6)), step=distance/count;
    const turn=1-Math.exp(-step/(width*.35));
    for(let i=0;i<count;i++){
      const x=prev.x+dx*i/count, y=prev.y+dy*i/count;
      direction+=Math.atan2(Math.sin(target-direction),Math.cos(target-direction))*turn;
      const across=Math.sin(direction-.48);
      const spread=width*(.27+.25*across*across);
      radius+=(spread-radius)*turn;
      length+=step;
      const nx=-Math.sin(direction)*radius, ny=Math.cos(direction)*radius;
      const polish=ctx.createLinearGradient(x-nx,y-ny,x+nx,y+ny);
      const shine=.18+.05*Math.sin(length/width);
      polish.addColorStop(0,"#400c5e");
      polish.addColorStop(.055,"#681b93");
      polish.addColorStop(shine-.045,"#8e35ba");
      polish.addColorStop(shine,"#e2a5ff");
      polish.addColorStop(shine+.035,"#8323b2");
      polish.addColorStop(.36,"#651397");
      polish.addColorStop(.41,"#731fa8");
      polish.addColorStop(.47,"#621692");
      polish.addColorStop(.73,"#4a0d6a");
      polish.addColorStop(.88,"#65178e");
      polish.addColorStop(.92,"#571078");
      polish.addColorStop(.96,"#791fa5");
      polish.addColorStop(1,"#400c5e");
      ctx.strokeStyle=polish;
      ctx.lineWidth=radius*2;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+dx/count,y+dy/count);
      ctx.stroke();
    }
    prev=next;
  }
  function finish(){
    if(!canvas.width || fade)return;
    fade=canvas.animate([{opacity:1},{opacity:0}],{delay:1700,duration:reduced.matches?0:1350,easing:"ease-in-out"});
    fade.onfinish=()=>{
      canvas.width=canvas.height=0;
      canvas.classList.remove("painting");
      fade=null;
    };
  }
  return {start,paint,finish};
}

// Keep the resting positions in CSS. Pointer displacement is layered over
// the floating animation so a throw never changes the page layout.
function makeMovable(handle, shade) {
  const isPod = shade !== undefined;
  const art = isPod ? handle.firstElementChild : handle;
  const isRobot = handle === product;
  const tip=art.querySelector(".brush-tip");
  const trail=tip && polishTrail(art,tip);
  const tilt = isRobot ? 5 : 15;
  // One picture frame is rotated. Translate its decorations in screen axes.
  const frameAngle = parseFloat(getComputedStyle(handle.parentElement).rotate) || 0;
  const local = -frameAngle * Math.PI / 180;
  const base = parseFloat(getComputedStyle(art).rotate) || 0;
  let x=0, y=0, vx=0, vy=0, last=0, raf=0, grip=null, moved=false;
  art.classList.add("movable");

  function render(){
    art.style.setProperty("--drag-x", x+"px");
    art.style.setProperty("--drag-y", y+"px");
    // Keep the brush steady during a stroke, even on a fast direction change.
    if(!reduced.matches){
      const rotation=trail && grip ? 4*Math.tanh(x/190) : tilt*Math.tanh(x/190 + vx/1800);
      art.style.rotate=base+rotation+"deg";
    }
  }
  function reset(){
    cancelAnimationFrame(raf);
    raf=x=y=vx=vy=0;
    art.classList.remove("in-motion","held");
    art.style.removeProperty("--drag-x");
    art.style.removeProperty("--drag-y");
    art.style.removeProperty("rotate");
  }
  function spring(now){
    const dt = Math.min(.032, Math.max(0,(now-last)/1000));
    last = now;
    const k = isRobot ? 95 : 146, damping = isRobot ? 12 : 14;
    vx -= (k*x+damping*vx)*dt;
    vy -= (k*y+damping*vy)*dt;
    x += vx*dt;
    y += vy*dt;
    if(reduced.matches || (Math.hypot(x,y)<.25 && Math.hypot(vx,vy)<3)){
      reset();
      return;
    }
    render();
    raf=requestAnimationFrame(spring);
  }
  function release(){
    if(reduced.matches){reset();return}
    cancelAnimationFrame(raf);
    art.classList.add("in-motion");
    art.classList.remove("held");
    last=performance.now();
    raf=requestAnimationFrame(spring);
  }
  function nudge(dx=1,dy=-1){
    if(grip || reduced.matches)return;
    vx=dx*(isRobot ? 420 : 300);
    vy=dy*(isRobot ? 540 : 350);
    release();
  }
  function overRobot(e){
    const r=demo.getBoundingClientRect();
    return e.clientX>=r.left-14 && e.clientX<=r.right+14 &&
      e.clientY>=r.top-12 && e.clientY<=r.bottom+14;
  }
  function follow(e){
    if(!grip || e.pointerId!==grip.id)return;
    const dx=e.clientX-grip.cx,dy=e.clientY-grip.cy;
    if(!moved && Math.hypot(dx,dy)<5)return;
    moved=true;
    const px=grip.x+dx*Math.cos(local)-dy*Math.sin(local);
    const py=grip.y+dy*Math.cos(local)+dx*Math.sin(local);
    const dt=Math.max(9,e.timeStamp-last)/1000;
    const speed=Math.max(1,Math.hypot(px-x,py-y)/dt/1350);
    vx=(px-x)/dt/speed;
    vy=(py-y)/dt/speed;
    x=px;y=py;
    last=e.timeStamp;
    render();
    trail?.paint();
    if(isPod)demo.classList.toggle("receiving",overRobot(e));
    if(isRobot)stage.classList.add("explored");
  }
  function end(e){
    if(!grip || e.pointerId!==grip.id)return;
    const dropped=e.type==="pointerup";
    if(dropped && (e.clientX!==grip.px || e.clientY!==grip.py))follow(e);
    grip=null;
    trail?.finish();
    if(isPod){
      demo.classList.remove("receiving");
      if(dropped && moved && overRobot(e))pick(shade);
    }
    if(!moved && dropped && !isPod && !isRobot)nudge();
    else{
      if(e.timeStamp-last>80 || !dropped)vx=vy=0;
      release();
    }
  }
  handle.addEventListener("pointerdown",e=>{
    if(!e.isPrimary || e.button!==0 || grip)return;
    cancelAnimationFrame(raf);
    grip={id:e.pointerId,cx:e.clientX,cy:e.clientY,px:e.clientX,py:e.clientY,x,y};
    handle.setPointerCapture(e.pointerId);
    moved=false;vx=vy=0;last=e.timeStamp;
    art.classList.add("in-motion","held");
    trail?.start();
    if(isPod)demo.style.setProperty("--hover-tone",shades[shade][1]);
  });
  handle.addEventListener("pointermove",e=>{
    if(grip && e.pointerId===grip.id){
      grip.px=e.clientX;grip.py=e.clientY;
      follow(e);
    }
  });
  for(const type of ["pointerup","pointercancel","lostpointercapture"])handle.addEventListener(type,end);
  if(isRobot || isPod)handle.addEventListener("click",e=>{
    // Native buttons still activate on a tap, Enter or Space. A drag only
    // chooses a pod if the user actually dropped it on the illustration.
    if(e.detail && moved)return;
    if(isPod)pick(shade);
    else nudge();
  });
  if(isRobot)handle.addEventListener("keydown",e=>{
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(dir){e.preventDefault();nudge(...dir)}
  });
}
$$(".float,.jewel,.mini-pod,.product").forEach(item=>makeMovable(item));

// Directly guide the brush in the same coordinate system as the demo.
// The upper and lower links stay joined as the brush follows the pointer.
const arm=$(".painter");
let steering=null;
arm.addEventListener("pointerdown",e=>{
  if(!ready || !e.isPrimary || e.button!==0 || steering)return;
  arm.setPointerCapture(e.pointerId);
  steering={id:e.pointerId,x:e.clientX,y:e.clientY,tip:currentTip,ratio:704/arm.getBoundingClientRect().width};
  hasRun=true;
  cancelAnimationFrame(frame);
  scan.style.opacity=0;
  arm.classList.add("steering");
  replay.disabled=true;phase("Moving…");
});
arm.addEventListener("pointermove",e=>{
  if(e.pointerId!==steering?.id)return;
  const {x,y,tip,ratio}=steering;
  positionArm({
    x:Math.min(650,Math.max(scanFrom,tip.x+(e.clientX-x)*ratio)),
    y:Math.min(430,Math.max(206,tip.y+(e.clientY-y)*ratio))
  });
});
function releaseArm(e){
  if(e.pointerId!==steering?.id)return;
  const tap=Math.hypot(e.clientX-steering.x,e.clientY-steering.y)<5;
  const from=currentTip;
  const overNails=surfaces.some(n=>nearNail(from,n));
  const repaint=e.type==="pointerup" && (tap || overNails || demo.classList.contains("running"));
  steering=null;
  arm.classList.remove("steering");
  if(reduced.matches){finishPainting();return}
  const start=performance.now();
  function returnHome(now){
    const t=clamp((now-start)/355);
    positionArm(between(from,home,t,12));
    if(t<1)frame=requestAnimationFrame(returnHome);
    else if(repaint)runDemo();
    else finishPainting();
  }
  frame=requestAnimationFrame(returnHome);
}
for(const type of ["pointerup","pointercancel","lostpointercapture"])arm.addEventListener(type,releaseArm);

shades.forEach(([name],i)=>{
  const button=document.createElement("button");
  button.type="button";button.className="sample";button.title=name;
  button.setAttribute("aria-label",name);button.setAttribute("aria-pressed",i===0);
  const art=document.createElement("i");
  art.className="pod-art";
  art.setAttribute("aria-hidden","true");
  button.append(art);
  $(".palette").append(button);
  makeMovable(button,i);
});
replay.onclick=runDemo;
reduced.addEventListener("change",finishPainting);
function setupDemo(){
  pigment.drawImage(swatch,0,0);
  try{
    samples.set(0,pigment.getImageData(0,0,nail.width,nail.height));
  }catch(error){
    // Direct file previews can restrict reads of local images.
    if(error.name!=="SecurityError")throw error;
    canRead=false;
  }
  ready=true;prepareColor();finishPainting();
  const observer=new IntersectionObserver(([entry])=>{
    if(entry.intersectionRatio>=.68){
      if(!hasRun)runDemo();
      observer.disconnect();
    }
  },{threshold:[.68]});
  observer.observe(demo);
}
if(swatch.complete&&swatch.naturalWidth)setupDemo();
else swatch.addEventListener("load",setupDemo,{once:true});

const form = $(".waitlist form"), email = $("#email"), message=$(".message");
const endpoint = "https://script.google.com/macros/s/AKfycbyfdwbYHLM8qfSGp3HO0lx72WEPYbyt4m9-qlAHxDPMWfMu85XzRWAF2B2L9A9Csjl-/exec";
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const addr=email.value.trim(), button=form.querySelector("button");
  if(button.disabled || form.querySelector(".hp").value)return;
  if(!email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)){
    message.textContent="Please enter a valid email address.";
    email.setAttribute("aria-invalid",true);email.focus();return;
  }
  email.removeAttribute("aria-invalid");
  button.disabled=true;email.readOnly=true;button.textContent="Joining…";message.textContent="";
  const request=new AbortController();
  const timer=setTimeout(()=>request.abort(),18000);
  try{
    const res=await fetch(endpoint,{method:"POST",body:JSON.stringify({email:addr,source:"ellarobot-footer",page:location.pathname}),signal:request.signal});
    if(!res.ok || !(await res.json()).ok)throw new Error();
    message.textContent="You’re on the list! We’ll be in touch when Ella Robot launches.";
    form.reset();
  }catch{
    message.innerHTML='Couldn’t confirm signup. Try again or <a href="mailto:d.insua@columbia.edu?subject=Ella%20Robot%20waitlist">email us</a>.';
  }finally{
    clearTimeout(timer);button.disabled=false;email.readOnly=false;button.textContent="Join the waitlist";
  }
});

// The charm pivots on the point where its chain meets the top of the page.
for(let i=0;i<5;i++){
  const link=document.createElement("i");
  link.style.bottom=i*20+"%";
  $(".links").append(link);
}
const stars=[[6,25,27],[12,38,12],[17,52,42],[28,18,24],[30,37,15],[33,74,35],[39,24,38],[62,15,16],[66,27,50],[73,57,25],[89,18,32],[96,35,17],[88,56,35],[79,76,16],[6,80,40],[22,84,16],[92,86,21],[38,12,15],[69,47,12],[14,18,12],[18,76,14],[58,76,11],[10,55,16],[27,61,28],[74,34,12],[60,30,13],[82,22,12],[48,32,16],[93,71,17]];
$$(".sparkles").forEach((box,j)=>{
  for(const [i,[x,y,w]] of stars.entries()){
    if(j && x>22 && x<78 && y>20 && y<62)continue;
    const star=document.createElement("i");
    star.style.cssText="left:"+x+"%;top:"+y+"%;width:clamp(6px,"+(w*.083)+"vw,"+w+"px);animation-delay:-"+(i*.77)+"s;animation-duration:"+(3.2+i%5*.57)+"s";
    if(i%6===5)star.style.setProperty("--twinkle","#c5aeff");
    box.append(star);
  }
});
let angle=0,omega=0,time=0,held=false,origin,holdAngle,lastX,lastEvent;
let animation=0,visible=true,cursorX=0,cursorY=0,offsetX=0,offsetY=0;
const props=$$(".dream .float");
function animateCharm(now){
  const dt=Math.min(.032,(now-time)/1000);time=now;
  if(!held){
    const target=.014*Math.sin(now*.00112)+cursorX*.023;
    omega+=(15*(target-angle)-2.15*omega)*dt;
    angle+=omega*dt;
  }
  offsetX+=(cursorX-offsetX)*dt*4;
  offsetY+=(cursorY-offsetY)*dt*4;
  charm.style.transform="rotate("+angle+"rad)";
  props.forEach((el,i)=>{
    const k=[15,-12,10,-19][i];
    el.style.setProperty("--dx",offsetX*k+"px");
    el.style.setProperty("--dy",offsetY*k+"px");
  });
  animation=requestAnimationFrame(animateCharm);
}
function syncMotion(){
  cancelAnimationFrame(animation);
  if(reduced.matches){
    angle=omega=0;charm.style.transform="none";
    props.forEach(el=>{el.style.removeProperty("--dx");el.style.removeProperty("--dy")});
  } else if(visible) animation=requestAnimationFrame(animateCharm);
}
new IntersectionObserver(([e])=>{visible=e.isIntersecting;syncMotion()}).observe(scene);
reduced.addEventListener("change",syncMotion);
scene.addEventListener("pointermove",e=>{
  if(e.pointerType!=="mouse"||held||reduced.matches)return;
  cursorX=e.clientX/innerWidth*2-1;cursorY=e.clientY/innerHeight*2-1;
});
scene.addEventListener("pointerleave",()=>{cursorX=cursorY=0});
charm.addEventListener("pointerdown",e=>{
  if(reduced.matches||e.button!==0||!e.isPrimary)return;
  held=true;charm.setPointerCapture(e.pointerId);
  lastX=origin=e.clientX;lastEvent=e.timeStamp;holdAngle=angle;omega=0;
});
charm.addEventListener("pointermove",e=>{
  if(!held||!e.isPrimary)return;
  const length=charm.clientHeight*.72;
  angle=.42*Math.tanh((holdAngle-(e.clientX-origin)/length)/.42);
  omega=Math.max(-1.2,Math.min(1.2,(lastX-e.clientX)*1000/Math.max(12,e.timeStamp-lastEvent)/length));
  lastEvent=e.timeStamp;lastX=e.clientX;
});
charm.addEventListener("lostpointercapture",e=>{
  held=false;
  if(e.timeStamp-lastEvent>90)omega=0;
  if(Math.abs(lastX-origin)<4)omega=.49;
});
