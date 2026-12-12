import { useState } from "react";

import { AlertBanner } from "@/components/common/alert-banner";
import { Button } from "@/components/common/button";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { useUpdateBill } from "@/features/billing/queries";
import { errorMessage } from "@/utils/errors";
import type { BillStatus } from "@/types/api";

export type BillEditTarget = {
  billId: string;
  billNumber: string;
  amount: number;
  dueDate: string;
  reason?: string;
  status: BillStatus;
};

const statuses: { key: BillStatus; label: string }[] = [
  { key: "draft", label: "Draft" },
  { key: "issued", label: "Issued" },
  { key: "partially_paid", label: "Partial" },
  { key: "overdue", label: "Overdue" },
  { key: "cancelled", label: "Cancelled" },
];

export function BillEditSheet({
  target,
  onClose,
  onSaved,
}: {
  target: BillEditTarget | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const update = useUpdateBill();
  const [amount, setAmount] = useState(() => (target ? String(target.amount) : ""));
  const [dueDate, setDueDate] = useState(() => (target?.dueDate ? new Date(target.dueDate).toISOString().slice(0, 10) : ""));
  const [reason, setReason] = useState(() => target?.reason ?? "");
  const [status, setStatus] = useState<BillStatus>(() => target?.status ?? "issued");

  const save = () => {
    const parsedAmount = Number(amount);
    if (!target || !Number.isFinite(parsedAmount) || parsedAmount <= 0 || !dueDate.trim()) return;
    update.mutate(
      {
        billId: target.billId,
        input: { amount: parsedAmount, dueDate: dueDate.trim(), reason: reason.trim(), status },
      },
      { onSuccess: onSaved }
    );
  };

  return (
    <Sheet
      visible={Boolean(target)}
      onClose={update.isPending ? () => undefined : onClose}
      title={target ? `Edit ${target.billNumber}` : "Edit bill"}
      description="Changes are checked by the backend against your admin scope and financial period rules."
    >
      <TextField label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="2500" />
      <TextField label="Due date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder="2026-12-10" />
      <TextField label="Reason" value={reason} onChangeText={setReason} multiline placeholder="Why is this bill being updated?" />
      <SegmentedControl options={statuses} value={status} onChange={setStatus} />
      {update.isError ? <AlertBanner tone="danger" message={errorMessage(update.error)} /> : null}
      <Button label="Save bill" loading={update.isPending} disabled={update.isPending || !amount.trim() || !dueDate.trim()} onPress={save} />
    </Sheet>
  );
}
