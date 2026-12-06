import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, C, Input, Notice, Pill, SectionHead, Shell, styles } from '@/components/medha';

type Assessment = {id:string;waste_stream:string;legal_role:string;financial_year:string;status:string};
export default function Epr() {
  const {role,organisationId}=useSession();const [items,setItems]=useState<Assessment[]>([]);const [stream,setStream]=useState('');const [legalRole,setLegalRole]=useState('');const [year,setYear]=useState('2026-27');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{if(!organisationId||role==='reviewer')return;try{const r=await api<{items:Assessment[]}>(role,`/v1/epr/assessments?organisationId=${organisationId}`);setItems(r.items);}catch(e){setError(errorMessage(e));}},[role,organisationId]);
  useFocusEffect(useCallback(()=>{load();},[load]));
  const add=async()=>{setBusy(true);setError('');try{await api(role,'/v1/epr/assessments',{method:'POST',body:{organisationId,wasteStream:stream,legalRole,financialYear:year}});setStream('');setLegalRole('');await load();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
  return <Shell><SectionHead eyebrow="REGULATORY WORKSPACE" title="Know what needs a closer look." description="Record a potential obligation for qualified review. Factory waste quantity alone cannot determine EPR liability."/>
    <View style={{marginBottom:22}}><Notice>MedhaVerse does not issue EPR certificates, calculate legally binding targets or submit official returns. Confirm registration and obligations through the applicable regulator portal.</Notice></View>
    {!!error&&<Notice error>{error}</Notice>}{role==='reviewer'?<Notice>Reviewer EPR assessment tools are planned for the expert-reviewed release.</Notice>:<View style={{flexDirection:'row',flexWrap:'wrap',gap:18}}><View style={[styles.card,{flex:1,minWidth:270}]}><Text style={{fontSize:20,fontWeight:'800',color:C.ink}}>Request an applicability review</Text><Input label="Waste or product stream" value={stream} onChangeText={setStream} placeholder="e.g. Plastic packaging"/><Input label="Your legal role" value={legalRole} onChangeText={setLegalRole} placeholder="e.g. Brand owner, producer, importer"/><Input label="Financial year" value={year} onChangeText={setYear} placeholder="2026-27"/><Button label={busy?'Saving…':'Save for review'} disabled={busy||stream.length<3||legalRole.length<3} onPress={add}/></View><View style={[styles.card,{flex:1,minWidth:270}]}><Text style={{fontSize:20,fontWeight:'800',color:C.ink}}>Assessment register</Text>{!items.length?<Text style={styles.small}>No potential obligation has been recorded.</Text>:items.map(x=><View key={x.id} style={{borderTopWidth:1,borderColor:C.line,paddingTop:12,gap:7}}><Text style={styles.body}>{x.waste_stream} · {x.legal_role}</Text><Text style={styles.small}>FY {x.financial_year}</Text><Pill label={x.status} tone="orange"/></View>)}</View></View>}
  </Shell>;
}
