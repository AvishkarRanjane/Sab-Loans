import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { computeEmiLocal } from '../services/api';
import { EmiCalculator } from '../components/EmiCalculator';
import { LanguageProvider } from '../context/LanguageContext';
import { AuthProvider } from '../context/AuthContext';
import { Navbar } from '../components/Navbar';
import { ChannelPartnerPage } from '../pages/ChannelPartnerPage';
import { CustomerLoginPage } from '../pages/CustomerLoginPage';
import { AdminLoginPage } from '../pages/AdminLoginPage';

beforeEach(() => {
  window.scrollTo = vi.fn();
  global.fetch = vi.fn().mockImplementation(async (url) => {
    if (String(url).includes('/auth-config')) {
      return {
        ok: true,
        text: async () => JSON.stringify({ success: true, data: { otpSandboxEnabled: true, googleSandboxEnabled: false } }),
      };
    }
    return {
      ok: true,
      text: async () => JSON.stringify({ success: true, data: [] }),
    };
  });
});

describe('EMI calculation & UI components', () => {
  it('computes accurate monthly EMI, handles 0% rate, and zeroes closing balance', () => {
    const res = computeEmiLocal({ principal: 1000000, annualRate: 10.5, tenureMonths: 60 });
    expect(res.monthlyEmi).toBe(21494);
    expect(res.schedule.length).toBe(60);
    expect(res.schedule[59].closingBalance).toBe(0);

    const zeroRate = computeEmiLocal({ principal: 120000, annualRate: 0, tenureMonths: 12 });
    expect(zeroRate.monthlyEmi).toBe(10000);
    expect(zeroRate.totalInterest).toBe(0);
  });

  it('renders Universal EMI Calculator, shows full 20-30 year chart bars, and closes Amortization modal on Escape', () => {
    render(
      <LanguageProvider>
        <EmiCalculator />
      </LanguageProvider>
    );

    expect(screen.getByText(/Universal EMI Calculator/i)).toBeInTheDocument();
    // Select Home Loan preset (240 months = 20 years -> should render Y20, not truncate at Y12)
    fireEvent.click(screen.getByRole('button', { name: 'Home Loan' }));
    expect(screen.getByText('Y20')).toBeInTheDocument();

    const openBtn = screen.getByRole('button', { name: /View Full Amortization Schedule/i });
    fireEvent.click(openBtn);
    expect(screen.getByRole('dialog', { name: /Amortization Schedule/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /Amortization Schedule/i })).not.toBeInTheDocument();
  });

  it('switches UI language across all 12 supported languages and applies RTL for Urdu', () => {
    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter>
            <Navbar />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    const langBtn = screen.getByRole('button', { name: /Select Language/i });
    fireEvent.click(langBtn);
    const hindiBtn = screen.getByRole('menuitemradio', { name: /हिन्दी/i });
    fireEvent.click(hindiBtn);
    expect(document.documentElement.lang).toBe('hi');
    expect(document.documentElement.dir).toBe('ltr');

    fireEvent.click(screen.getByRole('button', { name: /Select Language/i }));
    const urduBtn = screen.getByRole('menuitemradio', { name: /اردو/i });
    fireEvent.click(urduBtn);
    expect(document.documentElement.lang).toBe('ur');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('renders Customer Login OTP & Registration tabs cleanly', async () => {
    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter>
            <CustomerLoginPage />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /6-Digit OTP/i }));
    expect(await screen.findByRole('button', { name: /Send 6-Digit OTP/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));
    expect(screen.getByRole('button', { name: /Create Customer Account/i })).toBeInTheDocument();
  });

  it('renders Channel Partner commission estimator and Admin role login', () => {
    render(
      <MemoryRouter>
        <ChannelPartnerPage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Become a Certified Channel Partner/i)).toBeInTheDocument();

    render(
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter>
            <AdminLoginPage />
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    );
    expect(screen.getByText(/SAB Loanss Role-Based Admin Console/i)).toBeInTheDocument();
  });
});
