'use client';
import {useEffect,useState} from 'react';
import {sb} from '@/lib/supabase';
import {Button,Page,useToast} from '@/components/ui';

const DEFAULTS={setting_key:'primary',owner_phone:'+91 93805 38621',whatsapp_number:'+91 93805 38621',weekday_hours:'6:00-10:00 AM and 3:00-10:00 PM',sunday_hours:'Closed',started_year:2020};
export default function Settings(){
 const toast=useToast(),[form,setForm]=useState(DEFAULTS),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState('');
 useEffect(()=>{let live=true;(async()=>{const {data,error}=await sb().from('gym_settings').select('setting_key,owner_phone,whatsapp_number,weekday_hours,sunday_hours,started_year').eq('setting_key','primary').maybeSingle();if(!live)return;if(error)setLoadError(error.message);else if(data)setForm(data);setLoading(false)})();return()=>{live=false}},[]);
 const change=k=>e=>setForm(old=>({...old,[k]:e.target.type==='number'?Number(e.target.value):e.target.value}));
 const save=async e=>{e.preventDefault();setBusy(true);const {error}=await sb().from('gym_settings').upsert(form,{onConflict:'setting_key'});setBusy(false);if(error)return toast.error(error.message);toast.success('Gym details saved')};
 return <Page title="Settings & Integration" sub="Gym details and connected services"><form className="card fg gym-settings-form" onSubmit={save}>
  <h2 className="f1">Owner and gym information</h2>
  <label>Owner call number<input type="tel" value={form.owner_phone} onChange={change('owner_phone')} required/></label><label>WhatsApp number<input type="tel" value={form.whatsapp_number} onChange={change('whatsapp_number')} required/></label>
  <label className="f1">Monday–Saturday hours<input value={form.weekday_hours} onChange={change('weekday_hours')} required/></label><label>Sunday hours<input value={form.sunday_hours} onChange={change('sunday_hours')} required/></label><label>Gym started<input type="number" min="1900" max="2100" value={form.started_year} onChange={change('started_year')} required/></label>
  {loadError&&<p className="f1 err">Could not load stored gym settings: {loadError}. Apply the additive migration listed in the delivery report, then reload.</p>}
  <div className="acts f1"><Button disabled={busy||loading}>{busy?'Saving…':'Save gym details'}</Button></div>
 </form><div className="card"><b>Database</b><p className="mu">Supabase project <code>ctolfktrxumeyozljenp</code> is shared with the member website. Member profiles, plans, trial bookings and inbox messages are connected.</p></div>
 <div className="card"><b>WhatsApp</b><p className="mu">Set <code>WHATSAPP_TOKEN</code>, <code>WHATSAPP_PHONE_ID</code>, <code>WHATSAPP_TEMPLATE_NAME</code> in <code>.env.local</code> (Meta Cloud API). Template needs one body variable <code>{'{{1}}'}</code>. Without them, messages open in WhatsApp chats and are logged as queued.</p></div>
 </Page>;
}
