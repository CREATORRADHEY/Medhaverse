import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, type Lot } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, C, Input, Notice, Pill, SectionHead, Shell, styles } from '@/components/medha';

export default function LotDetail() {
  const {id}=useLocalSearchParams<{id:string}>();const {role,organisationId}=useSession();const [lot,setLot]=useState<Lot|null>(null);const [quantity,setQuantity]=useState('');const [message,setMessage]=useState('');const [error,setError]=useState('');const [done,setDone]=useState('');const [busy,setBusy]=useState(false);
  useFocusEffect(useCallback(()=>{if(id) api<Lot>(role,`/v1/lots/${encodeURIComponent(id)}`).then(setLot).catch(e=>setError(errorMessage(e)));},[id,role]));
  const inquire=async()=>{if(!lot)return;setBusy(true);setError('');try{await api(role,`/v1/lots/${lot.id}/inquiries`,{method:'POST',body:{buyerId:organisationId,quantityKg:Number(quantity),message}});setDone('Inquiry sent. You can follow it under Activity.');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Shell><Button secondary label="← Back to materials" onPress={()=>router.push('/market')} style={{alignSelf:'flex-start',marginBottom:25}} />
    {!!error&&<Notice error>{error}</Notice>}{!lot&&!error&&<Text style={styles.small}>Loading material…</Text>}{lot&&<View style={{flexDirection:'row',flexWrap:'wrap',gap:22}}><View style={[styles.card,{flex:2,minWidth:280}]}><Pill label={lot.status}/><SectionHead eyebrow="MATERIAL PROFILE" title={lot.material} description={lot.description}/><View style={styles.divider}/><Text style={styles.label}>Available quantity</Text><Text style={styles.heading}>{lot.availableKg.toLocaleString('en-IN')} kg</Text><Text style={styles.label}>Condition</Text><Text style={styles.body}>{lot.condition}</Text><Text style={styles.label}>Indicative price</Text><Text style={styles.body}>{lot.pricePerKg===null?'Discuss with producer':`₹${lot.pricePerKg}/kg`}</Text><Notice>Listing information is user supplied. Ask for documents and a sample; eligibility is reviewed before pickup.</Notice></View>
      <View style={[styles.card,{flex:1,minWidth:250,alignSelf:'flex-start'}]}><Text style={{fontSize:21,fontWeight:'800',color:C.ink}}>Start an inquiry</Text>{role!=='buyer'?<Notice>Switch to the Buyer demo role in the top bar to send an inquiry.</Notice>:<><Input label="Quantity requested (kg)" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="e.g. 600"/><Input label="Message to producer" value={message} onChangeText={setMessage} multiline placeholder="Tell them what specification and pickup you need"/><Button label={busy?'Sending…':'Send inquiry'} onPress={inquire} disabled={busy||!Number(quantity)||message.length<10}/></>}{!!done&&<Notice>{done}</Notice>}</View></View>}
  </Shell>;
}
