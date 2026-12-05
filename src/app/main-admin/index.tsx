import { useQuery } from "@tanstack/react-query";
import { getPlatformDashboard } from "@/api/platform";
import { Card } from "@/components/common/card";
import { AppText } from "@/components/common/app-text";
import { Screen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";

export default function MainAdminScreen() {
  const { data, isLoading } = useQuery({
    queryKey: ["platform", "dashboard"],
    queryFn: getPlatformDashboard,
  });

  return (
    <Screen>
      <ScreenHeader title="Main Admin" />
      <Card>
        <AppText>Platform dashboard</AppText>
        {isLoading ? <AppText>Loading...</AppText> : null}
        <AppText>{JSON.stringify(data ?? {})}</AppText>
      </Card>
    </Screen>
  );
}