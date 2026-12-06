import React from 'react';
import { Link, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSession, type Role } from '@/lib/session';

export const C = { ink:'#111111',muted:'#565656',ivory:'#FFFFFF',white:'#FFFFFF',orange:'#C12600',pale:'#FFF0EB',green:'#111111',line:'#DADADA',soft:'#F5F5F5' };
export const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:C.white}, content:{width:'100%',maxWidth:1220,alignSelf:'center',paddingHorizontal:22,paddingBottom:80},
  eyebrow:{color:C.orange,fontSize:12,fontWeight:'900',letterSpacing:2.2,textTransform:'uppercase'},
  title:{fontSize:46,lineHeight:50,fontWeight:'900',letterSpacing:-2.6,color:C.ink},
  heading:{fontSize:32,lineHeight:36,fontWeight:'900',letterSpacing:-1.6,color:C.ink},
  subtitle:{fontSize:16,lineHeight:25,color:C.muted},
  body:{fontSize:15,lineHeight:23,color:C.ink},
  small:{fontSize:13,lineHeight:20,color:C.muted},
  card:{backgroundColor:C.white,borderColor:C.line,borderWidth:1,borderRadius:4,padding:22,gap:12},
  field:{height:50,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:3,paddingHorizontal:14,color:C.ink,fontSize:15},
  label:{fontSize:14,fontWeight:'700',color:C.ink,marginBottom:7},
  row:{flexDirection:'row',flexWrap:'wrap',gap:14,alignItems:'center'},
  divider:{height:1,backgroundColor:C.line,marginVertical:12},
});

export function Button({label,onPress,secondary=false,disabled=false,style}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean;style?:ViewStyle}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[{minHeight:48,paddingHorizontal:20,paddingVertical:11,borderRadius:3,alignItems:'center',justifyContent:'center',backgroundColor:secondary?C.white:C.orange,borderWidth:1,borderColor:secondary?C.ink:C.orange,opacity:disabled?.45:pressed?.76:1},style]}><Text style={{color:secondary?C.ink:C.white,fontWeight:'900',fontSize:14,letterSpacing:.2}}>{label}</Text></Pressable>;
}
export function Input({label,value,onChangeText,placeholder,multiline=false,keyboardType}:{label:string;value:string;onChangeText:(x:string)=>void;placeholder?:string;multiline?:boolean;keyboardType?:'default'|'numeric'|'decimal-pad'}) {
  return <View style={{gap:2}}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#777777" multiline={multiline} keyboardType={keyboardType} style={[styles.field,multiline&&{minHeight:100,height:100,textAlignVertical:'top',paddingTop:13}]} /></View>;
}
export function Pill({label,tone='green'}:{label:string;tone?:'green'|'orange'|'neutral'}) { return <View style={{backgroundColor:tone==='orange'?C.pale:tone==='green'?C.soft:C.ivory,borderRadius:3,paddingHorizontal:11,paddingVertical:6,alignSelf:'flex-start'}}><Text style={{color:tone==='orange'?C.orange:C.ink,fontSize:11,fontWeight:'800',textTransform:'uppercase',letterSpacing:.6}}>{label.replaceAll('_',' ')}</Text></View>; }
export function Notice({children,error=false}:{children:React.ReactNode;error?:boolean}) { return <View style={{padding:14,borderRadius:3,backgroundColor:error?C.pale:C.soft,borderColor:error?C.orange:C.line,borderWidth:1,borderLeftWidth:3,borderLeftColor:error?C.orange:C.ink}}><Text style={[styles.small,{color:error?C.orange:C.ink}]}>{children}</Text></View>; }
export function SectionHead({eyebrow,title,description}:{eyebrow?:string;title:string;description?:string}) { return <View style={{gap:8,marginBottom:25}}>{eyebrow&&<Text style={styles.eyebrow}>{eyebrow}</Text>}<Text style={styles.heading}>{title}</Text>{description&&<Text style={styles.subtitle}>{description}</Text>}</View>; }

const links = [{label:'Explore materials',href:'/market'},{label:'Workspace',href:'/workspace'},{label:'Activity',href:'/activity'},{label:'EPR',href:'/epr'}] as const;
export function Shell({children}:{children:React.ReactNode}) {
  const {role,setRole} = useSession(); const {width} = useWindowDimensions();
  return <ScrollView style={styles.page} contentContainerStyle={{flexGrow:1}} keyboardShouldPersistTaps="handled">
    <View style={{backgroundColor:C.white,borderBottomWidth:1,borderColor:C.ink}}>
      <View style={{width:'100%',maxWidth:1220,alignSelf:'center',paddingHorizontal:22,paddingTop:15,paddingBottom:12,gap:13}}>
        <View style={[styles.row,{justifyContent:'space-between'}]}>
          <Link href="/" asChild><Pressable accessibilityRole="link" style={styles.row}><View style={{width:36,height:36,backgroundColor:C.orange,borderRadius:2,alignItems:'center',justifyContent:'center'}}><Text style={{color:C.white,fontWeight:'900',fontSize:21}}>M</Text></View><Text style={{fontSize:20,fontWeight:'900',color:C.ink,letterSpacing:-.7}}>MedhaVerse<Text style={{color:C.orange}}>.</Text></Text></Pressable></Link>
          {width>670&&<View style={styles.row}>{links.map(x=><Link key={x.href} href={x.href} style={{color:C.ink,fontSize:14,fontWeight:'700'}}>{x.label}</Link>)}</View>}
          <Pressable onPress={()=>router.push('/create')} accessibilityRole="button" style={{backgroundColor:C.ink,borderRadius:2,paddingHorizontal:14,minHeight:44,justifyContent:'center'}}><Text style={{color:C.white,fontWeight:'800',fontSize:12}}>+ List material</Text></Pressable>
        </View>
        {width<=670&&<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:20,paddingVertical:9}}>{links.map(x=><Link key={x.href} href={x.href} style={{fontSize:14,color:C.ink,fontWeight:'700'}}>{x.label}</Link>)}</ScrollView>}
      </View>
    </View>
    <View style={[styles.content,{paddingTop:18}]}>
      <View style={[styles.row,{marginBottom:26,justifyContent:'space-between'}]}><Text style={[styles.small,{fontWeight:'800',letterSpacing:1}]}>RAJASTHAN PILOT · ILLUSTRATIVE DEMO DATA</Text><View style={[styles.row,{gap:5}]}>{(['producer','buyer','reviewer'] as Role[]).map(x=><Pressable key={x} onPress={()=>setRole(x)} accessibilityRole="button" accessibilityState={{selected:role===x}} style={{minHeight:44,paddingHorizontal:12,justifyContent:'center',borderRadius:2,backgroundColor:role===x?C.ink:C.white,borderWidth:1,borderColor:role===x?C.ink:C.line}}><Text style={{fontSize:13,fontWeight:'800',color:role===x?C.white:C.ink,textTransform:'capitalize'}}>{x}</Text></Pressable>)}</View></View>
      {children}
    </View>
  </ScrollView>;
}
