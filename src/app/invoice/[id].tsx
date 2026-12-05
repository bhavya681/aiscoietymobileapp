import { useLocalSearchParams, useRouter } from "expo-router";
import { FileDown, ReceiptText, Share2 } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/common/app-text";
import { Badge } from "@/components/common/badge";
import { Button } from "@/components/common/button";
import { Card } from "@/components/common/card";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { IconButton } from "@/components/common/misc";
import { ScrollScreen } from "@/components/common/screen";
import { ScreenHeader } from "@/components/common/screen-header";
import { SectionHeader } from "@/components/common/section-header";
import { DetailSkeleton } from "@/components/common/skeleton";
import { SOCIETY } from "@/constants/society";
import { useAdminUsers } from "@/features/admin/queries";
import { useInvoice } from "@/features/maintenance/queries";
import { useBill } from "@/features/billing/queries";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuthStore } from "@/store/auth-store";
import type { Invoice, MaintenanceRecord, Bill } from "@/types/api";
import { errorMessage } from "@/utils/errors";
import {
  formatCurrency,
  formatDate,
  formatMonth,
  invoiceStatusTone,
  maintenanceStatusMeta,
  paymentMethodLabel,
  titleCase,
} from "@/utils/format";
import { downloadInvoicePdf } from "@/utils/pdf";
import { getAuthToken } from "@/api/client";

export default function InvoiceScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const router = useRouter();
  const { colors, spacing } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const query = useInvoice(id);
  const billQuery = useBill(id);
  const [sharing, setSharing] = useState(false);
  const authToken = getAuthToken();

  const invoice = query.data?.invoice ?? null;
  const record = query.data?.maintenance ?? null;
  const bill = billQuery.data;

  const canManage = user?.activeSociety?.role === "owner" || user?.activeSociety?.role === "admin";
  const adminUsersQuery = useAdminUsers(canManage);
  const billedResident = canManage
    ? (adminUsersQuery.data?.members ?? []).find((r) => r._id === record?.userId)
    : null;
  const billedTo = {
    name: billedResident?.name ?? user?.name ?? "Resident",
    email: billedResident?.email ?? user?.email ?? "",
    address: billedResident?.address ?? user?.address ?? "",
  };

  const handleDownloadPdf = async () => {
    if (!record) {
      return;
    }

    setSharing(true);

    try {
      await downloadInvoicePdf(record._id, authToken);
    } catch {
      // Error already shown in downloadInvoicePdf
    } finally {
      setSharing(false);
    }
  };

  return (
    <ScrollScreen>
      <ScreenHeader
        showBack
        compact
        eyebrow="Receipt"
        title={invoice?.invoiceNumber ?? bill?.billNumber ?? "Invoice"}
        subtitle={record ? formatMonth(record.dueDate) : undefined}
        right={
          <IconButton
            icon={Share2}
            accessibilityLabel="Download PDF"
            onPress={handleDownloadPdf}
            disabled={!record || sharing}
            filled
          />
        }
      />

      {query.isLoading ? (
        <DetailSkeleton />
      ) : query.isError ? (
        <Card>
          <ErrorState
            message={errorMessage(query.error)}
            onRetry={() => {
              void query.refetch();
            }}
          />
        </Card>
      ) : !record ? (
        <Card>
          <EmptyState
            icon={ReceiptText}
            title="Invoice not found"
            description="This maintenance record may have been removed from the ledger."
            actionLabel="Go back"
            onAction={() => router.back()}
          />
        </Card>
      ) : (
        <>
          <InvoiceHero invoice={invoice} record={record} bill={bill ?? null} />

          <SectionHeader title="Invoice details" />
          <Card style={{ gap: spacing.sm }}>
            <DetailRow label="Invoice number" value={invoice?.invoiceNumber ?? bill?.billNumber ?? "—"} />
            <DetailRow label="Billing period" value={formatMonth(record.dueDate)} />
            <DetailRow label="Issue date" value={formatDate(invoice?.issueDate ?? bill?.issueDate)} />
            <DetailRow label="Due date" value={formatDate(invoice?.dueDate ?? bill?.dueDate ?? record.dueDate)} />
            <DetailRow
              label="Status"
              value={
                invoice
                  ? titleCase(invoice.status)
                  : bill
                    ? billStatusLabel(bill.status)
                    : maintenanceStatusMeta(record.status).label
              }
            />
          </Card>

          <SectionHeader title="Billed to" />
          <Card style={{ gap: spacing.xs }}>
            <AppText variant="body" weight="600">
              {billedTo?.name ?? "Resident"}
            </AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              {billedTo?.email ?? "—"}
            </AppText>
            <AppText variant="caption" color={colors.mutedForeground}>
              {billedTo?.address || "No address on file"}
            </AppText>
          </Card>

          <SectionHeader title={record.status === "paid" ? "Payment" : "Amount due"} />
          <Card style={{ gap: spacing.sm }}>
            {record.status === "paid" ? (
              <>
                <DetailRow label="Paid on" value={formatDate(record.paidAt)} />
                <DetailRow
                  label="Payment method"
                  value={paymentMethodLabel(record.paymentMethod)}
                />
                <DetailRow label="Amount paid" value={formatCurrency(record.monthlyAmount)} strong />
                <AppText
                  variant="micro"
                  color={colors.mutedForeground}
                  style={{ lineHeight: 17, marginTop: 4 }}
                >
                  The payment transaction ID was issued at the time of payment and is
                  shown on your payment confirmation.
                </AppText>
              </>
            ) : (
              <>
                <DetailRow label="Amount" value={formatCurrency(record.pendingAmount)} strong />
                <DetailRow label="Due" value={formatDate(record.dueDate)} />
                <Button
                  label="Pay this bill"
                  icon={ReceiptText}
                  onPress={() => router.push("/(tabs)/maintenance")}
                  style={{ marginTop: spacing.sm }}
                />
              </>
            )}
          </Card>

          {bill && (
            <>
              <SectionHeader title="Amount breakdown" />
              <Card style={{ gap: spacing.xs }}>
                <BreakdownRow
                  label="Principal"
                  value={formatCurrency((bill.principalPaise - bill.paidPrincipalPaise) / 100)}
                />
                <BreakdownRow
                  label="Interest"
                  value={formatCurrency(Math.max(0, bill.interestPaise - bill.paidInterestPaise - bill.waivedInterestPaise) / 100)}
                  tone={bill.interestPaise > bill.paidInterestPaise + bill.waivedInterestPaise ? "warning" : "success"}
                />
                <BreakdownRow
                  label="Penalty"
                  value={formatCurrency(Math.max(0, bill.penaltyPaise - bill.paidPenaltyPaise - bill.waivedPenaltyPaise) / 100)}
                  tone={bill.penaltyPaise > bill.paidPenaltyPaise + bill.waivedPenaltyPaise ? "destructive" : "success"}
                />
                <BreakdownRow
                  label="Total due"
                  value={formatCurrency(bill.outstandingPaise / 100)}
                  strong
                />
              </Card>
            </>
          )}

          <Card style={{ marginTop: spacing.lg, gap: 2 }}>
            <AppText variant="bodySmall" weight="600">
              {SOCIETY.name}
            </AppText>
            <AppText variant="micro" color={colors.mutedForeground}>
              {SOCIETY.legalName}
            </AppText>
            <AppText
              variant="micro"
              color={colors.mutedForeground}
              style={{ marginTop: 6 }}
            >
              This is a computer-generated invoice. Keep it for your records.
            </AppText>
          </Card>

          <Button
            label={sharing ? "Downloading…" : "Download PDF"}
            icon={FileDown}
            variant="outline"
            onPress={handleDownloadPdf}
            loading={sharing}
            style={{ marginTop: spacing.lg }}
          />
        </>
      )}
    </ScrollScreen>
  );
}

function billStatusLabel(status: Bill["status"]): string {
  switch (status) {
    case "paid": return "Paid";
    case "overdue": return "Overdue";
    case "partially_paid": return "Partially Paid";
    case "issued": return "Issued";
    case "draft": return "Draft";
    case "cancelled": return "Cancelled";
    default: return "Pending";
  }
}

function InvoiceHero({
  invoice,
  record,
  bill,
}: {
  invoice: Invoice | null;
  record: MaintenanceRecord;
  bill: Bill | null;
}) {
  const { colors, radius, spacing } = useAppTheme();
  const status = invoice
    ? { label: titleCase(invoice.status), tone: invoiceStatusTone(invoice.status) }
    : bill
      ? { label: billStatusLabel(bill.status), tone: invoiceStatusTone(bill.status as any) }
      : maintenanceStatusMeta(record.status);

  const totalDue = bill
    ? bill.outstandingPaise / 100
    : record.status === "paid"
      ? record.monthlyAmount
      : record.pendingAmount;

  return (
    <Card style={{ gap: spacing.md }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: spacing.md,
        }}
      >
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="label" color={colors.mutedForeground}>
            {record.status === "paid" ? "Amount paid" : "Amount due"}
          </AppText>
          <AppText
            style={{
              fontSize: 34,
              lineHeight: 40,
              fontWeight: "700",
              letterSpacing: -1,
              color: colors.foreground,
            }}
          >
            {formatCurrency(totalDue)}
          </AppText>
        </View>
        <Badge label={status.label} tone={status.tone} size="md" />
      </View>

      <View
        style={{
          height: 1,
          backgroundColor: colors.border,
        }}
      />

      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <View style={{ gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>
            Billing period
          </AppText>
          <AppText variant="bodySmall" weight="600">
            {formatMonth(record.dueDate)}
          </AppText>
        </View>
        <View style={{ alignItems: "flex-end", gap: 2 }}>
          <AppText variant="micro" color={colors.mutedForeground}>
            {record.status === "paid" ? "Paid on" : "Due on"}
          </AppText>
          <AppText variant="bodySmall" weight="600">
            {formatDate(record.status === "paid" ? record.paidAt : record.dueDate)}
          </AppText>
        </View>
      </View>

      {record.status === "overdue" ? (
        <View
          style={{
            backgroundColor: colors.destructiveSoft,
            borderRadius: radius.sm,
            padding: spacing.sm,
          }}
        >
          <AppText variant="micro" color={colors.destructive} weight="600">
            This bill is overdue. Pay it to avoid further late fees.
          </AppText>
        </View>
      ) : null}
    </Card>
  );
}

function DetailRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  const { colors } = useAppTheme();

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        paddingVertical: 5,
      }}
    >
      <AppText variant="caption" color={colors.mutedForeground}>
        {label}
      </AppText>
      <AppText
        variant={strong ? "body" : "bodySmall"}
        weight={strong ? "700" : "500"}
        style={{ flexShrink: 1, textAlign: "right" }}
        numberOfLines={2}
      >
        {value}
      </AppText>
    </View>
  );
}

function BreakdownRow({
  label,
  value,
  strong = false,
  tone = "neutral",
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: "neutral" | "warning" | "success" | "destructive";
}) {
  const { colors } = useAppTheme();

  const toneColors = {
    neutral: colors.foreground,
    warning: colors.warning,
    success: colors.success,
    destructive: colors.destructive,
  };

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        paddingVertical: 4,
      }}
    >
      <AppText variant={strong ? "caption" : "caption"} color={colors.mutedForeground} weight={strong ? "600" : "400"}>
        {label}
      </AppText>
      <AppText
        variant={strong ? "body" : "bodySmall"}
        weight={strong ? "700" : "500"}
        style={{ flexShrink: 1, textAlign: "right", color: toneColors[tone] }}
        numberOfLines={2}
      >
        {value}
      </AppText>
    </View>
  );
}