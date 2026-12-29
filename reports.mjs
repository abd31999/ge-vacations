import {off,hourly,duration,charge} from './public/rules.mjs'

// Only send the team's schedule summary, never medical details or request notes.
export function teamReport({staff,rows,h},u,date){
 const role=staff[u].role
 if(![1,2,3].includes(role))return
 const holiday=off(date,h)
 const team=new Map()
 for(const x of staff){
  if(!x.active||x.hire>date)continue
  if(role===1&&(x.role!==0||x.manager!==u))continue
  if(role===2&&(x.role>1||x.project!==u))continue
  team.set(x.id,{name:x.name,number:x.number,role:x.role,pending:0,slots:[],status:holiday?'عطلة':'لا طلب معتمد'})
 }
 for(const r of rows){
  const person=team.get(r.owner)
  if(!person)continue
  if(r.status==='wait')person.pending++
  if(holiday||r.status!=='ok'||r.a>date||r.b<date)continue
  if(hourly(r.type)&&!duration(r))continue
  if(r.type<2||r.type===4||charge(r)===480)person.status='إجازة'
  else {
   person.status='مغادرة'
   person.slots.push((r.start<'09:00'?'09:00':r.start)+' – '+(r.end>'17:00'?'17:00':r.end))
  }
 }
 const people=[...team.values()]
 for(const person of people)person.slots.sort()
 return {holiday,people}
}
