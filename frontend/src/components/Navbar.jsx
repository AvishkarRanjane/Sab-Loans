import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  Check,
  ChevronDown,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCheck,
  UserCircle,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import { LoanIcon } from './LoanIcon';

const FALLBACK_LOANS = [
  { slug: 'personal-loan', name: 'Personal Loan', min_rate: 10.25 },
  { slug: 'business-loan', name: 'Business Loan', min_rate: 11.5 },
  { slug: 'home-loan', name: 'Home Loan', min_rate: 8.35 },
  { slug: 'education-loan', name: 'Education Loan', min_rate: 8.85 },
  { slug: 'vehicle-loan', name: 'Vehicle Loan', min_rate: 8.75 },
  { slug: 'credit-card', name: 'Credit Card', min_rate: 13.5 },
  { slug: 'top-up-loan', name: 'Top-Up Loan', min_rate: 8.65 },
  { slug: 'loan-against-share', name: 'Loan Against Share', min_rate: 9.25 },
  { slug: 'group-finance', name: 'Group Finance', min_rate: 12.0 },
  { slug: 'construction-finance', name: 'Construction Finance', min_rate: 10.5 },
  { slug: 'instant-loan', name: 'Instant Loan', min_rate: 12.9 },
  { slug: 'gold-loan', name: 'Gold Loan', min_rate: 8.7 },
  { slug: 'agriculture-loan', name: 'Agriculture Loan', min_rate: 7.0 },
];

export function Navbar() {
  const { langCode, setLangCode, languages, t } = useLanguage();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [loansOpen, setLoansOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loans, setLoans] = useState(FALLBACK_LOANS);

  const headerRef = useRef(null);
  const loansRef = useRef(null);
  const portalRef = useRef(null);
  const langRef = useRef(null);

  const activeLang = languages.find((l) => l.code === langCode) || languages[0];

  useEffect(() => {
    setLoansOpen(false);
    setPortalOpen(false);
    setLangOpen(false);
    setMobileOpen(false);
  }, [pathname, hash]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    apiRequest('/api/public/loans')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) setLoans(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (loansRef.current && !loansRef.current.contains(e.target)) setLoansOpen(false);
      if (portalRef.current && !portalRef.current.contains(e.target)) setPortalOpen(false);
      if (langRef.current && !langRef.current.contains(e.target)) setLangOpen(false);
      if (headerRef.current && !headerRef.current.contains(e.target)) setMobileOpen(false);
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLoansOpen(false);
        setPortalOpen(false);
        setLangOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const dashboardRoute = () => {
    if (!user) return '/login';
    if (user.role === 'agent') return '/agent-dashboard';
    if (user.role === 'agent_admin') return '/agent-admin';
    if (user.role === 'content_admin') return '/content-admin';
    return '/dashboard';
  };

  return (
    <header ref={headerRef} className={`sab-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container nav-bar">
        <Link to="/" className="brand-mark" onClick={() => setMobileOpen(false)}>
          <div className="brand-icon-box">
            <Building2 size={19} />
          </div>
          <div>
            <span className="brand-wordmark">{t('brandName')}</span>
            <span className="brand-sub">GS &amp; AS Solutions</span>
          </div>
        </Link>

        <nav className={`nav-links ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Primary">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-item-btn ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            {t('navHome')}
          </NavLink>

          <NavLink
            to="/career"
            className={({ isActive }) => `nav-item-btn ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            {t('navAbout')}
          </NavLink>

          <div className="nav-loans-anchor" ref={loansRef}>
            <button
              type="button"
              className={`nav-item-btn ${loansOpen ? 'active' : ''}`}
              onClick={() => {
                setLoansOpen((prev) => !prev);
                setLangOpen(false);
                setPortalOpen(false);
              }}
              aria-expanded={loansOpen}
            >
              <span>{t('navLoans')}</span>
              <ChevronDown size={15} style={{ transform: loansOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
            </button>

            {loansOpen && (
              <div className="mega-dropdown">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 14, color: 'var(--navy-900)' }}>All 13 Loan Programs</strong>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Compare bank rates or apply directly</span>
                </div>
                <div className="mega-grid">
                  {loans.map((loan) => (
                    <div key={loan.slug} className="mega-loan-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ color: 'var(--cobalt-700)' }}>
                          <LoanIcon slug={loan.slug} size={18} />
                        </span>
                        <div>
                          <div className="mega-loan-title">{loan.name}</div>
                          <div className="mega-loan-rate tabular-nums">From {loan.min_rate}% p.a.</div>
                        </div>
                      </div>
                      <div className="mega-loan-actions">
                        <Link
                          to={`/loans/${loan.slug}`}
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setLoansOpen(false);
                            setMobileOpen(false);
                          }}
                        >
                          Compare
                        </Link>
                        <Link
                          to={`/apply/${loan.slug}`}
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            setLoansOpen(false);
                            setMobileOpen(false);
                          }}
                        >
                          Apply
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <NavLink
            to="/blog"
            className={({ isActive }) => `nav-item-btn ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            {t('navBlog')}
          </NavLink>

          <NavLink
            to="/agent-channel-partner"
            className={({ isActive }) => `nav-item-btn ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            {t('navPartner')}
          </NavLink>
        </nav>

        <div className="nav-actions">
          {/* Compact 12-Language Dropdown inside Header Controls */}
          <div className="nav-dropdown-anchor" ref={langRef}>
            <button
              type="button"
              className="lang-trigger"
              aria-label="Select Language"
              aria-expanded={langOpen}
              onClick={() => {
                setLangOpen((prev) => !prev);
                setPortalOpen(false);
                setLoansOpen(false);
              }}
            >
              <Globe size={15} color="var(--cobalt-700)" />
              <span className="lang-trigger-label">{activeLang.native}</span>
              <ChevronDown size={13} />
            </button>

            {langOpen && (
              <div className="lang-popover" role="menu" aria-label="Language selection">
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', padding: '4px 8px 8px', borderBottom: '1px solid var(--border-subtle)', marginBottom: 6 }}>
                  Choose Language (12 Indian Languages)
                </div>
                <div className="lang-popover-grid">
                  {languages.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={langCode === lang.code}
                      className={`lang-option-btn ${langCode === lang.code ? 'active' : ''}`}
                      onClick={() => {
                        setLangCode(lang.code);
                        setLangOpen(false);
                      }}
                    >
                      <span>
                        <span style={{ display: 'block', lineHeight: 1.2 }}>{lang.native}</span>
                        {lang.code !== 'en' && <span className="lang-option-en">{lang.english}</span>}
                      </span>
                      {langCode === lang.code && <Check size={14} />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Account / Portal Menu */}
          <div className="nav-dropdown-anchor" ref={portalRef}>
            {user ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setPortalOpen((prev) => !prev);
                  setLangOpen(false);
                  setLoansOpen(false);
                }}
              >
                <UserCircle size={16} />
                <span>{user.name.split(' ')[0]}</span>
                <ChevronDown size={14} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setPortalOpen((prev) => !prev);
                  setLangOpen(false);
                  setLoansOpen(false);
                }}
              >
                <UserCircle size={16} />
                <span>{t('navLogin')}</span>
                <ChevronDown size={14} />
              </button>
            )}

            {portalOpen && (
              <div className="portal-menu">
                {user ? (
                  <>
                    <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border-subtle)', marginBottom: 4 }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{user.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                        {user.role.replace('_', ' ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="portal-menu-item"
                      onClick={() => {
                        setPortalOpen(false);
                        navigate(dashboardRoute());
                      }}
                    >
                      <LayoutDashboard size={16} />
                      <span>{t('navDashboard')}</span>
                    </button>
                    <button
                      type="button"
                      className="portal-menu-item"
                      style={{ color: 'var(--rose-600)' }}
                      onClick={() => {
                        logout();
                        setPortalOpen(false);
                        navigate('/');
                      }}
                    >
                      <LogOut size={16} />
                      <span>Sign Out</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="portal-menu-item" onClick={() => setPortalOpen(false)}>
                      <UserCircle size={16} />
                      <span>{t('customerLogin')}</span>
                    </Link>
                    <Link to="/agent-login" className="portal-menu-item" onClick={() => setPortalOpen(false)}>
                      <UserCheck size={16} />
                      <span>{t('agentLogin')}</span>
                    </Link>
                    <Link to="/agent-registration" className="portal-menu-item" onClick={() => setPortalOpen(false)}>
                      <Building2 size={16} />
                      <span>Become a Partner</span>
                    </Link>
                    <div style={{ height: 1, background: 'var(--border-subtle)', margin: '4px 0' }} />
                    <Link to="/admin-login" className="portal-menu-item" onClick={() => setPortalOpen(false)}>
                      <ShieldCheck size={16} />
                      <span>{t('adminPortal')}</span>
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>
    </header>
  );
}
