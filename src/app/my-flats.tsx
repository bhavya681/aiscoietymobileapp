import { useRouter } from "expo-router";
import { Building2, Check, Home, Plus, RefreshCw } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SkeletonList } from "@/components/common/skeleton";
import { Sheet } from "@/components/common/sheet";
import { SegmentedControl } from "@/components/common/segmented-control";
import { useFlatAssociations, useMyFlats, useRequestFlatAssociation, useSetActiveFlat, useSocietyHierarchy } from "@/features/flat-queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import type { AssociationRelationship, MaintenanceRecord, MyFlat, SocietyFlat } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate, titleCase } from "@/utils/format";

const RELATIONSHIPS: { key: AssociationRelationship; label: string }[] = [
  { key: "owner", label: "Owner" },
  { key: "tenant", label: "Tenant" },
  { key: "family_member", label: "Family member" },
  { key: "authorized_occupant", label: "Authorized occupant" },
];

function flatParts(flat: MyFlat) {
  const building = typeof flat.flatId.buildingId === "object" ? flat.flatId.buildingId.name : flat.buildingName;
  const wing = typeof flat.flatId.wingId === "object" ? flat.flatId.wingId.name : flat.wingName;
  return { building: building ?? "", wing: wing ?? "" };
}

export default function MyFlatsScreen() {
  const router = useRouter();
  const { spacing } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const flatsQuery = useMyFlats();
  const associationsQuery = useFlatAssociations();
  const hierarchyQuery = useSocietyHierarchy(false);
  const setActive = useSetActiveFlat();
  const request = useRequestFlatAssociation();
  const [requestVisible, setRequestVisible] = useState(false);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [selectedWingId, setSelectedWingId] = useState<string | null>(null);
  const [selectedFlatId, setSelectedFlatId] = useState<string | null>(null);
  const [relationship, setRelationship] = useState<AssociationRelationship>("owner");
  const [notice, setNotice] = useState<string | null>(null);

  const approvedFlats = flatsQuery.data?.flats ?? [];
  const maintenanceByFlat = new Map<string, MaintenanceRecord[]>();
  for (const record of flatsQuery.data?.maintenance ?? []) {
    if (!record.flatId) continue;
    maintenanceByFlat.set(record.flatId, [...(maintenanceByFlat.get(record.flatId) ?? []), record]);
  }
  const associations = associationsQuery.data ?? flatsQuery.data?.associations ?? [];
  const storedActiveFlatId = user?.activeFlatId;
  const activeFlatId = storedActiveFlatId && approvedFlats.some((flat) => flat.flatId._id === storedActiveFlatId)
    ? storedActiveFlatId
    : approvedFlats[0]?.flatId?._id ?? null;
  const hierarchy = hierarchyQuery.data ?? [];
  const selectedBuilding = hierarchy.find((building) => building._id === selectedBuildingId);
  const selectedWing = selectedBuilding?.wings.find((wing) => wing._id === selectedWingId);
  const availableFlats = selectedWing?.flats.filter((flat) => flat.active) ?? [];
  const pending = associations.filter((association) => association.status === "pending");
  const rejected = associations.filter((association) => association.status === "rejected");

  const openRequest = () => {
    setNotice(null);
    setSelectedBuildingId(null);
    setSelectedWingId(null);
    setSelectedFlatId(null);
    if (!hierarchyQuery.data) void hierarchyQuery.refetch();
    setRequestVisible(true);
  };

  const submitRequest = () => {
    if (!selectedFlatId) return;
    request.mutate(
      { flatId: selectedFlatId, relationship },
      {
        onSuccess: () => {
          setRequestVisible(false);
          setNotice("Your flat request was sent for admin approval.");
        },
      }
    );
  };

  const refresh = () => {
    void Promise.all([flatsQuery.refetch(), associationsQuery.refetch()]);
  };

  return (
    <>
      <ScrollScreen refreshing={flatsQuery.isRefetching || associationsQuery.isRefetching} onRefresh={refresh}>
        <ScreenHeader
          showBack
          title="My flats"
          eyebrow="Home context"
          subtitle="Switch the flat used for your bills, dues and payments."
          right={<Button label="Add" icon={Plus} size="sm" fullWidth={false} onPress={openRequest} />}
        />

        {notice ? <AlertBanner tone="success" message={notice} onDismiss={() => setNotice(null)} /> : null}
        {flatsQuery.isError && approvedFlats.length === 0 ? (
          <ErrorState message={errorMessage(flatsQuery.error)} onRetry={() => flatsQuery.refetch()} />
        ) : flatsQuery.isLoading && approvedFlats.length === 0 ? (
          <SkeletonList count={3} height={142} />
        ) : approvedFlats.length === 0 ? (
          <Card><EmptyState icon={Home} title="No approved flats yet" description="Request an association with a flat and your society admin will review it." actionLabel="Request a flat" onAction={openRequest} /></Card>
        ) : (
          <View style={{ gap: spacing.md }}>
            {approvedFlats.map((flat) => (
              <FlatCard key={flat._id} flat={flat} maintenance={maintenanceByFlat.get(flat.flatId._id) ?? []} active={flat.flatId._id === activeFlatId} switching={setActive.isPending && setActive.variables === flat.flatId._id} onSelect={() => {
                if (flat.flatId._id === activeFlatId || setActive.isPending) return;
                setActive.mutate(flat.flatId._id, { onSuccess: async () => { await refreshProfile(); setNotice(`Flat ${flat.flatId.number} is now active.`); } });
              }} onPayments={() => router.push("/(tabs)/payments")} />
            ))}
          </View>
        )}

        {pending.length > 0 ? (
          <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
            <AppText variant="heading">Pending requests</AppText>
            {pending.map((association) => <AssociationCard key={association._id} association={association} />)}
          </View>
        ) : null}

        {rejected.length > 0 ? (
          <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
            <AppText variant="heading">Needs attention</AppText>
            {rejected.map((association) => <AssociationCard key={association._id} association={association} />)}
          </View>
        ) : null}
      </ScrollScreen>

      <Sheet visible={requestVisible} onClose={() => !request.isPending && setRequestVisible(false)} title="Request a flat" description="Choose the flat and relationship you want your society admin to review.">
        {hierarchyQuery.isLoading ? <SkeletonList count={3} height={52} /> : hierarchy.length === 0 ? <EmptyState icon={Building2} title="No flats available" description="Ask your society admin to add the society structure first." /> : (
          <>
            <OptionList label="Building" options={hierarchy.map((building) => ({ id: building._id, label: building.name }))} value={selectedBuildingId} onChange={(id) => { setSelectedBuildingId(id); setSelectedWingId(null); setSelectedFlatId(null); }} />
            {selectedBuilding ? <OptionList label="Wing" options={selectedBuilding.wings.filter((wing) => wing.active).map((wing) => ({ id: wing._id, label: wing.name }))} value={selectedWingId} onChange={(id) => { setSelectedWingId(id); setSelectedFlatId(null); }} /> : null}
            {selectedWing ? <OptionList label="Flat" options={availableFlats.map((flat) => ({ id: flat._id, label: `${flat.number} · ${flat.bhkType}`, disabled: flat.status !== "vacant" }))} value={selectedFlatId} onChange={setSelectedFlatId} /> : null}
            <SegmentedControl options={RELATIONSHIPS} value={relationship} onChange={setRelationship} />
            {request.isError ? <AlertBanner tone="danger" message={errorMessage(request.error)} /> : null}
            <Button label="Submit request" icon={Check} onPress={submitRequest} loading={request.isPending} disabled={!selectedFlatId || request.isPending} />
          </>
        )}
      </Sheet>
    </>
  );
}

function FlatCard({ flat, maintenance, active, switching, onSelect, onPayments }: { flat: MyFlat; maintenance: MaintenanceRecord[]; active: boolean; switching: boolean; onSelect: () => void; onPayments: () => void }) {
  const { colors, spacing, radius } = useAppTheme();
  const parts = flatParts(flat);
  return (
    <Card tone={active ? "primary" : "default"} style={{ gap: spacing.md, borderColor: active ? colors.primary : colors.border }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.md }}>
        <View style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: active ? colors.primary : colors.primarySoft, borderRadius: radius.md }}><Home size={21} color={active ? colors.primaryForeground : colors.primary} /></View>
        <View style={{ flex: 1, gap: 4 }}><AppText variant="heading">Flat {flat.flatId.number}</AppText><AppText variant="caption" color={colors.mutedForeground}>{[parts.building, parts.wing, flat.flatId.bhkType].filter(Boolean).join(" · ")}</AppText></View>
        <Badge label={active ? "Active" : titleCase(flat.flatId.status)} tone={active ? "success" : "neutral"} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.md }}><AppText variant="caption" color={colors.mutedForeground}>{titleCase(flat.relationship)}</AppText><AppText variant="caption" color={colors.mutedForeground}>{flat.isPrimary ? "Primary occupant" : "Associated flat"}</AppText></View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border }}><AppText variant="caption" color={colors.mutedForeground}>Pending maintenance</AppText><AppText variant="bodySmall" weight="700" color={maintenance.some((item) => item.status === "pending" || item.status === "overdue") ? colors.warning : colors.success}>{maintenance.length > 0 ? formatCurrency(maintenance.reduce((sum, item) => sum + Number(item.pendingAmount ?? 0), 0)) : "No current bill"}</AppText></View>
      <View style={{ flexDirection: "row", gap: spacing.sm }}><Button label={active ? "Current flat" : "Make active"} icon={active ? Check : Home} size="sm" variant={active ? "secondary" : "primary"} onPress={onSelect} loading={switching} disabled={active || switching} /><Button label="Payments" icon={RefreshCw} size="sm" variant="outline" onPress={onPayments} /></View>
    </Card>
  );
}

function AssociationCard({ association }: { association: { _id: string; flatId: SocietyFlat | string; relationship: AssociationRelationship; status: string; remarks?: string; createdAt?: string; requestedAt?: string } }) {
  const { colors, spacing } = useAppTheme();
  const flat = typeof association.flatId === "string" ? association.flatId : `Flat ${association.flatId.number}`;
  return <Card style={{ gap: spacing.xs }}><View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}><AppText variant="bodySmall" weight="600">{flat}</AppText><Badge label={titleCase(association.status)} tone={association.status === "rejected" ? "danger" : "warning"} /></View><AppText variant="caption" color={colors.mutedForeground}>{titleCase(association.relationship)} · Requested {formatDate(association.requestedAt ?? association.createdAt)}</AppText>{association.remarks ? <AppText variant="caption" color={colors.destructive}>{association.remarks}</AppText> : null}</Card>;
}

function OptionList({ label, options, value, onChange }: { label: string; options: { id: string; label: string; disabled?: boolean }[]; value: string | null; onChange: (id: string) => void }) {
  const { colors, spacing, radius } = useAppTheme();
  return <View style={{ gap: spacing.xs }}><AppText variant="label" weight="600">{label}</AppText><View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>{options.map((option) => <Pressable key={option.id} disabled={option.disabled} onPress={() => onChange(option.id)} accessibilityRole="button" accessibilityState={{ selected: value === option.id, disabled: option.disabled }} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: value === option.id ? colors.primary : colors.border, backgroundColor: value === option.id ? colors.primarySoft : option.disabled ? colors.muted : colors.card, opacity: option.disabled ? 0.5 : 1 }}><AppText variant="bodySmall" weight={value === option.id ? "700" : "500"}>{option.label}</AppText></Pressable>)}</View></View>;
}
