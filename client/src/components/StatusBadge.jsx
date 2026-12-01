const STATUS_LABELS = {
  placed: 'Order Placed',
  order_placed: 'Order Placed',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  cancellation_requested: 'Cancellation Requested',
  return_requested: 'Return Requested',
  returned: 'Returned',
  refund_initiated: 'Refund Initiated',
  refund_pending: 'Refund Pending',
  refunded: 'Refunded',
  delivery_failed: 'Delivery Failed',
};

export function StatusBadge({ status, prefix = '' }) {
  const normalized = String(status || 'pending')
    .trim()
    .toLowerCase()
    .replaceAll(' ', '_');

  const styles = {
    placed: 'bg-slate-100 text-[#101D3A] border-slate-200',
    order_placed: 'bg-slate-100 text-[#101D3A] border-slate-200',
    confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
    processing: 'bg-blue-50 text-blue-700 border-blue-200',
    packed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    shipped: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    in_transit: 'bg-[#DDFBFF] text-[#0891B2] border-cyan-300 font-semibold',
    out_for_delivery: 'bg-cyan-100 text-cyan-900 border-cyan-300 font-semibold',
    delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold',
    cancellation_requested: 'bg-amber-50 text-amber-800 border-amber-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    return_requested: 'bg-purple-50 text-purple-700 border-purple-200',
    returned: 'bg-slate-100 text-slate-700 border-slate-200',
    refund_initiated: 'bg-amber-50 text-amber-800 border-amber-200',
    refund_pending: 'bg-amber-50 text-amber-700 border-amber-200',
    refunded: 'bg-cyan-50 text-cyan-700 border-cyan-200 font-semibold',
    delivery_failed: 'bg-rose-50 text-rose-700 border-rose-300 font-semibold',
    open: 'bg-sky-50 text-sky-700 border-sky-200',
    in_progress: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    escalated: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    closed: 'bg-slate-100 text-slate-600 border-slate-200',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    urgent: 'bg-rose-100 text-rose-800 border-rose-300 font-semibold',
    high: 'bg-orange-50 text-orange-700 border-orange-200',
    medium: 'bg-sky-50 text-sky-700 border-sky-200',
    low: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  const label = STATUS_LABELS[normalized] || normalized.replaceAll('_', ' ');

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        styles[normalized] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {prefix ? <span className="opacity-75 font-normal">{prefix}:</span> : null}
      <span className={STATUS_LABELS[normalized] ? '' : 'capitalize'}>{label}</span>
    </span>
  );
}
