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
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { SkeletonList } from "@/components/common/skeleton";
import { useStructureMutations, useSocietyHierarchy } from "@/features/flat-queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { SocietyBuilding, SocietyFlat, SocietyWing } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { SmartStructureSetupScreen } from "@/components/admin/smart-structure-setup-screen";

type Editor = { kind: "building" | "wing" | "flat"; id?: string; parentId?: string } | null;

export function SocietyStructureScreen({ onBack, onOpenRequests }: { onBack: () => void; onOpenRequests?: () => void }) {
  const { colors, spacing } = useAppTheme();
  const query = useSocietyHierarchy();
  const mutations = useStructureMutations();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [editor, setEditor] = useState<Editor>(null);
  const [name, setName] = useState("");
  const [bhkType, setBhkType] = useState("2 BHK");
  const [carpetArea, setCarpetArea] = useState("");
  const [bulkNumbers, setBulkNumbers] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [smartSetup, setSmartSetup] = useState(false);

  const openEditor = (next: NonNullable<Editor>, initial?: { name?: string; bhkType?: string; carpetArea?: number | null }) => {
    setEditor(next);
    setName(initial?.name ?? "");
    setBhkType(initial?.bhkType ?? "2 BHK");
    setCarpetArea(initial?.carpetArea == null ? "" : String(initial.carpetArea));
    setBulkNumbers("");
  };

  const closeEditor = () => {
    if (mutations.createBuilding.isPending || mutations.createWing.isPending || mutations.createFlats.isPending || mutations.updateFlat.isPending) return;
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
    const items = bulkNumbers.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((number) => ({ number, bhkType: bhkType.trim(), ...(carpetArea.trim() ? { carpetArea: Number(carpetArea) } : {}) }));
    if (!editor.parentId || items.length === 0) return;
    const input = items.length === 1 ? items[0] : { flats: items };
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
          {query.data?.map((building) => <BuildingRow key={building._id} building={building} expanded={expanded[building._id] ?? true} onToggle={() => setExpanded((current) => ({ ...current, [building._id]: !current[building._id] }))} onEdit={() => openEditor({ kind: "building", id: building._id }, building)} onDelete={() => remove("building", building._id, "Building")} onAddWing={() => openEditor({ kind: "wing", parentId: building._id })} onEditWing={(wing) => openEditor({ kind: "wing", id: wing._id }, wing)} onDeleteWing={(wing) => remove("wing", wing._id, "Wing")} onAddFlat={(wing) => openEditor({ kind: "flat", parentId: wing._id })} onDeleteFlat={(flat) => remove("flat", flat._id, `Flat ${flat.number}`)} />)}
        </ScrollView>
      )}
      <Sheet visible={Boolean(editor)} onClose={closeEditor} title={editor?.kind === "building" ? "Building" : editor?.kind === "wing" ? "Wing" : "Add flats"} description={editor?.kind === "flat" ? "Enter one flat number per line for bulk creation." : "Keep names short and easy to recognise on mobile."}>
        {editor?.kind !== "flat" ? <TextField label={`${editor?.kind === "building" ? "Building" : "Wing"} name`} value={name} onChangeText={setName} placeholder={editor?.kind === "building" ? "Tower A" : "Ground floor wing"} /> : <><TextField label="Flat numbers" value={bulkNumbers} onChangeText={setBulkNumbers} placeholder={'A-101\nA-102\nA-103'} multiline /><TextField label="BHK type" value={bhkType} onChangeText={setBhkType} placeholder="2 BHK" /><TextField label="Carpet area (sq ft, optional)" value={carpetArea} onChangeText={setCarpetArea} keyboardType="decimal-pad" placeholder="850" /></>}
        {editor?.kind === "flat" && bulkNumbers.trim() === "" ? <AppText variant="caption" color={colors.warning}>Add at least one flat number.</AppText> : null}
        <Button label="Save changes" onPress={save} loading={mutations.createBuilding.isPending || mutations.updateBuilding.isPending || mutations.createWing.isPending || mutations.updateWing.isPending || mutations.createFlats.isPending} disabled={editor?.kind === "flat" ? !bulkNumbers.trim() : !name.trim()} />
      </Sheet>
    </View>
  );
}

function BuildingRow({ building, expanded, onToggle, onEdit, onDelete, onAddWing, onEditWing, onDeleteWing, onAddFlat, onDeleteFlat }: { building: SocietyBuilding; expanded: boolean; onToggle: () => void; onEdit: () => void; onDelete: () => void; onAddWing: () => void; onEditWing: (wing: SocietyWing) => void; onDeleteWing: (wing: SocietyWing) => void; onAddFlat: (wing: SocietyWing) => void; onDeleteFlat: (flat: SocietyFlat) => void }) {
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
                      {flat.bhkType}{flat.carpetArea ? ` · ${flat.carpetArea} sq ft` : ""}
                    </AppText>
                  </View>
                  <Badge
                    label={flat.status === "pending_approval" ? "Pending" : flat.status}
                    tone={flat.status === "occupied" ? "success" : flat.status === "pending_approval" ? "warning" : "neutral"}
                    size="sm"
                  />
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
