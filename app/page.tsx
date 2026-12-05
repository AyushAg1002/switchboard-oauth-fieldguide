"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  BookOpen,
  Check,
  CircleHelp,
  Compass,
  Copy,
  FileCheck2,
  Fingerprint,
  Globe,
  LibraryBig,
  Link2,
  LoaderCircle,
  Search,
  Share2,
  X,
} from "lucide-react";
import { examples, getExample } from "../core/examples.mjs";
import { guideLink, readGuideLink } from "../core/sharing.mjs";
import { BrandMark, ProviderMark, RouteDiagram } from "./brand";
import { GuideReader, copyText } from "./guide-reader";
import {
  type ClientMode,
  type Example,
  type Guide,
  isGuide,
} from "./guide-types";

const library = examples as Example[];
const userGuideUrl =
  "https://github.com/AyushAg1002/switchboard-oauth-fieldguide/blob/main/docs/user-guide.md";
const notionDocsUrl = "https://developers.notion.com/docs/authorization";
type Progress = {
  type: "progress" | "error" | "result";
  message?: string;
  guide?: Guide;
};
type Display = "idle" | "running" | "error";
const short = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function matchExample(input: string) {
  const raw = input.trim().toLowerCase();
  const slug = short(raw);
  let host = "";
  if (/[./]/.test(raw) && !raw.includes(" ")) {
    try {
      host = new URL(
        raw.includes("://") ? raw : "https://" + raw,
      ).hostname.replace(/^www\./, "");
    } catch {
      /* Treat malformed URLs as live input. */
    }
  }
  return library.find((app) => {
    const known = app.domain
      .toLowerCase()
      .replace(/^https?:\/\/(www\.)?/, "")
      .replace(/\/$/, "");
    if (
      app.name.toLowerCase().includes("google drive") &&
      (["drive", "gdrive", "googledrive"].includes(slug) ||
        host === "drive.google.com")
    )
      return true;
    return (
      slug === short(app.id) ||
      slug === short(app.name) ||
      (host && (host === known || host.endsWith("." + known)))
    );
  });
}
function moveToTop(focusGuide = false) {
  requestAnimationFrame(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (focusGuide)
      document.getElementById("guide-title")?.focus({ preventScroll: true });
  });
}
function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      className="dialog"
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const bounds = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom
        )
          onClose();
      }}
    >
      <header>
        <h2 id="dialog-title">{title}</h2>
        <button
          type="button"
          className="icon-button"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}
export default function Home() {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [fromSnapshot, setFromSnapshot] = useState(false);
  const [option, setOption] = useState("");
  const [query, setQuery] = useState("");
  const [lookup, setLookup] = useState<Display>("idle");
  const [missingScenario, setMissingScenario] = useState<Example | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [guideActivity, setGuideActivity] = useState<string[]>([]);
  const [researchInput, setResearchInput] = useState("");
  const [requestedMode, setRequestedMode] = useState<ClientMode | null>(null);
  const [problem, setProblem] = useState("");
  const [modal, setModal] = useState<"method" | "share" | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [shareNote, setShareNote] = useState("");
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const shareInput = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  const version = useRef(0);

  const interrupt = useCallback(() => {
    version.current += 1;
    controller.current?.abort();
    controller.current = null;
    return version.current;
  }, []);
  const clearStatus = useCallback(() => {
    setLookup("idle");
    setFromSnapshot(false);
    setMissingScenario(null);
    setProblem("");
    setMessages([]);
    setGuideActivity([]);
    setResearchInput("");
    setRequestedMode(null);
    setShareUrl("");
    setShareNote("");
    setCopied(false);
    setModal(null);
  }, []);
  const restore = useCallback(async () => {
    const current = interrupt();
    clearStatus();
    try {
      const route = await readGuideLink();
      if (current !== version.current) return;
      if (route && "guide" in route && isGuide(route.guide)) {
        setGuide(route.guide);
        setFromSnapshot(true);
        setOption("");
        moveToTop();
        return;
      }
      if (route && "id" in route) {
        const example = library.find((x) => x.id === route.id);
        if (example) {
          if (!example.options.some((x) => x.id === route.option)) {
            setGuide(null);
            setOption("");
            setQuery("");
            setMissingScenario(example);
            setLookup("error");
            setProblem(
              "This " +
                example.name +
                " link refers to an unavailable use case. Choose the one you need.",
            );
            return;
          }
          const g = getExample(example.id, route.option);
          if (isGuide(g)) {
            setGuide(g);
            setOption(route.option);
            moveToTop();
            return;
          }
        }
      }
      if (window.location.hash && window.location.hash !== "#library")
        throw new Error(
          "This guide link could not be read. Start a lookup using the app name or website.",
        );
      setGuide(null);
      setOption("");
    } catch {
      if (current !== version.current) return;
      setGuide(null);
      setOption("");
      setLookup("error");
      setProblem(
        "This guide link could not be read. Enter the app name or website to open a fresh guide.",
      );
    }
  }, [clearStatus, interrupt]);
  useEffect(() => {
    void restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
      interrupt();
    };
  }, [restore, interrupt]);
  useEffect(() => {
    document.title = guide
      ? guide.name + " OAuth guide · Switchboard"
      : "Switchboard · OAuth field guide";
  }, [guide]);
  const home = (target: "top" | "library" | "input") => {
    interrupt();
    clearStatus();
    setGuide(null);
    setOption("");
    if (target === "input") setQuery("");
    if (window.location.hash)
      window.history.pushState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    requestAnimationFrame(() => {
      if (target === "library") {
        const el = document.getElementById("library-heading");
        el?.scrollIntoView({ behavior: "instant", block: "start" });
        el?.focus({ preventScroll: true });
      } else {
        window.scrollTo({ top: 0, behavior: "instant" });
        if (target === "input") input.current?.focus({ preventScroll: true });
      }
    });
  };
  const showGuide = async (
    next: Guide,
    nextOption: string,
    token: number,
    scroll: boolean,
    activity: string[] = [],
    sourceQuery: string = "",
  ) => {
    if (token !== version.current) return;
    let destination: string;
    try {
      destination = await guideLink(next, nextOption);
    } catch {
      // A long guide can still be read. Avoid leaving the preceding route in the address bar.
      destination = window.location.pathname + window.location.search;
    }
    if (token !== version.current) return;
    const url = new URL(destination, window.location.href);
    if (
      url.origin === window.location.origin &&
      window.location.href !== url.href
    ) {
      window.history.pushState(null, "", url);
    }
    clearStatus();
    setGuideActivity(activity);
    setResearchInput(sourceQuery);
    setGuide(next);
    setOption(nextOption);
    if (scroll) moveToTop(true);
  };
  const choose = (id: string, proposed: string) => {
    const item = library.find((x) => x.id === id);
    if (!item) return;
    const nextOption = item.options.some((x) => x.id === proposed)
      ? proposed
      : item.defaultOption;
    if (guide?.id === id && option === nextOption) return;
    const g = getExample(id, nextOption);
    if (isGuide(g))
      void showGuide(g, nextOption, interrupt(), !guide || guide.id !== id);
  };
  const cancel = () => {
    interrupt();
    setLookup("idle");
    setMessages([]);
    setRequestedMode(null);
    setProblem("");
    requestAnimationFrame(() => {
      if (guide?.lookup)
        document
          .getElementById(
            "client-mode-" + (requestedMode || guide.lookup.clientMode),
          )
          ?.focus();
      else input.current?.focus();
    });
  };
  const run = async (
    event?: FormEvent,
    lookupQuery?: string,
    clientMode?: ClientMode,
  ) => {
    event?.preventDefault();
    setMissingScenario(null);
    const value = (lookupQuery || query).trim();
    if (!value) {
      input.current?.focus();
      return;
    }
    const curated = lookupQuery || clientMode ? undefined : matchExample(value);
    if (curated) {
      choose(curated.id, curated.defaultOption);
      return;
    }
    const ticket = interrupt();
    setRequestedMode(clientMode || null);
    if (lookupQuery && !clientMode) {
      setQuery(value);
      setGuide(null);
      setOption("");
      if (window.location.hash) {
        window.history.pushState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }
      moveToTop();
    }
    const abort = new AbortController();
    controller.current = abort;
    let expired = false;
    const timer = window.setTimeout(() => {
      expired = true;
      abort.abort();
    }, 100000);
    setLookup("running");
    setMessages([]);
    setProblem("");
    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson",
        },
        body: JSON.stringify({
          query: value,
          ...(clientMode ? { clientMode } : {}),
        }),
        signal: abort.signal,
      });
      if (!response.ok) {
        const raw = await response.text();
        let message =
          "The lookup service could not finish. Try again or enter the provider’s developer website.";
        try {
          const error = JSON.parse(raw);
          if (typeof error.message === "string") message = error.message;
          else if (typeof error.error === "string") message = error.error;
        } catch {
          /* Keep the useful fallback for HTML error pages. */
        }
        throw new Error(message);
      }
      let found: Guide | null = null;
      const activity: string[] = [];
      const consume = (line: string) => {
        if (found || !line.trim() || ticket !== version.current) return;
        const part: Progress = JSON.parse(line);
        if (
          part.type === "progress" &&
          typeof part.message === "string" &&
          part.message &&
          !activity.includes(part.message)
        ) {
          activity.push(part.message);
          if (activity.length > 8) activity.shift();
          setMessages([...activity]);
        }
        if (part.type === "error")
          throw new Error(
            part.message || "Research stopped before a guide was ready.",
          );
        if (part.type === "result" && isGuide(part.guide)) found = part.guide;
      };
      if (response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let pending = "";
        while (!found) {
          const { value: bytes, done } = await reader.read();
          if (done) {
            pending += decoder.decode();
            consume(pending);
            break;
          }
          pending += decoder.decode(bytes, { stream: true });
          const lines = pending.split("\n");
          pending = lines.pop() || "";
          lines.forEach(consume);
        }
        if (found) void reader.cancel().catch(() => {});
      } else {
        (await response.text()).split("\n").forEach(consume);
      }
      if (ticket !== version.current) return;
      if (!found)
        throw new Error(
          "The lookup ended before a guide was ready. Try again or enter the provider’s developer website.",
        );
      const result = found as Guide;
      if (
        clientMode &&
        (result.lookup?.clientMode !== clientMode ||
          result.lookup.query !== guide?.lookup?.query)
      ) {
        throw new Error(
          "The sources returned for this lookup could not confirm the selected route. You can retry with this guide still open.",
        );
      }
      await showGuide(result, "", ticket, !clientMode, activity, value);
    } catch (err) {
      if (ticket !== version.current) return;
      setLookup("error");
      setProblem(
        expired
          ? "The source check timed out. Try again or use the provider’s developer website."
          : err instanceof TypeError
            ? "The lookup service could not be reached. Check your connection and try again."
            : err instanceof Error
              ? err.message
              : "The lookup was interrupted. Try again.",
      );
    } finally {
      clearTimeout(timer);
      if (controller.current === abort) controller.current = null;
    }
  };
  const share = async () => {
    if (!guide) return;
    const ticket = version.current;
    setModal("share");
    setCopied(false);
    setShareNote("");
    setShareUrl("");
    try {
      const url = await guideLink(guide, option);
      if (version.current === ticket) setShareUrl(url);
    } catch {
      if (version.current === ticket)
        setShareNote("This guide could not be encoded into a shareable link.");
    }
  };
  const example =
    guide?.mode === "reviewed"
      ? library.find((x) => x.id === guide.id)
      : undefined;
  return (
    <>
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="site-header">
        <div className="frame header-row">
          <a
            className="wordmark"
            href="./"
            onClick={(e) => {
              e.preventDefault();
              home("top");
            }}
            aria-label="Switchboard home"
          >
            <BrandMark />
            Switchboard
          </a>
          <span className="brand-descriptor">OAuth field guide</span>
          <nav className="header-nav" aria-label="Main navigation">
            <button type="button" onClick={() => home("library")}>
              <LibraryBig size={16} /> Guide library
            </button>
            {guide ? (
              <button type="button" onClick={() => home("input")}>
                <Search size={16} /> New lookup
              </button>
            ) : (
              <button type="button" onClick={() => setModal("method")}>
                <CircleHelp size={16} /> How it works
              </button>
            )}
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {guide ? (
          <GuideReader
            key={guide.id}
            guide={guide}
            fromSnapshot={fromSnapshot}
            lookupActivity={guideActivity}
            example={example}
            selectedOption={option}
            onChoose={choose}
            onLibrary={() => home("library")}
            onShare={share}
            onResearchUrl={(url) => void run(undefined, url)}
            modeRequest={{
              target: requestedMode,
              loading: lookup === "running",
              error: lookup === "error" ? problem : "",
              progress: messages[messages.length - 1] || "",
              change: (mode) => {
                if (
                  !guide.lookup ||
                  lookup === "running" ||
                  mode === guide.lookup.clientMode
                )
                  return;
                const source = fromSnapshot
                  ? guide.lookup.query
                  : researchInput || guide.lookup.query;
                void run(undefined, source, mode);
              },
              cancel,
            }}
          />
        ) : (
          <>
            <section className="hero">
              <div className="frame hero-grid">
                <div className="hero-copy">
                  <h1>
                    Find your <span>OAuth route.</span>
                  </h1>
                  <p className="hero-sub">
                    Find out how to connect an app, what needs approval, and
                    what you can set up today.
                  </p>
                  <form className="lookup-form" onSubmit={run} role="search">
                    <label className="visually-hidden" htmlFor="lookup-input">
                      App name or website
                    </label>
                    <Search
                      className="search-icon"
                      size={21}
                      aria-hidden="true"
                    />
                    <input
                      ref={input}
                      id="lookup-input"
                      name="app"
                      type="search"
                      placeholder="App name or website"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        if (lookup === "error") {
                          setLookup("idle");
                          setMissingScenario(null);
                          setProblem("");
                          setMessages([]);
                        }
                      }}
                      readOnly={lookup === "running"}
                      required
                      maxLength={240}
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <button
                      className="primary search-button"
                      type="submit"
                      disabled={lookup === "running"}
                    >
                      {lookup === "running" ? (
                        <>
                          <LoaderCircle className="spin" size={17} /> Looking up
                        </>
                      ) : (
                        "Find guide"
                      )}
                    </button>
                  </form>
                  {lookup === "idle" && (
                    <p className="search-help">
                      <Globe size={14} /> New apps are researched live.
                      <button
                        className="sample-lookup"
                        type="button"
                        onClick={() => void run(undefined, notionDocsUrl)}
                      >
                        Try Notion
                      </button>
                    </p>
                  )}
                  {lookup !== "idle" && (
                    <div
                      className={`lookup-status ${lookup === "error" ? "failure" : ""}`}
                    >
                      <div className="lookup-title">
                        {lookup === "running" ? (
                          <Activity size={16} />
                        ) : (
                          <CircleHelp size={16} />
                        )}
                        <strong>
                          {lookup === "running"
                            ? "Researching " + query.trim()
                            : "Lookup needs attention"}
                        </strong>
                        {lookup === "running" && (
                          <button type="button" onClick={cancel}>
                            Cancel
                          </button>
                        )}
                      </div>
                      {!!messages.length && (
                        <ul aria-label="Research activity">
                          {messages.map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      )}
                      {lookup === "error" && (
                        <>
                          <p role="alert">{problem}</p>
                          {missingScenario && (
                            <div
                              className="scenario-options recovery-options"
                              role="group"
                              aria-label={missingScenario.name + " use cases"}
                            >
                              {missingScenario.options.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() =>
                                    choose(missingScenario.id, item.id)
                                  }
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          )}
                          {!missingScenario && !!query.trim() && (
                            <button
                              className="retry"
                              type="button"
                              onClick={() => void run()}
                            >
                              Retry lookup
                            </button>
                          )}
                        </>
                      )}
                      <span className="visually-hidden" aria-live="polite">
                        {lookup === "running"
                          ? messages[messages.length - 1] || "Starting research"
                          : ""}
                      </span>
                    </div>
                  )}
                </div>
                <RouteDiagram />
              </div>
            </section>
            <section
              className="library frame"
              aria-labelledby="library-heading"
            >
              <div className="library-head">
                <div>
                  <h2 id="library-heading" tabIndex={-1}>
                    Guide library
                  </h2>
                  <p>
                    Choose a reviewed guide and explore the route for your use
                    case.
                  </p>
                </div>
                <span className="library-count">
                  <BookOpen size={15} />
                  {library.length} guides
                </span>
              </div>
              <div className="cards">
                {library.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    className="app-card"
                    onClick={() => choose(app.id, app.defaultOption)}
                  >
                    <span className="card-top">
                      <ProviderMark exampleId={app.id} />
                      <span className="card-category">{app.category}</span>
                    </span>
                    <span className="card-title">{app.name}</span>
                    <span className="card-description">{app.description}</span>
                    <span className="card-bottom">
                      <span>
                        <BookOpen size={14} /> Open guide
                      </span>
                      <span>{app.options.length} scenarios</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
      <footer className="footer">
        <div className="frame footer-inner">
          <span>
            <BrandMark />
            Switchboard
          </span>
          <nav aria-label="Project resources">
            <a href={userGuideUrl} target="_blank" rel="noreferrer">
              User guide
            </a>
            <a
              href="https://docs.composio.dev/toolkits/managed-auth"
              target="_blank"
              rel="noreferrer"
            >
              <Link2 size={15} /> Composio OAuth directory
            </a>
            <a
              href="https://github.com/AyushAg1002/switchboard-oauth-fieldguide"
              target="_blank"
              rel="noreferrer"
            >
              Source code
            </a>
          </nav>
        </div>
      </footer>
      {modal === "method" && (
        <Modal title="How guides work" onClose={() => setModal(null)}>
          <div className="method-list">
            <div>
              <Compass />
              <section>
                <h3>Start with the use case</h3>
                <p>
                  Reviewed guides compare two scenarios. An unfamiliar app
                  starts a live search of its public documentation.
                </p>
              </section>
            </div>
            <div>
              <FileCheck2 />
              <section>
                <h3>Follow the evidence</h3>
                <p>
                  Source numbers lead to the documents behind a step. A tested
                  item records what was attempted. An open question marks a gap
                  to confirm with the provider.
                </p>
              </section>
            </div>
            <div>
              <Fingerprint />
              <section>
                <h3>Know who takes over</h3>
                <p>
                  The guide identifies the developer, customer admin, or
                  provider responsible for the next step. Each user grants
                  access to their own account.
                </p>
              </section>
            </div>
          </div>
          <a
            className="text-link help-guide"
            href={userGuideUrl}
            target="_blank"
            rel="noreferrer"
          >
            <BookOpen size={15} /> Read the user guide
          </a>
        </Modal>
      )}
      {modal === "share" && guide && (
        <Modal title="Share this guide" onClose={() => setModal(null)}>
          <p className="dialog-intro">
            {guide.mode === "live"
              ? "This link opens a read-only copy of these findings and their sources."
              : "This link opens the selected use case in the guide library."}
          </p>
          <div className="share-context">
            <Share2 size={16} />
            <div>
              <strong>{guide.name}</strong>
              <span>
                {example?.options.find((o) => o.id === option)?.label ||
                  guide.routeLabel}
              </span>
            </div>
          </div>
          <label className="field-label" htmlFor="shared-url">
            Guide link
          </label>
          <div className="share-field">
            <input
              ref={shareInput}
              id="shared-url"
              readOnly
              value={shareUrl}
              placeholder={shareNote ? "Link unavailable" : "Preparing link…"}
              onFocus={(e) => e.target.select()}
            />
            <button
              type="button"
              className="primary"
              disabled={!shareUrl}
              onClick={async () => {
                const ok = await copyText(shareUrl);
                setCopied(ok);
                setShareNote(
                  ok ? "Link copied." : "Select the URL and copy it manually.",
                );
                if (!ok) {
                  shareInput.current?.focus();
                  shareInput.current?.select();
                }
              }}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}{" "}
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <p
            className={shareNote ? "share-note" : "visually-hidden"}
            role="status"
          >
            {shareNote ||
              (shareUrl
                ? "Guide link ready to copy."
                : "Preparing the guide link.")}
          </p>
        </Modal>
      )}
    </>
  );
}
