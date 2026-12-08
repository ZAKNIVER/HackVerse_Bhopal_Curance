import { getNominatimUserAgent } from "./env";

export const BHOPAL_MICRO_LOCATIONS: Array<{
  name: string;
  area: string;
  keywords: string[];
  coords: [number, number];
}> = [
  {
    name: "MP Nagar Zone 1",
    area: "MP Nagar",
    keywords: ["zone 1", "zone-1", "mp nagar zone 1", "jyoti talkies", "chetan"],
    coords: [77.4337, 23.2345],
  },
  {
    name: "MP Nagar Zone 2",
    area: "MP Nagar",
    keywords: ["zone 2", "zone-2", "mp nagar zone 2", "sargam", "coaching"],
    coords: [77.4352, 23.2301],
  },
  {
    name: "DB City Mall & Board Office",
    area: "MP Nagar",
    keywords: ["db mall", "db city", "board office", "mp nagar", "maharana pratap"],
    coords: [77.4302, 23.2334],
  },
  {
    name: "Chetak Bridge & ISBT",
    area: "MP Nagar / Govindpura",
    keywords: ["chetak", "isbt", "habibganj naka"],
    coords: [77.4418, 23.2349],
  },
  {
    name: "10 Number Market (Arera Colony)",
    area: "Arera Colony",
    keywords: ["10 number", "ten number", "arera", "e-4", "e-5"],
    coords: [77.4316, 23.2163],
  },
  {
    name: "Bittan Market",
    area: "Arera Colony",
    keywords: ["bittan", "e-5", "dussehra maidan"],
    coords: [77.4295, 23.2199],
  },
  {
    name: "Rani Kamalapati (Habibganj)",
    area: "Habibganj",
    keywords: ["habibganj", "kamalapati", "rkmp", "railway"],
    coords: [77.4392, 23.2292],
  },
  {
    name: "Ashoka Garden Main Road",
    area: "Ashoka Garden",
    keywords: ["ashoka garden", "ashoka", "80 feet"],
    coords: [77.4375, 23.2582],
  },
  {
    name: "Kolar Road & Chunabhatti",
    area: "Kolar",
    keywords: ["kolar", "chunabhatti", "sarvadharam"],
    coords: [77.4192, 23.2087],
  },
  {
    name: "Shahpura & Kaliyasot",
    area: "Shahpura",
    keywords: ["shahpura", "aura mall", "trilanga"],
    coords: [77.4228, 23.1991],
  },
  {
    name: "New Market (TT Nagar)",
    area: "TT Nagar",
    keywords: ["new market", "tt nagar", "roshanpura"],
    coords: [77.4009, 23.2359],
  },
  {
    name: "BHEL & Piplani",
    area: "BHEL",
    keywords: ["bhel", "govindpura", "piplani", "ayodhya"],
    coords: [77.4561, 23.2496],
  },
  {
    name: "Old Bhopal (Peer Gate / Chowk)",
    area: "Old City",
    keywords: ["old bhopal", "chowk", "peer gate", "hamidia"],
    coords: [77.4024, 23.2599],
  },
  {
    name: "JNCT / Karond / Berasia Rd",
    area: "North Bhopal",
    keywords: ["jnct", "berasia", "karond"],
    coords: [77.4052, 23.3075],
  },
];

export async function geocodeLocation(locationText: string): Promise<[number, number]> {
  const lower = locationText.toLowerCase();
  for (const spot of BHOPAL_MICRO_LOCATIONS) {
    if (spot.keywords.some((kw) => lower.includes(kw))) {
      return [spot.coords[0] + 0.0005, spot.coords[1] - 0.0004];
    }
  }

  try {
    const query = encodeURIComponent(
      lower.includes("bhopal") ? locationText : `${locationText}, Bhopal, India`
    );
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${query}`,
      {
        headers: { "User-Agent": getNominatimUserAgent() },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as Array<{ lon: string; lat: string }>;
      if (data.length > 0) {
        return [parseFloat(data[0].lon), parseFloat(data[0].lat)];
      }
    }
  } catch {
    // Fallback below
  }

  return [77.4326, 23.2335]; // MP Nagar / Central Bhopal fallback
}
