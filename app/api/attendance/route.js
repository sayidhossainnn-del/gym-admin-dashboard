import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export async function POST(req){
 if(!process.env.SUPABASE_SERVICE_ROLE_KEY||req.headers.get('x-api-key')!==process.env.ATTENDANCE_API_KEY)return NextResponse.json({error:'Unauthorized'},{status:401});
 const {device_user_id}=await req.json();
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
 const {data,error}=await s.rpc('record_attendance',{p_device_user_id:String(device_user_id)});
 if(error)return NextResponse.json({error:error.message},{status:500});
 return NextResponse.json({recorded:!!data});
}
