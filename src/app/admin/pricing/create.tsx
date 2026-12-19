import { useRouter } from "expo-router";

import { MaintenancePricingEditorScreen } from "@/components/admin/maintenance-pricing-editor-screen";

export default function CreatePricingRoute() {
  const router = useRouter();
  return <MaintenancePricingEditorScreen onBack={() => router.replace("/admin/pricing" as never)} />;
}