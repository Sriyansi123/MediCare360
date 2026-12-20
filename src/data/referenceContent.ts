import type { NavRoute } from '../types/healthcare';

export const CLINICAL_IMAGES = {
  hero: '/src/assets/images/hero_clinical_calm_1797609176215.jpg',
  womens: '/src/assets/images/module_womens_wellness_1797609176212.jpg',
  rural: '/src/assets/images/module_rural_care_1797609176695.jpg',
  elderly: '/src/assets/images/module_elderly_care_1797609177756.jpg',
};

export interface ModuleCardMeta {
  id: NavRoute;
  title: string;
  description: string;
  category: string;
}

export const SERVICE_MODULES: ModuleCardMeta[] = [
  {
    id: 'womens',
    title: "Women's Healthcare",
    description: 'Cycle calendar, reproductive wellness guides, PCOS info, and private notes.',
    category: 'Wellness & Cycle',
  },
  {
    id: 'rural',
    title: 'Rural Healthcare',
    description: 'Simple clinic directory, plain-language care guides, and emergency numbers.',
    category: 'Community Access',
  },
  {
    id: 'pharmacy',
    title: 'Medicine & Pharmacy',
    description: 'Safety lookup, daily medicine schedules, refills, and prescription records.',
    category: 'Medication Care',
  },
  {
    id: 'elderly',
    title: 'Elderly Care',
    description: 'Large-text reminders, daily wellness check-ins, and caregiver contacts.',
    category: 'Senior Support',
  },
  {
    id: 'ai',
    title: 'Medical AI Assistant',
    description: 'Conversational health education and clear guidance on seeing a doctor.',
    category: 'Health Guidance',
  },
  {
    id: 'lab',
    title: 'Lab Report Scanner',
    description: 'Scan PDF or image lab reports, highlight out-of-range values, and compare trends.',
    category: 'Report Analysis',
  },
  {
    id: 'symptoms',
    title: 'Symptom Tracker',
    description: 'Log duration and severity over time with visual charts and safe education.',
    category: 'Daily Tracking',
  },
];

export const HEALTH_AWARENESS_ARTICLES = [
  {
    id: 'hydration-heat',
    topic: 'Preventive Care',
    title: 'Recognizing early dehydration and heat exhaustion',
    readTime: '3 min read',
    summary:
      'Oral rehydration salts (ORS), shade, and sipping clean water steadily help prevent mild dehydration from worsening—especially for children and older adults.',
    points: [
      'Watch for dry mouth, dark urine, dizziness when standing, or unusual tiredness.',
      'Seek medical care right away if confusion, fainting, persistent vomiting, or rapid heartbeat appears.',
    ],
  },
  {
    id: 'bp-screening',
    topic: 'Heart Health',
    title: 'Why routine blood pressure checks matter at every age',
    readTime: '4 min read',
    summary:
      'High blood pressure often produces no noticeable symptoms for years. Recording calm seated readings helps doctors detect changes early.',
    points: [
      'Rest quietly for 5 minutes with feet flat on the floor before checking your blood pressure.',
      'Share a week of written readings with your clinician rather than relying on one isolated reading.',
    ],
  },
  {
    id: 'antibiotic-safety',
    topic: 'Medicine Safety',
    title: 'Using prescribed medicines safely and finishing courses',
    readTime: '3 min read',
    summary:
      'Store medicines in a cool, dry location away from sunlight, always verify doses against the pharmacy label, and never share leftover prescriptions.',
    points: [
      'Ask your pharmacist before combining over-the-counter remedies with regular daily medicines.',
      'Bring your full medicine list or prescription photos to every clinic appointment.',
    ],
  },
];

export const WOMENS_HEALTH_GUIDES = [
  {
    id: 'reproductive',
    title: 'General Reproductive Health',
    subtitle: 'Understanding cycle patterns and routine screenings',
    body: [
      'A typical menstrual cycle ranges between 21 and 35 days, with bleeding usually lasting 2 to 7 days. Tracking start dates and flow changes helps you spot patterns worth sharing with a gynecologist.',
      'Routine preventive visits may include pelvic health check-ins, cervical cancer screening according to age guidelines, iron-deficiency screening when bleeding is heavy, and breast self-awareness.',
    ],
    whenToConsult: [
      'Sudden missed periods when pregnancy is possible or cycles regularly shorter than 21 days or longer than 35 days.',
      'Bleeding that soaks a pad or tampon every hour for more than two consecutive hours.',
      'Severe pelvic pain that disrupts sleep, work, or daily activities.',
    ],
  },
  {
    id: 'pregnancy',
    title: 'Pregnancy Wellness Basics',
    subtitle: 'Antenatal care, nutrition, and rest essentials',
    body: [
      'Early and regular antenatal visits help monitor maternal blood pressure, anemia, fetal growth, and vaccination timing. Ask a qualified clinician about folic acid, iron, calcium, and balanced protein intake.',
      'Gentle movement (when cleared by a doctor), adequate hydration, avoiding tobacco and alcohol, and prioritizing sleep support both maternal and fetal health.',
    ],
    whenToConsult: [
      'Any vaginal bleeding, fluid leakage, severe headache, blurred vision, or swelling of face/hands.',
      'Noticeable decrease in fetal movements later in pregnancy.',
      'Persistent fever, burning urination, or severe abdominal pain.',
    ],
  },
  {
    id: 'pcos',
    title: 'PCOS & PCOD Education',
    subtitle: 'Clear overview of hormonal balance and long-term care',
    body: [
      'Polycystic Ovary Syndrome (PCOS) and PCOD are common hormonal conditions involving irregular ovulation, elevated androgens, or multiple small follicles on the ovaries. Only a qualified doctor can evaluate and diagnose these conditions using history, exams, and targeted tests.',
      'Evidence-based supportive habits often focus on balanced high-fiber meals, regular strength and aerobic activity, steady sleep, and stress management alongside any medical plan your doctor recommends.',
    ],
    whenToConsult: [
      'Consistently irregular or absent periods for more than three months.',
      'Unexplained acne, excess facial/body hair growth, or sudden hair thinning.',
      'Concerns about insulin resistance, weight changes, or fertility planning.',
    ],
  },
];

export const RURAL_HEALTH_GUIDES = [
  {
    id: 'fever',
    title: 'Managing Fever Safely at Home',
    bullets: [
      'Keep the room airy, wear light cotton clothing, and sip clean water or ORS often.',
      'Record temperature with a thermometer twice a day so you can tell the clinic exact numbers.',
      'Go to a health centre immediately for fever lasting over 3 days, stiff neck, rash, seizures, or trouble breathing.',
    ],
  },
  {
    id: 'ors',
    title: 'Clean Water & Diarrhea Care',
    bullets: [
      'Mix a standard ORS packet only with clean, safe drinking water following the packet directions.',
      'Continue breast-feeding infants and offering soft, clean foods as tolerated.',
      'Visit a clinic immediately if there is blood in stool, sunken eyes, dry crying, or inability to keep fluids down.',
    ],
  },
  {
    id: 'maternal',
    title: 'Mother & Child Vaccination Checklists',
    bullets: [
      'Keep the maternal and child immunization card safely inside a plastic folder for every visit.',
      'Ask the community health worker about scheduled tetanus, polio, measles, and booster dates.',
      'Note mild post-vaccine soreness or low fever, and contact the clinic if high fever or unusual drowsiness occurs.',
    ],
  },
  {
    id: 'sanitation',
    title: 'Simple Everyday Prevention',
    bullets: [
      'Wash hands with soap and running water before eating, after using the toilet, and after caring for sick family members.',
      'Cover stored drinking water containers and clear stagnant water around homes to reduce mosquito breeding.',
      'Use clean bed nets in areas where malaria or dengue is common.',
    ],
  },
];

export const EMERGENCY_HELPLINES = [
  { label: 'Universal Emergency', number: '112', note: 'Medical, police, and fire response (India / EU / global GSM)' },
  { label: 'Ambulance Service', number: '108 / 102', note: 'Emergency ambulance & maternal transport (region dependent)' },
  { label: 'North America Emergency', number: '911', note: 'Immediate emergency medical dispatch' },
  { label: 'Women Helpline (India)', number: '181', note: '24-hour support & referral helpline' },
  { label: 'Senior Citizen Helpline', number: '14567', note: 'Elder care guidance & assistance (Elderline India)' },
];

export const COMMON_SYMPTOMS = [
  'Headache',
  'Fever',
  'Fatigue',
  'Cough',
  'Sore throat',
  'Shortness of breath',
  'Nausea',
  'Dizziness',
  'Stomach ache',
  'Diarrhea',
  'Joint pain',
  'Back pain',
  'Muscle ache',
  'Skin rash',
  'Runny nose',
  'Loss of appetite',
  'Trouble sleeping',
  'Chest discomfort',
  'Pelvic cramps',
  'Heartburn',
  'Swelling in ankles',
  'Blurred vision',
  'Chills',
  'Itching',
];

export const CARE_SAFETY_PRINCIPLES = [
  'Never double up on a missed dose without checking your prescription label or pharmacist.',
  'Always keep a current list of allergies, active medicines, and vitamin supplements.',
  'Check expiration dates before opening any bottle or blister pack.',
  'Store medicines out of reach of children and away from bathroom humidity.',
];
