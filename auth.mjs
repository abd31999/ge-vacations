import {randomBytes, scryptSync, timingSafeEqual} from 'node:crypto'
export const normalize=value=>String(value??'').trim().replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15))
export function credential(pin){
 const salt=randomBytes(16).toString('hex')
 return {salt,key:scryptSync(normalize(pin),salt,32).toString('hex')}
}
export function authentication(){
 const sessions=new Map(), attempts=new Map()
 const lifetime=8*3600000
 setInterval(()=>{
  for(const store of [sessions,attempts])for(const [key,val] of store)if(val.until<=Date.now())store.delete(key)
 },60000).unref()
 return (req,res,p,staff)=>{
  const token=req.headers['x-fosha-session']
  function fail(status,message){res.statusCode=status;throw message}
  if(p.action==='login'){
   const id=normalize(p.employee)
   const u=staff.findIndex(x=>x.number===id)
   const bucket=u<0?'unknown':id
   let attempt=attempts.get(bucket)
   if(!attempt||attempt.until<=Date.now())attempt={count:0,until:Date.now()+60000}
   if(attempt.count>=6)fail(429,'محاولات كثيرة. أعد المحاولة بعد دقيقة.')
   const {key,salt}=staff[Math.max(0,u)].credential
   if(!timingSafeEqual(Buffer.from(key,"hex"),scryptSync(normalize(p.pin),salt,32))||u<0||!staff[u].active){
    attempt.count++
    attempts.set(bucket,attempt)
    fail(401,'الرقم الوظيفي أو الرمز السري غير صحيح.')
   }
   attempts.delete(bucket)
   sessions.delete(token)
   const session=randomBytes(32).toString('hex'),until=Date.now()+lifetime
   sessions.set(session,{u,until,version:staff[u].authVersion})
   return {u,session,until}
  }
  const current=sessions.get(token)
  if(!current||!staff[current.u]?.active||current.version!==staff[current.u].authVersion||current.until<=Date.now())fail(401,'انتهت الجلسة. سجّل الدخول مجددًا.')
  if(p.action==='logout')sessions.delete(token)
  return current
 }
}

export function changePin(person,current,next){
 if(typeof current!=='string'||typeof next!=='string'||current.length>100)throw 'تحقق من الرمز الحالي والجديد'
 const {salt,key}=person.credential
 if(!timingSafeEqual(Buffer.from(key,'hex'),scryptSync(normalize(current),salt,32)))throw 'الرمز الحالي غير صحيح'
 if(normalize(next).length<6||next.length>100||normalize(current)===normalize(next))throw 'استخدم رمزًا جديدًا من 6 إلى 100 حرف أو رقم'
 person.credential=credential(next)
 person.authVersion=(person.authVersion||0)+1
 person.version++
}
