import React from 'react';
import { Check, ShoppingBag, Truck, MapPin, X } from 'lucide-react';

export default function WhatsAppOrderCard({
  shoppingListCount,
  orderDetails,
  orderFormError,
  orderSubmitting,
  onUpdateOrderDetail,
  onAddressInputChange,
  onSendOrder,
  onUseCurrentLocation,
  locatingAddress,
  addressSuggestions,
  setAddressSuggestions,
  addressDropdownOpen,
  setAddressDropdownOpen,
  addressSearching,
  addressActiveIdx,
  setAddressActiveIdx,
  postalSuggestions,
  postalDropdownOpen,
  setPostalDropdownOpen,
  postalActiveIdx,
  setPostalActiveIdx,
  normalizedPostalInput,
  matchedPostalInfo
}) {
  return (
    <form className="whatsapp-order-card" onSubmit={(e) => e.preventDefault()}>
      <div className="whatsapp-order-header">
        <div className="whatsapp-order-title-group">
          <span className="whatsapp-badge">Direct Store Order</span>
          <h2 className="whatsapp-order-title">Place Your Order</h2>
          <p className="whatsapp-order-desc">
            Send your {shoppingListCount} {shoppingListCount === 1 ? 'item' : 'items'} straight to our Calgary store team. Pay on pickup or delivery.
          </p>
        </div>
      </div>

      <div className="whatsapp-fulfillment-toggle" role="group" aria-label="Fulfillment method">
        <button
          type="button"
          className={`fulfillment-option ${orderDetails.fulfillment === 'pickup' ? 'active' : ''}`}
          onClick={() => onUpdateOrderDetail('fulfillment', 'pickup')}
        >
          <ShoppingBag size={16} />
          <span>In-Store Pickup</span>
        </button>
        <button
          type="button"
          className={`fulfillment-option ${orderDetails.fulfillment === 'delivery' ? 'active' : ''}`}
          onClick={() => onUpdateOrderDetail('fulfillment', 'delivery')}
        >
          <Truck size={16} />
          <span>Local Delivery</span>
        </button>
      </div>

      <div className="whatsapp-order-fields">
        <div className="whatsapp-field">
          <label htmlFor="wa-customer-name">Your Name *</label>
          <input
            id="wa-customer-name"
            type="text"
            placeholder="e.g. Ravi Kumar"
            value={orderDetails.customerName}
            onChange={(e) => onUpdateOrderDetail('customerName', e.target.value)}
          />
        </div>
        <div className="whatsapp-field">
          <label htmlFor="wa-customer-phone">Phone Number *</label>
          <input
            id="wa-customer-phone"
            type="tel"
            placeholder="e.g. (403) 555-0192"
            value={orderDetails.customerPhone}
            onChange={(e) => onUpdateOrderDetail('customerPhone', e.target.value)}
          />
        </div>
        {orderDetails.fulfillment === 'delivery' && (
          <>
            <div className="whatsapp-field whatsapp-field-full">
              <button
                type="button"
                className="btn-use-location"
                onClick={onUseCurrentLocation}
                disabled={locatingAddress}
              >
                <MapPin size={16} />
                <span>{locatingAddress ? 'Detecting your location...' : 'Use My Current Location'}</span>
              </button>
            </div>
            <div className="whatsapp-field postal-autocomplete-wrap">
              <label htmlFor="wa-customer-address">Street Address * (Calgary / Airdrie)</label>
              <div className="input-with-clear">
                <input
                  id="wa-customer-address"
                  type="text"
                  autoComplete="street-address"
                  placeholder="e.g. 6520 36 St NE"
                  value={orderDetails.address}
                  onFocus={() => setAddressDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setAddressDropdownOpen(false), 150)}
                  onKeyDown={(e) => {
                    if (!addressDropdownOpen || addressSuggestions.length === 0) return;
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setAddressActiveIdx(prev => (prev + 1) % addressSuggestions.length);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setAddressActiveIdx(prev => (prev <= 0 ? addressSuggestions.length - 1 : prev - 1));
                    } else if (e.key === 'Enter' && addressActiveIdx >= 0) {
                      e.preventDefault();
                      onUpdateOrderDetail('address', addressSuggestions[addressActiveIdx]);
                      setAddressDropdownOpen(false);
                      setAddressActiveIdx(-1);
                    } else if (e.key === 'Escape') {
                      setAddressDropdownOpen(false);
                    }
                  }}
                  onChange={(e) => onAddressInputChange(e.target.value)}
                />
                {addressSearching && <span className="input-spinner" aria-hidden="true" />}
                {!addressSearching && orderDetails.address && (
                  <button
                    type="button"
                    className="input-clear-btn"
                    aria-label="Clear street address"
                    onClick={() => {
                      onUpdateOrderDetail('address', '');
                      setAddressSuggestions([]);
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              {addressDropdownOpen && (addressSuggestions.length > 0 || (addressSearching && (orderDetails.address || '').trim().length >= 2)) && (
                <ul className="postal-suggestions-list" role="listbox" aria-label="Matching street addresses">
                  {addressSuggestions.length > 0 ? (
                    addressSuggestions.map((addr, idx) => (
                      <li key={addr}>
                        <button
                          type="button"
                          className={`postal-suggestion-item ${idx === addressActiveIdx ? 'highlighted' : ''}`}
                          onMouseEnter={() => setAddressActiveIdx(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onUpdateOrderDetail('address', addr);
                            setAddressDropdownOpen(false);
                            setAddressActiveIdx(-1);
                          }}
                        >
                          <MapPin size={14} style={{ color: '#15803d', flexShrink: 0 }} />
                          <span className="postal-area-text">{addr}</span>
                        </button>
                      </li>
                    ))
                  ) : (
                    <li className="postal-suggestion-hint">Searching Calgary &amp; Airdrie addresses...</li>
                  )}
                </ul>
              )}
            </div>

            <div className="whatsapp-field">
              <label htmlFor="wa-customer-unit">Unit / Apt / Suite (Optional)</label>
              <input
                id="wa-customer-unit"
                type="text"
                autoComplete="address-line2"
                placeholder="e.g. Unit 1125, Apt 4B, Basement"
                value={orderDetails.unit || ''}
                onChange={(e) => onUpdateOrderDetail('unit', e.target.value)}
              />
            </div>

            <div className="whatsapp-field whatsapp-field-full postal-autocomplete-wrap">
              <label htmlFor="wa-postal-code">Delivery Postal Code * (Calgary NE, Downtown &amp; Airdrie)</label>
              <div className="input-with-clear">
                <input
                  id="wa-postal-code"
                  type="text"
                  autoComplete="postal-code"
                  maxLength={7}
                  placeholder="e.g. T3J 2L3"
                  value={orderDetails.postalCode || ''}
                  onFocus={() => setPostalDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setPostalDropdownOpen(false), 150)}
                  onKeyDown={(e) => {
                    if (!postalDropdownOpen || postalSuggestions.length === 0) return;
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setPostalActiveIdx(prev => (prev + 1) % postalSuggestions.length);
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setPostalActiveIdx(prev => (prev <= 0 ? postalSuggestions.length - 1 : prev - 1));
                    } else if (e.key === 'Enter' && postalActiveIdx >= 0) {
                      e.preventDefault();
                      onUpdateOrderDetail('postalCode', postalSuggestions[postalActiveIdx].code);
                      setPostalDropdownOpen(false);
                      setPostalActiveIdx(-1);
                    } else if (e.key === 'Escape') {
                      setPostalDropdownOpen(false);
                    }
                  }}
                  onChange={(e) => {
                    const raw = e.target.value.toUpperCase().replace(/[^A-Z0-9\s]/g, '');
                    const compact = raw.replace(/\s+/g, '').slice(0, 6);
                    const formatted = compact.length > 3 ? `${compact.slice(0, 3)} ${compact.slice(3)}` : compact;
                    onUpdateOrderDetail('postalCode', formatted);
                    setPostalDropdownOpen(true);
                    setPostalActiveIdx(-1);
                  }}
                />
                {orderDetails.postalCode && (
                  <button
                    type="button"
                    className="input-clear-btn"
                    aria-label="Clear postal code"
                    onClick={() => {
                      onUpdateOrderDetail('postalCode', '');
                      setPostalActiveIdx(-1);
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              {postalDropdownOpen && postalSuggestions.length > 0 && normalizedPostalInput.length < 6 && (
                <div className="postal-suggestions-list postal-chips-dropdown" role="listbox" aria-label="Matching postal codes">
                  <div className="postal-chips-header">
                    <span>{postalSuggestions[0].city}</span>
                    <span>•</span>
                    <span>{postalSuggestions[0].area}</span>
                  </div>
                  <div className="postal-chips-grid">
                    {postalSuggestions.map((item, idx) => (
                      <button
                        key={item.code}
                        type="button"
                        className={`postal-chip-btn ${idx === postalActiveIdx ? 'highlighted' : ''}`}
                        onMouseEnter={() => setPostalActiveIdx(idx)}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          onUpdateOrderDetail('postalCode', item.code);
                          setPostalDropdownOpen(false);
                          setPostalActiveIdx(-1);
                        }}
                      >
                        {item.code}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {matchedPostalInfo && (
                <div className={`postal-eligibility-badge ${matchedPostalInfo.eligible ? 'eligible' : 'ineligible'}`}>
                  {matchedPostalInfo.eligible ? (
                    <>
                      <Check size={14} />
                      <span>
                        Delivery Available: <strong>{matchedPostalInfo.area}</strong>
                        {matchedPostalInfo.city ? ` (${matchedPostalInfo.city})` : ''}
                      </span>
                    </>
                  ) : (
                    <span>
                      Postal code prefix <strong>{matchedPostalInfo.fsa}</strong> is outside our Calgary NE / Downtown / Airdrie delivery zones.
                    </span>
                  )}
                </div>
              )}
            </div>
          </>
        )}
        <div className="whatsapp-field whatsapp-field-full">
          <label htmlFor="wa-order-notes">Notes / Substitutions (Optional)</label>
          <input
            id="wa-order-notes"
            type="text"
            placeholder="e.g. Call when ready, ripe mangoes preferred"
            value={orderDetails.notes}
            onChange={(e) => onUpdateOrderDetail('notes', e.target.value)}
          />
        </div>
      </div>

      {orderFormError && (
        <div className="whatsapp-order-error" role="alert">
          {orderFormError}
        </div>
      )}

      <button type="button" className="btn-whatsapp-order" onClick={onSendOrder} disabled={orderSubmitting}>
        <Check size={18} />
        <span>{orderSubmitting ? 'Sending Order...' : 'Send Order'}</span>
      </button>
    </form>
  );
}
