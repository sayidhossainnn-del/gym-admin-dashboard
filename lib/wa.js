import {sb} from '@/lib/supabase';
import {digits} from '@/lib/util';
// items: [{member_id,phone,body,template}] -> {mode:'api'|'manual',results:[{phone,status,link}]}
export async function sendWA(items){
 const {data:{session}}=await sb().auth.getSession();
 const r=await fetch('/api/whatsapp',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({items})});
 const j=await r.json();if(!r.ok)throw new Error(j.error||'Failed');
 j.results=j.results.map((x,i)=>({...x,name:items[i].name,link:'https://wa.me/'+digits(items[i].phone)+'?text='+encodeURIComponent(items[i].body)}));
 return j;
}
