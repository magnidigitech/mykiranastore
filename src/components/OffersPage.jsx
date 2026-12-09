import React from 'react';
import { Sparkles, Calendar, ZoomIn } from 'lucide-react';

export default function OffersPage({ posts, onSelectFlyer, onNavigateLocation }) {
  return (
    <div className="offers-page-layout" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2.5rem 1.5rem', width: '100%' }}>
      <div className="offers-header" style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          background: '#fef3c7',
          color: '#b45309',
          fontWeight: '700',
          fontSize: '0.85rem',
          padding: '0.35rem 0.85rem',
          borderRadius: '9999px',
          marginBottom: '0.75rem'
        }}>
          <Sparkles size={16} /> In-Store Specials & Promotions
        </span>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, color: 'hsl(var(--color-text-dark))', fontFamily: 'var(--font-family-title)' }}>
          Weekly Grocery Offers & Deals
        </h1>
        <p style={{ fontSize: '1.05rem', color: 'hsl(var(--color-text-muted))', maxWidth: '680px', margin: '0.75rem auto 0 auto', lineHeight: '1.6' }}>
          Browse active weekly flyer promotions and special in-store rollbacks at My Kirana Store in Calgary NE (6520 36 St NE Unit 1125).
        </p>
      </div>

      {posts && posts.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
          {posts.map((post, idx) => (
            <div key={post.id || idx} style={{ background: 'white', border: '1px solid hsl(var(--color-border))', borderRadius: '16px', overflow: 'hidden', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column' }}>
              <div
                style={{ position: 'relative', aspectRatio: '4/5', background: '#f8fafc', cursor: 'pointer', overflow: 'hidden' }}
                onClick={() => onSelectFlyer(idx)}
              >
                <img
                  src={post.imageUrl}
                  alt={post.caption || 'Weekly Offer Flyer'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s' }}
                  loading="lazy"
                />
                <span style={{ position: 'absolute', top: '0.85rem', left: '0.85rem', background: 'rgba(21, 128, 61, 0.9)', color: 'white', fontSize: '0.75rem', fontWeight: 700, padding: '0.3rem 0.65rem', borderRadius: '9999px', boxShadow: 'var(--shadow-sm)' }}>
                  Weekly Flyer Deal
                </span>
              </div>
              <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flex: 1, gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'hsl(var(--color-text-muted))', fontWeight: 600 }}>
                  <Calendar size={14} /> <span>{post.date || 'In-Store Promotion'}</span>
                </div>
                <p style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-dark))', lineHeight: 1.5, margin: 0, flex: 1 }}>
                  {post.caption}
                </p>
                <button
                  className="btn-primary"
                  onClick={() => onSelectFlyer(idx)}
                  style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', padding: '0.6rem', fontSize: '0.85rem', borderRadius: '10px', marginTop: '0.5rem', fontWeight: 700 }}
                >
                  View Full Flyer <ZoomIn size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ background: 'white', border: '1px solid hsl(var(--color-border))', borderRadius: '20px', padding: '4rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', maxWidth: '560px', margin: '0 auto' }}>
          <Sparkles size={52} style={{ color: '#b45309' }} />
          <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'hsl(var(--color-text-dark))' }}>No Active Promotional Flyer Today</h3>
          <p style={{ fontSize: '0.95rem', color: 'hsl(var(--color-text-muted))', lineHeight: 1.6 }}>
            We currently have no active promotional flyer posted. Visit us in-store at 6520 36 St NE Unit 1125 for daily rollbacks and everyday low prices on Indian groceries!
          </p>
          <button className="btn-primary" onClick={onNavigateLocation} style={{ padding: '0.75rem 1.5rem', fontSize: '0.9rem', borderRadius: '12px', fontWeight: 700 }}>
            Get Store Directions & Hours
          </button>
        </div>
      )}
    </div>
  );
}
