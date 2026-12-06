import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, type Lot } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Button, C, Input, Notice, Pill, SectionHead, Shell, styles } from '@/components/medha';
import type { Metadata } from 'expo-router/server';

export function generateMetadata(): Metadata {
  return {title:'Explore materials | MedhaVerse',description:'Explore reviewed industrial material listings in the Rajasthan pilot.'};
}

export default function Market() {
  const {role}=useSession(); const [lots,setLots]=useState<Lot[]>([]);const [query,setQuery]=useState('');const [error,setError]=useState('');const [loading,setLoading]=useState(true);
  const load=useCallback(async(q='')=>{setLoading(true);setError('');try{const r=await api<{items:Lot[]}>(role,`/v1/lots${q?`?material=${encodeURIComponent(q)}`:''}`);setLots(r.items);}catch(e){setError(errorMessage(e));}finally{setLoading(false);}},[role]);
  useFocusEffect(useCallback(()=>{load();},[load]));
  return <Shell><SectionHead eyebrow="THE EXCHANGE" title="Find material with a purpose." description="Browse reviewed listings and start an inquiry with the producer." />
    <View style={{flexDirection:'row',gap:10,alignItems:'flex-end',flexWrap:'wrap',marginBottom:24}}><View style={{flex:1,minWidth:220}}><Input label="Material" value={query} onChangeText={setQuery} placeholder="Try cardboard" /></View><Button label="Search" onPress={()=>load(query)} /></View>
    {!!error&&<Notice error>{error} If the API is offline, open Medhaverse/apps/api in a second terminal and run npm run dev.</Notice>}{loading&&<Text style={styles.small}>Loading materials…</Text>}{!loading&&!lots.length&&<Notice>No eligible material found. Adjust the search or check back later.</Notice>}
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:14}}>{lots.map(lot=><View key={lot.id} style={[styles.card,{flexBasis:300,flexGrow:1,maxWidth:550}]}><View style={[styles.row,{justifyContent:'space-between'}]}><Pill label={lot.status}/><Text style={styles.small}>Jaipur · Rajasthan</Text></View><Text style={{fontSize:23,fontWeight:'800',color:C.ink}}>{lot.material}</Text><Text style={styles.subtitle} numberOfLines={3}>{lot.description}</Text><View style={styles.divider}/><View style={[styles.row,{justifyContent:'space-between'}]}><Text style={styles.body}>{lot.availableKg.toLocaleString('en-IN')} kg available</Text><Text style={styles.small}>{lot.pricePerKg===null?'Price on inquiry':`₹${lot.pricePerKg}/kg indicative`}</Text></View><Button secondary label="View material  →" onPress={()=>router.push({pathname:'/lot',params:{id:lot.id}})} /></View>)}</View>
  </Shell>;
}
