import { useState, type ReactNode } from "react";
import { Outlet } from "react-router";
import { BookOpen, LogOut, Settings } from "lucide-react";
import { useCampaign } from "@/core/context/CampaignContext";
import { useAuth } from "@/core/context/AuthContext";
import { DiceProvider } from "@/features/encounter/context/DiceContext";
import { RulesLookupProvider } from "@/features/rules/context/RulesLookupProvider";
import { useRulesLookup } from "@/features/rules/context/RulesLookupContext";
import { TooltipProvider } from "@/core/components/ui/tooltip";
import { Button } from "@/core/components/ui/button";
import { Badge } from "@/core/components/ui/badge";
import { Separator } from "@/core/components/ui/separator";
import { PageBoundary } from "@/core/components/PageBoundary";
import { TitleBar } from "@/core/components/TitleBar";
import { NavSections } from "@/core/components/nav/NavSections";
import { MobileNav } from "@/core/components/nav/MobileNav";
import { RequestsButton } from "@/core/components/mechanics/RequestsButton";
import { PhoneAppBar } from "@/core/components/nav/PhoneAppBar";
import { CampaignSelector } from "@/core/components/nav/CampaignSelector";
import { TabletRail } from "@/core/components/nav/TabletRail";
import { useMotionAttribute } from "@/core/hooks/useFeelPrefs";
import DiceRollOverlay from "./DiceRollOverlay";
import { AccountDialog } from "./AccountDialog";
import { DisplayNamePrompt } from "./DisplayNamePrompt";
import { SurgeAnnouncer } from "./wildmagic/SurgeAnnouncer";

/** The desktop sidebar's way into the Rules Reference, with its shortcut. */
function SidebarRulesButton() {
  const { openRules } = useRulesLookup();
  const mac = /Mac|iPhone|iPad/.test(navigator.userAgent);
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label="Rules Reference"
      className="w-full justify-start gap-2 text-foreground hover:text-primary"
      onClick={openRules}
    >
      <BookOpen className="h-4 w-4 text-primary" />
      Rules Reference
      <kbd className="ml-auto border border-border/60 px-1.5 font-sans text-[10px] text-muted-foreground">
        {mac ? "⌘K" : "Ctrl K"}
      </kbd>
    </Button>
  );
}

/** Identity + account controls, for the desktop sidebar footer. */
function SidebarFooter({ onOpenAccount }: { onOpenAccount: () => void }) {
  const { user, isAdmin, isPlayerRole, signOut, displayName } = useAuth();
  const { isDM } = useCampaign();

  return (
    <div className="space-y-1 p-3">
      <div className="flex items-start gap-1 px-2 py-1">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-foreground">{displayName}</p>
          <p className="truncate text-[10px] leading-tight text-muted-foreground">
            {user?.email}
          </p>
          {isDM && (
            <Badge variant="secondary" className="mt-1 text-[10px]">
              Dungeon Master
            </Badge>
          )}
          {isPlayerRole && !isDM && !isAdmin && (
            <Badge variant="outline" className="mt-1 text-[10px]">
              Player
            </Badge>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
          onClick={onOpenAccount}
          aria-label="Account settings"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
        onClick={() => {
          void signOut();
        }}
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </Button>
    </div>
  );
}

/**
 * Application shell.
 *
 * Three layouts, selected by CSS rather than by a JS breakpoint hook. That
 * matters: switching on `useBreakpoint()` would unmount and remount the whole
 * nav tree on every resize across a boundary, and would flash the wrong layout
 * for a frame on first paint. Media queries do it for free.
 *
 *   < 768px     phone  — campaign app bar on top, tab bar at the bottom
 *   768-1023px  tablet — 88px icon rail (TabletRail); on a short screen,
 *               a phone held sideways, compact rows instead
 *   >= 1024px   desktop — 224px labelled sidebar. From lg, not xl: the
 *               desktop app opens at 1200x800, and at 1024 the sidebar still
 *               leaves 800px of content
 *
 * `h-dvh` rather than `h-screen`: `vh` on mobile browsers includes the area
 * behind the retracting URL bar, which would push the bottom tab bar off-screen.
 */
/**
 * The signed-in app's frame. `pageTop` draws above every page, inside the
 * shell's providers: the app gives it the roll request pop-up (decision
 * 0091), which lives in a feature that core may not import.
 */
export default function AppShell({ pageTop }: { pageTop?: ReactNode }) {
  const [accountOpen, setAccountOpen] = useState(false);
  useMotionAttribute();

  const openAccount = () => {
    setAccountOpen(true);
  };

  return (
    <DiceProvider>
      <RulesLookupProvider>
        <TooltipProvider>
          <div className="flex h-dvh flex-col overflow-hidden bg-background">
            {/* Desktop Tauri window chrome; renders nothing on a mobile shell. */}
            <TitleBar />

            {/* Phone: the campaign and the light bar, under the status bar. */}
            <PhoneAppBar />

            <div className="flex flex-1 overflow-hidden">
              {/* ── Tablet: labelled rail ─────────────────────────────────── */}
              <TabletRail onOpenAccount={openAccount} />

              {/* ── Desktop: full sidebar ──────────────────────────────────── */}
              <aside className="hidden w-56 shrink-0 flex-col border-r border-border/40 bg-card pl-[var(--safe-left)] pt-[var(--safe-top)] lg:flex">
                <div className="flex h-12 items-center gap-1 border-b border-border/40 pl-4 pr-1">
                  <div className="min-w-0 flex-1">
                    <CampaignSelector />
                  </div>
                  <RequestsButton />
                </div>
                <div data-scroll-container className="flex-1 overflow-y-auto p-2 pt-3">
                  <NavSections variant="full" />
                </div>
                <div className="px-3 pt-2">
                  <SidebarRulesButton />
                </div>
                <Separator className="mt-2" />
                <SidebarFooter onOpenAccount={openAccount} />
              </aside>

              {/* ── Content ────────────────────────────────────────────────── */}
              {/* Below md the tab bar takes the bottom inset; beside a rail or
                  sidebar (a phone held sideways) the content meets the screen's
                  bottom and far edge itself. */}
              {/* Focusable, so a keyboard can scroll it when a page has nothing
                  focusable in it -- on a short screen, a list of names can
                  still be taller than the window. */}
              <main
                data-scroll-container
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- axe's scrollable-region-focusable asks exactly this of a scrolling region
                tabIndex={0}
                className="flex min-w-0 flex-1 flex-col overflow-auto focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring/40 md:pb-[var(--safe-bottom)] md:pr-[var(--safe-right)] md:pt-[var(--safe-top)]"
              >
                {pageTop}
                <PageBoundary>
                  <Outlet />
                </PageBoundary>
              </main>
            </div>

            {/* Phone bottom tab bar + overflow sheet. */}
            <MobileNav onOpenAccount={openAccount} />
          </div>

          <DiceRollOverlay />
          <AccountDialog open={accountOpen} onOpenChange={setAccountOpen} />
          <DisplayNamePrompt />
          <SurgeAnnouncer />
        </TooltipProvider>
      </RulesLookupProvider>
    </DiceProvider>
  );
}
