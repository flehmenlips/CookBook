// Utility functions for scaling recipe ingredients

export interface ScaleMultiplier {
  label: string;
  value: number;
  type: 'multiply' | 'divide';
}

export const scaleMultipliers: ScaleMultiplier[] = [
  { label: '¼×', value: 0.25, type: 'divide' },
  { label: '⅓×', value: 1/3, type: 'divide' },
  { label: '½×', value: 0.5, type: 'divide' },
  { label: '1×', value: 1, type: 'multiply' },
  { label: '2×', value: 2, type: 'multiply' },
  { label: '3×', value: 3, type: 'multiply' },
  { label: '4×', value: 4, type: 'multiply' },
];

// Parse ingredient string to extract quantity, unit, and name
interface ParsedIngredient {
  original: string;
  quantity: number | null;
  unit: string;
  name: string;
  fractionStr: string | null;
}

// Common fractions mapping
const fractionMap: Record<string, number> = {
  '½': 0.5,
  '⅓': 1/3,
  '⅔': 2/3,
  '¼': 0.25,
  '¾': 0.75,
  '⅕': 0.2,
  '⅖': 0.4,
  '⅗': 0.6,
  '⅘': 0.8,
  '⅙': 1/6,
  '⅚': 5/6,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
  '1/2': 0.5,
  '1/3': 1/3,
  '2/3': 2/3,
  '1/4': 0.25,
  '3/4': 0.75,
  '1/5': 0.2,
  '2/5': 0.4,
  '3/5': 0.6,
  '4/5': 0.8,
  '1/6': 1/6,
  '5/6': 5/6,
  '1/8': 0.125,
  '3/8': 0.375,
  '5/8': 0.625,
  '7/8': 0.875,
};

// Convert decimal to nice fraction string
function decimalToFraction(decimal: number): string {
  if (decimal === 0) return '0';

  const tolerance = 0.01;

  // Check common fractions first
  const commonFractions: [number, string][] = [
    [0.125, '⅛'],
    [0.25, '¼'],
    [0.333, '⅓'],
    [0.375, '⅜'],
    [0.5, '½'],
    [0.625, '⅝'],
    [0.666, '⅔'],
    [0.75, '¾'],
    [0.875, '⅞'],
  ];

  const whole = Math.floor(decimal);
  const frac = decimal - whole;

  if (frac < tolerance) {
    return whole.toString();
  }

  for (const [value, symbol] of commonFractions) {
    if (Math.abs(frac - value) < tolerance) {
      return whole > 0 ? `${whole} ${symbol}` : symbol;
    }
  }

  // If no nice fraction, round to 1 decimal place
  const rounded = Math.round(decimal * 10) / 10;
  if (rounded === Math.floor(rounded)) {
    return rounded.toString();
  }
  return rounded.toFixed(1);
}

export function parseIngredient(ingredient: string): ParsedIngredient {
  const original = ingredient;
  let remaining = ingredient.trim();
  let quantity: number | null = null;
  let fractionStr: string | null = null;

  // Try to match a number at the start (including mixed numbers like "1 1/2")
  // Pattern: optional whole number, optional space, optional fraction
  const numberPattern = /^(\d+)?\s*([\u00BC-\u00BE\u2150-\u215E]|(\d+\/\d+))?\s*/;
  const match = remaining.match(numberPattern);

  if (match && (match[1] || match[2])) {
    let total = 0;

    if (match[1]) {
      total += parseFloat(match[1]);
    }

    if (match[2]) {
      const fracValue = fractionMap[match[2]];
      if (fracValue !== undefined) {
        total += fracValue;
      } else if (match[3]) {
        // Parse fraction like "1/2"
        const [num, den] = match[3].split('/').map(Number);
        if (den && den !== 0) {
          total += num / den;
        }
      }
    }

    if (total > 0) {
      quantity = total;
      fractionStr = match[0].trim();
      remaining = remaining.slice(match[0].length);
    }
  }

  // Also check for decimal numbers
  if (quantity === null) {
    const decimalMatch = remaining.match(/^(\d+\.?\d*)\s*/);
    if (decimalMatch) {
      quantity = parseFloat(decimalMatch[1]);
      fractionStr = decimalMatch[1];
      remaining = remaining.slice(decimalMatch[0].length);
    }
  }

  // Common units
  const unitPattern = /^(cups?|tbsps?|tablespoons?|tsps?|teaspoons?|oz|ounces?|lbs?|pounds?|g|grams?|kg|kilograms?|ml|milliliters?|l|liters?|pinch|dash|cloves?|heads?|bunch|bunches|slices?|pieces?|cans?|packages?|bags?)\b\.?\s*/i;
  const unitMatch = remaining.match(unitPattern);

  let unit = '';
  if (unitMatch) {
    unit = unitMatch[1];
    remaining = remaining.slice(unitMatch[0].length);
  }

  return {
    original,
    quantity,
    unit,
    name: remaining.trim(),
    fractionStr,
  };
}

export function scaleIngredient(ingredient: string, multiplier: number): string {
  const parsed = parseIngredient(ingredient);

  if (parsed.quantity === null) {
    // No quantity found, return original
    return ingredient;
  }

  const scaledQuantity = parsed.quantity * multiplier;
  const formattedQuantity = decimalToFraction(scaledQuantity);

  // Rebuild the ingredient string
  const parts = [formattedQuantity];
  if (parsed.unit) {
    parts.push(parsed.unit);
  }
  if (parsed.name) {
    parts.push(parsed.name);
  }

  return parts.join(' ');
}

export function scaleIngredients(ingredients: string[], multiplier: number): string[] {
  return ingredients.map(ing => scaleIngredient(ing, multiplier));
}

export function scaleServings(originalServings: number, multiplier: number): number {
  return Math.round(originalServings * multiplier);
}

// Calculate multiplier needed to achieve target quantity of a specific ingredient
export function calculateMultiplierFromIngredient(
  ingredient: string,
  targetQuantity: number
): number | null {
  const parsed = parseIngredient(ingredient);

  if (parsed.quantity === null || parsed.quantity === 0) {
    return null;
  }

  return targetQuantity / parsed.quantity;
}
