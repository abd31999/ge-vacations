import assert from 'node:assert/strict'
import {teamReport} from './reports.mjs'
const date='2027-05-24'
const staff=[0,1,2,3,0,0].map((role,id)=>({name:'n'+id,role,id,active:id!==5,hire:'2020-01-01',manager:id===4?7:1,project:id===4?8:2}))
const base={owner:0,a:date,b:'2027-05-26',status:'ok',type:1,note:'private'}
const s={staff,h:{},rows:[base,{...base,status:'wait',a:'2027-05-26'},{...base,owner:1,type:3,start:'10:00',end:'11:00',b:date},{...base,owner:4,status:'no'}]}
const read=u=>teamReport(s,u,date)?.people
assert.equal(read(0),undefined)
assert.deepEqual(read(1).map(x=>x.name),['n0'])
assert.equal(read(1)[0].pending,1)
assert.equal(read(1)[0].status,'إجازة')
assert.deepEqual(read(2).map(x=>x.name),['n0','n1'])
assert.deepEqual(read(2)[1].slots,['10:00 – 11:00'])
assert.equal(read(3).length,5)
assert.equal(read(3).at(-1).status,'لا طلب معتمد')
assert(!JSON.stringify(read(3)).includes('private'))
s.h[date]='عطلة رسمية'
assert(read(3).every(x=>x.status==='عطلة'&&!x.slots.length))
