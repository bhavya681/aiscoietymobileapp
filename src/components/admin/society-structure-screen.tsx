import { useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Building2, ChevronDown, ChevronRight, ClipboardList, Edit3, Plus, Trash2, WandSparkles } from "lucide-react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { IconButton } from "@/components/common/misc";
import { ScreenHeader } from "@/components/common/screen-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { SkeletonList } from "@/components/common/skeleton";
import { useCreateMaintenanceConfiguration, useStructureMutations, useSocietyHierarchy } from "@/features/flat-queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { MaintenanceCreateInput, SocietyBuilding, SocietyFlat, SocietyWing } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { SmartStructureSetupScreen } from "@/components/admin/smart-structure-setup-screen";

type Editor = { kind: "building" | "wing" | "flat"; id?: string; parentId?: string } | null;

export function SocietyStructureScreen({ onBack, onOpenRequests }: { onBack: () => void; onOpenRequests?: () => void }) {
  const { colors, spacing } = useAppTheme();
  const query = useSocietyHierarchy();
  const mutations = useStructureMutations();
  const maintenanceMutation = useCreateMaintenanceConfiguration();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [editor, setEditor] = useState<Editor>(null);
  const [name, setName] = useState("");
  const [bhkType, setBhkType] = useState("2 BHK");
  const [carpetArea, setCarpetArea] = useState("");
  const [builtupArea, setBuiltupArea] = useState("");
  const [occupancyStatus, setOccupancyStatus] = useState<NonNullable<SocietyFlat["occupancyStatus"]>>("vacant");
  const [parkingAvailable, setParkingAvailable] = useState<"yes" | "no">("no");
  const [parkingSlots, setParkingSlots] = useState("0");
  const [parkingType, setParkingType] = useState("");
  const [parkingNumber, setParkingNumber] = useState("");
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceCalculationType, setMaintenanceCalculationType] = useState<MaintenanceCreateInput["calculationType"]>("fixed");
  const [maintenanceAreaBasis, setMaintenanceAreaBasis] = useState<NonNullable<MaintenanceCreateInput["areaBasis"]>>("carpet");
  const [maintenanceAmount, setMaintenanceAmount] = useState("");
  const [maintenanceParkingCharge, setMaintenanceParkingCharge] = useState("0");
  const [maintenanceRentalPercent, setMaintenanceRentalPercent] = useState("0");
  const [bulkNumbers, setBulkNumbers] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [smartSetup, setSmartSetup] = useState(false);

  const openEditor = (next: NonNullable<Editor>, initial?: Partial<SocietyFlat> & { name?: string }) => {
    setEditor(next);
    setName(initial?.name ?? "");
    setBhkType(initial?.bhkType ?? "2 BHK");
    setCarpetArea(initial?.carpetArea == null ? "" : String(initial.carpetArea));
    setBuiltupArea(initial?.builtupArea == null ? "" : String(initial.builtupArea));
    setOccupancyStatus(initial?.occupancyStatus ?? "vacant");
    setParkingAvailable(initial?.parkingAvailable ? "yes" : "no");
    setParkingSlots(initial?.parkingSlots == null ? "0" : String(initial.parkingSlots));
    setParkingType(initial?.parkingType ?? "");
    setParkingNumber(initial?.parkingNumber ?? "");
    setMaintenanceEnabled(false);
    setMaintenanceCalculationType("fixed");
    setMaintenanceAreaBasis("carpet");
    setMaintenanceAmount("");
    setMaintenanceParkingCharge("0");
    setMaintenanceRentalPercent("0");
    setBulkNumbers(initial?.number ?? "");
  };

  const closeEditor = () => {
    if (mutations.createBuilding.isPending || mutations.createWing.isPending || mutations.createFlats.isPending || mutations.updateFlat.isPending || maintenanceMutation.isPending) return;
    setEditor(null);
  };

  const save = () => {
    if (!editor) return;
    const cleanName = name.trim();
    if (editor.kind !== "flat" && !cleanName) return;
    if (editor.kind === "building") {
      const options = { onSuccess: () => { setNotice("Building saved."); closeEditor(); }, onError: (error: Error) => setNotice(errorMessage(error)) };
      if (editor.id) mutations.updateBuilding.mutate({ id: editor.id, input: { name: cleanName } }, options);
      else mutations.createBuilding.mutate({ name: cleanName }, options);
      return;
    }
    if (editor.kind === "wing") {
      const options = { onSuccess: () => { setNotice("Wing saved."); closeEditor(); }, onError: (error: Error) => setNotice(errorMessage(error)) };
      if (editor.id) mutations.updateWing.mutate({ id: editor.id, input: { name: cleanName } }, options);
      else mutations.createWing.mutate({ buildingId: editor.parentId ?? "", input: { name: cleanName } }, options);
      return;
    }
    const amount = Number(maintenanceAmount);
    if (maintenanceEnabled && (!Number.isFinite(amount) || amount < 0)) {
      setNotice("Enter a valid maintenance amount or turn off the flat override.");
      return;
    }
    if (maintenanceEnabled && maintenanceCalculationType === "per_sqft") {
      const selectedArea = maintenanceAreaBasis === "builtup" ? builtupArea : carpetArea;
      if (!selectedArea.trim() || Number(selectedArea) < 0) {
        setNotice(`Enter the ${maintenanceAreaBasis} area before using a per-square-foot override.`);
        return;
      }
    }
    const flatFields = {
      bhkType: bhkType.trim(),
      ...(carpetArea.trim() ? { carpetArea: Number(carpetArea) } : {}),
      ...(builtupArea.trim() ? { builtupArea: Number(builtupArea) } : {}),
      occupancyStatus,
      parkingAvailable: parkingAvailable === "yes",
      parkingSlots: parkingAvailable === "yes" ? Math.max(0, Number(parkingSlots) || 0) : 0,
      parkingType: parkingType.trim() || null,
      parkingNumber: parkingAvailable === "yes" ? parkingNumber.trim() || null : null,
    };
    const maintenance: MaintenanceCreateInput | undefined = maintenanceEnabled
      ? {
          enabled: true,
          calculationType: maintenanceCalculationType,
          areaBasis: maintenanceAreaBasis,
          amount,
          parkingChargePerSlot: Math.max(0, Number(maintenanceParkingCharge) || 0),
          rentalSurchargePercent: Math.min(100, Math.max(0, Number(maintenanceRentalPercent) || 0)),
        }
      : undefined;

    if (editor.id) {
      if (!bulkNumbers.trim()) {
        setNotice("Enter a flat number.");
        return;
      }
      mutations.updateFlat.mutate(
        { id: editor.id, input: { number: bulkNumbers.trim(), ...flatFields } },
        {
          onSuccess: () => {
            if (!maintenance) {
              setNotice("Flat updated.");
              closeEditor();
              return;
            }
            maintenanceMutation.mutate(
              { scope: "flat", scopeId: editor.id, bhkType: bhkType.trim(), ...maintenance, effectiveFrom: new Date().toISOString().slice(0, 10) },
              {
                onSuccess: () => { setNotice("Flat and maintenance override updated."); closeEditor(); },
                onError: (error) => setNotice(errorMessage(error)),
              }
            );
          },
          onError: (error) => setNotice(errorMessage(error)),
        }
      );
      return;
    }

    const items = bulkNumbers.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((number) => ({ number, ...flatFields }));
    if (!editor.parentId || items.length === 0) return;
    const input = maintenance
      ? { flats: items, maintenance }
      : items.length === 1
        ? items[0]
        : { flats: items };
    mutations.createFlats.mutate({ wingId: editor.parentId, input }, { onSuccess: () => { setNotice(`${items.length} flat${items.length === 1 ? "" : "s"} created.`); closeEditor(); }, onError: (error) => setNotice(errorMessage(error)) });
  };

  const remove = (kind: "building" | "wing" | "flat", id: string, label: string) => {
    Alert.alert(`Delete ${label}?`, "Only empty, unassigned records can be deleted. You can deactivate records that are in use.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => {
        const mutation = kind === "building" ? mutations.deleteBuilding : kind === "wing" ? mutations.deleteWing : mutations.deleteFlat;
        mutation.mutate(id, { onSuccess: () => setNotice(`${label} deleted.`), onError: (error) => setNotice(errorMessage(error)) });
      } },
    ]);
  };

  if (smartSetup) {
    return <SmartStructureSetupScreen onBack={() => setSmartSetup(false)} onCompleted={() => { void query.refetch(); }} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        showBack
        title="Society structure"
        eyebrow="Administration"
        subtitle="Manage buildings, wings and flats from one mobile-friendly view."
        onBack={onBack}
        right={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 }}>
            {onOpenRequests ? (
              <IconButton
                icon={ClipboardList}
                accessibilityLabel="Open assignment requests"
                onPress={onOpenRequests}
                size={32}
                filled
              />
            ) : null}
            <IconButton
              icon={Plus}
              accessibilityLabel="Add building"
              onPress={() => openEditor({ kind: "building" })}
              size={32}
              filled
            />
          </View>
        }
      />
      {notice ? <View style={{ paddingHorizontal: spacing.xl }}><AlertBanner message={notice} tone={notice.includes("saved") || notice.includes("created") || notice.includes("deleted") ? "success" : "danger"} onDismiss={() => setNotice(null)} /></View> : null}
      <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.sm }}><Button label="Smart setup" icon={WandSparkles} variant="secondary" onPress={() => setSmartSetup(true)} /></View>
      {query.isLoading ? <View style={{ padding: spacing.xl }}><SkeletonList count={3} height={150} /></View> : query.isError ? <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} /> : query.data?.length === 0 ? <EmptyState icon={Building2} title="No buildings yet" description="Add your first building to start assigning wings and flats." actionLabel="Add building" onAction={() => openEditor({ kind: "building" })} /> : (
        <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => { void query.refetch(); }} tintColor={colors.primary} />} contentContainerStyle={{ padding: spacing.xl, gap: spacing.md, paddingBottom: spacing.huge }}>
          {query.data?.map((building) => <BuildingRow key={building._id} building={building} expanded={expanded[building._id] ?? true} onToggle={() => setExpanded((current) => ({ ...current, [building._id]: !current[building._id] }))} onEdit={() => openEditor({ kind: "building", id: building._id }, building)} onDelete={() => remove("building", building._id, "Building")} onAddWing={() => openEditor({ kind: "wing", parentId: building._id })} onEditWing={(wing) => openEditor({ kind: "wing", id: wing._id }, wing)} onDeleteWing={(wing) => remove("wing", wing._id, "Wing")} onAddFlat={(wing) => openEditor({ kind: "flat", parentId: wing._id })} onEditFlat={(wing, flat) => openEditor({ kind: "flat", id: flat._id, parentId: wing._id }, flat)} onDeleteFlat={(flat) => remove("flat", flat._id, `Flat ${flat.number}`)} />)}
        </ScrollView>
      )}
      <Sheet visible={Boolean(editor)} onClose={closeEditor} title={editor?.kind === "building" ? "Building" : editor?.kind === "wing" ? "Wing" : editor?.id ? "Edit flat" : "Add flats"} description={editor?.kind === "flat" ? (editor.id ? "Update flat details and optional maintenance override." : "Enter one flat number per line for bulk creation.") : "Keep names short and easy to recognise on mobile."}>
        {editor?.kind !== "flat" ? <TextField label={`${editor?.kind === "building" ? "Building" : "Wing"} name`} value={name} onChangeText={setName} placeholder={editor?.kind === "building" ? "Tower A" : "Ground floor wing"} /> : <>
          {!editor.id ? <TextField label="Flat numbers" value={bulkNumbers} onChangeText={setBulkNumbers} placeholder={'A-101\nA-102\nA-103'} multiline /> : <TextField label="Flat number" value={bulkNumbers} onChangeText={setBulkNumbers} placeholder="A-101" />}
          <TextField label="BHK/RK type" value={bhkType} onChangeText={setBhkType} placeholder="2 BHK" />
          <View style={{ flexDirection: "row", gap: spacing.sm }}><View style={{ flex: 1 }}><TextField label="Carpet area (sq ft)" value={carpetArea} onChangeText={setCarpetArea} keyboardType="decimal-pad" placeholder="850" /></View><View style={{ flex: 1 }}><TextField label="Built-up area (sq ft)" value={builtupArea} onChangeText={setBuiltupArea} keyboardType="decimal-pad" placeholder="1,050" /></View></View>
          <AppText variant="label" weight="600">Occupancy</AppText>
          <SegmentedControl options={[{ key: "vacant", label: "Vacant" }, { key: "owner_occupied", label: "Owner" }, { key: "rented", label: "Rented" }]} value={occupancyStatus} onChange={(value) => setOccupancyStatus(value as NonNullable<SocietyFlat["occupancyStatus"]>)} />
          <AppText variant="label" weight="600">Parking</AppText>
          <SegmentedControl options={[{ key: "no", label: "No parking" }, { key: "yes", label: "Parking available" }]} value={parkingAvailable} onChange={(value) => setParkingAvailable(value as "yes" | "no")} />
          {parkingAvailable === "yes" ? <><TextField label="Parking slots" value={parkingSlots} onChangeText={setParkingSlots} keyboardType="number-pad" placeholder="1" /><TextField label="Parking type (optional)" value={parkingType} onChangeText={setParkingType} placeholder="Covered" /><TextField label="Parking number (optional)" value={parkingNumber} onChangeText={setParkingNumber} placeholder="P-101" /></> : null}
          <AppText variant="label" weight="600">Flat maintenance override</AppText>
          <SegmentedControl options={[{ key: "rules", label: "Use society rules" }, { key: "custom", label: "Custom for this flat" }]} value={maintenanceEnabled ? "custom" : "rules"} onChange={(value) => setMaintenanceEnabled(value === "custom")} />
          {maintenanceEnabled ? <>
            <SegmentedControl options={[{ key: "fixed", label: "Fixed monthly" }, { key: "per_sqft", label: "Per sq ft" }]} value={maintenanceCalculationType} onChange={(value) => setMaintenanceCalculationType(value as MaintenanceCreateInput["calculationType"])} />
            {maintenanceCalculationType === "per_sqft" ? <SegmentedControl options={[{ key: "carpet", label: "Carpet area" }, { key: "builtup", label: "Built-up area" }]} value={maintenanceAreaBasis} onChange={(value) => setMaintenanceAreaBasis(value as NonNullable<MaintenanceCreateInput["areaBasis"]>)} /> : null}
            <TextField label={maintenanceCalculationType === "per_sqft" ? "Rate (₹ / sq ft)" : "Monthly amount (₹)"} value={maintenanceAmount} onChangeText={setMaintenanceAmount} keyboardType="decimal-pad" placeholder="2500" />
            <TextField label="Parking charge per slot (₹)" value={maintenanceParkingCharge} onChangeText={setMaintenanceParkingCharge} keyboardType="decimal-pad" placeholder="0" />
            <TextField label="Rented surcharge (%)" value={maintenanceRentalPercent} onChangeText={setMaintenanceRentalPercent} keyboardType="decimal-pad" placeholder="0" />
          </> : <AppText variant="caption" color={colors.mutedForeground}>The active pricing rule will determine this flat’s maintenance during billing.</AppText>}
        </>}
        {editor?.kind === "flat" && !editor.id && bulkNumbers.trim() === "" ? <AppText variant="caption" color={colors.warning}>Add at least one flat number.</AppText> : null}
        <Button label="Save changes" onPress={save} loading={mutations.createBuilding.isPending || mutations.updateBuilding.isPending || mutations.createWing.isPending || mutations.updateWing.isPending || mutations.createFlats.isPending || maintenanceMutation.isPending} disabled={editor?.kind === "flat" ? (!editor.id && !bulkNumbers.trim()) : !name.trim()} />
      </Sheet>
    </View>
  );
}

function BuildingRow({ building, expanded, onToggle, onEdit, onDelete, onAddWing, onEditWing, onDeleteWing, onAddFlat, onEditFlat, onDeleteFlat }: { building: SocietyBuilding; expanded: boolean; onToggle: () => void; onEdit: () => void; onDelete: () => void; onAddWing: () => void; onEditWing: (wing: SocietyWing) => void; onDeleteWing: (wing: SocietyWing) => void; onAddFlat: (wing: SocietyWing) => void; onEditFlat: (wing: SocietyWing, flat: SocietyFlat) => void; onDeleteFlat: (flat: SocietyFlat) => void }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <Pressable
          onPress={onToggle}
          accessibilityRole="button"
          accessibilityLabel={`${expanded ? "Collapse" : "Expand"} ${building.name}`}
          style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flex: 1 }}
        >
          <View
            style={{
              width: 38,
              height: 38,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: radius.md,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Building2 size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="body" weight="700">
              {building.name}
            </AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              {building.wings.length} wing{building.wings.length === 1 ? "" : "s"} · {building.wings.reduce((sum, wing) => sum + wing.flats.length, 0)} flats
            </AppText>
          </View>
          {expanded ? <ChevronDown size={18} color={colors.mutedForeground} /> : <ChevronRight size={18} color={colors.mutedForeground} />}
        </Pressable>
        <IconButton icon={Edit3} accessibilityLabel={`Edit ${building.name}`} onPress={onEdit} />
        <IconButton icon={Trash2} accessibilityLabel={`Delete ${building.name}`} onPress={onDelete} />
      </View>

      {expanded ? (
        <View style={{ gap: spacing.sm, paddingLeft: spacing.md }}>
          {building.wings.map((wing) => (
            <View
              key={wing._id}
              style={{ gap: spacing.xs, borderLeftWidth: 2, borderLeftColor: colors.border, paddingLeft: spacing.md }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
                <AppText variant="bodySmall" weight="600" style={{ flex: 1 }}>
                  {wing.name}
                </AppText>
                <AppText variant="micro" color={colors.mutedForeground}>
                  {wing.flats.length} flats
                </AppText>
                <IconButton icon={Edit3} accessibilityLabel={`Edit ${wing.name}`} onPress={() => onEditWing(wing)} />
                <IconButton icon={Trash2} accessibilityLabel={`Delete ${wing.name}`} onPress={() => onDeleteWing(wing)} />
              </View>

              {wing.flats.map((flat) => (
                <View key={flat._id} style={{ flexDirection: "row", alignItems: "center", minHeight: 42, gap: spacing.sm }}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodySmall">{flat.number}</AppText>
                    <AppText variant="micro" color={colors.mutedForeground}>
                      {flat.bhkType}{flat.carpetArea ? ` · Carpet ${flat.carpetArea}` : ""}{flat.builtupArea ? ` · Built-up ${flat.builtupArea}` : ""}{flat.parkingAvailable ? ` · Parking ${flat.parkingSlots ?? 0}${flat.parkingNumber ? ` · ${flat.parkingNumber}` : ""}` : " · No parking"}
                    </AppText>
                  </View>
                  <Badge
                    label={flat.status === "pending_approval" ? "Pending" : flat.status}
                    tone={flat.status === "occupied" ? "success" : flat.status === "pending_approval" ? "warning" : "neutral"}
                    size="sm"
                  />
                  <IconButton icon={Edit3} accessibilityLabel={`Edit flat ${flat.number}`} onPress={() => onEditFlat(wing, flat)} />
                  <IconButton icon={Trash2} accessibilityLabel={`Delete flat ${flat.number}`} onPress={() => onDeleteFlat(flat)} />
                </View>
              ))}

              <Button label="Add flat(s)" icon={Plus} size="sm" variant="outline" onPress={() => onAddFlat(wing)} />
            </View>
          ))}
        </View>
      ) : null}

      <Button label="Add wing" icon={Plus} size="sm" variant="ghost" onPress={onAddWing} />
    </Card>
  );
}
