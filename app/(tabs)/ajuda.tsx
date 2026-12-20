import { useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlertTriangle, BriefcaseBusiness, Megaphone, PackageSearch, ShieldAlert, X } from "lucide-react-native";

const topics = [
  { title: "SOS", Icon: ShieldAlert },
  { title: "Esqueci algo na viagem", Icon: PackageSearch },
  { title: "Quero anunciar", Icon: Megaphone },
  { title: "Quero ser parceiro", Icon: BriefcaseBusiness },
  { title: "Denúncias", Icon: AlertTriangle },
];
export default function Ajuda() {
  const [topic, setTopic] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  function submit() {
    if (message.trim().length < 10) { Alert.alert("Descreva sua solicitação", "Escreva pelo menos 10 caracteres."); return; }
    setTopic(null); setMessage("");
    Alert.alert("Chamado demonstrativo registrado", "O envio ao suporte estará disponível com a integração do backend.");
  }
  return <SafeAreaView edges={["top"]} style={s.page}>
    <ScrollView contentContainerStyle={s.content}>
      <Text style={s.title}>Ajuda</Text><Text style={s.muted}>Fale com o suporte Ultra Driver</Text>
      {topics.map(({ title, Icon }) => <Pressable key={title} style={s.card} onPress={() => { setTopic(title); setMessage(""); }}>
        <View style={s.icon}><Icon size={23} color="#111"/></View><Text style={s.label}>{title}</Text>
      </Pressable>)}
    </ScrollView>
    <Modal visible={!!topic} animationType="slide" onRequestClose={() => setTopic(null)}>
      <SafeAreaView style={s.page}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={s.content}>
            <View style={s.row}><Text style={[s.title, { flex: 1 }]}>{topic}</Text><Pressable style={s.icon} onPress={() => setTopic(null)} accessibilityLabel="Fechar"><X size={20} color="#111"/></Pressable></View>
            <Text style={s.muted}>Descreva sua solicitação para o suporte.</Text>
            <TextInput style={s.input} multiline textAlignVertical="top" value={message} onChangeText={setMessage} placeholder="Escreva sua mensagem" maxLength={2000}/>
            <Pressable style={s.submit} onPress={submit}><Text style={s.label}>Enviar chamado</Text></Pressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8F8F6" }, content: { padding: 16, paddingBottom: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: "900", color: "#111" }, muted: { fontSize: 15, color: "#555" },
  card: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, backgroundColor: "#FFF", borderWidth: 1, borderColor: "#D5D5D5", borderRadius: 14 },
  icon: { width: 40, height: 40, borderRadius: 10, borderWidth: 2, borderColor: "#111", backgroundColor: "#C7F20B", alignItems: "center", justifyContent: "center" },
  label: { fontSize: 17, fontWeight: "800", color: "#111" }, row: { flexDirection: "row", alignItems: "center", gap: 8 },
  input: { minHeight: 140, borderWidth: 1, borderColor: "#BBB", borderRadius: 12, padding: 12, backgroundColor: "#FFF", color: "#111", fontSize: 16 },
  submit: { padding: 14, alignItems: "center", backgroundColor: "#C7F20B", borderWidth: 2, borderColor: "#111", borderRadius: 12 },
});
