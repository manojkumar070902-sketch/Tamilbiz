import { useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, authFetch, logOut, signInWithGoogle } from './lib/firebase';
import LandingPage from './components/LandingPage';
import AppShell from './components/AppShell';
import DashboardView from './components/DashboardView';
import BusinessProfileView from './components/BusinessProfileView';
import AdGeneratorView from './components/AdGeneratorView';
import PosterStudioView from './components/PosterStudioView';
import FestivalsView from './components/FestivalsView';
import WhatsAppView from './components/WhatsAppView';
import CatalogueView from './components/CatalogueView';
import SubscriptionView from './components/SubscriptionView';
import AdminDashboardView from './components/AdminDashboardView';
import type {
  AppSection,
  BusinessProfile,
  CreditsState,
  PrefillPayload,
  Product,
  WorkspaceState,
} from './types';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tamilbiz-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [workspace, setWorkspace] = useState<WorkspaceState | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');

  const [products, setProducts] = useState<Product[]>([]);
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [adPrefill, setAdPrefill] = useState<PrefillPayload | null>(null);
  const [posterPrefill, setPosterPrefill] = useState<PrefillPayload | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('tamilbiz-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const loadWorkspace = useCallback(async () => {
    setWorkspaceLoading(true);
    setWorkspaceError('');
    try {
      const [meRes, prodRes] = await Promise.all([
        authFetch('/api/me'),
        authFetch('/api/products'),
      ]);
      const meData = await meRes.json();
      if (!meRes.ok) {
        throw new Error(meData.error || 'Could not load your workspace.');
      }
      setWorkspace(meData as WorkspaceState);

      if (prodRes.ok) {
        const prodData = await prodRes.json();
        setProducts(prodData.products ?? []);
      }
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Unable to connect to TamilBiz workspace.',
      );
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        loadWorkspace();
      } else {
        setWorkspace(null);
        setProducts([]);
        setWorkspaceError('');
        setActiveSection('dashboard');
      }
    });
    return () => unsub();
  }, [loadWorkspace]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setWorkspace(null);
    setActiveSection('dashboard');
  };

  const handleProfileSaved = (updatedProfile: BusinessProfile) => {
    setWorkspace((prev) => (prev ? { ...prev, profile: updatedProfile } : prev));
  };

  const handleCreditsUpdated = (partial: Partial<CreditsState>) => {
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            credits: {
              ...prev.credits,
              ...partial,
            },
          }
        : prev,
    );
  };

  const handleSendToAdGenerator = (payload: PrefillPayload) => {
    setAdPrefill(payload);
    setActiveSection('ad-generator');
  };

  const handleSendToPoster = (payload: PrefillPayload) => {
    setPosterPrefill(payload);
    setActiveSection('poster-studio');
  };

  // Unauthenticated view (also shown immediately while Firebase initializes so no blank screen)
  if (!authReady || !firebaseUser) {
    return (
      <LandingPage
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((prev) => !prev)}
        onSignIn={handleSignIn}
        authLoading={authLoading}
        authError={authError}
      />
    );
  }

  if (workspaceLoading && !workspace) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1120] px-6">
        <div className="text-center space-y-3">
          <p className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            TamilBiz
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Loading your business workspace...
          </p>
        </div>
      </div>
    );
  }

  if (workspaceError && !workspace) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B1120] px-6">
        <div className="max-w-md w-full p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <p className="text-xl font-bold text-slate-950 dark:text-white">
            Unable to open workspace
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{workspaceError}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={loadWorkspace}
              className="px-5 py-2 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!workspace) {
    return null;
  }

  return (
    <AppShell
      workspace={workspace}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      darkMode={darkMode}
      onToggleTheme={() => setDarkMode((prev) => !prev)}
      onSignOut={handleSignOut}
    >
      {activeSection === 'dashboard' && (
        <DashboardView workspace={workspace} onNavigate={setActiveSection} />
      )}

      {activeSection === 'profile' && (
        <BusinessProfileView
          profile={workspace.profile}
          defaultOwnerName={workspace.user.displayName}
          onProfileSaved={handleProfileSaved}
        />
      )}

      {activeSection === 'ad-generator' && (
        <AdGeneratorView
          profile={workspace.profile}
          credits={workspace.credits}
          aiConfigured={workspace.aiConfigured}
          products={products}
          prefill={adPrefill}
          onClearPrefill={() => setAdPrefill(null)}
          onCreditsUpdated={handleCreditsUpdated}
          onSendToPoster={handleSendToPoster}
          onRefreshWorkspace={loadWorkspace}
        />
      )}

      {activeSection === 'poster-studio' && (
        <PosterStudioView
          profile={workspace.profile}
          credits={workspace.credits}
          prefill={posterPrefill}
          onClearPrefill={() => setPosterPrefill(null)}
          onCreditsUpdated={handleCreditsUpdated}
          onRefreshWorkspace={loadWorkspace}
        />
      )}

      {activeSection === 'festivals' && (
        <FestivalsView
          profile={workspace.profile}
          onSendToPoster={handleSendToPoster}
          onSendToAdGenerator={handleSendToAdGenerator}
        />
      )}

      {activeSection === 'whatsapp' && (
        <WhatsAppView profile={workspace.profile} />
      )}

      {activeSection === 'catalogue' && (
        <CatalogueView
          products={products}
          onProductsChanged={setProducts}
          onGenerateAd={handleSendToAdGenerator}
          onMakePoster={handleSendToPoster}
          onRefreshWorkspace={loadWorkspace}
        />
      )}

      {activeSection === 'subscription' && (
        <SubscriptionView workspace={workspace} />
      )}

      {activeSection === 'admin' && workspace.user.isAdmin && (
        <AdminDashboardView />
      )}
    </AppShell>
  );
}
