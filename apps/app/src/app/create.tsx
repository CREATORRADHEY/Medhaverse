import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, Input, Notice, SectionHead, Shell, styles } from '@/components/medha';

export default function CreateLot() {
  const {role}=useSession(); const [material,setMaterial]=useState('');const [description,setDescription]=useState('');const [quantity,setQuantity]=useState('');const [condition,setCondition]=useState('');const [price,setPrice]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const submit=async()=>{setBusy(true);setError('');try{const r=await api<{id:string}>(role,'/v1/lots',{method:'POST',body:{organisationId:'producer',siteId:'jaipur',material,description,quantityKg:Number(quantity),pricePerKg:price?Number(price):null,condition}});await api(role,`/v1/lots/${r.id}/submit`,{method:'POST'});router.push('/workspace');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Shell><SectionHead eyebrow="PRODUCER · NEW LISTING" title="Describe what you have." description="A useful listing starts with a clear material description. It will be reviewed before buyers can see it."/>
    <View style={[styles.card,{maxWidth:740,gap:18}]}>{role!=='producer'?<Notice>Switch to Producer in the top bar to create a listing.</Notice>:<><Input label="Material name" value={material} onChangeText={setMaterial} placeholder="e.g. Clean corrugated cardboard"/><Input label="Where did it come from and what is its condition?" value={description} onChangeText={setDescription} placeholder="Origin, size, sorting, contamination and frequency" multiline/><View style={[styles.row,{alignItems:'flex-start'}]}><View style={{flex:1,minWidth:150}}><Input label="Quantity (kg)" value={quantity} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="e.g. 1200"/></View><View style={{flex:1,minWidth:150}}><Input label="Indicative ₹/kg (optional)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="e.g. 12"/></View></View><Input label="Condition" value={condition} onChangeText={setCondition} placeholder="e.g. Dry and sorted"/><Text style={styles.small}>Pilot site: Sitapura Unit, Jaipur. File uploads and multiple sites are planned for the next release.</Text>{!!error&&<Notice error>{error}</Notice>}<Button label={busy?'Submitting…':'Submit for review'} disabled={busy||!material||description.length<20||!Number(quantity)||!condition} onPress={submit}/></>}
    </View><View style={{marginTop:16,maxWidth:740}}><Notice>Submitting creates a review request, not an authorisation or permission to move regulated waste.</Notice></View>
  </Shell>;
}
