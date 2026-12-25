import {z} from 'zod'
import {adminAuth,json,JobError,jobFailure,readJson} from '@/lib/api-security'
import {rpc} from '@/lib/print-jobs'

const change=z.object({emails:z.array(z.string().trim().toLowerCase().email().max(254)).min(1).max(300),kind:z.enum(['member','admin']),enabled:z.boolean()}).strict()

export async function GET(request:Request){
 try{const {db,user}=await adminAuth(request);return json({items:await rpc(db,'admin_access_list',{p_admin:user.id})})}
 catch(error){return jobFailure(error)}
}
export async function POST(request:Request){
 try{
  const {db,user}=await adminAuth(request),parsed=change.safeParse(await readJson(request,100_000))
  if(!parsed.success)throw new JobError('INVALID_INPUT',400)
  const {emails,kind,enabled}=parsed.data
  return json(await rpc(db,'admin_set_access',{p_admin:user.id,p_emails:emails,p_kind:kind,p_enabled:enabled}))
 }catch(error){return jobFailure(error)}
}
