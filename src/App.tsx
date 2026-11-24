import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Calculator,
  Home,
  MapPin,
  Moon,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { CommunityHub } from './components/CommunityHub';
import { DailyPlanAndAssistant } from './components/DailyPlanAndAssistant';
import { ImpactExplorer } from './components/ImpactExplorer';
import { IndoorAirLab } from './components/IndoorAirLab';
import { LocationSelectorModal } from './components/LocationSelectorModal';
import { OverviewSection } from './components/OverviewSection';
import { DEFAULT_LOCATION, DEFAULT_PROFILE } from './data/cleanAirData';
import type {
  AirQualitySnapshot,
  ChatTurn,
  GeneratedDailyPlan,
  HouseholdProfile,
  LocationChoice,
} from './types/air';

type ActiveTab = 'overview' | 'plan' | 'indoor' | 'impact' | 'community';

const STORAGE_KEYS = {
  location: 'sag_location_v1',
  profile: 'sag_profile_v1',
  indoorChecks: 'sag_indoor_checks_v1',
  communityPledges: 'sag_community_pledges_v1',
  theme: 'sag_theme_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function safeParseJson(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      res.ok
        ? 'Received an unexpected response format from the server.'
        : `Server returned HTTP ${res.status}. Please try again.`
    );
  }
}

const NAV_ITEMS: { id: ActiveTab; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', mobileLabel: 'Air', icon: Activity },
  { id: 'plan', label: 'Daily Plan', mobileLabel: 'Plan', icon: Sparkles },
  { id: 'indoor', label: 'Indoor Air', mobileLabel: 'Indoor', icon: Home },
  { id: 'impact', label: 'Impact', mobileLabel: 'Impact', icon: Calculator },
  { id: 'community', label: 'Community', mobileLabel: 'Group', icon: Users },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = readStorage<'dark' | 'light'>(STORAGE_KEYS.theme, 'dark');
    return saved !== 'light';
  });

  const [location, setLocation] = useState<LocationChoice>(() => {
    const stored = readStorage<Partial<LocationChoice>>(STORAGE_KEYS.location, DEFAULT_LOCATION);
    if (
      typeof stored?.name === 'string' &&
      typeof stored?.latitude === 'number' &&
      !Number.isNaN(stored.latitude) &&
      typeof stored?.longitude === 'number' &&
      !Number.isNaN(stored.longitude)
    ) {
      return {
        name: stored.name,
        region: typeof stored.region === 'string' ? stored.region : '',
        country: typeof stored.country === 'string' ? stored.country : '',
        latitude: stored.latitude,
        longitude: stored.longitude,
      };
    }
    return DEFAULT_LOCATION;
  });
  const [profile, setProfile] = useState<HouseholdProfile>(() => {
    const stored = readStorage<Partial<HouseholdProfile>>(STORAGE_KEYS.profile, DEFAULT_PROFILE);
    return {
      householdType:
        typeof stored?.householdType === 'string'
          ? stored.householdType
          : DEFAULT_PROFILE.householdType,
      commuteMode:
        typeof stored?.commuteMode === 'string' ? stored.commuteMode : DEFAULT_PROFILE.commuteMode,
      homeSetup:
        typeof stored?.homeSetup === 'string' ? stored.homeSetup : DEFAULT_PROFILE.homeSetup,
      sensitivities: Array.isArray(stored?.sensitivities)
        ? stored.sensitivities.filter((s): s is string => typeof s === 'string')
        : DEFAULT_PROFILE.sensitivities,
      budgetFocus:
        typeof stored?.budgetFocus === 'string' ? stored.budgetFocus : DEFAULT_PROFILE.budgetFocus,
    };
  });
  const [indoorChecks, setIndoorChecks] = useState<string[]>(() => {
    const stored = readStorage<unknown>(STORAGE_KEYS.indoorChecks, []);
    return Array.isArray(stored) ? stored.filter((x): x is string => typeof x === 'string') : [];
  });
  const [communityPledges, setCommunityPledges] = useState<string[]>(() => {
    const stored = readStorage<unknown>(STORAGE_KEYS.communityPledges, []);
    return Array.isArray(stored) ? stored.filter((x): x is string => typeof x === 'string') : [];
  });

  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const [air, setAir] = useState<AirQualitySnapshot | null>(null);
  const [loadingAir, setLoadingAir] = useState<boolean>(false);

  const [plan, setPlan] = useState<GeneratedDailyPlan | null>(null);
  const [planLoading, setPlanLoading] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string>('');

  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(darkMode ? 'dark' : 'light'));
    } catch {
      // ignore storage quota issues
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.location, JSON.stringify(location));
    } catch {
      // ignore
    }
  }, [location]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.indoorChecks, JSON.stringify(indoorChecks));
    } catch {
      // ignore
    }
  }, [indoorChecks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.communityPledges, JSON.stringify(communityPledges));
    } catch {
      // ignore
    }
  }, [communityPledges]);

  const fetchAirQuality = useCallback(async (loc: LocationChoice) => {
    setLoadingAir(true);
    try {
      const res = await fetch(
        `/api/air-quality?latitude=${encodeURIComponent(loc.latitude)}&longitude=${encodeURIComponent(
          loc.longitude
        )}`
      );
      const data = (await safeParseJson(res)) as AirQualitySnapshot;
      setAir(data);
    } catch {
      setAir({
        status: 'unavailable',
        source: 'Open-Meteo Air Quality Model',
        sourceNote: 'Could not connect to the air quality service.',
        latitude: loc.latitude,
        longitude: loc.longitude,
        timezone: 'UTC',
        timestamp: null,
        usAqi: null,
        europeanAqi: null,
        pm25: null,
        pm10: null,
        no2: null,
        ozone: null,
        co: null,
        dust: null,
        uvIndex: null,
        severity: 'unavailable',
        categoryLabel: 'Unavailable',
        healthSummary:
          'Unable to retrieve live air data right now. Check your connection and try refreshing.',
        hourly: [],
        bestOutdoorWindow: null,
        peakPollutionWindow: null,
      });
    } finally {
      setLoadingAir(false);
    }
  }, []);

  useEffect(() => {
    fetchAirQuality(location);
  }, [location, fetchAirQuality]);

  const handleGeneratePlan = useCallback(async () => {
    setPlanLoading(true);
    setPlanError('');
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: [location.name, location.country].filter(Boolean).join(', '),
          profile,
          airQuality: air,
        }),
      });
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate daily plan.');
      }
      setPlan(data as GeneratedDailyPlan);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Unable to generate daily plan.');
    } finally {
      setPlanLoading(false);
    }
  }, [location, profile, air]);

  const handleAskAssistant = useCallback(
    async (question: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;

      const userTurnId = `u-${Date.now()}`;
      setChatTurns((prev) => [
        ...prev,
        {
          id: userTurnId,
          role: 'user',
          question: trimmed,
          createdAt: new Date().toISOString(),
        },
      ]);
      setChatLoading(true);

      const historySummary = chatTurns
        .filter((t) => t.role === 'assistant' && t.reply)
        .slice(-3)
        .map((t) => ({
          question: '',
          headline: t.reply?.headline ?? '',
        }));

      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            location: [location.name, location.country].filter(Boolean).join(', '),
            profile,
            airQuality: air,
            question: trimmed,
            history: historySummary,
          }),
        });
        const data = await safeParseJson(res);
        if (!res.ok) {
          throw new Error(data.error || 'Assistant request failed.');
        }

        setChatTurns((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            reply: data,
            createdAt: new Date().toISOString(),
          },
        ]);
      } catch (err) {
        setChatTurns((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            error: err instanceof Error ? err.message : 'Unable to reach Smart Air Guardian right now.',
            createdAt: new Date().toISOString(),
          },
        ]);
      } finally {
        setChatLoading(false);
      }
    },
    [location, profile, air, chatTurns]
  );

  const navigateWithPrompt = useCallback((tab: ActiveTab, prompt?: string) => {
    setActiveTab(tab);
    if (prompt) {
      setPendingPrompt(prompt);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleIndoorCheck = (id: string) => {
    setIndoorChecks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleTogglePledge = (id: string) => {
    setCommunityPledges((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F8F6] dark:bg-[#07130F] text-[#0F1F18] dark:text-[#EDF6F0]">
      {/* Desktop Top Bar (Strictly 3 zones separated by gap-8) */}
      <header className="hidden md:block border-b border-[#DCE5DF] dark:border-[#162C22] bg-white/90 dark:bg-[#091812]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-lg font-bold tracking-tight text-[#0F1F18] dark:text-[#EDF6F0] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Smart Air Guardian
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="flex items-center gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'border-[#134E35] text-[#134E35] dark:border-[#8BE0A4] dark:text-[#8BE0A4]'
                      : 'border-transparent text-[#4F665A] dark:text-[#96B0A1] hover:text-[#0F1F18] dark:hover:text-[#EDF6F0]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigateWithPrompt('plan')}
              className="px-4 py-2 rounded-xl bg-[#134E35] hover:bg-[#0F3F2B] text-white dark:bg-[#8BE0A4] dark:hover:bg-[#77D392] dark:text-[#07130F] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask Guardian
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Non-Sticky Top Bar (keeps aggregate mobile sticky height strictly to bottom nav < 8%) */}
      <header className="md:hidden border-b border-[#DCE5DF] dark:border-[#162C22] bg-white dark:bg-[#091812] px-4 h-14 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className="font-display text-base font-bold tracking-tight text-[#0F1F18] dark:text-[#EDF6F0] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Smart Air Guardian
        </button>

        <button
          type="button"
          onClick={() => setLocationModalOpen(true)}
          className="min-h-[40px] max-w-[180px] px-3 py-1.5 rounded-lg border border-[#CEDAD2] dark:border-[#234133] text-xs font-medium text-[#134E35] dark:text-[#8BE0A4] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{location.name}</span>
        </button>
      </header>

      {/* Main Responsive Workspace Canvas */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
        {/* Quiet Sub-Header Context Strip on Non-Overview Tabs */}
        {activeTab !== 'overview' && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#546B5F] dark:text-[#8DA798]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="font-medium text-[#0F1F18] dark:text-[#EDF6F0] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#134E35] dark:text-[#8BE0A4]" />
                <span>{[location.name, location.country].filter(Boolean).join(', ')}</span>
              </button>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {air?.status === 'ok' && air.usAqi != null
                  ? `${air.usAqi} US AQI (${air.categoryLabel})`
                  : 'Air data unavailable'}
              </span>
              {air?.pm25 != null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">PM2.5 {air.pm25} µg/m³</span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#DCE5DF] dark:border-[#1B3328] hover:bg-white dark:hover:bg-[#0D1E17] inline-flex items-center gap-1.5 text-xs font-medium text-[#3D5247] dark:text-[#B4C8BD] transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </div>
        )}

        {activeTab === 'overview' && (
          <>
            <div className="mb-4 flex items-center justify-between gap-3 text-xs text-[#546B5F] dark:text-[#8DA798]">
              <span>Breathe better. Live smarter. Small choices, cleaner tomorrows.</span>
              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#DCE5DF] dark:border-[#1B3328] hover:bg-white dark:hover:bg-[#0D1E17] inline-flex items-center gap-1.5 text-xs font-medium text-[#3D5247] dark:text-[#B4C8BD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
              </button>
            </div>
            <OverviewSection
              location={location}
              air={air}
              loadingAir={loadingAir}
              profile={profile}
              onRefreshAir={() => fetchAirQuality(location)}
              onOpenLocationModal={() => setLocationModalOpen(true)}
              onQuickAction={(tab, prompt) => navigateWithPrompt(tab, prompt)}
            />
          </>
        )}

        {activeTab === 'plan' && (
          <DailyPlanAndAssistant
            location={location}
            air={air}
            profile={profile}
            onUpdateProfile={setProfile}
            plan={plan}
            planLoading={planLoading}
            planError={planError}
            onGeneratePlan={handleGeneratePlan}
            chatTurns={chatTurns}
            chatLoading={chatLoading}
            onAskAssistant={handleAskAssistant}
            pendingPrompt={pendingPrompt}
            onConsumePendingPrompt={() => setPendingPrompt(null)}
          />
        )}

        {activeTab === 'indoor' && (
          <IndoorAirLab
            air={air}
            checkedIds={indoorChecks}
            onToggleChecked={handleToggleIndoorCheck}
            onResetChecklist={() => setIndoorChecks([])}
            onAskAboutHack={(prompt) => navigateWithPrompt('plan', prompt)}
          />
        )}

        {activeTab === 'impact' && (
          <ImpactExplorer
            location={location}
            onAskImpactQuestion={(prompt) => navigateWithPrompt('plan', prompt)}
          />
        )}

        {activeTab === 'community' && (
          <CommunityHub
            location={location}
            air={air}
            joinedIds={communityPledges}
            onToggleJoin={handleTogglePledge}
          />
        )}
      </main>

      {/* Quiet Responsible AI Footer */}
      <footer className="border-t border-[#DCE5DF] dark:border-[#162C22] py-6 px-4 sm:px-6 lg:px-8 pb-24 md:pb-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#546B5F] dark:text-[#7D988A]">
          <p className="max-w-2xl leading-relaxed">
            Smart Air Guardian provides general environmental guidance, not medical diagnosis. Air metrics use modelled Open-Meteo atmospheric estimates rather than official CPCB or State Pollution Control Board ground stations. Seek medical care for severe or worsening respiratory symptoms.
          </p>
          <span className="whitespace-nowrap shrink-0 font-medium">Smart Air Guardian</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Zone Navigation, 44px+ hitboxes) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#DCE5DF] dark:border-[#1B3328] bg-white/95 dark:bg-[#091812]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#134E35] dark:text-[#8BE0A4]'
                    : 'text-[#546B5F] dark:text-[#7D988A]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Location Selector Modal / Mobile Sheet */}
      <LocationSelectorModal
        isOpen={locationModalOpen}
        currentLocation={location}
        onClose={() => setLocationModalOpen(false)}
        onSelectLocation={(loc) => {
          setLocation(loc);
          setPlan(null);
        }}
      />
    </div>
  );
}
