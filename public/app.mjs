import {staffUI} from './staff-ui.mjs'
import {ledger,dayText,charge,hourly,valid,roles,names,check,days,off,shift,iso} from './rules.mjs'
import {art} from './art.mjs'
const $=s=>document.querySelector(s),dlg=$('dialog'),icon=n=>`<i data-lucide="${n}"></i>`,icons=()=>lucide.createIcons()
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=(d,options={day:'numeric',month:'long',year:'numeric'})=>new Date(d).toLocaleDateString('ar-JO-u-nu-latn',{...options,timeZone:'UTC'})
const labels={wait:'قيد الانتظار',ok:'مقبول',no:'مرفوض',cancel:'ملغى'}
const badge=i=>`<span class="icon c${i}">${icon(['tree-palm','heart-pulse','clock-3','stethoscope','baby'][i])}</span>`
const chip=r=>`<span class="chip ${r.status}">${labels[r.status]}</span>`
let state,u=0,page=0,month,filter='',timer
const me=()=>state.users[u],mine=()=>state.rows.filter(r=>r.owner===u),inbox=()=>state.rows.filter(r=>r.owner!==u)
const length=r=>{if(r.type===4)return '70 يومًا تقويميًا بأجر كامل';if(hourly(r.type))return 'خصم '+dayText(charge(r)/480)+' يوم من '+(r.type===2?'السنوية':'المرضية');let n=days(r.a,r.b,state.h).length;return n===1?'يوم واحد':n===2?'يومان':n+(n>10?' يومًا':' أيام')}
function modal(title,content){dlg.innerHTML=`<div class="title"><h2>${title}</h2><button aria-label="إغلاق" onclick="this.closest('dialog').close()">${icon('x')}</button></div><div class="stack">${content}<p class="error" id="failure"></p></div>`;if(!dlg.open)dlg.showModal();icons()}
function toast(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',3000)}
let expiry,session=sessionStorage.getItem('fosha')
function signIn(message=''){
 clearTimeout(expiry)
 sessionStorage.removeItem('fosha')
 session=null;state=null;u=0;month=null;page=0;filter=''
 dlg.close();dlg.innerHTML=''
 document.body.classList.add('signed-out')
 $('header').innerHTML=''
 $('main').innerHTML=`<section class="login-box panel">
 <div class="login-top"><div class="brand"><img src="/golden.svg" alt="Golden Electronics"><span dir="ltr">GE vacations</span></div>
 <button id="install" onclick="installApp()">${icon('download')} تثبيت التطبيق</button></div>
 <form class="stack" id="login">
 <div><h1>تسجيل الدخول</h1><p class="muted">بوابة الإجازات لموظفي Golden Electronics</p></div>
 <label for="employee">الرقم الوظيفي أو اسم المستخدم</label>
 <div class="entry">${icon('id-card')}<input id="employee" name="employee" autocapitalize="none" autocomplete="username" required maxlength="20" placeholder="الرقم الوظيفي أو اسم المستخدم"></div>
 <label for="pin">الرمز السري</label>
 <div class="entry">${icon('lock-keyhole')}<input id="pin" name="pin" type="password" required autocomplete="current-password" placeholder="أدخل الرمز السري"><button type="button" id="showPin" aria-label="إظهار الرمز السري">${icon('eye')}</button></div>
 <p id="loginError" role="alert" class="error">${escape(message)}</p>
 <button class="primary" type="submit">تسجيل الدخول ${icon('arrow-left')}</button>
 <button type="button" class="link" id="help">نسيت الرمز السري؟</button>
 </form></section>`
 icons()
 $('#help').onclick=()=>modal('استعادة بيانات الدخول','<p class="detail">تواصل مع مسؤول النظام في Golden Electronics للتحقق من رقمك الوظيفي وإعادة تعيين رمزك السري.</p>')
 $('#showPin').onclick=()=>{
  const show=$('#pin').type==='password'
  $('#pin').type=show?'text':'password'
  $('#showPin').innerHTML=icon(show?'eye-off':'eye')
  $('#showPin').setAttribute('aria-label',show?'إخفاء الرمز السري':'إظهار الرمز السري')
  icons()
 }
 $('#login').onsubmit=async e=>{
  e.preventDefault()
  const button=$('#login .primary')
  button.disabled=true
  $('#loginError').textContent=''
  try{await api({action:'login',...Object.fromEntries(new FormData(e.target))})}
  finally{button.disabled=false}
 }
}
async function api(data={}){
 const active=session
 try{
 const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Fosha-Session':active||''},body:JSON.stringify(data)})
 if(session!==active)return
 if(res.status===401&&data.action!=='login')return signIn(data.action==='logout'?'':'انتهت الجلسة. سجّل الدخول مجددًا.')
 if(res.status>=500||res.redirected)throw Error('تعذّر الاتصال بالخادم. أعد فتح التطبيق وتحقق من تسجيل الدخول.')
 if(!res.ok)throw Error(await res.text())
 if(data.action==='logout')return signIn()
 const result=await res.json()
 if(session!==active)return
 if(result.changed)return signIn('تم تغيير الرمز. سجّل الدخول بالرمز الجديد.')
 if(result.session){
  session=result.session
  sessionStorage.setItem('fosha',session)
 }
 clearTimeout(expiry)
 expiry=setTimeout(()=>signIn('انتهت الجلسة. سجّل الدخول مجددًا.'),Math.max(0,result.until-Date.now()))
 document.body.classList.remove('signed-out')
 state=result;u=state.u;state.synced=Date.now();
 if(data.id===u&&['staffPin','staffEdit'].includes(data.action))return signIn('تم حفظ التغييرات. سجّل الدخول مجددًا.')
 if(!allowed().includes(page))page=allowed()[0]
 month??=state.today.slice(0,7)+'-01'
 dlg.close();render()
 if(data.action&&data.action!=='login')toast(data.action==='new'?(state.role===1?'تم اعتماد الطلب':'تم إرسال الطلب للمراجعة'):'تم حفظ التغييرات')
 }catch(e){
 const message=e instanceof TypeError?'تعذّر الاتصال بالخادم. تحقق من الإنترنت ثم أعد المحاولة.':e.message
 if(data.action==='logout')return signIn('تم تسجيل الخروج محليًا لتعذّر الاتصال بالخادم.')
 if($('#loginError'))$('#loginError').textContent=message
 else if(dlg.open)$('#failure').textContent=message
 else if(!state)signIn(message)
 else toast(message)}
}
const staffPage=staffUI({getState:()=>state,modal,api,icon,escape,icons})
const nav=['الرئيسية','طلباتي','التقويم','الموافقات','الموظفون','التقارير']
function allowed(){return [[0,1,2],[0,1,2,3,5],[0,1,2,3,5],[5],[4,2]][state.role]}
function render(){
 const t=state.today
 $('header').innerHTML=`<div><button class="brand" onclick="go(0)"><img width="46" height="46" src="/icon.svg" alt=""><span dir="ltr">GE vacations<small>Golden Electronics</small></span></button>
 <nav>${nav.map((n,i)=>!allowed().includes(i)?'':`<button onclick="go(${i})" class="${page===i?'on':''}">${icon(['layout-dashboard','files','calendar-days','list-checks','users','chart-column'][i])}${state.role===4&&i===2?'العطل':n}</button>`).join('')}</nav>
 <button id="install" aria-label="تثبيت التطبيق" onclick="installApp()">${icon('download')}<span>تثبيت</span></button><button aria-label="الإشعارات" class="bell" onclick="notifications()">${icon('bell')}</button><button class="profile" onclick="account()">${u?`<span class="avatar c0">${me()[0][0]}</span>`:'<img src="/avatar.jpg" alt="أحمد">'}<div>${me()[0]}<small>${roles[state.role]}</small></div>${icon('chevron-down')}</button></div>`
 $('main').innerHTML=`<div class="row welcome"><div><h1>${page===4?'إدارة الموظفين':page?nav[page]:'مرحباً، '+me()[0].split(' ')[0]+' 👋'}</h1><p class="flex">${icon('calendar-days')}${fmt(t,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div><button class="primary" onclick="${page===4?'editStaff()':'requestForm()'}">${icon('plus')}${page===4?'إضافة موظف':'طلب جديد'}</button></div>`+
 (page===0?cards()+`<div class="bottom">${table()}${calendar()}</div>`:page===2?calendar():page===4?staffPage():page===5?reports():table())
 if(state.role>=3){
  $('.bell').remove()
  if(page!==4)$('.welcome .primary').remove()
  if(page===2)$('h1').textContent='العطل الرسمية'
 }
 if(page===5)bindReport()
 icons()
}
function clock(){
 const minutes=state.clock.minute+Math.floor((Date.now()-state.synced)/60000)
 return {date:shift(state.today,Math.floor(minutes/1440)),minute:minutes%1440}
}
function refreshQuota(){
 if(!state||document.hidden||dlg.open)return
 if(clock().date!==state.today){api();return}
 if(state.role<3&&!page&&$('.cards')){$('.cards').outerHTML=cards();icons()}
}
setInterval(refreshQuota,60000)
document.addEventListener('visibilitychange',refreshQuota)
function cards(){
 const {used,balance,sick,earned,carryLeft}=ledger(mine(),state.h,me()[1],state.adjust,clock())
 const year=state.today.slice(0,4)
 const total=[earned,14+(state.adjust[year]?.[1]||0)]
 return '<div class="cards">'+['الإجازات السنوية','الإجازات المرضية'].map((n,i)=>`<div class="panel card c${i}">${art(i)}<h3 class="flex">${badge(i)}${n}</h3>
 <div class="number">${dayText(Math.max(0,i?sick:balance))} <span>يوم متبقٍ</span></div>
 <small>${i?'المستحق':'المتراكم'} ${dayText(total[i])} · المستخدم ${dayText(used[i])}
 ${i===0?`<br>المرحّل ${dayText(carryLeft)} حتى نهاية ${year}`:sick<0?`<br>تمديد مرضي ${dayText(-sick)} يوم`:''}</small></div>`).join('')+'</div>'
}
function table(){
 let rows=page===3?inbox():mine()
 if(!page)rows=rows.slice(0,5)
 else if(filter)rows=rows.filter(r=>r.status===filter)
 return `<section class="panel"><div class="title"><h2>${page===3?'طلبات الفريق':page?'سجل الطلبات':'أحدث الطلبات'}</h2>${!page?`<button class="link" onclick="go(1)">عرض الكل ${icon('arrow-left')}</button>`:`<select aria-label="حالة الطلب" onchange="updateFilter(this.value)"><option value="">كل الحالات</option>${Object.entries(labels).map(([k,v])=>`<option value="${k}" ${k===filter?'selected':''}>${v}</option>`).join('')}</select>`}</div>
 <div class="table"><table><thead><tr><th>نوع الطلب</th><th>${page===3?'مقدم الطلب':'تاريخ البدء'}</th><th>المدة</th><th>الحالة</th><th></th></tr></thead><tbody>
 ${rows.map(r=>`<tr onclick="details(${r.id})"><td><button class="flex">${badge(r.type)}${names[r.type]}</button></td><td>${page===3?state.users[r.owner][0]:fmt(r.a)}</td><td>${length(r)}</td><td>${chip(r)}</td><td><span class="arrow">${icon('chevron-left')}</span></td></tr>`).join('')}</tbody></table></div>${rows.length?'':'<p class="empty">لا توجد طلبات</p>'}</section>`
}
function calendar(){
 let first=shift(month,-((new Date(month).getUTCDay()+1)%7)),n=35
 if(shift(first,35).slice(0,7)===month.slice(0,7))n=42
 return `<section class="calendar panel ${page?'big':''}"><div class="row" style="margin:0"><h2>${page?'تقويم الإجازات':'تقويمي'}</h2><button class="link" onclick="resetMonth()">اليوم</button></div><div class="row"><h3>${fmt(month,{month:'long',year:'numeric'})}</h3><div class="flex">${[-1,1].map(i=>`<button aria-label="${i===1?'التالي':'السابق'}" class="square" onclick="move(${i})">${icon(i===1?'chevron-left':'chevron-right')}</button>`).join('')}</div></div>
 <div class="grid">${['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'].map(x=>'<small>'+x+'</small>').join('')}${Array.from({length:n},(_,i)=>{
 let d=shift(first,i),h=state.h[d],has=mine().some(r=>r.a<=d&&r.b>=d&&r.status==='ok'&&(r.type===4||!off(d,state.h)))
 return `<button class="day ${d.slice(0,7)!==month.slice(0,7)?'faded':h?'holiday':has?'leave':''} ${d===state.today?'today':''}" title="${escape(h||fmt(d))}" onclick="day('${d}')">${+d.slice(-2)}</button>`
 }).join('')}</div><div class="legend"><span style="--dot:#235440">اليوم</span><span style="--dot:#7cd8bd">طلب مقبول</span><span style="--dot:#ffbe61">عطلة رسمية</span></div>
 ${page?`<div class="stack" style="margin-top:25px"><h3>العطل الرسمية</h3><small>الجمعة والسبت عطلة أسبوعية. التواريخ التقديرية تخضع للبلاغات الرسمية.</small>${Object.keys(state.h).filter(d=>d.startsWith(month.slice(0,7))).sort().map(d=>`<button onclick="day('${d}')">${fmt(d)} · ${escape(state.h[d])}</button>`).join('')||'لا توجد عطل مسجّلة لهذا الشهر'}${state.role===4?'<button onclick="holiday()">+ إضافة عطلة</button>':''}</div>`:''}</section>`
}
function account(){
 modal('حسابي',`<div class="detail"><b>${me()[0]}</b> · ${roles[state.role]}<br>الرقم الوظيفي · ${state.employee}${state.role===4?'':'<br>تاريخ بدء العمل · '+fmt(me()[1])}</div><button id="changePin">تغيير الرمز السري</button><button class="danger" id="logout">${icon('log-out')}تسجيل الخروج</button>`)
 $('#changePin').onclick=()=>{
  modal('تغيير الرمز السري',`<form class="stack" id="pinForm">
  <label>الرمز الحالي<input required type="password" autocomplete="current-password" name="current"></label>
  <label>الرمز الجديد<input required minlength="6" maxlength="100" type="password" autocomplete="new-password" name="pin"></label>
  <label>تأكيد الرمز الجديد<input required type="password" autocomplete="new-password" name="repeat"></label>
  <small>استخدم 6 أحرف أو أرقام على الأقل. سيُطلب منك الدخول مجددًا على جميع أجهزتك.</small>
  <button class="primary">حفظ الرمز</button></form>`)
  $('#pinForm').onsubmit=e=>{
   e.preventDefault()
   const {current,pin,repeat}=e.target.elements
   if(pin.value!==repeat.value){$('#failure').textContent='الرمزان غير متطابقين';return}
   api({action:'changePin',current:current.value,pin:pin.value})
  }
 }
 $('#logout').onclick=()=>api({action:'logout'})
}
function links(rows){return rows.map(r=>`<button onclick="details(${r.id})">${badge(r.type)}${names[r.type]} · ${fmt(r.a)} ${chip(r)}</button>`).join('')}
function day(d){modal(fmt(d),(off(d,state.h)?`<div class="hint">${escape(off(d,state.h))}</div>`:state.role>=3?'':`<button onclick="requestForm('${d}')">+ طلب جديد</button>`)+links(mine().filter(r=>r.a<=d&&r.b>=d))+(state.role===4?`<button onclick="holiday('${d}')">إدارة العطلة الرسمية</button>`:''))}
function holiday(d=state.today){modal('إدارة العطل',`<form id="holidayForm" class="stack"><input type="date" required name="date" value="${d}"><input required name="name" maxlength="70" placeholder="اسم العطلة" value="${escape(state.h[d]||'')}"><small>يُعاد احتساب الطلبات السابقة عند تعديل العطل.</small><button class="primary">حفظ العطلة</button></form>${state.h[d]?`<button onclick="actHoliday('${d}')">إزالة العطلة</button>`:''}`);$('#holidayForm').onsubmit=e=>{e.preventDefault();api({action:'holiday',...Object.fromEntries(new FormData(e.target))})}}
function details(id){
 const r=state.rows.find(r=>r.id===id),review=r.status==='wait'&&r.stage===u
 modal(names[r.type],`<div class="row">${state.users[r.owner][0]} ${chip(r)}</div><div class="detail">${fmt(r.a)} ${hourly(r.type)?`<bdi>${r.start} – ${r.end}</bdi>`:r.a===r.b?'':' — '+fmt(r.b)}<br>المدة المحتسبة · ${length(r)}${r.type===4?'<br>الولادة المتوقعة أو الفعلية · '+fmt(r.birth):''}<br>${escape(r.note)}${r.type===1?'<br>تم تأكيد توفر التقرير الطبي'+(r.extension?' ومستندات التمديد':''):''}</div>
 ${r.history.map(([i,a,d,role])=>`<small>${roles[role??i]} · ${labels[a]} · ${fmt(d)}</small>`).join('')}
 ${r.status==='wait'?`<div class="hint">${r.owner===u&&review?'طلب سابق بانتظار تأكيدك':'بانتظار موافقة '+r.reviewer}</div>${r.owner===u&&review?`<button class="primary" onclick="action('confirm',${id})">تأكيد الطلب</button><button class="danger" onclick="action('cancel',${id})">إلغاء الطلب</button>`:review?`<div class="fields"><button class="primary" onclick="action('ok',${id})">موافقة</button><button class="danger" onclick="action('no',${id})">رفض</button></div>`:r.owner===u?`<button class="danger" onclick="action('cancel',${id})">إلغاء الطلب</button>`:''}`:''}`)
}
function requestForm(d=state.today,type=0){
 if(state.role>=3)return
 modal('طلب جديد',`<div class="choices">${names.map((n,i)=>`<button class="c${i} ${i===type?'selected':''}" onclick="requestForm(document.querySelector('#startDate').value||'${d}',${i})">${badge(i)}${n}</button>`).join('')}</div>
 <form class="stack" id="request"><div class="${!hourly(type)?'fields':''}"><label>${!hourly(type)?'تاريخ البداية':'تاريخ المغادرة'}<input type="date" id="startDate" name="a" required value="${d}"></label>
 ${type===4?`<label>تاريخ النهاية<input type="date" name="b" readonly value="${shift(d,69)}"></label></div>
 <label>تاريخ الولادة المتوقع أو الفعلي<input name="birth" type="date" required value="${d}"></label>
 <div class="hint">10 أسابيع متصلة بأجر كامل، منها 6 أسابيع على الأقل بعد الولادة. تشمل العطل ولا تخصم من السنوية أو المرضية.` :type<2?`<label>تاريخ النهاية<input type="date" name="b" required value="${shift(d,type===0?1:0)}"></label>`:'</div><div class="fields"><label>وقت البداية<input name="start" type="time" value="09:00" required></label><label>وقت النهاية<input name="end" type="time" value="10:00" required></label>'}</div>
 ${hourly(type)?'<small>الدوام مرن حتى 8 ساعات في اليوم نفسه. ما زاد على 3 ساعات يُحسب يومًا كاملًا.</small>':''}
 <div id="estimate"></div>
 ${type===1?'<label><input type="checkbox" required name="report"> لديّ تقرير طبي معتمد لتقديمه للإدارة</label><label><input type="checkbox" name="extension"> تمديد بتقرير استشفاء أو اعتماد اللجنة الطبية المختصة</label>':''}
 <label>ملاحظات (اختياري)<textarea rows="2" name="note" maxlength="500" placeholder="أضف ملاحظة للمراجع"></textarea></label><button class="primary">إرسال الطلب ${icon('send')}</button></form>`)
 const form=$('#request')
 function validate(){
 const r=Object.fromEntries(new FormData(form));r.type=type;r.extension=!!r.extension
 if(hourly(type))r.b=r.a
 if(type===4&&valid(r.a)){
  form.elements.b.value=r.b=shift(r.a,69)
  const birth=form.elements.birth
  if(birth.value===birth.dataset.start||birth.value===d&&!birth.dataset.start)birth.value=r.birth=r.a
  birth.dataset.start=r.a
  birth.min=r.a;birth.max=shift(r.a,28)
 }
 const err=check(r,mine(),state.h,me()[1],state.adjust,clock())
 let skip=err||type===4?0:(Date.parse(r.b)-Date.parse(r.a))/86400000+1-days(r.a,r.b,state.h).length
 $('#estimate').className=err?'error':'hint'
 $('#estimate').textContent=err||'المدة المحتسبة · '+length(r)+(skip?' — عدد أيام العطل المستبعدة '+skip:'')
 return err?null:r
 }
 form.oninput=validate;validate()
 form.onsubmit=e=>{e.preventDefault();const r=validate();if(r)api({...r,action:'new'})}
}
Object.assign(window,{requestForm,details,account,holiday,day,actHoliday:date=>api({action:'holiday',date,name:''}),action:(action,id)=>api({action,id}),notifications:()=>modal('الإشعارات',links([...inbox().filter(r=>r.stage===u&&r.status==='wait'),...mine().slice(0,4)])||'لا توجد إشعارات'),go:i=>{window.scrollTo(0,0);page=i;filter='';api()},updateFilter:v=>{filter=v;render()},move:i=>{month=shift(month,i===1?32:-1).slice(0,7)+'-01';render()},resetMonth:()=>{month=state.today.slice(0,7)+'-01';render()}})
if(session)api();else signIn()

let pendingInstall
function installed(){
 document.body.classList.add('installed')
 pendingInstall=null
}
if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)installed()
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault()
 pendingInstall=event
})
window.addEventListener('appinstalled',installed)
window.installApp=async()=>{
 if(pendingInstall){
  const prompt=pendingInstall
  pendingInstall=null
  try{await prompt.prompt();if((await prompt.userChoice).outcome==='accepted')installed();return}catch{}
 }
 modal('تثبيت GE vacations على الهاتف',`<div class="detail"><b>آيفون</b><p>افتح الرابط في Safari واضغط على «مشاركة» ثم «إضافة إلى الشاشة الرئيسية». فعّل «فتح كتطبيق ويب» إذا ظهر الخيار، ثم اضغط على «إضافة».</p></div>
 <div class="detail"><b>أندرويد</b><p>افتح الرابط في Chrome، واضغط على قائمة النقاط الثلاث ثم «إضافة إلى الشاشة الرئيسية» واختر «تثبيت».</p></div>
 <small>افتح GE vacations من الشاشة الرئيسية وسجّل الدخول برقمك الوظيفي ورمز الدخول. يتطلب التطبيق اتصالًا بالإنترنت.</small>
 <button class="primary" id="copy">نسخ رابط التطبيق</button>`)
 $('#copy').onclick=async()=>{
 const url=location.origin+'/'
 try{await navigator.clipboard.writeText(url);$('#copy').textContent='تم نسخ الرابط'}
 catch{$('#copy').outerHTML=`<input readonly dir="ltr" value="${escape(url)}" onclick="this.select()">`}
 }
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})

function reports(){
 const {people,holiday,from,to,period}=state.report
 const groups=['الموظفون','إجازة','مغادرة','طلبات معلّقة']
 const matches=(x,i)=>!i||(i===3?x.pending>0:i===1?x.leave>0:x.exits>0)
 const counts=groups.map((_,i)=>i===3?people.reduce((n,x)=>n+x.pending,0):people.filter(x=>matches(x,i)).length)
 return `<section class="report">
 <div class="row"><h2>${state.role===3?'إجازات المديرين ومديري المشاريع':'تقرير الفريق'}</h2><button class="link" id="reloadReport">${icon('refresh-cw')} تحديث</button></div>
 <div class="panel range"><div class="periods">${['اليوم','هذا الأسبوع','هذا الشهر','فترة محددة'].map((label,i)=>`<button data-period="${['today','week','month','custom'][i]}" aria-pressed="${period===['today','week','month','custom'][i]}">${label}</button>`).join('')}</div>
 <form id="range" class="fields" ${period==='custom'?'':'hidden'}><label>من<input name="from" type="date" required value="${from}"></label><label>إلى<input name="to" type="date" required value="${to}"></label><button class="primary">عرض التقرير</button></form>
 <div class="row"><bdi>${from} – ${to}</bdi><button class="link" id="csv">تنزيل CSV</button></div></div>
 ${holiday?`<p class="chip wait">${escape(holiday)}</p>`:''}
 <div class="metrics">${groups.map((label,i)=>`<button class="panel c${i}" data-group="${i}" aria-pressed="${i===0}"><span class="icon">${icon(['users','tree-palm','clock-3','hourglass'][i])}</span><span>${label}<strong>${counts[i]}</strong></span></button>`).join('')}</div>
 <small>حسب توقيت عمّان. الأرقام تخص الفترة المحددة. يعرض الإجمالي أيام الإجازات والمغادرات المعتمدة.</small>
 <div class="panel roster"><div class="row"><h2>الموظفون</h2><input type="search" id="findPerson" placeholder="الاسم أو الرقم الوظيفي" aria-label="الاسم أو الرقم الوظيفي"></div>
 <div id="results" aria-live="polite"></div></div></section>`
}
function bindReport(){
 const {period,from,to}=state.report
 $('#reloadReport').onclick=()=>api({range:{period,from,to}})
 for(const b of document.querySelectorAll('[data-period]'))b.onclick=()=>{
  const period=b.dataset.period
  if(period==='custom'){$('#range').hidden=false;return}
  api({range:{period}})
 }
 $('#range').onsubmit=e=>{
  e.preventDefault()
  api({range:{period:'custom',...Object.fromEntries(new FormData(e.target))}})
 }
 let group=0
 const input=$('#findPerson')
 function draw(){
  const q=input.value.trim().toLowerCase()
  const list=state.report.people.filter(x=>(!group||(group===3?x.pending>0:group===1?x.leave>0:x.exits>0))&&(x.name+' '+x.number).toLowerCase().includes(q))
  $('#csv').onclick=()=>{
   const lines=[['من','إلى','الموظف','الرقم','الدور','أيام الإجازة','عدد المغادرات','الإجمالي بالأيام','طلبات معلقة','التواريخ'],...list.map(x=>[from,to,x.name,x.number,roles[x.role],x.leave,x.exits,dayText(x.total),x.pending,x.slots.join(' | ')])]
   const csv=lines.map(line=>line.map(v=>'"'+String(v).replace(/^([=+@\-\t\r])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')
   const link=document.createElement('a')
   link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
   link.download='GE-'+from+'-'+to+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
  }
  $('#results').innerHTML=list.map(x=>`<div class="person">
  <div><b>${escape(x.name)}</b><small>${roles[x.role]} · ${escape(x.number)}</small></div>
  <div><span class="chip ${x.status==='إجازة'||x.status==='مغادرة'?'ok':''}">${dayText(x.total)} يوم</span><small>أيام الإجازة ${x.leave} · المغادرات ${x.exits}</small>
  ${x.slots.map(slot=>`<small dir="ltr">${escape(slot)}</small>`).join('')}</div>
  <span class="chip ${x.pending?'wait':''}">طلبات معلّقة · ${x.pending}</span></div>`).join('')||'<p class="empty">لا توجد نتائج</p>'
 }
 input.oninput=draw
 const buttons=document.querySelectorAll('[data-group]')
 for(const button of buttons)button.onclick=()=>{
  group=Number(button.dataset.group)
  for(const b of buttons)b.setAttribute('aria-pressed',String(b===button))
  draw()
 }
 draw()
}
