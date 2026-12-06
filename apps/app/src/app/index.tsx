import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, C, Notice, Shell, styles } from '@/components/medha';
import { MaterialOrbit } from '@/components/material-orbit';
import type { Metadata } from 'expo-router/server';

export function generateMetadata(): Metadata {
  return {title:'MedhaVerse | Industrial surplus in motion',description:'A Rajasthan-first B2B exchange for usable industrial materials. List, match, review and document the handoff.'};
}

export default function HomeScreen() {
  return <Shell>
    <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:30,paddingTop:38,paddingBottom:42}}>
      <View style={{flexGrow:1,flexShrink:1,flexBasis:490,minWidth:0,gap:22,alignItems:'flex-start'}}>
        <Text style={[styles.eyebrow,{letterSpacing:.8,fontSize:13}]}>A more useful path for industrial material</Text>
        <View accessible accessibilityLabel="Surplus becomes supply.">
          <Text style={[styles.title,{fontSize:62,lineHeight:67,letterSpacing:-3.5}]}>Surplus</Text>
          <Text style={[styles.title,{fontSize:62,lineHeight:67,letterSpacing:-3.5}]}>becomes</Text>
          <Text style={[styles.title,{fontSize:62,lineHeight:67,letterSpacing:-3.5,color:C.orange}]}>supply.</Text>
        </View>
        <Text style={[styles.subtitle,{maxWidth:530,fontSize:17,lineHeight:27}]}>A place for industries to list usable surplus, find a practical buyer, and keep the exchange documented from inquiry to handoff.</Text>
        <View style={[styles.row,{marginTop:3}]}><Button label="Explore materials" onPress={()=>router.push('/market')}/><Button secondary label="List material" onPress={()=>router.push('/create')}/></View>
        <Text style={[styles.small,{color:C.muted}]}>Rajasthan pilot · Material and exchange review required</Text>
      </View>
      <View style={{flexGrow:1,flexShrink:1,flexBasis:370,minWidth:0,maxWidth:480,alignSelf:'center'}}><MaterialOrbit/></View>
    </View>

    <View style={{borderTopWidth:1,borderColor:C.line,paddingTop:44,marginTop:15}}>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:28,alignItems:'center',justifyContent:'space-between'}}>
        <View style={{flexGrow:1,flexShrink:1,flexBasis:400,minWidth:0,gap:8}}>
          <Text style={styles.eyebrow}>Explore the exchange</Text>
          <Text style={[styles.heading,{fontSize:37,lineHeight:42}]}>Real material details, in one place.</Text>
          <Text style={[styles.subtitle,{maxWidth:520}]}>Start with a clear specification. Ask for evidence and samples before committing to movement.</Text>
        </View>
        <View style={{flexGrow:1,flexShrink:1,flexBasis:390,minWidth:0,maxWidth:510,backgroundColor:C.white,borderRadius:22,padding:24,gap:12,shadowColor:'#463D35',shadowOffset:{width:0,height:12},shadowOpacity:.09,shadowRadius:30,elevation:5}}>
          <View style={{flexDirection:'row',alignItems:'center',gap:14}}>
            <View style={{width:47,height:47,borderRadius:15,backgroundColor:'#F3E3DC',justifyContent:'center',alignItems:'center'}}><Text style={{color:C.orange,fontSize:25,fontWeight:'800'}}>↗</Text></View>
            <View style={{flex:1}}><Text style={{fontSize:18,fontWeight:'800',color:C.ink}}>Corrugated cardboard</Text><Text style={styles.small}>Jaipur · Dry, sorted · Example listing</Text></View>
          </View>
          <View style={{height:1,backgroundColor:C.line,marginVertical:4}}/>
          <Text style={styles.body}>Clean packaging offcuts with quantity and condition recorded by the producer.</Text>
          <Button secondary label="View material details" onPress={()=>router.push({pathname:'/lot',params:{id:'sample-lot'}})} style={{alignSelf:'flex-start'}}/>
        </View>
      </View>
    </View>

    <View style={{marginTop:72,paddingVertical:30,borderTopWidth:1,borderBottomWidth:1,borderColor:C.line,flexDirection:'row',flexWrap:'wrap',gap:22,alignItems:'center',justifyContent:'space-between'}}>
      <View style={{flexGrow:1,flexShrink:1,flexBasis:500,minWidth:0,gap:7}}>
        <Text style={styles.eyebrow}>EPR workspace</Text>
        <Text style={[styles.heading,{fontSize:27}]}>Know what needs expert review.</Text>
        <Text style={styles.subtitle}>Record a potential obligation. Marketplace activity alone does not establish EPR compliance.</Text>
      </View>
      <Button secondary label="Open EPR intake" onPress={()=>router.push('/epr')}/>
    </View>
    <View style={{marginTop:28}}><Notice>Illustrative demo listings and organisations. No exchange shown represents a real shipment or verified recycling outcome.</Notice></View>
  </Shell>;
}
