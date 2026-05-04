/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Ingredient {
  name: string;
  quantity_estimate: string;
  condition: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface AssumedStaple {
  name: string;
  reason: string;
}

export interface CookOption {
  dish_name: string;
  why_it_matches_available_ingredients: string;
  ingredients_used: string[];
  missing_ingredients: string[];
  estimated_prep_time_minutes: number;
  estimated_cook_time_minutes: number;
  estimated_total_time_minutes: number;
  estimated_incremental_cost_myr: number;
  difficulty: 'easy' | 'medium' | 'hard';
  cleanup_effort_score: number; // v4.0 metric (1-10)
  waste_reduction_score: number;
  kampung_factor: number;
  short_reasoning: string;
}

export interface OrderOption {
  comparable_dish_name: string;
  sample_vendor_style_description: string;
  estimated_food_price_myr: number;
  estimated_delivery_fee_myr: number;
  estimated_platform_fee_myr: number;
  estimated_total_cost_myr: number;
  estimated_delivery_time_minutes: number;
  kampung_factor: number;
  convenience_score: number;
  short_reasoning: string;
}

export interface ScoreboardEntry {
  dish_name: string;
  total_time_minutes: number;
  total_cost_myr: number;
  kampung_factor: number;
}

export interface SupplyRunOption {
  store_name: string;
  distance_km: number;
  estimated_travel_time_minutes: number;
  suggested_items_to_buy: string[];
  estimated_basket_cost_myr: number;
  expected_price_variance_level: 'low' | 'medium' | 'high';
  short_reasoning: string;
}

export interface Assessment {
  location: {
    user_area: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
    assumption_level: 'low' | 'medium' | 'high';
  };
  image_assessment: {
    scene_summary: string;
    confidence: 'high' | 'medium' | 'low';
    notes: string[];
  };
  identified_ingredients: {
    proteins: Ingredient[];
    vegetables: Ingredient[];
    carbs: Ingredient[];
    sauces_condiments: Ingredient[];
    aromatics: Ingredient[];
    leftovers: Ingredient[];
    uncertain_items: Ingredient[];
  };
  assumed_staples: AssumedStaple[];
  cook_options: CookOption[];
  order_options: OrderOption[];
  supply_run_options: SupplyRunOption[];
  scoreboard: {
    best_cook_option: ScoreboardEntry;
    best_order_option: ScoreboardEntry;
    best_supply_run_option?: ScoreboardEntry;
    winner: 'COOK' | 'ORDER' | 'SUPPLY_RUN';
    winner_reason: string;
  };
  final_verdict: {
    headline: string;
    plain_english_summary: string;
    malaysian_style_signoff: string;
  };
  v4_intelligence?: {
    laziness_index: number; // 1-10
    weather_severity: number; // 1-10
    hujung_bulan_status: boolean;
    mak_proud_score: number; // 1-100
  };
}
