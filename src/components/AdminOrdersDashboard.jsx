import React from 'react';
import {
  ClipboardList,
  Clock,
  Truck,
  Check,
  Search,
  ShoppingBag,
  Phone,
  MapPin,
  ExternalLink,
  Calendar,
  Share2,
  Trash2
} from 'lucide-react';
import { ORDER_STATUSES } from '../constants/store';

export default function AdminOrdersDashboard({
  orders,
  ordersLoading,
  orderStatusFilter,
  setOrderStatusFilter,
  orderSearchTerm,
  setOrderSearchTerm,
  onUpdateStatus,
  onUpdateDeliveryDate,
  onNotifyCustomer,
  onDeleteOrder
}) {
  const pendingCount = orders.filter(o => o.status === 'Pending' || o.status === 'Packing').length;
  const readyCount = orders.filter(o => o.status === 'Ready' || o.status === 'Out for Delivery').length;
  const completedCount = orders.filter(o => o.status === 'Completed').length;

  const filteredOrders = orders.filter(o => {
    const matchesStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
    const q = orderSearchTerm.trim().toLowerCase();
    if (!q) return matchesStatus;
    const hay = `${o.orderRef} ${o.customerName} ${o.customerPhone} ${o.address} ${o.postalCode}`.toLowerCase();
    return matchesStatus && hay.includes(q);
  });

  return (
    <div className="orders-dashboard-section">
      {/* Order KPI Cards */}
      <div className="orders-kpi-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon"><ClipboardList size={22} /></div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{orders.length}</span>
            <span className="admin-stat-label">Total Orders</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ color: '#d97706', background: '#fef3c7' }}><Clock size={22} /></div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{pendingCount}</span>
            <span className="admin-stat-label">Pending / Packing</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ color: '#2563eb', background: '#eff6ff' }}><Truck size={22} /></div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{readyCount}</span>
            <span className="admin-stat-label">Ready / In Transit</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ color: '#059669', background: '#d1fae5' }}><Check size={22} /></div>
          <div className="admin-stat-info">
            <span className="admin-stat-value">{completedCount}</span>
            <span className="admin-stat-label">Completed</span>
          </div>
        </div>
      </div>

      {/* Orders Filter & Search Bar */}
      <div className="orders-toolbar">
        <div className="orders-status-pills">
          {['All', ...ORDER_STATUSES].map(st => (
            <button
              key={st}
              type="button"
              className={`order-filter-pill ${orderStatusFilter === st ? 'active' : ''}`}
              onClick={() => setOrderStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="orders-search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search ref, name, phone, postal..."
            value={orderSearchTerm}
            onChange={(e) => setOrderSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Orders Grid */}
      {filteredOrders.length > 0 ? (
        <div className="orders-list-grid">
          {filteredOrders.map(order => {
            const statusSlug = order.status.toLowerCase().replace(/\s+/g, '-');
            const createdText = order.createdAt
              ? new Date(order.createdAt).toLocaleString('en-CA', {
                  timeZone: 'America/Edmonton',
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit'
                })
              : '';
            const displayAddress = [
              order.unit ? (/^(unit|apt|suite|ste|#)/i.test(order.unit) ? order.unit : `Unit ${order.unit}`) : '',
              order.address,
              order.postalCode
            ].filter(Boolean).join(', ');

            return (
              <article key={order.id} className="order-tracker-card">
                <div className="order-card-top">
                  <div className="order-ref-group">
                    <span className="order-ref-badge">{order.orderRef}</span>
                    <span className={`order-type-pill ${order.fulfillment}`}>
                      {order.fulfillment === 'delivery' ? <Truck size={13} /> : <ShoppingBag size={13} />}
                      <span>{order.fulfillment === 'delivery' ? 'Local Delivery' : 'In-Store Pickup'}</span>
                    </span>
                  </div>
                  <span className="order-timestamp">{createdText}</span>
                </div>

                <div className="order-customer-block">
                  <div className="order-customer-main">
                    <strong>{order.customerName}</strong>
                    <a href={`tel:${order.customerPhone}`} className="order-phone-link">
                      <Phone size={13} /> {order.customerPhone}
                    </a>
                  </div>
                  {order.fulfillment === 'delivery' && displayAddress && (
                    <div className="order-address-line">
                      <MapPin size={14} style={{ color: '#15803d', flexShrink: 0, marginTop: '2px' }} />
                      <div>
                        <div>{displayAddress}</div>
                        {order.deliveryArea && <div className="order-area-sub">{order.deliveryArea}</div>}
                      </div>
                      {order.googleMapsLink && (
                        <a
                          href={order.googleMapsLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="order-map-link"
                        >
                          Map <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="order-items-box">
                  <div className="order-items-heading">
                    Items ({order.items?.length || 0})
                  </div>
                  <ul className="order-items-ul">
                    {(order.items || []).map((item, idx) => (
                      <li key={`${order.id}-item-${idx}`}>
                        <span className="order-item-qty">{item.quantity}×</span>
                        <span className="order-item-name">{item.name}</span>
                        {item.brand && <span className="order-item-brand">({item.brand})</span>}
                      </li>
                    ))}
                  </ul>
                  {order.notes && (
                    <div className="order-notes-box">
                      <strong>Note:</strong> {order.notes}
                    </div>
                  )}
                </div>

                <div className="order-delivery-date-row">
                  <label htmlFor={`eta-${order.id}`}>
                    <Calendar size={14} />
                    <span>Expected Delivery Date:</span>
                  </label>
                  <input
                    id={`eta-${order.id}`}
                    type="date"
                    className="order-date-input"
                    value={order.expectedDeliveryDate || ''}
                    onChange={(e) => onUpdateDeliveryDate(order.id, e.target.value)}
                  />
                </div>

                <div className="order-card-footer">
                  <select
                    aria-label={`Status for ${order.orderRef}`}
                    className={`order-status-select status-${statusSlug}`}
                    value={order.status}
                    onChange={(e) => onUpdateStatus(order.id, e.target.value)}
                  >
                    {ORDER_STATUSES.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>

                  <div className="order-card-actions">
                    <button
                      type="button"
                      className="order-notify-btn"
                      onClick={() => onNotifyCustomer(order)}
                      title="Send status update to customer on WhatsApp"
                    >
                      <Share2 size={14} />
                      <span>Notify</span>
                    </button>
                    <button
                      type="button"
                      className="order-delete-btn"
                      onClick={() => onDeleteOrder(order.id, order.orderRef)}
                      title="Delete order"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <ClipboardList size={48} style={{ color: 'hsl(var(--color-text-muted))' }} />
          <h3 className="empty-title">{ordersLoading ? 'Loading orders...' : 'No orders yet'}</h3>
          <p className="empty-desc">
            Orders submitted via WhatsApp on /mylist will appear here automatically for tracking.
          </p>
        </div>
      )}
    </div>
  );
}
