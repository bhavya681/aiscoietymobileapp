import { useLocalSearchParams, useRouter } from "expo-router";

import { ErrorState } from "@/components/common/error-state";
import { MaintenancePricingDetailScreen } from "@/components/admin/maintenance-pricing-detail-screen";

export default function PricingDetailRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const planId = params.id;

  if (!planId) {
    return <ErrorState message="Missing pricing plan id." />;
  }

  return (
    <MaintenancePricingDetailScreen
      planId={planId}
      onBack={() => router.replace("/admin/pricing" as never)}
    />
  );
}