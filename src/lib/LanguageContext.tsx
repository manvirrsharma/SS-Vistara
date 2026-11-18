"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";

export type Language = "en" | "hi" | "mr";

export interface Translations {
  // Navigation
  dashboard: string;
  propertiesAndUnits: string;
  salesFunnel: string;
  callingWorkspace: string;
  siteVisits: string;
  contacts: string;
  dealsAndBookings: string;
  followUpsAndTasks: string;
  rentals: string;
  expenses: string;
  reports: string;
  staff: string;
  attendance: string;
  settings: string;
  signOut: string;
  logOut: string;
  exiting: string;
  agencyManagement: string;
  internal: string;
  owner: string;
  staffRole: string;
  navigationHeader: string;
  quickCaptureLead: string;

  // Language Switcher
  language: string;
  english: string;
  hindi: string;
  marathi: string;

  // Dashboard Overview
  dailyOperationsOverview: string;
  agencyOwner: string;
  staffMember: string;
  captureLead: string;
  addProperty: string;
  addProject: string;

  // Key Metrics
  availableUnits: string;
  readyForBooking: string;
  activeLeads: string;
  inSalesPipeline: string;
  activeDeals: string;
  dealsAndNegotiations: string;
  outstandingRent: string;
  dueForCurrentMonth: string;

  // Follow-ups & Reminders Card
  followUpsDue: string;
  allTasks: string;
  noFollowUpsDue: string;
  assigned: string;
  buyer: string;

  // Upcoming Site Visits Card
  upcomingSiteVisits: string;
  pipeline: string;
  noUpcomingVisits: string;

  // Deals in Progress Card
  dealsInProgress: string;
  allDeals: string;
  noActiveDeals: string;
  inNegotiation: string;

  // Activity Stream Card
  recentActivityStream: string;
  system: string;

  // Status & Badges
  statusAvailable: string;
  statusBooked: string;
  statusSold: string;
  statusRented: string;
  statusNegotiation: string;
  statusScheduled: string;
  statusCompleted: string;
  statusCancelled: string;

  // Common Actions
  search: string;
  filter: string;
  save: string;
  cancel: string;
  edit: string;
  delete: string;
  actions: string;
  view: string;
  back: string;
  confirm: string;
  call: string;
  endCall: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    dashboard: "Dashboard",
    propertiesAndUnits: "Real Estate Inventory",
    salesFunnel: "Leads",
    callingWorkspace: "Calling Workspace",
    siteVisits: "Site Visits",
    contacts: "Contacts",
    dealsAndBookings: "Deals & Bookings",
    followUpsAndTasks: "Follow-ups & Tasks",
    rentals: "Rentals",
    expenses: "Expenses",
    reports: "Reports",
    staff: "Staff",
    attendance: "Staff Attendance",
    settings: "Settings",
    signOut: "Sign Out",
    logOut: "Log out",
    exiting: "Exiting...",
    agencyManagement: "Agency Management",
    internal: "Internal",
    owner: "Owner",
    staffRole: "Staff",
    navigationHeader: "Navigation",
    quickCaptureLead: "Quick Capture Lead",

    language: "Language",
    english: "English",
    hindi: "हिन्दी",
    marathi: "मराठी",

    dailyOperationsOverview: "Daily Operations Overview",
    agencyOwner: "Agency Owner",
    staffMember: "Staff Member",
    captureLead: "Capture Lead",
    addProperty: "Add Property",
    addProject: "Add Project",

    availableUnits: "Available Units",
    readyForBooking: "Ready for booking",
    activeLeads: "Active Leads",
    inSalesPipeline: "In sales pipeline",
    activeDeals: "Active Deals",
    dealsAndNegotiations: "Bookings & negotiations",
    outstandingRent: "Outstanding Rent",
    dueForCurrentMonth: "Due for current month",

    followUpsDue: "Follow-ups Due & Reminders",
    allTasks: "All tasks",
    noFollowUpsDue: "No follow-ups overdue or due today. All staff up to date.",
    assigned: "Assigned",
    buyer: "Buyer",

    upcomingSiteVisits: "Upcoming Site Visits",
    pipeline: "Pipeline",
    noUpcomingVisits: "No upcoming site visits scheduled for this period.",

    dealsInProgress: "Deals in Progress",
    allDeals: "All deals",
    noActiveDeals: "No active deals currently in pipeline.",
    inNegotiation: "In negotiation",

    recentActivityStream: "Recent Activity Stream",
    system: "System",

    statusAvailable: "Available",
    statusBooked: "Booked",
    statusSold: "Sold",
    statusRented: "Rented",
    statusNegotiation: "Negotiation",
    statusScheduled: "Scheduled",
    statusCompleted: "Completed",
    statusCancelled: "Cancelled",

    search: "Search",
    filter: "Filter",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    actions: "Actions",
    view: "View",
    back: "Back",
    confirm: "Confirm",
    call: "Call",
    endCall: "End Call",
  },

  hi: {
    dashboard: "डैशबोर्ड",
    propertiesAndUnits: "रियल एस्टेट इन्वेंट्री",
    salesFunnel: "लीड्स (Leads)",
    callingWorkspace: "कॉलिंग वर्कस्पेस",
    siteVisits: "साइट विज़िट",
    contacts: "संपर्क (कांटैक्ट्स)",
    dealsAndBookings: "सौदे और बुकिंग",
    followUpsAndTasks: "फॉलो-अप और कार्य",
    rentals: "किराया प्रबंधन",
    expenses: "खर्च (व्यय)",
    reports: "रिपोर्ट्स और विश्लेषण",
    staff: "कर्मचारी दल (स्टाफ़)",
    attendance: "स्टाफ़ उपस्थिति (हाजिरी)",
    settings: "सेटिंग्स व नीतियां",
    signOut: "साइन आउट",
    logOut: "लॉग आउट",
    exiting: "बाहर निकल रहे हैं...",
    agencyManagement: "एजेंसी प्रबंधन",
    internal: "आंतरिक",
    owner: "मालिक",
    staffRole: "स्टाफ़",
    navigationHeader: "नेविगेशन मेन्यू",
    quickCaptureLead: "त्वरित लीड जोड़ें",

    language: "भाषा",
    english: "English",
    hindi: "हिन्दी",
    marathi: "मराठी",

    dailyOperationsOverview: "दैनिक परिचालन अवलोकन",
    agencyOwner: "एजेंसी मालिक",
    staffMember: "स्टाफ़ सदस्य",
    captureLead: "लीड जोड़ें",
    addProperty: "प्रॉपर्टी जोड़ें",
    addProject: "प्रोजेक्ट जोड़ें",

    availableUnits: "उपलब्ध यूनिट्स",
    readyForBooking: "बुकिंग के लिए तैयार",
    activeLeads: "सक्रिय लीड्स",
    inSalesPipeline: "सेल्स पाइपलाइन में",
    activeDeals: "सक्रिय सौदे",
    dealsAndNegotiations: "बुकिंग व बातचीत जारी",
    outstandingRent: "बकाया किराया",
    dueForCurrentMonth: "चालू माह का देय",

    followUpsDue: "आज के फॉलो-अप व रिमाइंडर",
    allTasks: "सभी कार्य देखें",
    noFollowUpsDue: "आज कोई फॉलो-अप लंबित नहीं है। सभी कार्य पूर्ण हैं।",
    assigned: "सौंपा गया",
    buyer: "खरीदार",

    upcomingSiteVisits: "आगामी साइट विज़िट्स",
    pipeline: "पाइपलाइन",
    noUpcomingVisits: "इस अवधि के लिए कोई आगामी साइट विज़िट तय नहीं है।",

    dealsInProgress: "प्रगतिशील सौदे (डील्स)",
    allDeals: "सभी सौदे देखें",
    noActiveDeals: "पाइपलाइन में अभी कोई सक्रिय सौदा नहीं है।",
    inNegotiation: "बातचीत जारी",

    recentActivityStream: "हालिया गतिविधि स्ट्रीम",
    system: "सिस्टम",

    statusAvailable: "उपलब्ध",
    statusBooked: "बुक किया गया",
    statusSold: "बिक गया",
    statusRented: "किराये पर दिया",
    statusNegotiation: "बातचीत जारी",
    statusScheduled: "निर्धारित",
    statusCompleted: "पूर्ण",
    statusCancelled: "रद्द",

    search: "खोजें",
    filter: "फ़िल्टर",
    save: "सहेजें",
    cancel: "रद्द करें",
    edit: "संपादित करें",
    delete: "हटाएं",
    actions: "कार्रवाई",
    view: "देखें",
    back: "वापस",
    confirm: "पुष्टि करें",
    call: "कॉल करें",
    endCall: "कॉल समाप्त करें",
  },

  mr: {
    dashboard: "डॅशबोर्ड",
    propertiesAndUnits: "स्थावर मालमत्ता इन्व्हेंटरी",
    salesFunnel: "लीड्स (Leads)",
    callingWorkspace: "कॉलिंग वर्कस्पेस",
    siteVisits: "साइट भेटी (विझिट्स)",
    contacts: "संपर्क यादी",
    dealsAndBookings: "व्यवहार आणि बुकिंग",
    followUpsAndTasks: "फॉलो-अप्स आणि कार्ये",
    rentals: "भाडे व्यवस्थापन",
    expenses: "खर्च व हिशोब",
    reports: "अहवाल व आकडेवारी",
    staff: "कर्मचारी व्यवस्थापन",
    attendance: "कर्मचारी हजेरी",
    settings: "सेटिंग्ज व नियम",
    signOut: "साइन आउट",
    logOut: "लॉग आउट",
    exiting: "बाहेर पडत आहे...",
    agencyManagement: "एजन्सी व्यवस्थापन",
    internal: "अंतर्गत",
    owner: "मालक",
    staffRole: "कर्मचारी",
    navigationHeader: "नेव्हिगेशन मेनू",
    quickCaptureLead: "त्वरित लीड नोंदवा",

    language: "भाषा",
    english: "English",
    hindi: "हिन्दी",
    marathi: "मराठी",

    dailyOperationsOverview: "दैनंदिन कामकाज आढावा",
    agencyOwner: "एजन्सी मालक",
    staffMember: "कर्मचारी सदस्य",
    captureLead: "लीड नोंदवा",
    addProperty: "मालमत्ता जोडा",
    addProject: "प्रकल्प जोडा",

    availableUnits: "उपलब्ध युनिट्स",
    readyForBooking: "बुकिंगसाठी उपलब्ध",
    activeLeads: "सक्रिय लीड्स",
    inSalesPipeline: "विक्री पाइपलाइनमध्ये",
    activeDeals: "सक्रिय सौदे",
    dealsAndNegotiations: "बुकिंग व चर्चा सुरू",
    outstandingRent: "थकबाकी भाडे",
    dueForCurrentMonth: "चालू महिन्याचे बाकी",

    followUpsDue: "आजचे फॉलो-अप्स आणि स्मरणपत्रे",
    allTasks: "सर्व कार्ये पहा",
    noFollowUpsDue: "आज कोणतेही प्रलंबित फॉलो-अप नाहीत. सर्व अद्ययावत आहे.",
    assigned: "नेमलेले",
    buyer: "खरेदीदार",

    upcomingSiteVisits: "आगामी साइट भेटी",
    pipeline: "पाइपलाइन",
    noUpcomingVisits: "या कालावधीसाठी कोणतीही साइट भेट नियोजित नाही.",

    dealsInProgress: "सध्या सुरू असलेले सौदे",
    allDeals: "सर्व सौदे पहा",
    noActiveDeals: "पाइपलाइनमध्ये सध्या कोणतेही सक्रिय सौदे नाहीत.",
    inNegotiation: "चर्चा सुरू",

    recentActivityStream: "अलीकडील कामकाज प्रवाह",
    system: "प्रणाली (सिस्टम)",

    statusAvailable: "उपलब्ध",
    statusBooked: "बुक केलेले",
    statusSold: "विक्री झाली",
    statusRented: "भाड्याने दिले",
    statusNegotiation: "चर्चा सुरू",
    statusScheduled: "नियोजित",
    statusCompleted: "पूर्ण",
    statusCancelled: "रद्द",

    search: "शोधा",
    filter: "फिल्टर",
    save: "जतन करा",
    cancel: "रद्द करा",
    edit: "संपादित करा",
    delete: "हटवा",
    actions: "कृती",
    view: "पहा",
    back: "मागे",
    confirm: "नक्की करा",
    call: "कॉल करा",
    endCall: "कॉल संपवा",
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  setLanguage: () => {},
  t: translations.en,
});

const LANGUAGE_STORAGE_KEY = "estatecore_preferred_lang";

let listeners: (() => void)[] = [];
function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function getLanguageSnapshot(): Language {
  if (typeof window === "undefined") return "en";
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY) as Language;
    if (saved === "en" || saved === "hi" || saved === "mr") {
      return saved;
    }
  } catch {
    // ignore
  }
  return "en";
}

function getServerSnapshot(): Language {
  return "en";
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(subscribe, getLanguageSnapshot, getServerSnapshot);

  const setLanguage = (lang: Language) => {
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      emitChange();
    } catch {
      // ignore
    }
  };

  const t = translations[language];

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      language: "en" as Language,
      setLanguage: () => {},
      t: translations.en,
    };
  }
  return context;
}
