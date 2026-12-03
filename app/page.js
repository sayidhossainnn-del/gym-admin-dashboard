'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {sb} from '@/lib/supabase';
import {Page,Skeleton,useToast} from '@/components/ui';
const metrics=[['all','Total Members','total'],['paid','Paid','paid'],['unpaid','Unpaid','unpaid'],['expiring','Expiring in 7 days','expiring']];
export default function Overview(){
 const toast=useToast(),[counts,setCounts]=useState(null);
 useEffect(()=>{let active=true;const table=()=>sb().from('member_overview').select('id',{count:'exact',head:true});Promise.all([table(),table().gt('days_left',7),table().or('days_left.is.null,days_left.lt.0'),table().gte('days_left',0).lte('days_left',7)]).then(([total,paid,unpaid,expiring])=>{if(!active)return;const err=[total,paid,unpaid,expiring].find(x=>x.error);if(err)toast.error(err.error.message);setCounts({total:total.count||0,paid:paid.count||0,unpaid:unpaid.count||0,expiring:expiring.count||0})});return()=>{active=false}},[]);// eslint-disable-line
 return <Page title="SM Fitness" sub="Your members at a glance"><div className="home-metrics">{metrics.map(([filter,title,key])=><Link className={`metric-card metric-${key}`} key={key} href={filter==='all'?'/members':`/members?filter=${filter}`}><span>{title}</span>{counts?<strong>{counts[key]}</strong>:<Skeleton/>}<small>View members <span aria-hidden>→</span></small></Link>)}</div><div className="home-tip"><span className="tip-icon">SM</span><div><strong>Member management</strong><p>Search your member list, update plans and contact members from one place.</p></div><Link href="/members">Open members <span aria-hidden>→</span></Link></div></Page>;
}
