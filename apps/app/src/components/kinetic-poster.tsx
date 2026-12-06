import { useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Pressable, Text, View } from 'react-native';
import { C } from './medha';

const words=['SURPLUS','CAN','MOVE.'];
const sound=require('../../assets/sfx/kinetic-hit.wav');

function SoundEngine({register}:{register:(play:()=>void)=>void}) {
  const player=useAudioPlayer(sound);
  useEffect(()=>{
    register(()=>{void player.seekTo(0).then(()=>player.play()).catch(()=>{});});
    return ()=>register(()=>{});
  },[player,register]);
  return null;
}

export function KineticPoster({width}:{width:number}) {
  const [values]=useState(()=>words.map(()=>new Animated.Value(1)));
  const [float]=useState(()=>new Animated.Value(0));
  const [orbit]=useState(()=>new Animated.Value(0));
  const [soundOn,setSoundOn]=useState(false);
  const mounted=useSyncExternalStore(()=>()=>{},()=>true,()=>false);
  const reduced=useRef(false);
  const animation=useRef<Animated.CompositeAnimation|null>(null);
  const ambient=useRef<Animated.CompositeAnimation|null>(null);
  const soundRef=useRef<()=>void>(()=>{});
  const registerSound=useCallback((fn:()=>void)=>{soundRef.current=fn;},[]);
  const playSound=useCallback(()=>{
    soundRef.current();
  },[]);
  const play=useCallback((withSound=false)=>{
    animation.current?.stop();
    if(withSound&&soundOn)playSound();
    if(reduced.current){values.forEach(x=>x.setValue(1));return;}
    values.forEach(x=>x.setValue(.68));
    animation.current=Animated.parallel(values.map((value,index)=>Animated.sequence([
      Animated.delay(index*145),
      Animated.timing(value,{toValue:1.12,duration:165,useNativeDriver:true}),
      Animated.spring(value,{toValue:1,stiffness:310,damping:15,mass:.8,useNativeDriver:true}),
    ])));
    animation.current.start();
  },[playSound,soundOn,values]);
  useEffect(()=>{
    let active=true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled=>{
      if(!active)return;
      reduced.current=enabled;
      play();
      if(enabled)return;
      ambient.current=Animated.parallel([
        Animated.loop(Animated.sequence([
          Animated.timing(float,{toValue:1,duration:2000,useNativeDriver:true}),
          Animated.timing(float,{toValue:0,duration:2000,useNativeDriver:true}),
        ])),
        Animated.loop(Animated.timing(orbit,{toValue:1,duration:15000,useNativeDriver:true})),
      ]);
      ambient.current.start();
    });
    return ()=>{active=false;animation.current?.stop();ambient.current?.stop();};
  // The initial performance should not replay when sound preference changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[float,orbit,values]);
  const scale=Math.min(1,width/324);
  const ring=width*.71;
  const orbitRotation=orbit.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']});
  const lift=float.interpolate({inputRange:[0,1],outputRange:[0,-11]});
  const rotation=float.interpolate({inputRange:[0,1],outputRange:['-8deg','-5deg']});
  return <View style={{width,aspectRatio:9/16,backgroundColor:C.white,overflow:'hidden'}}>
    {mounted&&<SoundEngine register={registerSound}/>}
    <View pointerEvents="none" style={{position:'absolute',width:width*1.05,height:width*1.05,borderRadius:width,backgroundColor:'#EEEAE5',left:width*.25,top:width*.13}}/>
    <View pointerEvents="none" style={{position:'absolute',width:width*.3,height:width*.3,borderRadius:width,backgroundColor:'#F4D9D1',left:-width*.13,top:width*.75}}/>
    <View style={{paddingHorizontal:12,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
      <Text style={{fontSize:12,fontWeight:'900',letterSpacing:1.5,color:C.ink}}>MATERIAL IN MOTION</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={soundOn?'Turn sound off':'Turn sound on'} onPress={()=>{
        setSoundOn(!soundOn);if(!soundOn)playSound();
      }} style={{minHeight:44,minWidth:72,alignItems:'center',justifyContent:'center',borderRadius:22,backgroundColor:C.pale}}>
        <Text style={{fontSize:11,color:C.orange,fontWeight:'900'}}>{soundOn?'SFX ON':'SFX OFF'}</Text>
      </Pressable>
    </View>
    <View pointerEvents="none" style={{flex:1,position:'relative'}}>
      <Animated.View style={{
        width:ring,height:ring,borderRadius:ring,borderWidth:1,borderColor:'#B7AFA7',
        position:'absolute',top:width*.22,left:(width-ring)/2,transform:[{rotate:orbitRotation}],
      }}>
        <View style={{width:13,height:13,backgroundColor:C.orange,borderRadius:2,position:'absolute',left:ring*.48,top:-7,transform:[{rotate:'25deg'}]}}/>
        <View style={{width:9,height:9,backgroundColor:C.ink,borderRadius:9,position:'absolute',right:8,bottom:ring*.22}}/>
      </Animated.View>
      <View style={{position:'absolute',top:width*.44,left:width*.08,width:width*.84,height:1,backgroundColor:'#BBB0A8'}}/>
      <View style={{position:'absolute',top:width*.39,left:width*.08,backgroundColor:C.white,borderWidth:1,borderColor:C.ink,paddingHorizontal:8,paddingVertical:5,transform:[{rotate:'-4deg'}]}}>
        <Text style={{fontSize:10,fontWeight:'900',color:C.ink}}>SOURCE</Text>
      </View>
      <View style={{position:'absolute',top:width*.48,right:width*.07,backgroundColor:C.white,borderWidth:1,borderColor:C.ink,paddingHorizontal:8,paddingVertical:5,transform:[{rotate:'4deg'}]}}>
        <Text style={{fontSize:10,fontWeight:'900',color:C.ink}}>NEXT USE</Text>
      </View>
      <Animated.View style={{position:'absolute',top:width*.32,left:width*.21,width:width*.58,height:width*.36,transform:[{translateY:lift},{rotate:rotation}]}}>
        <View style={{position:'absolute',width:'94%',height:'86%',left:20,top:18,backgroundColor:C.ink,transform:[{rotate:'12deg'}]}}/>
        <View style={{position:'absolute',width:'94%',height:'86%',left:10,top:9,backgroundColor:'#DD8D74',borderWidth:1,borderColor:C.ink,transform:[{rotate:'4deg'}]}}/>
        <View style={{width:'94%',height:'86%',backgroundColor:C.orange,borderWidth:1,borderColor:C.ink,padding:14,justifyContent:'space-between',shadowColor:C.ink,shadowOpacity:.3,shadowRadius:8,shadowOffset:{width:4,height:6},elevation:6}}>
          <Text style={{fontSize:10,color:C.white,fontWeight:'900',letterSpacing:1.5}}>MATERIAL / 01</Text>
          <Text style={{fontSize:19*scale,color:C.white,fontWeight:'900',lineHeight:20*scale,letterSpacing:-.8}}>CORRUGATED{'\n'}OFFCUTS</Text>
        </View>
      </Animated.View>
      <View style={{position:'absolute',top:width*.78,left:0,right:0,paddingHorizontal:20,flexDirection:'row',justifyContent:'space-between'}}>
        {words.map((word,index)=><Animated.Text key={word} style={{
          fontSize:(index===0?25:index===1?19:28)*scale,fontWeight:'900',
          letterSpacing:-1.7,color:index===2?C.orange:C.ink,
          transform:[{scale:values[index]},{rotate:index===1?'-8deg':'0deg'}],
        }}>{word}</Animated.Text>)}
      </View>
    </View>
    <View style={{paddingHorizontal:12,paddingBottom:5,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
      <Text style={{fontSize:11,color:C.muted,fontWeight:'800',letterSpacing:.4}}>LIST · MATCH · REVIEW</Text>
      <Pressable onPress={()=>play(true)} accessibilityRole="button" accessibilityLabel="Replay motion and sound if enabled" style={{minHeight:44,minWidth:95,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:C.ink,borderRadius:22,backgroundColor:C.white}}>
        <Text style={{fontWeight:'900',fontSize:12,color:C.ink,letterSpacing:.5}}>REPLAY ↗</Text>
      </Pressable>
    </View>
  </View>;
}
