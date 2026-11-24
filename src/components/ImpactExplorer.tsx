import React, { useMemo, useState } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import { COMMUTE_MODES_IMPACT } from '../data/cleanAirData';
import type { LocationChoice } from '../types/air';

interface ImpactExplorerProps {
  location: LocationChoice;
  onAskImpactQuestion: (prompt: string) => void;
}

export const ImpactExplorer: React.FC<ImpactExplorerProps> = ({
  location,
  onAskImpactQuestion,
}) => {
  const [fromModeId, setFromModeId] = useState('solo-car');
  const [toModeId, setToModeId] = useState('carpool-3');
  const [roundTripKm, setRoundTripKm] = useState(14);
  const [daysPerWeek, setDaysPerWeek] = useState(4);

  const fromMode = useMemo(
    () => COMMUTE_MODES_IMPACT.find((m) => m.id === fromModeId) ?? COMMUTE_MODES_IMPACT[0],
    [fromModeId]
  );
  const toMode = useMemo(
    () => COMMUTE_MODES_IMPACT.find((m) => m.id === toModeId) ?? COMMUTE_MODES_IMPACT[2],
    [toModeId]
  );

  const stats = useMemo(() => {
    const weeklyKm = roundTripKm * daysPerWeek;
    const seasonWeeks = 12; // ~3-month winter smog season

    const fromCo2WeekKg = (fromMode.co2GramsPerKm * weeklyKm) / 1000;
    const toCo2WeekKg = (toMode.co2GramsPerKm * weeklyKm) / 1000;
    const savedCo2WeekKg = Math.max(0, fromCo2WeekKg - toCo2WeekKg);
    const savedCo2SeasonKg = savedCo2WeekKg * seasonWeeks;

    const savedNoxSeasonG = Math.max(
      0,
      ((fromMode.noxMgPerKm - toMode.noxMgPerKm) * weeklyKm * seasonWeeks) / 1000
    );
    const savedPm25SeasonG = Math.max(
      0,
      ((fromMode.pm25MgPerKm - toMode.pm25MgPerKm) * weeklyKm * seasonWeeks) / 1000
    );

    const reductionPct =
      fromCo2WeekKg > 0 ? Math.max(0, Math.round((savedCo2WeekKg / fromCo2WeekKg) * 100)) : 0;

    return {
      weeklyKm,
      fromCo2WeekKg,
      toCo2WeekKg,
      savedCo2WeekKg,
      savedCo2SeasonKg,
      lowRangeSeasonKg: savedCo2SeasonKg * 0.75,
      highRangeSeasonKg: savedCo2SeasonKg * 1.25,
      savedNoxSeasonG,
      savedPm25SeasonG,
      reductionPct,
    };
  }, [fromMode, toMode, roundTripKm, daysPerWeek]);

  const maxBar = Math.max(stats.fromCo2WeekKg, stats.toCo2WeekKg, 1);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Choice Controls */}
        <section className="lg:col-span-5 rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
              Direct Impact Calculator
            </h2>
            <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-1">
              Compare your usual trip against a lower-emission alternative and see transparent emission assumptions.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="from-mode" className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
              Usual commute mode
            </label>
            <select
              id="from-mode"
              value={fromModeId}
              onChange={(e) => setFromModeId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] text-sm text-[#0F1F18] dark:text-[#EDF6F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4]"
            >
              {COMMUTE_MODES_IMPACT.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="to-mode" className="block text-xs font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
              Lower-emission alternative
            </label>
            <select
              id="to-mode"
              value={toModeId}
              onChange={(e) => setToModeId(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CEDAD2] dark:border-[#234133] bg-[#F8FAF9] dark:bg-[#07130F] text-sm text-[#0F1F18] dark:text-[#EDF6F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#134E35] dark:focus-visible:ring-[#8BE0A4]"
            >
              {COMMUTE_MODES_IMPACT.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="distance-range" className="font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
                Daily round-trip distance
              </label>
              <span className="font-mono font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
                {roundTripKm} km
              </span>
            </div>
            <input
              id="distance-range"
              type="range"
              min={2}
              max={60}
              step={2}
              value={roundTripKm}
              onChange={(e) => setRoundTripKm(Number(e.target.value))}
              className="w-full accent-[#134E35] dark:accent-[#8BE0A4] cursor-pointer"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="days-range" className="font-semibold text-[#3D5247] dark:text-[#A9C2B4]">
                Swapped days per week
              </label>
              <span className="font-mono font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
                {daysPerWeek} {daysPerWeek === 1 ? 'day' : 'days'} / week
              </span>
            </div>
            <input
              id="days-range"
              type="range"
              min={1}
              max={6}
              step={1}
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(Number(e.target.value))}
              className="w-full accent-[#134E35] dark:accent-[#8BE0A4] cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              onAskImpactQuestion(
                `I usually commute ${roundTripKm} km round-trip by ${fromMode.label} in ${location.name}. Explain the realistic trade-offs, personal exposure safety, and estimated environmental impact of switching to ${toMode.label} for ${daysPerWeek} days a week. State assumptions clearly and do not claim it immediately changes citywide AQI.`
              )
            }
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#134E35] hover:bg-[#0F3F2B] text-white dark:bg-[#8BE0A4] dark:hover:bg-[#77D392] dark:text-[#07130F] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Analyze this swap with Gemini</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* Right: Transparent Impact Breakdown */}
        <section className="lg:col-span-7 rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6 space-y-6">
          <div>
            <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">
              Estimated impact · {stats.weeklyKm} km/week over a 12-week winter season
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0] mt-1">
              {stats.savedCo2WeekKg > 0
                ? `~${stats.savedCo2SeasonKg.toFixed(0)} kg CO₂e avoided this winter (${stats.reductionPct}% lower)`
                : 'Select a lower-emission alternative to see estimated savings'}
            </h3>
            {stats.savedCo2WeekKg > 0 && (
              <p className="text-xs font-mono text-[#546B5F] dark:text-[#8DA798] mt-1 tabular-nums">
                Estimated range (±25%): {stats.lowRangeSeasonKg.toFixed(0)} – {stats.highRangeSeasonKg.toFixed(0)} kg CO₂e · {stats.savedCo2WeekKg.toFixed(1)} kg/week
              </p>
            )}
          </div>

          {/* Visual Weekly Comparison Bars */}
          <div className="space-y-4 py-4 border-y border-[#E6EEE9] dark:border-[#182E24]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F1F18] dark:text-[#EDF6F0]">
                  Current: {fromMode.label}
                </span>
                <span className="font-mono text-[#546B5F] dark:text-[#8DA798] tabular-nums">
                  {stats.fromCo2WeekKg.toFixed(1)} kg CO₂e / week
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#EDF3EF] dark:bg-[#132920] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#64748B] dark:bg-[#6E8A7B] transition-[width] duration-300"
                  style={{ width: `${Math.max(4, (stats.fromCo2WeekKg / maxBar) * 100)}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#134E35] dark:text-[#8BE0A4]">
                  Alternative: {toMode.label}
                </span>
                <span className="font-mono text-[#134E35] dark:text-[#8BE0A4] tabular-nums">
                  {stats.toCo2WeekKg.toFixed(1)} kg CO₂e / week
                </span>
              </div>
              <div className="h-3 w-full rounded-full bg-[#EDF3EF] dark:bg-[#132920] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#15803D] dark:bg-[#8BE0A4] transition-[width] duration-300"
                  style={{ width: `${Math.max(stats.toCo2WeekKg === 0 ? 0 : 4, (stats.toCo2WeekKg / maxBar) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Local Air Pollutant Reductions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">Weekly CO₂e avoided</p>
              <p className="font-mono text-xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums mt-0.5">
                {stats.savedCo2WeekKg.toFixed(1)} kg
              </p>
            </div>
            <div>
              <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">12-wk tailpipe NOx avoided</p>
              <p className="font-mono text-xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums mt-0.5">
                {stats.savedNoxSeasonG.toFixed(0)} g
              </p>
            </div>
            <div>
              <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">12-wk exhaust PM2.5 avoided</p>
              <p className="font-mono text-xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums mt-0.5">
                {stats.savedPm25SeasonG.toFixed(1)} g
              </p>
            </div>
          </div>

          {/* Personal Exposure vs Ambient City AQI Explainer */}
          <div className="pt-4 border-t border-[#E6EEE9] dark:border-[#182E24] space-y-3 text-xs leading-relaxed text-[#4F665A] dark:text-[#96B0A1]">
            <p>
              <strong className="font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
                Personal exposure note ({toMode.label}):{' '}
              </strong>
              {toMode.exposureNote}
            </p>
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#134E35] dark:text-[#8BE0A4]" />
              <p>
                <strong className="font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
                  Honest impact boundary:{' '}
                </strong>
                Replacing one family’s solo trips avoids measurable per-person transport emissions, but it does not immediately change citywide AQI today. Collective neighborhood adoption and clean transit shift regional smog over time; meanwhile, masks, timing, and indoor filtration protect your lungs immediately. Figures use illustrative per-passenger-km midpoint factors (DEFRA/IPCC range) and vary by engine age, fuel, electricity grid mix, and occupancy (±25% uncertainty).
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
