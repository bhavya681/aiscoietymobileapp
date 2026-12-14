import { Building2, Home, KeyRound, Search, UserRound } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { getJoinSocietyPreview, type JoinSocietyPreview } from "@/api/societies";
import { AlertBanner } from "@/components/common/alert-banner";
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeader } from "@/components/common/section-header";
import { SegmentedControl } from "@/components/common/segmented-control";
import { TextField } from "@/components/common/text-field";
import { useAppTheme } from "@/hooks/use-app-theme";
import type { AssociationRelationship } from "@/types/api";
import { errorMessage } from "@/utils/errors";

const RELATIONSHIPS: { key: AssociationRelationship; label: string }[] = [
  { key: "owner", label: "Owner" },
  { key: "tenant", label: "Tenant" },
  { key: "family_member", label: "Family member" },
  { key: "authorized_occupant", label: "Other occupant" },
];

export type JoinSocietySelection = {
  flatId?: string;
  relationship?: AssociationRelationship;
  requestedRole?: string;
  reason?: string;
  details?: Record<string, unknown>;
};

export function JoinSocietyPicker({
  inviteCode,
  onInviteCodeChange,
  onSelectionChange,
}: {
  inviteCode: string;
  onInviteCodeChange: (value: string) => void;
  onSelectionChange: (selection: JoinSocietySelection | null) => void;
}) {
  const { colors, spacing, radius } = useAppTheme();
  const [preview, setPreview] = useState<JoinSocietyPreview | null>(null);
  const [buildingId, setBuildingId] = useState<string | null>(null);
  const [wingId, setWingId] = useState<string | null>(null);
  const [flatId, setFlatId] = useState<string | null>(null);
  const [relationship, setRelationship] = useState<AssociationRelationship>("owner");
  const [joiningType, setJoiningType] = useState<"resident" | "role">("resident");
  const [requestedRole, setRequestedRole] = useState("watchman");
  const [reason, setReason] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [patrolArea, setPatrolArea] = useState("");
  const [shiftName, setShiftName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedBuilding = preview?.hierarchy.find((building) => building._id === buildingId);
  const selectedWing = selectedBuilding?.wings.find((wing) => wing._id === wingId);

  const findSociety = async () => {
    const code = inviteCode.trim().toUpperCase();
    if (!code) {
      setError("Enter the society invite code first.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await getJoinSocietyPreview(code);
      setPreview(result);
      setBuildingId(null);
      setWingId(null);
      setFlatId(null);
      onSelectionChange(null);
    } catch (e) {
      setPreview(null);
      setError(errorMessage(e));
      onSelectionChange(null);
    } finally {
      setLoading(false);
    }
  };

  const changeCode = (value: string) => {
    setPreview(null);
    setBuildingId(null);
    setWingId(null);
    setFlatId(null);
    setError(null);
    onSelectionChange(null);
    onInviteCodeChange(value.toUpperCase());
  };

  const chooseFlat = (nextFlatId: string) => {
    setFlatId(nextFlatId);
    if (joiningType === "resident") onSelectionChange({ flatId: nextFlatId, relationship });
  };

  const chooseRelationship = (next: AssociationRelationship) => {
    setRelationship(next);
    if (flatId && joiningType === "resident") onSelectionChange({ flatId, relationship: next });
  };

  const changeJoiningType = (next: "resident" | "role") => {
    setJoiningType(next);
    if (next === "role") onSelectionChange({ requestedRole, reason });
    else if (flatId) onSelectionChange({ flatId, relationship });
    else onSelectionChange(null);
  };

  const roleSelection = (role = requestedRole, nextReason = reason) => ({ requestedRole: role, reason: nextReason, details: { employeeId, patrolArea, shiftName } });

  return (
    <View style={{ gap: spacing.md }}>
      <TextField
        label="Society invite code"
        icon={KeyRound}
        value={inviteCode}
        onChangeText={changeCode}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="A1B2C3D4"
      />
      <Button label="Find society & flats" icon={Search} variant="outline" loading={loading} onPress={() => void findSociety()} />
      {error ? <AlertBanner tone="danger" message={error} onDismiss={() => setError(null)} /> : null}

      {preview ? (
        <Card style={{ gap: spacing.md, backgroundColor: colors.primarySoft, borderColor: colors.primary + "35" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Building2 size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <AppText variant="bodySmall" weight="700">{preview.society.name}</AppText>
              <AppText variant="caption" color={colors.mutedForeground}>Choose your building, wing and flat. Admin approval is required.</AppText>
            </View>
            <Badge label="Approval required" tone="warning" dot={false} />
          </View>
          <SegmentedControl options={[{ key: "resident" as const, label: "Join as resident" }, { key: "role" as const, label: "Apply for a role" }]} value={joiningType} onChange={changeJoiningType} />
          {joiningType === "role" ? <View style={{ gap: spacing.md }}><SectionHeader title="Requested society role" /><View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>{["chairman", "secretary", "treasurer", "accountant", "internal_auditor", "external_auditor", "watchman"].map((role) => <Choice key={role} label={role.replaceAll("_", " ")} active={requestedRole === role} onPress={() => { setRequestedRole(role); onSelectionChange(roleSelection(role)); }} colors={colors} radius={radius} />)}</View><TextField label="Why are you requesting this role?" value={reason} onChangeText={(value) => { setReason(value); onSelectionChange(roleSelection(requestedRole, value)); }} placeholder="Add a short reason" multiline />{requestedRole === "watchman" ? <View style={{ gap: spacing.md }}><TextField label="Employee ID (optional)" value={employeeId} onChangeText={(value) => { setEmployeeId(value); onSelectionChange({ ...roleSelection(), details: { employeeId: value, patrolArea, shiftName } }); }} placeholder="WM-102" /><TextField label="Security area" value={patrolArea} onChangeText={(value) => { setPatrolArea(value); onSelectionChange({ ...roleSelection(), details: { employeeId, patrolArea: value, shiftName } }); }} placeholder="Main gate / Tower A" /><TextField label="Shift" value={shiftName} onChangeText={(value) => { setShiftName(value); onSelectionChange({ ...roleSelection(), details: { employeeId, patrolArea, shiftName: value } }); }} placeholder="Day shift" /></View> : null}</View> : null}
          {joiningType === "role" ? null : <>
          <SectionHeader title="Building" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            {preview.hierarchy.map((building) => <Choice key={building._id} label={building.name} active={building._id === buildingId} onPress={() => { setBuildingId(building._id); setWingId(null); setFlatId(null); onSelectionChange(null); }} colors={colors} radius={radius} />)}
          </View>
          {selectedBuilding ? <>
            <SectionHeader title="Wing" />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
              {selectedBuilding.wings.map((wing) => <Choice key={wing._id} label={wing.name} active={wing._id === wingId} onPress={() => { setWingId(wing._id); setFlatId(null); onSelectionChange(null); }} colors={colors} radius={radius} />)}
            </View>
          </> : null}
          {selectedWing ? <>
            <SectionHeader title="Flat" />
            {selectedWing.flats.length === 0 ? <EmptyState icon={Home} title="No active flats" description="Ask the society admin to add flats in this wing." compact /> : <View style={{ gap: spacing.xs }}>{selectedWing.flats.map((flat) => <Pressable key={flat._id} onPress={() => chooseFlat(flat._id)} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: flat._id === flatId ? colors.primary : colors.border, backgroundColor: flat._id === flatId ? colors.primarySoft : colors.card }}><Home size={16} color={flat._id === flatId ? colors.primary : colors.mutedForeground} /><View style={{ flex: 1 }}><AppText variant="bodySmall" weight="700">Flat {flat.number}</AppText><AppText variant="caption" color={colors.mutedForeground}>{flat.bhkType}</AppText></View>{flat._id === flatId ? <Badge label="Selected" tone="success" dot={false} /> : null}</Pressable>)}</View>}
          </> : null}
          {flatId ? <>
            <SectionHeader title="Your relationship to this flat" />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.xs }}>{RELATIONSHIPS.map((item) => <Choice key={item.key} label={item.label} active={relationship === item.key} onPress={() => chooseRelationship(item.key)} colors={colors} radius={radius} icon={UserRound} />)}</View>
          </> : null}
          </>}
        </Card>
      ) : null}
    </View>
  );
}

function Choice({ label, active, onPress, colors, radius, icon: Icon }: { label: string; active: boolean; onPress: () => void; colors: ReturnType<typeof useAppTheme>["colors"]; radius: ReturnType<typeof useAppTheme>["radius"]; icon?: typeof Building2 }) {
  return <Pressable onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary : colors.card }}><>{Icon ? <Icon size={14} color={active ? colors.primaryForeground : colors.mutedForeground} /> : null}</><AppText variant="caption" weight="600" color={active ? colors.primaryForeground : colors.foreground}>{label}</AppText></Pressable>;
}
