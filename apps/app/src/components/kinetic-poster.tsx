import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, Text, View } from 'react-native';
import { C } from './medha';

const lines = [
  { word:'INDUSTRIAL', size:35, align:'flex-start' as const, color:C.ink },
  { word:'SURPLUS', size:53, align:'flex-end' as const, color:C.ink },
  { word:'IN MOTION.', size:47, align:'flex-start' as const, color:C.orange },
];

export function KineticPoster({width}:{width:number}) {
  const [values]=useState(()=>lines.map(()=>new Animated.Value(0)));
  const reduced=useRef(false);
  const current=useRef<Animated.CompositeAnimation|null>(null);
  const play=useCallback(()=>{
    current.current?.stop();
    values.forEach(value=>value.setValue(reduced.current?1:0));
    if(reduced.current)return;
    current.current=Animated.sequence(values.map((value,index)=>Animated.sequence([
      Animated.delay(index===0?120:150),
      Animated.spring(value,{toValue:1,stiffness:330,damping:20,mass:.7,useNativeDriver:true}),
    ])));
    current.current.start();
  },[values]);
  useEffect(()=>{
    let active=true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled=>{if(active){reduced.current=enabled;play();}});
    return ()=>{active=false;current.current?.stop();};
  },[play]);
  return <View style={{width,aspectRatio:9/16,backgroundColor:C.white,borderWidth:2,borderColor:C.ink,padding:24,justifyContent:'space-between',overflow:'hidden'}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderBottomWidth:2,borderColor:C.ink,paddingBottom:15}}>
      <Text style={{fontSize:13,fontWeight:'900',letterSpacing:1.4,color:C.ink}}>MEDHAVERSE / 01</Text>
      <View style={{width:12,height:12,backgroundColor:C.orange}} />
    </View>
    <View accessible accessibilityLabel="Industrial surplus in motion. From one industry to another." style={{gap:5}}>
      <Text style={{color:C.muted,fontSize:11,fontWeight:'800',letterSpacing:2,marginBottom:8}}>FROM ONE INDUSTRY TO ANOTHER</Text>
      {lines.map((line,index)=><Animated.Text key={line.word} accessibilityElementsHidden style={{
        color:line.color,fontSize:line.size*Math.min(1,width/320),fontWeight:'900',letterSpacing:-2.8,lineHeight:line.size*Math.min(1,width/320)+4,alignSelf:line.align,
        transform:[
          {translateX:values[index].interpolate({inputRange:[0,1],outputRange:[index===1?70:-70,0]})},
          {scaleX:values[index].interpolate({inputRange:[0,1],outputRange:[.75,1]})},
          {scale:values[index].interpolate({inputRange:[0,1],outputRange:[.85,1]})},
        ],
      }}>{line.word}</Animated.Text>)}
    </View>
    <View style={{gap:15,borderTopWidth:2,borderColor:C.ink,paddingTop:16}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end'}}>
        <Text style={{color:C.ink,fontSize:14,fontWeight:'800',maxWidth:'70%'}}>List. Match. Review. Document.</Text>
        <Text style={{color:C.orange,fontSize:13,fontWeight:'900'}}>09:16</Text>
      </View>
      <Pressable onPress={play} accessibilityRole="button" accessibilityLabel="Replay typography animation" style={{minHeight:44,alignSelf:'flex-start',justifyContent:'center',borderBottomWidth:1,borderColor:C.ink}}>
        <Text style={{fontWeight:'800',fontSize:12,color:C.ink,letterSpacing:.7}}>REPLAY MOTION ↗</Text>
      </Pressable>
    </View>
  </View>;
}
