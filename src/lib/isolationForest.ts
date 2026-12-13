
export interface ExpenseRecord {
  id: string;
  amount: number;
  category: string;
  date: string;
  userId?: string;
  userName?: string;
}

export interface AnomalyResult {
  score: number;
  status: "normal" | "flagged" | "insufficient_data";
  modelScope: "company" | "employee" | "none";
  reasons: string[];
}

interface TreeNode {
  feature?: number;
  splitValue?: number;
  left?: TreeNode;
  right?: TreeNode;
  size?: number;
}

const TREE_COUNT = 100;
const SAMPLE_SIZE = 256;
const ANOMALY_THRESHOLD = 0.65;
const MIN_RECORDS = 10;

function averagePathLength(n: number): number {
  if (n <= 1) return 0;

  return (
    2 * (Math.log(n - 1) + 0.5772156649) -
    (2 * (n - 1)) / n
  );
}

function buildTree(
  data: number[][],
  height: number,
  maxHeight: number
): TreeNode {
  if (
    height >= maxHeight ||
    data.length <= 1
  ) {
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

  if (leftData.length === 0 || rightData.length === 0) {
    return { size: data.length };
  }

  return {
    feature,
    splitValue,
    left: buildTree(leftData, height + 1, maxHeight),
    right: buildTree(rightData, height + 1, maxHeight),
  };
}

function pathLength(
  point: number[],
  node: TreeNode,
  height = 0
): number {
  if (node.size !== undefined) {
    return height + averagePathLength(node.size);
  }

  if (
    node.feature === undefined ||
    node.splitValue === undefined ||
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

function prepareFeatures(
  expenses: ExpenseRecord[]
): number[][] {
  const categories = [
    ...new Set(expenses.map((e) => e.category || "Other")),
  ];

  return expenses.map((expense) => {
    const amount = Math.log1p(Math.max(0, expense.amount));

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

function trainAndScore(data: number[][]): number[] {
  const count = data.length;
  const sampleSize = Math.min(count, SAMPLE_SIZE);

  const maxHeight = Math.ceil(Math.log2(sampleSize));

  const trees: TreeNode[] = [];

  for (let i = 0; i < TREE_COUNT; i++) {
    const shuffled = [...data].sort(
      () => Math.random() - 0.5
    );

    const sample = shuffled.slice(0, sampleSize);

    trees.push(buildTree(sample, 0, maxHeight));
  }

  return data.map((point) => {
    let totalPath = 0;

    for (const tree of trees) {
      totalPath += pathLength(point, tree);
    }

    const averagePath = totalPath / TREE_COUNT;
    const normalizer = averagePathLength(sampleSize);

    if (normalizer === 0) return 0;

    return Math.pow(2, -averagePath / normalizer);
  });
}

function getReasons(
  expense: ExpenseRecord,
  expenses: ExpenseRecord[]
): string[] {
  const reasons: string[] = [];

  const amounts = expenses.map((e) => e.amount);

  const average =
    amounts.reduce((sum, value) => sum + value, 0) /
    amounts.length;

  if (expense.amount > average * 2) {
    reasons.push("Amount is significantly higher than the company average.");
  }

  const categoryCount = expenses.filter(
    (e) => e.category === expense.category
  ).length;

  if (categoryCount <= 1) {
    reasons.push("Uncommon expense category in company history.");
  }

  const employeeExpenses = expenses.filter(
    (e) => e.userId && e.userId === expense.userId
  );

  if (employeeExpenses.length >= 3) {
    const employeeAverage =
      employeeExpenses.reduce((sum, e) => sum + e.amount, 0) /
      employeeExpenses.length;

    if (expense.amount > employeeAverage * 2) {
      reasons.push("Amount is significantly higher than this employee's average.");
    }
  }

  if (reasons.length === 0) {
    reasons.push("Spending pattern differs from other historical expenses.");
  }

  return reasons;
}

export function detectCompanyAnomalies(
  expenses: ExpenseRecord[]
): AnomalyResult[] {
  if (expenses.length < MIN_RECORDS) {
    return expenses.map(() => ({
      score: 0,
      status: "insufficient_data",
      modelScope: "none",
      reasons: ["At least 10 expenses are required for analysis."],
    }));
  }

  const features = prepareFeatures(expenses);
  const scores = trainAndScore(features);

  return expenses.map((expense, index) => {
    const score = scores[index];

    const flagged = score >= ANOMALY_THRESHOLD;

    return {
      score: Number(score.toFixed(4)),
      status: flagged ? "flagged" : "normal",
      modelScope: "company",
      reasons: flagged
        ? getReasons(expense, expenses)
        : [],
    };
  });
}
