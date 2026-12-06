import React from 'react';
import { Link, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSession, type Role } from '@/lib/session';

export const C = { ink:'#192922',muted:'#617168',ivory:'#F5F4EF',white:'#FFFFFF',orange:'#D46B43',pale:'#FBE8DA',green:'#214D3F',line:'#DCE3DA',soft:'#E8EEE7' };
export const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:C.ivory}, content:{width:'100%',maxWidth:1160,alignSelf:'center',paddingHorizontal:22,paddingBottom:80},
  eyebrow:{color:C.orange,fontSize:12,fontWeight:'800',letterSpacing:2,textTransform:'uppercase'},
  title:{fontSize:46,lineHeight:52,fontWeight:'800',letterSpacing:-2,color:C.ink},
  heading:{fontSize:29,lineHeight:35,fontWeight:'800',letterSpacing:-1,color:C.ink},
  subtitle:{fontSize:16,lineHeight:25,color:C.muted},
  body:{fontSize:15,lineHeight:23,color:C.ink},
  small:{fontSize:12,lineHeight:18,color:C.muted},
  card:{backgroundColor:C.white,borderColor:C.line,borderWidth:1,borderRadius:18,padding:22,gap:12},
  field:{height:50,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:11,paddingHorizontal:14,color:C.ink,fontSize:15},
  label:{fontSize:13,fontWeight:'700',color:C.ink,marginBottom:7},
  row:{flexDirection:'row',flexWrap:'wrap',gap:14,alignItems:'center'},
  divider:{height:1,backgroundColor:C.line,marginVertical:12},
});

export function Button({label,onPress,secondary=false,disabled=false,style}:{label:string;onPress:()=>void;secondary?:boolean;disabled?:boolean;style?:ViewStyle}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({pressed})=>[{minHeight:48,paddingHorizontal:20,paddingVertical:11,borderRadius:11,alignItems:'center',justifyContent:'center',backgroundColor:secondary?C.white:C.green,borderWidth:secondary?1:0,borderColor:C.line,opacity:disabled?.45:pressed?.76:1},style]}><Text style={{color:secondary?C.ink:C.white,fontWeight:'800',fontSize:14}}>{label}</Text></Pressable>;
}
export function Input({label,value,onChangeText,placeholder,multiline=false,keyboardType}:{label:string;value:string;onChangeText:(x:string)=>void;placeholder?:string;multiline?:boolean;keyboardType?:'default'|'numeric'|'decimal-pad'}) {
  return <View style={{gap:2}}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#8B9A91" multiline={multiline} keyboardType={keyboardType} style={[styles.field,multiline&&{minHeight:100,height:100,textAlignVertical:'top',paddingTop:13}]} /></View>;
}
export function Pill({label,tone='green'}:{label:string;tone?:'green'|'orange'|'neutral'}) { return <View style={{backgroundColor:tone==='orange'?C.pale:tone==='green'?C.soft:C.ivory,borderRadius:100,paddingHorizontal:11,paddingVertical:6,alignSelf:'flex-start'}}><Text style={{color:tone==='orange'?'#AA512D':C.green,fontSize:11,fontWeight:'800',textTransform:'uppercase',letterSpacing:.6}}>{label.replaceAll('_',' ')}</Text></View>; }
export function Notice({children,error=false}:{children:React.ReactNode;error?:boolean}) { return <View style={{padding:14,borderRadius:11,backgroundColor:error?'#FFF0E8':C.soft,borderColor:error?'#E8B5A5':C.line,borderWidth:1}}><Text style={[styles.small,{color:error?'#A1422C':C.green}]}>{children}</Text></View>; }
export function SectionHead({eyebrow,title,description}:{eyebrow?:string;title:string;description?:string}) { return <View style={{gap:8,marginBottom:25}}>{eyebrow&&<Text style={styles.eyebrow}>{eyebrow}</Text>}<Text style={styles.heading}>{title}</Text>{description&&<Text style={styles.subtitle}>{description}</Text>}</View>; }

const links = [{label:'Explore materials',href:'/market'},{label:'Workspace',href:'/workspace'},{label:'Activity',href:'/activity'},{label:'EPR',href:'/epr'}] as const;
export function Shell({children}:{children:React.ReactNode}) {
  const {role,setRole} = useSession(); const {width} = useWindowDimensions();
  return <ScrollView style={styles.page} contentContainerStyle={{flexGrow:1}} keyboardShouldPersistTaps="handled">
    <View style={{backgroundColor:C.white,borderBottomWidth:1,borderColor:C.line}}>
      <View style={{width:'100%',maxWidth:1160,alignSelf:'center',paddingHorizontal:22,paddingTop:15,paddingBottom:12,gap:13}}>
        <View style={[styles.row,{justifyContent:'space-between'}]}>
          <Link href="/" asChild><Pressable accessibilityRole="link" style={styles.row}><View style={{width:36,height:36,backgroundColor:C.green,borderRadius:10,alignItems:'center',justifyContent:'center'}}><Text style={{color:C.white,fontWeight:'900',fontSize:21}}>M</Text></View><Text style={{fontSize:20,fontWeight:'900',color:C.ink,letterSpacing:-.7}}>MedhaVerse</Text></Pressable></Link>
          {width>670&&<View style={styles.row}>{links.map(x=><Link key={x.href} href={x.href} style={{color:C.ink,fontSize:13,fontWeight:'700'}}>{x.label}</Link>)}</View>}
          <Pressable onPress={()=>router.push('/create')} accessibilityRole="button" style={{backgroundColor:C.pale,borderRadius:9,paddingHorizontal:14,minHeight:37,justifyContent:'center'}}><Text style={{color:'#A74E2B',fontWeight:'800',fontSize:12}}>+ List material</Text></Pressable>
        </View>
        {width<=670&&<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:20,paddingBottom:2}}>{links.map(x=><Link key={x.href} href={x.href} style={{fontSize:13,color:C.ink,fontWeight:'700'}}>{x.label}</Link>)}</ScrollView>}
      </View>
    </View>
    <View style={[styles.content,{paddingTop:18}]}>
      <View style={[styles.row,{marginBottom:26,justifyContent:'space-between'}]}><Text style={styles.small}>RAJASTHAN PILOT · ILLUSTRATIVE DEMO DATA</Text><View style={styles.row}>{(['producer','buyer','reviewer'] as Role[]).map(x=><Pressable key={x} onPress={()=>setRole(x)} accessibilityRole="button" style={{paddingHorizontal:10,paddingVertical:6,borderRadius:7,backgroundColor:role===x?C.green:C.white,borderWidth:1,borderColor:role===x?C.green:C.line}}><Text style={{fontSize:11,fontWeight:'700',color:role===x?C.white:C.ink,textTransform:'capitalize'}}>{x}</Text></Pressable>)}</View></View>
      {children}
    </View>
  </ScrollView>;
}
