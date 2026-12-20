import { useLocalSearchParams, useRouter } from "expo-router";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, ReceiptText, Share2 } from "lucide-react-native";
import { brl, numberBR } from "../../src/management";
import { receiptTotals, rideReceipts, RideReceipt } from "../../src/receipts";

const date = (v: string) => v.split("-").reverse().join("/");
export default function ReceiptPage() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const selected = rideReceipts.find(r => r.id === id);
  function back() {
    if (router.canGoBack()) router.back(); else router.replace("/corridas");
  }
  async function share(r: RideReceipt) {
    const t = receiptTotals(r);
    try {
      await Share.share({ message: [
        "Ultra Driver · Recibo demonstrativo " + r.id, date(r.date) + " " + r.time,
        "Cliente: " + r.customer, r.origin + " → " + r.destination,
        numberBR(r.km) + " km · " + r.minutes + " min", "Tarifa: " + brl(r.fare),
        "Desconto: " + brl(r.discount), "Pago: " + brl(t.paid), "Taxa: " + brl(r.fee),
        "Custos: " + brl(r.cost), "CBS: " + brl(r.cbs), "ISS: " + brl(r.iss),
        "Líquido estimado: " + brl(t.net), "Sem validade fiscal."
      ].join("\n") });
    } catch { Alert.alert("Não foi possível compartilhar o recibo."); }
  }
  return <SafeAreaView style={s.receiptPage}>
    <View style={s.header}>
      <Pressable style={s.close} onPress={back} accessibilityLabel="Voltar"><ArrowLeft size={21} color="#111"/></Pressable>
      <Text style={[s.title, { flex: 1 }]}>Recibo da corrida</Text>
    </View>
    <ScrollView contentContainerStyle={s.content}>
      {selected ? <>
        <Receipt r={selected}/>
        <Pressable style={s.share} onPress={() => share(selected)}><Share2 size={18} color="#111"/><Text style={s.place}>Compartilhar recibo</Text></Pressable>
      </> : <Text style={s.place}>Recibo não encontrado.</Text>}
    </ScrollView>
  </SafeAreaView>;
}
function Receipt({ r }: { r: RideReceipt }) {
  const t = receiptTotals(r);
  const lines = [
    ["Tarifa da corrida", brl(r.fare)], ["Desconto", "− " + brl(r.discount)], ["Pago pelo cliente", brl(t.paid)],
    ["Taxa da plataforma", "− " + brl(r.fee)], ["Custos operacionais", "− " + brl(r.cost)],
    ["CBS demonstrativa", "− " + brl(r.cbs)], ["ISS demonstrativo", "− " + brl(r.iss)],
  ];
  return <View style={s.paper}>
    <View style={s.center}><ReceiptText size={25} color="#111"/><Text style={s.title}>ULTRA DRIVER</Text><Text style={s.muted}>Comprovante de viagem</Text></View>
    <View style={s.rule}/>
    <Text style={s.muted}>Recibo {r.id} · {date(r.date)} {r.time}</Text>
    <Text style={s.place}>Cliente · {r.customer}</Text>
    <Text style={s.muted}>Origem</Text><Text style={s.place}>{r.origin}</Text>
    <Text style={s.muted}>Destino</Text><Text style={s.place}>{r.destination}</Text>
    <Text style={s.muted}>{numberBR(r.km)} km · {r.minutes} min · {r.payment}</Text>
    <View style={s.rule}/>
    {lines.map(([label, value]) => <View key={label} style={s.row}><Text style={s.muted}>{label}</Text><Text style={s.place}>{value}</Text></View>)}
    <View style={s.rule}/>
    <View style={s.row}><Text style={s.place}>Líquido estimado</Text><Text style={[s.price, { color: "#648000", fontWeight: "900" }]}>{brl(t.net)}</Text></View>
    <Text style={s.note}>Documento demonstrativo sem validade fiscal.</Text>
  </View>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8F8F6" }, content: { padding: 16, paddingBottom: 24, gap: 10 },
  title: { fontSize: 26, fontWeight: "900", color: "#111" }, muted: { fontSize: 14, color: "#555" },
  card: { backgroundColor: "#FFF", borderWidth: 1.5, borderColor: "#111", borderRadius: 14, padding: 12, gap: 7 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  line: { flexDirection: "row", alignItems: "center", gap: 7 }, dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#C7F20B", borderWidth: 2, borderColor: "#111" },
  place: { fontSize: 16, fontWeight: "700", color: "#111", flexShrink: 1 }, price: { fontSize: 21, fontWeight: "900", color: "#111" },
  receiptPage: { flex: 1, backgroundColor: "#C7F20B" }, header: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16 },
  close: { width: 36, height: 36, borderWidth: 2, borderColor: "#111", borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#FFF" },
  paper: { backgroundColor: "#FFF", padding: 18, borderRadius: 12, borderWidth: 1.5, borderColor: "#111", gap: 6 },
  center: { alignItems: "center", gap: 3 }, rule: { borderTopWidth: 1, borderColor: "#777", borderStyle: "dashed", marginVertical: 7 },
  note: { fontSize: 12, color: "#666", textAlign: "center", marginTop: 10 },
  share: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 2, borderColor: "#111", borderRadius: 12, padding: 12 },
});
