import React from 'react';
import { Calendar, MapPin, Phone, Mail } from 'lucide-react';

export default function StoreFooter() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <div className="logo-container" style={{ cursor: 'default', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <img
                src="/logo-icon.png"
                alt="Logo Icon"
                style={{ height: '40px', objectFit: 'contain' }}
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <img
                src="/logo-text.png"
                alt="Logo Text"
                style={{ height: '38px', objectFit: 'contain' }}
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
            <p className="footer-brand-desc">
              Calgary's premier shopping destination for high-quality Indian foods, authentic flours, premium grains, spices, pickles, and dry goods.
            </p>
          </div>

          <div className="footer-links-group">
            <div className="footer-links-col">
              <span className="footer-links-title">Store Hours</span>
              <span className="footer-link" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.85rem' }}>
                <span>Mon - Thu, Sun: 10:30 AM - 9:00 PM</span>
                <span>Fri & Sat: 10:30 AM - 10:00 PM</span>
              </span>
              <span className="footer-link" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem', fontWeight: 600 }}>
                <Calendar size={15} /> Open 7 Days a week
              </span>
            </div>

            <div className="footer-links-col">
              <span className="footer-links-title">Store Contact & Socials</span>
              <a
                href="https://maps.app.goo.gl/CcYCfES5xPNcnS6w7"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <MapPin size={15} style={{ flexShrink: 0 }} /> <span>Unit 1125, 6520 36 St NE, Calgary</span>
              </a>
              <a
                href="tel:+14034972777"
                className="footer-link"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Phone size={15} style={{ flexShrink: 0 }} /> <span>+1 (403) 497-2777</span>
              </a>
              <a
                href="mailto:support@mykiranstore.ca"
                className="footer-link"
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Mail size={15} style={{ flexShrink: 0 }} /> <span>support@mykiranstore.ca</span>
              </a>
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                <a
                  href="https://www.instagram.com/mykiranastore_ca/?hl=en"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                  style={{ color: '#db2777', fontWeight: 700 }}
                >
                  Instagram ↗
                </a>
                <a
                  href="https://www.facebook.com/mykiranastoreca/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-link"
                  style={{ color: '#3b82f6', fontWeight: 700 }}
                >
                  Facebook ↗
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <span>© {new Date().getFullYear()} Kiran Store. All rights reserved.</span>
          </div>

          <div className="footer-credits-wrap">
            <span className="credits-label">Designed & Developed by</span>
            <a
              href="https://magnidigitech.com"
              target="_blank"
              rel="noopener noreferrer"
              className="magni-credits-btn"
              title="Magni Digitech - Professional Web Design & Digital Solutions"
            >
              <img
                src="/images/magni-digitech-logo.png"
                alt="Magni Digitech"
                className="magni-credits-img"
              />
            </a>
          </div>

          <div className="footer-bottom-right">
            <span>Made with ❤️ for Calgary's Indian Community</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
