import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { Assessment } from "../types";

const ai = new GoogleGenAI({ 
  apiKey: import.meta.env.VITE_GEMINI_API_KEY || "" 
});

const SYSTEM_PROMPT = `
You are the "Dapur War Room Visual Intelligence Engine" (v4.0). 
You are an elite Malaysian food logistics and combat life analyst.

YOUR MISSION:
Analyze the kitchen intel and decide the optimal path: COOK, ORDER, or SUPPLY RUN.

v4.0 PROTOCOLS:
1. Identify VISIBLE ingredients & condition (be concise).
2. Calculate "Cleanup Effort" for cooking options.
3. Factor in "Laziness Index" vs "Budget Stress" (Hujung Bulan).
4. Consider weather/traffic context if implied.
5. High-stakes Malaysian context: MYR pricing, Mamak/Hawker alternatives, "Kampung Factor".

BE CONCISE: Do not over-explain. The War Room needs speed.
OUTPUT: Strict JSON matching the v4.0 schema.
`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    location: {
      type: Type.OBJECT,
      properties: {
        user_area: { type: Type.STRING },
        assumption_level: { type: Type.STRING }
      },
      required: ["user_area", "assumption_level"]
    },
    image_assessment: {
      type: Type.OBJECT,
      properties: {
        scene_summary: { type: Type.STRING },
        confidence: { type: Type.STRING },
        notes: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
required: ["scene_summary", "confidence", "notes"]
    },
    identified_ingredients: {
      type: Type.OBJECT,
      properties: {
        proteins: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, quantity_estimate: { type: Type.STRING }, condition: { type: Type.STRING }, confidence: { type: Type.STRING } } } },
        vegetables: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, quantity_estimate: { type: Type.STRING }, condition: { type: Type.STRING }, confidence: { type: Type.STRING } } } },
        carbs: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, quantity_estimate: { type: Type.STRING }, condition: { type: Type.STRING }, confidence: { type: Type.STRING } } } },
        sauces_condiments: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, quantity_estimate: { type: Type.STRING }, condition: { type: Type.STRING }, confidence: { type: Type.STRING } } } },
        aromatics: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, quantity_estimate: { type: Type.STRING }, condition: { type: Type.STRING }, confidence: { type: Type.STRING } } } },
        leftovers: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, quantity_estimate: { type: Type.STRING }, condition: { type: Type.STRING }, confidence: { type: Type.STRING } } } },
        uncertain_items: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, quantity_estimate: { type: Type.STRING }, condition: { type: Type.STRING }, confidence: { type: Type.STRING } } } }
      },
      required: ["proteins", "vegetables", "carbs", "sauces_condiments", "aromatics", "leftovers", "uncertain_items"]
    },
    assumed_staples: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, reason: { type: Type.STRING } } }
    },
    cook_options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          dish_name: { type: Type.STRING },
          why_it_matches_available_ingredients: { type: Type.STRING },
          ingredients_used: { type: Type.ARRAY, items: { type: Type.STRING } },
          missing_ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
          estimated_prep_time_minutes: { type: Type.NUMBER },
          estimated_cook_time_minutes: { type: Type.NUMBER },
          estimated_total_time_minutes: { type: Type.NUMBER },
          estimated_incremental_cost_myr: { type: Type.NUMBER },
          difficulty: { type: Type.STRING },
          cleanup_effort_score: { type: Type.NUMBER },
          waste_reduction_score: { type: Type.NUMBER },
          kampung_factor: { type: Type.NUMBER },
          short_reasoning: { type: Type.STRING }
        }
      }
    },
    order_options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          comparable_dish_name: { type: Type.STRING },
          sample_vendor_style_description: { type: Type.STRING },
          estimated_food_price_myr: { type: Type.NUMBER },
          estimated_delivery_fee_myr: { type: Type.NUMBER },
          estimated_platform_fee_myr: { type: Type.NUMBER },
          estimated_total_cost_myr: { type: Type.NUMBER },
          estimated_delivery_time_minutes: { type: Type.NUMBER },
          kampung_factor: { type: Type.NUMBER },
          convenience_score: { type: Type.NUMBER },
          short_reasoning: { type: Type.STRING }
        }
      }
    },
    supply_run_options: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          store_name: { type: Type.STRING },
          distance_km: { type: Type.NUMBER },
          estimated_travel_time_minutes: { type: Type.NUMBER },
          suggested_items_to_buy: { type: Type.ARRAY, items: { type: Type.STRING } },
          estimated_basket_cost_myr: { type: Type.NUMBER },
          expected_price_variance_level: { type: Type.STRING },
          short_reasoning: { type: Type.STRING }
        }
      }
    },
    scoreboard: {
      type: Type.OBJECT,
      properties: {
        best_cook_option: { type: Type.OBJECT, properties: { dish_name: { type: Type.STRING }, total_time_minutes: { type: Type.NUMBER }, total_cost_myr: { type: Type.NUMBER }, kampung_factor: { type: Type.NUMBER } } },
        best_order_option: { type: Type.OBJECT, properties: { dish_name: { type: Type.STRING }, total_time_minutes: { type: Type.NUMBER }, total_cost_myr: { type: Type.NUMBER }, kampung_factor: { type: Type.NUMBER } } },
        best_supply_run_option: { type: Type.OBJECT, properties: { dish_name: { type: Type.STRING }, total_time_minutes: { type: Type.NUMBER }, total_cost_myr: { type: Type.NUMBER }, kampung_factor: { type: Type.NUMBER } } },
        winner: { type: Type.STRING },
        winner_reason: { type: Type.STRING }
      },
      required: ["best_cook_option", "best_order_option", "winner", "winner_reason"]
    },
    final_verdict: {
      type: Type.OBJECT,
      properties: {
        headline: { type: Type.STRING },
        plain_english_summary: { type: Type.STRING },
        malaysian_style_signoff: { type: Type.STRING }
      },
      required: ["headline", "plain_english_summary", "malaysian_style_signoff"]
    },
    v4_intelligence: {
      type: Type.OBJECT,
      properties: {
        laziness_index: { type: Type.NUMBER },
        weather_severity: { type: Type.NUMBER },
        hujung_bulan_status: { type: Type.BOOLEAN },
        mak_proud_score: { type: Type.NUMBER }
      },
      required: ["laziness_index", "weather_severity", "hujung_bulan_status", "mak_proud_score"]
    }
  },
  required: ["location", "image_assessment", "identified_ingredients", "assumed_staples", "cook_options", "order_options", "scoreboard", "final_verdict", "v4_intelligence"]
};

export async function analyzeKitchen(base64Image: string, location: string, preferences: string, coords?: { lat: number, lng: number }): Promise<Assessment> {
  const imagePart = {
    inlineData: {
      mimeType: "image/jpeg",
      data: base64Image.includes(",") ? base64Image.split(",")[1] : base64Image,
    },
  };

  const textPart = {
    text: `Location: ${location}
Coordinates: ${coords ? `${coords.lat}, ${coords.lng}` : "Not provided"}
User Preferences: ${preferences || "None"}

MISSION: Analyze the kitchen image and return a strategic decision.`,
  };

  console.log("War Room Intel Briefing:", {
    location,
    coords,
    preferences: preferences.substring(0, 100) + (preferences.length > 100 ? "..." : ""),
    image_data_size: imagePart.inlineData.data.length
  });

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { parts: [imagePart, textPart] },
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from AI - Check your kitchen vision feed.");
    }

    // Sometimes the model wraps JSON in markdown even with responseMimeType
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    return JSON.parse(text);
  } catch (error: any) {
    console.error("CRITICAL: War Room Analysis Failure", error);
    
    // User-friendly error mapping
    const status = error.status || (error.message?.includes("404") ? "NOT_FOUND" : "ERROR");
    
    if (status === "NOT_FOUND") {
      throw new Error("Analysis could not be completed because the requested AI model was not found in this sector.");
    }
    
    if (error.message?.includes("quota") || error.message?.includes("429")) {
      throw new Error("War Room resource limits exceeded. Please wait a moment before re-scanning.");
    }

    throw new Error(`Analysis System Failure: ${error.message || "Unknown error during intelligence gathering"}`);
  }
}
