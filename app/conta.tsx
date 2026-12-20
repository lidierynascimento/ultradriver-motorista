import React, { useState } from "react";
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useClerk, useUser } from "@clerk/expo";
import { LogOut } from "lucide-react-native";
import { clerkKey } from "../src/auth";

export default function Conta() {
  return clerkKey ? <ClerkAccount/> : <Account/>;
}
function ClerkAccount() {
  const { user } = useUser();
  const { signOut } = useClerk();
  return <Account name={user?.fullName || "Motorista"} avatar={user?.imageUrl} onSignOut={() => signOut()}/>;
}
function Account({ name = "Carlos Silva", avatar, onSignOut }: { name?: string; avatar?: string; onSignOut?: () => Promise<unknown> }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  function confirmSignOut() {
    Alert.alert("Sair da conta?", "Você precisará entrar novamente para acessar sua conta.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Sair", style: "destructive", onPress: () => {
        void (async () => {
          setBusy(true);
          try {
            await onSignOut?.();
            router.replace("/login");
          } catch {
            Alert.alert("Não foi possível sair", "Tente novamente.");
          } finally { setBusy(false); }
        })();
      }}
    ]);
  }
  return <SafeAreaView style={s.page}><ScrollView contentContainerStyle={s.wrap}>
    <Pressable onPress={() => router.back()} style={s.back}><Text style={s.backText}>‹  Voltar</Text></Pressable>
    <Text style={s.title}>Minha conta</Text>
    <Image source={{ uri: avatar || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160" }} style={s.avatar}/>
    <Text style={s.name}>{name}</Text><Text style={s.sub}>Motorista parceiro</Text>
    {["Dados pessoais", "Veículo cadastrado", "Preferências", "Ajuda"].map(x =>
      <View style={s.row} key={x}><Text style={s.rowText}>{x}</Text><Text style={s.arrow}>›</Text></View>)}
    <Pressable accessibilityRole="button" disabled={busy} onPress={confirmSignOut} style={s.signOut}>
      <LogOut size={20} color="#111"/><Text style={s.rowText}>{busy ? "Saindo..." : "Sair da conta"}</Text>
    </Pressable>
  </ScrollView></SafeAreaView>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8F8F6" },
  wrap: { flexGrow: 1, padding: 20, alignItems: "center" },
  back: { alignSelf: "flex-start", marginBottom: 12 },
  backText: { fontSize: 16, fontWeight: "700", color: "#111" },
  title: { fontSize: 24, fontWeight: "900", color: "#111", marginBottom: 18 },
  avatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: "#C7F20B" },
  name: { fontSize: 23, fontWeight: "900", color: "#111", marginTop: 8 },
  sub: { fontSize: 14, color: "#666", marginBottom: 22 },
  row: { height: 54, width: "100%", borderBottomWidth: 1, borderColor: "#DDD", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rowText: { fontSize: 16, fontWeight: "700", color: "#111" },
  arrow: { fontSize: 24, color: "#111" },
  signOut: { marginTop: 22, width: "100%", minHeight: 50, borderWidth: 2, borderColor: "#111", borderRadius: 12, backgroundColor: "#C7F20B", flexDirection: "row", gap: 10, justifyContent: "center", alignItems: "center" }
});
