import {valid,shift,days,charge,hourly} from './public/rules.mjs'

export function teamReport({staff,rows,h},u,date,range={}){
 const role=staff[u].role
 if(![1,2,3].includes(role))return
 let {from=date,to=date,period='today'}=range
 if(period==='week'){
  from=shift(date,-new Date(date).getUTCDay());to=shift(from,6)
 }else if(period==='month'){
  from=date.slice(0,7)+'-01';to=shift(shift(from,32).slice(0,7)+'-01',-1)
 }else if(period==='today')from=to=date
 else if(period!=='custom')throw 'فترة غير معروفة'
 if(!valid(from)||!valid(to)||from>to)throw 'تحقق من بداية فترة التقرير ونهايتها'
 const team=new Map()
 for(const x of staff){
  if(!x.active||x.hire>to)continue
  if(role===3&&![1,2].includes(x.role))continue
  if(role===2&&(x.role!==0||x.project!==u))continue
  if(role===1&&!(x.role===2&&x.manager===u||x.role===0&&staff[x.project]?.manager===u))continue
  team.set(x.id,{name:x.name,number:x.number,role:x.role,pending:0,leave:0,exits:0,slots:[],minutes:0})
 }
 for(const r of rows){
  const x=team.get(r.owner)
  if(!x||r.a>to||r.b<from||!['wait','ok'].includes(r.status))continue
  const a=r.a<from?from:r.a,b=r.b>to?to:r.b
  const n=r.type===4?(Date.parse(b)-Date.parse(a))/86400000+1:days(a,b,h).length
  if(!n)continue
  if(r.status==='wait'){x.pending++;continue}
  if(hourly(r.type)){
   x.exits++;x.minutes+=charge(r)
   x.slots.push(a+' · '+r.start+' – '+r.end)
  }else{
   x.leave+=n
   x.slots.push(a===b?a:a+' – '+b)
  }
 }
 const people=[...team.values()]
 for(const x of people){
  x.slots.sort()
  x.total=+(x.leave+x.minutes/480).toFixed(3)
  x.status=x.leave?'إجازة':x.exits?'مغادرة':'لا طلب معتمد'
 }
 return {period,from,to,people,holiday:from===to?h[from]||'':''}
}
