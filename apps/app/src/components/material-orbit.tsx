import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, Text, View } from 'react-native';
import { C } from './medha';

/** A single material object with a calm circular motion, not a sequence of slides. */
export function MaterialOrbit() {
  const useNativeDriver=Platform.OS!=='web';
  const [turn]=useState(()=>new Animated.Value(0));
  const [float]=useState(()=>new Animated.Value(0));
  const [press]=useState(()=>new Animated.Value(1));
  const reduced=useRef(false);
  const ambient=useRef<Animated.CompositeAnimation|null>(null);
  useEffect(()=>{
    let active=true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled=>{
      if(!active)return;
      reduced.current=enabled;
      if(enabled)return;
      ambient.current=Animated.parallel([
        Animated.loop(Animated.timing(turn,{toValue:1,duration:18000,useNativeDriver})),
        Animated.loop(Animated.sequence([
          Animated.timing(float,{toValue:1,duration:2300,useNativeDriver}),
          Animated.timing(float,{toValue:0,duration:2300,useNativeDriver}),
        ])),
      ]);
      ambient.current.start();
    });
    return ()=>{active=false;ambient.current?.stop();};
  },[turn,float,useNativeDriver]);
  const replay=useCallback(()=>{
    if(reduced.current)return;
    press.stopAnimation();
    press.setValue(.92);
    Animated.spring(press,{toValue:1,stiffness:210,damping:12,mass:.7,useNativeDriver}).start();
  },[press,useNativeDriver]);
  const rotate=turn.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']});
  const lift=float.interpolate({inputRange:[0,1],outputRange:[0,-7]});
  return <View style={{width:'100%',maxWidth:460,aspectRatio:1,alignSelf:'center',justifyContent:'center'}}>
    <View pointerEvents="none" style={{position:'absolute',width:'82%',height:'82%',left:'9%',top:'9%',borderRadius:999,backgroundColor:'#F1EEE9'}}/>
    <View pointerEvents="none" style={{position:'absolute',width:'65%',height:'65%',left:'17.5%',top:'17.5%',borderRadius:999,backgroundColor:'#E9E3DC'}}/>
    <Animated.View pointerEvents="none" style={{
      position:'absolute',width:'72%',height:'72%',left:'14%',top:'14%',borderRadius:999,
      borderWidth:18,borderColor:'#DCD8D1',borderTopColor:C.orange,borderRightColor:'#D98A74',
      transform:[{rotate}],
    }}/>
    <Animated.View pointerEvents="none" style={{
      width:'47%',height:'47%',borderRadius:999,alignSelf:'center',alignItems:'center',justifyContent:'center',
      backgroundColor:'#F9F7F4',borderWidth:1,borderColor:'#D7CEC4',
      shadowColor:'#4B2E24',shadowOffset:{width:9,height:17},shadowOpacity:.22,shadowRadius:20,elevation:14,
      transform:[{translateY:lift},{scale:press}],
    }}>
      <View style={{width:'74%',height:'74%',borderRadius:999,borderWidth:15,borderColor:'#C27C64',borderTopColor:'#E8B6A6',borderRightColor:C.orange,alignItems:'center',justifyContent:'center',backgroundColor:'#F0E7DE'}}>
        <View style={{width:'65%',height:'65%',borderRadius:999,backgroundColor:'#B77860',borderWidth:1,borderColor:'#A55A42',shadowColor:C.ink,shadowOffset:{width:3,height:4},shadowOpacity:.2,shadowRadius:3}}/>
      </View>
    </Animated.View>
    <View pointerEvents="none" style={{position:'absolute',top:'16%',left:'1%',paddingHorizontal:12,paddingVertical:8,borderRadius:20,backgroundColor:C.white,shadowColor:C.ink,shadowOpacity:.08,shadowRadius:10,elevation:2}}>
      <Text style={{fontSize:12,fontWeight:'700',color:C.ink}}>Industrial surplus</Text>
    </View>
    <View pointerEvents="none" style={{position:'absolute',right:'0%',bottom:'22%',paddingHorizontal:12,paddingVertical:8,borderRadius:20,backgroundColor:C.white,shadowColor:C.ink,shadowOpacity:.08,shadowRadius:10,elevation:2}}>
      <Text style={{fontSize:12,fontWeight:'700',color:C.ink}}>Next use</Text>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Replay material motion" onPress={replay} style={{position:'absolute',bottom:'2%',alignSelf:'center',minHeight:44,paddingHorizontal:16,justifyContent:'center',borderRadius:22,backgroundColor:'#F1F0EE'}}>
      <Text style={{fontSize:13,fontWeight:'700',color:C.ink}}>Replay motion</Text>
    </Pressable>
  </View>;
}
