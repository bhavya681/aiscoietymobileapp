import { useBill } from "@/features/billing/queries";
import type { MaintenanceRecord, Bill } from "@/types/api";
import { BillBreakdownCard } from "@/components/maintenance/bill-breakdown-card";
import { formatMonth } from "@/utils/format";

type BillListItemProps = {
  record: MaintenanceRecord;
  onPay: () => void;
  onInvoice: () => void;
  onDownloadPdf?: () => void;
};

export function BillListItem({
  record,
  onPay,
  onInvoice,
  onDownloadPdf,
}: BillListItemProps) {
  const billQuery = useBill(record._id);
  const bill = billQuery.data;

  return (
    <BillBreakdownCard
      bill={bill ?? {
        _id: record._id,
        billNumber: record._id,
        societyId: "",
        userId: "",
        billingPeriod: formatMonth(record.dueDate).replace(" ", "-"),
        principalPaise: Math.round(record.monthlyAmount * 100),
        interestPaise: 0,
        penaltyPaise: 0,
        paidPrincipalPaise: 0,
        paidInterestPaise: 0,
        paidPenaltyPaise: 0,
        waivedInterestPaise: 0,
        waivedPenaltyPaise: 0,
        outstandingPaise: Math.round(record.pendingAmount * 100),
        dueDate: record.dueDate,
        issueDate: record.createdAt ?? record.dueDate,
        status: record.status as Bill["status"],
        createdAt: record.createdAt ?? record.dueDate,
        updatedAt: record.createdAt ?? record.dueDate,
      }}
      onPay={onPay}
      onInvoice={onInvoice}
      onDownloadPdf={onDownloadPdf}
    />
  );
}