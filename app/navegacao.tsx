import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Navigation } from "lucide-react-native";
import { getNavigation, useDriverStore } from "../src/store";
import { decodePolyline } from "../src/polyline";

export default function NavigationPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const ride = useDriverStore(s => s.rides.find(r => r.id === id));
  const map = useRef<MapView>(null);
  const [points, setPoints] = useState<{ latitude: number; longitude: number }[]>([]);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!ride) { setLoading(false); return; }
    let stopped = false;
    let lastRequest = 0;
    let watcher: Location.LocationSubscription | undefined;
    async function update(loc: Location.LocationObject) {
      if (stopped || Date.now() - lastRequest < 30000) return;
      lastRequest = Date.now();
      try {
        const route = await getNavigation(id, loc.coords.latitude, loc.coords.longitude);
        if (stopped) return;
        const decoded = decodePolyline(route.polyline);
        setPoints(decoded); setSummary((route.distanceMeters / 1000).toLocaleString("pt-BR") + " km · " + Math.ceil(route.durationSeconds / 60) + " min");
        setError("");
        if (decoded.length > 1) map.current?.fitToCoordinates(decoded, { edgePadding: { top: 80, bottom: 80, left: 40, right: 40 }, animated: true });
      } catch (e) { if (!stopped) setError(e instanceof Error ? e.message : "Falha na rota."); }
      finally { if (!stopped) setLoading(false); }
    }
    void (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== "granted") { setError("Permita a localização para navegar."); setLoading(false); return; }
        const sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 10000, distanceInterval: 30 }, loc => void update(loc));
        if (stopped) sub.remove(); else watcher = sub;
      } catch { if (!stopped) { setError("Localização indisponível."); setLoading(false); } }
    })();
    return () => { stopped = true; watcher?.remove(); };
  }, [id, ride?.id, ride?.status]);
  const destination = ride?.status === "in_progress" ? ride.destinationCoordinate : ride?.originCoordinate;
  const address = ride?.status === "in_progress" ? ride.destinationAddress : ride?.origin;
  return <SafeAreaView style={s.page}>
    <View style={s.header}><Pressable style={s.back} onPress={() => router.back()}><ArrowLeft color="#111" size={22}/></Pressable>
      <Text style={s.title}>Navegação</Text></View>
    {destination && <MapView ref={map} style={s.map} initialRegion={{ ...destination, latitudeDelta: .03, longitudeDelta: .03 }} showsUserLocation>
      <Marker coordinate={destination} pinColor="#9BCC00"/>
      {points.length > 1 && <Polyline coordinates={points} strokeColor="#252525" strokeWidth={5}/>}
    </MapView>}
    <View style={s.card}>
      <Text style={s.title}>{ride ? address : "Corrida indisponível"}</Text>
      {loading ? <ActivityIndicator/> : <Text style={s.text}>{error || summary}</Text>}
      {address && <Pressable style={s.button} onPress={() => void Linking.openURL("https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(address) + "&travelmode=driving")}>
        <Navigation size={20} color="#111"/><Text style={s.title}>Abrir no Google Maps</Text>
      </Pressable>}
    </View>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8F8F6" }, header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  back: { padding: 9, borderWidth: 2, borderRadius: 10, borderColor: "#111", backgroundColor: "#C7F20B" },
  title: { fontSize: 19, fontWeight: "900", color: "#111" }, map: { flex: 1 },
  card: { padding: 16, gap: 10, borderWidth: 2, borderColor: "#111", backgroundColor: "#FFF" },
  text: { fontSize: 15, color: "#333" },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#C7F20B", borderWidth: 2, borderColor: "#111", borderRadius: 10, padding: 12 },
});
