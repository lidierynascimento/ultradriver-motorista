import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
export default function Splash(){const router=useRouter();useEffect(()=>{const id=setTimeout(()=>router.replace("/login"),900);return()=>clearTimeout(id)},[router]);return <View style={s.page}><ActivityIndicator color="#111"/><Text style={s.text}>ULTRA DRIVER MOTORISTA</Text></View>}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#C7F20B",alignItems:"center",justifyContent:"center",gap:20},text:{fontSize:22,fontWeight:"900",color:"#111",letterSpacing:1}});
