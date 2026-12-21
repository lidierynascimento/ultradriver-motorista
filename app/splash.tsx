import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/expo";
import { clerkKey, useRetryAuth } from "../src/auth";

export default function Splash() {
  return clerkKey ? <SessionSplash/> : <SplashView destination="/login"/>;
}
function SessionSplash() {
  const { isLoaded, isSignedIn } = useAuth();
  return <SplashView destination={isLoaded ? isSignedIn ? "/(tabs)" : "/login" : null}/>;
}
function SplashView({ destination }: { destination: "/(tabs)" | "/login" | null }) {
  const router = useRouter();
  const retry = useRetryAuth();
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (destination) {
      const timer = setTimeout(() => router.replace(destination), 700);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setTimedOut(true), 15000);
    return () => clearTimeout(timer);
  }, [router, destination]);
  return <View style={s.page}>
    <Text style={s.text}>ULTRA DRIVER MOTORISTA</Text>
    {timedOut && !destination ? <>
      <Text style={s.message}>Não foi possível conectar ao Clerk. Verifique sua internet e se a Native API está habilitada na instância da chave pública.</Text>
      <Pressable style={s.button} onPress={retry}><Text style={s.buttonText}>Tentar novamente</Text></Pressable>
    </> : <ActivityIndicator color="#111"/>}
  </View>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#C7F20B", alignItems: "center", justifyContent: "center", gap: 20, padding: 24 },
  text: { fontSize: 22, fontWeight: "900", color: "#111" },
  message: { fontSize: 16, color: "#111", textAlign: "center" },
  button: { borderWidth: 2, borderColor: "#111", borderRadius: 12, paddingHorizontal: 22, paddingVertical: 12, backgroundColor: "#FFF" },
  buttonText: { fontWeight: "800", color: "#111", fontSize: 16 }
});
