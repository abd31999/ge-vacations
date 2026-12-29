import {teamReport} from './reports.mjs'
import {upgrade,migrate,manage,directory,route} from './staff.mjs'
import {authentication,changePin} from './auth.mjs'
import {init,load,save} from './store.mjs'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {amman,hourly,ledger,valid,check,off,shift,days} from './public/rules.mjs'
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Amman'}).format(new Date())
const users=[['أحمد الخطيب','2019-04-01'],['ليلى منصور','2023-02-01'],['عمر خالد','2022-05-01'],['سارة علي','2015-03-01']]
const numbers=['1001','1002','1003','1004']
const authenticate=authentication()
function seed(){
 const h=JSON.parse(readFileSync('holidays.json')),rows=[]
 const pins=process.env.PINS?.split(',')
 if(!pins||pins.length!==4||new Set(pins).size!==4||pins.some(v=>v.length<10))throw Error('Four unique pilot codes required')
 const state={rows,h}
 migrate(state,users,numbers,pins)
 return state
}
if(!await load())await init(seed())
function act(s,u,p){
 const {rows,h,staff}=s,me=staff[u],clock=amman(),{date,minute}=clock
 if(p.action==='changePin'){
  changePin(me,p.current,p.pin)
  return {changed:true}
 }
 if(p.action?.startsWith('staff')){
  manage(s,u,p,date,minute)
 }else if(p.action==='holiday'){
 if(me.role!==4||!valid(p.date)||typeof p.name!=='string'||p.name.length>70)throw 'تعذر تعديل العطلة'
 if(p.name.trim())h[p.date]=p.name.trim()
 else delete h[p.date]
 }else if(p.action&&me.role>=3)throw 'لا تملك صلاحية التعامل مع الطلبات'
 else if(p.action==='new'){
 const {a,b,type}=p,start=hourly(type)?p.start:'',end=hourly(type)?p.end:''
 const r={a,b,type,start,end,...(type===4?{birth:p.birth}:{}),extension:p.extension===true&&type===1,note:String(p.note||'').slice(0,500),owner:u,id:1001+rows.length,status:'wait',history:[]}
 r.stage=route(staff,r)
 const err=check(r,rows.filter(x=>x.owner===u),h,me.hire,me.adjust,clock)
 if(err)throw err
 if(type===1&&p.report!=='on')throw 'يرجى تأكيد توفر التقرير الطبي'
 if(me.role===1){r.status='ok';r.stage=null;r.history.push([u,'ok',date,1])}
 rows.unshift(r)
 }else if(p.action){
 const r=rows.find(x=>x.id===p.id)
 if(!r||r.status!=='wait')throw 'الطلب غير متاح'
 if(p.action==='cancel'&&r.owner===u)r.status='cancel'
 else if(r.stage===u&&((u!==r.owner&&[1,2].includes(me.role)&&['ok','no'].includes(p.action))||(u===r.owner&&me.role===1&&p.action==='confirm'))){
 if(p.action==='confirm')p.action='ok'
 if(p.action==='ok'){
 const err=check(r,rows.filter(x=>x.owner===r.owner&&x!==r),h,staff[r.owner].hire,staff[r.owner].adjust,clock)
 if(err)throw err
 if(me.role===1)r.status='ok'
 }else r.status='no'
 r.history.push([u,p.action,today(),me.role])
 if(r.status==='wait')r.stage=route(staff,r)
 }else throw 'لا تملك صلاحية تنفيذ الإجراء'
 }

 const visible=me.role>=3?[]:rows.filter(r=>r.owner===u||([1,2].includes(me.role)&&(r.stage===u||r.history.some(v=>v[0]===u))))
 const people=Object.fromEntries(visible.map(r=>[r.owner,[staff[r.owner].name]]))
 people[u]=[me.name,me.hire]

 return {users:people,h,today:date,clock,ledger:me.role>=3?undefined:ledger(rows.filter(r=>r.owner===u),h,me.hire,me.adjust,clock),report:teamReport(s,u,date,p.range),rows:visible.map(r=>({...r,reviewer:staff[r.stage]?.name})),u,
  employee:me.number,role:me.role,adjust:me.adjust,staff:me.role===4?directory(s,date,minute):undefined}
}
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 if(req.url==='/healthz')return res.end('ok')
 if(req.url==='/api'&&req.method==='POST'){
 if(!req.headers['content-type']?.startsWith('application/json'))throw 'صيغة الطلب غير مدعومة'
 req.setEncoding('utf8')
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>10000)throw 'طلب كبير'}
 const p=JSON.parse(body)
 const snapshot=await load()
 if(!snapshot)throw Error('Storage unavailable')
 const {payload:s,revision}=snapshot
 upgrade(s)
 const {u,session,until}=authenticate(req,res,p,s.staff)
 res.setHeader('Content-Type','application/json')
 if(p.action==='logout')return res.end('{}')
 if(req.headers['user-agent']?.startsWith('Dart/') && req.headers['x-ge-version']!=='1.5.0'){
 res.statusCode=426
 return res.end('يرجى تحديث تطبيق GE vacations إلى الإصدار 1.5.0 للصلاحيات الجديدة')
 }
 const data=act(s,u,session?{}:p)
 if(!session&&p.action&&!await save(s,revision)){
  res.statusCode=409
  throw 'تغيرت البيانات أثناء الحفظ، حدّث الصفحة ثم أعد المحاولة'
 }
 res.end(JSON.stringify({...data,session,until}))
 }else{
 const path=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^[\w.-]+\.(html|png|webmanifest|woff2|jpg|js|mjs|css|svg)$/.test(path))throw Error()
 const data=readFileSync('public/'+path)
 res.setHeader('Content-Type',({png:'image/png',webmanifest:'application/manifest+json',js:'text/javascript',mjs:'text/javascript',css:'text/css',html:'text/html',jpg:'image/jpeg',svg:'image/svg+xml',woff2:'font/woff2'})[path.split('.').pop()]+'; charset=utf-8')
 res.end(data)
 }
 }catch(e){res.statusCode=res.statusCode>=400?res.statusCode:400;res.end(typeof e==='string'?e:'تعذّر تنفيذ الطلب')}
}).listen(process.env.PORT||3000,'0.0.0.0')
