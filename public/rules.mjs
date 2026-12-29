export const dayText=value=>value.toFixed(3)
export const names=['إجازة سنوية','إجازة مرضية','مغادرة','مغادرة مرضية','إجازة أمومة']
export const roles=['موظف','مدير','مدير مشروع','مدير عام']
export const iso=d=>new Date(d).toISOString().slice(0,10)
export const shift=(d,n)=>iso(Date.parse(d)+86400000*n)
export const valid=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&iso(d)===d
export const validHire=d=>typeof d==='string'&&/^(19|20)\d\d-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&iso(d)===d
export const off=(d,h)=>h[d]||([5,6].includes(new Date(d).getUTCDay())?'عطلة أسبوعية':'')
export const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
export const hourly=t=>t===2||t===3
export const rate=(hire,d)=>d>=(+hire.slice(0,4)+5)+hire.slice(4)?21:14
export function amman(now=new Date()){
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Amman',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now)
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]))
 return {date:p.year+'-'+p.month+'-'+p.day,minute:+p.hour*60 + +p.minute}
}
// Earn by scheduled minutes. Use the same work calendar in the numerator and denominator.
export function accrual(hire,d,h={},minute=1020){
 const year=d.slice(0,4), schedule=days(year+'-01-01',year+'-12-31',h)
 const total=schedule.length*480
 const elapsed=schedule.reduce((n,x)=>n+(x<hire||x>d?0:x<d?480:Math.min(480,Math.max(0,minute-540))),0)
 const annual=rate(hire,d)
 return {annual,total,elapsed,earned:total?annual*elapsed/total:0}
}
export const quota=(...args)=>Math.floor(accrual(...args).earned*10000)/10000
export function days(a,b,h){
 let out=[]
 for(let d=a;d<=b;d=shift(d,1))if(!off(d,h))out.push(d)
 return out
}
export function duration(r){
 return Math.max(0,Math.min(minutes(r.end),1020)-Math.max(minutes(r.start),540))
}
export function charge(r){
 const n=duration(r)
 return n>180?480:n
}
export function usage(rows,h,year){
 const used=[0,0,0]
 for(const r of rows){
  if(r.status!=='ok'||r.type===4||r.a.slice(0,4)>year||r.b.slice(0,4)<year)continue
  if(r.type<2)used[r.type]+=days(r.a,r.b,h).filter(d=>d.startsWith(year)).length*480
  else if(hourly(r.type)&&!off(r.a,h)){
   used[2]+=duration(r)
   used[r.type-2]+=charge(r)
  }
 }
 return [used[0]/480,used[1]/480,used[2]]
}
// Only this year's unspent earnings can become next year's opening balance.
// A withdrawal spends the oldest credits first. Never renew a carried day.
export function ledger(rows,h,hire,adjust={},clock=amman(),year=clock.date.slice(0,4)){
 const current=clock.date.slice(0,4)
 const end=year===current?clock.date:year+'-12-31'
 const accrued=year>current?0:accrual(hire,end,h,year===current?clock.minute:1020).earned
 const [annual,sick]=adjust[year]||[0,0]
 const earned=accrued+(year>current?0:annual)
 const used=usage(rows,h,year)
 const previous=String(+year-1)
 let carry=0
 if(previous>=hire.slice(0,4)&&previous<=current){
  const priorUsed=usage(rows,h,previous)[0]
  if(priorUsed>0)carry=ledger(rows,h,hire,adjust,clock,previous).toCarry
  else {
   const prior=previous===current?clock.date:previous+'-12-31'
   carry=Math.max(0,accrual(hire,prior,h,previous===current?clock.minute:1020).earned+(adjust[previous]?.[0]||0))
  }
 }
 const carryLeft=Math.max(0,carry-used[0])
 const balance=earned+carry-used[0]
 return {earned,carry,carryLeft,used,balance,sick:14+sick-used[1],toCarry:Math.max(0,Math.min(earned,balance))}
}
export function allowance(hire,d,adjust={},h={},minute=1020){
 const delta=adjust[d.slice(0,4)]||[0,0]
 return [quota(hire,d,h,minute)+delta[0],14+delta[1]]
}
export function check(r,rows,h,hire,adjust={},clock=amman()){
 const {a,b,type,start,end}=r
 if(!Number.isInteger(type)||!names[type]||!valid(a)||!valid(b))return 'يرجى إدخال بيانات صحيحة'
 if(+b.slice(0,4)>2035)return 'يرجى تحديث تقويم العطل لما بعد عام 2035'
 if(a<hire)return 'التاريخ يسبق بدء العمل'
 if(b<a)return 'تاريخ النهاية لا يمكن أن يسبق تاريخ البداية'
 if(+b.slice(0,4)- +a.slice(0,4)>1)return 'الفترة أطول من رصيد الإجازة'
 if(type===4){
 if(!valid(r.birth)||r.birth<a||r.birth>shift(a,28))return 'يجب أن يقع تاريخ الولادة بين بداية الإجازة ومرور 28 يومًا عليها لضمان 6 أسابيع على الأقل بعد الولادة'
 if(b!==shift(a,69))return 'مدة إجازة الأمومة 70 يومًا تقويميًا متصلة'
 if(rows.some(x=>['ok','wait'].includes(x.status)&&x.a<=b&&x.b>=a))return 'يتداخل الطلب مع طلب قائم'
 return ''
 }
 if(hourly(type)){
 if(a!==b||![start,end].every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))return 'حدّد وقت المغادرة والعودة في اليوم نفسه'
 if(end<=start)return 'يجب أن يكون وقت النهاية بعد وقت البداية'
 if(!duration(r))return 'المغادرة خارج الدوام المقرر من 09:00 إلى 17:00'
 }
 const ds=days(a,b,h)
 if(!ds.length)return 'لا توجد أيام عمل في الفترة المختارة'
 if(rows.some(x=>['ok','wait'].includes(x.status)&&ds.some(d=>x.a<=d&&x.b>=d)&&(type<2||!hourly(x.type)||(duration(x)>0&&(charge(r)===480||charge(x)===480||start<x.end&&end>x.start)))))return 'يتداخل الطلب مع طلب قائم'
 if(type===0&&ds.length<2)return 'الحد الأدنى للإجازة السنوية المجزأة يومان وفق المادة 62'
 const approved=[...rows,{...r,status:'ok'}]
 const annual=type===0||type===2
 for(const year of new Set(ds.map(d=>d.slice(0,4)))){
  const account=ledger(approved,h,hire,adjust,clock,year)
  if(annual&&account.balance < -1e-9)return 'الرصيد السنوي المتراكم والمرحّل غير كافٍ لعام '+year
  if(!annual&&(account.sick < -14||account.sick < -1e-9&&!r.extension))return 'الرصيد المرضي غير كافٍ. يمكن تمديد الإجازة المرضية 14 يومًا بشروط طبية'
  if(annual){
   // A retroactive request must not consume carry already committed in a later year.
   for(let next=+year+1;next<=+clock.date.slice(0,4)+1;next++){
    if(!usage(rows,h,String(next))[0])break
    if(ledger(approved,h,hire,adjust,clock,String(next)).balance < -1e-9)return 'الرصيد المرحّل مستخدم في '+next
   }
  }
 }
 return ''
}
