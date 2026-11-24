import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  MapPin,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { getSeverityStyle } from '../data/cleanAirData';
import type { AirQualitySnapshot, HouseholdProfile, LocationChoice } from '../types/air';
import { HourlyForecastChart } from './HourlyForecastChart';

interface OverviewSectionProps {
  location: LocationChoice;
  air: AirQualitySnapshot | null;
  loadingAir: boolean;
  profile: HouseholdProfile;
  onRefreshAir: () => void;
  onOpenLocationModal: () => void;
  onQuickAction: (tab: 'plan' | 'indoor' | 'impact' | 'community', prompt?: string) => void;
}

function formatProviderTime(ts: string | null | undefined): string {
  if (!ts) return 'Time unavailable';
  const parts = ts.split('T');
  if (parts.length !== 2) return ts;
  return `${parts[0]} · ${parts[1]}`;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  location,
  air,
  loadingAir,
  profile,
  onRefreshAir,
  onOpenLocationModal,
  onQuickAction,
}) => {
  const severity = air?.severity ?? 'unavailable';
  const style = getSeverityStyle(severity);
  const aqiVal = air?.usAqi;
  const gaugeProgress = aqiVal != null ? Math.min(1, aqiVal / 300) : 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - gaugeProgress);

  const locationDisplay = [location.name, location.country].filter(Boolean).join(', ');

  const isAlertElevated =
    severity === 'sensitive' ||
    severity === 'unhealthy' ||
    severity === 'very-unhealthy' ||
    severity === 'hazardous';

  return (
    <div className="space-y-6">
      {/* Real-Time Health Alert Banner when air quality is elevated */}
      {air && air.status === 'ok' && isAlertElevated && (
        <div
          role="alert"
          className={`rounded-2xl border px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 ${style.alertBgClass} ${style.alertBorderClass}`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className={`w-5 h-5 mt-0.5 shrink-0 ${style.textClass}`} />
            <div>
              <p className={`text-sm font-semibold ${style.textClass}`}>
                Health Alert: {air.categoryLabel} air quality ({air.usAqi} US AQI) in {location.name}
              </p>
              <p className="text-xs sm:text-sm text-[#2D4036] dark:text-[#C5D8CD] mt-1">
                {style.shortGuidance} Tailored for {profile.householdType.toLowerCase()}
                {profile.sensitivities.length > 0
                  ? ` (${profile.sensitivities.join(', ')})`
                  : ''}
                .
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onQuickAction(
                'plan',
                `Air quality in ${locationDisplay} is currently ${air.usAqi} US AQI (${air.categoryLabel}). What immediate steps should my ${profile.householdType} take over the next 6 hours?`
              )
            }
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F1F18] text-white dark:bg-[#EDF6F0] dark:text-[#07130F] text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity cursor-pointer self-start sm:self-center"
          >
            Get immediate protection plan
          </button>
        </div>
      )}

      {/* Primary Focal Anchor: Live Air Quality Snapshot */}
      <section className="rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-stretch justify-between gap-6 lg:gap-10">
          {/* Left: Location, Hero Statement, Health Summary */}
          <div className="flex-1 flex flex-col justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#546B5F] dark:text-[#8DA798]">
                <span>{air?.source || 'Open-Meteo Air Quality Model'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {air?.timestamp ? formatProviderTime(air.timestamp) : 'Checking live model'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#0F1F18] dark:text-[#EDF6F0] [text-wrap:balance]">
                  {locationDisplay}
                </h1>
                <button
                  type="button"
                  onClick={onOpenLocationModal}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#CEDAD2] dark:border-[#234133] hover:bg-[#F2F7F4] dark:hover:bg-[#142A20] text-xs font-medium text-[#134E35] dark:text-[#8BE0A4] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Change city</span>
                </button>
                <button
                  type="button"
                  onClick={onRefreshAir}
                  disabled={loadingAir}
                  aria-label="Refresh air quality snapshot"
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#CEDAD2] dark:border-[#234133] hover:bg-[#F2F7F4] dark:hover:bg-[#142A20] text-xs font-medium text-[#4F665A] dark:text-[#96B0A1] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingAir ? 'animate-spin' : ''}`} />
                  <span>{loadingAir ? 'Updating' : 'Refresh'}</span>
                </button>
              </div>

              <div className="mt-4">
                <p className={`text-lg sm:text-xl font-semibold ${style.textClass}`}>
                  {loadingAir && !air ? 'Checking air quality...' : air?.categoryLabel ?? 'Unavailable'}
                </p>
                <p className="mt-1.5 text-sm sm:text-base text-[#3D5247] dark:text-[#B4C8BD] max-w-2xl leading-relaxed">
                  {loadingAir && !air
                    ? 'Connecting to Open-Meteo atmospheric air-quality model for live particulate and gas estimates.'
                    : air?.healthSummary ?? 'Refresh to retrieve live air quality data.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onQuickAction('plan')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E35] hover:bg-[#0F3F2B] text-white dark:bg-[#8BE0A4] dark:hover:bg-[#77D392] dark:text-[#07130F] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Generate my daily clean-air plan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onQuickAction('plan')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#CEDAD2] dark:border-[#234133] hover:bg-[#F2F7F4] dark:hover:bg-[#142A20] text-sm font-medium text-[#0F1F18] dark:text-[#EDF6F0] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#546B5F] dark:text-[#8DA798]" />
                <span>{profile.householdType} · {profile.commuteMode}</span>
              </button>
            </div>
          </div>

          {/* Right: Crisp AQI Gauge Ring */}
          <div className="flex flex-row lg:flex-col items-center justify-between lg:justify-center gap-5 border-t lg:border-t-0 lg:border-l border-[#E6EEE9] dark:border-[#182E24] pt-5 lg:pt-0 lg:pl-8 shrink-0">
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  className="stroke-[#E6EEE9] dark:stroke-[#182E24]"
                  strokeWidth="9"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke={style.strokeHex}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-3xl sm:text-4xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
                  {aqiVal != null ? aqiVal : '—'}
                </span>
                <span className="text-[11px] font-medium text-[#546B5F] dark:text-[#8DA798] mt-0.5">
                  US AQI*
                </span>
              </div>
            </div>

            <div className="text-left lg:text-center max-w-[200px]">
              <p className="text-xs font-medium text-[#0F1F18] dark:text-[#EDF6F0]">
                EU AQI:{' '}
                <span className="font-mono tabular-nums">{air?.europeanAqi ?? '—'}</span>
              </p>
              <p className="text-[11px] text-[#546B5F] dark:text-[#8DA798] mt-1 leading-relaxed">
                *Modelled estimate from Open-Meteo, not an official CPCB ground station reading.
              </p>
            </div>
          </div>
        </div>

        {/* Full-Width Pollutant Breakdown Strip */}
        <div className="mt-6 pt-5 border-t border-[#E6EEE9] dark:border-[#182E24] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'PM2.5', value: air?.pm25, unit: 'µg/m³', note: 'Fine particles' },
            { label: 'PM10', value: air?.pm10, unit: 'µg/m³', note: 'Coarse dust' },
            { label: 'NO₂', value: air?.no2, unit: 'µg/m³', note: 'Traffic exhaust' },
            { label: 'Ozone (O₃)', value: air?.ozone, unit: 'µg/m³', note: 'Ground smog' },
            { label: 'CO', value: air?.co, unit: 'µg/m³', note: 'Combustion' },
            { label: 'Dust', value: air?.dust, unit: 'µg/m³', note: 'Surface aerosol' },
          ].map((m) => (
            <div key={m.label} className="space-y-0.5">
              <p className="text-xs text-[#546B5F] dark:text-[#8DA798]">{m.label}</p>
              <p className="font-mono text-lg sm:text-xl font-semibold text-[#0F1F18] dark:text-[#EDF6F0] tabular-nums">
                {m.value != null ? m.value : '—'}
                <span className="text-[11px] font-normal text-[#6B8175] dark:text-[#7E9B8B] ml-1">
                  {m.unit}
                </span>
              </p>
              <p className="text-[11px] text-[#6B8175] dark:text-[#779384]">{m.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 24-Hour Smog Forecast + Quick Clean-Air Action Pathways */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8">
          <HourlyForecastChart
            hourly={air?.hourly ?? []}
            bestWindow={air?.bestOutdoorWindow ?? null}
            peakWindow={air?.peakPollutionWindow ?? null}
            loading={loadingAir}
          />
        </div>

        {/* Action-First Companion Pathways */}
        <div className="lg:col-span-4 rounded-2xl border border-[#DCE5DF] dark:border-[#1B3328] bg-white dark:bg-[#0D1E17] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#0F1F18] dark:text-[#EDF6F0]">
              What to do next
            </h3>
            <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-0.5">
              Turn today’s reading into household action
            </p>

            <div className="mt-4 divide-y divide-[#E6EEE9] dark:divide-[#182E24]">
              <button
                type="button"
                onClick={() =>
                  onQuickAction(
                    'plan',
                    'Suggest safe outdoor timing and activity adjustments for my household based on today’s air snapshot.'
                  )
                }
                className="w-full min-h-[60px] py-3.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F1F18] dark:text-[#EDF6F0] group-hover:text-[#134E35] dark:group-hover:text-[#8BE0A4] transition-colors">
                    Choose the right time outdoors
                  </p>
                  <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-0.5">
                    Schedule walks, school runs, and exercise around lower PM2.5 windows.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#134E35] dark:text-[#8BE0A4] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onQuickAction('indoor')}
                className="w-full min-h-[60px] py-3.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F1F18] dark:text-[#EDF6F0] group-hover:text-[#134E35] dark:group-hover:text-[#8BE0A4] transition-colors">
                    Make indoor air cleaner
                  </p>
                  <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-0.5">
                    Low-cost sealing, cooking fume control, and DIY filtration hacks.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#134E35] dark:text-[#8BE0A4] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onQuickAction('impact')}
                className="w-full min-h-[60px] py-3.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F1F18] dark:text-[#EDF6F0] group-hover:text-[#134E35] dark:group-hover:text-[#8BE0A4] transition-colors">
                    Travel with less impact
                  </p>
                  <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-0.5">
                    Compare carpool, metro, and WFH savings with clear assumptions.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#134E35] dark:text-[#8BE0A4] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onQuickAction('community')}
                className="w-full min-h-[60px] py-3.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F1F18] dark:text-[#EDF6F0] group-hover:text-[#134E35] dark:group-hover:text-[#8BE0A4] transition-colors">
                    Rally your apartment or school
                  </p>
                  <p className="text-xs text-[#546B5F] dark:text-[#8DA798] mt-0.5">
                    Launch a 7-day no-idling or shared-commute challenge kit.
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#134E35] dark:text-[#8BE0A4] shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#E6EEE9] dark:border-[#182E24] flex items-start gap-2 text-[11px] text-[#546B5F] dark:text-[#8DA798]">
            <ShieldCheck className="w-4 h-4 text-[#15803D] dark:text-[#8BE0A4] shrink-0 mt-0.5" />
            <span>
              General environmental guidance, not medical diagnosis. Consult official CPCB or local advisories for emergencies.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
