import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CarFront, ChartNoAxesColumnIncreasing, CircleDollarSign, ClipboardList, Fuel, Gauge, Plus, ReceiptText, Target, Trash2, Wallet, X } from "lucide-react-native";
import { brl, dateKey, expenseCategories, ExpenseCategory, inPeriod, numberBR, Period, summarize, useManagement, Vehicle } from "../../src/management";

const lime = "#C7F20B";
const periods: Period[] = ["Hoje", "7 dias", "Mês"];
type Sheet = "expense" | "expenses" | "goal" | "vehicle" | "report" | null;
const parseMoney = (v: string) => Number(v.trim().replace(",", "."));
const vehicleFields: { key: keyof Vehicle; label: string }[] = [
  { key: "consumption", label: "Consumo (km/l)" }, { key: "fuelPrice", label: "Preço do litro (R$)" },
  { key: "maintenancePerKm", label: "Manutenção por km (R$)" }, { key: "fixedMonthly", label: "Custos fixos mensais (R$)" },
  { key: "monthlyKm", label: "Quilometragem mensal prevista" },
];

export default function Gestao() {
  const router = useRouter();
  const { work, expenses, goal, vehicle, addExpense, removeExpense, setGoal, setVehicle } = useManagement();
  const { shiftStartedAt, shiftAccumulatedMs, shiftStatus, startShift, pauseShift, finishShift } = useManagement();
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (shiftStatus !== "running") return;
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [shiftStatus]);
  const shiftSeconds = Math.floor((shiftAccumulatedMs + (shiftStartedAt === null ? 0 : Math.max(0, clock - shiftStartedAt))) / 1000);
  const shiftTime = [Math.floor(shiftSeconds / 3600), Math.floor(shiftSeconds / 60) % 60, shiftSeconds % 60].map(n => String(n).padStart(2, "0")).join(":");
  const [period, setPeriod] = useState<Period>("Hoje");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [category, setCategory] = useState<ExpenseCategory>("Combustível");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [goalInput, setGoalInput] = useState("");
  const [vehicleInput, setVehicleInput] = useState<Record<keyof Vehicle, string>>({ consumption: "", fuelPrice: "", maintenancePerKm: "", fixedMonthly: "", monthlyKm: "" });
  const [error, setError] = useState("");
  const summary = summarize(work, expenses, period);
  const today = summarize(work, expenses, "Hoje");
  const progress = Math.max(0, Math.min(1, today.profit / goal));
  const costKm = vehicle.fuelPrice / vehicle.consumption + vehicle.maintenancePerKm + vehicle.fixedMonthly / vehicle.monthlyKm;
  const recent = [...expenses].filter(e => inPeriod(e.date, period)).sort((a, b) => b.date.localeCompare(a.date));
  const chartDays = [...work].sort((a, b) => a.date.localeCompare(b.date)).slice(-7);
  const maxRevenue = Math.max(1, ...chartDays.map(d => d.revenue));

  function open(next: Sheet) {
    setError("");
    if (next === "expense") { setAmount(""); setDescription(""); setCategory("Combustível"); }
    if (next === "goal") setGoalInput(String(goal).replace(".", ","));
    if (next === "vehicle") setVehicleInput(Object.fromEntries(vehicleFields.map(f => [f.key, String(vehicle[f.key]).replace(".", ",")])) as Record<keyof Vehicle, string>);
    setSheet(next);
  }
  function save() {
    if (sheet === "expense") {
      const n = parseMoney(amount);
      if (!Number.isFinite(n) || n <= 0) { setError("Informe um valor maior que zero."); return; }
      addExpense({ category, amount: n, description: description.trim() || category });
      setSheet("expenses");
    } else if (sheet === "goal") {
      const n = parseMoney(goalInput);
      if (!Number.isFinite(n) || n <= 0) { setError("Informe uma meta maior que zero."); return; }
      setGoal(n); setSheet(null);
    } else if (sheet === "vehicle") {
      const next = Object.fromEntries(vehicleFields.map(f => [f.key, parseMoney(vehicleInput[f.key])])) as Vehicle;
      if (vehicleFields.some(f => !vehicleInput[f.key].trim() || !Number.isFinite(next[f.key]) || next[f.key] < 0) || next.consumption <= 0 || next.monthlyKm <= 0) {
        setError("Confira os valores. Consumo e quilometragem devem ser maiores que zero."); return;
      }
      setVehicle(next); setSheet(null);
    }
    setError("");
  }
  async function shareReport() {
    try {
      await Share.share({ message: `Ultra Driver · Relatório ${period}\nGanhos: ${brl(summary.revenue)}\nCustos: ${brl(summary.cost)}\nLucro: ${brl(summary.profit)}\nDistância: ${numberBR(summary.km)} km\nCorridas: ${summary.rides}\nGanho/km: ${brl(summary.perKm)}\nGanho/h: ${brl(summary.perHour)}` });
    } catch { Alert.alert("Não foi possível compartilhar o relatório."); }
  }
  const titles: Record<Exclude<Sheet, null>, string> = { expense: "Nova despesa", expenses: "Despesas", goal: "Meta diária", vehicle: "Custos do veículo", report: "Relatório financeiro" };
  return <SafeAreaView edges={["top"]} style={s.page}>
    <ScrollView contentContainerStyle={s.content}>
      <Text style={s.title}>Gestão</Text>
      <Text style={s.subtitle}>Controle financeiro do motorista</Text>
      <View style={s.card}>
        <Text style={s.section}>Jornada do dia</Text>
        <Text style={s.muted}>{{ idle: "Não iniciada", running: "Em andamento", paused: "Pausada", finished: "Encerrada" }[shiftStatus]}</Text>
        <Text style={s.muted}>Tempo da sessão</Text>
        <Text style={s.big}>{shiftTime}</Text>
        <View style={s.metrics}>
          <Metric label="Rodados" value={numberBR(today.km) + " km"}/>
          <Metric label="Corridas" value={String(today.rides)}/>
        </View>
        <View style={s.metrics}>
          <Metric label="Ganhos do dia" value={brl(today.revenue)}/>
          <Metric label="Tempo online registrado" value={Math.floor(today.minutes / 60) + "h " + today.minutes % 60 + "min"}/>
        </View>
        <View style={s.metrics}>
          <Pressable style={[s.primary, { flex: 1 }]} onPress={() => {
            setClock(Date.now());
            if (shiftStatus === "running") pauseShift(); else startShift();
          }}><Text style={s.bold}>{shiftStatus === "running" ? "Pausar" : shiftStatus === "paused" ? "Retomar" : "Iniciar jornada"}</Text></Pressable>
          {(shiftStatus === "running" || shiftStatus === "paused") && <Pressable style={[s.closeShift, { flex: 1 }]} onPress={finishShift}><Text style={s.bold}>Encerrar</Text></Pressable>}
        </View>
      </View>
      <View style={s.periods}>{periods.map(p => <Pressable key={p} onPress={() => setPeriod(p)} style={[s.period, period === p && s.active]}><Text style={s.bold}>{p}</Text></Pressable>)}</View>
      <View style={s.hero}>
        <View style={s.row}><Wallet size={21} color="#111"/><Text style={s.label}>Lucro estimado · {period}</Text></View>
        <Text style={[s.heroValue, s.profitText]}>{brl(summary.profit)}</Text>
        <View style={s.metrics}>
          <Metric label="Ganhos" value={brl(summary.revenue)}/>
          <Metric label="Custos" value={brl(summary.cost)}/>
        </View>
      </View>
      <View style={s.metrics}>
        <Metric label="Ganho/km" value={brl(summary.perKm)}/>
        <Metric label="Ganho/hora" value={brl(summary.perHour)}/>
      </View>
      <View style={s.metrics}>
        <Metric label="Rodados" value={`${numberBR(summary.km)} km`}/>
        <Metric label="Corridas" value={String(summary.rides)}/>
      </View>
      <View style={s.card}>
        <View style={s.row}><Target size={21} color="#111"/><Text style={s.section}>Meta de lucro de hoje</Text><Pressable onPress={() => open("goal")} style={s.link}><Text style={s.bold}>Editar</Text></Pressable></View>
        <Text style={s.bold}>{brl(today.profit)} de {brl(goal)}</Text>
        <View style={s.track}><View style={[s.fill, { width: `${progress * 100}%` }]}/></View>
        <Text style={s.muted}>{Math.round(today.profit / goal * 100)}% da meta · Faltam {brl(Math.max(0, goal - today.profit))}</Text>
      </View>
      <Text style={s.section}>Ferramentas</Text>
      <View style={s.tools}>
        <Tool icon={<Wallet size={23} color="#111"/>} title="Ver ganhos" onPress={() => router.push("/ganhos")}/>
        <Tool icon={<Plus size={23} color="#111"/>} title="Lançar despesa" onPress={() => open("expense")}/>
        <Tool icon={<ReceiptText size={23} color="#111"/>} title="Ver despesas" onPress={() => open("expenses")}/>
        <Tool icon={<CarFront size={23} color="#111"/>} title="Veículo" onPress={() => open("vehicle")}/>
        <Tool icon={<ClipboardList size={23} color="#111"/>} title="Relatórios" onPress={() => open("report")}/>
      </View>
      <View style={s.card}>
        <View style={s.row}><Fuel size={20} color="#111"/><Text style={s.section}>Custo estimado do veículo</Text></View>
        <Text style={s.big}>{brl(costKm)}/km</Text>
        <Text style={s.muted}>Combustível, manutenção e custos fixos rateados.</Text>
        <Pressable onPress={() => open("vehicle")} style={s.link}><Text style={s.bold}>Configurar veículo</Text></Pressable>
      </View>
      <View style={s.card}>
        <View style={s.row}><ChartNoAxesColumnIncreasing size={21} color="#111"/><Text style={s.section}>Ganhos nos últimos 7 dias</Text></View>
        <View style={s.chart}>{chartDays.map(d => <View key={d.date} style={s.barCol}>
          <View style={[s.bar, { height: Math.max(4, d.revenue / maxRevenue * 82) }]}/>
          <Text style={s.barLabel}>{d.date.slice(8)}/{d.date.slice(5, 7)}</Text>
        </View>)}</View>
      </View>
    </ScrollView>
    <Modal visible={sheet !== null} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
      <KeyboardAvoidingView style={s.backdrop} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setSheet(null)} accessibilityLabel="Fechar janela"/>
        <SafeAreaView edges={["bottom"]} style={s.sheet}>
          <View style={s.sheetHeader}><Text style={s.section}>{sheet ? titles[sheet] : ""}</Text><Pressable onPress={() => setSheet(null)} style={s.close}><X size={20} color="#111"/></Pressable></View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.form}>
            {sheet === "expense" && <>
              <Text style={s.label}>Categoria</Text>
              <View style={s.chips}>{expenseCategories.map(c => <Pressable key={c} style={[s.chip, category === c && s.active]} onPress={() => setCategory(c)}><Text style={s.bold}>{c}</Text></Pressable>)}</View>
              <Field label="Valor (R$)" value={amount} onChange={setAmount} numeric/>
              <Field label="Descrição" value={description} onChange={setDescription}/>
            </>}
            {sheet === "goal" && <Field label="Meta de lucro por dia (R$)" value={goalInput} onChange={setGoalInput} numeric/>}
            {sheet === "vehicle" && vehicleFields.map(f => <Field key={f.key} label={f.label} value={vehicleInput[f.key]} onChange={v => setVehicleInput(old => ({ ...old, [f.key]: v }))} numeric/>)}
            {sheet === "expenses" && <>
              <Text style={s.muted}>Período · {period}</Text>
              {recent.map(e => <View key={e.id} style={s.expenseRow}><View style={{ flex: 1 }}><Text style={s.bold}>{e.category} · {brl(e.amount)}</Text><Text style={s.muted}>{e.description} · {e.date.split("-").reverse().join("/")}</Text></View>
                <Pressable accessibilityLabel="Excluir despesa" onPress={() => Alert.alert("Excluir despesa?", e.description, [{ text: "Cancelar", style: "cancel" }, { text: "Excluir", style: "destructive", onPress: () => removeExpense(e.id) }])}><Trash2 size={20} color="#111"/></Pressable>
              </View>)}
              {!recent.length && <Text style={s.muted}>Nenhuma despesa neste período.</Text>}
              <Pressable style={s.primary} onPress={() => open("expense")}><Text style={s.bold}>Adicionar despesa</Text></Pressable>
            </>}
            {sheet === "report" && <>
              <View style={s.periods}>{periods.map(p => <Pressable key={p} onPress={() => setPeriod(p)} style={[s.period, period === p && s.active]}><Text style={s.bold}>{p}</Text></Pressable>)}</View>
              {[["Ganhos", brl(summary.revenue)], ["Custos", brl(summary.cost)], ["Lucro", brl(summary.profit)], ["Lucro/km", brl(summary.profitKm)], ["Tempo online", `${Math.floor(summary.minutes / 60)}h ${summary.minutes % 60}min`]].map(([k, v]) => <View key={k} style={s.expenseRow}><Text style={s.label}>{k}</Text><Text style={s.bold}>{v}</Text></View>)}
              <Pressable style={s.primary} onPress={shareReport}><Text style={s.bold}>Compartilhar relatório</Text></Pressable>
            </>}
            {!!error && <Text style={s.error}>{error}</Text>}
            {(sheet === "expense" || sheet === "goal" || sheet === "vehicle") && <Pressable style={s.primary} onPress={save}><Text style={s.bold}>Salvar</Text></Pressable>}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  </SafeAreaView>;
}
function Metric({ label, value }: { label: string; value: string }) {
  return <View style={s.metric}><Text style={s.label}>{label}</Text><Text style={s.metricValue}>{value}</Text></View>;
}
function Tool({ icon, title, onPress }: { icon: React.ReactNode; title: string; onPress: () => void }) {
  return <Pressable style={s.tool} onPress={onPress}><View style={s.toolIcon}>{icon}</View><Text style={s.bold}>{title}</Text></Pressable>;
}
function Field({ label, value, onChange, numeric }: { label: string; value: string; onChange: (v: string) => void; numeric?: boolean }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput value={value} onChangeText={onChange} keyboardType={numeric ? "decimal-pad" : "default"} style={s.input}/></View>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F8F8F6" }, content: { padding: 16, paddingBottom: 24, gap: 12 },
  title: { fontSize: 28, fontWeight: "900", color: "#111" }, subtitle: { fontSize: 14, color: "#555", marginTop: -9 },
  periods: { flexDirection: "row", gap: 8 }, period: { flex: 1, padding: 9, borderRadius: 10, borderWidth: 1, borderColor: "#CCC", alignItems: "center", backgroundColor: "#FFF" }, active: { backgroundColor: lime, borderColor: "#111", borderWidth: 2 },
  hero: { backgroundColor: "#FFF", borderColor: "#111", borderWidth: 2, borderRadius: 16, padding: 16, gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 }, heroValue: { fontSize: 34, fontWeight: "900", color: "#111" },
  metrics: { flexDirection: "row", gap: 10 }, metric: { flex: 1, backgroundColor: "#FFF", borderWidth: 1, borderColor: "#D5D5D5", borderRadius: 13, padding: 11, gap: 3 },
  metricValue: { fontSize: 20, fontWeight: "900", color: "#111" }, label: { fontSize: 14, color: "#444" }, bold: { fontSize: 15, fontWeight: "800", color: "#111" },
  card: { backgroundColor: "#FFF", borderRadius: 15, borderWidth: 1, borderColor: "#D5D5D5", padding: 14, gap: 8 },
  section: { fontSize: 19, fontWeight: "900", color: "#111", flexShrink: 1 }, link: { alignSelf: "flex-start", paddingVertical: 4 },
  track: { height: 12, backgroundColor: "#E5E5E5", borderRadius: 8, overflow: "hidden" }, fill: { height: "100%", backgroundColor: lime, borderRadius: 8 },
  muted: { fontSize: 13, color: "#555" }, tools: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  tool: { width: "48%", backgroundColor: "#FFF", borderWidth: 1, borderColor: "#D5D5D5", borderRadius: 13, padding: 12, gap: 8 },
  toolIcon: { backgroundColor: lime, borderWidth: 2, borderColor: "#111", width: 38, height: 38, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  big: { fontSize: 26, fontWeight: "900", color: "#111" }, chart: { flexDirection: "row", alignItems: "flex-end", height: 112, gap: 5 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 4 }, bar: { width: "72%", backgroundColor: lime, borderWidth: 1, borderColor: "#111", borderRadius: 4 }, barLabel: { fontSize: 10, color: "#555" },
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,.4)" }, sheet: { backgroundColor: "#FFF", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: "85%" },
  sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }, close: { width: 34, height: 34, borderRadius: 9, borderWidth: 2, borderColor: "#111", backgroundColor: lime, alignItems: "center", justifyContent: "center" },
  form: { gap: 12, paddingBottom: 10 }, field: { gap: 5 }, input: { borderWidth: 1, borderColor: "#BBB", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: "#111" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 }, chip: { padding: 8, borderRadius: 9, borderWidth: 1, borderColor: "#CCC" },
  primary: { backgroundColor: lime, borderWidth: 2, borderColor: "#111", borderRadius: 11, padding: 12, alignItems: "center" },
  expenseRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, borderBottomWidth: 1, borderColor: "#DDD", paddingVertical: 8 },
  profitText: { color: "#648000", fontWeight: "900" },
  closeShift: { borderWidth: 2, borderColor: "#111", borderRadius: 11, padding: 12, alignItems: "center", justifyContent: "center" },
  error: { color: "#A22020", fontSize: 14 },
});
