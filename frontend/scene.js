// 세무사 메인 화면: 감나무가 자라고, 감을 당기면 가지에서 떨어져 더하는 바구니와 빼는 바구니로 나뉜다.
// 나무와 잎은 캔버스에, 감 이름은 버튼으로 두어 키보드로도 딸 수 있다. 움직임이 잦아들면 계산을 멈춘다.
const $=s=>document.querySelector(s)
const hero=$('.hero'),canvas=$('#scene'),box=$('.orchard'),fruits=$('#fruits'),again=$('#again')
const MAX_PIXELS=1.8e6,GROW=1.7,GRAVITY=1900,MINUS='상속재산에서 뺍니다'
const SPOTS=[[.13,.21],[.38,.11],[.67,.13],[.92,.24],[.04,.46],[.31,.38],[.71,.42],[.98,.52]]
const LEAVES=['#2b5f46','#3f7a54','#7d8f3a','#c98a2b','#d9742b','#b8502a']
const INK='#173229'
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,k)=>a+(b-a)*k
const seeded=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}

function start({items,choose}){
 const x=canvas.getContext('2d')
 const wood=document.createElement('canvas'),crown=document.createElement('canvas')
 let size={w:1,h:1,ratio:1},area,floor,r=46,limbs=[],leaves=[],falling=[],balls=[],baskets=[],clock=0,last=0,running=false,seen=true,held=null,wind=0,grown=0,pointer=null
 const buttons=items.map((item,index)=>{
  const b=document.createElement('button');b.type='button';b.textContent=item.title
  b.addEventListener('pointerdown',event=>{
   if(event.button)return
   event.preventDefault();b.focus({preventScroll:true});b.setPointerCapture(event.pointerId)
   if(balls[index].state==='hang'){held={index,moved:0,...place(event)};wake()}
   choose(index);mark(index)
  })
  b.addEventListener('pointermove',event=>{
   if(held?.index!==index)return
   const at=place(event);held={...held,...at,moved:held.moved+Math.hypot(at.x-held.x,at.y-held.y)}
   const ball=balls[index]
   if(Math.hypot(at.x-ball.ax,at.y-ball.ay)>r*3.6)pluck(index)
   wake()
  })
  const release=()=>{if(held?.index!==index)return;const tap=held.moved<8;held=null;if(tap)pluck(index);wake()}
  b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release)
  b.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(index);mark(index);pluck(index);wake()}})
  return b
 })
 fruits.replaceChildren(...buttons)
 const mark=index=>buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
 const place=event=>{const at=hero.getBoundingClientRect();return {x:event.clientX-at.left,y:event.clientY-at.top}}

 function pluck(index){
  const ball=balls[index]
  if(ball.state!=='hang')return
  if(held?.index===index)held=null
  balls=balls.map((b,i)=>i===index?{...b,state:'drop',vx:clamp(b.vx,-500,500),vy:clamp(b.vy,-700,500)}:b)
  shed(ball.ax,ball.ay,16);wind+=(Math.random()-.5)*2
  again.hidden=false
 }
 function shed(px,py,count){
  falling=[...falling,...Array.from({length:count},()=>({x:px+(Math.random()-.5)*r*3,y:py+(Math.random()-.5)*r*2,vx:(Math.random()-.5)*120,vy:-Math.random()*80,a:Math.random()*7,s:.6+Math.random()*.7,c:LEAVES[Math.floor(Math.random()*6)],p:Math.random()*7}))].slice(-160)
 }

 const bend=(a,c,b,t)=>[(1-t)**2*a[0]+2*(1-t)*t*c[0]+t*t*b[0],(1-t)**2*a[1]+2*(1-t)*t*c[1]+t*t*b[1]]
 function plant(){
  const random=seeded(8),{x:left,y:top,w,h}=area
  const at=(u,v)=>[left+u*w,top+v*h],root=[left+w*.52,floor],crownAt=at(.5,.36)
  limbs=[];leaves=[]
  const limb=(a,c,b,from,to,begin,end)=>limbs.push({a,c,b,from,to,begin,end})
  limb(root,at(.45,.72),crownAt,w*.075,w*.04,0,.35)
  for(const side of [-1,1])limb([root[0]+side*w*.018,floor-h*.05],[root[0]+side*w*.03,floor-h*.008],[root[0]+side*w*.1,floor+3],w*.03,w*.006,0,.2)
  const twig=(p,angle,length,width,begin,depth)=>{
   const turn=angle+(random()-.5)*.7,end=[p[0]+Math.cos(turn)*length,p[1]+Math.sin(turn)*length*.85]
   limb(p,[mix(p[0],end[0],.5)+(random()-.5)*length*.3,mix(p[1],end[1],.5)+(random()-.5)*length*.3],end,width,width*.4,begin,begin+.18)
   const near=depth?6:9
   for(let i=0;i<near;i++)leaves.push({x:end[0]+(random()-.5)*r*1.9,y:end[1]+(random()-.5)*r*1.5,a:random()*7,s:.65+random()*.8,c:LEAVES[Math.floor(random()**1.2*6)],begin:begin+.2+random()*.25})
   if(depth)for(let i=0;i<2;i++)twig(end,turn+(i?.55:-.55),length*.72,width*.55,begin+.12,depth-1)
  }
  items.forEach((_,i)=>{
   const [,v]=SPOTS[i],tip=[balls[i].ax,balls[i].ay],from=bend(root,at(.45,.72),crownAt,clamp(.62+(.4-v)*.7,.45,1))
   const control=[mix(from[0],tip[0],.45),Math.min(from[1],tip[1])-h*(.02+random()*.07)+(v>.3?h*.05:0)]
   limb(from,control,tip,w*.026,w*.007,.25,.62)
   for(const t of [.38,.5,.62,.74,.86,1]){
    const p=bend(from,control,tip,t),dir=Math.atan2(tip[1]-from[1],tip[0]-from[0])
    twig(p,dir+(random()<.5?-1:1)*(.5+random()*.8),r*(.75+random()*.7),w*.007,.3+t*.3,random()<.75?1:0)
   }
  })
  // 잎은 감 이름을 가리지 않게 비운다.
  leaves=leaves.filter(leaf=>balls.every(b=>Math.hypot(leaf.x-b.ax,leaf.y-b.ay-r*1.5)>r*1.02))
 }
 function leafShape(g,{x:px,y:py,a,s,c}){
  const n=r*.34*s,cos=Math.cos(a)*n,sin=Math.sin(a)*n
  g.fillStyle=c;g.beginPath();g.moveTo(px-cos,py-sin)
  g.quadraticCurveTo(px+sin*.8,py-cos*.8,px+cos,py+sin);g.quadraticCurveTo(px-sin*.8,py+cos*.8,px-cos,py-sin);g.fill()
 }
 function grow(progress){
  const g=wood.getContext('2d'),f=crown.getContext('2d')
  for(const c of [g,f]){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,wood.width,wood.height);c.setTransform(size.ratio,0,0,size.ratio,0,0)}
  g.fillStyle=INK
  for(const {a,c,b,from,to,begin,end} of limbs){
   const k=clamp((progress-begin)/(end-begin),0,1);if(!k)continue
   const steps=14,up=[],down=[]
   for(let i=0;i<=steps;i++){
    const t=i/steps*k,p=bend(a,c,b,t),q=bend(a,c,b,Math.min(1,t+.02)),o=t+.02>1?bend(a,c,b,t-.02):p,e=t+.02>1?p:q
    const angle=Math.atan2(e[1]-o[1],e[0]-o[0])+Math.PI/2,half=mix(from,to,t)/2*(k<1?mix(1,.3,i/steps):1)
    up.push([p[0]+Math.cos(angle)*half,p[1]+Math.sin(angle)*half]);down.unshift([p[0]-Math.cos(angle)*half,p[1]-Math.sin(angle)*half])
   }
   g.beginPath();[...up,...down].forEach(([px,py],i)=>i?g.lineTo(px,py):g.moveTo(px,py));g.fill()
   const tip=bend(a,c,b,k);g.beginPath();g.arc(...tip,mix(from,to,k)/2,0,7);g.fill()
  }
  for(const leaf of leaves){const k=clamp((progress-leaf.begin)/.16,0,1);if(k)leafShape(f,{...leaf,s:leaf.s*k})}
 }
 function layout(){
  const kinds=[items.map((_,i)=>i).filter(i=>items[i].fields.effect!==MINUS),items.map((_,i)=>i).filter(i=>items[i].fields.effect===MINUS)]
  const d=r*1.86,wide=area.w>480?4:3
  const cols=kinds.map(list=>clamp(list.length,1,wide)),spans=cols.map(n=>n*d+r*.5)
  const starts=[area.x+2,area.x+area.w-spans[1]-2]
  baskets=kinds.map((list,k)=>({x:starts[k],w:spans[k],h:r*1.25,label:k?'뺍니다':'더합니다',list}))
  const slots={}
  baskets.forEach((basket,k)=>{let row=0,col=0,room=cols[k];for(const i of basket.list){slots[i]={sx:basket.x+basket.w/2+(col-(room-1)/2)*d,sy:floor-basket.h*1.3-row*d*.84};if(++col>=room){col=0;row++;room=Math.max(1,room-1)}}})
  balls=items.map((_,i)=>{const [u,v]=SPOTS[i],ax=clamp(area.x+u*area.w,r+4,size.w-r-4),ay=area.y+v*area.h,old=balls[i],kept=old&&old.state!=='hang';return {ax,ay,x:kept?slots[i].sx:ax,y:kept?slots[i].sy:ay+r*1.5,vx:0,vy:0,turn:0,state:kept?'kept':'hang',...slots[i]}})
 }
 function simulate(dt){
  wind*=Math.exp(-dt*1.6)
  balls=balls.map((ball,index)=>{
   let {x:px,y:py,vx,vy,turn,state,ax,ay,sx,sy}=ball
   if(state==='kept')return ball
   if(state==='fly'){
    const t=Math.min(1,ball.t+dt/.62)
    return {...ball,t,x:mix(ball.fx,sx,t),y:mix(ball.fy,sy,t)-Math.sin(t*Math.PI)*r*3.4,turn:mix(ball.ft,0,t),state:t===1?'kept':'fly'}
   }
   if(held?.index===index){
    const k=1-Math.exp(-dt*22),nx=mix(px,held.x,k),ny=mix(py,held.y,k)
    return {...ball,x:nx,y:ny,vx:(nx-px)/dt*.5,vy:(ny-py)/dt*.5}
   }
   vy+=GRAVITY*dt
   if(state==='hang'){
    vx+=wind*(170+index%3*50)*dt
    const dx=px-ax,dy=py-ay,far=Math.hypot(dx,dy)||1,over=far-r*1.5
    if(over>0){const pull=over*420*dt;vx-=dx/far*pull;vy-=dy/far*pull}
    const drag=Math.exp(-dt*1.9);vx*=drag;vy*=drag*(over>0?Math.exp(-dt*5):1)
   }
   px+=vx*dt;py+=vy*dt
   if(state==='hang')turn=(px-ax)/r*-14
   else{
    turn+=vx*dt/r*40
    if(py>floor-r*.9){py=floor-r*.9;return {...ball,x:px,y:py,state:'fly',t:0,fx:px,fy:py,ft:turn%360}}
   }
   return {...ball,x:px,y:py,vx,vy,turn}
  })
  falling=falling.flatMap(leaf=>{
   if(leaf.y>floor+4){const life=(leaf.life??2.4)-dt;return life>0?[{...leaf,life}]:[]}
   const sway=Math.sin(clock*3+leaf.p)
   const vx=mix(leaf.vx,sway*70+wind*130,1-Math.exp(-dt*2)),vy=mix(leaf.vy,95+Math.cos(clock*3+leaf.p)*35,1-Math.exp(-dt*2))
   return [{...leaf,vx,vy,x:leaf.x+vx*dt,y:leaf.y+vy*dt,a:leaf.a+dt*(1.2+sway)}]
  })
 }
 function fruit({x:px,y:py,turn},on){
  x.save();x.translate(px,py);x.rotate(turn*Math.PI/180)
  x.fillStyle=on?'#8c3006':'#c64c17';x.beginPath();x.moveTo(-r,-r*.1);x.bezierCurveTo(-r*1.03,-r*.8,-r*.45,-r*.9,0,-r*.82);x.bezierCurveTo(r*.45,-r*.9,r*1.03,-r*.8,r,-r*.1);x.bezierCurveTo(r,r*.62,r*.46,r*.94,0,r*.92);x.bezierCurveTo(-r*.46,r*.94,-r,r*.62,-r,-r*.1);x.fill()
  x.fillStyle='rgba(255,226,190,.55)';x.beginPath();x.ellipse(-r*.52,-r*.34,r*.12,r*.24,.6,0,7);x.fill()
  x.fillStyle='#2b5f46';x.beginPath();for(let i=0;i<4;i++){const a=i*Math.PI/2+.2;x.moveTo(0,-r*.74);x.quadraticCurveTo(Math.cos(a-.5)*r*.5,-r*.74+Math.sin(a-.5)*r*.26,Math.cos(a)*r*.62,-r*.74+Math.sin(a)*r*.3);x.quadraticCurveTo(Math.cos(a+.5)*r*.5,-r*.74+Math.sin(a+.5)*r*.26,0,-r*.74)}x.fill()
  x.restore()
 }
 function basketBack({x:bx,w}){x.fillStyle='#5b3d22';x.beginPath();x.ellipse(bx+w/2,floor-r*1.2,w/2,r*.24,0,0,7);x.fill()}
 function basketFront({x:bx,w,h,label}){
  const top=floor-h,lip=r*.1
  x.fillStyle='#8a5f36';x.beginPath();x.moveTo(bx,top);x.quadraticCurveTo(bx+w/2,top+r*.5,bx+w,top);x.lineTo(bx+w-r*.24,floor);x.lineTo(bx+r*.24,floor);x.fill()
  x.strokeStyle='#6f4a28';x.lineWidth=2;x.beginPath();for(let i=1;i<w/14;i++){const k=i*14/w;x.moveTo(bx+k*w,top+Math.sin(k*Math.PI)*r*.25+lip);x.lineTo(bx+r*.24+k*(w-r*.48),floor)}x.stroke()
  x.strokeStyle='#5b3d22';x.lineWidth=lip*1.6;x.lineCap='round';x.beginPath();x.moveTo(bx,top);x.quadraticCurveTo(bx+w/2,top+r*.5,bx+w,top);x.stroke()
  x.font=`700 ${Math.max(16,r*.4)}px Hahmlet,serif`;x.textAlign='center';x.textBaseline='middle'
  const tag=x.measureText(label).width+r*.5
  x.fillStyle='#f6f3ec';x.fillRect(bx+w/2-tag/2,floor-r*.76,tag,r*.62);x.fillStyle=INK;x.fillText(label,bx+w/2,floor-r*.44)
 }
 function draw(){
  const {w,h,ratio}=size,active=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
  x.setTransform(ratio,0,0,ratio,0,0);x.clearRect(0,0,w,h)
  x.fillStyle='#f1dcb6';x.beginPath();x.arc(area.x+area.w*.56,area.y+area.h*.36,Math.min(area.w*.44,area.h*.4)*Math.min(1,grown/GROW*1.6),0,7);x.fill()
  x.fillStyle='#e4dcc8';x.fillRect(0,floor,w,h-floor)
  x.setTransform(1,0,0,1,0,0);x.drawImage(wood,0,0);const lean=wind*2.2*ratio;x.drawImage(crown,lean,0);x.setTransform(ratio,0,0,ratio,0,0)
  const ready=clamp((grown-GROW*.8)/.5,0,1)
  if(ready){
   x.globalAlpha=ready
   baskets.forEach(basketBack)
   x.strokeStyle='#4a5a2c';x.lineWidth=Math.max(3,r*.08)
   for(const ball of balls)if(ball.state==='hang'){x.beginPath();x.moveTo(ball.ax,ball.ay);x.lineTo(ball.x,ball.y-r*.7);x.stroke()}
   balls.forEach((ball,i)=>ball.state!=='kept'||fruit(ball,i===active));balls.forEach((ball,i)=>ball.state==='kept'||fruit(ball,i===active))
   baskets.forEach(basketFront)
   x.globalAlpha=1
  }
  for(const leaf of falling){x.globalAlpha=Math.min(1,leaf.life??1);leafShape(x,leaf)}
  x.globalAlpha=1
  buttons.forEach((b,i)=>{const ball=balls[i];b.style.transform=`translate(${ball.x-r}px,${ball.y-r}px) rotate(${ball.turn}deg)`})
 }
 function frame(now){
  running=false
  if(!seen)return
  const dt=clamp((now-last)/1000,.001,.033);last=now;clock+=dt
  if(grown<GROW+.6){grown+=dt;const k=clamp(grown/GROW,0,1);grow(1-(1-k)**1.7);hero.classList.toggle('grown',grown>GROW)}
  simulate(dt/2);simulate(dt/2);draw()
  const busy=grown<GROW+.6||held||falling.length||Math.abs(wind)>.02||balls.some(b=>b.state==='drop'||b.state==='fly'||b.state==='hang'&&Math.hypot(b.vx,b.vy)>3)
  if(busy)wake()
 }
 function wake(){if(!running&&seen){if(performance.now()-last>200)last=performance.now();running=true;requestAnimationFrame(frame)}}
 function measure(){
  const w=hero.clientWidth,h=hero.clientHeight
  if(w===size.w&&h===size.h)return
  const ratio=Math.min(devicePixelRatio,2,Math.sqrt(MAX_PIXELS/(w*h)))
  size={w,h,ratio};for(const c of [canvas,wood,crown]){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
  const at=box.getBoundingClientRect(),top=hero.getBoundingClientRect()
  area={x:at.left-top.left,y:at.top-top.top,w:at.width,h:at.height};floor=area.y+area.h-14
  r=clamp(Math.min(area.w*.076,area.h*.074),31,58);hero.style.setProperty('--fruit-size',r*2+'px')
  layout();plant();if(grown){grow(grown>=GROW?1:0);draw()}wake()
 }
 hero.addEventListener('pointermove',event=>{
  const at=place(event),was=pointer;pointer=at
  if(!was||held)return
  const dx=at.x-was.x
  if(at.x>area.x-40&&Math.abs(dx)>1){
   wind=clamp(wind+dx*.012,-3,3)
   if(Math.abs(dx)>14&&Math.random()<.3)shed(at.x,Math.min(at.y,area.y+area.h*.5),1)
   wake()
  }
 })
 hero.addEventListener('pointerleave',()=>{pointer=null})
 again.addEventListener('click',()=>{balls=balls.map(b=>({...b,state:'hang',x:b.ax,y:b.ay+r*1.5,vx:(Math.random()-.5)*300,vy:0,turn:0}));again.hidden=true;wake()})
 hero.classList.add('ready');mark(0)
 measure()
 document.fonts.load('700 20px Hahmlet','더합니다뺍니다').then(wake)
 new ResizeObserver(measure).observe(hero)
 new IntersectionObserver(([entry])=>{seen=entry.isIntersecting;if(seen)wake()}).observe(hero)
}
if(hero.classList.contains('live')){
 const go=()=>{try{start(window.assetBoard)}catch(error){console.error(error);hero.classList.remove('live','ready')}}
 if(window.assetBoard)go();else addEventListener('assets',go,{once:true})
}
