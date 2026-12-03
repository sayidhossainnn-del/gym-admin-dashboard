'use client';
import {Page} from '@/components/ui';
export default function Settings(){
 return <Page title="Settings & Integration" sub="Connections">
 <div className="card"><b>Database</b><p className="mu">Supabase project <code>ctolfktrxumeyozljenp</code> is shared with the member website. Member profiles, plans, trial bookings and inbox messages are connected.</p></div>
 <div className="card"><b>WhatsApp</b><p className="mu">Set <code>WHATSAPP_TOKEN</code>, <code>WHATSAPP_PHONE_ID</code>, <code>WHATSAPP_TEMPLATE_NAME</code> in <code>.env.local</code> (Meta Cloud API). Template needs one body variable <code>{'{{1}}'}</code>. Without them, messages open in WhatsApp chats and are logged as queued.</p></div>
 </Page>;
}
