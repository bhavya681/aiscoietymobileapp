import { useRouter } from "expo-router";
import { Pencil, Plus, Scale } from "lucide-react-native";
import { View } from "react-native";

import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { IconButton } from "@/components/common/misc";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SkeletonList } from "@/components/common/skeleton";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { usePricingPlans } from "@/features/maintenance-pricing/queries";
import type { PlanStatus, PlanSummary } from "@/api/pricing";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { StatusTone } from "@/utils/format";
import { errorMessage } from "@/utils/errors";
import { formatDate, titleCase } from "@/utils/format";

function statusTone(status: PlanStatus): StatusTone {
  if (status === "active") return "success";
  if (status === "draft") return "warning";
  return "neutral";
}

export function MaintenancePricingScreen({ onBack }: { onBack: () => void }) {
  const router = useRouter();
  const query = usePricingPlans();
  const { colors, spacing } = useAppTheme();

  const plans = query.data ?? [];
  const activeCount = plans.filter((plan) => plan.status === "active").length;
  const draftCount = plans.filter((plan) => plan.status === "draft" || plan.draftVersion).length;

  return (
    <ScrollScreen
      refreshing={query.isRefetching}
      onRefresh={() => query.refetch()}
      header={
        <ScreenHeader
          showBack
          title="Maintenance pricing"
          eyebrow="Administration"
          subtitle="Versioned plans, rules and calculation previews"
          onBack={onBack}
          right={
            <Button
              label="New plan"
              icon={Plus}
              size="sm"
              onPress={() => router.push("/admin/pricing/create" as never)}
            />
          }
        />
      }
    >
      {query.isLoading ? (
        <SkeletonList count={3} height={118} />
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />
      ) : plans.length === 0 ? (
        <Card>
          <EmptyState
            icon={Scale}
            title="No pricing plans yet"
            description="Create a versioned plan to calculate maintenance, parking and rental surcharges."
            actionLabel="Create plan"
            onAction={() => router.push("/admin/pricing/create" as never)}
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.sm }}>
          <Card tone="primary" style={{ gap: spacing.xs }}>
            <AppText variant="body" weight="700">
              {activeCount} active · {draftCount} with draft
            </AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              Draft versions never affect bills until activated.
            </AppText>
          </Card>

          {plans.map((plan) => (
            <PlanCard
              key={plan._id}
              plan={plan}
              onOpen={() => router.push(`/admin/pricing/${plan._id}` as never)}
              onEdit={() => router.push(`/admin/pricing/${plan._id}/edit` as never)}
            />
          ))}
        </View>
      )}
    </ScrollScreen>
  );
}

function PlanCard({
  plan,
  onOpen,
  onEdit,
}: {
  plan: PlanSummary;
  onOpen: () => void;
  onEdit: () => void;
}) {
  const { colors, spacing } = useAppTheme();
  const current = plan.currentVersion;
  const draft = plan.draftVersion;

  return (
    <Card onPress={onOpen} style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: spacing.sm }}>
        <View style={{ flex: 1, gap: 3 }}>
          <AppText variant="body" weight="700" numberOfLines={2}>
            {plan.name}
          </AppText>
          <AppText variant="caption" color={colors.mutedForeground} numberOfLines={2}>
            {plan.description || "No description"}
          </AppText>
        </View>
        <Badge label={titleCase(plan.status)} tone={statusTone(plan.status)} />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>
        <Badge label={`Version ${current?.version ?? plan.currentVersionNumber}`} tone="neutral" />
        {draft ? <Badge label={`Draft v${draft.version}`} tone="warning" /> : null}
        <Badge label={`${current?.ruleCount ?? 0} rules`} tone="info" />
      </View>

      <AppText variant="caption" color={colors.mutedForeground}>
        Effective {formatDate(plan.effectiveFrom)}
        {plan.effectiveTo ? ` → ${formatDate(plan.effectiveTo)}` : " → ongoing"}
      </AppText>

      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: spacing.xs }}>
        <IconButton icon={Scale} onPress={onOpen} accessibilityLabel="View pricing plan" size={36} />
        <IconButton icon={Pencil} onPress={onEdit} accessibilityLabel="Edit pricing plan" size={36} />
      </View>
    </Card>
  );
}