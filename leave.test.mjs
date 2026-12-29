import test from 'node:test'
import assert from 'node:assert/strict'
import {accrual,ledger,check,shift,usage,rate,charge,days,amman} from './public/rules.mjs'
import holidays from './holidays.json' with {type:'json'}
const hire='2026-01-01',clock={date:'2026-12-31',minute:1440}
const leave=(a,b,type=0)=>({a,b,type,status:'ok'})
const trip=(a,start='09:00',end='10:00',type=2)=>({...leave(a,a,type),start,end})
const verify=(r,rows=[])=>check(r,rows,holidays,hire,{},clock)
test('Amman schedule and December hire',()=>{
 assert.deepEqual(amman(new Date('2026-12-01T06:00Z')),{date:'2026-12-01',minute:540})
 const a='2026-12-01'
 for(const minute of [0,539,540,600,780,1020,1100])assert.equal(accrual(a,a,holidays,minute).elapsed,minute/3)
 const x=accrual(a,clock.date,holidays)
 assert.equal(x.elapsed,184*60);assert.equal(x.total,2024*60);assert.equal(x.earned,14*184/2024)
 assert.equal(accrual(hire,clock.date,holidays).earned,14)
 assert.equal(accrual('2020-02-01',clock.date,holidays).earned,21)
 assert.equal(rate('2021-12-01','2026-11-30'),14)
 assert.equal(rate('2021-12-01',a),21)
 assert.equal(accrual(a,'2026-12-05',holidays).elapsed,3*480)
 assert.equal(accrual(a,'2026-12-03',{['2026-12-02']:'عطلة'}).elapsed,2*480)
})
test('only approved working minutes, threshold, overlaps and insufficient balance',()=>{
 const a='2026-12-01'
 const rows=days(a,'2026-12-20',holidays).slice(0,8).map(d=>trip(d))
 assert.deepEqual(usage(rows,holidays,'2026'),[1,0,480])
 assert.equal(charge(trip(a,'08:00','10:00')),120)
 assert.equal(charge(trip(a,'16:00','19:00')),180)
 assert.equal(charge(trip(a,'09:00','12:00')),180)
 assert.equal(charge(trip(a,'09:00','12:01')),480)
 assert.deepEqual(usage([trip(a,'13:00','16:01',3),trip('2026-12-04'),{...trip(a),status:'wait'}],holidays,'2026'),[0,1,181])
 assert.equal(verify(trip(a,'17:00','18:00')),'')
 assert.equal(verify(trip(a,'01:00','09:00')),'')
 assert(verify(trip(a,'01:00','09:01')))
 assert(verify(trip(a,'11:00','10:00')))
 assert(verify(trip('2026-12-05')))
 assert(verify(trip(a,'14:00','15:00'),[trip(a,'09:00','13:00')]))
 assert.equal(verify(trip(a,'07:00','10:00')),'')
 assert(check(trip(a),[],holidays,a,{}, {date:a,minute:540}))
 assert.deepEqual(usage([leave('2026-05-24','2026-05-26')],holidays,'2026'),[1,0,0])
})
test('oldest credits first, never carry credits twice',()=>{
 const rows=[leave('2026-12-06','2026-12-09')]
 const account=y=>ledger(rows,holidays,hire,{}, {date:y+'-12-31',minute:1440})
 assert.equal(account(2026).balance,10)
 assert.equal(account(2027).carry,10)
 rows.push(leave('2027-01-03','2027-01-04'))
 assert.equal(account(2027).carryLeft,8)
 assert.equal(account(2027).balance,22)
 assert.equal(account(2028).carry,14)
 rows.push(...days('2027-02-01','2027-03-31',holidays).slice(0,10).map(d=>trip(d,'09:00','13:00')))
 assert.equal(account(2028).carry,12)
})
test('70 continuous maternity days, 42 after delivery, no deductions',()=>{
 const a='2026-12-01',r={...leave(a,shift(a,69),4),birth:shift(a,28)}
 assert.equal(verify(r),'')
 assert(verify({...r,birth:shift(a,29)}))
 assert(verify({...r,b:shift(a,68)}))
 assert(verify(trip(a),[r]))
 assert.deepEqual(usage([r],holidays,'2026'),[0,0,0])
})
test('departure deductions remain precise until displayed in days',async()=>{
 const {dayText}=await import('./public/rules.mjs')
 const hour=trip('2026-12-01')
 const account=ledger([hour],holidays,hire,{},clock)
 assert.equal(dayText(14),'14.000')
 assert.equal(dayText(account.balance),'13.875')
 assert.equal(dayText(charge(hour)/480),'0.125')
 assert.equal(dayText(charge({...hour,end:'12:01'})/480),'1.000')
 assert.equal(dayText(1.23456),'1.235')
})
