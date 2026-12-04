import {sb} from '@/lib/supabase';

export async function gymReminderFooter(){
 const {data}=await sb().from('gym_settings').select('owner_phone,whatsapp_number,weekday_hours,sunday_hours').eq('setting_key','primary').maybeSingle();
 const phone=data?.owner_phone||'+91 93805 38621',whatsapp=data?.whatsapp_number||'+91 93805 38621',weekday=data?.weekday_hours||'6:00-10:00 AM and 3:00-10:00 PM',sunday=data?.sunday_hours||'Closed';
 return `\n\nCall: ${phone}\nWhatsApp: ${whatsapp}\nHours: Mon-Sat ${weekday}; Sunday ${sunday}.`;
}
