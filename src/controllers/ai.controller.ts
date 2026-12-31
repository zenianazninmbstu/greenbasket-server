
import { Request, Response } from "express";
import { getGemini } from "../config/gemini";
import Product from "../models/product.model";

let catalogueCache: any[] | null = null;
let catalogueCacheTime = 0;

const CACHE_DURATION = 30 * 1000;
const AI_TIMEOUT = 55000;

const getProductCatalogue = async () => {
  const now = Date.now();

  if (
    catalogueCache &&
    now - catalogueCacheTime < CACHE_DURATION
  ) {
    return catalogueCache;
  }

  const products = await Product.find({
    isActive: true,
    stock: { $gt: 0 },
  })
    .select("name description category price stock unit store")
    .populate("store", "name storeName")
    .lean();

  const catalogue = products.map((product: any) => ({
    name: product.name,
    description: product.description || "",
    category: product.category,
    price: Number(product.price),
    priceText: `৳${Number(product.price).toLocaleString("en-BD")}`,
    unit: product.unit,
    stock: product.stock,
    store:
      product.store?.storeName ||
      product.store?.name ||
      "GreenBasket Store",
  }));

  catalogueCache = catalogue;
  catalogueCacheTime = now;

  return catalogue;
};

export const chatWithAssistant = async (
  req: Request,
  res: Response
) => {
  try {
    const { message } = req.body;

    if (
      !message ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a grocery-related question.",
      });
    }

    if (message.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Message must be within 5000 characters.",
      });
    }

    const catalogue = await getProductCatalogue();

    const isDetailedQuestion =
      message.length > 180 ||
      /\b(weekly|monthly|recipe|meal plan|shopping list|family|budget|detailed|ingredients)\b/i.test(
        message
      );

    const prompt = `
You are GreenBasket AI, a grocery shopping assistant for Bangladesh.

HELP CUSTOMERS WITH:
- Grocery questions and recommendations.
- Weekly shopping lists and budgets.
- Recipes and meal-based grocery suggestions.
- Product alternatives.
- Product quantities, units and food storage.

STRICT CATALOGUE RULES:
- Recommend products ONLY from the catalogue below.
- Never invent product names, prices, units or stores.
- Use only the exact product names provided.
- Only recommend products listed in the catalogue.
- All listed products are currently in stock.
- If a requested item is missing, suggest similar available catalogue products.
- If no suitable alternative exists, say so honestly.
- Never claim an order or purchase was completed.

PRICE RULES:
- Currency is Bangladeshi Taka (৳) only.
- Never use Indian Rupees (₹).
- Use exact catalogue prices and units.
- Never invent or estimate catalogue prices.
- Calculate subtotals and totals carefully.
- If quantities exceed available stock, explain the limitation.

ANSWER RULES:
- Answer the customer's actual question.
- Keep simple answers concise.
- Give detailed answers for meal plans and shopping lists.
- Use headings and bullet points when useful.
- Include quantities and estimated totals when possible.
- Explain when a budget cannot cover all requested items.
- Never pretend unavailable information is known.

CATALOGUE:
${JSON.stringify(catalogue)}

CUSTOMER QUESTION:
${message.trim()}
`;

    const gemini = await getGemini();

    const response = await Promise.race([
      gemini.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          temperature: 0.3,
          maxOutputTokens: isDetailedQuestion ? 4096 : 1200,
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Gemini request timeout")),
          AI_TIMEOUT
        )
      ),
    ]);

    const finishReason =
      response.candidates?.[0]?.finishReason;

    let answer = response.text?.trim();

    console.log("Gemini Finish Reason:", finishReason);
    console.log("Gemini Answer Length:", answer?.length);
    console.log("Gemini Usage:", response.usageMetadata);

    if (!answer) {
      return res.status(502).json({
        success: false,
        message: "No AI response generated. Please try again.",
      });
    }

    answer = answer.replace(/₹/g, "৳");

    return res.status(200).json({
      success: true,
      answer,
      finishReason,
      truncated: finishReason === "MAX_TOKENS",
    });
  } catch (error) {
    const apiError = error as {
      status?: number;
      statusCode?: number;
      message?: string;
    };

    const errorStatus =
      apiError.status || apiError.statusCode;

    console.error("Gemini Assistant Error:", apiError.message || error);
    console.error("Gemini Error Status:", errorStatus);
    console.error("FULL GEMINI ERROR:", JSON.stringify(error, Object.getOwnPropertyNames(error)));

    if (errorStatus === 429) {
      return res.status(429).json({
        success: false,
        message: "AI usage limit reached. Please try again later.",
      });
    }

    if (apiError.message === "Gemini request timeout") {
      return res.status(504).json({
        success: false,
        message: "AI response timed out. Please try again.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "AI assistant is temporarily unavailable. Please try again.",
    });
  }
};
