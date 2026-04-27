export interface Car {
  id: string;
  make: string;
  model: string;
  variant: string;
  segment: string;
  body_type: string;
  price_lakh: number;
  fuel_type: string;
  transmission: string;
  mileage_kmpl: number;
  engine_cc: number;
  power_bhp: number;
  seats: number;
  ncap_rating: number;
  boot_space_l: number;
  key_features: string[];
  pros: string[];
  cons: string[];
  ideal_for: string[];
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type FuelType = "Petrol" | "Diesel" | "CNG" | "Hybrid" | "Electric";
export type Segment = "Hatchback" | "Sedan" | "SUV" | "MUV";
export type TransmissionPref = "automatic" | "manual" | "any";

export interface Constraints {
  budget_max_lakh: number;
  seats_min: number;
  fuel_type: FuelType[];
  transmission: TransmissionPref;
  segment: Segment[];
  soft_intent: string;
}

export interface ShortlistEntry {
  car_id: string;
  reason: string;
}

export interface Recommendation {
  shortlist: ShortlistEntry[];
  assistant_reply: string;
}

export interface RecommendApiResponse extends Recommendation {
  debug: {
    constraints: Constraints;
    candidate_count: number;
  };
}