import React, { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Calendar } from 'lucide-react';

export default function ContactPage() {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  return (
    <div className="contact-layout">
      {/* Left Column: Info Card */}
      <div className="contact-info-col">
        <div className="contact-card-info">
          <h2 className="feature-title" style={{ fontSize: '1.4rem', borderBottom: '2px solid hsl(var(--color-primary) / 0.15)', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>Store Information</h2>

          <div className="contact-item-row">
            <MapPin className="contact-item-icon" size={20} />
            <div className="contact-item-details">
              <span className="contact-item-label">Location Address</span>
              <span className="contact-item-value">6520 36 St NE Unit 1125, Calgary, AB T3J 2L3, Canada</span>
            </div>
          </div>

          <div className="contact-item-row">
            <Phone className="contact-item-icon" size={20} />
            <div className="contact-item-details">
              <span className="contact-item-label">Phone Helpline</span>
              <span className="contact-item-value">+1 (403) 497-2777</span>
            </div>
          </div>

          <div className="contact-item-row">
            <Mail className="contact-item-icon" size={20} />
            <div className="contact-item-details">
              <span className="contact-item-label">Email Support</span>
              <span className="contact-item-value">support@mykiranstore.ca</span>
            </div>
          </div>

          <div className="contact-item-row">
            <Clock className="contact-item-icon" size={20} style={{ minWidth: '20px' }} />
            <div className="contact-item-details">
              <span className="contact-item-label">Store Hours</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.9rem', color: 'hsl(var(--color-text-dark))', marginTop: '0.35rem' }}>
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: '1.5rem' }}>
                  <strong>Mon - Thu, Sun:</strong> <span>10:30 AM - 9:00 PM</span>
                </span>
                <span style={{ display: 'flex', justifyContent: 'space-between', gap: '1.5rem' }}>
                  <strong>Fri & Sat:</strong> <span>10:30 AM - 10:00 PM</span>
                </span>
              </div>
            </div>
          </div>

          <div className="contact-item-row">
            <Calendar className="contact-item-icon" size={20} />
            <div className="contact-item-details">
              <span className="contact-item-label">Availability</span>
              <span className="contact-item-value">Open 7 days a week</span>
            </div>
          </div>
        </div>

        {/* Embedded Live Google Map */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <iframe
            src="https://maps.google.com/maps?q=6520%2036%20St%20NE%20Unit%201125,%20Calgary,%20AB%20T3J%202L3&t=&z=15&ie=UTF8&iwloc=&output=embed"
            width="100%"
            height="280"
            style={{ border: 0, borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-sm)' }}
            allowFullScreen=""
            loading="lazy"
            title="Google Maps Location"
          ></iframe>

          <a
            href="https://maps.app.goo.gl/mjEDAobe9SAdxDKy7"
            target="_blank"
            rel="noreferrer"
            className="btn-secondary"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              textDecoration: 'none',
              fontSize: '0.85rem',
              padding: '0.65rem 1rem',
              fontWeight: 700
            }}
          >
            <MapPin size={16} style={{ color: 'hsl(var(--color-primary-dark))' }} />
            <span>Open in Google Maps App</span>
          </a>
        </div>
      </div>

      {/* Right Column: Contact form */}
      <div className="contact-form-card">
        <h2 className="feature-title" style={{ fontSize: '1.4rem', borderBottom: '2px solid hsl(var(--color-primary) / 0.15)', paddingBottom: '0.5rem' }}>Send Us a Message</h2>
        <p style={{ fontSize: '0.875rem', color: 'hsl(var(--color-text-muted))', marginTop: '-0.75rem' }}>
          Have questions about product availability or bulk orders? Leave your details below and we will contact you.
        </p>

        <form onSubmit={(e) => {
          e.preventDefault();
          alert(`Thank you, ${contactName}! Your message has been sent. We will get back to you shortly.`);
          setContactName('');
          setContactEmail('');
          setContactMessage('');
        }} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginTop: '0.5rem' }}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              className="form-input-text"
              placeholder="Enter your name"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input-text"
              placeholder="Enter your email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Message</label>
            <textarea
              className="form-textarea"
              placeholder="Type your message here..."
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ height: '46px', width: '100%', marginTop: '0.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '0.95rem' }}
          >
            Submit Message
          </button>
        </form>
      </div>
    </div>
  );
}
