const $=(s,root=document)=>root.querySelector(s)
const $$=(s,root=document)=>[...root.querySelectorAll(s)]
const api='/api/cms/v1/'

function el(tag,props={},...children){
 const node=document.createElement(tag)
 for(const [key,value] of Object.entries(props)){
  if(key in node)node[key]=value
  else node.setAttribute(key,value)
 }
 node.append(...children.filter(child=>child!=null))
 return node
}

async function read(path){
 const res=await fetch(api+path)
 if(!res.ok)throw Error(path+' '+res.status)
 return (await res.json()).data
}

const mediaUrl=key=>'/media/'+key.split('/').map(encodeURIComponent).join('/')

/** 게시판 글을 읽어 그린다. 글이 없으면 구역을 숨기고, 읽지 못하면 안내를 남긴다. */
async function board(key,render){
 const target=$(`[data-board="${key}"]`)
 try{
  const items=await read('boards/'+key+'/posts?pageSize=24')
  if(!items.length){(target.closest('section')||target).hidden=true;return}
  render(items,target)
 }catch(error){
  console.error(error)
  const place=target.dataset.fail?$(target.dataset.fail):target
  place.replaceChildren(el('p',{className:'fail',textContent:'지금은 내용을 불러올 수 없습니다. 잠시 후 새로고침해 주세요.'}))
 }
}

/** 기본 정보 게시판의 첫 글을 전화번호·주소·안내 문구에 반영한다. */
async function info(){
 try{
  const [item]=await read('boards/info/posts?pageSize=1')
  if(!item)return
  const {fields}=item
  if(fields.phone)$$('a[href^="tel:"]').forEach(a=>{a.href='tel:'+fields.phone.replace(/[^\d+]/g,'')})
  $$('[data-info]').forEach(node=>{const value=fields[node.dataset.info];node.textContent=value||'';node.hidden=!value})
  $$('[data-mail]').forEach(a=>{a.textContent=fields.email||'';a.href='mailto:'+(fields.email||'');a.hidden=!fields.email})
  $$('[data-lines]').forEach(list=>list.replaceChildren(...(fields[list.dataset.lines]||'').split('\n').filter(line=>line.trim()).map(line=>el('li',{textContent:line.trim()}))))
 }catch(error){console.error(error)}
}

async function application(){
 const form=$('#form'),notice=$('#notice'),result=$('#result')
 let data
 try{
  data=await read('forms/consultation')
  if(data.state!=='open')throw Error('closed')
 }catch{
  notice.textContent='지금은 온라인 신청을 받지 않습니다. 전화로 문의해 주세요.'
  return
 }
 notice.textContent=data.description
 $('#fields').replaceChildren(...data.fields.map(field=>{
  const input=el(field.type==='select'?'select':field.type==='textarea'?'textarea':'input',{name:field.key,required:field.required})
  if(field.type==='select'){
   input.add(new Option('선택해 주세요',''))
   field.options.forEach(value=>input.add(new Option(value,value)))
  }else if(input.tagName==='INPUT')input.type=field.type
  else input.rows=4
  return el('label',{className:field.type==='textarea'?'wide':''},el('span',{textContent:field.label+(field.required?'':' (선택)')}),input)
 }))
 $('#consent+span').textContent=data.consentText
 form.hidden=false
 let key=crypto.randomUUID()
 form.addEventListener('input',()=>{key=crypto.randomUUID();result.textContent=''})
 form.addEventListener('submit',async event=>{
  event.preventDefault()
  const button=$('button',form)
  button.disabled=true
  result.textContent='보내는 중입니다.'
  try{
   const res=await fetch(api+'forms/consultation/submissions',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({version:data.version,consent:$('#consent').checked,values:Object.fromEntries(new FormData(form))})})
   if(!res.ok||!(await res.json()).ok)throw Error('submit '+res.status)
   form.reset()
   key=crypto.randomUUID()
   result.textContent='신청이 접수되었습니다.'
  }catch(error){
   console.error(error)
   result.textContent='접수 여부를 확인하지 못했습니다. 입력한 내용을 확인하고 다시 보내 주세요.'
  }finally{button.disabled=false}
 })
}

info()
application()

// 감이 달리는 자리. 재산 종류 게시판의 앞 8개 글이 차례로 놓인다.
const SPOTS=[[200,214],[392,146],[660,254],[760,330],[96,370],[716,530],[138,574],[548,500]]
const NS='http://www.w3.org/2000/svg'
const svg=(tag,attrs,...children)=>{
 const node=document.createElementNS(NS,tag)
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
 node.append(...children)
 return node
}
function fruit(item,index,choose){
 const label=svg('text',{y:14})
 label.textContent=item.title
 const [x,y]=SPOTS[index]
 const node=svg('g',{class:'fr',role:'button',tabindex:0,'aria-pressed':'false',transform:`translate(${x} ${y})`},
  svg('g',{class:'s'},
   svg('path',{class:'skin',d:'M-44-6C-46-36-20-42 0-38C22-42 46-34 44-4C44 28 20 42 0 41C-22 42-44 26-44-6Z'}),
   svg('path',{class:'cap',d:'M0-34C-8-46-22-46-26-38C-18-32-10-30 0-31C10-30 18-32 26-38C22-46 8-46 0-34ZM0-38V-54'}),
   label))
 node.addEventListener('click',()=>choose(index))
 node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();choose(index)}})
 return node
}
board('assets',(items,target)=>{
 const shown=items.slice(0,SPOTS.length)
 const choose=index=>{
  const item=shown[index],minus=item.fields.effect==='상속재산에서 뺍니다'
  $$('.fr').forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)))
  $('#tell h2').textContent=item.title
  $('#tell p').textContent=item.excerpt
  const mark=$('#tell strong')
  mark.textContent=item.fields.effect||''
  mark.hidden=!item.fields.effect
  mark.className=minus?'minus':''
 }
 target.replaceChildren(...shown.map((item,index)=>fruit(item,index,choose)))
 choose(0)
})
board('steps',(items,target)=>target.replaceChildren(...items.map(item=>el('li',{},el('h3',{textContent:item.title}),el('p',{textContent:item.excerpt})))))
board('fees',(items,target)=>target.replaceChildren(...items.map(item=>el('div',{},
 el('dt',{textContent:item.title},item.excerpt?el('span',{textContent:item.excerpt}):null),
 el('dd',{textContent:item.fields.price||''})))))

const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const say=d=>`${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일`
const monthEnd=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n+1,0)
const addMonths=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,Math.min(d.getDate(),monthEnd(d,n).getDate()))
function showDue(){
 const value=$('#day').value
 if(!value)return
 const [year,month,date]=value.split('-').map(Number)
 const day=new Date(year,month-1,date)
 const rows=[
  [addMonths(day,1),'사망신고','동거하는 친족 등이 주민센터나 구청에 냅니다.',''],
  [addMonths(day,3),'상속포기, 한정승인','빚이 더 많을 때 가정법원에 냅니다. 상속을 알게 된 날부터 3개월입니다.',''],
  [monthEnd(day,6),'상속세 신고와 납부','부동산을 물려받았다면 취득세 신고 기한도 같은 날입니다.','tax'],
 ]
 $('#rope').replaceChildren(...rows.map(([until,title,text,cls])=>el('li',{className:cls},el('span',{className:'num',textContent:say(until)+'까지'}),el('h3',{textContent:title}),el('p',{textContent:text}))),
  el('li',{className:'tip'},el('p',{textContent:'기한이 토요일이나 공휴일이면 다음 평일까지입니다.'})))
}
const today=new Date()
$('#day').max=iso(today)
$('#day').value=iso(addMonths(today,-1))
$('#day').addEventListener('input',showDue)
showDue()
