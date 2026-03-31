export interface MacroPercentages {
  protein: number;
  carbs: number;
  fats: number;
}

export function calculateMacroPercentages(
  protein: number,
  carbs: number,
  fats: number,
  targetCalories: number,
): MacroPercentages {
  if (!targetCalories || targetCalories === 0) {
    return { protein: 0, carbs: 0, fats: 0 };
  }

  // Calorías por gramo: Proteína = 4, Carbohidratos = 4, Grasas = 9
  const proteinCalories = (protein || 0) * 4;
  const carbsCalories = (carbs || 0) * 4;
  const fatsCalories = (fats || 0) * 9;

  const proteinPercentage = Math.round((proteinCalories / targetCalories) * 100);
  const carbsPercentage = Math.round((carbsCalories / targetCalories) * 100);
  const fatsPercentage = Math.round((fatsCalories / targetCalories) * 100);

  return {
    protein: proteinPercentage,
    carbs: carbsPercentage,
    fats: fatsPercentage,
  };
}
