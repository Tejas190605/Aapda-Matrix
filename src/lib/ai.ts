import { SOS } from "./store";

const CRITICAL_KEYWORDS = ["bleeding", "severe", "life", "unconscious", "stroke", "dying", "earthquake", "tremor", "collapse", "cyclone", "chemical"];
const HIGH_KEYWORDS = ["trapped", "water", "drowning", "stuck", "flood", "fire", "rising", "landslide", "evacuat", "stranded", "missing"];
const MODERATE_KEYWORDS = ["pain", "hurt", "medicine", "supplies", "medical", "injury", "outage", "shelter", "storm", "blocking", "heatwave"];
const LOW_KEYWORDS = ["food", "hungry", "thirsty", "starving", "ration", "waterlogging", "pump"];

export const analyzeSOS = (text: string): { priority: SOS["priority"]; category: string } => {
  const lowerText = text.toLowerCase();

  let category = "General Assistance";
  if (lowerText.includes("flood") || lowerText.includes("waterlogging") || lowerText.includes("river") || lowerText.includes("rising")) {
    category = "Flooding";
  } else if (lowerText.includes("fire") || lowerText.includes("smoke") || lowerText.includes("ignition")) {
    category = "Fire";
  } else if (lowerText.includes("landslide") || lowerText.includes("boulder")) {
    category = "Landslide";
  } else if (lowerText.includes("earthquake") || lowerText.includes("tremor")) {
    category = "Earthquake";
  } else if (lowerText.includes("cyclone") || lowerText.includes("storm") || lowerText.includes("gust")) {
    category = "Cyclone / Storm";
  } else if (lowerText.includes("bleeding") || lowerText.includes("trauma") || lowerText.includes("medical")) {
    category = "Medical";
  } else if (lowerText.includes("outage") || lowerText.includes("power") || lowerText.includes("cellular")) {
    category = "Utility / Comms";
  } else if (lowerText.includes("shelter") || lowerText.includes("evacuat")) {
    category = "Shelter / Evacuation";
  } else if (lowerText.includes("food") || lowerText.includes("ration") || lowerText.includes("potable")) {
    category = "Supply";
  }

  if (CRITICAL_KEYWORDS.some((k) => lowerText.includes(k))) {
    return { priority: "Critical", category: category === "General Assistance" ? "Major Injury" : category };
  }
  if (HIGH_KEYWORDS.some((k) => lowerText.includes(k))) {
    return { priority: "High", category: category === "General Assistance" ? "Trapped/Rising Water" : category };
  }
  if (MODERATE_KEYWORDS.some((k) => lowerText.includes(k))) {
    return { priority: "Moderate", category: category === "General Assistance" ? "Medical Supplies Need" : category };
  }
  if (LOW_KEYWORDS.some((k) => lowerText.includes(k))) {
    return { priority: "Low", category: category === "General Assistance" ? "Food/Water Depletion" : category };
  }

  return { priority: "Low", category };
};
