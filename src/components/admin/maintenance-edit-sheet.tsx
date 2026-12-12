import { useState } from "react";

import { AlertBanner } from "@/components/common/alert-banner";
import { Button } from "@/components/common/button";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Sheet } from "@/components/common/sheet";
import { TextField } from "@/components/common/text-field";
import { useUpdateAdminMaintenance } from "@/features/admin/queries";
import type { MaintenanceStatus } from "@/types/api";
import { errorMessage } from "@/utils/errors";

export type MaintenanceEditTarget = {
  maintenanceId: string;
  amount: number;
  dueDate: string;
  status: MaintenanceStatus;
};

const statuses: { key: MaintenanceStatus; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "overdue", label: "Overdue" },
];

export function MaintenanceEditSheet({ target, onClose, onSaved }: { target: MaintenanceEditTarget | null; onClose: () => void; onSaved: () => void }) {
  const update = useUpdateAdminMaintenance();
  const [amount, setAmount] = useState(() => (target ? String(target.amount) : ""));
  const [dueDate, setDueDate] = useState(() => (target?.dueDate ? new Date(target.dueDate).toISOString().slice(0, 10) : ""));
  const [status, setStatus] = useState<MaintenanceStatus>(() => target?.status === "overdue" ? "overdue" : "pending");

  const save = () => {
    const numericAmount = Number(amount);
    if (!target || !Number.isFinite(numericAmount) || numericAmount <= 0 || !dueDate.trim()) return;
    update.mutate({ id: target.maintenanceId, input: { amount: numericAmount, dueDate: dueDate.trim(), status } }, { onSuccess: onSaved });
  };

  return (
    <Sheet visible={Boolean(target)} onClose={update.isPending ? () => undefined : onClose} title="Edit maintenance record" description="Legacy maintenance records are updated with the same society and 12-month authority rules.">
      <TextField label="Amount (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="2500" />
      <TextField label="Due date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder="2026-12-10" />
      <SegmentedControl options={statuses} value={status} onChange={setStatus} />
      {update.isError ? <AlertBanner tone="danger" message={errorMessage(update.error)} /> : null}
      <Button label="Save record" loading={update.isPending} disabled={update.isPending || !amount.trim() || !dueDate.trim()} onPress={save} />
    </Sheet>
  );
}
