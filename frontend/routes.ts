import type {Hono} from 'hono'
import type {AppEnv} from '../src/types.ts'
import {PAGE,ASSETS} from './generated.ts'
import {createPageClient,type PageClient} from '../cms/extensions/page-client.ts'

type BoardItem={slug:string;title:string;excerpt:string;imageKey:string|null;imageAlt:string|null;fields:Record<string,string>}
type FormField={key:string;label:string;type:string;required:boolean;options?:string[]}
type FormData={id:string;version:number;title:string;description:string;consentText:string;state:string;fields:FormField[]}
type SiteData={boards:Record<string,BoardItem[]>;form:FormData|null}

const BOARD_SLUGS=['info','assets','steps','fees'] as const
const esc=(v:string)=>String(v||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const safeJson=(v:unknown)=>JSON.stringify(v).replace(/</g,'\\u003c')

async function loadSiteData(cms:PageClient):Promise<SiteData>{
 const {boards,form}=await cms({boards:Object.fromEntries(BOARD_SLUGS.map(slug=>[slug,24])),form:'consultation'})
 return {
  boards:Object.fromEntries(BOARD_SLUGS.map(slug=>[slug,(boards[slug]||[]).map(({slug,title,excerpt,imageKey,imageAlt,fields})=>({slug,title,excerpt,imageKey:imageKey||null,imageAlt,fields}))])),
  form:form&&{id:form.slug,version:form.version,title:form.title,description:form.description||'',consentText:form.consentText||'',state:form.state,fields:form.fields},
 }
}

function renderSsrHtml(origin:string,data:SiteData):string{
 const info=data.boards.info?.[0]
 const f=info?.fields||{}
 const name=info?.title||'조립세무사사무소'
 const phone=f.phone||'02-000-0000'
 const tel=phone.replace(/[^\d+]/g,'')
 const address=f.address||''
 const hours=f.hours||''
 const business=f.business||''
 const notices=(f.notice||'').split('\n').map(s=>s.trim()).filter(Boolean)
 const assets=data.boards.assets||[]
 const steps=data.boards.steps||[]
 const fees=data.boards.fees||[]
 const firstAsset=assets[0]
 const ogAsset=ASSETS['/office.webp']
 const ogImage=`${origin}/office.webp${ogAsset?'?v='+ogAsset.version:''}`
 const canonical=`${origin}/`

 const jsonLd={
  '@context':'https://schema.org',
  '@type':'AccountingService',
  name,
  url:canonical,
  image:ogImage,
  description:'상속세와 증여세를 상담부터 신고까지 세무사가 직접 맡습니다. 돌아가신 날을 넣어 신고 기한을 확인해 보세요.',
  telephone:phone,
  ...(address?{address:{'@type':'PostalAddress',streetAddress:address,addressCountry:'KR'}}:{}),
  ...(hours?{openingHours:hours}:{}),
 }

 const seoTags=[
  `<link rel="canonical" href="${esc(canonical)}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:site_name" content="${esc(name)}">`,
  `<meta property="og:locale" content="ko_KR">`,
  `<meta property="og:url" content="${esc(canonical)}">`,
  `<meta name="twitter:card" content="summary_large_image">`,
  `<script type="application/ld+json">${safeJson(jsonLd)}</script>`,
 ].join('\n')

 let html=PAGE
  .replace(/<meta property="og:image" content="[^"]*">/,`<meta property="og:image" content="${esc(ogImage)}">`)
  .replace('</head>',`${seoTags}\n</head>`)

 const stepsSsr=steps.map((s,i)=>`<li><span class="step-no">${String(i+1).padStart(2,'0')}</span><h3>${esc(s.title)}</h3><p>${esc(s.excerpt)}</p></li>`).join('')
 const feesSsr=fees.map((item,i)=>`<article class="fee-card${i===1?' is-main':''}"><h3>${esc(item.title)}</h3><p class="price">${esc(item.fields.price||'')}</p>${item.excerpt?`<p class="cond">${esc(item.excerpt)}</p>`:''}</article>`).join('')
 const noticeSsr=notices.map(l=>`<li>${esc(l)}</li>`).join('')

 html=html
  .replace('<!--SSR_ASSET_TITLE-->',esc(firstAsset?.title||'집'))
  .replace('<!--SSR_ASSET_DESC-->',esc(firstAsset?.excerpt||''))
  .replace('<!--SSR_ASSET_EFFECT-->',esc(firstAsset?.fields.effect||''))
  .replace('<!--SSR_STEPS-->',stepsSsr)
  .replace('<!--SSR_FEES-->',feesSsr)
  .replace('<!--SSR_FORM_DESC-->',esc(data.form?.description||''))
  .replaceAll('<!--SSR_PHONE-->',esc(phone))
  .replaceAll('<!--SSR_TEL-->',esc(tel))
  .replace('<!--SSR_ADDRESS-->',esc(address))
  .replace('<!--SSR_HOURS-->',esc(hours))
  .replace('<!--SSR_NOTICES-->',noticeSsr)
  .replace('<!--SSR_BUSINESS-->',esc(business))
  .replace('</body>',`<script id="__INITIAL_DATA__" type="application/json">${safeJson(data)}</script>\n</body>`)

 return html
}

export function registerFrontend(app:Hono<AppEnv>){
 app.get('/',async c=>{
  const origin=new URL(c.req.url).origin
  let data:SiteData={boards:{},form:null}
  try{data=await loadSiteData(createPageClient(app,c))}catch(error){console.error('홈페이지 글을 읽지 못했습니다',error)}
  return c.html(renderSsrHtml(origin,data),200,{'Cache-Control':'max-age=0, must-revalidate'})
 })
 app.get('/sitemap.xml',c=>{
  const origin=new URL(c.req.url).origin
  const xml=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n <url><loc>${esc(origin)}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`
  return c.body(xml,200,{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=3600'})
 })
 app.get('/robots.txt',c=>{
  const origin=new URL(c.req.url).origin
  const txt=`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
  return c.text(txt,200,{'Cache-Control':'public, max-age=3600'})
 })
 app.get('*',(c,next)=>{
  if(!Object.hasOwn(ASSETS,c.req.path))return next()
  const asset=ASSETS[c.req.path]
  const etag='"'+asset.version+'"'
  c.header('Cache-Control',c.req.query('v')===asset.version?'public, max-age=31536000, immutable':'no-cache')
  c.header('ETag',etag)
  if(c.req.header('If-None-Match')===etag)return c.body(null,304)
  c.header('Content-Type',asset.type)
  return c.body(Uint8Array.from(atob(asset.data),ch=>ch.charCodeAt(0)))
 })
}
