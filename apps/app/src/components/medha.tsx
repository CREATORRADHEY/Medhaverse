import React from 'react';
import { Link, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSession, type Role } from '@/lib/session';

export const C = { ink:'#1D1D1F',muted:'#6E6E73',ivory:'#FBFBFD',white:'#FFFFFF',orange:'#C12600',pale:'#FBEDE8',green:'#1D1D1F',line:'#E5E5EA',soft:'#F5F5F7' };
export const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:C.ivory}, content:{width:'100%',maxWidth:1200,alignSelf:'center',paddingHorizontal:24,paddingBottom:80},
  eyebrow:{color:C.orange,fontSize:12,fontWeight:'800',letterSpacing:1.4},
  title:{fontSize:52,lineHeight:57,fontWeight:'800',letterSpacing:-2.6,color:C.ink},
  heading:{fontSize:31,lineHeight:37,fontWeight:'800',letterSpacing:-1.3,color:C.ink},
  subtitle:{fontSize:16,lineHeight:25,color:C.muted},
  body:{fontSize:15,lineHeight:23,color:C.ink},
  small:{fontSize:13,lineHeight:20,color:C.muted},
  card:{backgroundColor:C.white,borderColor:C.line,borderWidth:1,borderRadius:18,padding:22,gap:12},
  field:{height:50,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:10,paddingHorizontal:14,color:C.ink,fontSize:15},
  label:{fontSize:14,fontWeight:'700',color:C.ink,marginBottom:7},
  row:{flexDirection:'row',flexWrap:'wrap',gap:14,alignItems:'center'},
  divider:{height:1,backgroundColor:C.line,marginVertical:12},
});

export function Button({label,onPress,secondary=false,disabled=false,style}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean;style?:ViewStyle}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[{minHeight:48,paddingHorizontal:20,paddingVertical:11,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:secondary?C.white:C.ink,borderWidth:secondary?1:0,borderColor:C.line,opacity:disabled?.45:pressed?.72:1},style]}><Text style={{color:secondary?C.ink:C.white,fontWeight:'700',fontSize:14}}>{label}</Text></Pressable>;
}
export function Input({label,value,onChangeText,placeholder,multiline=false,keyboardType}:{label:string;value:string;onChangeText:(x:string)=>void;placeholder?:string;multiline?:boolean;keyboardType?:'default'|'numeric'|'decimal-pad'}) {
  return <View style={{gap:2}}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#777777" multiline={multiline} keyboardType={keyboardType} style={[styles.field,multiline&&{minHeight:100,height:100,textAlignVertical:'top',paddingTop:13}]} /></View>;
}
export function Pill({label,tone='green'}:{label:string;tone?:'green'|'orange'|'neutral'}) { return <View style={{backgroundColor:tone==='orange'?C.pale:tone==='green'?C.soft:C.ivory,borderRadius:100,paddingHorizontal:11,paddingVertical:6,alignSelf:'flex-start'}}><Text style={{color:tone==='orange'?C.orange:C.ink,fontSize:11,fontWeight:'700',textTransform:'uppercase',letterSpacing:.5}}>{label.replaceAll('_',' ')}</Text></View>; }
export function Notice({children,error=false}:{children:React.ReactNode;error?:boolean}) { return <View style={{padding:15,borderRadius:12,backgroundColor:error?C.pale:C.soft}}><Text style={[styles.small,{color:error?C.orange:C.muted}]}>{children}</Text></View>; }
export function SectionHead({eyebrow,title,description}:{eyebrow?:string;title:string;description?:string}) { return <View style={{gap:8,marginBottom:25}}>{!!eyebrow&&<Text style={styles.eyebrow}>{eyebrow}</Text>}<Text style={styles.heading}>{title}</Text>{!!description&&<Text style={styles.subtitle}>{description}</Text>}</View>; }

const links = [{label:'Explore materials',href:'/market'},{label:'Workspace',href:'/workspace'},{label:'Activity',href:'/activity'},{label:'EPR',href:'/epr'}] as const;
export function Shell({children}:{children:React.ReactNode}) {
  const {role,setRole} = useSession(); const {width} = useWindowDimensions();
  return <ScrollView style={styles.page} contentContainerStyle={{flexGrow:1}} keyboardShouldPersistTaps="handled">
    <View style={{backgroundColor:C.white,borderBottomWidth:1,borderColor:C.line}}>
      <View style={{width:'100%',maxWidth:1200,alignSelf:'center',paddingHorizontal:24,paddingTop:16,paddingBottom:14,gap:13}}>
        <View style={[styles.row,{justifyContent:'space-between'}]}>
          <Link href="/" asChild><Pressable accessibilityRole="link" style={{minHeight:44,justifyContent:'center'}}><Text style={{fontSize:21,fontWeight:'800',color:C.ink,letterSpacing:-1}}>MedhaVerse<Text style={{color:C.orange}}>.</Text></Text></Pressable></Link>
          {width>760&&<View style={[styles.row,{gap:25}]}>{links.map(x=><Link key={x.href} href={x.href} style={{color:C.ink,fontSize:14,fontWeight:'600'}}>{x.label}</Link>)}</View>}
          <Pressable onPress={()=>router.push('/create')} accessibilityRole="button" style={{backgroundColor:C.ink,borderRadius:11,paddingHorizontal:16,minHeight:44,justifyContent:'center'}}><Text style={{color:C.white,fontWeight:'700',fontSize:13}}>List material</Text></Pressable>
        </View>
        {width<=760&&<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:22,paddingVertical:8}}>{links.map(x=><Link key={x.href} href={x.href} style={{fontSize:14,color:C.ink,fontWeight:'600'}}>{x.label}</Link>)}</ScrollView>}
      </View>
    </View>
    <View style={[styles.content,{paddingTop:22}]}>
      <View style={[styles.row,{marginBottom:12,justifyContent:'space-between'}]}><Text style={[styles.small,{color:C.muted}]}>Rajasthan pilot · Illustrative demo</Text><View style={[styles.row,{gap:2,padding:4,borderRadius:13,backgroundColor:C.soft}]}>{(['producer','buyer','reviewer'] as Role[]).map(x=><Pressable key={x} onPress={()=>setRole(x)} accessibilityRole="button" accessibilityState={{selected:role===x}} style={{minHeight:40,paddingHorizontal:13,justifyContent:'center',borderRadius:10,backgroundColor:role===x?C.white:'transparent',shadowColor:C.ink,shadowOpacity:role===x ? .08 : 0,shadowRadius:5,elevation:role===x?1:0}}><Text style={{fontSize:13,fontWeight:role===x?'700':'500',color:role===x?C.ink:C.muted,textTransform:'capitalize'}}>{x}</Text></Pressable>)}</View></View>
      {children}
    </View>
  </ScrollView>;
}
