'use client';
import {Modal} from '@/components/ui';
export default function WAResult({res,onClose}){
 const man=res.mode=='manual',ok=res.results.filter(x=>x.status=='sent').length;
 return <Modal title={man?'Open WhatsApp chats':'WhatsApp sent'} onClose={onClose}>
 {man?<p className="mu">WhatsApp API is not configured, so messages are logged as queued. Open each chat to send.</p>:<p>{ok} of {res.results.length} sent.</p>}
 {res.results.map((x,i)=><div className="row" key={i} style={{justifyContent:'space-between'}}><span>{x.name||x.phone} <span className="mu">· {x.status}{x.error?' – '+x.error:''}</span></span>{(man||x.status=='failed')&&<a className="btn s" href={x.link} target="_blank" rel="noreferrer">Open chat</a>}</div>)}
 <div className="acts"><button className="btn" onClick={onClose}>Done</button></div></Modal>;
}
