
const TREE_COUNT = 100;
const SAMPLE_SIZE = 256;
const MIN_RECORDS = 10;
const ANOMALY_THRESHOLD = 0.65;

function averagePathLength(n) {
  if (n <= 1) return 0;

  return (
    2 * (Math.log(n - 1) + 0.5772156649) -
    (2 * (n - 1)) / n
  );
}

function shuffle(array) {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function prepareFeatures(expenses, categories) {
  return expenses.map((expense) => {
    const amount = Math.log1p(Math.max(0, Number(expense.amount) || 0));

    const parsedDate = new Date(expense.date);
    const validDate = !Number.isNaN(parsedDate.getTime());

    const day = validDate ? parsedDate.getDay() : 0;
    const month = validDate ? parsedDate.getMonth() + 1 : 1;

    const categoryFeatures = categories.map(
      (category) =>
        category === (expense.category || "Other") ? 1 : 0
    );

    return [
      amount,
      day / 6,
      month / 12,
      ...categoryFeatures,
    ];
  });
}

function buildTree(data, height, maxHeight) {
  if (height >= maxHeight || data.length <= 1) {
    return { size: data.length };
  }

  const featureCount = data[0].length;
  const feature = Math.floor(Math.random() * featureCount);

  const values = data.map((row) => row[feature]);
  const min = Math.min(...values);
  const max = Math.max(...values);

  if (min === max) {
    return { size: data.length };
  }

  const splitValue = min + Math.random() * (max - min);

  const leftData = data.filter(
    (row) => row[feature] < splitValue
  );

  const rightData = data.filter(
    (row) => row[feature] >= splitValue
  );

  if (!leftData.length || !rightData.length) {
    return { size: data.length };
  }

  return {
    feature,
    splitValue,
    left: buildTree(leftData, height + 1, maxHeight),
    right: buildTree(rightData, height + 1, maxHeight),
  };
}

function pathLength(point, node, height = 0) {
  if (node.size !== undefined) {
    return height + averagePathLength(node.size);
  }

  if (
    node.feature === undefined ||
    !node.left ||
    !node.right
  ) {
    return height;
  }

  if (point[node.feature] < node.splitValue) {
    return pathLength(point, node.left, height + 1);
  }

  return pathLength(point, node.right, height + 1);
}

function trainAndScore(history, candidate) {
  const combined = [...history, candidate];

  const categories = [
    ...new Set(combined.map((e) => e.category || "Other")),
  ];

  const features = prepareFeatures(combined, categories);

  const historyFeatures = features.slice(0, history.length);
  const candidateFeatures = features[history.length];

  const sampleSize = Math.min(historyFeatures.length, SAMPLE_SIZE);
  const maxHeight = Math.ceil(Math.log2(sampleSize));

  const trees = [];

  for (let i = 0; i < TREE_COUNT; i++) {
    const sample = shuffle(historyFeatures).slice(0, sampleSize);
    trees.push(buildTree(sample, 0, maxHeight));
  }

  let totalPath = 0;

  for (const tree of trees) {
    totalPath += pathLength(candidateFeatures, tree);
  }

  const averagePath = totalPath / TREE_COUNT;
  const normalizer = averagePathLength(sampleSize);

  if (normalizer === 0) return 0;

  return Math.pow(2, -averagePath / normalizer);
}

function getReasons(candidate, history) {
  const reasons = [];

  const amounts = history.map((e) => Number(e.amount) || 0);

  const average =
    amounts.reduce((sum, value) => sum + value, 0) /
    amounts.length;

  if (candidate.amount > average * 2) {
    reasons.push(
      "Expense amount is significantly higher than the historical average."
    );
  }

  const categoryCount = history.filter(
    (e) => (e.category || "Other") === (candidate.category || "Other")
  ).length;

  if (categoryCount === 0) {
    reasons.push("This expense category has not appeared in the historical records.");
  }

  if (reasons.length === 0) {
    reasons.push("Spending pattern differs from historical expenses.");
  }

  return reasons;
}

export function analyzeAgainstHistory(candidate, history) {
  if (history.length < MIN_RECORDS) {
    return {
      score: 0,
      status: "insufficient_data",
      reasons: [
        `At least ${MIN_RECORDS} historical expenses are required for this model.`,
      ],
    };
  }

  const score = trainAndScore(history, candidate);
  const flagged = score >= ANOMALY_THRESHOLD;

  return {
    score: Number(score.toFixed(4)),
    status: flagged ? "flagged" : "normal",
    reasons: flagged ? getReasons(candidate, history) : [],
  };
}

function checkAmountAgainstHistory(candidate, history, scope) {
  const amounts = history
    .map((expense) => Number(expense.amount))
    .filter((amount) => Number.isFinite(amount) && amount > 0);

  if (amounts.length < 3) {
    return {
      status: "insufficient_data",
      averageAmount: 0,
      thresholdAmount: 0,
      reason: null,
    };
  }

  const averageAmount =
    amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;

  const thresholdAmount = Math.max(5000, averageAmount * 3);
  const flagged = Number(candidate.amount) >= thresholdAmount;

  return {
    status: flagged ? "flagged" : "normal",
    averageAmount: Math.round(averageAmount * 100) / 100,
    thresholdAmount: Math.round(thresholdAmount * 100) / 100,
    reason: flagged
      ? `Expense amount ₹${candidate.amount} is at least 3 times the historical ${scope} average, and exceeds ₹5,000.`
      : null,
  };
}


export function analyzeExpense(candidate, companyHistory) {
  const employeeHistory = companyHistory.filter(
    (expense) => expense.userId === candidate.userId
  );

  // Existing Isolation Forest analysis
  const companyResult = analyzeAgainstHistory(candidate, companyHistory);
  const employeeResult = analyzeAgainstHistory(candidate, employeeHistory);

  // Additional historical amount comparisons
  const companyAmountCheck = checkAmountAgainstHistory(
    candidate,
    companyHistory,
    "company"
  );

  const employeeAmountCheck = checkAmountAgainstHistory(
    candidate,
    employeeHistory,
    "employee"
  );

  const amountFlagged =
    companyAmountCheck.status === "flagged" ||
    employeeAmountCheck.status === "flagged";

  const isolationFlagged =
    companyResult.status === "flagged" ||
    employeeResult.status === "flagged";

  const insufficient =
    companyResult.status === "insufficient_data" &&
    employeeResult.status === "insufficient_data" &&
    companyAmountCheck.status === "insufficient_data" &&
    employeeAmountCheck.status === "insufficient_data";

  const status = isolationFlagged || amountFlagged
    ? "flagged"
    : insufficient
      ? "insufficient_data"
      : "normal";

  const isolationScore = Math.max(
    companyResult.score || 0,
    employeeResult.score || 0
  );

  // 0.80 is a combined alert score, not the raw Isolation Forest score.
  const score = amountFlagged
    ? Math.max(isolationScore, 0.80)
    : isolationScore;

  const reasons = [
    ...(companyResult.reasons || []),
    ...(employeeResult.reasons || []),
    ...(companyAmountCheck.reason ? [companyAmountCheck.reason] : []),
    ...(employeeAmountCheck.reason ? [employeeAmountCheck.reason] : []),
  ];

  return {
    status,
    score,
    isolationForestScore: isolationScore,
    modelScope: "company_and_employee",
    reasons: [...new Set(reasons)],
    company: companyResult,
    employee: employeeResult,
    amountComparison: {
      company: companyAmountCheck,
      employee: employeeAmountCheck,
    },
    modelVersion: "isolation-forest-hybrid-v2",
    analyzedAt: new Date().toISOString(),
  };
}

