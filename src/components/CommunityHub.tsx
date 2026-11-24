import React, { useState } from 'react';
import { Check, Copy, Loader2, Sparkles, Users } from 'lucide-react';
import { COMMUNITY_CHALLENGES } from '../data/cleanAirData';
import type { AirQualitySnapshot, CommunityKitResult, LocationChoice } from '../types/air';

interface CommunityHubProps {
  location: LocationChoice;
  air: AirQualitySnapshot | null;
  joinedIds: string[];
  onToggleJoin: (id: string) => void;
}

const AUDIENCE_OPTIONS = [
  'Apartment complex',
  'School parents group',
  'Office team',
  'Neighborhood RWA',
];

export const CommunityHub: React.FC<CommunityHubProps> = ({
  location,
  air,
  joinedIds,
  onToggleJoin,
}) => {
  const [selectedTheme, setSelectedTheme] = useState(COMMUNITY_CHALLENGES[0].title);
  const [audience, setAudience] = useState(AUDIENCE_OPTIONS[0]);
  const [kit, setKit] = useState<CommunityKitResult | null>(null);
  const [kitLoading, setKitLoading] = useState(false);
  const [kitError, setKitError] = useState('');
  const [copied, setCopied] = useState(false);

  const generateKit = async (themeOverride?: string, audienceOverride?: string) => {
    const activeTheme = themeOverride || selectedTheme;
    const activeAudience = audienceOverride || audience;
    setSelectedTheme(activeTheme);
    setAudience(activeAudience);
    setKitLoading(true);
    setKitError('');
    try {
      const res = await fetch('/api/community-kit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: [location.name, location.country].filter(Boolean).join(', '),
          theme: activeTheme,
          audience: activeAudience,
          airQuality: air,
        }),
      });
      const rawText = await res.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(`Server returned HTTP ${res.status}. Please try again.`);
      }
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate community kit');
      }
      setKit(data);
    } catch (err) {
      setKitError(err instanceof Error ? err.message : 'Unable to generate community action kit.');
    } finally {
      setKitLoading(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!kit?.shareableMessage) return;
    try {
      await navigator.clipboard.writeText(kit.shareableMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro & Local Pledge Counter */}
      <section className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-2xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
            Community Clean-Air Challenges
          </h2>
          <p className="mt-1 text-sm text-[#4F665A] dark:text-[#96B0A1] leading-relaxed">
            Individual precautions protect your family indoors; coordinated apartment, school, and block habits cut neighborhood exhaust and waste-burning plumes.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Users className="w-5 h-5 text-[#134E35] dark:text-[#8BE0A4]" />
          <div>
            <p className="font-mono text-xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
              {joinedIds.length} active
            </p>
            <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">Your household pledges</p>
          </div>
        </div>
      </section>

      {/* Challenge Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {COMMUNITY_CHALLENGES.map((ch) => {
          const joined = joinedIds.includes(ch.id);
          return (
            <article
              key={ch.id}
              className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-[#546B5F] dark:text-[#8DA798]">
                  <span>{ch.audience}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ch.duration}</span>
                </div>
                <h3 className="text-base font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
                  {ch.title}
                </h3>
                <p className="text-sm text-[#3D5247] dark:text-[#B4C8BD] leading-relaxed">
                  {ch.summary}
                </p>
                <ul className="space-y-1.5 pt-2 border-t border-[#E6EEE9] dark:border-[#182E24] text-xs text-[#2D4036] dark:text-[#CFE1D7]">
                  {ch.checklist.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono text-[#134E35] dark:text-[#8BE0A4] tabular-nums">
                        {i + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">{ch.impactFocus}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onToggleJoin(ch.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    joined
                      ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                      : 'border-[#CEDAD2] dark:border-[#234133] text-[#0F1F18] dark:text-[#EDF6F0] hover:bg-[#F3F8F5] dark:hover:bg-[#132920]'
                  }`}
                >
                  {joined ? 'Pledged with household' : 'Join this challenge'}
                </button>
                <button
                  type="button"
                  disabled={kitLoading}
                  onClick={() => generateKit(ch.title, ch.audience)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#134E35] dark:text-[#8BE0A4] hover:underline whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Create shareable kit →
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Gemini Community Action Kit Builder */}
      <section className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
              Generate a 7-Day Neighborhood Action Kit
            </h3>
            <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-1">
              Build a ready-to-share resident or parent invite grounded in {location.name}’s current air conditions.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="kit-theme" className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
              Challenge focus
            </label>
            <input
              id="kit-theme"
              type="text"
              value={selectedTheme}
              onChange={(e) => setSelectedTheme(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] text-sm text-[#0F1F18] dark:text-[#EDF6F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4]"
            />
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="kit-audience" className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
              Community group
            </label>
            <select
              id="kit-audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] text-sm text-[#0F1F18] dark:text-[#EDF6F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4]"
            >
              {AUDIENCE_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              disabled={kitLoading || !selectedTheme.trim()}
              onClick={() => generateKit()}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#134E35] hover:bg-[#0F3F2B] text-white dark:bg-[#8BE0A4] dark:hover:bg-[#77D392] dark:text-[#07130F] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {kitLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Drafting...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate kit</span>
                </>
              )}
            </button>
          </div>
        </div>

        {kitError && (
          <div className="rounded-xl border border-[#FECACA] dark:border-[#5C2124] bg-[#FEF2F2] dark:bg-[#2A1113] p-4 text-sm text-[#7F1D1D] dark:text-[#FECACA]">
            {kitError}
          </div>
        )}

        {kit && (
          <div className="pt-5 border-t border-[#E6EEE9] dark:border-[#182E24] grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">{kit.targetGroup}</p>
                <h4 className="text-base sm:text-lg font-semibold text-[#134E35] dark:text-[#8BE0A4] mt-0.5">
                  {kit.challengeTitle}
                </h4>
                <p className="text-sm text-[#2D4036] dark:text-[#CFE1D7] mt-1.5 leading-relaxed">
                  {kit.whyNow}
                </p>
              </div>

              <div className="divide-y divide-[#E6EEE9] dark:divide-[#182E24] border-y border-[#E6EEE9] dark:border-[#182E24]">
                {(Array.isArray(kit.dailyMilestones) ? kit.dailyMilestones : []).map((m, idx) => (
                  <div key={idx} className="py-2.5 flex items-baseline gap-4 text-sm">
                    <span className="font-mono text-xs font-semibold text-[#134E35] dark:text-[#8BE0A4] w-20 shrink-0 tabular-nums">
                      {m.day}
                    </span>
                    <span className="text-[#2D4036] dark:text-[#CFE1D7]">{m.action}</span>
                  </div>
                ))}
              </div>

              <p className="text-xs text-[#546B5F] dark:text-[#8DA798] leading-relaxed">
                {kit.collectiveImpactNote}
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-xl border border-[#E3ECE6] dark:border-[#1D382C] bg-[#FAFDFB] dark:bg-[#091611] p-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
                  Ready-to-share resident / WhatsApp message
                </p>
                <p className="text-sm text-[#0F1F18] dark:text-[#EDF6F0] whitespace-pre-line leading-relaxed">
                  {kit.shareableMessage}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCopyMessage}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CEDAD2] dark:border-[#234133] hover:bg-[#EFF5F1] dark:hover:bg-[#132920] text-xs font-semibold text-[#134E35] dark:text-[#8BE0A4] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied to clipboard' : 'Copy invite message'}</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
