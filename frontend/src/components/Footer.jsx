import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Globe, Instagram, Lock, Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div className="brand-icon-box" style={{ background: 'rgba(255,255,255,0.1)' }}>
                <Building2 size={20} />
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 21, fontWeight: 700, color: '#ffffff' }}>
                  SAB Loanss
                </div>
                <div style={{ fontSize: 11.5, color: '#94a3b8' }}>Genius Softtech Pvt Ltd · GS &amp; AS Solutions</div>
              </div>
            </div>
            <p style={{ fontSize: 13.5, color: '#cbd5e1', lineHeight: 1.6, margin: 0 }}>
              <MapPin size={14} style={{ display: 'inline', marginInlineEnd: 6, verticalAlign: '-2px', color: 'var(--amber-500)' }} />
              <strong>Office Address</strong>
              <br />
              Office No. 501, Vinita Corporate
              <br />
              Gokhale Road, Near Malhar Cinema
              <br />
              Thane West, Maharashtra 400602, India
            </p>
          </div>

          <div>
            <h6 className="footer-heading">{t('footerQuickLinks')}</h6>
            <ul className="footer-links">
              <li><Link to="/">{t('navHome')}</Link></li>
              <li><Link to="/career">{t('navAbout')}</Link></li>
              <li><Link to="/loans/personal-loan">Compare Loan Options</Link></li>
              <li><Link to="/#emi-calculator-section">{t('emiTitle')}</Link></li>
              <li><Link to="/blog">Financial Insights Blog</Link></li>
            </ul>
          </div>

          <div>
            <h6 className="footer-heading">{t('footerLegal')}</h6>
            <ul className="footer-links">
              <li><Link to="/privacy-policy">Privacy Policy</Link></li>
              <li><Link to="/terms-and-conditions">Terms &amp; Conditions</Link></li>
              <li><Link to="/login">Customer Portal</Link></li>
              <li><Link to="/admin-login">Admin Portal</Link></li>
            </ul>
          </div>

          <div>
            <h6 className="footer-heading">{t('footerPartner')}</h6>
            <ul className="footer-links">
              <li><Link to="/agent-channel-partner">Become a Channel Partner</Link></li>
              <li><Link to="/agent-registration">Agent Joining Form</Link></li>
              <li><Link to="/agent-login">Agent Login</Link></li>
              <li><Link to="/agent-dashboard">Agent Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h6 className="footer-heading">{t('footerContact')}</h6>
            <div style={{ fontSize: 13.5, color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              <a href="mailto:info.gspvtltd@gmail.com" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={14} color="#f59e0b" />
                <span>info.gspvtltd@gmail.com</span>
              </a>
              <a href="tel:+919773848168" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={14} color="#f59e0b" />
                <span>+91 9773848168</span>
              </a>
            </div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
              <a
                href="https://geniussofttech.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
                style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.16)', color: '#ffffff' }}
                title="Genius Softtech Website"
              >
                <Globe size={15} />
                <span>Website</span>
              </a>
              <a
                href="https://www.instagram.com/gs_as_solutions?igsh=MWQ5NzY0dDBtY3M5cA=="
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline btn-sm"
                style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.16)', color: '#ffffff' }}
                title="Instagram @gs_as_solutions"
              >
                <Instagram size={15} />
                <span>Instagram</span>
              </a>
            </div>
            <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.15)', height: 118 }}>
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3768.17113872752!2d72.9664669!3d19.1877261!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3be7b9783ffdf809%3A0x287b37b60e79bd2f!2sVineeta!5e0!3m2!1sen!2sin!4v1772611885920!5m2!1sen!2sin"
                width="100%"
                height="100%"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="SAB Loanss Thane West Office Location"
                style={{ border: 0 }}
              />
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Lock size={14} color="#f59e0b" />
            <span>{t('footerSecure')}</span>
          </div>
          <div>© 2026 SAB Loanss · Genius Softtech Pvt Ltd. All Rights Reserved.</div>
        </div>
      </div>
    </footer>
  );
}
