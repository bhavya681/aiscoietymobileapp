import * as DocumentPicker from "expo-document-picker";
import { CheckCircle2, ChevronRight, Download, FileSpreadsheet, History, Minus, Plus, Sparkles, Trash2, Upload, X } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";

import { downloadStructureTemplate, executeStructureSetup, getStructureSetupHistory, previewExcel, previewStructure, type QuickBuildingInput, type SetupHistoryItem, type SetupMode, type SetupPreview, type SetupPreviewRow, type SetupResult } from "@/api/structure-setup";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { ScreenHeader } from "@/components/common/screen-header";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";

type WingForm = QuickBuildingInput["wings"][number] & { floorsText: string; startFloorText: string; flatsPerFloorText: string; carpetAreaText: string; builtupAreaText: string; parkingSlotsText: string };
type BuildingForm = { name: string; details: string; wings: WingForm[] };
type Stage = "configure" | "preview" | "result";

const emptyWing = (): WingForm => ({ name: "A", floors: 1, startFloor: 1, flatsPerFloor: 4, floorsText: "1", startFloorText: "1", flatsPerFloorText: "4", carpetAreaText: "", builtupAreaText: "", parkingSlotsText: "0", bhkType: "2 BHK", occupancyStatus: "unknown", parkingAvailable: false, parkingType: "open", flatPrefix: "", flatSuffix: "", customNumbers: "", excludedFloors: "", excludedNumbers: "" });
const emptyBuilding = (): BuildingForm => ({ name: "", details: "", wings: [emptyWing()] });

export function SmartStructureSetupScreen({ onBack, onCompleted }: { onBack: () => void; onCompleted: () => Promise<void> | void }) {
  const { colors, spacing, radius } = useAppTheme();
  const [stage, setStage] = useState<Stage>("configure");
  const [mode, setMode] = useState<SetupMode>("all_or_nothing");
  const [source, setSource] = useState<"quick_setup" | "excel_import">("quick_setup");
  const [buildings, setBuildings] = useState<BuildingForm[]>([emptyBuilding()]);
  const [preview, setPreview] = useState<SetupPreview | null>(null);
  const [rows, setRows] = useState<SetupPreviewRow[]>([]);
  const [excludedCount, setExcludedCount] = useState(0);
  const [fileName, setFileName] = useState("");
  const [history, setHistory] = useState<SetupHistoryItem[]>([]);
  const [result, setResult] = useState<SetupResult | null>(null);
  const [busy, setBusy] = useState(false);
  const executingRef = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadHistory = async () => {
    try { setHistory(await getStructureSetupHistory()); } catch { /* History is supplementary; setup remains usable. */ }
  };

  useEffect(() => {
    const timer = setTimeout(() => { void getStructureSetupHistory().then(setHistory).catch(() => undefined); }, 0);
    return () => clearTimeout(timer);
  }, []);

  const summary = useMemo(() => {
    const counts = rows.reduce<Record<string, number>>((current, row) => { current[row.action] = (current[row.action] ?? 0) + 1; return current; }, {});
    return {
      buildings: new Set(rows.map((row) => row.buildingName).filter(Boolean)).size,
      wings: new Set(rows.filter((row) => row.wingName).map((row) => `${row.buildingName}:${row.wingName}`)).size,
      floors: new Set(rows.filter((row) => row.floor).map((row) => `${row.buildingName}:${row.wingName}:${row.floor}`)).size,
      flats: rows.length,
      valid: (counts.create ?? 0) + (counts.reuse ?? 0),
      create: counts.create ?? 0,
      existing: counts.reuse ?? 0,
      invalid: counts.invalid ?? 0,
      duplicate: counts.duplicate ?? 0,
      excluded: excludedCount,
    };
  }, [excludedCount, rows]);

  const updateBuilding = (buildingIndex: number, update: Partial<BuildingForm>) => setBuildings((current) => current.map((building, index) => index === buildingIndex ? { ...building, ...update } : building));
  const updateWing = (buildingIndex: number, wingIndex: number, update: Partial<WingForm>) => setBuildings((current) => current.map((building, index) => index !== buildingIndex ? building : { ...building, wings: building.wings.map((wing, itemIndex) => {
    if (itemIndex !== wingIndex) return wing;
    const legacy = update as Partial<WingForm> & { suffix?: string };
    const next = { ...wing, ...update };
    if (legacy.suffix !== undefined) next.flatSuffix = legacy.suffix;
    return next;
  }) }));
  const setFeedback = (nextError = "", nextNotice = "") => { setError(nextError); setNotice(nextNotice); };

  async function showPreview(next: SetupPreview) {
    setPreview(next);
    setRows(next.rows);
    setStage("preview");
    setFeedback("", "Preview ready. No buildings, wings, or flats have been created.");
  }

  async function previewQuickSetup() {
    const validBuildings = buildings.filter((building) => building.name.trim() && building.wings.some((wing) => wing.name.trim()));
    if (!validBuildings.length) { setFeedback("Add at least one building and wing before previewing."); return; }
    setBusy(true); setFeedback();
    try {
      const payload: QuickBuildingInput[] = validBuildings.map((building) => ({ name: building.name.trim(), details: building.details.trim(), wings: building.wings.filter((wing) => wing.name.trim()).map((wing) => ({ name: wing.name.trim(), floors: Math.max(0, Number(wing.floorsText) || 0), startFloor: Number(wing.startFloorText) || 0, flatsPerFloor: Math.max(0, Number(wing.flatsPerFloorText) || 0), flatPrefix: wing.flatPrefix?.trim(), flatSuffix: wing.flatSuffix?.trim(), customNumbers: wing.customNumbers?.trim(), excludedFloors: wing.excludedFloors?.trim(), excludedNumbers: wing.excludedNumbers?.trim(), bhkType: wing.bhkType?.trim() || "2 BHK", carpetArea: wing.carpetAreaText.trim() ? Number(wing.carpetAreaText) : undefined, builtupArea: wing.builtupAreaText.trim() ? Number(wing.builtupAreaText) : undefined, occupancyStatus: wing.occupancyStatus, parkingAvailable: wing.parkingAvailable, parkingSlots: Number(wing.parkingSlotsText) || 0, parkingType: wing.parkingAvailable ? wing.parkingType : undefined })) }));
      await showPreview(await previewStructure({ buildings: payload, mode, source: "quick_setup" }));
    } catch (caught) { setFeedback(errorMessage(caught)); } finally { setBusy(false); }
  }

  async function chooseExcel() {
    setBusy(true); setFeedback();
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", copyToCacheDirectory: true, multiple: false });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      if ((asset.size ?? 0) > 1_000_000) throw new Error("The Excel workbook must be 1 MB or smaller.");
      if (!(asset.name ?? "").toLowerCase().endsWith(".xlsx")) throw new Error("Please choose an .xlsx workbook. Legacy .xls files are not supported.");
      setFileName(asset.name ?? "Selected workbook");
      setSource("excel_import");
      await showPreview(await previewExcel(asset.uri, asset.name ?? "society-structure.xlsx", mode));
    } catch (caught) { setFeedback(errorMessage(caught)); } finally { setBusy(false); }
  }

  const editableRows = () => rows.map((row) => ({
    buildingName: row.buildingName,
    wingName: row.wingName,
    flatNumber: row.flatNumber,
    bhkType: row.bhkType,
    carpetArea: row.carpetArea,
    builtupArea: row.builtupArea,
    occupancyStatus: row.occupancyStatus,
    parkingAvailable: row.parkingAvailable,
    parkingSlots: row.parkingSlots,
    parkingType: row.parkingType,
    parkingNumber: row.parkingNumber,
    floor: row.floor,
    ownerName: row.ownerName,
    ownerPhone: row.ownerPhone,
    maintenanceEnabled: row.maintenanceEnabled,
    maintenanceCalculationType: row.maintenanceCalculationType,
    maintenanceAreaBasis: row.maintenanceAreaBasis,
    maintenanceAmount: row.maintenanceAmount,
    maintenanceParkingChargePerSlot: row.maintenanceParkingChargePerSlot,
    maintenanceRentalSurchargePercent: row.maintenanceRentalSurchargePercent,
    maintenanceEffectiveFrom: row.maintenanceEffectiveFrom,
  }));

  async function refreshPreview() {
    if (!rows.length) return;
    setBusy(true); setFeedback();
    try { await showPreview(await previewStructure({ rows: editableRows(), mode, source })); }
    catch (caught) { setFeedback(errorMessage(caught)); }
    finally { setBusy(false); }
  }

  async function confirmSetup() {
    if (!preview || !rows.length) return;
    if (mode === "all_or_nothing" && (summary.invalid > 0 || summary.duplicate > 0)) { setFeedback("Fix or exclude invalid and duplicate rows, or choose Create valid rows only."); return; }
    Alert.alert("Confirm structure setup", `Create ${summary.create} new flat(s) and reuse ${summary.existing} existing flat(s)?`, [
      { text: "Review again", style: "cancel" },
      { text: "Confirm", onPress: () => { void execute(); } },
    ]);
  }

  async function execute() {
    if (!preview || executingRef.current) return;
    executingRef.current = true;
    setBusy(true); setFeedback();
    try {
      const output = await executeStructureSetup({ setupId: preview.setupId, idempotencyKey: preview.idempotencyKey, rows: editableRows() });
      setResult(output); setStage("result"); await loadHistory(); await onCompleted();
    } catch (caught) { setFeedback(`The operation may have completed on the server. Do not start a new setup; you can retry this same preview safely. ${errorMessage(caught)}`); }
    finally { executingRef.current = false; setBusy(false); }
  }

  function excludeRow(index: number) { setRows((current) => current.filter((_, rowIndex) => rowIndex !== index)); setExcludedCount((current) => current + 1); }

  const renderConfig = () => (
    <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.xl, gap: spacing.md, paddingBottom: spacing.huge }}>
      <Card tone="primary"><View style={{ flexDirection: "row", gap: spacing.md, alignItems: "flex-start" }}><Sparkles size={20} color={colors.primary} /><View style={{ flex: 1, gap: 3 }}><AppText variant="body" weight="700">Build your society structure</AppText><AppText variant="caption" color={colors.mutedForeground}>Configure it here, preview it on the server, then confirm creation.</AppText></View></View></Card>
      <View style={{ flexDirection: "row", gap: spacing.sm }}><Button label="Quick setup" variant={source === "quick_setup" ? "primary" : "outline"} size="sm" fullWidth={false} onPress={() => setSource("quick_setup")} /><Button label="Import Excel" icon={Upload} variant={source === "excel_import" ? "primary" : "outline"} size="sm" fullWidth={false} onPress={() => setSource("excel_import")} /></View>
      {source === "excel_import" ? <Card style={{ gap: spacing.md }}><View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}><FileSpreadsheet size={22} color={colors.primary} /><View style={{ flex: 1 }}><AppText variant="body" weight="700">Import the official workbook</AppText><AppText variant="caption" color={colors.mutedForeground}>Required: Building Name, Wing Name, Flat Number. Maximum 1 MB.</AppText></View></View><View style={{ flexDirection: "row", gap: spacing.sm }}><Button label="Download template" icon={Download} variant="outline" size="sm" fullWidth={false} onPress={() => { void downloadStructureTemplate().catch((caught) => setFeedback(errorMessage(caught))); }} /><Button label={fileName || "Choose .xlsx"} icon={Upload} size="sm" fullWidth={false} loading={busy} onPress={() => void chooseExcel()} /></View></Card> : <>
        {buildings.map((building, buildingIndex) => <Card key={buildingIndex} style={{ gap: spacing.md }}><View style={{ flexDirection: "row", alignItems: "center" }}><AppText variant="body" weight="700" style={{ flex: 1 }}>Building {buildingIndex + 1}</AppText>{buildings.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel="Remove building" onPress={() => setBuildings((current) => current.filter((_, index) => index !== buildingIndex))}><Trash2 size={17} color={colors.destructive} /></Pressable> : null}</View><TextField label="Building name" value={building.name} onChangeText={(value) => updateBuilding(buildingIndex, { name: value })} placeholder="Tower A" /><TextField label="Details (optional)" value={building.details} onChangeText={(value) => updateBuilding(buildingIndex, { details: value })} placeholder="Residential tower" />
          {building.wings.map((wing, wingIndex) => <View key={wingIndex} style={{ gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border }}><View style={{ flexDirection: "row", alignItems: "center" }}><AppText variant="label" weight="700" style={{ flex: 1 }}>Wing {wingIndex + 1}</AppText>{building.wings.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel="Remove wing" onPress={() => updateBuilding(buildingIndex, { wings: building.wings.filter((_, index) => index !== wingIndex) })}><Minus size={16} color={colors.destructive} /></Pressable> : null}</View><TextField label="Wing name" value={wing.name} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { name: value })} placeholder="A" /><View style={{ flexDirection: "row", gap: spacing.sm }}><TextField label="Floors" value={wing.floorsText} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { floorsText: value })} keyboardType="number-pad" containerStyle={{ flex: 1 }} /><TextField label="Start floor" value={wing.startFloorText} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { startFloorText: value })} keyboardType="number-pad" containerStyle={{ flex: 1 }} /><TextField label="Flats / floor" value={wing.flatsPerFloorText} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { flatsPerFloorText: value })} keyboardType="number-pad" containerStyle={{ flex: 1 }} /></View><View style={{ flexDirection: "row", gap: spacing.sm }}><TextField label="BHK type" value={wing.bhkType ?? ""} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { bhkType: value })} placeholder="2 BHK" containerStyle={{ flex: 1 }} /><TextField label="Carpet area" value={wing.carpetAreaText} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { carpetAreaText: value })} keyboardType="decimal-pad" containerStyle={{ flex: 1 }} /></View><View style={{ flexDirection: "row", gap: spacing.sm }}><TextField label="Built-up area" value={wing.builtupAreaText} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { builtupAreaText: value })} keyboardType="decimal-pad" containerStyle={{ flex: 1 }} /><TextField label="Parking slots" value={wing.parkingSlotsText} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { parkingSlotsText: value })} keyboardType="number-pad" containerStyle={{ flex: 1 }} /></View><View style={{ flexDirection: "row", gap: spacing.sm }}><Button label={wing.parkingAvailable ? "Parking included" : "No parking"} variant={wing.parkingAvailable ? "secondary" : "outline"} size="sm" fullWidth={false} onPress={() => updateWing(buildingIndex, wingIndex, { parkingAvailable: !wing.parkingAvailable })} /><TextField label="Parking type" value={wing.parkingType ?? ""} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { parkingType: value })} placeholder="Covered" containerStyle={{ flex: 1 }} /></View><View style={{ flexDirection: "row", gap: spacing.sm }}><TextField label="Prefix" value={wing.flatPrefix ?? ""} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { flatPrefix: value })} placeholder="A-" containerStyle={{ flex: 1 }} /><TextField label="Suffix" value={wing.flatSuffix ?? ""} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { suffix: value } as never)} /></View><TextField label="Custom numbers (optional)" value={wing.customNumbers ?? ""} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { customNumbers: value })} placeholder="A-101, A-102" /><View style={{ flexDirection: "row", gap: spacing.sm }}><TextField label="Exclude floors" value={wing.excludedFloors ?? ""} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { excludedFloors: value })} placeholder="0, 13" containerStyle={{ flex: 1 }} /><TextField label="Exclude flat numbers" value={wing.excludedNumbers ?? ""} onChangeText={(value) => updateWing(buildingIndex, wingIndex, { excludedNumbers: value })} placeholder="104, 204" containerStyle={{ flex: 1 }} /></View></View>)}<Button label="Add wing" icon={Plus} variant="ghost" size="sm" onPress={() => updateBuilding(buildingIndex, { wings: [...building.wings, emptyWing()] })} /></Card>)}
        <Button label="Add building" icon={Plus} variant="outline" onPress={() => setBuildings((current) => [...current, emptyBuilding()])} />
      </>}
      <Card style={{ gap: spacing.sm }}><AppText variant="label" weight="700">If rows contain errors</AppText><View style={{ flexDirection: "row", gap: spacing.sm }}><Button label="Block all" variant={mode === "all_or_nothing" ? "primary" : "outline"} size="sm" fullWidth={false} onPress={() => setMode("all_or_nothing")} /><Button label="Valid rows only" variant={mode === "valid_only" ? "primary" : "outline"} size="sm" fullWidth={false} onPress={() => setMode("valid_only")} /></View><AppText variant="caption" color={colors.mutedForeground}>{mode === "all_or_nothing" ? "Any invalid or duplicate row must be fixed or excluded." : "Valid rows are created; invalid, duplicate, existing, and excluded rows are skipped."}</AppText></Card>
      <Button label={busy ? "Preparing preview…" : "Preview structure"} icon={ChevronRight} iconPosition="right" loading={busy} onPress={() => source === "quick_setup" ? void previewQuickSetup() : void chooseExcel()} />
      {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice("")} /> : null}{error ? <AlertBanner tone="danger" message={error} onDismiss={() => setError("")} /> : null}
      <HistorySection history={history} colors={colors} spacing={spacing} radius={radius} onRefresh={() => void loadHistory()} />
    </ScrollView>
  );

  const renderPreview = () => <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: spacing.xl, gap: spacing.md, paddingBottom: spacing.huge }}><View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>{[["Buildings", summary.buildings], ["Wings", summary.wings], ["Floors", summary.floors], ["Flats", summary.flats], ["Valid", summary.valid], ["Existing", summary.existing], ["Invalid", summary.invalid], ["Duplicates", summary.duplicate], ["Excluded", summary.excluded]].map(([label, value]) => <Metric key={String(label)} label={String(label)} value={String(value)} />)}</View><Card tone="muted"><AppText variant="body" weight="700">Review before confirming</AppText><AppText variant="caption" color={colors.mutedForeground}>Server validation is authoritative. Edit a flat number, exclude rows, then refresh preview before confirming.</AppText></Card>{notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice("")} /> : null}{error ? <AlertBanner tone="danger" message={error} onDismiss={() => setError("")} /> : null}<View style={{ flexDirection: "row", gap: spacing.sm }}><Button label="Back to setup" variant="outline" size="sm" fullWidth={false} onPress={() => setStage("configure")} /><Button label="Refresh preview" variant="secondary" size="sm" fullWidth={false} loading={busy} onPress={() => void refreshPreview()} /></View><View style={{ gap: spacing.sm }}>{rows.slice(0, 120).map((row, index) => <PreviewRow key={`${row.rowNumber}-${index}`} row={row} colors={colors} spacing={spacing} radius={radius} onEdit={(flatNumber) => setRows((current) => current.map((item, rowIndex) => rowIndex === index ? { ...item, flatNumber } : item))} onExclude={() => excludeRow(index)} />)}{rows.length > 120 ? <AppText variant="caption" color={colors.mutedForeground}>Showing the first 120 rows. All {rows.length} rows are included in confirmation.</AppText> : null}</View><Button label={busy ? "Creating…" : "Confirm setup"} loading={busy} disabled={mode === "all_or_nothing" && (summary.invalid > 0 || summary.duplicate > 0)} onPress={() => void confirmSetup()} /></ScrollView>;

  const renderResult = () => <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.md, paddingBottom: spacing.huge }}><Card tone="primary" style={{ gap: spacing.sm }}><CheckCircle2 size={28} color={colors.success} /><AppText variant="heading" weight="700">Setup completed</AppText><AppText variant="bodySmall" color={colors.mutedForeground}>The society structure is now available in the existing buildings, flats, and assignment flows.</AppText></Card><View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>{result ? Object.entries({ "Buildings created": result.buildingsCreated, "Wings created": result.wingsCreated, "Flats created": result.flatsCreated, Reused: result.reused, Skipped: result.skipped }).map(([label, value]) => <Metric key={label} label={label} value={String(value)} />) : null}</View><Button label="Done" onPress={onBack} /><Button label="View setup history" variant="outline" onPress={() => setStage("configure")} /></ScrollView>;

  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}><View style={{ flex: 1 }}><ScreenHeader showBack title="Smart setup" eyebrow="Buildings & flats" subtitle={stage === "configure" ? "Generate or import your society structure." : stage === "preview" ? "Review server validation before creation." : "Creation result"} onBack={onBack} />{stage === "configure" ? renderConfig() : stage === "preview" ? renderPreview() : renderResult()}</View></KeyboardAvoidingView>;
}

function Metric({ label, value }: { label: string; value: string }) { const { colors, spacing, radius } = useAppTheme(); return <View style={{ width: "31%", minWidth: 92, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, gap: 2 }}><AppText variant="heading" weight="700">{value}</AppText><AppText variant="caption" color={colors.mutedForeground}>{label}</AppText></View>; }

function PreviewRow({ row, colors, spacing, radius, onEdit, onExclude }: { row: SetupPreviewRow; colors: ReturnType<typeof useAppTheme>["colors"]; spacing: ReturnType<typeof useAppTheme>["spacing"]; radius: ReturnType<typeof useAppTheme>["radius"]; onEdit: (value: string) => void; onExclude: () => void }) { const tone = row.action === "create" ? "success" : row.action === "reuse" ? "info" : row.action === "invalid" ? "danger" : "warning"; return <Card style={{ gap: spacing.sm, padding: spacing.md }}><View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="700">{row.buildingName} · {row.wingName}</AppText><AppText variant="caption" color={colors.mutedForeground}>Row {row.rowNumber} · {row.bhkType}{row.carpetArea ? ` · ${row.carpetArea} sq ft` : ""}</AppText></View><Badge label={row.action} tone={tone} size="sm" /></View><View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}><TextInput value={row.flatNumber} onChangeText={onEdit} style={{ flex: 1, height: 42, borderWidth: 1, borderColor: colors.input, borderRadius: radius.sm, color: colors.foreground, paddingHorizontal: spacing.md, fontSize: 14 }} placeholder="Flat number" placeholderTextColor={colors.mutedForeground} /><Pressable accessibilityRole="button" accessibilityLabel="Exclude row" onPress={onExclude} style={{ padding: spacing.sm }}><X size={18} color={colors.destructive} /></Pressable></View>{row.errors.length ? <AppText variant="caption" color={colors.destructive}>{row.errors.join(" ")}</AppText> : null}</Card>; }

function HistorySection({ history, colors, spacing, radius, onRefresh }: { history: SetupHistoryItem[]; colors: ReturnType<typeof useAppTheme>["colors"]; spacing: ReturnType<typeof useAppTheme>["spacing"]; radius: ReturnType<typeof useAppTheme>["radius"]; onRefresh: () => void }) { return <View style={{ gap: spacing.sm }}><View style={{ flexDirection: "row", alignItems: "center" }}><History size={16} color={colors.mutedForeground} /><AppText variant="label" weight="700" style={{ flex: 1, marginLeft: spacing.sm }}>Recent setup history</AppText><Pressable accessibilityRole="button" accessibilityLabel="Refresh setup history" onPress={onRefresh}><AppText variant="caption" color={colors.primary}>Refresh</AppText></Pressable></View>{history.length === 0 ? <AppText variant="caption" color={colors.mutedForeground}>No setup operations recorded yet.</AppText> : history.slice(0, 5).map((item) => <View key={item._id} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md }}><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="600">{item.source === "excel_import" ? "Excel import" : "Quick setup"}</AppText><AppText variant="caption" color={colors.mutedForeground}>{new Date(item.createdAt).toLocaleString()} · {item.mode === "valid_only" ? "Valid rows only" : "Block all"}</AppText>{item.summary ? <AppText variant="caption" color={colors.mutedForeground}>{typeof item.summary.flatsCreated === "number" ? `${item.summary.flatsCreated} created · ${item.summary.reused ?? 0} reused · ${item.summary.skipped ?? 0} skipped` : `${item.summary.create ?? 0} to create · ${item.summary.reuse ?? 0} existing · ${(item.summary.invalid ?? 0) + (item.summary.duplicate ?? 0)} blocked`}</AppText> : null}</View><Badge label={item.status} tone={item.status === "completed" ? "success" : item.status === "failed" ? "danger" : "warning"} size="sm" /></View>)}</View>; }
