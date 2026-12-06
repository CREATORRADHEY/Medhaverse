import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, C, Notice, SectionHead, Shell, styles } from '@/components/medha';

type Queue={lots:{id:string;material:string;description:string;quantity_kg:number|string;organisation_id:string}[];orders:{id:string;material:string;quantity_kg:number|string}[]};
export default function Review() {
  const {role}=useSession();const [queue,setQueue]=useState<Queue>({lots:[],orders:[]});const [error,setError]=useState('');const [busy,setBusy]=useState('');
  const load=useCallback(async()=>{if(role!=='reviewer')return;try{setQueue(await api<Queue>(role,'/v1/review/queue'));setError('');}catch(e){setError(errorMessage(e));}},[role]);
  useFocusEffect(useCallback(()=>{load();},[load]));
  const decide=async(id:string,decision:'published'|'needs_changes')=>{setBusy(id);try{await api(role,`/v1/lots/${id}/review`,{method:'POST',body:{decision,reason:decision==='published'?'Demonstration reviewer accepted sample listing.':'Reviewer requested more material information.'}});await load();}catch(e){setError(errorMessage(e));}finally{setBusy('');}};
  const clear=async(id:string)=>{setBusy(id);try{await api(role,`/v1/orders/${id}/events`,{method:'POST',body:{event:'checks_approved',note:'Illustrative documentation gate approved by demo reviewer.'}});await load();}catch(e){setError(errorMessage(e));}finally{setBusy('');}};
  return <Shell><SectionHead eyebrow="OPERATIONS" title="Decisions need a reason." description="Review submitted material and the documentation gate before a pickup is allowed."/>
    {role!=='reviewer'?<Notice>Switch to Reviewer in the top bar to access this queue.</Notice>:<>{!!error&&<Notice error>{error}</Notice>}<Text style={[styles.heading,{fontSize:22,marginBottom:14}]}>Listings awaiting review</Text>{!queue.lots.length&&<Notice>No submitted listings are waiting.</Notice>}{queue.lots.map(l=><View key={l.id} style={[styles.card,{marginBottom:10}]}><Text style={{fontSize:18,fontWeight:'800',color:C.ink}}>{l.material} · {Number(l.quantity_kg).toLocaleString('en-IN')} kg</Text><Text style={styles.body}>{l.description}</Text><Text style={styles.small}>Review classification, seller identity and evidence before any real publication.</Text><View style={styles.row}><Button label="Publish demo lot" disabled={!!busy} onPress={()=>decide(l.id,'published')}/><Button secondary label="Request changes" disabled={!!busy} onPress={()=>decide(l.id,'needs_changes')}/></View></View>)}<Text style={[styles.heading,{fontSize:22,marginTop:30,marginBottom:14}]}>Order checks</Text>{!queue.orders.length&&<Notice>No orders are waiting for a document check.</Notice>}{queue.orders.map(o=><View key={o.id} style={[styles.card,{marginBottom:10}]}><Text style={styles.body}>{o.material} · {Number(o.quantity_kg).toLocaleString('en-IN')} kg</Text><Notice>Demo approval is illustrative. Live shipments require a category-specific document checklist and human verification.</Notice><Button label="Approve demo checks" disabled={!!busy} onPress={()=>clear(o.id)}/></View>)}</>}
  </Shell>;
}
