"use client";

import { useState } from "react";
import {
  Activity,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  FileCode2,
  Flag,
  History,
  Layers3,
  Link2,
  ListChecks,
  PencilRuler,
  Share2,
  UserRound,
} from "lucide-react";
import { ProviderMark } from "./brand";
import {
  httpsLink,
  type Guide,
  type ClientMode,
  type Example,
  type Evidence,
  type Step,
} from "./guide-types";

function dateLabel(value: string) {
  const parsed = new Date(value + "T12:00:00Z");
  return Number.isNaN(parsed.valueOf())
    ? value
    : new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(parsed);
}
function jump(id: string) {
  const element = document.getElementById(id);
  element?.scrollIntoView({ block: "start", behavior: "instant" });
  element?.focus({ preventScroll: true });
}
function Citations({
  ids,
  evidence,
}: {
  ids?: string[];
  evidence: Evidence[];
}) {
  const valid = [...new Set(ids || [])]
    .map((id) => evidence.findIndex((x) => x.id === id))
    .filter((i) => i >= 0);
  return valid.length ? (
    <span className="citations" aria-label="Supporting sources">
      {valid.map((i) => (
        <button
          type="button"
          key={i}
          onClick={() => jump("evidence-" + i)}
          title={evidence[i].title}
          aria-label={`Source ${i + 1}, ${evidence[i].title}`}
        >
          [{i + 1}]
        </button>
      ))}
    </span>
  ) : null;
}
function SourceAction({
  step,
  prominent = false,
}: {
  step: Step;
  prominent?: boolean;
}) {
  const link = httpsLink(step.url);
  if (!link) return null;
  const host = new URL(link).hostname.replace(/^www\./, "");
  return (
    <a
      className={prominent ? "action-link" : "text-link"}
      href={link}
      target="_blank"
      rel="noreferrer"
    >
      <Link2 size={15} />
      {prominent ? "Open " + host : host}
    </a>
  );
}
function Owner({ value }: { value?: string }) {
  return value ? (
    <span className="owner">
      <UserRound size={13} aria-hidden="true" />
      {value}
    </span>
  ) : null;
}
export async function copyText(value: string) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      /* Try the native selection command. */
    }
  }
  const field = document.createElement("textarea");
  field.value = value;
  field.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
  const focused = document.activeElement as HTMLElement | null;
  const host = document.querySelector("dialog[open]") || document.body;
  host.append(field);
  field.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    /* The selectable text stays visible in the interface. */
  }
  field.remove();
  focused?.focus({ preventScroll: true });
  return copied;
}

function PilotHandoff({ guide }: { guide: Guide }) {
  const registration = guide.artifact?.title === "OAuth registration worksheet";
  const cited = guide.evidence.filter((source) =>
    guide.next.sourceIds?.includes(source.id),
  );
  const template = [
    guide.name + " · " + guide.routeLabel,
    "Research date: " + guide.asOf,
    "Next action (" + guide.next.owner + "): " + guide.next.title,
    guide.next.body,
    "Hands-on effort: " + guide.effort,
    "External wait: " + guide.wait,
    ...cited.map(
      (source) =>
        "Source (" + source.status + "): " + source.title + " — " + source.url,
    ),
    "",
    guide.artifact!.text,
    ...(guide.openQuestions.length
      ? [
          "",
          "Open questions",
          ...guide.openQuestions.map((question) => "- " + question),
        ]
      : []),
  ].join("\n");
  const [draft, setDraft] = useState({ base: template, value: template });
  const [feedback, setFeedback] = useState({ value: "", message: "" });
  const value = draft.base === template ? draft.value : template;
  const notice = feedback.value === value ? feedback.message : "";
  return (
    <div className="pilot-editor">
      <label htmlFor="pilot-handoff">
        {registration ? "Registration draft" : "Handoff draft"}
      </label>
      <p id="pilot-note">
        Add your pilot action and test result here. Copy the text to send your
        edits. The guide link opens the sourced version. Keep credentials in
        your own tools.
      </p>
      <textarea
        id="pilot-handoff"
        aria-describedby="pilot-note"
        value={value}
        rows={10}
        maxLength={30000}
        onChange={(event) =>
          setDraft({ base: template, value: event.currentTarget.value })
        }
      />
      <div className="pilot-copy">
        <button
          type="button"
          className="secondary"
          disabled={!value.trim()}
          onClick={async () => {
            const ok = await copyText(value);
            setFeedback({
              value,
              message: ok
                ? registration
                  ? "Worksheet copied."
                  : "Handoff copied."
                : "Select the draft and copy it manually.",
            });
            if (!ok) {
              const field = document.getElementById(
                "pilot-handoff",
              ) as HTMLTextAreaElement | null;
              field?.focus();
              field?.select();
            }
          }}
        >
          <Copy size={15} />
          {registration ? "Copy worksheet" : "Copy handoff"}
        </button>
        <span role="status">{notice}</span>
      </div>
    </div>
  );
}

export function GuideReader({
  guide,
  fromSnapshot,
  lookupActivity,
  example,
  selectedOption,
  onChoose,
  onLibrary,
  onShare,
  onResearchUrl,
  modeRequest,
}: {
  guide: Guide;
  fromSnapshot: boolean;
  lookupActivity: string[];
  example?: Example;
  selectedOption: string;
  onChoose: (id: string, option: string) => void;
  onLibrary: () => void;
  onShare: () => void;
  onResearchUrl: (url: string) => void;
  modeRequest: {
    target: ClientMode | null;
    loading: boolean;
    error: string;
    progress: string;
    change: (mode: ClientMode) => void;
    cancel: () => void;
  };
}) {
  const [copiedArtifact, setCopiedArtifact] = useState({
    text: "",
    status: "",
  });
  const copyState =
    copiedArtifact.text === guide.artifact?.text ? copiedArtifact.status : "";
  const [providerUrl, setProviderUrl] = useState("");
  const steps = guide.steps.filter(
    (step) =>
      step.title !== guide.next.title ||
      step.owner !== guide.next.owner ||
      step.body !== guide.next.body,
  );
  const stepsHeading =
    steps.length < guide.steps.length ? "Follow-up steps" : "Setup steps";
  const counts = ["Tested", "Documented", "Unverified"].flatMap((status) => {
    const count = guide.evidence.filter(
      (item) => item.status === status,
    ).length;
    return count ? [count + " " + status.toLowerCase()] : [];
  });
  const canAddSource =
    guide.mode === "live" &&
    !guide.evidence.some(
      (item) => item.id === "provider" && item.status !== "Unverified",
    );
  const needsSource = canAddSource && !guide.next.sourceIds?.length;
  const nav = [
    ["next-action", "Next action"],
    ...(steps.length ? [["steps", stepsHeading]] : []),
    ...(guide.blockers.length ? [["blockers", "Blockers"]] : []),
    ...(guide.artifact ? [["artifact", "Setup material"]] : []),
    ["evidence", "Evidence"],
    ...(guide.openQuestions.length ? [["unknowns", "Open questions"]] : []),
  ];
  const stats = [
    { icon: Layers3, label: "Complexity", value: guide.difficulty },
    { icon: Clock3, label: "Hands-on effort", value: guide.effort },
    { icon: CalendarDays, label: "External wait", value: guide.wait },
  ];
  const active = example?.options.find((o) => o.id === selectedOption);
  const origin = fromSnapshot
    ? { label: "Shared snapshot", style: "snapshot", icon: History }
    : guide.mode === "live"
      ? { label: "Research guide", style: "live", icon: Activity }
      : { label: "Reviewed guide", style: "", icon: Check };
  const OriginIcon = origin.icon;
  const sourceForm = (
    <form
      className="source-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (providerUrl.trim()) onResearchUrl(providerUrl.trim());
      }}
    >
      <label htmlFor="provider-documentation">
        Official developer or OAuth documentation URL
      </label>
      <div>
        <input
          id="provider-documentation"
          type="url"
          inputMode="url"
          required
          pattern="https://.+"
          placeholder="https://…"
          maxLength={240}
          value={providerUrl}
          spellCheck={false}
          onChange={(event) => setProviderUrl(event.currentTarget.value)}
        />
        <button className="secondary" type="submit">
          Research URL
        </button>
      </div>
    </form>
  );
  return (
    <div className="reader">
      <div className="reader-head">
        <div className="frame">
          <nav aria-label="Breadcrumb" className="crumb">
            <button type="button" onClick={onLibrary}>
              <BookOpen size={14} /> Guide library
            </button>
            <span>/</span>
            <span>{guide.name}</span>
          </nav>
          <div className="reader-heading">
            <div>
              <div className="guide-origin">
                <span className={`mode-pill ${origin.style}`}>
                  <OriginIcon size={13} aria-hidden="true" /> {origin.label}
                </span>
                <time className="guide-date" dateTime={guide.asOf}>
                  {fromSnapshot ? "Research dated " : ""}
                  {dateLabel(guide.asOf)}
                </time>
                <button
                  className="evidence-summary"
                  type="button"
                  onClick={() => jump("evidence")}
                  aria-label={
                    "View evidence: " +
                    (counts.join(", ") || "no confirmed sources")
                  }
                >
                  {counts.join(" · ") || "No confirmed sources"}
                </button>
                {lookupActivity.length > 0 && !fromSnapshot && (
                  <button
                    type="button"
                    className="evidence-summary"
                    onClick={() => {
                      const detail = document.getElementById(
                        "lookup-activity",
                      ) as HTMLDetailsElement | null;
                      if (detail) detail.open = true;
                      jump("lookup-activity");
                    }}
                  >
                    Lookup activity
                  </button>
                )}
              </div>
              <div className="reader-title">
                <ProviderMark exampleId={example?.id} small />
                <h1 id="guide-title" tabIndex={-1}>
                  {guide.name}
                </h1>
              </div>
              <p className="guide-summary">{guide.summary}</p>
            </div>
            <button
              type="button"
              className="secondary share-button"
              onClick={onShare}
            >
              <Share2 size={16} /> Share guide
            </button>
          </div>
          {example && (
            <div className="scenario-row">
              <span id="scenario-label" className="scenario-label">
                Use case
              </span>
              <div
                className="scenario-options"
                role="group"
                aria-labelledby="scenario-label"
              >
                {example.options.map((o) => (
                  <button
                    type="button"
                    key={o.id}
                    aria-pressed={o.id === selectedOption}
                    onClick={() => onChoose(example.id, o.id)}
                  >
                    {o.id === selectedOption && <Check size={14} />} {o.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {guide.mode === "live" && guide.lookup && (
            <div className="client-choice">
              <div className="scenario-row">
                <span id="client-choice-label" className="scenario-label">
                  OAuth client
                </span>
                <div
                  className="scenario-options"
                  role="group"
                  aria-labelledby="client-choice-label"
                >
                  {guide.lookup.availableClientModes.map((mode) => {
                    const active = mode === guide.lookup!.clientMode;
                    return (
                      <button
                        key={mode}
                        id={"client-mode-" + mode}
                        type="button"
                        aria-pressed={active}
                        aria-disabled={modeRequest.loading}
                        onClick={() => modeRequest.change(mode)}
                      >
                        {active && <Check size={14} />}{" "}
                        {mode === "managed"
                          ? "Use Composio’s client"
                          : "Register my own client"}
                      </button>
                    );
                  })}
                </div>
              </div>
              {modeRequest.target && (
                <div className="mode-feedback">
                  {modeRequest.loading ? (
                    <>
                      <span role="status">
                        Checking{" "}
                        {modeRequest.target === "own"
                          ? "developer-owned registration"
                          : "managed OAuth"}
                        {modeRequest.progress
                          ? " · " + modeRequest.progress
                          : "…"}
                      </span>
                      <button
                        type="button"
                        className="plain-button"
                        onClick={modeRequest.cancel}
                      >
                        Cancel
                      </button>
                    </>
                  ) : modeRequest.error ? (
                    <>
                      <span role="alert">{modeRequest.error}</span>
                      <button
                        type="button"
                        className="plain-button"
                        onClick={() => modeRequest.change(modeRequest.target!)}
                      >
                        Retry this route
                      </button>
                    </>
                  ) : null}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="reader-body frame">
        <label className="mobile-guide-nav">
          <ListChecks size={16} aria-hidden="true" />
          <select
            aria-label="Jump to a guide section"
            defaultValue=""
            onChange={(event) => {
              const destination = event.currentTarget.value;
              event.currentTarget.value = "";
              if (destination) jump(destination);
            }}
          >
            <option value="" disabled>
              In this guide
            </option>
            {nav.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </label>
        <aside className="reader-aside">
          <div className="aside-inner">
            <span className="aside-label">
              <ListChecks size={15} /> In this guide
            </span>
            <nav aria-label="In this guide">
              {nav.map(([id, label]) => (
                <button key={id} type="button" onClick={() => jump(id)}>
                  {label}
                </button>
              ))}
            </nav>
            {active && (
              <div className="aside-case">
                <span>Selected use case</span>
                <strong>{active.label}</strong>
              </div>
            )}
          </div>
        </aside>
        <div className="reader-main">
          <section
            className="next-panel"
            id="next-action"
            tabIndex={-1}
            aria-labelledby="next-title"
          >
            <div className="next-top">
              <span className="section-kicker">
                <Flag size={15} /> Next action
              </span>
              <Owner value={guide.next.owner} />
            </div>
            <h2 id="next-title">{guide.next.title}</h2>
            <p>
              {guide.next.body}{" "}
              <Citations ids={guide.next.sourceIds} evidence={guide.evidence} />
            </p>
            <SourceAction step={guide.next} prominent />
            {needsSource && sourceForm}
          </section>
          <div className="route-strip">
            <span className="route-icon">
              <Activity size={19} />
            </span>
            <div>
              <span className="stat-label">Recommended route</span>
              <strong>{guide.routeLabel}</strong>
            </div>
          </div>
          <dl className="stats">
            {stats.map(({ icon: Icon, label, value }) => (
              <div key={label}>
                <dt>
                  <Icon size={15} />
                  {label}
                </dt>
                <dd>{value || "Unconfirmed"}</dd>
              </div>
            ))}
          </dl>
          {!!steps.length && (
            <section className="guide-section" id="steps" tabIndex={-1}>
              <h2>{stepsHeading}</h2>
              <ol className="steps">
                {steps.map((step, i) => (
                  <li key={i}>
                    <span className="step-no" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <h3>{step.title}</h3>
                      <Owner value={step.owner} />
                      <p>
                        {step.body}{" "}
                        <Citations
                          ids={step.sourceIds}
                          evidence={guide.evidence}
                        />
                      </p>
                      <SourceAction step={step} />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {!!guide.blockers.length && (
            <section className="guide-section" id="blockers" tabIndex={-1}>
              <h2>Blockers and workarounds</h2>
              <div className="note-rows">
                {guide.blockers.map((b, i) => (
                  <div key={i}>
                    <h3>{b.title}</h3>
                    <p>
                      {b.body}{" "}
                      <Citations ids={b.sourceIds} evidence={guide.evidence} />
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
          {guide.artifact && (
            <section className="guide-section" id="artifact" tabIndex={-1}>
              <span className="section-kicker">
                <PencilRuler size={15} /> Setup material
              </span>
              <h2>{guide.artifact.title}</h2>
              {guide.mode === "live" &&
              ["Pilot handoff", "OAuth registration worksheet"].includes(
                guide.artifact.title,
              ) ? (
                <PilotHandoff guide={guide} />
              ) : (
                <>
                  <div className="snippet">
                    <div className="snippet-bar">
                      <FileCode2 size={17} />
                      <button
                        type="button"
                        onClick={async () =>
                          setCopiedArtifact({
                            text: guide.artifact!.text,
                            status: (await copyText(guide.artifact!.text))
                              ? "Copied"
                              : "Select the text and copy it manually.",
                          })
                        }
                      >
                        {copyState === "Copied" ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}{" "}
                        {copyState === "Copied" ? "Copied" : "Copy"}
                      </button>
                    </div>
                    <pre tabIndex={0}>{guide.artifact.text}</pre>
                  </div>
                  <span className="copy-note" role="status">
                    {copyState}
                  </span>
                </>
              )}
            </section>
          )}
          <section className="guide-section" id="evidence" tabIndex={-1}>
            <h2>
              Evidence <span className="count">{guide.evidence.length}</span>
            </h2>
            {lookupActivity.length > 0 && !fromSnapshot && (
              <details
                id="lookup-activity"
                tabIndex={-1}
                className="refine-source lookup-log"
              >
                <summary>Activity received during this lookup</summary>
                <ol>
                  {lookupActivity.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ol>
              </details>
            )}
            {guide.evidence.length ? (
              <ol className="source-list">
                {guide.evidence.map((ev, i) => (
                  <li tabIndex={-1} id={"evidence-" + i} key={i}>
                    <span className="source-index">[{i + 1}]</span>
                    <div>
                      <span
                        className={`evidence-status ${ev.status.toLowerCase()}`}
                      >
                        {ev.status}
                      </span>
                      <h3>
                        {httpsLink(ev.url) ? (
                          <a
                            href={httpsLink(ev.url)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {ev.title}
                          </a>
                        ) : (
                          ev.title
                        )}
                      </h3>
                      {ev.detail && <p>{ev.detail}</p>}
                      {httpsLink(ev.url) && (
                        <span className="source-host">
                          {new URL(httpsLink(ev.url)!).hostname}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p>The lookup could not confirm a source for this provider.</p>
            )}
            {canAddSource && !needsSource && (
              <details className="refine-source">
                <summary>Research an official provider document</summary>
                {sourceForm}
              </details>
            )}
            {guide.mode === "reviewed" && (
              <a
                className="text-link field-notes"
                href="https://github.com/AyushAg1002/switchboard-oauth-fieldguide/blob/main/docs/field-notes.md"
                target="_blank"
                rel="noreferrer"
              >
                <BookOpen size={15} /> Setup observations and corrections
              </a>
            )}
          </section>
          {!!guide.openQuestions.length && (
            <section className="guide-section" id="unknowns" tabIndex={-1}>
              <h2>Open questions</h2>
              <ul className="questions">
                {guide.openQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </section>
          )}
          <div className="reader-end">
            <button type="button" className="secondary" onClick={onShare}>
              <Share2 size={15} /> Share this guide
            </button>
            <button className="plain-button" type="button" onClick={onLibrary}>
              <BookOpen size={15} /> Guide library
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
