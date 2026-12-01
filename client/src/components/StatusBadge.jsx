export function StatusBadge({ status }) {
  const normalized = (status || '').toLowerCase();
  const styles = {
    placed: 'bg-slate-100 text-[#101D3A] border-slate-200',
    confirmed: 'bg-sky-50 text-sky-700 border-sky-200',
    packed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    shipped: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    out_for_delivery: 'bg-cyan-100 text-cyan-900 border-cyan-300',
    delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancellation_requested: 'bg-amber-50 text-amber-800 border-amber-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
    return_requested: 'bg-purple-50 text-purple-700 border-purple-200',
    returned: 'bg-slate-100 text-slate-700 border-slate-200',
    open: 'bg-sky-50 text-sky-700 border-sky-200',
    in_progress: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    escalated: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    closed: 'bg-slate-100 text-slate-600 border-slate-200',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    refund_pending: 'bg-amber-50 text-amber-700 border-amber-200',
    refunded: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    urgent: 'bg-rose-100 text-rose-800 border-rose-300 font-semibold',
    high: 'bg-orange-50 text-orange-700 border-orange-200',
    medium: 'bg-sky-50 text-sky-700 border-sky-200',
    low: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
        styles[normalized] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {normalized.replaceAll('_', ' ')}
    </span>
  );
}
