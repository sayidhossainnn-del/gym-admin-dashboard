'use client';
import {Page} from '@/components/ui';
export default function Settings(){
 const o=typeof location!='undefined'?location.origin:'';
 return <Page title="Settings & Integration" sub="Connections">
 <div className="card"><b>Database</b><p className="mu">Supabase project <code>ctolfktrxumeyozljenp</code> (shared with the member website). Members, plans, supplements, orders, trials and inbox are live.</p></div>
 <div className="card"><b>WhatsApp</b><p className="mu">Set <code>WHATSAPP_TOKEN</code>, <code>WHATSAPP_PHONE_ID</code>, <code>WHATSAPP_TEMPLATE_NAME</code> in <code>.env.local</code> (Meta Cloud API). Template needs one body variable <code>{'{{1}}'}</code>. Without them, messages open in WhatsApp chats and are logged as queued.</p></div>
 <div className="card"><b>Fingerprint attendance</b><p className="mu">Set each member's device ID on their profile. Point the machine's push/webhook (or a small bridge script) to:</p><pre>{`POST ${o}/api/attendance\nx-api-key: <ATTENDANCE_API_KEY>\n{"device_user_id":"12"}`}</pre><p className="mu">Needs <code>ATTENDANCE_API_KEY</code> and the fixed admin account credentials in server environment variables. Manual check-in works meanwhile.</p></div></Page>;
}
