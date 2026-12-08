export interface SampleCase {
  id: string;
  label: string;
  badge: string;
  citizenName: string;
  description: string;
  whatsappText: string;
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: "wire-water",
    label: "Snapped Street Wire + Waterlogging",
    badge: "P0 Electricity",
    citizenName: "Aarav Verma",
    description:
      "Urgent! An overhead 11kV street wire just snapped near Ashoka Garden Main Road and is sparking right above a flooded waterlogged puddle outside the medical store.",
    whatsappText:
      "URGENT! Overhead wire snapped and sparking over waterlogged road at Ashoka Garden Main Road, Bhopal. Please help!",
  },
  {
    id: "garbage-dump",
    label: "Overflowing Colony Garbage Dump",
    badge: "P1 Sanitation",
    citizenName: "Meera Joshi",
    description:
      "The municipal garbage vat near MP Nagar Zone 2 corner has been overflowing onto the main road since morning, blocking traffic and spreading foul smell.",
    whatsappText:
      "Overflowing garbage dump blocking MP Nagar Zone 2 road near coaching center. Urgent cleanup needed.",
  },
  {
    id: "road-flood",
    label: "Choked Storm Drain & Road Flood",
    badge: "P0 PWD",
    citizenName: "Rohit Sahu",
    description:
      "Main storm drain near New Market TT Nagar Square is completely choked—knee-deep waterlogging is submerging parked bikes and hiding an open culvert.",
    whatsappText:
      "Heavy waterlogging and choked drain at New Market TT Nagar Square, Bhopal. Bikes getting stuck!",
  },
];
