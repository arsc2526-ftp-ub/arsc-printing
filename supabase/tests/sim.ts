// Stand-in for Supabase used by the offline tests: the reviewed production SQL runs in an in-memory
// Postgres (PGlite); PostgREST, Auth and Storage are reduced to what Printing uses.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'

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
   if(op==='not'){assert.equal(value,'is.null');return `${alias}.${ident(column)} is not null`}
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

export const PEOPLE={member:'member',otherMember:'anggota-lain',outsider:'orang-luar',admin:'petugas'} as const
export const PASSWORD='sandi-simulasi-printing'
export const emailOf=(name:keyof typeof PEOPLE)=>`${PEOPLE[name]}@contoh.test`

const SQL=['202611260001_cloud_printing_namespace_bootstrap','202611300001_member_direct_print','202611300002_member_admin_deliver','202612140001_printing_audit_fixes',
 '202612240001_account_deletion_fk','202612250001_admin_access']

export async function createSim(){
 const db=await PGlite.create()
 await db.exec(`create role anon; create role authenticated; create role service_role;
  create schema auth; create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('sim.user',true),'')::uuid$$;
  create schema storage; create table storage.buckets(id text primary key,name text,public boolean);`)
 for(const file of SQL)await db.exec(readFileSync(`docs/sql/${file}.sql`,'utf8').replace(/^\uFEFF/,''))
 const people=Object.fromEntries(Object.keys(PEOPLE).map(name=>[name,randomUUID()])) as Record<keyof typeof PEOPLE,string>
 for(const name of Object.keys(PEOPLE) as (keyof typeof PEOPLE)[])await db.query('insert into auth.users values($1,$2,now())',[people[name],emailOf(name)])
 await db.query("insert into arsc_printing.user_roles(user_id,role) values($1,'admin')",[people.admin])
 for(const id of [people.member,people.otherMember])await db.query("insert into arsc_printing.member_memberships(user_id,status,verified_by,verified_at) values($1,'verified',$2,now())",[id,people.admin])

 const files=new Map<string,Uint8Array>()
 const part=(value:object)=>Buffer.from(JSON.stringify(value)).toString('base64url')
 const user=async(key:string|undefined)=>(await db.query<{id:string;email:string}>('select id,email,email_confirmed_at from auth.users where id::text=$1 or email=$1',[key??''])).rows[0]
 /** Accepts a bare user id or a token issued by the password endpoint below. */
 const subject=(token:string|undefined)=>token?.includes('.')?JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).sub as string:token

 async function handle(request:Request):Promise<Response>{
  const url=new URL(request.url),p=url.pathname
  if(p==='/auth/v1/token'){
   const {email,password,refresh_token}=await request.json() as Record<string,string>
   const who=password===PASSWORD||refresh_token?await user(email??refresh_token):undefined
   if(!who)return Response.json({code:400,error_code:'invalid_credentials',msg:'Invalid login credentials'},{status:400})
   const expires_at=Math.floor(Date.now()/1000)+36_000
   return Response.json({access_token:`${part({alg:'HS256',typ:'JWT'})}.${part({sub:who.id,email:who.email,role:'authenticated',aud:'authenticated',exp:expires_at})}.c2ltdWxhc2k`,
    token_type:'bearer',expires_in:36_000,expires_at,refresh_token:who.id,user:{...who,aud:'authenticated',app_metadata:{},user_metadata:{}}})
  }
  if(p==='/auth/v1/logout')return new Response(null,{status:204})
  if(p==='/auth/v1/user'){
   const who=await user(subject(request.headers.get('authorization')?.slice(7)))
   return who?Response.json(who):Response.json({message:'invalid'},{status:401})
  }
  if(p.startsWith('/rest/v1/')){
   const who=await user(subject(request.headers.get('authorization')?.slice(7)))
   await db.query("select set_config('sim.user',$1,false)",[who?.id??''])
   return rest(db,url,request.method,request.headers,request.method==='GET'?undefined:await request.text())
  }
  const object=p.replace(/^\/storage\/v1\/object\/(sign\/)?/,'')
  if(p.startsWith('/storage/v1/object/sign/')){
   if(request.method==='POST')return Response.json({signedURL:`/object/sign/${object}?token=synthetic`})
   return new Response(Buffer.from(files.get(object)!),{headers:{'content-type':'application/pdf'}})
  }
  assert.equal(request.method,'POST',p);files.set(object,new Uint8Array(await request.arrayBuffer()))
  return Response.json({Key:object})
 }
 return {db,people,handle}
}
