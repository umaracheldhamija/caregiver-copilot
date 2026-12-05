// What the family can connect. Devices marked `demo` have data in this prototype;
// the rest are real products families use, shown as "Coming soon". No cameras, by design.

export type Device = { id: string; name: string; what: string; demo?: boolean };
export type DeviceGroup = { title: string; devices: Device[] };

export const DEVICE_GROUPS: DeviceGroup[] = [
  {
    title: "Safety and wandering",
    devices: [
      { id: "aqara-door", name: "Aqara door sensor", what: "Front door opens at night", demo: true },
      { id: "watch-falls", name: "Apple Watch fall detection", what: "Hard falls, through Apple Health" },
      { id: "alert-pendant", name: "Medical alert pendant", what: "A button to call for help" },
      { id: "stove-shutoff", name: "Smart stove shut-off", what: "Turns the stove off if left on" },
    ],
  },
  {
    title: "Location and getting lost",
    devices: [
      { id: "angelsense", name: "AngelSense GPS tracker", what: "Live location and safe-zone alerts, only if he opts in" },
      { id: "find-my", name: "Apple Find My and AirTag", what: "Where his phone, keys or wallet are" },
      { id: "jiobit", name: "Jiobit tracker", what: "Small GPS tag for a belt or bag" },
      { id: "smartsole", name: "GPS SmartSole", what: "A GPS tracker inside his shoe" },
      { id: "life360", name: "Life360", what: "Family location sharing on phones" },
    ],
  },
  {
    title: "Daytime, driving and money",
    devices: [
      { id: "bouncie", name: "Bouncie car tracker", what: "Wrong turns, long or unusual drives" },
      { id: "eversafe", name: "EverSafe", what: "Unusual spending and missed bills" },
      { id: "true-link", name: "True Link card", what: "Spending limits and alerts" },
      { id: "calendar", name: "Calendar", what: "Missed appointments and double bookings" },
    ],
  },
  {
    title: "Sleep and nights",
    devices: [
      { id: "withings-sleep", name: "Withings Sleep Analyzer", what: "Out of bed, sleep and heart rate", demo: true },
      { id: "bed-pad", name: "Bed exit pad", what: "Alerts when he gets up" },
      { id: "night-lights", name: "Motion night lights", what: "Light the way to the bathroom" },
    ],
  },
  {
    title: "Medicines",
    devices: [
      { id: "apple-health", name: "Apple Health", what: "Apple Watch activity, sleep heart rate and medicines", demo: true },
      { id: "hero", name: "Hero pill dispenser", what: "Doses dispensed and missed" },
      { id: "medminder", name: "MedMinder pill dispenser", what: "Locked doses and reminders" },
    ],
  },
  {
    title: "Memory and routine",
    devices: [
      { id: "day-clock", name: "Day and date clock", what: "Shows the day and whether it's morning or night" },
      { id: "alexa", name: "Amazon Alexa", what: "Spoken reminders and routines" },
      { id: "nest-hub", name: "Google Nest Hub", what: "Reminders and photo calling" },
      { id: "simple-phone", name: "Simplified photo phone", what: "One-touch calls to family" },
    ],
  },
  {
    title: "Health apps",
    devices: [
      { id: "health-connect", name: "Health Connect (Android)", what: "Steps, sleep and medicines on Android" },
      { id: "fitbit", name: "Fitbit", what: "Activity and sleep" },
      { id: "oura", name: "Oura Ring", what: "Sleep and resting heart rate" },
    ],
  },
];

export const ALL_DEVICES = DEVICE_GROUPS.flatMap((g) => g.devices);
export const DEMO_DEVICES = ALL_DEVICES.filter((d) => d.demo);

export type Hospital = { id: string; name: string; system: string };
export const HOSPITALS: Hospital[] = [
  { id: "lenox-hill", name: "Lenox Hill Hospital", system: "Northwell Health" },
  { id: "mount-sinai", name: "Mount Sinai Hospital", system: "Mount Sinai Health System" },
  { id: "nyu-langone", name: "NYU Langone", system: "NYU Langone Health" },
];

/** Health record systems this connects to through the standard SMART on FHIR, as examples. */
export const EHR_EXAMPLES = [
  { name: "Epic MyChart", what: "Used by many large hospitals" },
  { name: "Oracle Health (Cerner)", what: "Hospital and VA records" },
  { name: "athenahealth", what: "Many private practices" },
  { name: "MEDITECH", what: "Community hospitals" },
  { name: "Apple Health Records", what: "Records already on his iPhone" },
];
