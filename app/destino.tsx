import { useLocalSearchParams, useRouter } from "expo-router";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Check, MapPin } from "lucide-react-native";
import { useDriverStore } from "../src/store";

export default function DestinationPage() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ride = useDriverStore(s => s.rides.find(r => r.id === id));
  function back() { if (router.canGoBack()) router.back(); else router.replace("/"); }
  const { online, accepted, selectedId, select, accept, refusedIds, completedIds } = useDriverStore();
  const unavailable = !ride || refusedIds.includes(ride.id) || completedIds.includes(ride.id);
  function acceptRide() {
    if (!ride || unavailable) return;
    if (accepted) { Alert.alert("Corrida em andamento", "Finalize a corrida atual antes de aceitar outra."); return; }
    if (!online) { Alert.alert("Motorista offline", "Fique online para aceitar uma corrida."); return; }
    select(ride.id);
    void accept().then(() => router.replace("/"));
  }
  return <SafeAreaView style={s.page}>
    <View style={s.header}>
      <Pressable style={s.back} onPress={back} accessibilityLabel="Voltar"><ArrowLeft size={22} color="#111"/></Pressable>
      <Text style={s.title}>Destino da corrida</Text>
    </View>
    {ride ? <>
      <MapView style={s.map} initialRegion={{ ...ride.destinationCoordinate, latitudeDelta: 0.012, longitudeDelta: 0.012 }}>
        <Marker coordinate={ride.destinationCoordinate} title={ride.destinationAddress} pinColor="#C7F20B"/>
      </MapView>
      <View style={s.card}>
        <View style={s.row}><MapPin size={22} color="#111"/><Text style={s.label}>Endereço de destino</Text></View>
        <Text style={s.address}>{ride.destinationAddress}</Text>
        {accepted && selectedId === ride.id
          ? <Pressable style={s.button} onPress={() => router.replace("/")}><Text style={s.label}>Ver corrida em andamento</Text></Pressable>
          : <Pressable style={[s.button, unavailable && { opacity: 0.5 }]} disabled={unavailable} onPress={acceptRide}><Check size={20} color="#111"/><Text style={s.label}>{unavailable ? "Corrida indisponível" : "Aceitar corrida"}</Text></Pressable>}
      </View>
    </> : <View style={s.card}><Text style={s.label}>Destino não encontrado.</Text></View>}
  </SafeAreaView>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8F8F6" },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  back: { width: 38, height: 38, borderRadius: 10, borderWidth: 2, borderColor: "#111", backgroundColor: "#C7F20B", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 23, fontWeight: "900", color: "#111" },
  map: { flex: 1, minHeight: 180 },
  card: { padding: 16, gap: 10, backgroundColor: "#FFF" },
  row: { flexDirection: "row", alignItems: "center", gap: 7 },
  label: { fontSize: 16, fontWeight: "800", color: "#111" },
  address: { fontSize: 18, fontWeight: "700", color: "#111" },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 13, backgroundColor: "#C7F20B", borderWidth: 2, borderColor: "#111", borderRadius: 12 },
});
