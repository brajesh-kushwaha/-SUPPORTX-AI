export type CanonicalShipmentStatus =
  | 'order_placed'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'cancellation_requested'
  | 'return_requested'
  | 'returned'
  | 'refund_initiated'
  | 'refunded'
  | 'delivery_failed';

export interface TrackingStage {
  key: string;
  label: string;
  state: 'completed' | 'current' | 'upcoming' | 'halted';
  timestamp: string | null;
  detail: string | null;
}

export interface OrderTrackingInfo {
  shipmentStatusKey: CanonicalShipmentStatus;
  shipmentStatusLabel: string;
  paymentStatusKey: string;
  paymentStatusLabel: string;
  isDemoOrder: boolean;
  hasCourierApi: boolean;
  statusMessage: string;
  stages: TrackingStage[];
  exceptionBanner: {
    tone: 'danger' | 'warning' | 'info';
    title: string;
    description: string;
  } | null;
  shipmentInfo: {
    currentStatus: string;
    currentLocation: string;
    latestUpdate: string;
    expectedDelivery: string;
    courierName: string;
    trackingNumber: string;
    lastUpdated: string;
  };
  canCancel: boolean;
  canReturnOrRefund: boolean;
}

export const DEMO_FALLBACK_ORDERS = [
  {
    id: 'sim-ord-1',
    order_number: 'SX-2026-1001',
    status: 'in_transit',
    payment_status: 'paid',
    payment_method: 'UPI',
    total_amount: 2499,
    shipping_address: '42 Indiranagar 100ft Rd, Bengaluru, KA 560038',
    tracking_number: 'BD-99482710IN',
    carrier: 'BlueDart Express',
    estimated_delivery: new Date(Date.now() + 2 * 86400000).toISOString(),
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 3600000).toISOString(),
    isSimulated: true,
    is_mock: true,
    items: [
      {
        id: 'i1',
        product_id: '22222222-2222-2222-2222-222222222201',
        product_name: 'boAt Rockerz 550 ANC Wireless Headphones',
        quantity: 1,
        unit_price: 2499,
        total_price: 2499,
        image_url:
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
      },
    ],
  },
  {
    id: 'sim-ord-2',
    order_number: 'SX-2026-1002',
    status: 'delivered',
    payment_status: 'paid',
    payment_method: 'Credit Card',
    total_amount: 6999,
    shipping_address: '42 Indiranagar 100ft Rd, Bengaluru, KA 560038',
    tracking_number: 'DLV-44219081IN',
    carrier: 'Delhivery Air',
    estimated_delivery: new Date(Date.now() - 3 * 86400000).toISOString(),
    delivered_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    isSimulated: true,
    is_mock: true,
    items: [
      {
        id: 'i2',
        product_id: '22222222-2222-2222-2222-222222222205',
        product_name: 'Amazfit GTS 4 Mini Smart Watch',
        quantity: 1,
        unit_price: 6999,
        total_price: 6999,
        image_url:
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
      },
    ],
  },
];

export const STANDARD_TIMELINE_STEPS = [
  { key: 'order_placed', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Processing' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
] as const;

const SHIPMENT_LABELS: Record<CanonicalShipmentStatus, string> = {
  order_placed: 'Order Placed',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  cancellation_requested: 'Cancelled',
  return_requested: 'Return Requested',
  returned: 'Returned',
  refund_initiated: 'Refund Initiated',
  refunded: 'Refunded',
  delivery_failed: 'Delivery Failed',
};

const PAYMENT_LABELS: Record<string, string> = {
  paid: 'Paid',
  pending: 'Pending',
  failed: 'Failed',
  refund_pending: 'Refund Initiated',
  refund_initiated: 'Refund Initiated',
  refunded: 'Refunded',
};

const STATUS_MESSAGES: Record<CanonicalShipmentStatus, string> = {
  order_placed: 'Your order has been placed and is awaiting confirmation.',
  confirmed: 'Your order has been confirmed and queued for fulfillment.',
  processing: 'Your order is currently being processed at our fulfillment center.',
  packed: 'Your order is packed and ready for courier pickup.',
  shipped: 'Your order has been shipped and handed over to the courier.',
  in_transit: 'Your order is currently in transit.',
  out_for_delivery: 'Your order is out for delivery and should arrive soon.',
  delivered: 'Your order has been delivered.',
  cancelled: 'This order has been cancelled.',
  cancellation_requested: 'Cancellation requested — awaiting final support confirmation.',
  return_requested: 'A return request has been submitted for this order.',
  returned: 'Your returned item has been received.',
  refund_initiated: 'Your refund has been initiated and is under processing.',
  refunded: 'Your refund has been completed to the original payment method.',
  delivery_failed: 'Delivery attempt failed. Please review delivery details or contact SupportX AI.',
};

export function normalizeShipmentStatus(raw?: string | null): CanonicalShipmentStatus {
  const cleaned = String(raw || 'order_placed')
    .trim()
    .toLowerCase()
    .replaceAll('-', '_')
    .replaceAll(' ', '_');

  const aliases: Record<string, CanonicalShipmentStatus> = {
    placed: 'order_placed',
    order_placed: 'order_placed',
    pending: 'order_placed',
    confirmed: 'confirmed',
    processing: 'processing',
    packed: 'packed',
    shipped: 'shipped',
    in_transit: 'in_transit',
    out_for_delivery: 'out_for_delivery',
    delivered: 'delivered',
    cancelled: 'cancelled',
    canceled: 'cancelled',
    cancellation_requested: 'cancellation_requested',
    return_requested: 'return_requested',
    returned: 'returned',
    refund_initiated: 'refund_initiated',
    refund_pending: 'refund_initiated',
    refunded: 'refunded',
    delivery_failed: 'delivery_failed',
    failed: 'delivery_failed',
  };

  return aliases[cleaned] || 'order_placed';
}

export function normalizePaymentStatus(raw?: string | null): { key: string; label: string } {
  const key = String(raw || 'pending')
    .trim()
    .toLowerCase()
    .replaceAll(' ', '_');
  return {
    key,
    label: PAYMENT_LABELS[key] || key.replaceAll('_', ' '),
  };
}

export function formatOrderTimestamp(value?: string | null): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatExpectedDelivery(order: Record<string, any>, statusKey: CanonicalShipmentStatus): string {
  if (statusKey === 'delivered') {
    const deliveredStr = formatOrderTimestamp(order.delivered_at);
    return deliveredStr ? `Delivered on ${deliveredStr}` : 'Delivered';
  }
  if (statusKey === 'cancelled') {
    return 'Cancelled — delivery will not occur';
  }
  const rawEta = order.estimated_delivery;
  if (!rawEta) return 'Pending courier estimate';
  const parsed = new Date(rawEta);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return String(rawEta);
}

function addHoursIso(baseIso: string | undefined, hours: number): string | null {
  if (!baseIso) return null;
  const ms = new Date(baseIso).getTime();
  if (Number.isNaN(ms)) return null;
  return formatOrderTimestamp(new Date(ms + hours * 3600000).toISOString());
}

export function getOrderTrackingInfo(order: Record<string, any>): OrderTrackingInfo {
  const rawShipment = order.status || order.order_status || 'order_placed';
  const shipmentStatusKey = normalizeShipmentStatus(rawShipment);
  const shipmentStatusLabel = SHIPMENT_LABELS[shipmentStatusKey];
  const { key: paymentStatusKey, label: paymentStatusLabel } = normalizePaymentStatus(
    order.payment_status
  );

  const isDemoOrder = Boolean(
    order.isSimulated ||
      order.is_mock ||
      String(order.id || '').startsWith('sim-ord-') ||
      String(order.order_number || '').toUpperCase().includes('DEMO')
  );

  const hasCourierApi = Boolean(order.current_location || order.tracking_events?.length);

  // Determine how far along the 8-step fulfillment pipeline the order progressed
  const stepIndexMap: Record<string, number> = {
    order_placed: 0,
    confirmed: 1,
    processing: 2,
    packed: 3,
    shipped: 4,
    in_transit: 5,
    out_for_delivery: 6,
    delivered: 7,
    return_requested: 7,
    returned: 7,
    refund_initiated: 7,
    refunded: 7,
    delivery_failed: 6,
    cancelled: order.tracking_number ? 2 : 1,
    cancellation_requested: order.tracking_number ? 2 : 1,
  };

  const activeIdx = stepIndexMap[shipmentStatusKey] ?? 0;
  const isHalted = ['cancelled', 'cancellation_requested', 'delivery_failed'].includes(
    shipmentStatusKey
  );
  const isPostDelivery = ['return_requested', 'returned', 'refund_initiated', 'refunded'].includes(
    shipmentStatusKey
  );

  const stageTimestamps: Record<string, string | null> = {
    order_placed: formatOrderTimestamp(order.created_at),
    confirmed: order.stage_timestamps?.confirmed
      ? formatOrderTimestamp(order.stage_timestamps.confirmed)
      : isDemoOrder && activeIdx >= 1
        ? addHoursIso(order.created_at, 1)
        : activeIdx === 1
          ? formatOrderTimestamp(order.updated_at)
          : null,
    processing: order.stage_timestamps?.processing
      ? formatOrderTimestamp(order.stage_timestamps.processing)
      : isDemoOrder && activeIdx >= 2
        ? addHoursIso(order.created_at, 4)
        : activeIdx === 2
          ? formatOrderTimestamp(order.updated_at)
          : null,
    packed: order.stage_timestamps?.packed
      ? formatOrderTimestamp(order.stage_timestamps.packed)
      : isDemoOrder && activeIdx >= 3
        ? addHoursIso(order.created_at, 9)
        : activeIdx === 3
          ? formatOrderTimestamp(order.updated_at)
          : null,
    shipped: order.stage_timestamps?.shipped
      ? formatOrderTimestamp(order.stage_timestamps.shipped)
      : isDemoOrder && activeIdx >= 4
        ? addHoursIso(order.created_at, 16)
        : activeIdx === 4
          ? formatOrderTimestamp(order.updated_at)
          : null,
    in_transit: order.stage_timestamps?.in_transit
      ? formatOrderTimestamp(order.stage_timestamps.in_transit)
      : isDemoOrder && activeIdx >= 5
        ? addHoursIso(order.created_at, 28)
        : activeIdx === 5
          ? formatOrderTimestamp(order.updated_at)
          : null,
    out_for_delivery: order.stage_timestamps?.out_for_delivery
      ? formatOrderTimestamp(order.stage_timestamps.out_for_delivery)
      : isDemoOrder && activeIdx >= 6
        ? addHoursIso(order.created_at, 44)
        : activeIdx === 6
          ? formatOrderTimestamp(order.updated_at)
          : null,
    delivered: formatOrderTimestamp(order.delivered_at) ||
      (isDemoOrder && activeIdx === 7 ? addHoursIso(order.created_at, 52) : null),
  };

  const demoStageDetails: Record<string, string> = {
    order_placed: 'Order received by SupportX storefront (Demo Tracking Data)',
    confirmed: 'Order verified & scheduled for dispatch (Demo Tracking Data)',
    processing: 'Seller preparing invoice & quality check (Demo Tracking Data)',
    packed: 'Package sealed and labelled for courier pickup (Demo Tracking Data)',
    shipped: `Picked up by ${order.carrier || 'Courier Partner'} (Demo Tracking Data)`,
    in_transit: 'Package moving between regional transit hubs (Demo Tracking Data)',
    out_for_delivery: 'Assigned to delivery executive (Demo Tracking Data)',
    delivered: 'Signed & delivered to customer address (Demo Tracking Data)',
  };

  const stages: TrackingStage[] = STANDARD_TIMELINE_STEPS.map((step, idx) => {
    let state: TrackingStage['state'] = 'upcoming';
    if (isHalted) {
      if (idx < activeIdx) state = 'completed';
      else if (idx === activeIdx) state = 'halted';
      else state = 'upcoming';
    } else if (isPostDelivery || shipmentStatusKey === 'delivered') {
      state = 'completed';
    } else if (idx < activeIdx) {
      state = 'completed';
    } else if (idx === activeIdx) {
      state = 'current';
    }

    return {
      key: step.key,
      label: step.label,
      state,
      timestamp: state === 'upcoming' ? null : stageTimestamps[step.key] || null,
      detail:
        state === 'upcoming'
          ? null
          : isDemoOrder
            ? demoStageDetails[step.key]
            : state === 'current'
              ? STATUS_MESSAGES[shipmentStatusKey]
              : null,
    };
  });

  let exceptionBanner: OrderTrackingInfo['exceptionBanner'] = null;
  if (shipmentStatusKey === 'cancelled' || shipmentStatusKey === 'cancellation_requested') {
    exceptionBanner = {
      tone: shipmentStatusKey === 'cancelled' ? 'danger' : 'warning',
      title: shipmentStatusLabel,
      description: STATUS_MESSAGES[shipmentStatusKey],
    };
  } else if (shipmentStatusKey === 'delivery_failed') {
    exceptionBanner = {
      tone: 'danger',
      title: 'Delivery Failed',
      description: STATUS_MESSAGES.delivery_failed,
    };
  } else if (isPostDelivery) {
    exceptionBanner = {
      tone: 'info',
      title: shipmentStatusLabel,
      description: STATUS_MESSAGES[shipmentStatusKey],
    };
  }

  const demoLocationMap: Partial<Record<CanonicalShipmentStatus, string>> = {
    order_placed: 'Order Intake Queue (Demo Tracking Data)',
    confirmed: 'Seller Warehouse — Bengaluru (Demo Tracking Data)',
    processing: 'Fulfillment Center — Bengaluru (Demo Tracking Data)',
    packed: 'Dispatch Dock — Bengaluru (Demo Tracking Data)',
    shipped: 'Origin Hub — Bengaluru (Demo Tracking Data)',
    in_transit: 'Regional Transit Hub (Demo Tracking Data)',
    out_for_delivery: 'Local Delivery Hub (Demo Tracking Data)',
    delivered: `Delivered to ${order.shipping_address || 'Customer Address'}`,
  };

  const currentLocation =
    order.current_location ||
    (isDemoOrder
      ? demoLocationMap[shipmentStatusKey] || 'Demo Logistics Network (Demo Tracking Data)'
      : shipmentStatusKey === 'delivered'
        ? `Delivered to ${order.shipping_address || 'recipient address'}`
        : 'Not provided by courier (live courier API not configured)');

  const latestUpdate =
    order.latest_tracking_update ||
    `${shipmentStatusLabel}${order.carrier ? ` via ${order.carrier}` : ''}${
      order.tracking_number || order.tracking_id
        ? ` (${order.tracking_number || order.tracking_id})`
        : ''
    }`;

  const courierName =
    order.carrier && order.carrier !== 'Pending'
      ? order.carrier
      : shipmentStatusKey === 'cancelled'
        ? 'Not assigned (Cancelled)'
        : 'Pending courier assignment';

  const trackingNumber =
    order.tracking_number || order.tracking_id || 'Pending dispatch';

  const lastUpdated =
    formatOrderTimestamp(order.updated_at || order.delivered_at || order.created_at) ||
    'Not recorded';

  const canCancel = ['order_placed', 'confirmed', 'processing', 'packed'].includes(
    shipmentStatusKey
  );
  const canReturnOrRefund = shipmentStatusKey === 'delivered';

  return {
    shipmentStatusKey,
    shipmentStatusLabel,
    paymentStatusKey,
    paymentStatusLabel,
    isDemoOrder,
    hasCourierApi,
    statusMessage: STATUS_MESSAGES[shipmentStatusKey],
    stages,
    exceptionBanner,
    shipmentInfo: {
      currentStatus: shipmentStatusLabel,
      currentLocation,
      latestUpdate,
      expectedDelivery: formatExpectedDelivery(order, shipmentStatusKey),
      courierName,
      trackingNumber,
      lastUpdated,
    },
    canCancel,
    canReturnOrRefund,
  };
}
