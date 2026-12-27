import { CheckCircle2, ClipboardList, Truck } from 'lucide-react';
import { useState } from 'react';
import { usePlatformStore } from '../../store/usePlatformStore';
import { formatINR, formatISTDate } from '../../utils/format';

export function ProcurementPage({ mode }: { mode: 'suppliers' | 'purchases' }) {
  const suppliers = usePlatformStore((s) => s.suppliers);
  const purchaseOrders = usePlatformStore((s) => s.purchaseOrders);
  const approvePurchaseOrder = usePlatformStore((s) => s.approvePurchaseOrder);
  const receivePurchaseOrder = usePlatformStore((s) => s.receivePurchaseOrder);
  const darkMode = usePlatformStore((s) => s.darkMode);
  const [toast, setToast] = useState('');

  const cardBg = darkMode
    ? 'border-zinc-800 bg-zinc-900 text-zinc-100'
    : 'border-slate-200 bg-white text-slate-900 shadow-sm';

  return (
    <div className="space-y-5">
      {toast && (
        <div className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white">
          {toast}
        </div>
      )}

      {mode === 'suppliers' ? (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <Truck className="h-6 w-6 text-terracotta" />
              Supplier Directory &amp; Payables
            </h1>
            <p className="text-xs text-slate-500">
              {suppliers.length} verified suppliers • Compare lead times, GSTIN &amp; outstanding balances
            </p>
          </div>

          <div className={`overflow-x-auto rounded-2xl border ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead className="border-b text-[11px] uppercase text-slate-400 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">Supplier</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Lead Time</th>
                  <th className="px-4 py-3">Terms</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {suppliers.map((sup) => (
                  <tr key={sup.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{sup.name}</p>
                      <p className="text-[11px] text-slate-400">{sup.gstin}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{sup.contactPerson}</p>
                      <p className="text-[11px] text-slate-400">{sup.phone}</p>
                    </td>
                    <td className="px-4 py-3">{sup.avgDeliveryDays} days</td>
                    <td className="px-4 py-3">{sup.paymentTerms}</td>
                    <td className="px-4 py-3 font-semibold">★ {sup.rating}</td>
                    <td className="px-4 py-3 font-bold text-rose-600">
                      {sup.outstandingBalance > 0
                        ? formatINR(sup.outstandingBalance)
                        : 'Settled'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold">
              <ClipboardList className="h-6 w-6 text-terracotta" />
              Purchase Orders
            </h1>
            <p className="text-xs text-slate-500">
              AI-recommended POs require explicit owner approval before dispatch.
            </p>
          </div>

          <div className="space-y-3">
            {purchaseOrders.map((po) => {
              const sup = suppliers.find((s) => s.id === po.supplierId);
              return (
                <div key={po.id} className={`rounded-2xl border p-5 ${cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{po.poNumber}</span>
                        {po.aiRecommended && (
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                            AI Recommended
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-zinc-800 dark:text-zinc-200">
                          {po.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {sup?.name} • Expected {formatISTDate(po.expectedAt)} • Total {formatINR(po.totalAmount)}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      {po.status === 'Pending Approval' && (
                        <button
                          type="button"
                          onClick={() => {
                            approvePurchaseOrder(po.id);
                            setToast(`${po.poNumber} approved!`);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-terracotta px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve PO</span>
                        </button>
                      )}
                      {po.status === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => {
                            receivePurchaseOrder(po.id);
                            setToast(`${po.poNumber} received into inventory!`);
                          }}
                          className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          Receive Stock
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
