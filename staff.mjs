import {randomBytes} from 'node:crypto'
import {credential,normalize} from './auth.mjs'
import {validHire,ledger} from './public/rules.mjs'

export function migrate(s,users,numbers,pins){
 s.staff=users.map(([name,hire],id)=>{
  const role=id>3?0:id
  return {id,name,hire,number:numbers[id],role,manager:role===0?1:null,
   project:role===2?null:2,active:true,version:1,adjust:{},credential:credential(pins[id])}
 })
 for(const r of s.rows)for(const entry of r.history)entry[3]=entry[0]
}
export function upgrade(s){
 if(s.hierarchy===2)return
 const managers=s.staff.filter(x=>x.active&&x.role===1)
 for(const x of s.staff.filter(x=>x.role===2)){
  const candidates=managers.filter(m=>m.project===x.id)
  const manager=candidates.length===1?candidates[0]:managers.length===1?managers[0]:null
  if(!manager&&x.active)throw Error('Assign a unique manager before migration')
  x.manager=manager?.id??null
 }
 for(const x of s.staff){
  if(x.role!==0)x.project=null
  if(x.role!==2)x.manager=null
 }
 for(const r of s.rows)if(r.status==='wait'){
  if(s.staff[r.owner].role===3)throw Error('Resolve legacy general manager requests before migration')
  r.stage=route(s.staff,r)
 }
 s.hierarchy=2
}
export function route(staff,r){
 const owner=staff[r.owner]
 if(owner.role===1)return owner.id
 const project=owner.role===0?staff[owner.project]:owner
 if(!project?.active||project.role!==2)throw 'عيّن مدير مشروع نشطًا'
 const manager=staff[project.manager]
 if(!manager?.active||manager.role!==1)throw 'عيّن مديرًا نشطًا للمشروع'
 if(owner.role===0&&!r.history.some(([id,result])=>id===project.id&&result==='ok'))return project.id
 return manager.id
}
export function directory(s,date,minute){
 return s.staff.filter(x=>x.role!==4&&!x.deleted).map(({credential,authVersion, ...x})=>{
  const account=ledger(s.rows.filter(r=>r.owner===x.id),s.h,x.hire,x.adjust,{date,minute})
  const remaining=[account.balance,account.sick].map(n=>+n.toFixed(4))
  return {...x,remaining,carryLeft:+account.carryLeft.toFixed(4)}
 })
}
export function manage(s,u,p,date,minute){
 const {staff,rows}=s
 if(staff[u].role!==4)throw 'هذه الصلاحية لمسؤول النظام فقط'
 const adding=p.action==='staffAdd'
 const id=adding?staff.length:p.id
 if(!Number.isInteger(id)||(!adding&&!staff[id]))throw 'الحساب غير موجود'
 const old=staff[id]
 if(old?.role===4||old?.deleted)throw 'الحساب غير متاح'
 if(!adding&&old.version!==p.version)throw 'تغيّرت بيانات الحساب. حدّث الصفحة ثم أعد المحاولة'
 const x=old||{id,version:0,active:true,adjust:{}}
 const year=date.slice(0,4)
 const pin=normalize(p.pin)
 if(adding||p.action==='staffPin'){
  if(typeof p.pin!=='string'||pin.length<6||pin.length>100)throw 'الرمز السري من 6 إلى 100 حرف أو رقم'
  x.credential=credential(pin)
 }
 if(adding||p.action==='staffEdit'){
  const name=typeof p.name==='string'?p.name.trim():'',number=normalize(p.number)
  if(!name||name.length>80||/[<>&]/.test(name)||!/^\d{1,20}$/.test(number))throw 'تحقق من الاسم والرقم الوظيفي'
  if(staff.some(a=>a.id!==id&&a.number===number))throw 'الرقم الوظيفي مستخدم بالفعل'
  if(!validHire(p.hire)||p.hire>date)throw 'أدخل تاريخ تعيين صحيحًا لا يتجاوز اليوم'
  if(rows.some(r=>r.owner===id&&['ok','wait'].includes(r.status)&&r.a<p.hire))throw 'توجد طلبات تسبق تاريخ التعيين الجديد'
  const role=p.role
  if(![0,1,2,3].includes(role)||id===u&&role!==3)throw 'لا يمكن تغيير دورك الحالي'
  if(role!==x.role&&rows.some(r=>r.status==='wait'&&r.owner===id))throw 'يجب إنهاء الطلبات المعلّقة للموظف قبل تغيير دوره'
  Object.assign(x,{name,number,hire:p.hire,role,manager:role===2?p.manager:null,project:role===0?p.project:null})
  staff[id]=x
 }else if(p.action==='staffDelete'){
  x.active=false
  x.deleted=true
  x.credential=credential(randomBytes(32).toString('hex'))
 }else if(p.action==='staffStatus'){
  if(id===u)throw 'لا يمكنك تعطيل حسابك'
  x.active=!x.active
 }else if(p.action==='staffBalance'){
  if(p.year!==year||![p.annual,p.sick].every(n=>Number.isInteger(n)&&Math.abs(n)<=365))throw 'أدخل تعديلًا صحيحًا للسنة الحالية'
  x.adjust[year]=[p.annual,p.sick]
  const account=ledger(rows.filter(r=>r.owner===id),s.h,x.hire,x.adjust,{date,minute})
  if(account.balance<0||14+p.sick<0||account.sick < -14)throw 'لا يمكن خفض الرصيد دون الأيام المعتمدة'
 }else if(p.action!=='staffPin')throw 'إجراء غير معروف'
 for(const a of staff){
  if(a.deleted)continue
  for(const [key,role] of [['manager',1],['project',2]]){
   if(key==='manager'?a.role!==2:a.role!==0)continue
   const target=staff[a[key]]
   if(!Number.isInteger(a[key])||!target||target.deleted||a.active&&!target.active||target.role!==role)throw 'عيّن مسؤولًا نشطًا بالدور الصحيح للموظف '+a.name+' أولًا'
  }
 }
 for(const r of rows)if(r.status==='wait'){
  if(!staff[r.owner].active)throw 'تعذر حذف الحساب أو تعطيله لوجود إجراءات غير مكتملة'
  r.stage=route(staff,r)
 }
 if(p.action!=='staffBalance')x.authVersion=(x.authVersion||0)+1
 x.version++
}
