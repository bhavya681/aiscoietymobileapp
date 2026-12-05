import { Redirect } from "expo-router";

import { Screen } from "@/components/common/screen";
import { BootSkeleton } from "@/components/common/skeleton";
import { useAuthStore } from "@/store/auth-store";

export default function Index() {
  const status = useAuthStore((s) => s.status);
  const hydrated = useAuthStore((s) => s.hydrated);
  const user = useAuthStore((s) => s.user);

  if (!hydrated || status === "loading") {
    return (
      <Screen>
        <BootSkeleton />
      </Screen>
    );
  }

  if (status !== "authenticated") {
    return <Redirect href="/(auth)/login" />;
  }

  if ((user?.societies?.length ?? 0) === 0) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)" />;
}
