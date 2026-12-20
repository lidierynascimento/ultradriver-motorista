import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/expo";
import { clerkKey } from "../src/auth";
export default function Splash() {
  return clerkKey ? <SessionSplash/> : <SplashView destination="/login"/>;
}
function SessionSplash() {
  const { isLoaded, isSignedIn } = useAuth();
  return <SplashView destination={isLoaded ? isSignedIn ? "/(tabs)" : "/login" : null}/>;
}
function SplashView({ destination }: { destination: "/(tabs)" | "/login" | null }) {
  const router = useRouter();
  useEffect(() => {
    if (!destination) return;
    const timer = setTimeout(() => router.replace(destination), 700);
    return () => clearTimeout(timer);
  }, [router, destination]);
  return <View style={s.page}><ActivityIndicator color="#111"/><Text style={s.text}>ULTRA DRIVER MOTORISTA</Text></View>;
}
const s = StyleSheet.create({ page: { flex: 1, backgroundColor: "#C7F20B", alignItems: "center", justifyContent: "center", gap: 20 }, text: { fontSize: 22, fontWeight: "900", color: "#111" } });
