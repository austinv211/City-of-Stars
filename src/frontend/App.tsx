import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Route,
  RouterProvider,
} from "react-router";
import { Toaster } from "@/core/components/ui/sonner";
import { AuthProvider, useAuth } from "@/core/context/AuthContext";
import { CampaignProvider, useCampaign } from "@/core/context/CampaignContext";
import { CampaignCurrencyProvider } from "@/core/context/CurrencyContext";
import ProtectedRoute from "@/core/components/ProtectedRoute";
import { ErrorBoundary } from "@/core/components/ErrorBoundary";
import AppShell from "@/core/components/AppShell";
import { RollRequestPopup } from "@/features/characters/components/rolls/RollRequestPopup";
import EncounterGuard from "@/core/components/EncounterGuard";
import DmGuard from "@/core/components/DmGuard";
import AdminGuard from "@/core/components/AdminGuard";
import PlayerGuard from "@/core/components/PlayerGuard";
import LoginPage from "@/core/pages/LoginPage";
import NotFoundPage from "@/core/pages/NotFoundPage";
import CharactersPage from "@/features/characters/pages/CharactersPage";
import CharacterCreatePage from "@/features/characters/pages/CharacterCreatePage";
import CharacterViewPage from "@/features/characters/pages/CharacterViewPage";
import CampaignsPage from "@/features/campaign/pages/CampaignsPage";
import EncounterPage from "@/features/encounter/pages/EncounterPage";
import DmSessionsPage from "@/features/dm/pages/DmSessionsPage";
import DmEncountersPage from "@/features/dm/pages/DmEncountersPage";
import DmMonstersPage from "@/features/dm/pages/DmMonstersPage";
import DmCampaignsPage from "@/features/dm/pages/DmCampaignsPage";
import DmMembersPage from "@/features/dm/pages/DmMembersPage";
import DmCharactersPage from "@/features/dm/pages/DmCharactersPage";
import DmCharacterViewPage from "@/features/dm/pages/DmCharacterViewPage";
import DmWildMagicPage from "@/features/wildmagic/pages/DmWildMagicPage";
import MechanicsPage from "@/features/mechanics/pages/MechanicsPage";
import AddOnsPage from "@/features/addon-gallery/pages/AddOnsPage";
import { AddOnsProvider } from "@/core/addons/AddOnsContext";
import { registry } from "@/addons/registry";
import SchedulePage from "@/features/schedule/pages/SchedulePage";
import AdminWhitelistPage from "@/features/admin/pages/AdminWhitelistPage";
import AdminCampaignsPage from "@/features/admin/pages/AdminCampaignsPage";
import RealtimeDebugOverlay from "@/core/components/RealtimeDebugOverlay";
import { useDeepLinks } from "@/core/hooks/useDeepLinks";
import { useUpdateCheck } from "@/core/hooks/useUpdateCheck";

function RootRedirect() {
  const { isPlayer, isDM, loading } = useCampaign();
  const { isAdmin, isPlayerRole, loading: authLoading } = useAuth();
  if (loading || authLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }
  // DM (even with player role) lands in DM tools by default
  if (isDM || isAdmin) return <Navigate to="/dm/campaigns" replace />;
  if (isPlayer || isPlayerRole) return <Navigate to="/characters" replace />;
  return <Navigate to="/campaigns" replace />;
}

/**
 * A data router (decision 0023), so the sheet can block navigation while
 * picks are unsaved (useBlocker).
 */
const router = createBrowserRouter(
  createRoutesFromElements(
    <>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route
          element={
            <CampaignProvider>
              <CampaignCurrencyProvider>
                <AddOnsProvider registry={registry}>
                  <AppShell pageTop={<RollRequestPopup />} />
                </AddOnsProvider>
              </CampaignCurrencyProvider>
            </CampaignProvider>
          }
        >
          <Route path="/" element={<RootRedirect />} />
          {/* Campaigns page is accessible to all authenticated users as a fallback */}
          <Route
            path="/campaigns"
            element={
              <ErrorBoundary>
                <CampaignsPage />
              </ErrorBoundary>
            }
          />
          <Route path="/campaign" element={<Navigate to="/campaigns" replace />} />
          {/* Schedule: every member marks availability; the DM sets the session */}
          <Route
            path="/schedule"
            element={
              <ErrorBoundary>
                <SchedulePage />
              </ErrorBoundary>
            }
          />
          {/* Player-only routes */}
          <Route element={<PlayerGuard />}>
            <Route path="/characters" element={<CharactersPage />} />
            <Route path="/characters/new" element={<CharacterCreatePage />} />
            <Route path="/characters/:characterId" element={<CharacterViewPage />} />
          </Route>
          {/* Encounter — player view (always player mode regardless of DM role) */}
          <Route element={<EncounterGuard />}>
            <Route
              path="/encounter"
              element={
                <ErrorBoundary>
                  <EncounterPage playerMode={true} />
                </ErrorBoundary>
              }
            />
          </Route>
          {/* DM-only routes */}
          <Route path="/dm" element={<Navigate to="/dm/campaigns" replace />} />
          <Route element={<DmGuard />}>
            <Route path="/dm/campaigns" element={<DmCampaignsPage />} />
            <Route path="/dm/members" element={<DmMembersPage />} />
            <Route path="/dm/characters" element={<DmCharactersPage />} />
            <Route
              path="/dm/characters/:characterId"
              element={<DmCharacterViewPage />}
            />
            <Route path="/dm/sessions" element={<DmSessionsPage />} />
            <Route path="/dm/encounters" element={<DmEncountersPage />} />
            <Route
              path="/dm/encounters/active"
              element={
                <ErrorBoundary>
                  <EncounterPage />
                </ErrorBoundary>
              }
            />
            <Route path="/dm/monsters" element={<DmMonstersPage />} />
            <Route path="/dm/wild-magic" element={<DmWildMagicPage />} />
            <Route path="/dm/mechanics" element={<MechanicsPage />} />
            <Route path="/dm/addons" element={<AddOnsPage />} />
          </Route>
          {/* Admin-only routes */}
          <Route element={<AdminGuard />}>
            <Route path="/admin/whitelist" element={<AdminWhitelistPage />} />
            <Route path="/admin/campaigns" element={<AdminCampaignsPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </>,
  ),
);

export default function App() {
  // At the root, not in AppShell, so the login screen hears about updates too.
  useUpdateCheck();
  useDeepLinks();
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <Toaster position="bottom-right" />
      {/* Not under the E2E suite (vite --mode e2e): it opens over the page. */}
      {import.meta.env.DEV && import.meta.env.MODE !== "e2e" && (
        <RealtimeDebugOverlay />
      )}
    </AuthProvider>
  );
}
