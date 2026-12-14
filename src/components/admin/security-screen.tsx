import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, MapPin, Plus, RefreshCw, ShieldCheck, UserRound } from "lucide-react-native";

import { getUsers } from "@/api/admin";
import { assignWatchman, createPatrolCheckpoint, getPatrolCheckpoints, getWatchmanAssignments, getWatchmanLive, updatePatrolCheckpoint, updateWatchmanAssignment, type PatrolCheckpoint, type WatchmanAssignment, type WatchmanLive } from "@/api/security";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { ListSkeleton } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";

type SecurityTab = "watchmen" | "live" | "checkpoints";

export function SecurityScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [tab, setTab] = useState<SecurityTab>("watchmen");
  const [assignments, setAssignments] = useState<WatchmanAssignment[]>([]);
  const [members, setMembers] = useState<{ _id: string; name: string; email: string; role: string }[]>([]);
  const [live, setLive] = useState<WatchmanLive[]>([]);
  const [checkpoints, setCheckpoints] = useState<PatrolCheckpoint[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [shiftName, setShiftName] = useState("");
  const [area, setArea] = useState("");
  const [checkpointName, setCheckpointName] = useState("");
  const [checkpointArea, setCheckpointArea] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const residents = useMemo(() => members.filter((member) => member.role === "resident"), [members]);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [assigned, memberData, liveRows, checkpointRows] = await Promise.all([getWatchmanAssignments(), getUsers(), getWatchmanLive(), getPatrolCheckpoints()]);
      setAssignments(assigned); setMembers(memberData.members); setLive(liveRows); setCheckpoints(checkpointRows);
    } catch (caught) { setError(errorMessage(caught)); }
    finally { setLoading(false); }
  };

  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, []);

  const assign = async () => {
    if (!selectedUser || busy) return;
    setBusy(true); setError(null); setNotice(null);
    try { await assignWatchman({ userId: selectedUser, employeeId: employeeId.trim(), shiftName: shiftName.trim(), patrolArea: area.trim() }); setNotice("Watchman access enabled."); setSelectedUser(""); setEmployeeId(""); setShiftName(""); setArea(""); await load(); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  };

  const toggleAssignment = async (row: WatchmanAssignment) => {
    setBusy(true); setError(null);
    try { await updateWatchmanAssignment(row._id, { active: !row.active, reason: row.active ? "Deactivated from mobile" : "Reactivated from mobile" }); setNotice(row.active ? "Watchman deactivated." : "Watchman reactivated."); await load(); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  };

  const addCheckpoint = async () => {
    if (!checkpointName.trim() || busy) return;
    setBusy(true); setError(null); setNotice(null);
    try { const result = await createPatrolCheckpoint({ name: checkpointName.trim(), area: checkpointArea.trim() }); setCheckpointName(""); setCheckpointArea(""); setNotice(result.token ? `Checkpoint created. Save its QR token: ${result.token}` : "Checkpoint created."); await load(); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setBusy(false); }
  };

  return <ScrollScreen header={<ScreenHeader title="Security & Watchmen" subtitle="Assignments, live duty and patrols" eyebrow="Society administration" showBack onBack={onBack} compact />} refreshing={loading} onRefresh={() => void load()}><View style={{ gap: spacing.md }}><View style={styles.tabs}>{(["watchmen", "live", "checkpoints"] as SecurityTab[]).map((key) => <Pressable key={key} onPress={() => setTab(key)} style={[styles.tab, { backgroundColor: tab === key ? colors.primarySoft : colors.card, borderColor: tab === key ? colors.primary : colors.border, borderRadius: radius.pill }]}><AppText variant="caption" weight="700" color={tab === key ? colors.primary : colors.mutedForeground}>{key === "watchmen" ? "Watchmen" : key === "live" ? "Live status" : "Checkpoints"}</AppText></Pressable>)}</View>{error ? <ErrorState message={error} onRetry={() => void load()} /> : null}{notice ? <Card tone="primary" style={{ padding: spacing.md }}><AppText variant="caption" color={colors.primary}>{notice}</AppText></Card> : null}{loading ? <ListSkeleton rows={5} /> : tab === "watchmen" ? <WatchmenTab assignments={assignments} residents={residents} selectedUser={selectedUser} setSelectedUser={setSelectedUser} employeeId={employeeId} setEmployeeId={setEmployeeId} shiftName={shiftName} setShiftName={setShiftName} area={area} setArea={setArea} busy={busy} onAssign={() => void assign()} onToggle={(row) => void toggleAssignment(row)} /> : tab === "live" ? <LiveTab rows={live} onRefresh={() => void load()} /> : <CheckpointTab rows={checkpoints} name={checkpointName} setName={setCheckpointName} area={checkpointArea} setArea={setCheckpointArea} busy={busy} onAdd={() => void addCheckpoint()} onToggle={async (row) => { setBusy(true); try { await updatePatrolCheckpoint(row._id, { active: !row.active }); await load(); } catch (caught) { setError(errorMessage(caught)); } finally { setBusy(false); } }} />}</View></ScrollScreen>;
}

function WatchmenTab(props: { assignments: WatchmanAssignment[]; residents: { _id: string; name: string; email: string }[]; selectedUser: string; setSelectedUser: (value: string) => void; employeeId: string; setEmployeeId: (value: string) => void; shiftName: string; setShiftName: (value: string) => void; area: string; setArea: (value: string) => void; busy: boolean; onAssign: () => void; onToggle: (row: WatchmanAssignment) => void }) {
  const { colors, spacing, radius } = useAppTheme();
  return <View style={{ gap: spacing.md }}><Card><View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}><ShieldCheck size={18} color={colors.primary} /><View style={{ flex: 1 }}><AppText variant="heading" weight="700">Assigned Watchmen</AppText><AppText variant="caption" color={colors.mutedForeground}>Only active assignments can start duty.</AppText></View></View><View style={{ marginTop: spacing.md, gap: spacing.sm }}>{props.assignments.length === 0 ? <EmptyState compact title="No Watchmen assigned" description="Assign an existing society member below." /> : props.assignments.map((row) => <View key={row._id} style={[styles.row, { borderColor: colors.border, borderRadius: radius.md }]}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="700">{row.name}</AppText><AppText variant="caption" color={colors.mutedForeground}>{row.employeeId || row.email} · {row.shiftName || "No shift"}</AppText></View><Badge label={row.active ? "Active" : "Inactive"} tone={row.active ? "success" : "neutral"} /><Pressable onPress={() => props.onToggle(row)}><AppText variant="caption" weight="700" color={colors.primary}>{row.active ? "Disable" : "Enable"}</AppText></Pressable></View>)}</View></Card><Card><AppText variant="heading" weight="700">Assign existing member</AppText><AppText variant="caption" color={colors.mutedForeground} style={{ marginTop: 4 }}>Select a resident to enable Watchman mode.</AppText><View style={{ gap: spacing.sm, marginTop: spacing.md }}>{props.residents.map((member) => <Pressable key={member._id} onPress={() => props.setSelectedUser(member._id)} style={[styles.member, { borderColor: props.selectedUser === member._id ? colors.primary : colors.border, backgroundColor: props.selectedUser === member._id ? colors.primarySoft : colors.card, borderRadius: radius.md }]}><UserRound size={15} color={props.selectedUser === member._id ? colors.primary : colors.mutedForeground} /><AppText variant="caption" weight="600" style={{ flex: 1 }}>{member.name} · {member.email}</AppText>{props.selectedUser === member._id ? <Check size={15} color={colors.primary} /> : null}</Pressable>)}{props.residents.length === 0 ? <AppText variant="caption" color={colors.mutedForeground}>No eligible resident members found.</AppText> : null}<TextField label="Employee ID" value={props.employeeId} onChangeText={props.setEmployeeId} placeholder="Optional" /><TextField label="Shift" value={props.shiftName} onChangeText={props.setShiftName} placeholder="Day shift" /><TextField label="Patrol area" value={props.area} onChangeText={props.setArea} placeholder="Main gate" /><Button label="Assign Watchman" icon={Plus} loading={props.busy} disabled={!props.selectedUser} onPress={props.onAssign} /></View></Card></View>;
}

function LiveTab({ rows, onRefresh }: { rows: WatchmanLive[]; onRefresh: () => void }) { const { colors, spacing, radius } = useAppTheme(); return <View style={{ gap: spacing.md }}><Card><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><View><AppText variant="heading" weight="700">Live duty status</AppText><AppText variant="caption" color={colors.mutedForeground}>Refresh to see the latest synchronized coordinates.</AppText></View><Pressable onPress={onRefresh}><RefreshCw size={18} color={colors.primary} /></Pressable></View></Card>{rows.length === 0 ? <EmptyState icon={MapPin} title="No active assignments" description="Watchmen appear here after they start duty." /> : rows.map((row) => <Card key={row.assignmentId}><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="700">{row.name}</AppText><AppText variant="caption" color={colors.mutedForeground}>{row.shiftName || "Assigned shift"}</AppText></View><Badge label={row.trackingStatus.replace("_", " ")} tone={row.trackingStatus === "updating" ? "success" : row.trackingStatus === "stale" ? "warning" : "neutral"} /></View>{row.location ? <View style={[styles.location, { backgroundColor: colors.muted, borderRadius: radius.md, marginTop: spacing.md }]}><MapPin size={15} color={colors.primary} /><AppText variant="caption" color={colors.mutedForeground}>{row.location.latitude.toFixed(5)}, {row.location.longitude.toFixed(5)}</AppText></View> : null}</Card>)}</View>; }

function CheckpointTab(props: { rows: PatrolCheckpoint[]; name: string; setName: (value: string) => void; area: string; setArea: (value: string) => void; busy: boolean; onAdd: () => void; onToggle: (row: PatrolCheckpoint) => void }) { const { colors, spacing, radius } = useAppTheme(); return <View style={{ gap: spacing.md }}><Card><AppText variant="heading" weight="700">QR patrol checkpoints</AppText><AppText variant="caption" color={colors.mutedForeground} style={{ marginTop: 4 }}>Scans are accepted only during an active duty.</AppText><View style={{ gap: spacing.sm, marginTop: spacing.md }}>{props.rows.length === 0 ? <AppText variant="caption" color={colors.mutedForeground}>No checkpoints configured.</AppText> : props.rows.map((row) => <View key={row._id} style={[styles.row, { borderColor: colors.border, borderRadius: radius.md }]}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="700">{row.name}</AppText><AppText variant="caption" color={colors.mutedForeground}>{row.area || "No area"}</AppText></View><Badge label={row.active ? "Active" : "Off"} tone={row.active ? "success" : "neutral"} /><Pressable onPress={() => props.onToggle(row)}><AppText variant="caption" weight="700" color={colors.primary}>{row.active ? "Disable" : "Enable"}</AppText></Pressable></View>)}</View></Card><Card><TextField label="Checkpoint name" value={props.name} onChangeText={props.setName} placeholder="Tower A lobby" /><TextField label="Area" value={props.area} onChangeText={props.setArea} placeholder="Tower A" /><Button label="Create checkpoint" icon={Plus} loading={props.busy} disabled={!props.name.trim()} onPress={props.onAdd} /></Card></View>; }

const styles = StyleSheet.create({ tabs: { flexDirection: "row", gap: 8 }, tab: { flex: 1, alignItems: "center", borderWidth: StyleSheet.hairlineWidth, paddingVertical: 10, paddingHorizontal: 6 }, row: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: StyleSheet.hairlineWidth, padding: 12 }, member: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: StyleSheet.hairlineWidth, padding: 11 }, location: { flexDirection: "row", alignItems: "center", gap: 6, padding: 10 } });
