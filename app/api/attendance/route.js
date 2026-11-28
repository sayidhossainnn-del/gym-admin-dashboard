import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export async function POST(req){
 if(!process.env.ATTENDANCE_API_KEY||req.headers.get('x-api-key')!==process.env.ATTENDANCE_API_KEY)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(!process.env.ADMIN_SUPABASE_EMAIL||!process.env.ADMIN_SUPABASE_PASSWORD)return NextResponse.json({error:'Attendance integration is not configured'},{status:503});
 const {device_user_id}=await req.json();
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:auth,error:authError}=await s.auth.signInWithPassword({email:process.env.ADMIN_SUPABASE_EMAIL,password:process.env.ADMIN_SUPABASE_PASSWORD});
 if(authError||!auth.user)return NextResponse.json({error:'Attendance integration is not configured'},{status:503});
 const {data:profile}=await s.from('profiles').select('role').eq('id',auth.user.id).single();
 if(profile?.role!=='admin')return NextResponse.json({error:'Unauthorized'},{status:403});
 const {data,error}=await s.rpc('record_attendance',{p_device_user_id:String(device_user_id)});
 if(error)return NextResponse.json({error:error.message},{status:500});
 return NextResponse.json({recorded:!!data});
}
