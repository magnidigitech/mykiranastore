import React from 'react';
import { MapPin, ExternalLink, Clock, Calendar, Phone, Mail, Info } from 'lucide-react';

export default function LocationPage() {
  return (
    <div className="location-page-layout" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2.5rem 1.5rem', width: '100%' }}>
      <div className="location-header" style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          background: 'hsl(var(--color-success-bg))',
          color: 'hsl(var(--color-success))',
          fontWeight: '700',
          fontSize: '0.85rem',
          padding: '0.35rem 0.85rem',
          borderRadius: '9999px',
          marginBottom: '0.75rem'
        }}>
          <MapPin size={16} /> Northeast Calgary Storefront
        </span>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'hsl(var(--color-text-dark))', fontFamily: 'var(--font-family-title)' }}>
          Visit My Kirana Store in Northeast Calgary
        </h1>
        <p style={{ fontSize: '1.05rem', color: 'hsl(var(--color-text-muted))', maxWidth: '680px', margin: '0.75rem auto 0 auto', lineHeight: '1.6' }}>
          Your local destination at 6520 36 St NE, Unit 1125 for authentic Indian groceries, fresh produce, basmati rice, flours, hand-ground spices, and daily staples.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.75rem', marginBottom: '3rem' }}>
        {/* Store Address Card */}
        <div style={{ background: 'white', border: '1px solid hsl(var(--color-border))', borderRadius: '16px', padding: '2rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#d1fae5', color: '#065f46', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
            <MapPin size={24} />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'hsl(var(--color-text-dark))', marginBottom: '0.75rem' }}>Store Address</h2>
          <p style={{ fontSize: '0.95rem', color: 'hsl(var(--color-text-muted))', lineHeight: 1.6, marginBottom: '1.25rem' }}>
            <strong>My Kirana Store</strong><br />
            6520 36 St NE Unit 1125<br />
            Calgary, AB T3J 2L3<br />
            Canada
          </p>
          <a
            href="https://maps.app.goo.gl/CcYCfES5xPNcnS6w7"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none', padding: '0.65rem 1.25rem', fontSize: '0.9rem', borderRadius: '10px', fontWeight: 700 }}
          >
            Get Driving Directions <ExternalLink size={16} />
          </a>
        </div>

        {/* Store Hours Card */}
        <div style={{ background: 'white', border: '1px solid hsl(var(--color-border))', borderRadius: '16px', padding: '2rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e0f2fe', color: '#0369a1', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
            <Clock size={24} />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'hsl(var(--color-text-dark))', marginBottom: '0.75rem' }}>Store Hours & Holidays</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.25rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.92rem', color: 'hsl(var(--color-text-dark))' }}>
            <li style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.35rem' }}>
              <span>Mon - Thu, Sun:</span> <strong>10:30 AM - 9:00 PM</strong>
            </li>
            <li style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Fri & Sat:</span> <strong>10:30 AM - 10:00 PM</strong>
            </li>
          </ul>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '0.825rem', color: 'hsl(var(--color-text-muted))', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
            <Calendar size={16} style={{ color: '#0369a1', flexShrink: 0, marginTop: '2px' }} />
            <span><strong>Open 7 Days a Week.</strong> We remain open during standard operating hours on statutory holidays unless noted.</span>
          </div>
        </div>

        {/* Store Contact Card */}
        <div style={{ background: 'white', border: '1px solid hsl(var(--color-border))', borderRadius: '16px', padding: '2rem', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
            <Phone size={24} />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'hsl(var(--color-text-dark))', marginBottom: '0.75rem' }}>Contact & Socials</h2>
          <p style={{ fontSize: '0.95rem', color: 'hsl(var(--color-text-dark))', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <Phone size={16} style={{ color: '#b45309' }} /> <a href="tel:+14034972777" style={{ color: 'inherit', textDecoration: 'none', fontWeight: 600 }}>+1 (403) 497-2777</a>
          </p>
          <p style={{ fontSize: '0.95rem', color: 'hsl(var(--color-text-dark))', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <Mail size={16} style={{ color: '#b45309' }} /> <a href="mailto:support@mykiranstore.ca" style={{ color: 'inherit', textDecoration: 'none', fontWeight: 600 }}>support@mykiranstore.ca</a>
          </p>
          <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '1rem' }}>
            <a href="https://www.instagram.com/mykiranastore_ca/?hl=en" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: '#fdf2f8', color: '#db2777', padding: '0.35rem 0.75rem', borderRadius: '8px', fontSize: '0.825rem', fontWeight: 700, textDecoration: 'none' }}>
              Instagram ↗
            </a>
            <a href="https://www.facebook.com/mykiranastoreca/" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: '#eff6ff', color: '#1d4ed8', padding: '0.35rem 0.75rem', borderRadius: '8px', fontSize: '0.825rem', fontWeight: 700, textDecoration: 'none' }}>
              Facebook ↗
            </a>
          </div>
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '0.75rem 1rem', fontSize: '0.825rem', color: '#92400e', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <span>In-Store Shopping, Pickup &amp; Local Delivery Available in Calgary NE, Downtown &amp; Airdrie.</span>
          </div>
        </div>
      </div>

      {/* Interactive Map Embed Container */}
      <div style={{ background: 'white', border: '1px solid hsl(var(--color-border))', borderRadius: '20px', padding: '1.5rem', boxShadow: 'var(--shadow-sm)' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'hsl(var(--color-text-dark))', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <MapPin size={20} style={{ color: 'hsl(var(--color-primary))' }} /> Interactive Google Maps Location
        </h2>
        <div style={{ borderRadius: '14px', overflow: 'hidden' }}>
          <iframe
            title="My Kirana Store Location Map"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2506.12604812345!2d-113.9837743234125!3d51.11084197957134!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x537165eb920f10cb%3A0xd8e2b5de9b599ea4!2sMy%20Kirana%20Store!5e0!3m2!1sen!2sca!4v1700000000000!5m2!1sen!2sca"
            width="100%"
            height="420"
            style={{ border: 0, borderRadius: '14px' }}
            allowFullScreen=""
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          ></iframe>
        </div>
      </div>
    </div>
  );
}
