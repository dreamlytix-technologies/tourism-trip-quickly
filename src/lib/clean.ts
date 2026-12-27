// Spelling fixes for text carried over from the old site. Facts are never changed here.
const FIXES: [RegExp, string | ((m: string) => string)][] = [
  [/\bGellery\b/gi, "Gallery"], [/\bSr(?:in|i)n?gar\b|\bSringar\b/gi, "Srinagar"],
  [/\bsightseen(?:ing)?\b/gi, "sightseeing"], [/\bsight seeing\b/gi, "sightseeing"], [/\bsightseeings\b/gi, "sightseeing"],
  [/\bin the wold\b/gi, "in the world"], [/\bMTR\b/g, "metres"], [/\bapprox\b\.?/gi, "approximately"],
  [/\bSonmarg\b/gi, "Sonamarg"], [/\bRothang\b/gi, "Rohtang"], [/\bKurfi\b/gi, "Kufri"], [/\bVrindaban\b/gi, "Vrindavan"],
  [/\bBankok\b/gi, "Bangkok"], [/\bLampur\b/gi, "Lumpur"], [/\bMaunt\b/gi, "Mount"], [/\bPuskar\b/gi, "Pushkar"], [/\bAjmir\b/gi, "Ajmer"],
  [/\bAirpor\b/gi, "Airport"], [/\bChitiya Tapu\b/gi, "Chidiya Tapu"], [/\bVishakhapatnam\b/gi, "Visakhapatnam"],
  [/\bKanniyakumari\b/gi, "Kanyakumari"], [/\bRajeshthan\b/gi, "Rajasthan"], [/\bSundorbon\b/gi, "Sundarbans"],
  [/\bcancelation\b/gi, "cancellation"], [/\bDelux\b/gi, "Deluxe"], [/\bRestoration\b/g, "Restaurant"],
  [/\bPick(?:up)? Up from\b/gi, "Pick-up from"], [/\bPickup\b/g, "Pick-up"], [/\bTrain Foods?\b/gi, "Food on the train"],
  [/\bcheck out from hotel\b/gi, "check out from the hotel"], [/\bNight stay\b/g, "Overnight stay in"], [/\bNight Stay\b/g, "Overnight stay in"],
  [/\bstay in (at|in)\b/gi, "stay $1"], [/\bPick up (?:&|and) Drop\b/gi, "Pick-up and drop:"],
  [/\bspreed boat\b/gi, "speed boat"], [/\bValcano\b/gi, "Volcano"], [/\b(\d) Start Hotel/gi, "$1 Star Hotel"], [/\b(\d) ?(Breakfast|Lunch|Diner|Dinner)\b/g, "$1 $2"], [/\bDiner\b/g, "Dinner"],
  [/\bentry free\b/gi, "entry fees"], [/\bRoom Ac\b/g, "Room AC"], [/\bNon Ac\b/g, "Non-AC"], [/\bBetab\b/g, "Betaab"], [/\bGondola Ride ticket\b/gi, "Gondola ride ticket"],
  [/\bSaphar Travels Tour Manager\b/g, "The tour manager"], [/ on the fourth day of your Kashmir tour itinerary/gi, ""], [/At night train to kolkata from Jammu tai rail station/gi, "Night train to Kolkata from Jammu Tawi station"], [/\bEnnakulan\b/gi, "Ernakulam"], [/\bAmbala Cant\b/g, "Ambala Cantt"], [/\b(kolkata|howrah|jodhpu)\b(?=[ .,]|$)/g, (m: string) => ({ kolkata: "Kolkata", howrah: "Howrah", jodhpu: "Jodhpur" })[m]!],
  [/\b(Jodhpu)$/g, "Jodhpur"],
  [/Then I will leave for my respective destination/gi, "Tour ends"],
];

export function cleanText(input: string): string {
  let s = input.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  for (const [from, to] of FIXES) s = s.replace(from, to as string);
  return s
    .replace(/\s+([.,;:!?)])/g, "$1")
    .replace(/\(\s+/g, "(")
    .replace(/([a-z])\(/g, "$1 (")
    .replace(/([a-z]{2})\.([A-Z][a-z])/g, "$1. $2")
    .replace(/,(?=[A-Za-z])/g, ", ")
    .replace(/\.{2}(?!\.)/g, ".")
    .trim();
}
