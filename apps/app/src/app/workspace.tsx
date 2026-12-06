import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, type Lot } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, C, Notice, Pill, SectionHead, Shell, styles } from '@/components/medha';

type Ledger = {items:{id:string;material:string;quantity_kg:number;status:string;evidenceStatus:string}[];closedExchangeKg:number;note:string};
export default function Workspace() {
  const {role,organisationId}=useSession();const [lots,setLots]=useState<Lot[]>([]);const [ledger,setLedger]=useState<Ledger|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState('');
  const load=useCallback(async()=>{if(!organisationId)return;setError('');try{const [l,g]=await Promise.all([api<{items:Lot[]}>(role,`/v1/lots?organisationId=${organisationId}`),role==='producer'?api<Ledger>(role,`/v1/ledger?organisationId=${organisationId}`):Promise.resolve(null)]);setLots(l.items);setLedger(g);}catch(e){setError(errorMessage(e));}},[organisationId,role]);
  useFocusEffect(useCallback(()=>{load();},[load]));
  const submit=async(id:string)=>{setBusy(id);try{await api(role,`/v1/lots/${id}/submit`,{method:'POST'});await load();}catch(e){setError(errorMessage(e));}finally{setBusy('');}};
  return <Shell><SectionHead eyebrow="YOUR WORKSPACE" title={role==='producer'?'Materials in your care.':role==='buyer'?'Buyer workspace.':'Review workspace.'} description="See the status of your material and the actions needed to move an exchange forward."/>
    {role==='reviewer'?<View style={[styles.card,{maxWidth:620}]}><Text style={styles.body}>Review material and transaction checks before an exchange moves forward.</Text><Button label="Open review queue" onPress={()=>router.push('/review')}/></View>:<>
      {!!error&&<Notice error>{error}</Notice>}{role==='producer'&&<View style={[styles.row,{marginBottom:24}]}><View style={[styles.card,{flex:1,minWidth:210}]}><Text style={styles.small}>LOT RECORDS</Text><Text style={[styles.heading,{fontSize:38}]}>{lots.length}</Text></View><View style={[styles.card,{flex:1,minWidth:210}]}><Text style={styles.small}>CLOSED EXCHANGE QUANTITY</Text><Text style={[styles.heading,{fontSize:38}]}>{ledger?.closedExchangeKg.toLocaleString('en-IN')??'—'} <Text style={{fontSize:16}}>kg</Text></Text></View></View>}
      <View style={[styles.row,{justifyContent:'space-between',marginBottom:17}]}><Text style={{fontSize:21,fontWeight:'800',color:C.ink}}>{role==='producer'?'My material lots':'Buyer account'}</Text>{role==='producer'&&<Button label="+ New listing" onPress={()=>router.push('/create')}/>}</View>
      {role==='buyer'?<Notice>Use Explore materials to find lots, then track your inquiries and orders under Activity.</Notice>:lots.length?lots.map(lot=><View key={lot.id} style={[styles.card,{marginBottom:10}]}><View style={[styles.row,{justifyContent:'space-between'}]}><Text style={{fontWeight:'800',color:C.ink,fontSize:18}}>{lot.material}</Text><Pill label={lot.status} tone={lot.status==='needs_changes'?'orange':'green'}/></View><Text style={styles.small}>{lot.quantityKg.toLocaleString('en-IN')} kg · Sitapura Unit · {lot.condition}</Text><View style={styles.row}><Button secondary label="View" onPress={()=>router.push({pathname:'/lot',params:{id:lot.id}})}/>{(lot.status==='draft'||lot.status==='needs_changes')&&<Button label={busy===lot.id?'Submitting…':'Submit for review'} onPress={()=>submit(lot.id)} disabled={!!busy}/>}</View></View>):<Notice>No lots yet. Create one to start the exchange.</Notice>}
      {role==='producer'&&<View style={{marginTop:20}}><Notice>{ledger?.note||'Quantities are self-reported until supported by checked evidence.'}</Notice></View>}
    </>}
  </Shell>;
}
