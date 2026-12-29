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
export function route(staff,r){
 const owner=staff[r.owner]
 const gm=staff.find(x=>x.active&&x.role===3)
 const path=[[owner.manager,owner.project,gm.id],[owner.project,gm.id],[gm.id],[owner.project]][owner.role]
 const next=path.find(id=>!r.history.some(([who,result,,role])=>result==='ok'&&(who===id||role===staff[id].role)))
 if(next===undefined||next===owner.id||!staff[next]?.active)throw 'راجع تسلسل الموافقات للطلبات المعلّقة قبل هذا التغيير'
 return next
}
export function directory(s,date,minute){
 return s.staff.map(({credential, ...x})=>{
  const account=ledger(s.rows.filter(r=>r.owner===x.id),s.h,x.hire,x.adjust,{date,minute})
  const remaining=[account.balance,account.sick].map(n=>+n.toFixed(4))
  return {...x,remaining,carryLeft:+account.carryLeft.toFixed(4)}
 })
}
export function manage(s,u,p,date,minute){
 const {staff,rows}=s
 if(staff[u].role!==3)throw 'هذه الصلاحية للمدير العام فقط'
 const adding=p.action==='staffAdd'
 const id=adding?staff.length:p.id
 if(!Number.isInteger(id)||(!adding&&!staff[id]))throw 'الحساب غير موجود'
 const old=staff[id]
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
  Object.assign(x,{name,number,hire:p.hire,role,manager:role===0?p.manager:null,project:role===2?null:p.project})
  staff[id]=x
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
  if(!a.active)continue
  for(const [key,role] of [['manager',1],['project',2]]){
   if(key==='manager'?a.role!==0:a.role===2)continue
   const target=staff[a[key]]
   if(!Number.isInteger(a[key])||!target?.active||target.role!==role)throw 'عيّن مسؤولًا نشطًا بالدور الصحيح للموظف '+a.name+' أولًا'
  }
 }
 for(const r of rows)if(r.status==='wait'){
  if(!staff[r.owner].active)throw 'يجب إنهاء طلبات الموظف المعلّقة قبل تعطيله'
  r.stage=route(staff,r)
 }
 if(p.action!=='staffBalance')x.authVersion=(x.authVersion||0)+1
 x.version++
}
