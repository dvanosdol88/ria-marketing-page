import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  RECORDING_PRIVACY,
  maskElementsChain,
  maskRecordingAttribute,
  sanitizePrivateAnalyticsUrl,
  sanitizeSentryEvent,
  scrubPostHogEvent,
} from "../src/lib/calculatorPrivacy.ts";

const read = (relativePath) => readFile(new URL(relativePath, import.meta.url), "utf8");

test("calculator components never send portfolio values, fee rates, or dollar outputs to analytics", async () => {
  const [homeCalc, fullCalc] = await Promise.all([
    read("../src/components/CostAnalysisCalculator.tsx"),
    read("../src/components/full-calculator/CostAnalysisCalculator.tsx"),
  ]);
  for (const [name, source] of [
    ["CostAnalysisCalculator.tsx", homeCalc],
    ["full-calculator/CostAnalysisCalculator.tsx", fullCalc],
  ]) {
    for (const forbidden of [
      "portfolio_value",
      "annual_fee_percent",
      "mutual_fund_expense_percent",
      "total_annual_fee_percent",
      "annual_growth_percent",
      "calculated_asset_tier",
      "projected_savings",
      "projected_total_asset_based_fees",
      "projected_total_flat_fees",
    ]) {
      assert.equal(
        source.includes(forbidden),
        false,
        `${name} must not emit ${forbidden}`,
      );
    }
  }
});

test("sanitizePrivateAnalyticsUrl strips calculator inputs while preserving UTM tags", () => {
  const cleaned = sanitizePrivateAnalyticsUrl(
    "https://youarepayingtoomuch.com/calculator?portfolio=2500000&fee=1.25&years=20&growth=8&return=market&utm_source=eddm&utm_campaign=mailer-2#fee=1",
  );
  assert.equal(
    cleaned,
    "https://youarepayingtoomuch.com/calculator?utm_source=eddm&utm_campaign=mailer-2",
  );
});

test("scrubPostHogEvent drops numeric calculator properties, masks digits, and cleans URLs", () => {
  const event = scrubPostHogEvent({
    event: "$autocapture",
    properties: {
      portfolio_value: 2500000,
      annual_fee_percent: 1.25,
      projected_savings: 788306,
      calculated_asset_tier: "2_5m_5m",
      $current_url: "https://youarepayingtoomuch.com/calculator?portfolio=2500000&fee=1.25",
      $el_text: "Difference $788,306 over 20 years",
      $elements_chain: 'a.btn:text="$788,306"attr__href="/calculator?portfolio=2500000&fee=1.25"',
      $heatmap_data: {
        "https://youarepayingtoomuch.com/calculator?portfolio=2500000&utm_source=eddm": [{ x: 1, y: 2 }],
      },
    },
  });

  assert.equal("portfolio_value" in event.properties, false);
  assert.equal("annual_fee_percent" in event.properties, false);
  assert.equal("projected_savings" in event.properties, false);
  assert.equal("calculated_asset_tier" in event.properties, false);
  assert.equal(event.properties.$current_url, "https://youarepayingtoomuch.com/calculator");
  assert.equal(event.properties.$el_text, "Difference $***,*** over ** years");
  assert.match(String(event.properties.$elements_chain), /attr__href="\/calculator"/);
  assert.doesNotMatch(String(event.properties.$elements_chain), /2500000|788/);
  assert.deepEqual(Object.keys(event.properties.$heatmap_data), [
    "https://youarepayingtoomuch.com/calculator?utm_source=eddm",
  ]);
});

test("session recording masks all inputs, digits in text, and non-layout attributes", async () => {
  assert.equal(RECORDING_PRIVACY.maskAllInputs, true);
  assert.equal(RECORDING_PRIVACY.maskTextSelector, "*");
  assert.equal(RECORDING_PRIVACY.maskTextFn("$1,250,000 at 1.2%"), "$*,***,*** at *.*%");
  assert.equal(maskRecordingAttribute("aria-label", "Fee of $12,500 a year"), "Fee of $**,*** a year");
  assert.equal(maskRecordingAttribute("href", "/calculator?portfolio=1500000&fee=1.1"), "/calculator");
  assert.equal(maskRecordingAttribute("d", "M 10 20 L 30 40"), "M 10 20 L 30 40");
  assert.equal(
    maskElementsChain('button:text="$1,000,000"nth-child="2"'),
    'button:text="$*,***,***"nth-child="2"',
  );

  const provider = await read("../src/components/PostHogProvider.tsx");
  assert.match(provider, /RECORDING_PRIVACY/);
  assert.match(provider, /scrubPostHogEvent\(event\)/);
  assert.match(provider, /mask_personal_data_properties:\s*true/);
});

test("Sentry client/server/edge configs disable replay and scrub calculator URLs", async () => {
  const [client, server, edge] = await Promise.all([
    read("../src/instrumentation-client.ts"),
    read("../sentry.server.config.ts"),
    read("../sentry.edge.config.ts"),
  ]);
  assert.doesNotMatch(client, /sendDefaultPii|replayIntegration/);
  assert.match(client, /replaysSessionSampleRate:\s*0/);
  assert.match(client, /replaysOnErrorSampleRate:\s*0/);
  assert.match(client, /beforeSend:\s*sanitizeSentryEvent/);
  assert.match(server, /beforeSend:\s*sanitizeSentryEvent/);
  assert.match(edge, /beforeSend:\s*sanitizeSentryEvent/);

  const scrubbed = sanitizeSentryEvent({
    request: {
      url: "https://youarepayingtoomuch.com/calculator?portfolio=3000000&fee=1.2&utm_source=eddm",
    },
    extra: {
      note: "Contact user@example.com about portfolio=3000000",
      portfolio_value: 3000000,
    },
  });
  assert.equal(
    scrubbed.request.url,
    "https://youarepayingtoomuch.com/calculator?utm_source=eddm",
  );
  assert.equal(scrubbed.extra.portfolio_value, "[Filtered]");
  assert.doesNotMatch(String(scrubbed.extra.note), /user@example\.com|3000000/);
});
