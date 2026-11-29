// Shapes shared by the local store and (in phase 2) the Supabase store.
// They mirror the tables in supabase/migrations.

export type CardType = "raw" | "slab";
export const CONDITIONS = ["NM", "LP", "MP", "HP", "DMG"] as const;
export type Condition = (typeof CONDITIONS)[number];
export const GRADING_COMPANIES = ["PSA", "BGS", "CGC", "SGC"] as const;
export type GradingCompany = (typeof GRADING_COMPANIES)[number];

export interface Folder {
  id: string;
  name: string;
  description: string | null;
  /**
   * Where the folder sits in the folder list, set when folders are
   * reordered: lower comes first. Folders without one come after, by name.
   * Missing in data saved before this field existed.
   */
  sort_order?: number | null;
  created_at: string;
  updated_at: string;
}

export interface Card {
  id: string;
  folder_id: string;
  type: CardType;
  name: string;
  card_number: string;
  game: string;
  language: string;
  condition: Condition | null;
  grading_company: GradingCompany | null;
  grade: number | null;
  cert_number: string | null;
  /**
   * Where the card sits in its folder's list, set when the cards are
   * reordered: lower comes first. Cards without one (made before reordering
   * existed, added since, or moved in from another folder) come after the
   * ordered ones, by name. Missing in data saved before this field existed.
   */
  sort_order?: number | null;
  /**
   * Free-form labels, like "Vintage" or "For trade" (see src/lib/tags.ts).
   * Missing in data saved before tags existed, which means none.
   */
  tags?: string[];
  created_at: string;
  updated_at: string;
}

export interface Purchase {
  id: string;
  card_id: string;
  buy_date: string; // YYYY-MM-DD
  buy_price: number; // market value per card, USD
  buy_percentage: number; // percent of market paid
  quantity: number;
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: string;
  card_id: string;
  sell_date: string; // YYYY-MM-DD
  sell_price: number; // market value per card, USD
  sell_percentage: number; // percent of market received
  sell_quantity: number; // 0 = listed at this price, not sold yet
  created_at: string;
  updated_at: string;
}

export interface CardSummary extends Card {
  copies_bought: number;
  copies_sold: number;
  quantity_owned: number;
  total_cost: number;
  average_cost: number;
  total_received: number;
  realized_profit: number;
  /** Price per card received at the newest listing (sell with 0 sold), or null. */
  asking_price: number | null;
}

export type NewFolder = { name: string; description?: string | null };

export type NewCard =
  | {
      type: "raw";
      folder_id: string;
      name: string;
      card_number: string;
      condition: Condition;
      tags?: string[];
    }
  | {
      type: "slab";
      folder_id: string;
      name: string;
      card_number: string;
      grading_company: GradingCompany;
      grade: number;
      cert_number: string;
      tags?: string[];
    };

export type NewPurchase = Pick<
  Purchase,
  "card_id" | "buy_date" | "buy_price" | "buy_percentage" | "quantity"
>;
export type NewSale = Pick<
  Sale,
  "card_id" | "sell_date" | "sell_price" | "sell_percentage" | "sell_quantity"
>;
