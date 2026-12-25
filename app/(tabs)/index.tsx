import { AppContentFeed } from "../../src/AppContentFeed";
import { useCallback } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Image, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import MapView, { Marker } from "react-native-maps";
import Svg, { Circle } from "react-native-svg";
import { Eye, EyeOff, List, Clock3, Navigation, Coins, Wallet, TrendingUp, X, Map as MapIcon } from "lucide-react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cancelDriverTrip, ratePassenger, refreshDriver, setDriverTokenGetter, useDriverStore } from "../../src/store";
import { useAuth, useUser } from "@clerk/expo";
import { CancelSheet, RatingSheet } from "../../src/TripFeedback";
import { useAudioPlayer } from "expo-audio";
import { AppState, Vibration } from "react-native";
import { brl, numberBR, summarize, useManagement } from "../../src/management";

const green = "#C7F20B";

function rideValues(price: string, distance: string) {
  const amount = Number(price.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."));
  const km = Number(distance.replace(/[^\d,.-]/g, "").replace(",", "."));
  return { amount: Number.isFinite(amount) ? amount : 0, km: Number.isFinite(km) && km > 0 ? km : 0 };
}
export default function Home() {
  const router = useRouter();
  const { getToken, isSignedIn } = useAuth();
  const loadAppContent = useCallback(async () => {
    const token = await getToken();
    if (!token) return { data: [] };
    const base = (process.env.EXPO_PUBLIC_API_URL || "https://api-backend.ultradriver.com.br").replace(/\/$/, "");
    const response = await fetch(base + "/app/content?audience=driver", { headers: { Authorization: "Bearer " + token } });
    if (!response.ok) throw new Error("Falha ao carregar novidades.");
    return response.json();
  }, [getToken]);
  const { user } = useUser();
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [ratingId, setRatingId] = useState<string | null>(null);
  const player = useAudioPlayer(require("../../assets/audio/route-ready.wav"));
  const rides = useDriverStore(s => s.rides);
  const error = useDriverStore(s => s.error);
  const lastBip = useRef<string | null>(null);
  useEffect(() => { setDriverTokenGetter(getToken); }, [getToken]);
  const work = useManagement(s => s.work), expenses = useManagement(s => s.expenses);
  const today = summarize(work, expenses, "Hoje");
  const goal = useManagement(s => s.goal);
  const goalPercent = goal > 0 ? Math.max(0, today.profit / goal * 100) : 0;
  const vehicle = useManagement(s => s.vehicle);
  const costPerKm = vehicle.fuelPrice / vehicle.consumption + vehicle.maintenancePerKm + vehicle.fixedMonthly / vehicle.monthlyKm;
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // Match the tab bar height in (tabs)/_layout.tsx, plus a visible gap.
  const sheetBottom = 59 + Math.max(insets.bottom, 8) + 12;
  const listHeight = Math.max(80, Math.min(264, height - sheetBottom - insets.top - 90));
  const online = useDriverStore(s => s.online), setOnline = useDriverStore(s => s.setOnline);
  const show = useDriverStore(s => s.showEarnings), toggle = useDriverStore(s => s.toggleEarnings);
  const accepted = useDriverStore(s => s.accepted), accept = useDriverStore(s => s.accept), refuse = useDriverStore(s => s.refuse);
  const [all, setAll] = useState(false);
  useEffect(() => { if (!online) setAll(false); }, [online]);
  const selectedId = useDriverStore(s => s.selectedId), select = useDriverStore(s => s.select);
  const refusedIds = useDriverStore(s => s.refusedIds), completedIds = useDriverStore(s => s.completedIds);
  const finish = useDriverStore(s => s.finish);
  const available = rides.filter(r => !refusedIds.includes(r.id) && !completedIds.includes(r.id));
  const ride = available.find(r => r.id === selectedId);
  useEffect(() => {
    if (!online) return;
    const tick = () => { if (AppState.currentState === "active") void refreshDriver(); };
    tick(); const timer = setInterval(tick, 5000);
    const sub = AppState.addEventListener("change", state => { if (state === "active") tick(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, [online]);
  useEffect(() => {
    if (!online || accepted || !ride || lastBip.current === ride.id) return;
    lastBip.current = ride.id;
    Vibration.vibrate(200);
    void player.seekTo(0).then(() => player.play()).catch(() => {});
  }, [online, accepted, ride?.id, player]);
  useEffect(() => { if (error) Alert.alert("Corridas", error); }, [error]);
  const values = rideValues(ride?.price ?? "", ride?.distance ?? "");
  const estimatedCost = Math.round(costPerKm * values.km * 100) / 100;
  const estimatedProfit = Math.round((values.amount - estimatedCost) * 100) / 100;
  const responder = useMemo(() => PanResponder.create({ onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 20 && Math.abs(g.dx) > Math.abs(g.dy), onPanResponderRelease: (_, g) => { if (g.dx < -70) { void refuse(); } } }), [refuse]);
  return <View style={s.page}>
    <View style={[s.mapWrap, { flex: 1, height: undefined }]}>
      <MapView style={StyleSheet.absoluteFill} initialRegion={{ latitude: -1.4558, longitude: -48.4902, latitudeDelta: 0.045, longitudeDelta: 0.045 }} showsCompass={false} toolbarEnabled={false}>
        <Marker coordinate={{ latitude: -1.4558, longitude: -48.4902 }} title="Belém" pinColor={green}/>
        <Marker coordinate={{ latitude: -1.449, longitude: -48.486 }} title="Praça da República"/>
      </MapView>
      <View style={[s.summary, { marginTop: 20 }]}>
        <Pressable onPress={() => router.push("/conta")} accessibilityLabel="Abrir conta"><Image source={{ uri: user?.imageUrl || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160" }} style={s.avatar}/></Pressable>
        <View style={s.identity}><Text style={[s.name, { fontSize: 19 }]}>{user?.fullName || "Motorista"}</Text><View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}><Text style={[s.caption, { fontSize: 14 }]}>Ganhos hoje</Text><Pressable onPress={toggle} accessibilityLabel={show ? "Ocultar ganhos" : "Mostrar ganhos"}>{show ? <Eye size={18} color="#111"/> : <EyeOff size={18} color="#111"/>}</Pressable></View><Text style={[s.money, { fontSize: 28, lineHeight: 30 }]}>{show ? brl(today.revenue) : "••••••"}</Text><Text style={[s.profit, { fontSize: 11, color: "#648000", fontWeight: "800" }]}>Lucro {show ? brl(today.profit) : "••••••"}</Text></View>
        <Pressable accessibilityRole="switch" accessibilityState={{ checked: online }} accessibilityLabel="Disponibilidade para corridas" onPress={() => setOnline(!online)} style={[s.switch, { backgroundColor: online ? green : "#C9C9C9" }]}><View style={[s.switchThumb, online ? s.switchThumbRight : s.switchThumbLeft]}/></Pressable>
        <View style={s.stats}>
          <View style={s.stat} accessible accessibilityLabel={show ? "Meta de lucro: " + Math.round(goalPercent) + "% concluída" : "Meta de lucro oculta"}>
            <GoalRing percent={goalPercent} visible={show}/>
            <Text style={s.statLabel}>Meta</Text>
          </View>
          {[[numberBR(today.km) + " km", "Rodados"], [show ? brl(today.cost) : "•••", "Custos"], [Math.floor(today.minutes / 60) + "h " + today.minutes % 60 + "min", "Tempo"]].map(([v,l]) =>
            <View key={l} style={[s.stat, s.divider]}><Text style={s.statValue}>{v}</Text><Text style={s.statLabel}>{l}</Text></View>
          )}
        </View>
      </View>
      {isSignedIn && <View style={{ position: "absolute", bottom: 12, left: 12 }}><AppContentFeed load={loadAppContent} compact /></View>}
    </View>
    {(online || accepted) && <View style={s.requests}>
      <View style={s.headingRow}><Text style={s.heading}>{accepted ? "Corrida em andamento" : "Solicitações de corridas"}</Text>{!accepted && <Pressable style={s.listSign} onPress={() => setAll(!all)} accessibilityLabel="Abrir lista completa"><List size={22} color="#111" strokeWidth={2.5}/></Pressable>}</View>
      {!ride ? <Text style={s.detail}>Nenhuma solicitação disponível no momento.</Text> : <View style={[s.request, { minHeight: 190, padding: 12, marginTop: 8, marginBottom: 0 }]} {...responder.panHandlers}>
        {!accepted ? <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {ride.passengerAvatar ? <Image source={{ uri: ride.passengerAvatar }} style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: "#A3CD00" }}/> : null}
            <View style={s.popular}><Text style={s.popularText}>★ {ride.category}</Text></View>
            <Text style={s.passengerCaption}>{ride.passengerName}</Text>
          </View>
          <Text style={[s.reqPrice, { marginTop: 6, marginBottom: 10 }]}>{ride.price}</Text>
          <View style={s.routeMetricsRow}>
            <View style={s.compactRoute}>
              <View style={s.compactPlace}><View style={s.startDot}/><Text style={s.compactPlaceText}>{ride.origin}</Text></View>
              <View style={s.routeConnector}/>
              <View style={s.compactPlace}><View style={s.endDot}/><Text style={s.compactPlaceText}>{ride.destination}</Text></View>
            </View>
            <View style={s.compactGrid}>
              <MiniMetric icon={<Navigation size={13} color="#111"/>} label="Km" value={ride.distance}/>
              <MiniMetric icon={<Clock3 size={13} color="#111"/>} label="Tempo" value={ride.duration}/>
              <MiniMetric icon={<Coins size={13} color="#111"/>} label="Ganho/km" value={values.km ? brl(values.amount / values.km) : "—"}/>
              <MiniMetric icon={<Wallet size={13} color="#111"/>} label="Despesa" value={brl(estimatedCost)}/>
              <MiniMetric icon={<TrendingUp size={13} color="#648000"/>} label="Lucro" value={brl(estimatedProfit)} profit/>
              <Pressable style={[s.miniMetric, s.mapMetric]} accessibilityRole="button" accessibilityLabel="Abrir mapa do destino" onPress={() => router.push({ pathname: "/destino", params: { id: ride.id } })}>
                <View style={s.miniHeader}><MapIcon size={13} color="#111"/><Text style={s.miniLabel}>Mapa</Text></View>
                <Text style={s.miniValue}>Abrir</Text>
              </Pressable>
            </View>
          </View>
          <View style={[s.actions, { marginTop: 14 }]}>
            <Pressable style={s.accept} onPress={() => void accept()}><Text style={s.actionText}>Aceitar</Text></Pressable>
            <Pressable style={s.reject} onPress={() => void refuse()}><Text style={s.actionText}>Recusar</Text></Pressable>
          </View>
        </> : <View style={s.activeRide}>
          <View style={s.activeHeader}>
            <View style={s.activeBadge}><View style={s.activeDot}/><Text style={s.activeBadgeText}>Em andamento</Text></View>
            <Text style={s.activePrice}>{ride.price}</Text>
          </View>
          <View style={s.passengerRow}>
            {ride.passengerAvatar ? <Image source={{ uri: ride.passengerAvatar }} style={s.passengerAvatar}/> : <View style={s.passengerAvatar}/>}
            <View style={{ flex: 1 }}><Text style={s.passengerCaption}>Passageiro</Text><Text style={s.passengerName}>{ride.passengerName}</Text></View>
          </View>
          <View style={s.activeRoute}>
            <View style={s.compactPlace}><View style={s.startDot}/><Text style={s.compactPlaceText}>{ride.origin}</Text></View>
            <View style={s.routeConnector}/>
            <View style={s.compactPlace}><View style={s.endDot}/><Text style={s.compactPlaceText}>{ride.destinationAddress}</Text></View>
          </View>
          <View style={s.actions}>
            <Pressable style={[s.reject, { height: 46 }]} onPress={() => router.push({ pathname: "/navegacao", params: { id: ride.id } })}><Text style={s.activeButtonText}>Navegar</Text></Pressable>
            <Pressable style={[s.accept, { height: 46 }]} onPress={() => ride.status === "in_progress" ? Alert.alert("Encerrar corrida?", "Confirme ao finalizar a viagem.", [
              { text: "Voltar", style: "cancel" }, { text: "Encerrar", onPress: () => { void finish().then(ok => { if (ok) setRatingId(ride.id); }); } }
            ]) : void finish()}><Text style={s.activeButtonText}>{ride.status === "driver_found" ? "Ir ao embarque" : ride.status === "driver_en_route" ? "Iniciar corrida" : "Encerrar corrida"}</Text></Pressable>
          </View>
          <Pressable style={s.reject} onPress={() => setCancelId(ride.id)}><Text style={s.activeButtonText}>Cancelar corrida</Text></Pressable>
        </View>}
      </View>}
    </View>}
    <CancelSheet visible={!!cancelId} actor="driver" onClose={() => setCancelId(null)}
      onConfirm={async (reason, detail) => { if (cancelId) await cancelDriverTrip(cancelId, reason, detail); }}/>
    <RatingSheet visible={!!ratingId} title="Avalie o passageiro" onClose={() => setRatingId(null)}
      onRate={async n => { if (ratingId) await ratePassenger(ratingId, n); }}/>
    <Modal visible={all && online && !accepted} transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={() => setAll(false)}>
      <View style={s.modalBackdrop}>
        <Pressable style={s.modalScrim} accessibilityLabel="Fechar lista de solicitações" onPress={() => setAll(false)}/>
        <View style={[s.sheet, { bottom: sheetBottom }]}>
          <View style={s.sheetHeader}>
            <Text style={s.heading}>Todas as solicitações</Text>
            <Pressable onPress={() => setAll(false)} accessibilityLabel="Fechar lista" style={s.listSign}><X size={20} color="#111"/></Pressable>
          </View>
          <ScrollView style={{ height: listHeight, flexGrow: 0 }} contentContainerStyle={{ gap: 8 }} nestedScrollEnabled>
            {available.map(r => <View key={r.id} style={[s.listCard, selectedId === r.id && s.selectedCard]}>
              <View style={s.listCardHeader}>
                <Text style={s.listCategory}>{r.category}</Text><Text style={s.listPrice}>{r.price}</Text>
              </View>
              <Text numberOfLines={2} style={s.listRoute}>{r.origin} → {r.destination}</Text>
              <View style={s.listCardHeader}>
                <Text style={s.listDetail}>{r.distance} · {r.duration}</Text>
                <Pressable disabled={accepted} style={s.selectButton} onPress={() => { select(r.id); setAll(false); }}>
                  <Text style={s.listCategory}>{selectedId === r.id ? "Selecionada" : "Selecionar"}</Text>
                </Pressable>
              </View>
            </View>)}
            {!available.length && <Text style={s.detail}>Nenhuma solicitação disponível.</Text>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  </View>;
}
function MiniMetric({ icon, label, value, profit = false }: { icon: React.ReactNode; label: string; value: string; profit?: boolean }) {
  return <View style={[s.miniMetric, profit && s.miniProfit]} accessibilityLabel={label + ": " + value}>
    <View style={s.miniHeader}>{icon}<Text style={s.miniLabel} numberOfLines={1} adjustsFontSizeToFit>{label}</Text></View>
    <Text style={[s.miniValue, profit && { color: "#648000" }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
  </View>;
}
function GoalRing({ percent, visible }: { percent: number; visible: boolean }) {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const fraction = Math.max(0, Math.min(1, percent / 100));
  return <View style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
    <Svg width={40} height={40} viewBox="0 0 40 40">
      <Circle cx={20} cy={20} r={radius} fill="none" stroke={visible ? "#E34E45" : "#D5D5D5"} strokeWidth={6}/>
      {visible && fraction > 0 && <Circle cx={20} cy={20} r={radius} fill="none" stroke={green} strokeWidth={6}
        strokeDasharray={[circumference, circumference]} strokeDashoffset={circumference * (1 - fraction)} rotation={-90} origin="20,20"/>}
    </Svg>
    <View pointerEvents="none" style={{ position: "absolute", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: 10, fontWeight: "900", color: "#111" }}>{visible ? Math.round(percent) + "%" : "••"}</Text>
    </View>
  </View>;
}
const s = StyleSheet.create({
  activeRide: { gap: 12 },
  activeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  activeBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#EAF6B7", borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4 },
  activeDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#648000" },
  activeBadgeText: { fontSize: 13, fontWeight: "800", color: "#111" },
  activePrice: { fontSize: 22, fontWeight: "900", color: "#111" },
  passengerRow: { flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 1, borderBottomColor: "#DDD", paddingBottom: 10 },
  passengerAvatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: "#C7F20B", backgroundColor: "#DDD" },
  passengerCaption: { fontSize: 12, color: "#555" },
  passengerName: { fontSize: 19, fontWeight: "800", color: "#111" },
  activeRoute: { gap: 2 },
  activeButtonText: { fontSize: 15, fontWeight: "900", color: "#111" },
  mapMetric: { backgroundColor: "#C7F20B", borderColor: "#111", borderWidth: 1.5 },
  routeMetricsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  compactRoute: { flex: 0.8, minWidth: 0 },
  compactPlace: { flexDirection: "row", alignItems: "flex-start", gap: 5 },
  compactPlaceText: { flex: 1, fontSize: 13, fontWeight: "700", color: "#111" },
  compactGrid: { flex: 1.65, flexDirection: "row", flexWrap: "wrap", gap: 3 },
  miniMetric: { width: "31.5%", minHeight: 44, borderRadius: 7, borderWidth: 1, borderColor: "#D5D5D5", backgroundColor: "#FAFAF8", paddingHorizontal: 3, paddingVertical: 3, justifyContent: "center", gap: 2 },
  miniProfit: { backgroundColor: "#F2F8D6", borderColor: "#91AB12" },
  miniHeader: { flexDirection: "row", alignItems: "center", gap: 2 },
  miniLabel: { flexShrink: 1, fontSize: 11, fontWeight: "700", color: "#444" },
  miniValue: { fontSize: 13, fontWeight: "900", color: "#111" },
  moduleRow: { flexDirection: "row", gap: 7, marginTop: 8 },
  module: { flex: 1, minWidth: 0, borderWidth: 1, borderColor: "#D4D4D4", borderRadius: 9, padding: 7, gap: 2, backgroundColor: "#FAFAF8" },
  moduleLabel: { fontSize: 11, color: "#444", fontWeight: "600" },
  moduleValue: { fontSize: 15, color: "#111", fontWeight: "900" },
  page:{flex:1,backgroundColor:"#F8F8F6"}, mapWrap:{height:"51%",backgroundColor:"#D9E5D8"}, summary:{position:"absolute",top:7,left:9,right:9,minHeight:166,backgroundColor:"#FFF",borderRadius:16,borderWidth:1,borderColor:"#D5D5D5",padding:10,elevation:6,shadowColor:"#000",shadowOpacity:.16,shadowRadius:7,shadowOffset:{width:0,height:3},flexDirection:"row",alignItems:"flex-start"},avatar:{width:62,height:62,borderRadius:31,borderWidth:3,borderColor:green,marginRight:10},identity:{flex:1,borderLeftWidth:1,borderLeftColor:"#D6D6D6",paddingLeft:10},name:{fontSize:17,fontWeight:"800",color:"#111"},caption:{fontSize:13,color:"#111",marginTop:0},money:{fontSize:25,fontWeight:"900",lineHeight:27,color:"#111"},profit:{fontSize:10,color:"#444",fontWeight:"500"},switch:{position:"absolute",right:8,top:7,width:59,height:31,borderWidth:2.5,borderColor:"#111",borderRadius:18,justifyContent:"center",padding:2},switchThumb:{width:21,height:21,borderRadius:11,backgroundColor:"#FFF",borderWidth:1,borderColor:"#111"},switchThumbRight:{alignSelf:"flex-end"},switchThumbLeft:{alignSelf:"flex-start"},stats:{position:"absolute",left:8,right:8,bottom:7,height:55,borderTopWidth:1,borderTopColor:"#E5E5E5",flexDirection:"row",paddingTop:5},stat:{flex:1,alignItems:"center",justifyContent:"center"},divider:{borderLeftWidth:1,borderLeftColor:"#D0D0D0"},statValue:{fontWeight:"800",fontSize:14,color:"#111"},statLabel:{fontSize:11,color:"#111"},eye:{position:"absolute",top:150,left:19,width:30,height:28,backgroundColor:"#FFF",borderRadius:14,alignItems:"center",justifyContent:"center",elevation:3},requests:{flexShrink:0,paddingHorizontal:10,paddingTop:4,paddingBottom:12},headingRow:{height:39,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},heading:{fontSize:21,fontWeight:"900",color:"#111",letterSpacing:-.5},listSign:{width:34,height:31,borderRadius:8,borderWidth:2,backgroundColor:green,alignItems:"center",justifyContent:"center"},request:{borderWidth:2.5,borderColor:"#111",borderRadius:13,backgroundColor:"#FFF",padding:9,minHeight:162},popular:{alignSelf:"flex-start",backgroundColor:green,borderRadius:13,paddingHorizontal:10,paddingVertical:2,marginBottom:3},popularText:{fontSize:13,fontWeight:"800",color:"#111"},detailsRow:{flexDirection:"row",alignItems:"center"},routeInfo:{flex:1,justifyContent:"center",paddingRight:6},routeConnector:{width:2,height:7,backgroundColor:"#111",marginLeft:5},reqPrice:{fontSize:26,fontWeight:"900",color:"#111",lineHeight:31},placeLine:{flexDirection:"row",alignItems:"center",gap:9,height:22},startDot:{width:12,height:12,borderRadius:6,backgroundColor:green,borderWidth:2,borderColor:"#111"},endDot:{width:12,height:12,borderRadius:6,backgroundColor:"#FFF",borderWidth:2,borderColor:"#111"},place:{fontSize:14,fontWeight:"700",color:"#111"},tripInfo:{width:120,borderLeftWidth:1,borderColor:"#DDD",justifyContent:"center",paddingLeft:12,gap:5},tripLine:{flexDirection:"row",alignItems:"center",gap:7},detail:{fontSize:13,color:"#111",fontWeight:"500"},actions:{flexDirection:"row",gap:7,marginTop:7},accept:{flex:1,height:39,backgroundColor:green,borderRadius:10,borderWidth:2.5,borderColor:"#111",alignItems:"center",justifyContent:"center"},reject:{flex:1,height:39,backgroundColor:"#FFF",borderRadius:10,borderWidth:2.5,borderColor:"#111",alignItems:"center",justifyContent:"center"},actionText:{fontSize:17,fontWeight:"900",color:"#111"},accepted:{alignItems:"center",justifyContent:"center",flex:1,gap:8},allList:{borderWidth:2,borderColor:"#111",borderRadius:12,backgroundColor:"white",padding:9},modalBackdrop:{flex:1},modalScrim:{position:"absolute",top:0,right:0,bottom:0,left:0,backgroundColor:"rgba(0,0,0,0.38)"},
sheet:{position:"absolute",left:10,right:10,backgroundColor:"#FFF",borderRadius:20,borderWidth:1,borderColor:"#D5D5D5",padding:14},
sheetHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:8},
listCard:{minHeight:128,borderWidth:2,borderColor:"#111",borderRadius:13,paddingHorizontal:10,paddingVertical:7,gap:3},
selectedCard:{backgroundColor:"#F4F9DA"},listCardHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
listPrice:{fontSize:24,fontWeight:"900",color:"#111"},listCategory:{fontSize:16,fontWeight:"800",color:"#111"},listRoute:{fontSize:17,fontWeight:"700",color:"#111",lineHeight:20},listDetail:{fontSize:15,fontWeight:"600",color:"#333"},
selectButton:{backgroundColor:green,borderWidth:2,borderColor:"#111",borderRadius:8,paddingHorizontal:10,paddingVertical:4}});
