"use client";

import { useState } from "react";
import { Building2, Loader2, Save } from "lucide-react";
import { doc, setDoc } from "firebase/firestore";
import { cn } from "@/lib/cn";
import { getFirebaseDb } from "@/lib/firebase/client";
import type { BankDetails } from "@/types";

interface AdminBankTabProps {
  initialBankDetails: BankDetails | null;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const inputCls =
  "w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none";

const labelCls =
  "mb-1.5 block text-xs font-semibold text-[var(--text-muted)]";

export default function AdminBankTab({
  initialBankDetails,
  onRefresh,
  onToast,
}: AdminBankTabProps) {
  const [bankForm, setBankForm] = useState<BankDetails>(
    initialBankDetails ?? {
      bankName: "",
      accountName: "",
      accountNumber: "",
      branch: "",
      instructions: "",
    }
  );
  const [bankSaving, setBankSaving] = useState(false);
  const [bankError, setBankError] = useState<string | null>(null);

  const handleSaveBankDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setBankError(null);

    if (
      !bankForm.bankName.trim() ||
      !bankForm.accountName.trim() ||
      !bankForm.accountNumber.trim()
    ) {
      setBankError("Bank Name, Account Name, and Account Number are required.");
      return;
    }

    setBankSaving(true);
    try {
      const db = getFirebaseDb();
      await setDoc(doc(db, "settings", "bankDetails"), {
        bankName: bankForm.bankName.trim(),
        accountName: bankForm.accountName.trim(),
        accountNumber: bankForm.accountNumber.trim(),
        branch: bankForm.branch.trim(),
        instructions: bankForm.instructions.trim(),
      });
      onToast("Bank transfer details saved.");
      await onRefresh();
    } catch {
      setBankError("Failed to save bank details.");
    } finally {
      setBankSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Bank Transfer Details
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
          These bank details are shown to customers on the Checkout page.
        </p>
      </div>

      <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        {bankError && (
          <div className="mb-4 rounded-md border-l-2 border-red-500 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
            {bankError}
          </div>
        )}

        <form onSubmit={handleSaveBankDetails} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bank-name" className={labelCls}>
                Bank Name *
              </label>
              <input
                id="bank-name"
                type="text"
                required
                value={bankForm.bankName}
                onChange={(e) =>
                  setBankForm((prev) => ({
                    ...prev,
                    bankName: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="bank-branch" className={labelCls}>
                Branch
              </label>
              <input
                id="bank-branch"
                type="text"
                value={bankForm.branch}
                onChange={(e) =>
                  setBankForm((prev) => ({ ...prev, branch: e.target.value }))
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="bank-account-name" className={labelCls}>
                Account Name *
              </label>
              <input
                id="bank-account-name"
                type="text"
                required
                value={bankForm.accountName}
                onChange={(e) =>
                  setBankForm((prev) => ({
                    ...prev,
                    accountName: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="bank-account-number" className={labelCls}>
                Account Number *
              </label>
              <input
                id="bank-account-number"
                type="text"
                required
                value={bankForm.accountNumber}
                onChange={(e) =>
                  setBankForm((prev) => ({
                    ...prev,
                    accountNumber: e.target.value,
                  }))
                }
                className={cn(inputCls, "font-mono-num")}
              />
            </div>
          </div>

          <div>
            <label htmlFor="bank-instructions" className={labelCls}>
              Customer Transfer Instructions
            </label>
            <textarea
              id="bank-instructions"
              rows={3}
              value={bankForm.instructions}
              onChange={(e) =>
                setBankForm((prev) => ({
                  ...prev,
                  instructions: e.target.value,
                }))
              }
              className={inputCls}
            />
          </div>

          <button
            type="submit"
            disabled={bankSaving}
            className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {bankSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {bankSaving ? "Saving..." : "Save Bank Details"}
          </button>
        </form>
      </div>
    </div>
  );
}
