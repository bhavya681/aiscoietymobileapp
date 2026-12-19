import { useLocalSearchParams, useRouter } from "expo-router";

import { MaintenancePricingEditorScreen } from "@/components/admin/maintenance-pricing-editor-screen";

export default function EditPricingRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const planId = params.id;

  if (!planId) {
    return <MaintenancePricingEditorScreen onBack={() => router.replace("/admin/pricing" as never)} />;
  }

  return (
    <MaintenancePricingEditorScreen
      planId={planId}
      onBack={() => router.replace(`/admin/pricing/${planId}` as never)}
    />
  );
}