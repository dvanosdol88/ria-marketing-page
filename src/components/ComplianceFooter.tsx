// Compliance footer for Smarter Way Wealth, LLC.
// Source of truth: ~/.claude/plans/clone-https-github-com-dvanosdol88-smart-synthetic-muffin.md
// Mirror this file to the smarterwaywealth.com repo (smarter-way-wealth) when the text changes.
// Disclosures last updated 2026-04-28.

import { ExternalLink } from "lucide-react";
import { CfpMarksNotice } from "@/components/CfpMarksNotice";

const DISCLOSURES_LAST_UPDATED = "2026-04-28";
const COMPLIANCE_EMAIL = "compliance@smarterwaywealth.com";
const COMPLIANCE_PHONE_DISPLAY = "(646) 418-2867";
const COMPLIANCE_PHONE_TEL = "+16464182867";
const IAPD_URL = "https://adviserinfo.sec.gov/firm/summary/342140";

/**
 * Both documents live on the firm site and are pointed at absolutely from here.
 * This footer used to send "For important disclosures" to a local privacy page,
 * so the disclosure documents themselves were not reachable from this domain at
 * all. The firm has one set of disclosures and one privacy policy; every site
 * links to those, rather than keeping a copy that can drift out of step.
 */
const DISCLOSURES_URL = "https://smarterwaywealth.com/disclosures";
const PRIVACY_URL = "https://smarterwaywealth.com/privacy";

/**
 * `linksAbove` — DECISION (David, 2026-09-23): when the footer directly above already
 * carries the Disclosures / ADV / IAPD / Privacy link row, this block drops only
 * its duplicate pointers to those same pages and joins that footer as one unit.
 * Every regulatory statement stays word for word.
 */
export default function ComplianceFooter({
  linksAbove = false,
  ground = "bg-[#EEF0F5]",
  cfpMarksNotice = false,
}: {
  linksAbove?: boolean;
  /** CFP Board's required tagline, only on pages that show the CFP® mark (David, 2026-11-17). */
  cfpMarksNotice?: boolean;
  /** Background class, so the block can join a footer on another ground (the Blues page). */
  ground?: string;
} = {}) {
  return (
    <section
      id="disclosures"
      className={`${linksAbove ? "" : "border-t border-neutral-200 "}${ground} text-neutral-600`}
    >
      <div className={`mx-auto max-w-[1100px] px-4 sm:px-6 ${linksAbove ? "pb-10 pt-0 text-[13px] leading-6 text-[#52657A]" : "py-8 text-xs leading-relaxed"}`}>
        {linksAbove ? <hr className="mb-6 border-[#D8E0E8]" /> : null}
        {/* David's order, 2026-11-29 ("Yes, match it"): the same registration
            link as smarterwaywealth.com, on the same words. Wording unchanged. */}
        <p>
          {linksAbove ? (
            <>
              Smarter Way Wealth, LLC is a{" "}
              <a
                href={IAPD_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-posthog-cta-location="footer_disclosure_registration"
                className="!text-[#007A2F] underline hover:!text-[#00682B]"
              >
                registered investment adviser in the State of Connecticut (CRD
                #342140)
                <ExternalLink className="ml-1 inline h-[1.25em] w-[1.25em] shrink-0 align-[-0.25em]" aria-hidden="true" />
              </a>
              . Registration does not imply a certain level of skill or training.
            </>
          ) : (
            <>
          Smarter Way Wealth, LLC is a registered investment adviser in the
          State of Connecticut (CRD #342140
          {linksAbove ? null : (
            <>
              {" "}&mdash;{" "}
              <a
                href={IAPD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-neutral-900"
              >
                verify on IAPD
              </a>
            </>
          )}
          ). Registration does not imply a certain level of skill or training.
            </>
          )}{" "}
          Smarter Way Wealth transacts advisory business only with residents of
          states in which it is registered, or where it is excluded or exempted
          from registration.
        </p>
        <p className="mt-3">
          Information provided is for educational purposes only and does not
          constitute investment advice, a solicitation, or a recommendation to
          buy or sell any security. Past performance is not indicative of
          future results. All investing involves risk, including possible loss
          of principal.
        </p>
        <p className="mt-3">
          {linksAbove ? null : (
            <>
              For important disclosures, see our{" "}
              <a href={DISCLOSURES_URL} className="underline hover:text-neutral-900">
                disclosure documents
              </a>
              . For privacy information, see our{" "}
              <a href={PRIVACY_URL} className="underline hover:text-neutral-900">
                Privacy Policy
              </a>
              .{" "}
            </>
          )}
          For questions or concerns, contact us at{" "}
          <a
            href={`mailto:${COMPLIANCE_EMAIL}`}
            className="underline hover:text-neutral-900"
          >
            {COMPLIANCE_EMAIL}
          </a>{" "}
          or{" "}
          <a
            href={`tel:${COMPLIANCE_PHONE_TEL}`}
            className="underline hover:text-neutral-900"
          >
            {COMPLIANCE_PHONE_DISPLAY}
          </a>
          .
        </p>
        {cfpMarksNotice ? <CfpMarksNotice className="mt-3" /> : null}
        <p className="mt-4 text-[11px] text-neutral-500">
          Disclosures last updated {DISCLOSURES_LAST_UPDATED}. &copy;{" "}
          {new Date().getFullYear()} Smarter Way Wealth, LLC. All rights
          reserved.
        </p>
      </div>
    </section>
  );
}
