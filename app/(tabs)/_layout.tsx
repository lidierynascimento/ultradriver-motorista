import { DriverRegistrationGate } from "../../src/DriverRegistrationGate";
import { Redirect, Tabs } from "expo-router";
import { useAuth } from "@clerk/expo";
import { clerkKey } from "../../src/auth";
import { Home, CarFront, Settings, CircleHelp } from "lucide-react-native";
import { View, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const items = [{ name: "index", title: "Início", Icon: Home }, { name: "corridas", title: "Corridas", Icon: CarFront }, { name: "gestao", title: "Gestão", Icon: Settings }, { name: "ajuda", title: "Ajuda", Icon: CircleHelp }];
export default function TabLayout() {
  return clerkKey ? <AuthenticatedTabs/> : __DEV__ ? <DriverTabs/> : <Redirect href="/login"/>;
}
function AuthenticatedTabs() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return null;
  return isSignedIn ? <DriverRegistrationGate><DriverTabs/></DriverRegistrationGate> : <Redirect href="/login"/>;
}
function DriverTabs() {
  const inset = useSafeAreaInsets();
  return <Tabs screenOptions={{ headerShown: false, tabBarShowLabel: false, tabBarStyle: { height: 59 + Math.max(inset.bottom, 8), paddingBottom: Math.max(inset.bottom, 8), paddingTop: 10, backgroundColor: "#F5F5F3", borderTopColor: "#BDBDBD", elevation: 0 } }}>
    {items.map(({ name, title, Icon }) => <Tabs.Screen key={name} name={name} options={{ tabBarIcon: ({ focused }) => <View style={s.tab}><View style={[s.sign, focused && s.active]}><Icon size={23} color="#111" strokeWidth={2}/></View><Text style={s.label}>{title}</Text></View> }} />)}
    <Tabs.Screen name="ganhos" options={{ href: null }}/>
    <Tabs.Screen name="conta" options={{ href: null }}/>
  </Tabs>;
}
const s = StyleSheet.create({ tab: { alignItems: "center", width: 78, height: 53, justifyContent: "flex-start" }, sign: { width: 58, height: 34, borderRadius: 10, borderWidth: 1.4, borderColor: "transparent", alignItems: "center", justifyContent: "center" }, active: { backgroundColor: "#C7F20B", borderColor: "#111" }, label: { color: "#111", fontSize: 12, fontWeight: "700", marginTop: 1 } });
