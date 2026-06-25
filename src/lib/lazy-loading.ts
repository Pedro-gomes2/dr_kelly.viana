/**
 * Lazy loading utilities para otimização de bundle size.
 * Importa componentes dinamicamente apenas quando necessário.
 */

import { lazy, Suspense } from 'react';

// IA Gerencial - Lazy Load
export const lazyLoadIAGerencial = () =>
  lazy(() =>
    import('@/components/IA/IAGerencialDashboard').then((module) => ({
      default: module.default,
    })),
  );

export const lazyLoadProductivityPillar = () =>
  lazy(() =>
    import('@/components/IA/ProductivityPillar').then((module) => ({
      default: module.default,
    })),
  );

export const lazyLoadFinancialPillar = () =>
  lazy(() =>
    import('@/components/IA/FinancialPillar').then((module) => ({
      default: module.default,
    })),
  );

export const lazyLoadLeadPillar = () =>
  lazy(() =>
    import('@/components/IA/LeadPillar').then((module) => ({
      default: module.default,
    })),
  );

// Court Integration - Lazy Load
export const lazyLoadCourtDashboard = () =>
  lazy(() =>
    import('@/components/Court/CourtDashboard').then((module) => ({
      default: module.default,
    })),
  );

export const lazyLoadCourtDocumentViewer = () =>
  lazy(() =>
    import('@/components/Court/CourtDocumentViewer').then((module) => ({
      default: module.default,
    })),
  );

export const lazyLoadCaseStatusTimeline = () =>
  lazy(() =>
    import('@/components/Court/CaseStatusTimeline').then((module) => ({
      default: module.default,
    })),
  );

// Recharts - Lazy Load (para reduzir bundle principal)
export const lazyLoadRecharts = () =>
  lazy(() => import('recharts').then((module) => module)),
