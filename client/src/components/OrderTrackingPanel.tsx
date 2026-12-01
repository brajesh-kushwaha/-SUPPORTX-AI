import {
  Check,
  Clock,
  MapPin,
  Package,
  RefreshCw,
  ShieldAlert,
  Truck,
  XCircle,
} from 'lucide-react';
import { OrderTrackingInfo } from '@/utils/orderTracking';

interface OrderTrackingPanelProps {
  tracking: OrderTrackingInfo;
  expanded: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  lastSyncedAt?: Date | null;
}

export function OrderTrackingPanel({
  tracking,
  expanded,
  onRefresh,
  refreshing = false,
  lastSyncedAt,
}: OrderTrackingPanelProps) {
  const { stages, shipmentInfo, statusMessage, exceptionBanner, isDemoOrder } = tracking;

  return (
    <div className="rounded-2xl border border-cyan-200/80 bg-[#F8FAFF]/90 p-4 space-y-4">
      {/* Prominent Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              exceptionBanner?.tone === 'danger'
                ? 'bg-rose-100 text-rose-700'
                : 'bg-gradient-to-br from-[#4775FF]/15 to-[#06D6E8]/20 text-[#0891B2]'
            }`}
          >
            {exceptionBanner?.tone === 'danger' ? (
              <XCircle className="w-4 h-4" />
            ) : (
              <Truck className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#101D3A] leading-snug">
              {statusMessage}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                Courier: <strong className="text-[#101D3A]">{shipmentInfo.courierName}</strong>
              </span>
              <span>•</span>
              <span>
                Tracking ID:{' '}
                <strong className="font-mono text-[#101D3A]">{shipmentInfo.trackingNumber}</strong>
              </span>
              <span>•</span>
              <span>
                Est. Delivery:{' '}
                <strong className="text-[#101D3A]">{shipmentInfo.expectedDelivery}</strong>
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isDemoOrder && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-[#8B2CF5] border border-purple-200">
              DEMO TRACKING DATA
            </span>
          )}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-cyan-200/80 text-[11px] font-semibold text-[#101D3A] hover:bg-[#DDFBFF]/60 disabled:opacity-60 transition cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 text-[#0891B2] ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh Status'}
            </button>
          )}
        </div>
      </div>

      {/* Exception / Cancellation / Post-Delivery Alert */}
      {exceptionBanner && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
            exceptionBanner.tone === 'danger'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : exceptionBanner.tone === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-purple-50 border-purple-200 text-purple-800'
          }`}
        >
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">{exceptionBanner.title}</p>
            <p className="opacity-90">{exceptionBanner.description}</p>
          </div>
        </div>
      )}

      {/* Visual Horizontal 8-Stage Timeline */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[680px] grid grid-cols-8 gap-1 pt-1">
          {stages.map((stage, index) => {
            const isCompleted = stage.state === 'completed';
            const isCurrent = stage.state === 'current';
            const isHalted = stage.state === 'halted';

            return (
              <div key={stage.key} className="relative flex flex-col items-center text-center px-1">
                {/* Connector Line */}
                {index < stages.length - 1 && (
                  <div
                    className={`absolute top-3.5 left-1/2 w-full h-0.5 ${
                      isCompleted
                        ? 'bg-gradient-to-r from-[#06D6E8] to-[#4775FF]'
                        : 'bg-slate-200'
                    }`}
                  />
                )}

                {/* Node Circle */}
                <div
                  className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition ${
                    isCompleted
                      ? 'bg-gradient-to-br from-[#4775FF] to-[#06D6E8] text-white shadow-xs shadow-cyan-500/30'
                      : isCurrent
                        ? 'bg-white border-2 border-[#06D6E8] text-[#0891B2] ring-4 ring-cyan-400/20 shadow-sm'
                        : isHalted
                          ? 'bg-rose-100 border-2 border-rose-500 text-rose-700'
                          : 'bg-slate-100 border border-slate-200 text-slate-400'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : isHalted ? (
                    <XCircle className="w-3.5 h-3.5" />
                  ) : isCurrent ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#06D6E8] animate-pulse" />
                  ) : (
                    <span>{index + 1}</span>
                  )}
                </div>

                {/* Label & Date */}
                <p
                  className={`mt-1.5 text-[11px] leading-tight ${
                    isCurrent
                      ? 'font-bold text-[#0891B2]'
                      : isCompleted
                        ? 'font-semibold text-[#101D3A]'
                        : isHalted
                          ? 'font-bold text-rose-700'
                          : 'font-medium text-slate-400'
                  }`}
                >
                  {stage.label}
                </p>
                {stage.timestamp && (
                  <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
                    {stage.timestamp}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Expandable Current Shipment Information + Complete Tracking History */}
      {expanded && (
        <div className="pt-3 border-t border-cyan-200/70 space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div className="bg-white rounded-xl border border-cyan-200/70 p-3 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Current Order Status
              </p>
              <p className="font-bold text-[#101D3A]">{shipmentInfo.currentStatus}</p>
            </div>

            <div className="bg-white rounded-xl border border-cyan-200/70 p-3 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#0891B2]" /> Current Shipment Location
              </p>
              <p className="font-semibold text-[#101D3A]">{shipmentInfo.currentLocation}</p>
            </div>

            <div className="bg-white rounded-xl border border-cyan-200/70 p-3 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Expected Delivery Date
              </p>
              <p className="font-bold text-[#101D3A]">{shipmentInfo.expectedDelivery}</p>
            </div>

            <div className="bg-white rounded-xl border border-cyan-200/70 p-3 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Courier & Tracking Number
              </p>
              <p className="font-semibold text-[#101D3A]">
                {shipmentInfo.courierName} •{' '}
                <span className="font-mono text-[#0891B2]">{shipmentInfo.trackingNumber}</span>
              </p>
            </div>

            <div className="bg-white rounded-xl border border-cyan-200/70 p-3 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Latest Tracking Update
              </p>
              <p className="font-medium text-[#101D3A]">{shipmentInfo.latestUpdate}</p>
            </div>

            <div className="bg-white rounded-xl border border-cyan-200/70 p-3 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#4775FF]" /> Last Updated
              </p>
              <p className="font-semibold text-[#101D3A]">{shipmentInfo.lastUpdated}</p>
              {lastSyncedAt && (
                <p className="text-[10px] text-slate-400">
                  Checked: {lastSyncedAt.toLocaleTimeString('en-IN')}
                </p>
              )}
            </div>
          </div>

          {/* Complete Tracking History List */}
          <div className="bg-white rounded-xl border border-cyan-200/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#101D3A] inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#0891B2]" />
                Complete Order Tracking History
              </h4>
              {isDemoOrder ? (
                <span className="text-[10px] font-semibold text-[#8B2CF5] bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-full">
                  DEMO TRACKING DATA
                </span>
              ) : (
                <span className="text-[10px] text-slate-500">
                  Backend fulfillment milestones (external courier feed not connected)
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {stages.map((stage) => {
                const isDone = stage.state === 'completed';
                const isActive = stage.state === 'current';
                const isHalted = stage.state === 'halted';

                return (
                  <div
                    key={`hist-${stage.key}`}
                    className={`flex items-start justify-between gap-3 text-xs pb-2 border-b border-cyan-100/70 last:border-b-0 last:pb-0 ${
                      stage.state === 'upcoming' ? 'opacity-50' : ''
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${
                          isDone
                            ? 'bg-[#4775FF]'
                            : isActive
                              ? 'bg-[#06D6E8] ring-4 ring-cyan-400/25'
                              : isHalted
                                ? 'bg-rose-500'
                                : 'bg-slate-300'
                        }`}
                      />
                      <div>
                        <p
                          className={`font-semibold ${
                            isActive
                              ? 'text-[#0891B2]'
                              : isHalted
                                ? 'text-rose-700'
                                : 'text-[#101D3A]'
                          }`}
                        >
                          {stage.label}
                          {isActive ? ' (Current Stage)' : ''}
                        </p>
                        {stage.detail && (
                          <p className="text-[11px] text-slate-500">{stage.detail}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {stage.timestamp || (stage.state === 'upcoming' ? 'Upcoming' : 'Timestamp unavailable')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
