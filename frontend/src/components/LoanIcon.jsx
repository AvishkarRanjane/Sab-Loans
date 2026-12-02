import React from 'react';
import {
  Briefcase,
  Car,
  Coins,
  CreditCard,
  GraduationCap,
  HardHat,
  Home,
  LineChart,
  Sprout,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';

export function LoanIcon({ slug, size = 22 }) {
  switch (slug) {
    case 'personal-loan':
      return <Wallet size={size} />;
    case 'business-loan':
      return <Briefcase size={size} />;
    case 'home-loan':
      return <Home size={size} />;
    case 'education-loan':
      return <GraduationCap size={size} />;
    case 'vehicle-loan':
      return <Car size={size} />;
    case 'credit-card':
      return <CreditCard size={size} />;
    case 'top-up-loan':
      return <TrendingUp size={size} />;
    case 'loan-against-share':
      return <LineChart size={size} />;
    case 'group-finance':
      return <Users size={size} />;
    case 'construction-finance':
      return <HardHat size={size} />;
    case 'instant-loan':
      return <Zap size={size} />;
    case 'gold-loan':
      return <Coins size={size} />;
    case 'agriculture-loan':
      return <Sprout size={size} />;
    default:
      return <Wallet size={size} />;
  }
}
