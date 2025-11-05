interface Formula {
  name: string;
  calculate: (weight: number, reps: number) => number;
  rValue: number;
  validRepRange: { min: number; max: number };
}

const formulas: Formula[] = [
  {
    name: "Epley",
    calculate: (w, r) => w * (1 + 0.0333 * r),
    rValue: 0.85,
    validRepRange: { min: 1, max: 10 },
  },
  {
    name: "Brzycki",
    calculate: (w, r) => w / (1.0278 - 0.0278 * r),
    rValue: 0.898,
    validRepRange: { min: 1, max: 10 },
  },
  {
    name: "Lander",
    calculate: (w, r) => w / (1.013 - 0.0267123 * r),
    rValue: 0.898,
    validRepRange: { min: 1, max: 10 },
  },
  {
    name: "Lombardi",
    calculate: (w, r) => Math.pow(r, 0.1) * w,
    rValue: 0.675,
    validRepRange: { min: 11, max: 20 },
  },
  {
    name: "Wathen",
    calculate: (w, r) => (100 * w) / (48.8 + 53.8 * Math.exp(-0.075 * r)),
    rValue: 0.917,
    validRepRange: { min: 1, max: 20 },
  },
];

export interface OneRepMaxPrediction {
  predicted1RM: number;
  formulaWeights: Record<string, { value: number; weight: number }>;
}

export function calculateOneRepMax(
  weight: number,
  reps: number
): OneRepMaxPrediction {
  // Filter formulas valid for this rep range
  const validFormulas = formulas.filter(
    (f) => reps >= f.validRepRange.min && reps <= f.validRepRange.max
  );

  if (validFormulas.length === 0) {
    throw new Error(`No valid formulas for ${reps} reps`);
  }

  // Calculate 1RM for each valid formula
  const results = validFormulas.map((f) => ({
    name: f.name,
    value: f.calculate(weight, reps),
    rValue: f.rValue,
  }));

  // Calculate total r-value for weighting
  const totalR = results.reduce((sum, r) => sum + r.rValue, 0);

  // Calculate weighted average
  const weightedSum = results.reduce(
    (sum, r) => sum + r.value * (r.rValue / totalR),
    0
  );

  // Build formula weights object
  const formulaWeights: Record<string, { value: number; weight: number }> = {};
  results.forEach((r) => {
    formulaWeights[r.name] = {
      value: Math.round(r.value * 10) / 10,
      weight: Math.round((r.rValue / totalR) * 1000) / 1000,
    };
  });

  return {
    predicted1RM: Math.round(weightedSum * 10) / 10,
    formulaWeights,
  };
}

export interface ExercisePrediction {
  exerciseName: string;
  predictions: OneRepMaxPrediction[];
}

export function calculateSessionPredictions(
  logs: Array<{ exercise_name: string; weight: number; reps: number }>
): ExercisePrediction[] {
  // Group by exercise name
  const exerciseGroups = logs.reduce((acc, log) => {
    if (!acc[log.exercise_name]) {
      acc[log.exercise_name] = [];
    }
    acc[log.exercise_name].push(log);
    return acc;
  }, {} as Record<string, typeof logs>);

  // Calculate predictions for each exercise
  return Object.entries(exerciseGroups).map(([exerciseName, exerciseLogs]) => {
    const predictions = exerciseLogs
      .map((log) => {
        try {
          return calculateOneRepMax(log.weight, log.reps);
        } catch {
          return null;
        }
      })
      .filter((p): p is OneRepMaxPrediction => p !== null);

    return {
      exerciseName,
      predictions,
    };
  });
}
