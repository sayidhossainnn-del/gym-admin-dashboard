'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {sb} from '@/lib/supabase';
import {csv,inr,today} from '@/lib/util';
import {Page,Skeleton,useToast} from '@/components/ui';

const RANGES=[['month','This month',1],['3m','3 months',3],['6m','6 months',6],['year','Year',12]];
const monthStart=d=>new Date(d.getFullYear(),d.getMonth(),1);
const monthIso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';
const money=value=>inr(Math.round(Number(value)||0));
export default function Reports(){
 const toast=useToast(),[range,setRange]=useState('6m'),[raw,setRaw]=useState(null),[summary,setSummary]=useState(null),[loading,setLoading]=useState(true);
 const now=new Date(),current=monthStart(now),months=range==='year'?12:Number(RANGES.find(x=>x[0]===range)?.[2]||6),start=new Date(current.getFullYear(),current.getMonth()-months+1,1),end=new Date(current.getFullYear(),current.getMonth()+1,1),currentPeriod=monthIso(current),startPeriod=monthIso(start),endPeriod=monthIso(end),startYear=start.getFullYear(),startMonth=start.getMonth();
 useEffect(()=>{let live=true;(async()=>{setLoading(true);const [payments,roster]=await Promise.all([
  sb().from('monthly_payments').select('period_month,amount,payment_method,paid_at,is_paid').eq('is_paid',true).gte('period_month',startPeriod).lt('period_month',endPeriod).order('period_month'),
  sb().rpc('admin_monthly_members',{p_period_month:currentPeriod,p_search:'',p_filter:'all',p_limit:1,p_offset:0})
 ]);if(!live)return;if(payments.error||roster.error){toast.error((payments.error||roster.error).message);setRaw([]);setSummary({paid_count:0,unpaid_count:0,collected:0,pending:0})}else{setRaw(payments.data||[]);setSummary(roster.data?.summary||{})}setLoading(false)})();return()=>{live=false}},[startPeriod,endPeriod,currentPeriod,toast]);
 const report=useMemo(()=>{if(!raw||!summary)return null;const ticks=Array.from({length:months},(_,i)=>new Date(startYear,startMonth+i,1)),byMonth=ticks.map(d=>({period:monthIso(d),label:d.toLocaleDateString('en-IN',{month:'short',year:months>6?'2-digit':undefined}),amount:raw.filter(x=>x.period_month===monthIso(d)).reduce((sum,x)=>sum+Number(x.amount||0),0)})),total=raw.reduce((sum,x)=>sum+Number(x.amount||0),0),methods=['Cash','UPI','Other'].map(name=>({name,count:raw.filter(x=>(x.payment_method||'Other')===name).length}));return{ticks,byMonth,total,methods,summary}},[raw,summary,months,startYear,startMonth]);
 const exportCsv=()=>{if(!report)return;csv('sm-fitness-monthly-report-'+today(),[{metric:'Collected this month',value:report.summary.collected||0},{metric:'Pending this month',value:report.summary.pending||0},{metric:'Paid members',value:report.summary.paid_count||0},{metric:'Not Paid members',value:report.summary.unpaid_count||0},...report.byMonth.map(x=>({metric:'Collected '+x.label,value:x.amount})),...report.methods.map(x=>({metric:x.name+' payments',value:x.count}))])};
 if(loading||!report)return <Page title="Reports" sub="Monthly payments and collection history"><div className="month-summary">{Array.from({length:4},(_,i)=><div className="card" key={i}><Skeleton/><Skeleton/></div>)}</div><div className="card report-chart-card"><Skeleton/><Skeleton/><Skeleton/></div></Page>;
 const max=Math.max(1,...report.byMonth.map(x=>x.amount));
 return <Page title="Reports" sub="Monthly payments and collection history" right={<button className="btn g" onClick={exportCsv}>↓ CSV</button>}>
  <div className="report-toolbar"><div className="report-range" role="group" aria-label="Report range">{RANGES.map(([id,label])=><button className={'filter-chip '+(range===id?'active':'')} key={id} onClick={()=>setRange(id)}>{label}</button>)}</div><span className="report-period">Updated {today()}</span></div>
  <div className="month-summary"><Link className="card home-month-kpi" href="/members?filter=paid"><span>Collected this month</span><strong>{money(report.summary.collected)}</strong></Link><Link className="card home-month-kpi" href="/members?filter=unpaid"><span>Pending this month</span><strong>{money(report.summary.pending)}</strong></Link><Link className="card home-month-kpi" href="/members?filter=paid"><span>Paid members</span><strong>{report.summary.paid_count||0}</strong></Link><Link className="card home-month-kpi" href="/members?filter=unpaid"><span>Not Paid members</span><strong>{report.summary.unpaid_count||0}</strong></Link></div>
  <div className="reports-month-grid"><section className="card report-chart-card"><h2>Collected by month</h2><p className="sb">Recorded paid membership amounts</p><div className="income-chart" role="img" aria-label="Collected amounts by month">{report.byMonth.map(x=><div className="income-bar-wrap" key={x.period}><span className="income-value">{x.amount?money(x.amount):'—'}</span><div className="income-bar" style={{height:Math.max(x.amount/max*100,4)+'%'}}/><small>{x.label}</small></div>)}</div><strong className="reports-range-total">{money(report.total)} in selected range</strong></section>
   <section className="card report-chart-card"><h2>Payment methods</h2><p className="sb">Monthly Paid entries in this range</p>{report.methods.map(method=><div className="report-method-row" key={method.name}><span>{method.name}</span><strong>{method.count}</strong></div>)}<p className="sb">Amounts shown here match the monthly payment records used on Home and Members.</p></section>
  </div>
 </Page>;
}
