import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth, useClerk } from "@clerk/expo";

const apiUrl = (process.env.EXPO_PUBLIC_API_URL || "https://api-backend.ultradriver.com.br").replace(/\/$/, "");
export function DriverRegistrationGate({ children }: { children: React.ReactNode }) {
  const { getToken } = useAuth();
  const { signOut } = useClerk();
  const [status, setStatus] = useState<string>("loading");
  const [error, setError] = useState("");
  const sync = useCallback(async () => {
    setStatus("loading"); setError("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Sessão indisponível. Entre novamente.");
      const res = await fetch(apiUrl + "/me/driver", {
        method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: "{}"
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao registrar motorista.");
      setStatus(data.driver.approval);
    } catch (e) {
      setStatus("error"); setError(e instanceof Error ? e.message : "Falha de conexão.");
    }
  }, [getToken]);
  useEffect(() => { void sync(); }, [sync]);
  if (status === "approved") return <>{children}</>;
  return <View style={s.page}>
    {status === "loading" ? <ActivityIndicator color="#111"/> : <>
      <Text style={s.title}>{status === "error" ? "Falha na sincronização" : "Cadastro de motorista"}</Text>
      <Text style={s.text}>{error || (status === "pending" ? "Seu cadastro foi registrado e aguarda aprovação." : status === "rejected" ? "Seu cadastro foi recusado. Entre em contato com o suporte." : "Seu acesso de motorista está suspenso.")}</Text>
      <Pressable style={s.button} onPress={() => void sync()}><Text style={s.label}>Atualizar status</Text></Pressable>
      <Pressable onPress={() => void signOut()}><Text style={s.label}>Sair da conta</Text></Pressable>
    </>}
  </View>;
}
const s = StyleSheet.create({
  page: { flex: 1, justifyContent: "center", padding: 24, gap: 16, backgroundColor: "#F7F7F4" },
  title: { fontSize: 25, fontWeight: "900", color: "#111" },
  text: { fontSize: 16, color: "#333" },
  button: { backgroundColor: "#C7F20B", borderWidth: 2, borderColor: "#111", borderRadius: 12, padding: 14, alignItems: "center" },
  label: { fontSize: 16, fontWeight: "800", color: "#111", textAlign: "center", padding: 4 },
});
