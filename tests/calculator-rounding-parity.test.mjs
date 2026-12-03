import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { formatSavingsCurrency } from "../src/lib/format.ts";

test("formatSavingsCurrency rounds consistently to exact whole dollars", () => {
  assert.equal(formatSavingsCurrency(1_354_974.6), "$1,354,975");
  assert.equal(formatSavingsCurrency(1_354_975), "$1,354,975");
  assert.equal(formatSavingsCurrency(0), "$0");
});

test("every /calculator savings surface routes through formatSavingsCurrency instead of formatCurrencyFloored", async () => {
  const files = [
    "../src/components/calculator/CalculatorStickyHeader.tsx",
    "../src/components/calculator/MarketTimeMachine.tsx",
    "../src/components/calculator/CalculationDetailsPanel.tsx",
    "../src/components/calculator/CanonCalculatorExperience.tsx",
    "../src/components/calculator/FeeAnswer.tsx",
    "../src/components/full-calculator/HomeCalculatorExperience.tsx",
  ];

  for (const rel of files) {
    const source = await readFile(new URL(rel, import.meta.url), "utf8");
    assert.match(source, /\bformatSavingsCurrency\b/, `${rel} must use formatSavingsCurrency`);
    assert.doesNotMatch(
      source,
      /\bformatCurrencyFloored\b/,
      `${rel} must not floor savings to the nearest $1,000`,
    );
  }
});
