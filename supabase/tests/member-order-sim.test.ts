// Offline simulation of member and guest orders: the reviewed production SQL runs in an in-memory
// Postgres (PGlite), behind the real API routes and the real worker. Only Supabase's HTTP layer, Auth
// and the `lp` binary are stand-ins, so this proves neither the remote project nor paper output.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {PGlite} from '@electric-sql/pglite'
import {PDFDocument} from 'pdf-lib'

const SUPABASE='http://127.0.0.1:54399',APP='http://127.0.0.1:3000'
const env:Record<string,string>={ARSC_LOCAL_MODE:'true',ARSC_LOCAL_SUPABASE_URL:SUPABASE,ARSC_LOCAL_SUPABASE_SERVICE_ROLE_KEY:'synthetic-service-key',
 ARSC_DB_SCHEMA:'arsc_printing',ARSC_STORAGE_BUCKET:'arsc_printing_documents',ARSC_LOCAL_CAPABILITY_SECRET:randomBytes(32).toString('hex')}

const ident=(name:string)=>{assert.match(name,/^[a-z_][a-z0-9_]*$/);return `"${name}"`}
type Filter=[column:string,op:string,value:string]

/** The small PostgREST subset the app uses: eq/in filters, one embedded table, insert, update and RPC. */
async function rest(db:PGlite,url:URL,method:string,headers:Headers,body:string|undefined){
 const reply=(rows:unknown[])=>{
  if(!headers.get('accept')?.includes('vnd.pgrst.object'))return Response.json(rows)
  return rows.length===1?Response.json(rows[0]):Response.json({code:'PGRST116',message:'0 or many rows'},{status:406})
 }
 const name=url.pathname.replace('/rest/v1/','')
 try{
  if(name.startsWith('rpc/')){
   const args=JSON.parse(body||'{}') as Record<string,unknown>,keys=Object.keys(args)
   const {rows}=await db.query<{result:unknown}>(`select arsc_printing.${ident(name.slice(4))}(${keys.map((k,i)=>`${ident(k)} => $${i+1}`).join(',')}) as result`,
    keys.map(k=>args[k]))
   return Response.json(rows[0].result)
  }
  const params:unknown[]=[]
  const condition=(alias:string,[column,op,value]:Filter)=>{
   if(op==='eq'){params.push(value);return `${alias}.${ident(column)}::text = $${params.length}`}
   assert.equal(op,'in');params.push(value.slice(1,-1).split(',').map(v=>v.replace(/^"|"$/g,'')));return `${alias}.${ident(column)}::text = any($${params.length}::text[])`
  }
  const filters=[...url.searchParams].filter(([k])=>!['select','order','limit','columns','offset'].includes(k)).map(([k,v]):Filter=>[k,v.slice(0,v.indexOf('.')),v.slice(v.indexOf('.')+1)])
  const own=filters.filter(([k])=>!k.includes('.')),nested=filters.filter(([k])=>k.includes('.')).map(([k,o,v]):Filter=>[k.split('.')[1],o,v])
  const select=(url.searchParams.get('select')??'*').replace(/\s/g,'')
  const embed=/(\w+)(!inner)?\(([^)]*)\)/.exec(select)
  const columns=select.replace(/,?\w+(!inner)?\([^)]*\)/,'').split(',').filter(Boolean)
  const project=(alias:string)=>{
   const parts=columns.map(c=>c==='*'?`${alias}.*`:`${alias}.${ident(c)}`)
   if(embed)parts.push(`(select coalesce(json_agg(json_build_object(${embed[3].split(',').map(c=>`'${c}',j.${ident(c)}`).join(',')})),'[]') from arsc_printing.${ident(embed[1])} j where j.order_id=${alias}.id) as ${ident(embed[1])}`)
   return parts.join(',')
  }
  const table=`arsc_printing.${ident(name)}`
  if(method==='POST'){
   const row=JSON.parse(body!) as Record<string,unknown>,keys=Object.keys(row)
   params.push(...keys.map(k=>row[k]))
   return reply((await db.query(`insert into ${table} as t (${keys.map(ident).join(',')}) values (${keys.map((_,i)=>`$${i+1}`).join(',')}) returning ${project('t')}`,params)).rows)
  }
  if(method==='PATCH'){
   const row=JSON.parse(body!) as Record<string,unknown>
   const set=Object.keys(row).map(k=>{params.push(row[k]);return `${ident(k)}=$${params.length}`}).join(',')
   return reply((await db.query(`update ${table} as t set ${set} where ${own.map(f=>condition('t',f)).join(' and ')} returning ${project('t')}`,params)).rows)
  }
  const where=own.map(f=>condition('t',f))
  if(embed?.[2])where.push(`exists(select 1 from arsc_printing.${ident(embed[1])} j where j.order_id=t.id${nested.map(f=>' and '+condition('j',f)).join('')})`)
  return reply((await db.query(`select ${project('t')} from ${table} t${where.length?' where '+where.join(' and '):''}`,params)).rows)
 }catch(error){
  const e=error as {message:string;code?:string}
  return Response.json({code:e.code??'XX000',message:e.message},{status:400})
 }
}

async function a4Pdf(pages:number){
 const doc=await PDFDocument.create()
 for(let i=0;i<pages;i++)doc.addPage([595.28,841.89]).drawText(`Halaman sintetis ${i+1}`,{x:72,y:700})
 return new Uint8Array(await doc.save())
}

test('member order prints without approval; guest and unregistered accounts do not',{timeout:60_000},async()=>{
 const saved=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]])),realFetch=globalThis.fetch
 Object.assign(process.env,env)
 const dir=mkdtempSync(path.join(tmpdir(),'arsc-member-sim-'))
 const db=await PGlite.create()
 try{
  await db.exec(`create role anon; create role authenticated; create role service_role;
   create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
   create function auth.uid() returns uuid language sql as 'select null::uuid';
   create schema storage; create table storage.buckets(id text primary key,name text,public boolean);`)
  for(const file of ['202611260001_cloud_printing_namespace_bootstrap','202611300001_member_direct_print','202611300002_member_admin_deliver','202612140001_printing_audit_fixes','202612240001_account_deletion_fk'])
   await db.exec(readFileSync(`docs/sql/${file}.sql`,'utf8').replace(/^\uFEFF/,''))

  const people={member:randomUUID(),otherMember:randomUUID(),outsider:randomUUID(),admin:randomUUID()}
  for(const [name,id] of Object.entries(people))await db.query('insert into auth.users values($1,$2,now())',[id,`${name}@synthetic.invalid`])
  await db.query("insert into arsc_printing.user_roles(user_id,role) values($1,'admin')",[people.admin])
  for(const id of [people.member,people.otherMember])await db.query("insert into arsc_printing.member_memberships(user_id,status,verified_by,verified_at) values($1,'verified',$2,now())",[id,people.admin])

  const files=new Map<string,Uint8Array>()
  const routes={orders:await import('../../src/app/api/orders/route'),upload:await import('../../src/app/api/upload/route'),mine:await import('../../src/app/api/member/orders/route'),
   queue:await import('../../src/app/api/queue/route'),action:await import('../../src/app/api/admin/orders/[id]/action/route'),claim:await import('../../src/app/api/worker/claim/route'),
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
   if(p==='/auth/v1/user'){
    const id=request.headers.get('authorization')?.slice(7)
    const {rows}=await db.query('select id,email,email_confirmed_at from auth.users where id::text=$1',[id])
    return rows.length?Response.json(rows[0]):Response.json({message:'invalid'},{status:401})
   }
   if(p.startsWith('/rest/v1/'))return rest(db,url,request.method,request.headers,request.method==='GET'?undefined:await request.text())
   const object=p.replace(/^\/storage\/v1\/object\/(sign\/)?/,'')
   if(p.startsWith('/storage/v1/object/sign/')){
    if(request.method==='POST')return Response.json({signedURL:`/object/sign/${object}?token=synthetic`})
    return new Response(Buffer.from(files.get(object)!),{headers:{'content-type':'application/pdf'}})
   }
   assert.equal(request.method,'POST');files.set(object,new Uint8Array(await request.arrayBuffer()))
   return Response.json({Key:object})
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
