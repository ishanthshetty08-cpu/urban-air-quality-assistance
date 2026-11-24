import type { AqiSeverity, HouseholdProfile, LocationChoice } from '../types/air';

export const PRESET_LOCATIONS: LocationChoice[] = [
  { name: 'Bengaluru', region: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
  { name: 'New Delhi', region: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 },
  { name: 'Mumbai', region: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
  { name: 'Lahore', region: 'Punjab', country: 'Pakistan', latitude: 31.5204, longitude: 74.3587 },
  { name: 'Beijing', region: 'Beijing', country: 'China', latitude: 39.9042, longitude: 116.4074 },
  { name: 'London', region: 'Greater London', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276 },
];

export const DEFAULT_LOCATION: LocationChoice = PRESET_LOCATIONS[0];

export const DEFAULT_PROFILE: HouseholdProfile = {
  householdType: 'Family with children',
  commuteMode: 'Two-wheeler / car',
  homeSetup: 'Apartment without purifier',
  sensitivities: ['Children under 12'],
  budgetFocus: 'Zero / low-cost first',
};

export const HOUSEHOLD_OPTIONS = [
  'Family with children',
  'Adults',
  'Older adults',
  'Mixed household',
];

export const COMMUTE_OPTIONS = [
  'Two-wheeler / car',
  'Public transport',
  'Walk / cycle',
  'Work from home',
];

export const HOME_SETUP_OPTIONS = [
  'Apartment without purifier',
  'Home with HEPA purifier',
  'AC / recirculating home',
  'Cross-ventilated home',
];

export const SENSITIVITY_OPTIONS = [
  'Children under 12',
  'Asthma / allergies',
  'Older adults (65+)',
  'Pregnant member',
  'Outdoor runner',
];

export const BUDGET_OPTIONS = [
  'Zero / low-cost first',
  'Practical balance',
  'Filtration & gear ready',
];

export interface SeverityStyle {
  textClass: string;
  strokeHex: string;
  barClass: string;
  alertBgClass: string;
  alertBorderClass: string;
  shortGuidance: string;
}

export function getSeverityStyle(severity: AqiSeverity): SeverityStyle {
  switch (severity) {
    case 'good':
      return {
        textClass: 'text-[#15803D] dark:text-[#7CE89E]',
        strokeHex: '#4ADE80',
        barClass: 'bg-[#16A34A] dark:bg-[#7CE89E]',
        alertBgClass: 'bg-[#ECFDF3] dark:bg-[#0E261B]',
        alertBorderClass: 'border-[#BBF7D0] dark:border-[#1E4B35]',
        shortGuidance: 'Normal outdoor activity and cross-ventilation are generally safe.',
      };
    case 'moderate':
      return {
        textClass: 'text-[#B45309] dark:text-[#FCD34D]',
        strokeHex: '#F59E0B',
        barClass: 'bg-[#D97706] dark:bg-[#FBBF24]',
        alertBgClass: 'bg-[#FFFBEB] dark:bg-[#261E0D]',
        alertBorderClass: 'border-[#FDE68A] dark:border-[#4D3B16]',
        shortGuidance: 'Sensitive groups should shorten intense outdoor exertion during traffic peaks.',
      };
    case 'sensitive':
      return {
        textClass: 'text-[#C2410C] dark:text-[#FDBA74]',
        strokeHex: '#F97316',
        barClass: 'bg-[#EA580C] dark:bg-[#FB923C]',
        alertBgClass: 'bg-[#FFF7ED] dark:bg-[#29170C]',
        alertBorderClass: 'border-[#FED7AA] dark:border-[#572E16]',
        shortGuidance: 'Shift kids’ outdoor play to lower-AQI hours; close road-facing windows at peak rush.',
      };
    case 'unhealthy':
      return {
        textClass: 'text-[#B91C1C] dark:text-[#FCA5A5]',
        strokeHex: '#EF4444',
        barClass: 'bg-[#DC2626] dark:bg-[#F87171]',
        alertBgClass: 'bg-[#FEF2F2] dark:bg-[#2A1113]',
        alertBorderClass: 'border-[#FECACA] dark:border-[#5C2124]',
        shortGuidance: 'Move exercise indoors, run active filtration, and wear N95/FFP2 masks for commutes.',
      };
    case 'very-unhealthy':
      return {
        textClass: 'text-[#7E22CE] dark:text-[#D8B4FE]',
        strokeHex: '#A855F7',
        barClass: 'bg-[#9333EA] dark:bg-[#C084FC]',
        alertBgClass: 'bg-[#FAF5FF] dark:bg-[#21112E]',
        alertBorderClass: 'border-[#E9D5FF] dark:border-[#472263]',
        shortGuidance: 'Avoid outdoor exertion. Seal a designated clean bedroom and follow local health advisories.',
      };
    case 'hazardous':
      return {
        textClass: 'text-[#991B1B] dark:text-[#FDA4AF]',
        strokeHex: '#E11D48',
        barClass: 'bg-[#BE123C] dark:bg-[#FB7185]',
        alertBgClass: 'bg-[#FFF1F2] dark:bg-[#2B0F17]',
        alertBorderClass: 'border-[#FECDD3] dark:border-[#611D30]',
        shortGuidance: 'Emergency smog alert: stay indoors with filtration and follow official government advisories.',
      };
    default:
      return {
        textClass: 'text-[#475569] dark:text-[#9CB3A6]',
        strokeHex: '#64748B',
        barClass: 'bg-[#64748B] dark:bg-[#6E8A7B]',
        alertBgClass: 'bg-[#F8FAFC] dark:bg-[#10201A]',
        alertBorderClass: 'border-[#E2E8F0] dark:border-[#213A2F]',
        shortGuidance: 'Live data is temporarily unavailable. Check official local AQI bulletins before strenuous outdoor activity.',
      };
  }
}

export interface IndoorHack {
  id: string;
  title: string;
  category: 'Zero cost' | 'Low-cost DIY' | 'Kitchen & fumes' | 'Filtration';
  summary: string;
  howTo: string;
  impactDetail: string;
  aiPrompt: string;
}

export const INDOOR_HACKS: IndoorHack[] = [
  {
    id: 'wet-mop',
    title: 'Damp mopping instead of dry sweeping',
    category: 'Zero cost',
    summary: 'Dry brooms re-suspend settled fine dust and soot back into breathing height for hours.',
    howTo: 'Use a damp microfiber cloth or wet mop on floors and windowsills every evening during smog episodes.',
    impactDetail: 'Reduces re-suspended indoor PM10 and coarse dust without requiring power or equipment.',
    aiPrompt: 'Give me a practical 15-minute evening dust-control routine for an apartment during high PM2.5 smog.',
  },
  {
    id: 'timed-ventilation',
    title: 'Ventilate only during the cleanest 2-hour window',
    category: 'Zero cost',
    summary: 'Opening windows at dawn or late evening traps winter thermal-inversion smog indoors.',
    howTo: 'Keep road-facing windows latched during rush-hour and night inversions; briefly cross-ventilate during the lowest forecasted AQI window (often mid-afternoon).',
    impactDetail: 'Prevents indoor PM2.5 spikes while refreshing indoor CO₂ buildup safely.',
    aiPrompt: 'Based on today’s hourly forecast, exactly when should I open and close windows at home?',
  },
  {
    id: 'clean-sleep-room',
    title: 'Create one sealed clean-air bedroom',
    category: 'Zero cost',
    summary: 'You spend 7–9 hours breathing bedroom air; protecting one smaller room is far more effective than treating a whole flat.',
    howTo: 'Place rolled damp towels or weather-stripping tape along door bottom gaps, close unused vents, and prioritize any purifier in the bedroom overnight.',
    impactDetail: 'Concentrates filtration airflow (CADR) to cut nighttime respiratory dose for children and older adults.',
    aiPrompt: 'How do I set up a single clean-air sleeping room for a family on a tight budget?',
  },
  {
    id: 'cooking-exhaust',
    title: 'Control frying smoke, incense, and candles',
    category: 'Kitchen & fumes',
    summary: 'High-heat tempering, frying, incense sticks, and mosquito coils can push indoor PM2.5 above 300 µg/m³ inside closed winter flats.',
    howTo: 'Run the kitchen chimney or exhaust fan before lighting the stove, cover pans while sautéing, cook on back burners, and pause indoor incense during smog days.',
    impactDetail: 'Eliminates the single largest controllable indoor particle source inside urban homes.',
    aiPrompt: 'How can we reduce indoor PM2.5 from everyday Indian cooking without losing ventilation in winter?',
  },
  {
    id: 'corsi-rosenthal',
    title: 'DIY Corsi-Rosenthal box-fan filter',
    category: 'Low-cost DIY',
    summary: 'A standard box fan taped to MERV-13 furnace filters delivers high clean-air delivery rate at a fraction of commercial purifier cost.',
    howTo: 'Seal 1 to 4 MERV-13 pleated filters cleanly to the intake side of a box fan with cardboard shroud and duct tape; run on low/medium for quiet filtration.',
    impactDetail: 'Laboratory studies show MERV-13 box-fan units can match or exceed mid-range HEPA units in PM2.5 removal.',
    aiPrompt: 'Give me step-by-step instructions, filter specs, and safety tips for building a low-cost MERV-13 DIY air cleaner.',
  },
  {
    id: 'hepa-placement',
    title: 'Optimize HEPA placement and AC recirculation',
    category: 'Filtration',
    summary: 'Tucking a purifier in a corner behind curtains cuts airflow circulation by half; fresh-air AC vents pull smog inside.',
    howTo: 'Keep purifiers 30 cm clear on all sides, run continuously on medium rather than brief turbo bursts, and switch car/room AC to Recirculate mode during heavy haze.',
    impactDetail: 'Maintains steady lower indoor particle levels and prevents filter bypass.',
    aiPrompt: 'How do I calculate if my HEPA purifier CADR is enough for my bedroom size, and when should I replace filters?',
  },
];

export interface CommuteOptionData {
  id: string;
  label: string;
  co2GramsPerKm: number;
  noxMgPerKm: number;
  pm25MgPerKm: number;
  exposureNote: string;
}

export const COMMUTE_MODES_IMPACT: CommuteOptionData[] = [
  {
    id: 'solo-car',
    label: 'Solo petrol/diesel car',
    co2GramsPerKm: 171,
    noxMgPerKm: 280,
    pm25MgPerKm: 18,
    exposureNote: 'Recirculate cabin AC with a clean cabin filter during traffic jams.',
  },
  {
    id: 'two-wheeler',
    label: 'Petrol two-wheeler',
    co2GramsPerKm: 82,
    noxMgPerKm: 160,
    pm25MgPerKm: 24,
    exposureNote: 'Direct exhaust exposure is high in slow traffic; wear a sealed N95/FFP2 mask.',
  },
  {
    id: 'carpool-3',
    label: 'Shared carpool (3 riders)',
    co2GramsPerKm: 57,
    noxMgPerKm: 93,
    pm25MgPerKm: 6,
    exposureNote: 'Cuts per-person emissions roughly by two-thirds compared to driving solo.',
  },
  {
    id: 'city-bus',
    label: 'City / electric bus',
    co2GramsPerKm: 42,
    noxMgPerKm: 65,
    pm25MgPerKm: 4,
    exposureNote: 'Lower per-passenger emissions; avoid standing near tailpipes at bus bays.',
  },
  {
    id: 'metro-rail',
    label: 'Metro / suburban rail',
    co2GramsPerKm: 28,
    noxMgPerKm: 18,
    pm25MgPerKm: 2,
    exposureNote: 'Zero local street tailpipe emissions and often lower exposure than open roads.',
  },
  {
    id: 'walk-cycle-ebike',
    label: 'Walk / cycle / e-bike',
    co2GramsPerKm: 6,
    noxMgPerKm: 3,
    pm25MgPerKm: 0.5,
    exposureNote: 'Near-zero emissions, but avoid strenuous cycling on high-AQI (>150) main roads.',
  },
  {
    id: 'work-from-home',
    label: 'Work / study from home',
    co2GramsPerKm: 0,
    noxMgPerKm: 0,
    pm25MgPerKm: 0,
    exposureNote: 'Eliminates commute emissions and peak traffic-corridor inhalation on severe smog days.',
  },
];

export interface CommunityChallengeItem {
  id: string;
  title: string;
  audience: string;
  duration: string;
  summary: string;
  checklist: string[];
  impactFocus: string;
}

export const COMMUNITY_CHALLENGES: CommunityChallengeItem[] = [
  {
    id: 'no-idling-school',
    title: 'School Gate No-Idling Week',
    audience: 'School parents group',
    duration: '5 school days',
    summary: 'Turn off engines while waiting at school pickup zones where children breathe at tailpipe height.',
    checklist: [
      'Switch off engine when stopped for more than 30 seconds',
      'Form a 2-family walking bus or carpool pair for the same block',
      'Share daily cleanest outdoor recess timing with teachers',
    ],
    impactFocus: 'Directly reduces localized NO₂ and exhaust particle spikes around school entrances.',
  },
  {
    id: 'apartment-carpool',
    title: 'Apartment Shared-Commute Circle',
    audience: 'Apartment complex',
    duration: '7 days',
    summary: 'Match neighbors heading toward the same tech park or transit hub for 2+ shared rides this week.',
    checklist: [
      'Post your morning departure slot and corridor in the building group',
      'Replace at least 2 solo trips with a 3-person carpool or metro feeder share',
      'Log weekly shared kilometers with your neighbors',
    ],
    impactFocus: 'Reduces per-person commuting CO₂e and peak-hour corridor congestion.',
  },
  {
    id: 'zero-burning-watch',
    title: 'Zero Leaf & Waste Burning Pledge',
    audience: 'Neighborhood RWA',
    duration: 'Winter season',
    summary: 'Prevent localized winter smoke clouds by coordinating composting and wet-sweeping with housekeeping teams.',
    checklist: [
      'Brief security and maintenance staff against early-morning leaf burning',
      'Designate a dry-leaf collection bin or mulch pit in the complex',
      'Report persistent open garbage fires to municipal clean-air helplines',
    ],
    impactFocus: 'Stops hyper-local PM2.5 smoke plumes that rapidly infiltrate nearby apartment windows.',
  },
  {
    id: 'smokeless-home-week',
    title: 'Clean Indoor Air Family Reset',
    audience: 'Apartment complex',
    duration: '7 days',
    summary: 'Help families cut indoor smoke sources and build a clean sleeping room during high-haze weeks.',
    checklist: [
      'Switch from dry sweeping to damp mopping every evening',
      'Run kitchen exhaust during all high-heat cooking and pause incense',
      'Verify bedroom door seals and check AQI before airing out rooms',
    ],
    impactFocus: 'Lowers indoor exposure during the 14–18 hours families spend indoors daily.',
  },
];
