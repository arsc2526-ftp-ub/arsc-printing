// Supabase stand-in for the browser tests: `bun e2e/server.ts`. Everything lives in memory.
import {createHash,randomUUID} from 'node:crypto'
import {createSim} from '../supabase/tests/sim'
import {SIM_PORT} from './config'

declare const Bun:{serve(options:object):unknown}
const sim=await createSim()
await sim.db.query("insert into arsc_printing.print_workers(id,credential_hash,printer_key) values($1,$2,'brother-dcp-t220')",[randomUUID(),createHash('sha256').update('simulasi').digest('hex')])
const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}

Bun.serve({port:SIM_PORT,hostname:'127.0.0.1',maxRequestBodySize:20*1024*1024,async fetch(request:Request){
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors})
 // Lets a test read what really reached the database.
 if(new URL(request.url).pathname==='/uji/pesanan')return Response.json((await sim.db.query('select o.customer_name,o.status,o.amount_due,o.layout,o.copies,o.orientation,o.scale_mode,o.payment_status,j.status as job from arsc_printing.orders o left join arsc_printing.print_jobs j on j.order_id=o.id order by o.created_at')).rows)
 const response=await sim.handle(request)
 for(const [key,value] of Object.entries(cors))response.headers.set(key,value)
 return response
}})
