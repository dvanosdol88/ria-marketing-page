import * as Sentry from "@sentry/nextjs";
import { sanitizeSentryEvent } from "@/lib/calculatorPrivacy";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  // Calculator assumptions appear in URLs and page text. Keep Sentry Replay off
  // and scrub calculator query strings from every error/transaction event.
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 0,
  beforeSend: sanitizeSentryEvent,
  beforeSendTransaction: sanitizeSentryEvent,
  environment: process.env.NODE_ENV || "development",
  enabled: process.env.NODE_ENV === "production",
});

// Hook into App Router navigation transitions (App Router only)
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
