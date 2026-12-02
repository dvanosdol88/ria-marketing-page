import * as Sentry from "@sentry/nextjs";
import { sanitizeSentryEvent } from "@/lib/calculatorPrivacy";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.2,
  beforeSend: sanitizeSentryEvent,
  beforeSendTransaction: sanitizeSentryEvent,
  environment: process.env.NODE_ENV || "development",
  enabled: process.env.NODE_ENV === "production",
});
