import { router } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import { Button, C, Notice, Shell, styles } from '@/components/medha';
import type { Metadata } from 'expo-router/server';

export function generateMetadata(): Metadata {
  return { title:'MedhaVerse | Industrial waste to resource exchange', description:'A Rajasthan-first B2B exchange for reusable industrial materials. List, match, review and document the handoff.' };
}

export default function HomeScreen() {
  const {width}=useWindowDimensions(); const wide=width>760;
  return <Shell>
    <View style={{flexDirection:wide?'row':'column',gap:36,alignItems:'center',paddingVertical:wide?58:27}}>
      <View style={{flex:1,gap:22,alignItems:'flex-start'}}>
        <Text style={styles.eyebrow}>THE INDUSTRIAL CIRCULARITY NETWORK</Text>
        <Text style={[styles.title,{fontSize:wide?62:43,lineHeight:wide?66:49}]}>What your industry leaves behind can move another forward.</Text>
        <Text style={[styles.subtitle,{maxWidth:550}]}>List usable industrial material, find a suitable buyer, and keep the exchange documented from first inquiry to final handoff.</Text>
        <View style={styles.row}><Button label="Explore materials  ↗" onPress={()=>router.push('/market')} /><Button secondary label="List a material" onPress={()=>router.push('/create')} /></View>
        <Text style={styles.small}>Starting with a focused Rajasthan pilot · Exchanges require review</Text>
      </View>
      <View style={{flex:1,width:'100%',maxWidth:500,backgroundColor:C.green,borderRadius:28,padding:wide?34:24,minHeight:360,justifyContent:'space-between',overflow:'hidden'}}>
        <View style={{width:110,height:110,borderWidth:28,borderColor:'#799B79',borderRadius:90,position:'absolute',right:-18,top:-16,opacity:.5}} />
        <View style={{gap:8}}><Text style={{color:'#B5D2BD',fontWeight:'800',letterSpacing:2,fontSize:11}}>A BETTER DESTINATION FOR MATERIAL</Text><Text style={{color:C.white,fontWeight:'800',fontSize:32,lineHeight:36,maxWidth:320}}>From surplus to supply.</Text></View>
        <View style={{backgroundColor:'#F9F8F1',borderRadius:19,padding:22,gap:12}}><View style={[styles.row,{justifyContent:'space-between'}]}><Text style={{fontWeight:'800',fontSize:18,color:C.ink}}>Corrugated offcuts</Text><Text style={{fontSize:12,fontWeight:'800',color:C.orange}}>EXAMPLE</Text></View><Text style={styles.small}>Jaipur, Rajasthan · 1,200 kg · Dry and sorted</Text><View style={styles.divider}/><Text style={{fontSize:13,color:C.green,fontWeight:'700'}}>01  Listed     →     02  Matched     →     03  Reviewed</Text></View>
      </View>
    </View>
    <View style={{marginTop:50,marginBottom:30,gap:12}}><Text style={styles.eyebrow}>HOW THE EXCHANGE WORKS</Text><Text style={styles.heading}>Built around the material journey.</Text></View>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:14}}>{[
      ['01','Describe the material','Quantity, condition, source and location give buyers a usable specification.'],
      ['02','Find a practical match','Buyers see relevant material and submit a qualified inquiry.'],
      ['03','Review before movement','The team checks documents and records pickup, delivery and acceptance.']
    ].map(([n,title,copy])=><View key={n} style={[styles.card,{flexGrow:1,flexBasis:260}]}><Text style={[styles.eyebrow,{fontSize:17}]}>{n}</Text><Text style={{fontSize:20,fontWeight:'800',color:C.ink}}>{title}</Text><Text style={styles.subtitle}>{copy}</Text></View>)}</View>
    <View style={{marginTop:34}}><Notice>Demo listings and organisations are illustrative. No transaction shown here represents a real shipment or verified recycling outcome.</Notice></View>
  </Shell>;
}
