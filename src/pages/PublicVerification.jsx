import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ShieldCheck, CheckCircle2, CalendarDays, Clock3, Building2, AlertTriangle, HeartHandshake } from 'lucide-react'
import { formatHours } from '../lib/verification'
import StatusBadge from '../components/StatusBadge'

export default function PublicVerification({tasks=[]}) {
  const {token}=useParams()
  const [record,setRecord]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(false)
  useEffect(()=>{
    let active=true
    async function load(){
      if(token?.startsWith('demo-')){
        const item=tasks.find(t=>`demo-${t.id}`===token&&t.status==='approved'&&t.consent)
        if(active){setRecord(item?{...item,public:true}:null);setLoading(false);setError(!item)}
      } else if(supabase){
        const {data,error:err}=await supabase.rpc('get_public_verification',{share_token:token})
        if(active){setRecord(!err&&data?.length?data[0]:null);setError(Boolean(err)||!data?.length);setLoading(false)}
      } else {if(active){setError(true);setLoading(false)}}
    }
    load();return()=>{active=false}
  },[token,tasks])
  return <div className="public-page"><header className="public-header"><Link to="/" className="brand public-brand"><div className="brand-mark"><HeartHandshake size={21}/></div><div><strong>VolunteerProof</strong><span>CONTRIBUTION RECORDS</span></div></Link><span className="verified-label"><ShieldCheck size={16}/> TRUSTED VERIFICATION</span></header>
    <main className="public-content">{loading?<div className="public-state">Loading verification record...</div>:record?<><div className="public-check"><CheckCircle2 size={25}/><span>VERIFICATION RECORD</span></div><h1>Contribution<br/><em>verified.</em></h1><p className="public-lead">This page confirms that the contribution below has been reviewed and approved by its organization.</p><article className="public-record"><div className="public-record-top"><span className="category-tag">{record.category}</span><StatusBadge status="approved"/></div><h2>{record.title}</h2><div className="public-org"><Building2 size={17}/>{record.organization}</div><p>{record.description}</p><div className="public-facts"><div><CalendarDays size={17}/><span><small>COMPLETED ON</small><strong>{record.date}</strong></span></div><div><Clock3 size={17}/><span><small>VERIFIED HOURS</small><strong>{formatHours(record.hours)} hours</strong></span></div></div><div className="public-approval"><ShieldCheck size={20}/><span><strong>Supervisor approved</strong><small>Approval recorded by the issuing organization</small></span><CheckCircle2 size={18}/></div></article><div className="public-footnote"><ShieldCheck size={16}/><span>Only approved contribution details are shown. Personal contact information and supporting evidence are not public.</span></div></>:<div className="public-error"><div><AlertTriangle size={25}/></div><h2>Verification unavailable</h2><p>This link may have been revoked, expired, or entered incorrectly. Contact the issuing organization for an updated record.</p></div>}</main><footer className="public-footer">Verified with <strong>VolunteerProof</strong> · Contributions with accountability.</footer>
  </div>
}
