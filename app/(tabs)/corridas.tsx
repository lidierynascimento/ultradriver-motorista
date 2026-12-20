import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight, Clock3, MapPin, Navigation } from "lucide-react-native";
import { numberBR, brl } from "../../src/management";
import { receiptTotals, rideReceipts } from "../../src/receipts";

const date = (v: string) => v.split("-").reverse().join("/");
export default function Corridas() {
  const router = useRouter();
  return <SafeAreaView edges={["top"]} style={s.page}>
    <ScrollView contentContainerStyle={s.content}>
      <Text style={s.title}>Corridas</Text><Text style={s.muted}>Histórico de viagens</Text>
      {rideReceipts.map(r => <Pressable key={r.id} style={s.card} onPress={() => router.push({ pathname: "/recibo/[id]", params: { id: r.id } })}>
        <View style={s.row}><Text style={s.muted}>{date(r.date)} · {r.time}</Text><Text style={s.price}>{brl(receiptTotals(r).paid)}</Text></View>
        <View style={s.row}><View style={{ flex: 1, gap: 4 }}>
          <View style={s.line}><View style={s.dot}/><Text style={s.place}>{r.origin}</Text></View>
          <View style={s.line}><MapPin size={16} color="#111"/><Text style={s.place}>{r.destination}</Text></View>
        </View><ChevronRight size={21} color="#111"/></View>
        <View style={s.line}><Navigation size={16} color="#111"/><Text style={s.muted}>{numberBR(r.km)} km</Text><Clock3 size={16} color="#111"/><Text style={s.muted}>{r.minutes} min</Text></View>
      </Pressable>)}
    </ScrollView>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8F8F6" }, content: { padding: 16, paddingBottom: 24, gap: 10 },
  title: { fontSize: 26, fontWeight: "900", color: "#111" }, muted: { fontSize: 14, color: "#555" },
  card: { backgroundColor: "#FFF", borderWidth: 1.5, borderColor: "#111", borderRadius: 14, padding: 12, gap: 7 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  line: { flexDirection: "row", alignItems: "center", gap: 7 }, dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#C7F20B", borderWidth: 2, borderColor: "#111" },
  place: { fontSize: 16, fontWeight: "700", color: "#111", flexShrink: 1 }, price: { fontSize: 21, fontWeight: "900", color: "#111" },
  receiptPage: { flex: 1, backgroundColor: "#C7F20B" }, header: { flexDirection: "row", alignItems: "center", gap: 8, padding: 16 },
  close: { marginLeft: "auto", width: 36, height: 36, borderWidth: 2, borderColor: "#111", borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "#FFF" },
  paper: { backgroundColor: "#FFF", padding: 18, borderRadius: 12, borderWidth: 1.5, borderColor: "#111", gap: 6 },
  center: { alignItems: "center", gap: 3 }, rule: { borderTopWidth: 1, borderColor: "#777", borderStyle: "dashed", marginVertical: 7 },
  note: { fontSize: 12, color: "#666", textAlign: "center", marginTop: 10 },
  share: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 2, borderColor: "#111", borderRadius: 12, padding: 12 },
});
