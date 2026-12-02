/**
 * Calculator privacy boundary for youarepayingtoomuch.com and onepercentblues.com.
 * Mirrors smarterwaywealth.com's strict privacy wall (David's order, 2026-12-02):
 * typed calculator assumptions, dollar results, and personal parameters never reach
 * PostHog events, click/scroll heatmaps, session recordings, or Sentry telemetry.
 */

const PRIVATE_URL_PARAM_NAMES = [
  "apikey",
  "auth",
  "authorization",
  "calc",
  "code",
  "continueurl",
  "cookie",
  "email",
  "end",
  "fee",
  "feemode",
  "firebaseidtoken",
  "flat",
  "growth",
  "idtoken",
  "invite",
  "invitationlink",
  "invitationtoken",
  "linktoken",
  "mfe",
  "mode",
  "oobcode",
  "operator",
  "phone",
  "portfolio",
  "recipient",
  "return",
  "ssn",
  "tenantid",
  "tiers",
  "token",
  "verificationcode",
  "verify",
  "verify_run",
  "years",
] as const;

const PRIVATE_URL_PARAMS = new Set<string>(PRIVATE_URL_PARAM_NAMES);

const PRIVATE_URL_QUERY_PATTERN = new RegExp(
  `(?:[?&#]|^)(?:${PRIVATE_URL_PARAM_NAMES.join("|")})=`,
  "i",
);

const CALCULATOR_NUMERIC_PROPERTY_KEYS = new Set([
  "calculated_asset_tier",
  "portfolio_value",
  "annual_fee_percent",
  "mutual_fund_expense_percent",
  "total_annual_fee_percent",
  "annual_growth_percent",
  "years",
  "projected_savings",
  "projected_total_asset_based_fees",
  "projected_total_flat_fees",
]);

const URL_LIKE = /^(https?:\/\/|\/)[^\s]*[?#]/i;

const ELEMENT_LAYOUT_KEYS = new Set([
  "nth-child",
  "nth-of-type",
  "attr__class",
  "attr__id",
  "attr__style",
]);

const LAYOUT_ATTRIBUTES = new Set([
  "class", "style", "id", "d", "viewbox", "width", "height", "x", "y", "x1",
  "x2", "y1", "y2", "cx", "cy", "r", "rx", "ry", "points", "transform", "fill",
  "stroke", "stroke-width", "stroke-dasharray", "stroke-dashoffset",
  "stroke-linecap", "stroke-linejoin", "opacity", "fill-opacity",
  "stroke-opacity", "offset", "stop-color", "stop-opacity", "font-size",
  "font-weight", "text-anchor", "dominant-baseline", "gradienttransform",
  "gradientunits", "preserveaspectratio", "xmlns", "version", "tabindex",
  "colspan", "rowspan", "rel", "type", "media", "sizes", "crossorigin",
  "integrity", "charset", "lang", "dir", "role", "name", "property", "for",
  "target", "method", "as", "fetchpriority", "decoding", "loading",
  "data-nimg", "clip-path", "mask", "filter", "marker-end", "marker-start",
]);

const URL_ATTRIBUTES = new Set(["href", "src", "action", "poster", "xlink:href"]);

const PRIVATE_FIELD_PATTERN =
  /^(?:email|recipient|phone|ssn|token|auth|authorization|cookie|apiKey|oobCode|continueUrl|verificationCode|code|portfolio_value|annual_fee_percent|mutual_fund_expense_percent|total_annual_fee_percent|annual_growth_percent|projected_savings|projected_total_asset_based_fees|projected_total_flat_fees|calculated_asset_tier)$/i;

const PRIVATE_INLINE_CREDENTIAL_PATTERN = new RegExp(
  `(?:^|[\\s,;])(?:${PRIVATE_URL_PARAM_NAMES.join("|")})=`,
  "i",
);

const EMAIL_LIKE_PATTERN =
  /\b[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9.-]{0,251}[A-Z0-9])?\.[A-Z]{2,63}\b/gi;

/** Remove calculator assumptions and sensitive parameters from a URL string. */
export function sanitizePrivateAnalyticsUrl(value: string): string {
  try {
    const isRelative = value.startsWith("/");
    const base =
      typeof window === "undefined"
        ? "https://youarepayingtoomuch.com"
        : window.location.origin;
    const url = new URL(value, base);
    Array.from(url.searchParams.keys()).forEach((key) => {
      if (PRIVATE_URL_PARAMS.has(key.toLowerCase())) {
        url.searchParams.delete(key);
      }
    });
    if (PRIVATE_URL_QUERY_PATTERN.test(url.hash)) {
      url.hash = "";
    }
    if (isRelative) {
      return `${url.pathname}${url.search}${url.hash}`;
    }
    return url.toString();
  } catch {
    return value;
  }
}

function cleanRecordingUrl(value: string): string {
  const cleaned = sanitizePrivateAnalyticsUrl(value);
  return /\/(?:calculator|api\/og)\b/i.test(cleaned)
    ? cleaned.replace(/[?#].*$/, "")
    : cleaned;
}

export function scrubRecordingUrls(value: unknown, depth = 0): unknown {
  if (depth > 40 || value == null) return value;
  if (typeof value === "string") {
    return URL_LIKE.test(value) ? sanitizePrivateAnalyticsUrl(value) : value;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      value[i] = scrubRecordingUrls(value[i], depth + 1);
    }
    return value;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      record[key] = scrubRecordingUrls(record[key], depth + 1);
    }
  }
  return value;
}

export function maskElementsChain(chain: unknown): unknown {
  if (typeof chain !== "string") return chain;
  return chain.replace(/([\w-]+)="((?:[^"\\]|\\.)*)"/g, (match, key: string, value: string) => {
    if (ELEMENT_LAYOUT_KEYS.has(key)) return match;
    if (key === "attr__href" || key === "href") {
      return `${key}="${cleanRecordingUrl(value)}"`;
    }
    return `${key}="${value.replace(/\d/g, "*")}"`;
  });
}

function maskElementObject(element: unknown) {
  if (!element || typeof element !== "object") return;
  const record = element as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const value = record[key];
    if (typeof value !== "string" || ELEMENT_LAYOUT_KEYS.has(key)) continue;
    record[key] =
      key === "attr__href" || key === "href"
        ? cleanRecordingUrl(value)
        : value.replace(/\d/g, "*");
  }
}

export function maskRecordingAttribute(name: string, value: string): string {
  if (typeof value !== "string" || !value) return value;
  const key = String(name).toLowerCase();
  if (LAYOUT_ATTRIBUTES.has(key)) return value;
  if (URL_ATTRIBUTES.has(key)) return cleanRecordingUrl(value);
  if (key === "srcset") {
    return value
      .split(",")
      .map((part) => {
        const [url, ...rest] = part.trim().split(/\s+/);
        return [cleanRecordingUrl(url), ...rest].join(" ");
      })
      .join(", ");
  }
  if (/^(https?:\/\/|\/)/i.test(value)) {
    return cleanRecordingUrl(value).replace(/\d/g, "*");
  }
  return value.replace(/\d/g, "*");
}

export function maskCapturedNetworkRequest<T extends { name?: string }>(request: T): T {
  if (request?.name) {
    request.name = cleanRecordingUrl(request.name);
  }
  return request;
}

export const RECORDING_PRIVACY = {
  maskAllInputs: true,
  maskInputOptions: {
    password: true,
    email: true,
    tel: true,
  },
  maskTextSelector: "*",
  maskTextFn: (text: string) => (text ? text.replace(/\d/g, "*") : text),
  maskAttributeFn: maskRecordingAttribute,
  maskCapturedNetworkRequestFn: maskCapturedNetworkRequest,
};

type PostHogEventLike = {
  event?: string;
  properties?: Record<string, unknown>;
  $set?: Record<string, unknown>;
  $set_once?: Record<string, unknown>;
};

/** Scrub calculator numbers and query params from any outgoing PostHog event. */
export function scrubPostHogEvent<T extends PostHogEventLike | null | undefined>(event: T): T {
  if (!event) return event;
  const props = event.properties;
  if (props && typeof props === "object") {
    CALCULATOR_NUMERIC_PROPERTY_KEYS.forEach((key) => {
      if (key in props) delete props[key];
    });
    if (props.$heatmap_data && typeof props.$heatmap_data === "object") {
      const cleaned: Record<string, unknown> = {};
      for (const [url, points] of Object.entries(props.$heatmap_data as Record<string, unknown>)) {
        cleaned[sanitizePrivateAnalyticsUrl(url)] = points;
      }
      props.$heatmap_data = cleaned;
    }
    if (props.$elements_chain) {
      props.$elements_chain = maskElementsChain(props.$elements_chain);
    }
    if (Array.isArray(props.$elements)) {
      props.$elements.forEach(maskElementObject);
    }
    if (typeof props.$el_text === "string") {
      props.$el_text = props.$el_text.replace(/\d/g, "*");
    }
    scrubRecordingUrls(props);
  }
  if (event.$set) scrubRecordingUrls(event.$set);
  if (event.$set_once) scrubRecordingUrls(event.$set_once);
  return event;
}

function scrubSentryValue(value: unknown, depth = 0): unknown {
  if (typeof value === "string") {
    const withoutEmail = value.replace(EMAIL_LIKE_PATTERN, "[Filtered email]");
    if (PRIVATE_INLINE_CREDENTIAL_PATTERN.test(withoutEmail)) return "[Filtered]";
    if (!PRIVATE_URL_QUERY_PATTERN.test(withoutEmail)) return withoutEmail;
    if (/^(?:https?:\/\/|\/|\?|#)/i.test(withoutEmail)) {
      const sanitized = sanitizePrivateAnalyticsUrl(withoutEmail);
      return PRIVATE_URL_QUERY_PATTERN.test(sanitized) ? "[Filtered]" : sanitized;
    }
    return "[Filtered]";
  }
  if (depth > 8 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => scrubSentryValue(item, depth + 1));
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      PRIVATE_FIELD_PATTERN.test(key) ? "[Filtered]" : scrubSentryValue(item, depth + 1),
    ]),
  );
}

/** Strip calculator URL assumptions and private fields from Sentry telemetry. */
export function sanitizeSentryEvent<T>(event: T): T {
  return scrubSentryValue(event) as T;
}
