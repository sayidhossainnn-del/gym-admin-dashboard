import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
const digits=p=>{p=(p||'').replace(/\D/g,'').replace(/^0+/,'');return p.length==10?'91'+p:p};
export async function POST(req){
 const token=(req.headers.get('authorization')||'').replace('Bearer ','');
 const s=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{global:{headers:{Authorization:'Bearer '+token}}});
 const {data:adm}=await s.rpc('is_admin');
 if(!adm)return NextResponse.json({error:'Unauthorized'},{status:401});
 const {items}=await req.json();
 const T=process.env.WHATSAPP_TOKEN,ID=process.env.WHATSAPP_PHONE_ID,TN=process.env.WHATSAPP_TEMPLATE_NAME,mode=T&&ID?'api':'manual',results=[];
 for(const it of items||[]){
  let status='queued',error=null;
  if(mode=='api'){
   try{
    const body=TN?{messaging_product:'whatsapp',to:digits(it.phone),type:'template',template:{name:TN,language:{code:process.env.WHATSAPP_TEMPLATE_LANG||'en'},components:[{type:'body',parameters:[{type:'text',text:it.body.replace(/\n/g,' ')}]}]}}:{messaging_product:'whatsapp',to:digits(it.phone),type:'text',text:{body:it.body}};
    const r=await fetch(`https://graph.facebook.com/v21.0/${ID}/messages`,{method:'POST',headers:{Authorization:'Bearer '+T,'Content-Type':'application/json'},body:JSON.stringify(body)});
    const j=await r.json();if(r.ok)status='sent';else{status='failed';error=j.error?.message||'API error'}
   }catch(e){status='failed';error=String(e.message||e)}
  }
  await s.from('message_log').insert({member_id:it.member_id||null,phone:it.phone,template:it.template||'custom',body:it.body,status,error});
  results.push({phone:it.phone,status,error});
 }
 return NextResponse.json({mode,results});
}
