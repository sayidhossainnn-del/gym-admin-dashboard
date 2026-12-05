'use client';
import {sb} from '@/lib/supabase';
import {digits,ft} from '@/lib/util';
import {Page,useLoad,useToast} from '@/components/ui';
export default function Messages(){
 const toast=useToast();
 const [L,run]=useLoad(async()=>(await sb().from('contact_messages').select('*').order('created_at',{ascending:false})).data||[]);
 if(!L)return <p className="mu" style={{padding:30}}>Loading…</p>;
 const del=async m=>{if(!confirm('Delete message?'))return;const {error}=await sb().from('contact_messages').delete().eq('id',m.id);toast(error?error.message:'Deleted');run()};
 return <Page title="Inbox" sub="Website contact form">{L.map(m=><div className="card" key={m.id} style={{marginTop:12}}><div className="row" style={{justifyContent:'space-between'}}><b>{m.name}</b><span className="mu">{ft(m.created_at)}</span></div><p style={{margin:'4px 0 10px'}}>{m.message}</p><div className="row">{m.phone&&<a className="btn s" target="_blank" rel="noreferrer" href={'https://wa.me/'+digits(m.phone)}>WhatsApp {m.phone}</a>}{m.email&&!m.email.endsWith('@member.smfitness.local')&&<a className="btn g s" href={'mailto:'+m.email}>{m.email}</a>}<button className="btn d s" onClick={()=>del(m)}>Delete</button></div></div>)}{!L.length&&<div className="card"><p className="mu">No messages.</p></div>}</Page>;
}
