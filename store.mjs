const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key,GE_ACCESS:access}=process.env
if(!url?.startsWith('https://')||!key||!access||access.length<40)throw Error('Missing Supabase configuration')
async function query(method,params,body){
 const r=await fetch(url+'/rest/v1/ge_pilot_state?'+params,{
  method,headers:{apikey:key,'x-ge-access':access,'Content-Type':'application/json',Prefer:'return=representation'},
  redirect:'error',signal:AbortSignal.timeout(10000),body:body?JSON.stringify(body):undefined})
 if(!r.ok){console.error('Storage error',method,r.status);throw Error('Storage unavailable')}
 return (await r.json())[0]
}
export const load=()=>query('GET','id=eq.1&select=revision,payload')
export const init=payload=>query('POST','select=revision',{id:1,revision:1,payload})
export const save=(payload,revision)=>query('PATCH','id=eq.1&revision=eq.'+revision+'&select=revision',{revision:revision+1,payload})
