import assert from 'node:assert/strict'
import {teamReport} from './reports.mjs'
import {upgrade,route} from './staff.mjs'
const date='2027-05-24'
const staff=[0,1,2,3,0,0,4,1,2].map((role,id)=>({name:'n'+id,role,id,active:id!==5,hire:'2020-01-01',manager:id===4?7:1,project:id===4||id===7?8:2}))
const base={history:[],owner:0,a:'2027-05-23',b:'2027-05-26',status:'ok',type:1,note:'private'}
const s={staff,h:{'2027-05-25':'عطلة'},rows:[base,{...base,status:'wait',a:'2027-05-26'},{...base,owner:1,type:3,start:'18:00',end:'19:00',a:date,b:date},{...base,owner:4,status:'no'}]}
upgrade(s)
assert.equal(staff[2].manager,1)
assert.equal(s.rows[1].stage,2)
assert.equal(route(staff,{owner:0,history:[[2,'ok']]}),1)
const read=(u,range)=>teamReport(s,u,date,range)?.people
assert.equal(read(0),undefined)
assert.equal(read(6),undefined)
assert.deepEqual(read(1).map(x=>x.name),['n0','n2'])
assert.deepEqual(read(2).map(x=>x.name),['n0'])
assert.equal(read(2)[0].pending,0)
assert.equal(read(2)[0].leave,1)
assert.deepEqual(read(3).map(x=>x.role),[1,2,1,2])
assert.equal(read(3)[0].total,0.125)
assert(!JSON.stringify(read(3)).includes('private'))
for(const period of ['week','month']){
 const x=read(2,{period})[0]
 assert.equal(x.pending,1)
 assert.equal(x.leave,3)
}
assert.equal(read(2,{period:'custom',from:date,to:'2027-05-26'})[0].leave,2)
assert.throws(()=>read(2,{period:'custom',from:'2027-05-26',to:date}))
