import { useRouter } from "expo-router";

import { MaintenancePricingScreen } from "@/components/admin/maintenance-pricing-screen";

export default function PricingListRoute() {
  const router = useRouter();
  return <MaintenancePricingScreen onBack={() => router.replace("/admin?mode=society")} />;
}