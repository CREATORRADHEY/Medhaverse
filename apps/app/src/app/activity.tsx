import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, type Inquiry, type Order } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, C, Notice, Pill, SectionHead, Shell, styles } from '@/components/medha';

export default function Activity() {
  const {role,organisationId}=useSession();const [inquiries,setInquiries]=useState<Inquiry[]>([]);const [orders,setOrders]=useState<Order[]>([]);const [error,setError]=useState('');const [busy,setBusy]=useState('');
  const load=useCallback(async()=>{if(!organisationId)return;setError('');try{const [i,o]=await Promise.all([api<{items:Inquiry[]}>(role,`/v1/inquiries?organisationId=${organisationId}`),api<{items:Order[]}>(role,`/v1/orders?organisationId=${organisationId}`)]);setInquiries(i.items);setOrders(o.items);}catch(e){setError(errorMessage(e));}},[role,organisationId]);
  useFocusEffect(useCallback(()=>{load();},[load]));
  const accept=async(id:string)=>{setBusy(id);try{await api(role,`/v1/inquiries/${id}/accept`,{method:'POST'});await load();}catch(e){setError(errorMessage(e));}finally{setBusy('');}};
  const event=async(id:string,action:'picked_up'|'delivered'|'accepted'|'disputed')=>{setBusy(id);try{await api(role,`/v1/orders/${id}/events`,{method:'POST',body:{event:action,note:'Demo handoff recorded by the responsible user.'}});await load();}catch(e){setError(errorMessage(e));}finally{setBusy('');}};
  return <Shell><SectionHead eyebrow="EXCHANGE PIPELINE" title="Every step, accounted for." description="Track requests and handoffs from both sides of the exchange."/>
    {role==='reviewer'?<Notice>Switch to reviewer workspace and open the review queue for checks.</Notice>:<>{!!error&&<Notice error>{error}</Notice>}
      <Text style={[styles.heading,{fontSize:23,marginBottom:15}]}>Inquiries</Text>{!inquiries.length&&<Notice>No inquiries yet. Find a material and start a conversation.</Notice>}
      {inquiries.map(i=><View key={i.id} style={[styles.card,{marginBottom:10}]}><View style={[styles.row,{justifyContent:'space-between'}]}><Text style={{fontWeight:'800',fontSize:18,color:C.ink}}>{i.material}</Text><Pill label={i.status}/></View><Text style={styles.small}>Requested {Number(i.quantity_kg).toLocaleString('en-IN')} kg</Text><Text style={styles.body}>{i.message}</Text>{role==='producer'&&i.status==='pending'&&<Button label={busy===i.id?'Working…':'Accept inquiry'} disabled={!!busy} onPress={()=>accept(i.id)}/>}</View>)}
      <Text style={[styles.heading,{fontSize:23,marginTop:32,marginBottom:15}]}>Orders</Text>{!orders.length&&<Notice>No orders yet. Accepted inquiries will appear here.</Notice>}
      {orders.map(o=><View key={o.id} style={[styles.card,{marginBottom:10}]}><View style={[styles.row,{justifyContent:'space-between'}]}><Text style={{fontWeight:'800',fontSize:18,color:C.ink}}>{o.material}</Text><Pill label={o.status} tone={o.status==='disputed'?'orange':'green'}/></View><Text style={styles.small}>{Number(o.quantity_kg).toLocaleString('en-IN')} kg · Order {o.id.slice(0,8)}</Text>{o.status==='pending_checks'&&<Notice>Reviewer must approve the documentation gate before pickup.</Notice>}{role==='producer'&&o.status==='ready_for_pickup'&&<Button label="Record pickup" onPress={()=>event(o.id,'picked_up')} disabled={!!busy}/ >}{role==='producer'&&o.status==='in_transit'&&<Button label="Record delivery" onPress={()=>event(o.id,'delivered')} disabled={!!busy}/ >}{role==='buyer'&&o.status==='delivered'&&<View style={styles.row}><Button label="Accept delivery" onPress={()=>event(o.id,'accepted')} disabled={!!busy}/><Button secondary label="Report issue" onPress={()=>event(o.id,'disputed')} disabled={!!busy}/></View>}</View>)}
    </>}
  </Shell>;
}
