import { useEffect, useState } from "react";
import { FileCheck2, History, Landmark, ReceiptText, RefreshCw, Wallet } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { getApprovedPaymentConfig, getAuditQueries, getChargeHeads, getCheques, getRateRevisions, type AuditQuery, type ChargeHead, type ChequeRecord, type PaymentConfig, type RateRevision } from "@/api/finance-controls";
 
import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ScreenHeader } from "@/components/common/screen-header";
import { ScrollScreen } from "@/components/common/screen";
import { SegmentedControl } from "@/components/common/segmented-control";
import { SkeletonList } from "@/components/common/skeleton";
import { useAppTheme } from "@/hooks/use-app-theme";
import { errorMessage } from "@/utils/errors";
import { formatCurrency, formatDate } from "@/utils/format";

type Section = "heads" | "revisions" | "payments" | "cheques" | "audits";

export function FinanceControlsScreen({ onBack }: { onBack: () => void }) {
  const { colors, spacing } = useAppTheme();
  const [section, setSection] = useState<Section>("heads");
  const [heads, setHeads] = useState<ChargeHead[]>([]);
  const [revisions, setRevisions] = useState<RateRevision[]>([]);
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [cheques, setCheques] = useState<ChequeRecord[]>([]);
  const [audits, setAudits] = useState<AuditQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try { const [nextHeads, nextRevisions, nextConfig, nextCheques, nextAudits] = await Promise.all([getChargeHeads(), getRateRevisions(), getApprovedPaymentConfig(), getCheques(), getAuditQueries()]); setHeads(nextHeads); setRevisions(nextRevisions); setConfig(nextConfig); setCheques(nextCheques); setAudits(nextAudits); }
    catch (caught) { setError(errorMessage(caught)); }
    finally { setLoading(false); }
  };
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, []);

  return <ScrollScreen header={<ScreenHeader showBack title="Finance controls" subtitle="Rates, payment setup, cheques and audit queries" onBack={onBack} right={<Pressable onPress={() => void load()} accessibilityLabel="Refresh finance controls"><RefreshCw size={18} color={colors.foreground} /></Pressable>} />} refreshing={loading} onRefresh={() => void load()}>
    <View style={{ gap: spacing.md }}>{error ? <ErrorState message={error} onRetry={() => void load()} /> : null}<SegmentedControl options={[{ key: "heads" as const, label: "Charge heads" }, { key: "revisions" as const, label: "Rate history" }, { key: "payments" as const, label: "UPI" }, { key: "cheques" as const, label: "Cheques" }, { key: "audits" as const, label: "Audit queries" }]} value={section} onChange={setSection} />{loading ? <SkeletonList count={4} height={76} /> : section === "heads" ? <ChargeHeads rows={heads} /> : section === "revisions" ? <Revisions rows={revisions} /> : section === "payments" ? <PaymentConfigCard config={config} /> : section === "cheques" ? <Cheques rows={cheques} /> : <AuditQueries rows={audits} />}</View>
  </ScrollScreen>;
}

function ChargeHeads({ rows }: { rows: ChargeHead[] }) { const { colors, spacing } = useAppTheme(); return rows.length === 0 ? <EmptyState icon={ReceiptText} title="No charge heads" description="No configured charge heads were returned by the backend." /> : <View style={{ gap: spacing.sm }}>{rows.map((row) => <Card key={row._id} style={{ gap: spacing.xs }}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><AppText variant="bodySmall" weight="700">{row.name}</AppText><Badge label={row.approvalStatus ?? "active"} tone={row.approvalStatus === "approved" ? "success" : "warning"} /></View><AppText variant="caption" color={colors.mutedForeground}>{row.calculationType} · {row.billingFrequency ?? "monthly"} · effective {formatDate(row.effectiveFrom)}</AppText><AppText variant="body" weight="700">{formatCurrency(row.amountPaise / 100)}</AppText></Card>)}</View>; }
function Revisions({ rows }: { rows: RateRevision[] }) { const { colors, spacing } = useAppTheme(); return rows.length === 0 ? <EmptyState icon={History} title="No rate revisions" description="Approved and submitted revisions will appear here." /> : <View style={{ gap: spacing.sm }}>{rows.map((row) => <Card key={row._id} style={{ gap: spacing.xs }}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><AppText variant="bodySmall" weight="700">{typeof row.chargeHeadId === "object" ? row.chargeHeadId?.name ?? "Charge head" : "Charge head"}</AppText><Badge label={row.approvalStatus ?? "submitted"} tone={row.approvalStatus === "approved" ? "success" : "warning"} /></View><AppText variant="caption" color={colors.mutedForeground}>{formatCurrency(row.previousAmountPaise / 100)} → {formatCurrency(row.newAmountPaise / 100)} · {formatDate(row.effectiveDate)}</AppText><AppText variant="caption">{row.reason}</AppText></Card>)}</View>; }
function PaymentConfigCard({ config }: { config: PaymentConfig | null }) { const { colors, spacing } = useAppTheme(); return config ? <Card style={{ gap: spacing.sm }}><View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}><Wallet size={18} color={colors.primary} /><AppText variant="body" weight="700">Approved UPI configuration</AppText></View><AppText variant="bodySmall">{config.accountHolderName}</AppText><AppText variant="caption" color={colors.mutedForeground}>{config.upiId} · revision {config.revision ?? "not specified"}</AppText>{config.paymentInstructions ? <AppText variant="caption">{config.paymentInstructions}</AppText> : null}</Card> : <EmptyState icon={Wallet} title="No approved payment configuration" description="Residents should not be shown a UPI QR until the backend marks the configuration approved." />; }
function Cheques({ rows }: { rows: ChequeRecord[] }) { const { colors, spacing } = useAppTheme(); return rows.length === 0 ? <EmptyState icon={Landmark} title="No cheque records" description="Cheque lifecycle records will appear here." /> : <View style={{ gap: spacing.sm }}>{rows.map((row) => <Card key={row._id} style={{ gap: spacing.xs }}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><AppText variant="bodySmall" weight="700">{row.chequeNumber}</AppText><Badge label={row.status.replaceAll("_", " ")} tone={row.status === "cleared" ? "success" : row.status === "bounced" ? "danger" : "warning"} /></View><AppText variant="caption" color={colors.mutedForeground}>{row.bank} · {formatCurrency(row.amountPaise / 100)} · {formatDate(row.chequeDate)}</AppText></Card>)}</View>; }
function AuditQueries({ rows }: { rows: AuditQuery[] }) { const { spacing } = useAppTheme(); return rows.length === 0 ? <EmptyState icon={FileCheck2} title="No audit queries" description="Auditor questions and evidence requests will appear here." /> : <View style={{ gap: spacing.sm }}>{rows.map((row) => <Card key={row._id} style={{ gap: spacing.xs }}><View style={{ flexDirection: "row", justifyContent: "space-between" }}><AppText variant="bodySmall" weight="700">{row.queryNumber}</AppText><Badge label={row.status.replaceAll("_", " ")} tone={row.status === "closed" ? "success" : "warning"} /></View><AppText variant="caption">{row.description}</AppText><AppText variant="micro">{row.priority} priority</AppText></Card>)}</View>; }
