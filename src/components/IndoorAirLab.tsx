import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import { INDOOR_HACKS, type IndoorHack } from '../data/cleanAirData';
import type { AirQualitySnapshot } from '../types/air';

interface IndoorAirLabProps {
  air: AirQualitySnapshot | null;
  checkedIds: string[];
  onToggleChecked: (id: string) => void;
  onResetChecklist: () => void;
  onAskAboutHack: (prompt: string) => void;
}

const CATEGORIES: Array<'All' | IndoorHack['category']> = [
  'All',
  'Zero cost',
  'Low-cost DIY',
  'Kitchen & fumes',
  'Filtration',
];

export const IndoorAirLab: React.FC<IndoorAirLabProps> = ({
  air,
  checkedIds,
  onToggleChecked,
  onResetChecklist,
  onAskAboutHack,
}) => {
  const [category, setCategory] = useState<'All' | IndoorHack['category']>('All');

  const filtered = useMemo(() => {
    if (category === 'All') return INDOOR_HACKS;
    return INDOOR_HACKS.filter((h) => h.category === category);
  }, [category]);

  const completedCount = checkedIds.length;
  const totalCount = INDOOR_HACKS.length;
  const pct = Math.round((completedCount / totalCount) * 100);

  return (
    <div className="space-y-6">
      {/* Header & Home Checklist Progress */}
      <section className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
              Indoor Air Quality Lab
            </h2>
            <p className="mt-1 text-sm text-[#4F665A] dark:text-[#96B0A1] leading-relaxed">
              Indoor smoke, frying aerosols, and winter haze infiltration often account for most daily particulate exposure. Check off the protective steps your home has in place today.
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-left md:text-right">
              <p className="font-mono text-2xl font-semibold text-[#134E35] dark:text-[#8BE0A4] tabular-nums">
                {completedCount}/{totalCount}
              </p>
              <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">Home habits active ({pct}%)</p>
            </div>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={onResetChecklist}
                aria-label="Reset home checklist"
                className="min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE5DF] dark:border-[#1E3A2D] hover:bg-[#F3F8F5] dark:hover:bg-[#132920] text-xs font-medium text-[#546B5F] dark:text-[#96B0A1] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 h-2 w-full rounded-full bg-[#E8EFEA] dark:bg-[#152B21] overflow-hidden">
          <div
            className="h-full bg-[#134E35] dark:bg-[#8BE0A4] transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Context strip */}
        {air?.status === 'ok' && air.bestOutdoorWindow && (
          <p className="mt-3 text-xs text-[#546B5F] dark:text-[#8DA798]">
            Suggested brief cross-ventilation window today:{' '}
            <strong className="font-mono text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
              {air.bestOutdoorWindow.startLabel} – {air.bestOutdoorWindow.endLabel}
            </strong>{' '}
            (modelled avg {air.bestOutdoorWindow.avgAqi} US AQI). Keep road-facing windows sealed during peak smog.
          </p>
        )}
      </section>

      {/* Category Filter */}
      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter indoor hacks by cost or room area"
      >
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                  : 'border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] text-[#3D5247] dark:text-[#B4C8BD] hover:bg-[#F3F8F5] dark:hover:bg-[#132920]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Hacks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((hack) => {
          const done = checkedIds.includes(hack.id);
          return (
            <article
              key={hack.id}
              className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">{hack.category}</p>
                    <h3 className="text-base font-semibold text-[#0F1F18] dark:text-[#EDF6F0] mt-0.5">
                      {hack.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleChecked(hack.id)}
                    aria-pressed={done}
                    aria-label={done ? `Mark ${hack.title} incomplete` : `Mark ${hack.title} done today`}
                    className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      done
                        ? 'border-[#134E35] bg-[#134E35] text-white dark:border-[#8BE0A4] dark:bg-[#8BE0A4] dark:text-[#07130F]'
                        : 'border-[#CEDAD2] dark:border-[#234133] text-[#6B8175] dark:text-[#7E9B8B] hover:border-[#134E35] dark:hover:border-[#8BE0A4]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-sm text-[#3D5247] dark:text-[#B4C8BD] leading-relaxed">
                  {hack.summary}
                </p>

                <div className="pt-2 border-t border-[#E6EEE9] dark:border-[#182E24] space-y-1.5 text-xs">
                  <p className="text-[#2D4036] dark:text-[#CFE1D7] leading-relaxed">
                    <strong className="font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">How: </strong>
                    {hack.howTo}
                  </p>
                  <p className="text-[#546B5F] dark:text-[#8DA798] leading-relaxed">
                    <strong className="font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">Direct effect: </strong>
                    {hack.impactDetail}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onAskAboutHack(hack.aiPrompt)}
                className="min-h-[40px] self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E35] dark:text-[#8BE0A4] hover:underline cursor-pointer"
              >
                <span>Tailor this for my home with Gemini</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
};
