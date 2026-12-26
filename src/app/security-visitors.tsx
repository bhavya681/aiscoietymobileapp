import { useCallback, useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Check, DoorOpen, LogIn, LogOut, RefreshCw, X } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { createVisitorRequest, getSecurityFlats, getVisitorRequests, updateVisitorRequest, type SecurityFlat, type VisitorRequest } from "@/api/security";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { TextField } from "@/components/common/text-field";
import { SegmentedControl } from "@/components/common/segmented-control";
import { useAppTheme } from "@/hooks/use-app-theme";
import { getActiveMembershipRole, useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";
import { formatDateTime } from "@/utils/format";

function statusTone(status: string) {
  if (status === "approved" || status === "entry_completed" || status === "exit_completed") return "success" as const;
  if (status === "rejected") return "danger" as const;
  return "warning" as const;
}

export default function SecurityVisitorsRoute() {
  const router = useRouter();
  const { colors, spacing, radius } = useAppTheme();
  const role = getActiveMembershipRole(useAuthStore((state) => state.user));
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const isWatchman = role === "watchman";
  const [rows, setRows] = useState<VisitorRequest[]>([]);
  const [flats, setFlats] = useState<SecurityFlat[]>([]);
  const [flatId, setFlatId] = useState("");
  const [visitorName, setVisitorName] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [purpose, setPurpose] = useState("");
  const [requestType, setRequestType] = useState<"visitor" | "delivery">("visitor");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try { await refreshProfile(); setRows(await getVisitorRequests()); if (isWatchman) setFlats(await getSecurityFlats()); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setLoading(false); }
  }, [isWatchman, refreshProfile]);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);

  const submit = async () => {
    if (!flatId || !visitorName.trim() || busy) return;
    setBusy(true); setError(null); setNotice(null);
    try { await createVisitorRequest({ flatId, visitorName: visitorName.trim(), visitorPhone: phone.trim(), deliveryCompany: company.trim(), deliveryCategory: requestType, purpose: purpose.trim() }); setVisitorName(""); setPhone(""); setCompany(""); setPurpose(""); setRequestType("visitor"); setNotice(`${requestType === "delivery" ? "Delivery" : "Visitor"} approval request sent to the flat resident.`); await load(); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  };

  const act = async (id: string, action: "approve" | "reject" | "entry" | "exit") => {
    setBusy(true); setError(null);
    try { await updateVisitorRequest(id, action); setNotice(`Visitor ${action} recorded.`); await load(); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  };

  return <ScrollScreen header={<ScreenHeader showBack title="Gate & visitors" subtitle={isWatchman ? "Register visitors and confirm entry" : "Approve visitors for your flat"} eyebrow="Society security" onBack={() => router.back()} right={<Pressable onPress={() => void load()} accessibilityLabel="Refresh visitor requests"><RefreshCw size={18} color={colors.foreground} /></Pressable>} compact />} refreshing={loading} onRefresh={() => void load()}>
    <View style={{ gap: spacing.md }}>
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {notice ? <AlertBanner tone="info" message={notice} /> : null}
      {isWatchman && flats.length === 0 && !loading ? <Card><EmptyState compact icon={DoorOpen} title="No flats available for approval" description="Active flats with approved resident associations will appear here. Ask a committee member to complete the flat setup and resident approval first." /></Card> : null}
      {isWatchman && flats.length > 0 ? <SegmentedControl options={[{ key: "visitor" as const, label: "Visitor" }, { key: "delivery" as const, label: "Delivery" }]} value={requestType} onChange={setRequestType} /> : null}
      {isWatchman && flats.length > 0 ? <Card style={{ gap: spacing.sm }}><View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}><DoorOpen size={18} color={colors.primary} /><View style={{ flex: 1 }}><AppText variant="heading" weight="700">Log visitor at gate</AppText><AppText variant="caption" color={colors.mutedForeground}>Resident approval is required before entry.</AppText></View></View><TextField label="Flat" value={flats.find((flat) => flat._id === flatId) ? `${flats.find((flat) => flat._id === flatId)?.building} · ${flats.find((flat) => flat._id === flatId)?.wing} · ${flats.find((flat) => flat._id === flatId)?.number}` : ""} onChangeText={() => undefined} placeholder="Select a flat below" editable={false} /><View style={{ gap: 6 }}>{flats.slice(0, 24).map((flat) => <Pressable key={flat._id} onPress={() => setFlatId(flat._id)} style={[styles.flat, { borderColor: flatId === flat._id ? colors.primary : colors.border, backgroundColor: flatId === flat._id ? colors.primarySoft : colors.card, borderRadius: radius.md }]}><AppText variant="caption" weight="600" style={{ flex: 1 }}>{flat.building} · {flat.wing} · {flat.number}</AppText>{flatId === flat._id ? <Check size={15} color={colors.primary} /> : null}</Pressable>)}</View><TextField label="Visitor name" value={visitorName} onChangeText={setVisitorName} /><TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" /><TextField label="Delivery company" value={company} onChangeText={setCompany} placeholder="Optional" /><TextField label="Purpose" value={purpose} onChangeText={setPurpose} placeholder="Optional" /><Button label="Send approval request" icon={DoorOpen} loading={busy} disabled={!flatId || !visitorName.trim()} onPress={() => void submit()} /></Card> : null}
      <Card><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><AppText variant="heading" weight="700">Requests</AppText><Badge label={`${rows.length}`} tone="info" /></View><View style={{ marginTop: spacing.md, gap: spacing.sm }}>{rows.length === 0 && !loading ? <EmptyState compact icon={DoorOpen} title="No visitor requests" description="New requests will appear here." /> : rows.map((row) => <View key={row._id} style={[styles.request, { borderColor: colors.border, borderRadius: radius.md }]}><View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="700">{row.visitorName}</AppText><AppText variant="caption" color={colors.mutedForeground}>{row.deliveryCompany || row.deliveryCategory || "Visitor"} · {formatDateTime(row.requestedAt)}</AppText></View><Badge label={row.status.replaceAll("_", " ")} tone={statusTone(row.status)} /></View>{row.status === "awaiting_resident" && !isWatchman ? <View style={styles.actions}><Button label="Approve" icon={Check} size="sm" fullWidth={false} loading={busy} onPress={() => void act(row._id, "approve")} /><Button label="Reject" icon={X} variant="destructive" size="sm" fullWidth={false} loading={busy} onPress={() => void act(row._id, "reject")} /></View> : isWatchman && row.status === "approved" ? <Button label="Confirm entry" icon={LogIn} size="sm" loading={busy} onPress={() => void act(row._id, "entry")} /> : isWatchman && row.status === "entry_completed" ? <Button label="Record exit" icon={LogOut} variant="secondary" size="sm" loading={busy} onPress={() => void act(row._id, "exit")} /> : null}</View>)}</View></Card>
    </View>
  </ScrollScreen>;
}

const styles = StyleSheet.create({ flat: { flexDirection: "row", alignItems: "center", borderWidth: StyleSheet.hairlineWidth, padding: 10 }, request: { padding: 12, borderWidth: StyleSheet.hairlineWidth, gap: 10 }, actions: { flexDirection: "row", gap: 8 } });
