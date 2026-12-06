import { router } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import { Button, C, Notice, Shell, styles } from '@/components/medha';
import { KineticPoster } from '@/components/kinetic-poster';
import type { Metadata } from 'expo-router/server';

export function generateMetadata(): Metadata {
  return {title:'MedhaVerse | Industrial surplus in motion',description:'A Rajasthan-first B2B exchange for usable industrial materials. List, match, review and document the handoff.'};
}

export default function HomeScreen() {
  const {width}=useWindowDimensions();const wide=width>800;
  return <Shell>
    <View style={{flexDirection:wide?'row':'column',gap:wide?42:34,alignItems:wide?'center':'flex-start',paddingTop:wide?32:10,paddingBottom:50}}>
      <View style={{flex:wide?1:undefined,width:wide?undefined:'100%',gap:21,alignItems:'flex-start'}}>
        <View style={{height:3,width:72,backgroundColor:C.orange}}/>
        <Text style={styles.eyebrow}>THE INDUSTRIAL CIRCULARITY NETWORK</Text>
        <View>
          <Text style={[styles.title,{fontSize:wide?68:Math.min(56,width*.116),lineHeight:wide?72:Math.min(60,width*.126)}]}>Make industrial</Text>
          <Text style={[styles.title,{fontSize:wide?79:Math.min(65,width*.136),lineHeight:wide?81:Math.min(69,width*.146)}]}>surplus</Text>
          <Text style={[styles.title,{fontSize:wide?90:Math.min(72,width*.154),lineHeight:wide?92:Math.min(76,width*.164),color:C.orange}]}>move.</Text>
        </View>
        <Text style={[styles.subtitle,{maxWidth:490,fontSize:17,lineHeight:27}]}>Connect usable material from one industry with demand in another. Record the listing, review the exchange and document each handoff.</Text>
        <View style={[styles.row,{marginTop:4}]}><Button label="Explore materials" onPress={()=>router.push('/market')}/><Button secondary label="List a material" onPress={()=>router.push('/create')}/></View>
        <Text style={[styles.small,{fontWeight:'700',letterSpacing:.5}]}>RAJASTHAN PILOT / REVIEW BEFORE MOVEMENT</Text>
      </View>
      <View style={{width:wide?324:'100%',alignItems:wide?'flex-end':'center'}}>
        <KineticPoster width={wide?324:Math.min(width-44,360)}/>
      </View>
    </View>
    <View style={{borderTopWidth:2,borderColor:C.ink,paddingTop:28,marginTop:14}}>
      <Text style={styles.eyebrow}>THE EXCHANGE, IN THREE MOVES</Text>
      <Text style={[styles.heading,{fontSize:wide?43:34,lineHeight:wide?47:38,marginTop:8,marginBottom:24}]}>A clear path for material.</Text>
      <View style={{flexDirection:wide?'row':'column',gap:wide?24:0}}>
        {[
          ['01','LIST','Describe quantity, condition, source and location.'],
          ['02','MATCH','Buyers explore usable material and make a qualified inquiry.'],
          ['03','VERIFY','A reviewer checks the exchange before pickup and the handoff is recorded.'],
        ].map(([n,title,copy])=><View key={n} style={{flex:1,borderTopWidth:1,borderColor:C.line,paddingVertical:20,gap:12}}>
          <Text style={{color:C.orange,fontSize:13,fontWeight:'900'}}>{n} / {title}</Text>
          <Text style={{color:C.ink,fontWeight:'700',fontSize:17,lineHeight:25}}>{copy}</Text>
        </View>)}
      </View>
    </View>
    <View style={{backgroundColor:C.ink,marginTop:45,padding:wide?34:23,flexDirection:wide?'row':'column',gap:20,justifyContent:'space-between',alignItems:wide?'center':'flex-start'}}>
      <View style={{gap:10,flex:1}}>
        <Text style={{color:'#FF8061',fontSize:12,fontWeight:'900',letterSpacing:2}}>EPR / REGULATORY WORKSPACE</Text>
        <Text style={{color:C.white,fontSize:wide?30:26,fontWeight:'900',letterSpacing:-1.3}}>Record a possible obligation.</Text>
        <Text style={{color:'#D2D2D2',fontSize:15,lineHeight:23,maxWidth:620}}>Capture the product stream and legal role for expert review. Marketplace activity does not establish EPR compliance.</Text>
      </View>
      <Button label="Open EPR intake" onPress={()=>router.push('/epr')}/>
    </View>
    <View style={{marginTop:30}}><Notice>Illustrative demo listings and organisations. No transaction shown represents a real shipment or a verified recycling outcome.</Notice></View>
  </Shell>;
}
