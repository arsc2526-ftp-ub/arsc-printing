import {createServerClient} from '@supabase/ssr'
import {NextResponse,type NextRequest} from 'next/server'
import {localUrl} from '@/lib/supabase/service'

export const config={matcher:['/admin/:path*']}

// Pages only. APIs enforce their own authorization.
export async function proxy(request:NextRequest){
 if(request.nextUrl.pathname.startsWith('/admin/login'))return NextResponse.next()
 const login=(reason?:'bukan-petugas'|'gangguan')=>NextResponse.redirect(new URL('/admin/login'+(reason?'?alasan='+reason:''),request.url))
 try{
  const key=process.env.ARSC_LOCAL_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if(!key)return login('gangguan')
  let response=NextResponse.next({request})
  const client=createServerClient(localUrl(),key,{db:{schema:process.env.ARSC_DB_SCHEMA??'public'},cookies:{getAll:()=>request.cookies.getAll(),setAll(items){
   for(const {name,value} of items)request.cookies.set(name,value)
   response=NextResponse.next({request})
   for(const {name,value,options} of items)response.cookies.set(name,value,options)
  }}})
  const {data:{user},error}=await client.auth.getUser()
  if(error||!user)return login()
  const {data:isAdmin,error:roleError}=await client.rpc('is_admin')
  if(roleError)return login('gangguan')
  return isAdmin===true?response:login('bukan-petugas')
 }catch{return login('gangguan')}
}
