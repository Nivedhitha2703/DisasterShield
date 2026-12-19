export type AssistantAnswer = {
  answer: string;
  sources: string[];
  confidence: "curated" | "application-data" | "guardrail";
  followUps: string[];
};

type Entry = { keys: string[]; en: string; ta: string; sources: string[] };

const ENTRIES: Entry[] = [
  {
    keys: ["flood", "floods", "water", "rain", "vaari", "வெள்ளம்", "மழை"],
    en: "Flood safety: move to higher floors immediately and never walk or drive through moving water — 15 cm of moving water can knock an adult over. Switch off electricity at the main board, keep documents and medicines in a waterproof bag, and drink only boiled or bottled water. If you are trapped, move to the roof and signal with a bright cloth. In DISASTERSHIELD, report the emergency with your exact location so the district control room can dispatch a rescue boat.",
    ta: "வெள்ள பாதுகாப்பு: உடனே உயரமான தளத்திற்குச் செல்லுங்கள். ஓடும் நீரில் நடக்கவோ வாகனம் ஓட்டவோ கூடாது — 15 செ.மீ. நீர் ஒருவரை வீசக்கூடும். மின்சாரத்தை முதன்மைப் பலகையில் அணைக்கவும், ஆவணங்களை நீர் ஊறாத பையில் வைக்கவும், கொதிக்கவிட்ட அல்லது சுத்தமான தண்ணீரை மட்டும் அருந்தவும். சிக்கியிருந்தால் மேற்கூரைக்குச் சென்று பிரகாசமான துணியால் சமிக்ஞை காட்டுங்கள். DISASTERSHIELD இல் உங்கள் துல்லியமான இடத்துடன் அவசர அறிக்கையைப் பதிவு செய்யுங்கள்.",
    sources: ["NDMA flood preparedness guidelines (curated summary)", "DISASTERSHIELD citizen safety playbook"],
  },
  {
    keys: ["cyclone", "storm", "wind", "poon", "புயல்", "கடல்"],
    en: "Cyclone safety: stay indoors in a reinforced building, away from windows, and keep a battery radio for updates. Park vehicles away from trees and towers, store 3 days of drinking water and dry food, and keep a torch plus power bank charged. If the district administration orders evacuation, move to the nearest designated shelter and carry your ID, medicines and documents. Do not venture out during the calm 'eye' period — winds return from the opposite direction.",
    ta: "புயல் பாதுகாப்பு: வலுவான கட்டிடத்தில் ஜன்னல்களிலிருந்து விலகி தங்குங்கள், பேட்டரி வாடியோ தயார் வையுங்கள். வாகனங்களை மரங்கள் மற்றும் கம்பிகளிலிருந்து விலக்கி வையுங்கள், 3 நாள் குடிநீர் மற்றும் உணவு சேமியுங்கள். மாவட்ட நிர்வாகம் அகற்றல் கட்டளை கொடுத்தால் அருகிலுள்ள தங்குமிடத்திற்குச் செல்லுங்கள். புயலின் 'கண்' போன்ற அமைதியான நேரத்தில் வெளியேறாதீர்கள்.",
    sources: ["NDMA cyclone preparedness guidelines (curated summary)"],
  },
  {
    keys: ["landslide", "hill", "slope", "nagara", "நிலச்சரிவு", "மலை"],
    en: "Landslide safety: avoid staying on or at the toe of steep slopes during heavy rain. Warning signs include new cracks in walls or the ground, tilting trees or poles, and muddy water in wells. If you notice these, move to a safe open area and inform the village officer or the district control room. Do not cross hill roads that are under clearing or showing fresh debris.",
    ta: "நிலச்சரிவு பாதுகாப்பு: கனமழையின்போது சரிவான சாய்வுகளில் அல்லது அடியில் தங்க வேண்டாம். சுவர்களில் புதிய விரிசல், சாய்ந்த மரங்கள், கிணற்றில் களிமண் நீர் போன்றவை எச்சரிக்கை அறிகுறிகள். கவனித்தால் பாதுகாப்பான திறந்த இடத்திற்குச் சென்று கிராம அதிகாரி அல்லது மாவட்டக் கட்டுப்பாட்டு அறையை தெரிவிக்கவும்.",
    sources: ["NDMA landslide preparedness guidelines (curated summary)"],
  },
  {
    keys: ["earthquake", "quake", "shake", "nilgiris", "நிலநடுக்கம்"],
    en: "Earthquake safety: drop, cover and hold on — get under a sturdy table and protect your head and neck. Stay away from glass, heavy furniture and lifts. If outdoors, move to an open area away from buildings, walls and power lines. After shaking stops, expect aftershocks, check for injuries, and use stairs — never the lift. Report structural damage through DISASTERSHIELD so it can be inspected.",
    ta: "நிலநடுக்க பாதுகாப்பு: குனிந்து, வலுவான மேசைக்கு கீழ் சென்று தலையைப் பாதுகாக்கவும். கண்ணாடி, கனமான மேசை, லிப்ட் அருகில் செல்லாதீர்கள். வெளியே இருந்தால் கட்டிடங்களிலிருந்து விலகி திறந்த இடத்திற்குச் செல்லுங்கள். அசைவு நின்ற பிறகு மறு அசைவுகள் வரலாம்; படிப்படியைப் பயன்படுத்துங்கள், லிப்ட் அல்லாமல்.",
    sources: ["NDMA earthquake preparedness guidelines (curated summary)"],
  },
  {
    keys: ["shelter", "relief camp", "stay", "takkappidam", "தங்குமிடம்", "இரக்கப் பள்ளி"],
    en: "Shelter guidance: the Citizen Portal's 'Find Shelters' page lists verified relief camps with capacity and current occupancy from the district control room. Carry ID proof, medicines, a change of clothes and phone chargers. Register at the camp desk so your family can be traced. Occupancy shown here is a live record maintained by camp officials — if a camp is marked FULL, choose another listed camp rather than travelling to a closed one.",
    ta: "தங்குமிட வழிகாட்டுதல்: 'தங்குமிடங்கள்' பக்கத்தில் மாவட்டக் கட்டுப்பாட்டு அறை பராமரிக்கும் சரிபார்க்கப்பட்ட இரக்கப் பள்ளிகள், அவற்றின் திறன் மற்றும் நடப்பு குடியேற்றம் பட்டியலிடப்பட்டுள்ளன. அடையாள அட்டை, மருந்துகள், மாற்று உடை, சார்ஜர் எடுத்துச் செல்லுங்கள். 'நிரம்பியது' எனக் காட்டப்பட்டால் வேறு பள்ளியைத் தேர்ந்தெடுங்கள்.",
    sources: ["DISASTERSHIELD shelter records (application data)"],
  },
  {
    keys: ["report", "emergency", "sos", "complaint", "incident", "அறிக்கை", "அவசரம்"],
    en: "To report an emergency: open Citizen Portal → 'Report Emergency', choose the disaster category, describe what you see, pin your location on the map, add the number of affected people and the assistance needed, then submit. You will receive an incident ID such as DS-2026-0101. Keep that ID — it is the same record the district control room, rescue team and volunteers update. Track progress on 'Track Incident'.",
    ta: "அவசர அறிக்கை செய்வது எப்படி: குடிமக்கள் போர்ட்டல் → 'அவசர அறிக்கை' என்பதைத் திறந்து, பேரிடர் வகையைத் தேர்ந்தெடுத்து, நீங்கள் காண்பதை விவரித்து, வரைபடத்தில் உங்கள் இடத்தைக் குறித்து, பாதிக்கப்பட்டோர் எண்ணிக்கை மற்றும் தேவையான உதவியைச் சேர்த்து சமர்ப்பிக்கவும். DS-2026-0101 போன்ற சம்பவ எண் கிடைக்கும். அதை 'சம்பவத்தைக் கண்காணிக்க' பக்கத்தில் பயன்படுத்தலாம்.",
    sources: ["DISASTERSHIELD reporting workflow"],
  },
  {
    keys: ["contact", "helpline", "phone", "call", "112", "1078", "helpline number"],
    en: "Emergency numbers in Tamil Nadu: 112 (integrated police, fire and medical), 1078 (District Disaster Management Control Room), 1070 (State Emergency Operations Centre), 108 (ambulance), 1077 (fire). In DISASTERSHIELD you can also report digitally so the record is traceable — but for a life-threatening situation call 112 first.",
    ta: "தமிழ்நாட்டு அவசர உதவி எண்கள்: 112 (காவல், தீயணைப்பு, மருத்துவம் ஒருங்கிணைந்த எண்), 1078 (மாவட்ட பேரிடர் மேலாண்மைக் கட்டுப்பாட்டு மையம்), 1070 (மாநில அவசர நிலை மையம்), 108 (ஆம்புலன்ஸ்), 1077 (தீயணைப்பு). உயிருக்கு ஆபத்து இருந்தால் முதலில் 112 ஐ அழையுங்கள்.",
    sources: ["Public emergency helplines (Tamil Nadu)"],
  },
  {
    keys: ["priority", "score", "triage", "risk", "assessment", "model", "ai", "intelligence"],
    en: "DISASTERSHIELD intelligence is transparent and advisory. Incident priority is scored from reporter severity, affected population, assistance type and vulnerability, producing a 0–100 triage score that is shown with its reasons and must be approved by an authority. Duplicate detection compares location proximity, category, time gap and description similarity. Risk assessments use documented rule-based thresholds for flood, landslide and cyclone and are screening tools, never official warnings.",
    ta: "DISASTERSHIELD நுண்ணறிவு வேலை வெளிப்படையானது மற்றும் ஆலோசனை நோக்குடையது. சம்பவ முன்னுரிமை அறிக்கையிட்ட தீவிரம், பாதிக்கப்பட்ட மக்கள் தொகை, தேவையான உதவி மற்றும் பாதிப்பு ஆகியவற்றின் அடிப்படையில் 0–100 மதிப்பெண் அளிக்கப்படுகிறது. அதன் காரணங்களுடன் அதிகாரி ஒப்புதல் தேவை. நகர் விலக்கு மதிப்பீடுகள் வெள்ளம், நிலச்சரிவு, புயல் ஆகியவற்றிற்கான விதிமுறை அடிப்படையிலான திரையிடல் கருவிகள், அதிகாரப்பூர்வ எச்சரிக்கைகள் அல்ல.",
    sources: ["DISASTERSHIELD intelligence documentation"],
  },
];

const GUARDRAIL =
  "I can only share curated safety guidance and the records available in your DISASTERSHIELD account. I cannot issue official warnings, dispatch rescue teams, or confirm real-time shelter availability — those come from the district control room. For a life-threatening emergency call 112 or 1078 now.";

export function answerQuestion(question: string, language: "en" | "ta", context?: { openIncidents?: number; sheltersOpen?: number }): AssistantAnswer {
  const q = question.toLowerCase().trim();
  const lang = language === "ta" ? "ta" : "en";
  if (!q) {
    return {
      answer:
        lang === "ta"
          ? "பேரிடர் பாதுகாப்பு, அவசர அறிக்கை, தங்குமிடம் அல்லது உங்கள் சம்பவ நிலை பற்றிக் கேளுங்கள்."
          : "Ask me about flood, cyclone, landslide or earthquake safety, how to report an emergency, shelters, or your incident status.",
      sources: [],
      confidence: "guardrail",
      followUps: ["Flood safety tips", "How do I report an emergency?", "Find a shelter"],
    };
  }

  let best: { entry: Entry; score: number } | null = null;
  for (const entry of ENTRIES) {
    const score = entry.keys.reduce((total, key) => (q.includes(key.toLowerCase()) ? total + 1 : total), 0);
    if (score > 0 && (!best || score > best.score)) best = { entry, score };
  }

  const followUps = ["Cyclone safety tips", "How do I track my incident?", "Emergency helpline numbers"];
  const statusKeywords = ["status", "my incident", "progress", "track", "நிலை", "என் சம்பவம்"];
  if (statusKeywords.some((k) => q.includes(k))) {
    const parts: string[] = [];
    if (lang === "ta") {
      parts.push("உங்கள் சம்பவங்களின் நிலை 'சம்பவத்தைக் கண்காணிக்க' பக்கத்தில் உள்ள காலவரிசையில் உள்ளது.");
    } else {
      parts.push("Your incident status is shown on the 'Track Incident' page as a full timeline.");
    }
    if (typeof context?.openIncidents === "number") {
      parts.push(
        lang === "ta"
          ? `இப்போது உங்களிடம் ${context.openIncidents} நடப்பு சம்பவங்கள் உள்ளன.`
          : `You currently have ${context.openIncidents} open incident${context.openIncidents === 1 ? "" : "s"}.`,
      );
    }
    if (typeof context?.sheltersOpen === "number") {
      parts.push(
        lang === "ta"
          ? `${context.sheltersOpen} தங்குமிடங்கள் திறந்துள்ளன.`
          : `${context.sheltersOpen} shelters are currently open.`,
      );
    }
    return { answer: parts.join(" "), sources: ["DISASTERSHIELD application records"], confidence: "application-data", followUps };
  }

  if (!best) {
    return { answer: GUARDRAIL, sources: ["DISASTERSHIELD curated safety library"], confidence: "guardrail", followUps };
  }

  return {
    answer: lang === "ta" ? best.entry.ta : best.entry.en,
    sources: best.entry.sources,
    confidence: "curated",
    followUps,
  };
}
