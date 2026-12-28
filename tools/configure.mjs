import {randomBytes,createHash} from 'node:crypto'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const output=process.argv[2]
if(!output)throw Error('Supply a new output directory outside this repository')
mkdirSync(output,{mode:0o700})
const secret=randomBytes(32).toString('hex')
const digest=createHash('sha256').update(secret).digest('hex')
const sql=readFileSync(new URL('../db/setup.sql',import.meta.url),'utf8').replace('__SHA256__',digest)
const pins=Array.from({length:4},()=>randomBytes(8).toString('hex'))
writeFileSync(output+'/migration.sql',sql,{mode:0o600})
writeFileSync(output+'/.env','GE_ACCESS='+secret+'\nPINS='+pins.join(',')+'\n',{mode:0o600})
console.log('Created private configuration. Never commit it.')
