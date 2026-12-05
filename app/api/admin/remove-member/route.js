import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request) {
  const token=(request.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
  if(!token) return NextResponse.json({error:'Unauthorized'},{status:401});
  const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{global:{headers:{Authorization:`Bearer ${token}`}}});
  const {data:admin,error:adminError}=await db.rpc('is_admin');
  if(adminError||!admin) return NextResponse.json({error:'Unauthorized'},{status:401});
  const {memberId,deleteBoth}=await request.json();
  if(!memberId) return NextResponse.json({error:'Member is required'},{status:400});
  const {data:member,error}=await db.from('profiles').select('id,couple_id,photo_url').eq('id',memberId).single();
  if(error||!member) return NextResponse.json({error:'Member was not found'},{status:404});
  const ids=[member.id];
  if(deleteBoth&&member.couple_id){const {data:partner}=await db.from('profiles').select('id,photo_url').eq('couple_id',member.couple_id).neq('id',member.id);for(const p of partner||[])ids.push(p.id)}
  const {data:photos}=await db.from('profiles').select('id,photo_url').in('id',ids);
  const paths=(photos||[]).map(x=>{const m=x.photo_url?.match(/\/storage\/v1\/object\/(?:public|sign)\/member-photos\/(.+)$/);return m?decodeURIComponent(m[1]):null}).filter(Boolean);
  if(paths.length){const {error:storageError}=await db.storage.from('member-photos').remove(paths);if(storageError)return NextResponse.json({error:'Could not remove the selected member photo.'},{status:502})}
  const {error:deleteError}=await db.rpc('admin_delete_member_v2',{p_member:memberId,p_delete_both:!!deleteBoth});
  if(deleteError)return NextResponse.json({error:deleteError.message},{status:400});
  return NextResponse.json({ok:true});
}
