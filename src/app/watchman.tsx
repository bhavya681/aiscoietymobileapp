import { useEffect, useState } from "react";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { CheckCircle2, LogIn, LogOut, MapPin, RefreshCw, ShieldCheck } from "lucide-react-native";

import { getCurrentGuardDuty, getPatrolCheckpoints, scanGuardCheckpoint, startGuardDuty, endGuardDuty, type GuardDuty, type PatrolCheckpoint } from "@/api/security";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ScrollScreen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import { errorMessage } from "@/utils/errors";
import { enqueueGuardLocation, getCurrentGuardPosition, startGuardLocationTracking, stopGuardLocationTracking, flushGuardLocationQueue, isGuardLocationTracking } from "@/services/guard-location";

export default function WatchmanRoute() {
  const router = useRouter();
  const { colors, spacing, radius } = useAppTheme();
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const [duty, setDuty] = useState<GuardDuty>(null);
  const [checkpoints, setCheckpoints] = useState<PatrolCheckpoint[]>([]);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tracking, setTracking] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const load = async () => {
    setLoading(true); setError(null);
    try { await refreshProfile(); const [currentDuty, rows] = await Promise.all([getCurrentGuardDuty(), getPatrolCheckpoints()]); setDuty(currentDuty); setCheckpoints(rows); setTracking(await isGuardLocationTracking()); await flushGuardLocationQueue(); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setLoading(false); }
  };
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, []);

  const start = async () => { setBusy(true); setError(null); setNotice(null); try { const position = await getCurrentGuardPosition(); const activeDuty = await startGuardDuty(position ?? undefined); setDuty(activeDuty); const result = await startGuardLocationTracking(activeDuty?._id ?? ""); setTracking(result.tracking); setNotice(result.tracking ? "Duty started. Location sharing is active." : result.reason ?? "Duty started. Location tracking is unavailable."); } catch (caught) { setError(errorMessage(caught)); } finally { setBusy(false); } };
  const end = async () => { setBusy(true); setError(null); setNotice(null); try { await stopGuardLocationTracking(); const position = await getCurrentGuardPosition(); setDuty(await endGuardDuty(position ?? undefined)); setTracking(false); setNotice("Duty ended. Location tracking is stopped."); } catch (caught) { setError(errorMessage(caught)); } finally { setBusy(false); } };
  const sync = async () => { if (!duty?._id) return; setBusy(true); setError(null); try { const position = await getCurrentGuardPosition(); if (position) await enqueueGuardLocation({ dutyId: duty._id, ...position }); const queue = await flushGuardLocationQueue(); setNotice(queue.remaining ? `${queue.sent} locations synchronized. ${queue.remaining} remain queued.` : "Location synchronized."); } catch (caught) { setError(errorMessage(caught)); } finally { setBusy(false); } };
  const scan = async () => { if (!duty?._id || !token.trim()) return; setBusy(true); setError(null); try { const position = await getCurrentGuardPosition(); if (!position) throw new Error("Device location permission is required for patrol scans."); await scanGuardCheckpoint({ dutyId: duty._id, token: token.trim(), ...position }); setToken(""); setNotice("Checkpoint recorded."); await load(); } catch (caught) { setError(errorMessage(caught)); } finally { setBusy(false); } };
  const openScanner = async () => { if (!cameraPermission?.granted) { const result = await requestCameraPermission(); if (!result.granted) { setError("Camera permission is required to scan a patrol checkpoint."); return; } } setScannerOpen(true); };
  const scanQr = async (data: string) => { if (!duty?._id || busy || !data.trim()) return; setBusy(true); setError(null); try { const position = await getCurrentGuardPosition(); if (!position) throw new Error("Device location permission is required for patrol scans."); await scanGuardCheckpoint({ dutyId: duty._id, token: data.trim(), ...position }); setScannerOpen(false); setNotice("Checkpoint scanned and recorded."); await load(); } catch (caught) { setScannerOpen(false); setError(errorMessage(caught)); } finally { setBusy(false); } };

  return <><ScrollScreen header={<ScreenHeader title="Watchman duty" subtitle="Security operations" eyebrow="Assigned society" right={<Pressable onPress={() => void load()}><RefreshCw size={18} color={colors.foreground} /></Pressable>} compact />} refreshing={loading} onRefresh={() => void load()}><View style={{ gap: spacing.md }}>{error ? <AlertBanner tone="danger" message={error} /> : null}{notice ? <AlertBanner tone="info" message={notice} /> : null}<Card tone="primary"><View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}><ShieldCheck size={20} color={colors.primary} /><View style={{ flex: 1 }}><AppText variant="heading" weight="700">Duty management</AppText><AppText variant="caption" color={colors.mutedForeground}>{duty?.shiftName || "Assigned shift"}</AppText></View><Badge label={duty?.status === "active" ? "Active" : "Off duty"} tone={duty?.status === "active" ? "success" : "neutral"} /></View>{duty?.status === "active" ? <AppText variant="caption" color={tracking ? colors.success : colors.warning} style={{ marginTop: spacing.sm }}>{tracking ? "Location sharing active · background sync enabled" : "Location sharing is not active"}</AppText> : null}<View style={{ marginTop: spacing.md, gap: spacing.sm }}>{duty?.status === "active" ? <><Button label="Sync location" icon={MapPin} variant="secondary" loading={busy} onPress={() => void sync()} /><Button label="End duty" icon={LogOut} variant="destructive" loading={busy} onPress={() => void end()} /></> : <Button label="Start duty" icon={LogIn} loading={busy} onPress={() => void start()} />}</View></Card><Button label="Visitor requests" icon={ShieldCheck} variant="secondary" onPress={() => router.push("/security-visitors" as never)} /><Card><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><View><AppText variant="heading" weight="700">Patrol checkpoints</AppText><AppText variant="caption" color={colors.mutedForeground}>Scan a society QR during active duty.</AppText></View><CheckCircle2 size={18} color={colors.primary} /></View><TextField label="Checkpoint token" value={token} onChangeText={setToken} placeholder="Scan or paste token" /><View style={{ flexDirection: "row", gap: spacing.sm }}><Button label="Scan QR" variant="secondary" fullWidth={false} disabled={duty?.status !== "active"} onPress={() => void openScanner()} /><Button label="Record token" loading={busy} disabled={!token.trim() || duty?.status !== "active"} onPress={() => void scan()} /></View></Card>{checkpoints.length > 0 ? <Card><AppText variant="heading" weight="700">Today&apos;s route</AppText>{checkpoints.map((checkpoint) => <View key={checkpoint._id} style={[styles.row, { borderColor: colors.border, borderRadius: radius.md }]}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="600">{checkpoint.name}</AppText><AppText variant="caption" color={colors.mutedForeground}>{checkpoint.area || "Assigned area"}</AppText></View><Badge label="Configured" tone="neutral" /></View>)}</Card> : null}</View></ScrollScreen><Modal visible={scannerOpen} animationType="slide" onRequestClose={() => setScannerOpen(false)}><View style={{ flex: 1, backgroundColor: "#000" }}><CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={({ data }) => void scanQr(data)} /><View style={{ position: "absolute", left: 24, right: 24, bottom: 40, gap: 12 }}><AppText variant="bodySmall" weight="700" color="#fff" style={{ textAlign: "center" }}>Align the checkpoint QR inside the camera view</AppText><Button label="Cancel" variant="secondary" onPress={() => setScannerOpen(false)} /></View></View></Modal></>;
}

const styles = StyleSheet.create({ row: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: StyleSheet.hairlineWidth, padding: 12, marginTop: 8 } });
