// Offline simulation of member and guest orders: the reviewed production SQL runs in an in-memory
// Postgres (PGlite), behind the real API routes and the real worker. Only Supabase's HTTP layer, Auth
// and the `lp` binary are stand-ins, so this proves neither the remote project nor paper output.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {PDFDocument} from 'pdf-lib'
import {createSim,emailOf} from './sim'

const SUPABASE='http://127.0.0.1:54399',APP='http://127.0.0.1:3000'
const env:Record<string,string>={ARSC_LOCAL_MODE:'true',ARSC_LOCAL_SUPABASE_URL:SUPABASE,ARSC_LOCAL_SUPABASE_SERVICE_ROLE_KEY:'synthetic-service-key',
 ARSC_DB_SCHEMA:'arsc_printing',ARSC_STORAGE_BUCKET:'arsc_printing_documents',ARSC_LOCAL_CAPABILITY_SECRET:randomBytes(32).toString('hex')}

async function a4Pdf(pages:number){
 const doc=await PDFDocument.create()
 for(let i=0;i<pages;i++)doc.addPage([595.28,841.89]).drawText(`Halaman sintetis ${i+1}`,{x:72,y:700})
 return new Uint8Array(await doc.save())
}

test('member order prints without approval; guest and unregistered accounts do not',{timeout:60_000},async()=>{
 const saved=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]])),realFetch=globalThis.fetch
 Object.assign(process.env,env)
 const dir=mkdtempSync(path.join(tmpdir(),'arsc-member-sim-'))
 const {db,people,handle}=await createSim()
 try{
  const routes={orders:await import('../../src/app/api/orders/route'),upload:await import('../../src/app/api/upload/route'),mine:await import('../../src/app/api/member/orders/route'),
   queue:await import('../../src/app/api/queue/route'),action:await import('../../src/app/api/admin/orders/[id]/action/route'),members:await import('../../src/app/api/admin/members/route'),claim:await import('../../src/app/api/worker/claim/route'),
   document:await import('../../src/app/api/worker/jobs/[id]/document/route'),events:await import('../../src/app/api/worker/jobs/[id]/events/route')}
  globalThis.fetch=(async(input:string|URL|Request,init?:RequestInit)=>{
   const request=new Request(input,init),url=new URL(request.url),p=url.pathname
   if(url.origin===APP){
    const id=p.split('/')[4],context={params:Promise.resolve({id})}
    if(p==='/api/worker/claim')return routes.claim.POST(request)
    if(p.endsWith('/document'))return routes.document.GET(request,context)
    if(p.endsWith('/events'))return routes.events.POST(request,context)
   }
   assert.equal(url.origin,SUPABASE,'simulation must never reach a real host')
   return handle(request)
  }) as typeof fetch

  const bearer=(id:string)=>({Authorization:`Bearer ${id}`})
  const create=async(options:Record<string,unknown>,headers:Record<string,string>={})=>routes.orders.POST(new Request(APP+'/api/orders',{method:'POST',
   headers:{Origin:APP,'Content-Type':'application/json','Idempotency-Key':randomUUID(),...headers},body:JSON.stringify({customer_name:'Sintetis',contact:'sintetis',copies:1,color_mode:'bw',paper_size:'A4',...options})}))
  const send=async(orderId:string,kind:'document'|'proof',bytes:Uint8Array,headers:Record<string,string>)=>{
   const form=new FormData();form.append('orderId',orderId);form.append('kind',kind)
   form.append('file',new Blob([Buffer.from(bytes)],{type:kind==='document'?'application/pdf':'image/png'}),kind==='document'?'uji.pdf':'bukti.png')
   const encoded=new Request(APP,{method:'POST',body:form})
   return routes.upload.POST(new Request(APP+'/api/upload',{method:'POST',headers:{Origin:APP,'Content-Type':encoded.headers.get('content-type')!,...headers},body:await encoded.arrayBuffer()}))
  }
  const act=async(id:string,body:Record<string,unknown>)=>{
   const {rows}=await db.query<{version:number}>('select version from arsc_printing.orders where id=$1',[id])
   const response=await routes.action.POST(new Request(`${APP}/api/admin/orders/${id}/action`,{method:'POST',headers:{Origin:APP,'Content-Type':'application/json',...bearer(people.admin)},body:JSON.stringify({expectedVersion:rows[0].version,...body})}),{params:Promise.resolve({id})})
   assert.equal(response.status,200,`${body.action}: ${await response.clone().text()}`)
  }
  const state=async(id:string)=>(await db.query<{status:string;payment_status:string;amount_due:number;job:string|null}>('select o.status,o.payment_status,o.amount_due,j.status as job from arsc_printing.orders o left join arsc_printing.print_jobs j on j.order_id=o.id where o.id=$1',[id])).rows[0]

  // A valid ARSC login that is not registered in Printing gets no member treatment.
  const refused=await create({},bearer(people.outsider))
  assert.equal(refused.status,403);assert.equal((await refused.json()).error.code,'NOT_MEMBER')

  // E2E scenarios #3 and #4 from the production test plan, plus an original-size thesis page.
  const handout=await (await create({layout:'2-up',orientation:'landscape'},bearer(people.member))).json() as {id:string}
  const notes=await (await create({layout:'4-up',copies:2},bearer(people.member))).json() as {id:string}
  const thesis=await (await create({scale_mode:'100'},bearer(people.member))).json() as {id:string}
  const four=await a4Pdf(4),two=await a4Pdf(2)

  // No registered printer: the file is kept, the customer gets a readable reason, and retrying works.
  const blocked=await send(handout.id,'document',four,bearer(people.member))
  assert.equal(blocked.status,503);const reason=(await blocked.json()).error
  assert.equal(reason.code,'NO_WORKER');assert.match(reason.message,/printer/)
  assert.deepEqual(await state(handout.id),{status:'pending_verification',payment_status:'pending',amount_due:600,job:null})
  const workerId=randomUUID(),workerSecret=randomBytes(32).toString('hex')
  await db.query("insert into arsc_printing.print_workers(id,credential_hash,printer_key) values($1,$2,'brother-dcp-t220')",[workerId,createHash('sha256').update(workerSecret).digest('hex')])

  for(const [id,bytes] of [[handout.id,four],[notes.id,four],[thesis.id,two]] as const)assert.equal((await send(id,'document',bytes,bearer(people.member))).status,200)
  for(const id of [handout.id,notes.id,thesis.id])assert.deepEqual(await state(id),{status:'queued',payment_status:'pending',amount_due:600,job:'ready'})
  assert.equal((await send(notes.id,'document',two,bearer(people.otherMember))).status,403,'another member cannot touch the order')

  // Guest: needs proof and operator approval before a job exists.
  const guestResponse=await create({color_mode:'color'}),guest=await guestResponse.json() as {id:string;csrfToken:string}
  const guestHeaders={Cookie:guestResponse.headers.get('set-cookie')!.split(';')[0],'X-CSRF-Token':guest.csrfToken}
  assert.equal((await send(guest.id,'document',two,guestHeaders)).status,200)
  assert.equal((await send(guest.id,'proof',new Uint8Array(readFileSync('tests/fixtures/proof.png')),guestHeaders)).status,200)
  assert.deepEqual(await state(guest.id),{status:'pending_verification',payment_status:'pending',amount_due:1000,job:null})
  assert.equal((await (await routes.queue.GET()).json()).count,3,'only the member orders wait for the printer')
  const mine=await (await routes.mine.GET(new Request(APP+'/api/member/orders',{headers:bearer(people.member)}))).json() as {items:{id:string}[]}
  assert.deepEqual(new Set(mine.items.map(o=>o.id)),new Set([handout.id,notes.id,thesis.id]))
  await act(guest.id,{action:'verify_payment'})
  await act(guest.id,{action:'approve',workerId,printerKey:'brother-dcp-t220'})
  assert.equal((await state(guest.id)).job,'ready')

  // The secretariat server comes online: the real worker and CUPS adapter drain the queue in order.
  const {PrintWorker}=await import('../../worker/main.mjs'),{CupsPrinterAdapter}=await import('../../worker/cups-printer.mjs')
  const submitted:string[][]=[]
  const run=async(command:string,args:string[])=>{
   if(command!=='lp')return {stdout:'  job-state (enum) = completed\n  printer-state-reasons (keyword) = none\n'}
   submitted.push(args);return {stdout:`request id is BROTHER_DCP_T220-${submitted.length} (1 file(s))\n`}
  }
  const printer=new CupsPrinterAdapter({queue:'BROTHER_DCP_T220',printerKey:'brother-dcp-t220',receiptsDir:path.join(dir,'receipts'),run} as never)
  const worker=new PrintWorker({workerId,workerSecret,printerKey:'brother-dcp-t220',apiBaseUrl:APP,allowedOrigins:[SUPABASE],storageOrigin:SUPABASE,stateDir:path.join(dir,'state'),tempDir:path.join(dir,'temp'),printer})
  assert.equal(worker.state.acquireLock(workerId),true)
  try{for(let i=0;i<4;i++){const job=await worker.claimJob();assert.ok(job);assert.equal((await worker.processJob(job)).status,'backend_completed')}assert.equal(await worker.claimJob(),null)}
  finally{worker.stopHeartbeat();worker.state.releaseLock()}
  const options=submitted.map(args=>[args[args.indexOf('-n')+1],...['number-up=','orientation-requested=','print-scaling=','fit-to-page'].map(o=>args.find(a=>a.startsWith(o))).filter(Boolean)].join(' '))
  assert.deepEqual(options,['1 number-up=2 orientation-requested=4 fit-to-page','2 number-up=4 orientation-requested=3 fit-to-page','1 number-up=1 orientation-requested=3 print-scaling=none','1 number-up=1 orientation-requested=3 fit-to-page'])

  // Members may collect first and settle later.
  await act(handout.id,{action:'deliver'});await act(handout.id,{action:'verify_payment'})
  assert.deepEqual(await state(handout.id),{status:'delivered',payment_status:'verified',amount_due:600,job:'backend_completed'})

  // An admin manages access without SQL; emails without an ARSC login are reported back.
  const access=async(by:string,body:object)=>routes.members.POST(new Request(APP+'/api/admin/members',{method:'POST',headers:{Origin:APP,'Content-Type':'application/json',...bearer(by)},body:JSON.stringify(body)}))
  assert.equal((await access(people.member,{emails:[emailOf('outsider')],kind:'member',enabled:true})).status,403)
  assert.deepEqual(await (await access(people.admin,{emails:[emailOf('outsider').toUpperCase(),'belum-daftar@contoh.test'],kind:'member',enabled:true})).json(),{changed:1,missing:['belum-daftar@contoh.test']})
  assert.equal((await create({},bearer(people.outsider))).status,201)
  await access(people.admin,{emails:[emailOf('outsider')],kind:'member',enabled:false})
  assert.equal((await create({},bearer(people.outsider))).status,403)
  const own=await access(people.admin,{emails:[emailOf('admin')],kind:'admin',enabled:false})
  assert.equal(own.status,409);assert.equal((await own.json()).error.code,'SELF_REMOVAL')
  assert.equal((await access(people.admin,{emails:[emailOf('otherMember')],kind:'admin',enabled:true})).status,200)
  const list=(await (await routes.members.GET(new Request(APP+'/api/admin/members',{headers:bearer(people.otherMember)}))).json()).items as {email:string;member:boolean;admin:boolean;self:boolean}[]
  assert.deepEqual(list.filter(x=>x.admin).map(x=>[x.email,x.self]),[[emailOf('otherMember'),true],[emailOf('admin'),false]])
  assert.equal(list.find(x=>x.email===emailOf('outsider'))?.member,false)

  // Halo's account deletion removes the shared login; roles go with it and the order record stays.
  await db.query("insert into arsc_printing.user_roles(user_id,role) values($1,'customer')",[people.member])
  await db.query('delete from auth.users where id=any($1::uuid[])',[[people.member,people.admin]])
  assert.deepEqual((await db.query('select member_id,verified_by,amount_due from arsc_printing.orders where id=$1',[handout.id])).rows,[{member_id:null,verified_by:null,amount_due:600}])
 }finally{
  globalThis.fetch=realFetch
  for(const [k,v] of Object.entries(saved))if(v===undefined)delete process.env[k];else process.env[k]=v
  await db.close();rmSync(dir,{recursive:true,force:true})
 }
})
