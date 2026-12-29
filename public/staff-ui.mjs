import {dayText,roles,quota,validHire,allowance} from './rules.mjs'
export function staffUI({getState,modal,api,icon,escape,icons}){
 const $=s=>document.querySelector(s)
 const find=id=>getState().staff.find(x=>x.id===id)
 const pair=x=>({id:x.id,version:x.version})
 const norm=v=>v.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)&15))
 function results(term=''){
  const list=getState().staff.filter(x=>(x.name+' '+x.number+' '+roles[x.role]).includes(norm(term.trim())))
  return list.map(x=>`<button class="staff-row" onclick="staffDetails(${x.id})">
  <span class="person-icon c${x.role}">${icon(['user','briefcase','folder-kanban','shield-check'][x.role])}</span>
  <span class="person"><b>${escape(x.name)}</b><small>${x.number} · ${roles[x.role]}</small></span>
  <span class="amount">سنوية <b>${dayText(x.remaining[0])}</b></span><span class="amount">مرضية <b>${dayText(Math.max(0,x.remaining[1]))}</b></span>
  <span class="chip ${x.active?'ok':'cancel'}">${x.active?'نشط':'معطّل'}</span>${icon('chevron-left')}</button>`).join('')||'<p class="empty">لا توجد نتائج</p>'
 }
 function page(){
  return `<section class="panel staff"><div class="title"><h2>دليل الموظفين <small>(${getState().staff.length})</small></h2><div class="entry">${icon('search')}<input type="search" aria-label="بحث في الموظفين" placeholder="الاسم أو الرقم الوظيفي أو الدور" oninput="staffSearch(this.value)"></div></div><div id="staffList">${results()}</div></section>`
 }
 function staffDetails(id){
  const x=find(id)
  const name=i=>i==null?'':escape(find(i).name)
  modal('بيانات الموظف',`<div class="detail"><div class="row"><b>${name(id)}</b><span class="chip ${x.active?'ok':'cancel'}">${x.active?'نشط':'معطّل'}</span></div>
  ${x.number} · ${roles[x.role]}<br>تاريخ التعيين · <bdi>${x.hire}</bdi>
  ${x.manager!=null?'<br>المدير المباشر · '+name(x.manager):''}
  ${x.project!=null?'<br>مدير المشروع · '+name(x.project):''}</div>
  <div class="hint">المتبقي هذا العام · سنوية ${dayText(x.remaining[0])} يوم (منها ${dayText(x.carryLeft)} مرحّل) · مرضية ${dayText(Math.max(0,x.remaining[1]))} يوم</div>
  <button onclick="editStaff(${id})">${icon('user-pen')}تعديل البيانات</button>
  <button onclick="adjustStaff(${id})">${icon('calendar-cog')}تعديل الأرصدة</button>
  <button onclick="resetStaff(${id})">${icon('key-round')}إعادة تعيين الرمز السري</button>
  <button class="danger" onclick="removeStaff(${id})">حذف الموظف</button>
  ${id!==getState().u?`<button class="${x.active?'danger':'primary'}" onclick="statusStaff(${id})">${x.active?'تعطيل':'تفعيل'} الحساب</button>`:''}`)
 }
 const pinField='<label>الرمز السري الجديد<input type="password" name="pin" autocomplete="new-password" required minlength="6" maxlength="100" placeholder="6 أحرف أو أرقام على الأقل"></label>'
 function editStaff(id){
  const s=getState(),x=id==null?{}:find(id),add=id==null
  const select=(role,value)=>s.staff.filter(a=>a.active&&a.role===role&&a.id!==id).map(a=>`<option value="${a.id}" ${value===a.id?'selected':''}>${escape(a.name)} · ${a.number}</option>`).join('')
  modal(add?'إضافة موظف':'تعديل البيانات',`<form class="stack staff-form" id="staffForm">
  <label>الاسم الكامل<input name="name" required maxlength="80" value="${escape(x.name||'')}"></label>
  <div class="fields"><label>الرقم الوظيفي<input name="number" inputmode="numeric" required maxlength="20" value="${x.number||''}"></label>
  <label>تاريخ التعيين<input type="date" required name="hire" max="${s.today}" value="${x.hire||s.today}"></label></div>
  <label>الدور الوظيفي<select name="role" ${id===s.u?'disabled':''}>${roles.slice(0,4).map((n,i)=>`<option value="${i}" ${x.role===i?'selected':''}>${n}</option>`).join('')}</select></label>
  <label>المدير المباشر<select name="manager"><option value="">اختر المدير</option>${select(1,x.manager)}</select></label>
  <label>مدير المشروع<select name="project"><option value="">اختر مدير المشروع</option>${select(2,x.project)}</select></label>
  ${add?pinField:''}<div class="hint" id="autoBalance"></div>
  <button class="primary">${add?'إضافة الموظف':'حفظ التعديلات'}</button></form>`)
  const f=$('#staffForm'),el=f.elements
  function update(){
   for(const [k,needed] of [['manager',el.role.value==='2'],['project',el.role.value==='0']]){
    el[k].parentElement.hidden=!needed
    el[k].required=needed
   }
   $('#autoBalance').textContent=validHire(el.hire.value)&&el.hire.value<=s.today?'المتراكم قبل التعديلات هذا العام · سنوية '+dayText(quota(el.hire.value,s.today,s.h,s.clock.minute))+' يوم · مرضية 14.000 يوم':'حدّد تاريخ التعيين لحساب الاستحقاق'
  }
  f.oninput=update;update()
  f.onsubmit=e=>{
   e.preventDefault()
   api({...Object.fromEntries(new FormData(f)),...pair(x),action:add?'staffAdd':'staffEdit',role:+el.role.value,manager:el.manager.value===''?null:+el.manager.value,project:el.project.value===''?null:+el.project.value})
  }
 }
 function adjustStaff(id){
  const x=find(id),d=getState().today,year=d.slice(0,4),delta=x.adjust[year]||[0,0]
  const base=allowance(x.hire,d,{},getState().h,getState().clock.minute)
  modal('تعديل أرصدة '+year,`<form class="stack staff-form" id="adjustForm"><b>${escape(x.name)}</b>
  <small>المتراكم قبل التعديلات · سنوية ${dayText(base[0])} يوم · مرضية 14.000 يوم</small>
  <p>أدخل مجموع التعديل للسنة الحالية. استخدم رقمًا سالبًا للخصم أو صفرًا لإلغاء التعديل.</p>
  <div class="fields">${['annual','sick'].map((key,i)=>`<label>${i?'المرضية':'السنوية'} بالأيام<input type="number" dir="ltr" min="-365" max="365" name="${key}" required value="${delta[i]}"></label>`).join('')}</div>
  <div class="hint" id="after"></div><button class="primary">حفظ الأرصدة</button></form>`)
  const f=$('#adjustForm')
  f.oninput=()=>{
   const values=['annual','sick'].map((k,i)=>x.remaining[i]-delta[i]+Number(f.elements[k].value))
   $('#after').textContent='المتبقي بعد التعديل · سنوية '+dayText(values[0])+' يوم · مرضية '+dayText(Math.max(0,values[1]))+' يوم'
  }
  f.oninput()
  f.onsubmit=e=>{e.preventDefault();api({action:'staffBalance',...pair(x),year,annual:+f.elements.annual.value,sick:+f.elements.sick.value})}
 }
 function resetStaff(id){
  const x=find(id)
  modal('إعادة تعيين الرمز السري',`<form class="stack" id="resetForm"><b>${escape(x.name)} · ${x.number}</b>${pinField}<label>تأكيد الرمز<input type="password" required name="repeat" autocomplete="new-password"></label><small>سينتهي تسجيل الدخول على جميع أجهزة هذا الحساب.</small><button class="primary">حفظ الرمز</button></form>`)
  $('#resetForm').onsubmit=e=>{
   e.preventDefault()
   const {pin,repeat}=e.target.elements
   if(pin.value!==repeat.value){$('#failure').textContent='الرمزان غير متطابقين';return}
   api({action:'staffPin',...pair(x),pin:pin.value})
  }
 }
 function statusStaff(id){
  const x=find(id),verb=x.active?'تعطيل':'تفعيل'
  modal(verb+' الحساب',`<p>هل تريد ${verb} حساب ${escape(x.name)}؟</p><button class="${x.active?'danger':'primary'}" id="confirmStatus">تأكيد ${verb} الحساب</button>`)
  $('#confirmStatus').onclick=()=>api({action:'staffStatus',...pair(x)})
 }
 function removeStaff(id){
  const x=find(id)
  modal('حذف الموظف',`<p>سيُحذف حساب ${escape(x.name)} من الدليل ويُمنع دخوله مع حفظ السجل السابق. لا يمكن التراجع من التطبيق.</p><button class="danger" id="deleteStaff">تأكيد الحذف</button>`)
  $('#deleteStaff').onclick=()=>api({action:'staffDelete',...pair(x)})
 }
 Object.assign(window,{removeStaff,staffDetails,editStaff,adjustStaff,resetStaff,statusStaff,staffSearch:term=>{$('#staffList').innerHTML=results(term);icons()}})
 return page
}
