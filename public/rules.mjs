export const names=['إجازة سنوية','إجازة مرضية','مغادرة','مغادرة مرضية']
export const roles=['موظف','مدير','مدير مشروع','مدير عام']
export const iso=d=>new Date(d).toISOString().slice(0,10)
export const shift=(d,n)=>iso(Date.parse(d)+86400000*n)
export const valid=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&iso(d)===d
export const validHire=d=>typeof d==='string'&&/^(19|20)\d\d-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&iso(d)===d
export const off=(d,h)=>h[d]||([5,6].includes(new Date(d).getUTCDay())?'عطلة أسبوعية':'')
export const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
export function quota(hire,d){
 const y=+d.slice(0,4), md=hire.slice(4)
 if(d>= (+hire.slice(0,4)+5)+md)return 21
 if(hire.slice(0,4)==y)return Math.floor(14*(Date.parse((y+1)+'-01-01')-Date.parse(hire))/(Date.parse((y+1)+'-01-01')-Date.parse(y+'-01-01'))*100)/100
 return 14
}
export function days(a,b,h){
 let out=[]
 for(let d=a;d<=b;d=shift(d,1))if(!off(d,h))out.push(d)
 return out
}
export function usage(rows,h,year){
 const used=[0,0,0]
 for(let r of rows)if(r.status==='ok'){
 if(r.type<2)used[r.type]+=days(r.a,r.b,h).filter(d=>d.startsWith(year)).length
 else if(r.a.startsWith(year))used[2]+=minutes(r.end)-minutes(r.start)
 }
 return used
}
export function allowance(hire,d,adjust={}){
 const delta=adjust[d.slice(0,4)]||[0,0]
 return [+(quota(hire,d)+delta[0]).toFixed(2),14+delta[1]]
}
export function check(r,rows,h,hire,adjust={}){
 const {a,b,type,start,end}=r
 if(!Number.isInteger(type)||!names[type]||!valid(a)||!valid(b))return 'يرجى إدخال بيانات صحيحة'
 if(+b.slice(0,4)>2035)return 'يرجى تحديث تقويم العطل لما بعد عام 2035'
 if(a<hire)return 'التاريخ يسبق بدء العمل'
 if(b<a)return 'تاريخ النهاية لا يمكن أن يسبق تاريخ البداية'
 if(+b.slice(0,4)- +a.slice(0,4)>1)return 'الفترة أطول من رصيد الإجازة'
 if(type>1){
 if(a!==b||![start,end].every(t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))return 'حدّد وقت المغادرة والعودة في اليوم نفسه'
 if(end<=start)return 'يجب أن يكون وقت النهاية بعد وقت البداية'
 }
 const ds=days(a,b,h)
 if(!ds.length)return 'لا توجد أيام عمل في الفترة المختارة'
 if(rows.some(x=>['ok','wait'].includes(x.status)&&ds.some(d=>x.a<=d&&x.b>=d)&&(type<2||x.type<2||start<x.end&&end>x.start)))return 'يتداخل الطلب مع طلب قائم'
 if(type===0&&ds.length<2)return 'الحد الأدنى للإجازة السنوية المجزأة يومان وفق المادة 62'
 if(type<2)for(const year of new Set(ds.map(d=>d.slice(0,4)))){
 const list=ds.filter(d=>d.startsWith(year))
 const total=usage(rows,h,year)[type]+list.length
 const limits=allowance(hire,list.at(-1),adjust)
 if(type===0&&total>limits[0])return 'الرصيد السنوي غير كافٍ لعام '+year
 if(type===1&&(total>limits[1]+14||total>limits[1]&&!r.extension))return 'الرصيد المرضي '+limits[1]+' يومًا ويجوز تمديده 14 يومًا بشروط طبية'
 }
 return ''
}
