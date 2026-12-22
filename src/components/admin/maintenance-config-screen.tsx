import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Calculator, Plus } from "lucide-react-native";

import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Sheet } from "@/components/common/sheet";
import { SkeletonList } from "@/components/common/skeleton";
import { TextField } from "@/components/common/text-field";
import {
  useCreateMaintenanceConfiguration,
  useMaintenanceConfigurations,
  useSocietyHierarchy,
} from "@/features/flat-queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useToast } from "@/store/toast-store";
import type { MaintenanceConfiguration, SocietyBuilding } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate, titleCase } from "@/utils/format";

const scopes: { key: MaintenanceConfiguration["scope"]; label: string }[] = [
  { key: "society", label: "Society" },
  { key: "building", label: "Building" },
  { key: "wing", label: "Wing" },
  { key: "flat", label: "Flat" },
];

const calculationOptions = [
  { key: "fixed" as const, label: "Fixed monthly" },
  { key: "per_sqft" as const, label: "Per sq. ft." },
];

const areaOptions = [
  { key: "carpet" as const, label: "Carpet area" },
  { key: "builtup" as const, label: "Built-up area" },
];

export function MaintenanceConfigScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing } = useAppTheme();
  const toast = useToast();
  const query = useMaintenanceConfigurations();
  const hierarchyQuery = useSocietyHierarchy();
  const create = useCreateMaintenanceConfiguration();
  const [visible, setVisible] = useState(false);
  const [scope, setScope] = useState<MaintenanceConfiguration["scope"]>("society");
  const [buildingId, setBuildingId] = useState("");
  const [wingId, setWingId] = useState("");
  const [flatId, setFlatId] = useState("");
  const [bhkType, setBhkType] = useState("2 BHK");
  const [calculationType, setCalculationType] = useState<"fixed" | "per_sqft">("fixed");
  const [areaBasis, setAreaBasis] = useState<"carpet" | "builtup">("carpet");
  const [amount, setAmount] = useState("");
  const [parkingCharge, setParkingCharge] = useState("0");
  const [rentalPercent, setRentalPercent] = useState("0");
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [notice, setNotice] = useState<string | null>(null);

  const hierarchy = hierarchyQuery.data ?? [];
  const selectedBuilding = hierarchy.find((item) => item._id === buildingId);
  const selectedWing = selectedBuilding?.wings.find((item) => item._id === wingId);
  const targetId = scope === "flat" ? flatId : scope === "wing" ? wingId : scope === "building" ? buildingId : "";
  const targetName = useMemo(() => {
    if (scope === "building") return selectedBuilding?.name;
    if (scope === "wing") return selectedWing?.name;
    if (scope === "flat") return selectedWing?.flats.find((item) => item._id === flatId)?.number;
    return "Entire society";
  }, [flatId, scope, selectedBuilding, selectedWing]);

  const resetForm = () => {
    setScope("society");
    setBuildingId("");
    setWingId("");
    setFlatId("");
    setBhkType("2 BHK");
    setCalculationType("fixed");
    setAreaBasis("carpet");
    setAmount("");
    setParkingCharge("0");
    setRentalPercent("0");
    setEffectiveFrom(new Date().toISOString().slice(0, 10));
  };

  const save = () => {
    const monthlyAmount = Number(amount);
    const parking = Number(parkingCharge || 0);
    const rental = Number(rentalPercent || 0);
    if (!Number.isFinite(monthlyAmount) || monthlyAmount <= 0 || !bhkType.trim() || (scope !== "society" && !targetId)) {
      setNotice("Choose a target and enter a valid maintenance amount.");
      return;
    }
    if (!Number.isFinite(parking) || parking < 0 || !Number.isFinite(rental) || rental < 0 || rental > 100) {
      setNotice("Parking charge must be positive and rental surcharge must be between 0% and 100%.");
      return;
    }

    create.mutate(
      {
        scope,
        scopeId: targetId || undefined,
        bhkType: bhkType.trim(),
        amount: monthlyAmount,
        calculationType,
        areaBasis: calculationType === "per_sqft" ? areaBasis : null,
        parkingChargePerSlot: parking,
        rentalSurchargePercent: rental,
        effectiveFrom,
      },
      {
        onSuccess: () => {
          setNotice(`Maintenance rate saved for ${targetName ?? "the selected target"}.`);
          toast.add({ tone: "success", title: "Rate saved", message: `Maintenance rate saved for ${targetName ?? "the selected target"}.` });
          setVisible(false);
          resetForm();
        },
        onError: (error) => {
          const message = errorMessage(error);
          setNotice(message);
          toast.add({ tone: "error", title: "Could not save rate", message });
        },
      },
    );
  };

  return (
    <ScrollScreen
      refreshing={query.isRefetching || hierarchyQuery.isRefetching}
      onRefresh={() => {
        void query.refetch();
        void hierarchyQuery.refetch();
      }}
      header={
        <ScreenHeader
          showBack
          title="Maintenance rates"
          eyebrow="Administration"
          subtitle="Set flat, area, parking and rental-aware rates."
          onBack={onBack}
          right={<Button label="Add rate" icon={Plus} size="sm" fullWidth={false} onPress={() => setVisible(true)} />}
        />
      }
    >
      {notice ? <AlertBanner message={notice} tone={notice.includes("saved") ? "success" : "danger"} onDismiss={() => setNotice(null)} /> : null}
      <Card tone="primary" style={{ gap: spacing.sm }}>
        <AppText variant="body" weight="700">Rate priority</AppText>
        <AppText variant="bodySmall" color={colors.mutedForeground}>
          Flat → Wing → Building → Society. The most specific active rate is used for each flat when the monthly bill is created.
        </AppText>
      </Card>

      {query.isLoading ? <SkeletonList count={3} height={96} /> : query.isError ? <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} /> : query.data?.length === 0 ? (
        <Card><EmptyState icon={Calculator} title="No rates configured" description="Start with a society rate, then add overrides for specific flats or areas." actionLabel="Add rate" onAction={() => setVisible(true)} /></Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          {query.data?.map((config) => <RateCard key={config._id} config={config} />)}
        </View>
      )}

      <Sheet visible={visible} onClose={() => !create.isPending && setVisible(false)} title="Add maintenance rate" description="Choose exactly which flats or property type this rate applies to.">
        <SegmentedControl options={scopes} value={scope} onChange={(next) => { setScope(next); setBuildingId(""); setWingId(""); setFlatId(""); }} />
        {scope !== "society" ? <HierarchyTargetPicker scope={scope} hierarchy={hierarchy} buildingId={buildingId} wingId={wingId} flatId={flatId} onBuildingChange={(id) => { setBuildingId(id); setWingId(""); setFlatId(""); }} onWingChange={(id) => { setWingId(id); setFlatId(""); }} onFlatChange={setFlatId} /> : null}
        <TextField label="Property type" value={bhkType} onChangeText={setBhkType} placeholder="1 RK, 1 BHK, 2 BHK" />
        <SegmentedControl options={calculationOptions} value={calculationType} onChange={setCalculationType} />
        {calculationType === "per_sqft" ? <SegmentedControl options={areaOptions} value={areaBasis} onChange={setAreaBasis} /> : null}
        <TextField label={calculationType === "per_sqft" ? "Rate (₹ / sq. ft.)" : "Monthly amount (₹)"} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={calculationType === "per_sqft" ? "2.50" : "2500"} />
        <TextField label="Parking charge per slot (₹)" value={parkingCharge} onChangeText={setParkingCharge} keyboardType="decimal-pad" placeholder="0" />
        <TextField label="Rental surcharge (%)" value={rentalPercent} onChangeText={setRentalPercent} keyboardType="decimal-pad" placeholder="0" />
        <TextField label="Effective from (YYYY-MM-DD)" value={effectiveFrom} onChangeText={setEffectiveFrom} placeholder="2026-12-01" />
        {create.isError ? <AlertBanner tone="danger" message={errorMessage(create.error)} /> : null}
        <Button label="Save rate" loading={create.isPending} disabled={!amount.trim() || !bhkType.trim() || (scope !== "society" && !targetId)} onPress={save} />
      </Sheet>
    </ScrollScreen>
  );
}

function HierarchyTargetPicker({
  scope,
  hierarchy,
  buildingId,
  wingId,
  flatId,
  onBuildingChange,
  onWingChange,
  onFlatChange,
}: {
  scope: Exclude<MaintenanceConfiguration["scope"], "society">;
  hierarchy: SocietyBuilding[];
  buildingId: string;
  wingId: string;
  flatId: string;
  onBuildingChange: (id: string) => void;
  onWingChange: (id: string) => void;
  onFlatChange: (id: string) => void;
}) {
  const { colors, spacing } = useAppTheme();
  const building = hierarchy.find((item) => item._id === buildingId);
  const wing = building?.wings.find((item) => item._id === wingId);

  return (
    <View style={{ gap: spacing.sm }}>
      <TargetChips label="Building" options={hierarchy.filter((item) => item.active).map((item) => ({ id: item._id, label: item.name }))} value={buildingId} onChange={onBuildingChange} />
      {(scope === "wing" || scope === "flat") && building ? <TargetChips label="Wing" options={building.wings.filter((item) => item.active).map((item) => ({ id: item._id, label: item.name }))} value={wingId} onChange={onWingChange} /> : null}
      {scope === "flat" && wing ? <TargetChips label="Flat" options={wing.flats.filter((item) => item.active).map((item) => ({ id: item._id, label: `${item.number} · ${item.bhkType}` }))} value={flatId} onChange={onFlatChange} /> : null}
      {!building ? <AppText variant="caption" color={colors.mutedForeground}>Select a building to continue.</AppText> : null}
      {scope === "flat" && building && !wing ? <AppText variant="caption" color={colors.mutedForeground}>Select a wing to choose a flat.</AppText> : null}
    </View>
  );
}

function TargetChips({ label, options, value, onChange }: { label: string; options: { id: string; label: string }[]; value: string; onChange: (id: string) => void }) {
  const { colors, spacing, radius } = useAppTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="micro" weight="600" color={colors.mutedForeground}>{label}</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
        {options.map((option) => {
          const active = option.id === value;
          return <Pressable key={option.id} onPress={() => onChange(option.id)} style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primarySoft : colors.card }}><AppText variant="caption" weight={active ? "700" : "500"} color={active ? colors.primary : colors.foreground}>{option.label}</AppText></Pressable>;
        })}
      </ScrollView>
    </View>
  );
}

function RateCard({ config }: { config: MaintenanceConfiguration }) {
  const { colors, spacing } = useAppTheme();
  const details = [
    config.calculationType === "per_sqft" ? `${titleCase(config.areaBasis ?? "area")} based` : "Fixed monthly",
    config.parkingChargePerSlotPaise ? `Parking ${formatCurrency(config.parkingChargePerSlotPaise / 100)}/slot` : "No parking charge",
    config.rentalSurchargePercent ? `Rent +${config.rentalSurchargePercent}%` : "No rental surcharge",
  ];
  return <Card style={{ gap: spacing.xs }}><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><AppText variant="body" weight="700">{config.bhkType}</AppText><Badge label={titleCase(config.scope)} tone={config.scope === "flat" ? "success" : "info"} /></View><AppText variant="title" weight="700">{formatCurrency(config.amountPaise / 100)}{config.calculationType === "per_sqft" ? " / sq. ft." : " / month"}</AppText><AppText variant="caption" color={colors.mutedForeground}>{details.join(" · ")}</AppText><AppText variant="micro" color={colors.mutedForeground}>Effective {formatDate(config.effectiveFrom)}{config.scopeId ? ` · Target ${config.scopeId}` : " · Entire society"}</AppText></Card>;
}
