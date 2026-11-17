'use client';
import {sb} from '@/lib/supabase';
import {csv,inr,today} from '@/lib/util';
import {Page,useLoad,useToast} from '@/components/ui';
export default function Reports(){
 const toast=useToast();
 const [k]=useLoad(async()=>{const s=sb(),m=(await s.from('member_overview').select('*')).data||[],o=(await s.from('orders').select('amount,type').eq('status','paid')).data||[];return{m,rev:o.reduce((a,x)=>a+x.amount,0),mem:o.filter(x=>x.type=='membership').reduce((a,x)=>a+x.amount,0)}});
 const ex=async(name,q,map)=>{const {data,error}=await q;if(error)return toast(error.message);if(!data.length)return toast('No data');csv(name+'-'+today(),map?data.map(map):data)};
 const s=sb();
 const R=[['Members',()=>ex('members',s.from('member_overview').select('name,phone,email,plan_name,start_date,end_date,days_left,state'))],
 ['Defaulters (5+ days)',()=>ex('defaulters',s.from('member_overview').select('name,phone,plan_name,end_date,days_left,plan_price').lt('days_left',-4))],
 ['Orders',()=>ex('orders',s.from('orders').select('created_at,type,amount,status,profiles(name)'),o=>({date:o.created_at,member:o.profiles?.name,type:o.type,amount:o.amount,status:o.status}))],
 ['Attendance',()=>ex('attendance',s.from('attendance').select('checked_in_at,source,profiles(name)').order('checked_in_at',{ascending:false}),a=>({time:a.checked_in_at,member:a.profiles?.name,source:a.source}))],
 ['Trial bookings',()=>ex('trials',s.from('trial_bookings').select('*'))],
 ['WhatsApp log',()=>ex('whatsapp-log',s.from('message_log').select('created_at,phone,template,status'))]];
 return <Page title="Reports" sub="Export CSV for Excel / Google Sheets">
 {k&&<div className="kpi"><div><small>Total paid revenue</small><b>{inr(k.rev)}</b></div><div><small>Membership revenue</small><b>{inr(k.mem)}</b></div><div><small>Members</small><b>{k.m.length}</b></div><div><small>Active</small><b>{k.m.filter(m=>m.state=='active'||m.state=='exp').length}</b></div><div><small>Expired</small><b>{k.m.filter(m=>m.state=='ended').length}</b></div></div>}
 <div className="card"><div className="row">{R.map(r=><button key={r[0]} className="btn g" onClick={r[1]}>⬇ {r[0]}</button>)}</div></div></Page>;
}
