import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  BUDGET_OPTIONS,
  COMMUTE_OPTIONS,
  HOME_SETUP_OPTIONS,
  HOUSEHOLD_OPTIONS,
  SENSITIVITY_OPTIONS,
} from '../data/cleanAirData';
import type {
  AirQualitySnapshot,
  ChatTurn,
  GeneratedDailyPlan,
  HouseholdProfile,
  LocationChoice,
} from '../types/air';

interface DailyPlanAndAssistantProps {
  location: LocationChoice;
  air: AirQualitySnapshot | null;
  profile: HouseholdProfile;
  onUpdateProfile: (next: HouseholdProfile) => void;
  plan: GeneratedDailyPlan | null;
  planLoading: boolean;
  planError: string;
  onGeneratePlan: () => void;
  chatTurns: ChatTurn[];
  chatLoading: boolean;
  onAskAssistant: (question: string) => void;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
}

const SUGGESTED_QUESTIONS = [
  'Create a practical clean-air plan for my family today.',
  'Is it safe for kids to play outdoors this afternoon?',
  'Explain the impact of carpooling a 10 km commute vs driving solo.',
  'What low-cost indoor air hacks work best during winter smog?',
];

export const DailyPlanAndAssistant: React.FC<DailyPlanAndAssistantProps> = ({
  location,
  air,
  profile,
  onUpdateProfile,
  plan,
  planLoading,
  planError,
  onGeneratePlan,
  chatTurns,
  chatLoading,
  onAskAssistant,
  pendingPrompt,
  onConsumePendingPrompt,
}) => {
  const [questionInput, setQuestionInput] = useState(SUGGESTED_QUESTIONS[0]);

  useEffect(() => {
    if (pendingPrompt) {
      const promptToRun = pendingPrompt;
      onConsumePendingPrompt();
      setQuestionInput(promptToRun);
      onAskAssistant(promptToRun);
    }
  }, [pendingPrompt, onAskAssistant, onConsumePendingPrompt]);

  const toggleSensitivity = (item: string) => {
    const exists = profile.sensitivities.includes(item);
    const next = exists
      ? profile.sensitivities.filter((s) => s !== item)
      : [...profile.sensitivities, item];
    onUpdateProfile({ ...profile, sensitivities: next });
  };

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed || chatLoading) return;
    onAskAssistant(trimmed);
  };

  const locationDisplay = [location.name, location.country].filter(Boolean).join(', ');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Household Personalization */}
      <aside className="lg:col-span-5 rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
            Household Profile
          </h2>
          <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-1">
            Tailor routines, exposure alerts, and low-emission swaps for {locationDisplay}.
          </p>
        </div>

        {/* Household Type */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
            Household composition
          </label>
          <div className="grid grid-cols-2 gap-2">
            {HOUSEHOLD_OPTIONS.map((opt) => {
              const active = profile.householdType === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, householdType: opt })}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                      : 'border-[#DCE5DF] dark:border-[#1E3A2D] text-[#2D4036] dark:text-[#C5D8CD] hover:bg-[#F3F8F5] dark:hover:bg-[#132920]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Commute */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
            Primary commute
          </label>
          <div className="grid grid-cols-2 gap-2">
            {COMMUTE_OPTIONS.map((opt) => {
              const active = profile.commuteMode === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, commuteMode: opt })}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                      : 'border-[#DCE5DF] dark:border-[#1E3A2D] text-[#2D4036] dark:text-[#C5D8CD] hover:bg-[#F3F8F5] dark:hover:bg-[#132920]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Home Air Setup */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
            Indoor air setup
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {HOME_SETUP_OPTIONS.map((opt) => {
              const active = profile.homeSetup === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, homeSetup: opt })}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                      : 'border-[#DCE5DF] dark:border-[#1E3A2D] text-[#2D4036] dark:text-[#C5D8CD] hover:bg-[#F3F8F5] dark:hover:bg-[#132920]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Health Sensitivities (Multi-select) */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
            Household sensitivities (select any)
          </label>
          <div className="flex flex-wrap gap-2">
            {SENSITIVITY_OPTIONS.map((opt) => {
              const active = profile.sensitivities.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleSensitivity(opt)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                      : 'border-[#DCE5DF] dark:border-[#1E3A2D] text-[#2D4036] dark:text-[#C5D8CD] hover:bg-[#F3F8F5] dark:hover:bg-[#132920]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Budget Priority */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
            Budget priority
          </label>
          <div className="grid grid-cols-1 gap-2">
            {BUDGET_OPTIONS.map((opt) => {
              const active = profile.budgetFocus === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, budgetFocus: opt })}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                      : 'border-[#DCE5DF] dark:border-[#1E3A2D] text-[#2D4036] dark:text-[#C5D8CD] hover:bg-[#F3F8F5] dark:hover:bg-[#132920]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onGeneratePlan}
          disabled={planLoading}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#134E35] hover:bg-[#0F3F2B] text-white dark:bg-[#8BE0A4] dark:hover:bg-[#77D392] dark:text-[#07130F] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {planLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Building daily plan...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{plan ? 'Refresh Today’s Clean-Air Plan' : 'Generate Today’s Clean-Air Plan'}</span>
            </>
          )}
        </button>
      </aside>

      {/* Right Column: Generated Daily Routine + Conversational AI Guardian */}
      <div className="lg:col-span-7 space-y-6">
        {/* Daily Clean-Air Routine Card */}
        <section className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E6EEE9] dark:border-[#182E24]">
            <div>
              <h2 className="text-lg font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
                Personalized Daily Routine
              </h2>
              <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-0.5">
                {air?.status === 'ok'
                  ? `Grounded in ${location.name} (${air.usAqi} US AQI · PM2.5 ${air.pm25 ?? '—'} µg/m³)`
                  : `Tailored for ${location.name} (air snapshot currently unavailable)`}
              </p>
            </div>
            {plan && (
              <span className="text-xs font-mono text-[#6B8175] dark:text-[#7E9B8B] tabular-nums">
                Updated {new Date(plan.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          {planError && (
            <div className="mt-4 rounded-xl border border-[#FECACA] dark:border-[#5C2124] bg-[#FEF2F2] dark:bg-[#2A1113] p-4 flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-[#B91C1C] dark:text-[#FCA5A5] mt-0.5 shrink-0" />
              <div className="text-xs sm:text-sm text-[#7F1D1D] dark:text-[#FECACA]">
                <p className="font-semibold">Unable to generate daily plan</p>
                <p className="mt-1">{planError}</p>
              </div>
            </div>
          )}

          {planLoading && !plan && (
            <div className="mt-5 space-y-3">
              <div className="h-5 w-2/3 rounded bg-[#E8EFEA] dark:bg-[#173025] animate-pulse" />
              <div className="h-16 w-full rounded-xl bg-[#F1F5F2] dark:bg-[#11251D] animate-pulse" />
              <div className="h-16 w-full rounded-xl bg-[#F1F5F2] dark:bg-[#11251D] animate-pulse" />
            </div>
          )}

          {!plan && !planLoading && !planError && (
            <div className="mt-5 py-6 text-left sm:text-center space-y-3">
              <p className="text-sm font-medium text-[#0F1F18] dark:text-[#EDF6F0]">
                Ready to build your household’s smog-aware schedule
              </p>
              <p className="text-xs sm:text-sm text-[#546B5F] dark:text-[#8DA798] max-w-lg sm:mx-auto leading-relaxed">
                Select your household needs on the left and generate a Morning-to-Night clean-air plan using {location.name}’s live 24-hour particulate outlook.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onGeneratePlan}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E35] hover:bg-[#0F3F2B] text-white dark:bg-[#8BE0A4] dark:hover:bg-[#77D392] dark:text-[#07130F] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Generate Today’s Plan
                </button>
              </div>
            </div>
          )}

          {plan && (
            <div className="mt-5 space-y-6">
              {/* Alert Summary */}
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-semibold text-[#134E35] dark:text-[#8BE0A4]">
                  {plan.alertHeadline}
                </h3>
                <p className="text-sm text-[#2D4036] dark:text-[#C9DDD1] leading-relaxed">
                  {plan.alertGuidance}
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#0F1F18] dark:text-[#EDF6F0] pt-1">
                  Outdoor guidance: <span className="font-normal text-[#3D5247] dark:text-[#B4C8BD]">{plan.outdoorVerdict}</span>
                </p>
              </div>

              {/* 4 Time Blocks */}
              <div className="divide-y divide-[#E6EEE9] dark:divide-[#182E24] border-y border-[#E6EEE9] dark:border-[#182E24]">
                {(Array.isArray(plan.routineBlocks) ? plan.routineBlocks : []).map((block, idx) => (
                  <div key={`${block.window}-${idx}`} className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                    <div className="sm:col-span-4">
                      <p className="text-sm font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
                        {block.window}
                      </p>
                      <p className="text-xs font-mono text-[#546B5F] dark:text-[#8DA798] tabular-nums mt-0.5">
                        {block.timeRange}
                      </p>
                      <p className="text-xs text-[#6B8175] dark:text-[#7E9B8B] mt-1">
                        {block.riskLevel}
                      </p>
                    </div>
                    <div className="sm:col-span-8 space-y-1">
                      <p className="text-sm text-[#0F1F18] dark:text-[#EDF6F0] leading-relaxed">
                        {block.action}
                      </p>
                      <p className="text-xs text-[#546B5F] dark:text-[#8DA798] leading-relaxed">
                        Why it helps: {block.whyItHelps}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Indoor & Commute Highlights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4] mb-2">
                    Indoor priorities today
                  </h4>
                  <ul className="space-y-2 text-sm text-[#2D4036] dark:text-[#C9DDD1]">
                    {(Array.isArray(plan.indoorPriorities) ? plan.indoorPriorities : []).map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="font-mono text-xs text-[#134E35] dark:text-[#8BE0A4] mt-0.5 tabular-nums">
                          0{i + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4] mb-1.5">
                      Lower-emission commute shift
                    </h4>
                    <p className="text-sm text-[#2D4036] dark:text-[#C9DDD1] leading-relaxed">
                      {plan.commuteRecommendation}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4] mb-1.5">
                      Personal exposure vs. citywide air
                    </h4>
                    <p className="text-xs text-[#546B5F] dark:text-[#8DA798] leading-relaxed">
                      {plan.impactDistinction}
                    </p>
                  </div>
                </div>
              </div>

              {/* Transparency Footer */}
              <div className="pt-3 border-t border-[#E6EEE9] dark:border-[#182E24] flex items-start gap-2 text-xs text-[#546B5F] dark:text-[#8DA798]">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#546B5F] dark:text-[#8DA798]" />
                <span>{plan.transparencyNote}</span>
              </div>
            </div>
          )}
        </section>

        {/* Conversational Ask Your AI Guardian */}
        <section className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
              Ask Your AI Guardian
            </h2>
            <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-0.5">
              Ask about school play timing, mask fit, cooking smoke, or commuting swaps. Responses are grounded in your live snapshot.
            </p>
          </div>

          {/* Quick Prompt Starters */}
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={chatLoading}
                onClick={() => {
                  setQuestionInput(q);
                  onAskAssistant(q);
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#DCE5DF] dark:border-[#1E3A2D] hover:bg-[#F3F8F5] dark:hover:bg-[#132920] text-xs text-[#2D4036] dark:text-[#C5D8CD] text-left transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Question Form */}
          <form onSubmit={handleSubmitQuestion} className="space-y-3">
            <textarea
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              rows={3}
              placeholder="Ask anything about navigating today’s air quality..."
              aria-label="Ask Smart Air Guardian"
              className="w-full p-3.5 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] text-sm text-[#0F1F18] dark:text-[#EDF6F0] placeholder:text-[#738A7E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4] resize-y"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#6B8175] dark:text-[#7E9B8B]">
                Uses {location.name} snapshot · {profile.householdType}
              </span>
              <button
                type="submit"
                disabled={chatLoading || !questionInput.trim()}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E35] hover:bg-[#0F3F2B] text-white dark:bg-[#8BE0A4] dark:hover:bg-[#77D392] dark:text-[#07130F] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {chatLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Thinking...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Ask Guardian</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Structured Conversation History */}
          {chatTurns.length > 0 && (
            <div className="space-y-5 pt-4 border-t border-[#E6EEE9] dark:border-[#182E24]">
              {chatTurns.map((turn) => {
                if (turn.role === 'user') {
                  return (
                    <div key={turn.id} className="flex justify-end">
                      <div className="max-w-xl rounded-2xl bg-[#EFF5F1] dark:bg-[#132B21] px-4 py-3 text-sm text-[#0F1F18] dark:text-[#EDF6F0]">
                        {turn.question}
                      </div>
                    </div>
                  );
                }

                if (turn.error) {
                  return (
                    <div
                      key={turn.id}
                      className="rounded-xl border border-[#FECACA] dark:border-[#5C2124] bg-[#FEF2F2] dark:bg-[#2A1113] p-4 text-sm text-[#7F1D1D] dark:text-[#FECACA]"
                    >
                      {turn.error}
                    </div>
                  );
                }

                const reply = turn.reply;
                if (!reply) return null;

                return (
                  <article
                    key={turn.id}
                    className="rounded-xl border border-[#E3ECE6] dark:border-[#1D382C] bg-[#FAFDFB] dark:bg-[#091611] p-4 sm:p-5 space-y-4"
                  >
                    <div>
                      <h3 className="text-base font-semibold text-[#134E35] dark:text-[#8BE0A4]">
                        {reply.headline}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#2D4036] dark:text-[#CFE1D7] leading-relaxed">
                        {reply.summary}
                      </p>
                    </div>

                    <div className="divide-y divide-[#E6EEE9] dark:divide-[#182E24] border-y border-[#E6EEE9] dark:border-[#182E24]">
                      {(Array.isArray(reply.actionSteps) ? reply.actionSteps : []).map((step, idx) => (
                        <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5">
                          <div className="space-y-0.5 pr-4">
                            <p className="text-sm font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
                              {step.title}
                            </p>
                            <p className="text-xs sm:text-sm text-[#3D5247] dark:text-[#B4C8BD] leading-relaxed">
                              {step.detail}
                            </p>
                          </div>
                          <span className="text-xs font-mono text-[#546B5F] dark:text-[#8DA798] whitespace-nowrap shrink-0">
                            {step.effort}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 text-xs text-[#4F665A] dark:text-[#93AE9F] leading-relaxed">
                      <p>
                        <strong className="font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
                          Direct impact:{' '}
                        </strong>
                        {reply.impactNote}
                      </p>
                      <p>
                        <strong className="font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
                          Assumptions &amp; data scope:{' '}
                        </strong>
                        {reply.assumptionsAndLimits}
                      </p>
                      <p className="text-[#6B8175] dark:text-[#7A9687]">{reply.medicalDisclaimer}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
