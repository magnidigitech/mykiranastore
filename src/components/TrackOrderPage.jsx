import React from 'react';
import { Search, Truck, ShoppingBag, Calendar, Check, MapPin } from 'lucide-react';

export default function TrackOrderPage({
  trackOrderInput,
  setTrackOrderInput,
  trackedOrder,
  trackOrderLoading,
  trackOrderError,
  onLookupOrder
}) {
  const steps = [
    { key: 'Pending', label: 'Order Received' },
    { key: 'Packing', label: 'Packing Items' },
    { key: 'Ready', label: trackedOrder?.fulfillment === 'delivery' ? 'Out for Delivery' : 'Ready for Pickup' },
    { key: 'Completed', label: 'Completed' }
  ];
  const statusRank = {
    Pending: 0,
    Packing: 1,
    Ready: 2,
    'Out for Delivery': 2,
    Completed: 3
  };
  const currentRank = trackedOrder ? (statusRank[trackedOrder.status] ?? 0) : -1;
  const formattedExpectedDate = trackedOrder?.expectedDeliveryDate
    ? new Date(`${trackedOrder.expectedDeliveryDate}T12:00:00`).toLocaleDateString('en-CA', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : null;

  return (
    <div className="track-order-layout">
      <div className="track-hero-card">
        <span className="whatsapp-badge">Live Order Status</span>
        <h1 className="track-page-title">Track Your Order</h1>
        <p className="track-page-subtitle">
          Enter your WhatsApp order reference (for example, <strong>MKS-1234</strong>) to check your current status and expected delivery date.
        </p>

        <form
          className="track-search-form"
          onSubmit={(e) => {
            e.preventDefault();
            onLookupOrder(trackOrderInput);
          }}
        >
          <div className="track-input-wrap">
            <Search size={18} />
            <input
              type="text"
              placeholder="Enter Tracking ID (e.g. MKS-1234)"
              value={trackOrderInput}
              onChange={(e) => setTrackOrderInput(e.target.value)}
              aria-label="Tracking ID"
            />
          </div>
          <button type="submit" className="btn-primary track-submit-btn" disabled={trackOrderLoading}>
            {trackOrderLoading ? 'Checking...' : 'Track Order'}
          </button>
        </form>

        {trackOrderError && (
          <div className="whatsapp-order-error" role="alert" style={{ marginTop: '0.5rem' }}>
            {trackOrderError}
          </div>
        )}
      </div>

      {trackedOrder && (
        <div className="track-result-card">
          <div className="track-result-header">
            <div>
              <span className="order-ref-badge">{trackedOrder.orderRef}</span>
              <h2 className="track-customer-heading">Hi, {trackedOrder.customerName}</h2>
              <p className="track-placed-meta">
                Placed on{' '}
                {new Date(trackedOrder.createdAt).toLocaleString('en-CA', {
                  timeZone: 'America/Edmonton',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit'
                })}
              </p>
            </div>
            <span className={`order-type-pill ${trackedOrder.fulfillment}`}>
              {trackedOrder.fulfillment === 'delivery' ? <Truck size={14} /> : <ShoppingBag size={14} />}
              <span>{trackedOrder.fulfillment === 'delivery' ? 'Local Delivery' : 'In-Store Pickup'}</span>
            </span>
          </div>

          {/* Expected Delivery Date Highlight */}
          <div className={`track-eta-banner ${formattedExpectedDate ? 'confirmed' : 'pending'}`}>
            <Calendar size={22} />
            <div>
              <span className="track-eta-label">
                {trackedOrder.fulfillment === 'delivery' ? 'Expected Delivery Date' : 'Expected Pickup Date'}
              </span>
              <strong className="track-eta-value">
                {formattedExpectedDate || 'Pending confirmation by our store team'}
              </strong>
            </div>
            <span className={`track-status-pill status-${trackedOrder.status.toLowerCase().replace(/\s+/g, '-')}`}>
              {trackedOrder.status}
            </span>
          </div>

          {/* Progress Stepper */}
          {trackedOrder.status === 'Cancelled' ? (
            <div className="track-cancelled-box">
              This order has been cancelled. Please call <a href="tel:+14034972777">(403) 497-2777</a> if you have any questions.
            </div>
          ) : (
            <div className="track-stepper" aria-label="Order progress">
              {steps.map((step, idx) => {
                const isDone = idx <= currentRank;
                const isCurrent = idx === currentRank;
                return (
                  <div key={step.key} className={`track-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                    <div className="track-step-dot">
                      {isDone ? <Check size={14} /> : <span>{idx + 1}</span>}
                    </div>
                    <span className="track-step-label">{step.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Order Items & Area */}
          <div className="track-details-grid">
            {trackedOrder.fulfillment === 'delivery' && (trackedOrder.deliveryArea || trackedOrder.postalCode) && (
              <div className="track-detail-box">
                <span className="order-items-heading">Delivery Zone</span>
                <div className="track-zone-info">
                  <MapPin size={16} style={{ color: '#15803d', flexShrink: 0 }} />
                  <span>
                    {trackedOrder.postalCode ? `${trackedOrder.postalCode} — ` : ''}
                    {trackedOrder.deliveryArea || 'Calgary / Airdrie'}
                  </span>
                </div>
              </div>
            )}

            <div className="track-detail-box">
              <span className="order-items-heading">Items ({trackedOrder.items?.length || 0})</span>
              <ul className="order-items-ul">
                {(trackedOrder.items || []).map((item, idx) => (
                  <li key={`track-item-${idx}`}>
                    <span className="order-item-qty">{item.quantity}×</span>
                    <span className="order-item-name">{item.name}</span>
                    {item.brand && <span className="order-item-brand">({item.brand})</span>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <p className="track-minimal-footer">
        Need help? Call <a href="tel:+14034972777">(403) 497-2777</a> • My Kirana Store Calgary
      </p>
    </div>
  );
}
