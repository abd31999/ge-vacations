// Run once with the authorized store environment. No passwords in logs or Git.
import {randomBytes} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {load,save} from '../store.mjs'
import {upgrade} from '../staff.mjs'
import {credential} from '../auth.mjs'
import {amman} from '../public/rules.mjs'
const {payload:s,revision}=await load()
upgrade(s)
if(s.staff.some(x=>x.role===4||x.number==='admin'))throw Error('Administrator already provisioned')
const pin=randomBytes(15).toString('hex')
s.staff.push({id:s.staff.length,active:true,version:1,role:4,number:'admin',name:'مسؤول النظام',hire:amman().date,project:null,manager:null,adjust:{},credential:credential(pin)})
writeFileSync(process.argv[2],['GE vacations','https://ge-vacations-pilot.onrender.com','Username: admin','Password: '+pin,'غيّر الرمز من صفحة حسابك بعد تسجيل الدخول.'].join('\n'),{mode:0o600,flag:'wx'})
if(!await save(s,revision))throw Error('Concurrent update. Credentials not active.')
console.log('Provisioned administrator, hierarchy version',s.hierarchy)
