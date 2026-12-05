import {
  Boxes,
  Check,
  CircuitBoard,
  Fingerprint,
  Globe,
  ShieldCheck,
  Waypoints,
} from "lucide-react";

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <img alt="" src="./favicon.svg" width="35" height="35" />
    </span>
  );
}

export function ProviderMark({
  id,
  name,
  small = false,
}: {
  id: string;
  name: string;
  small?: boolean;
}) {
  const key = (id + name).toLowerCase();
  const style = key.includes("slack")
    ? "slack"
    : key.includes("drive")
      ? "drive"
      : key.includes("shopify")
        ? "shopify"
        : "other";
  return (
    <span
      className={`provider-mark mark-${style} ${small ? "small" : ""}`}
      aria-hidden="true"
    >
      {style === "slack" && (
        <span className="slack-symbol">
          {[0, 1, 2, 3].map((i) => (
            <i key={i} style={{ transform: `rotate(${90 * i}deg)` }} />
          ))}
        </span>
      )}
      {style === "drive" && (
        <span className="drive-symbol">
          <i />
          <i />
          <i />
        </span>
      )}
      {style === "shopify" && (
        <span className="shop-symbol">
          <i />
          <b>S</b>
        </span>
      )}
      {style === "other" && <Globe size={small ? 19 : 26} strokeWidth={1.65} />}
    </span>
  );
}

export function RouteDiagram() {
  return (
    <figure
      className="route-diagram"
      aria-label="OAuth connection path. An agent can use a managed client or its own client. Both routes lead to user consent."
    >
      <div className="diagram-grid" aria-hidden="true" />
      <div className="diagram-inner" aria-hidden="true">
        <div className="diagram-dot d1" />
        <div className="diagram-dot d2" />
        <div className="diagram-dot d3" />
        <div className="diagram-dot d4" />
        <div className="trace trace-input" />
        <div className="trace trace-top-left" />
        <div className="trace trace-bottom-left" />
        <div className="trace trace-top-right" />
        <div className="trace trace-bottom-right" />
        <div className="trace trace-output" />
        <span className="diagram-node node-agent">
          <span className="diagram-icon">
            <Boxes size={24} strokeWidth={1.6} />
          </span>
          <b>Your agent</b>
        </span>
        <span className="diagram-switch top-switch">
          <CircuitBoard size={17} strokeWidth={1.7} />
          <b>Managed client</b>
        </span>
        <span className="diagram-switch bottom-switch">
          <Waypoints size={17} strokeWidth={1.7} />
          <b>Your client</b>
        </span>
        <span className="diagram-node node-consent">
          <span className="diagram-icon">
            <Fingerprint size={25} strokeWidth={1.7} />
            <i>
              <Check size={9} strokeWidth={3} />
            </i>
          </span>
          <b>User consent</b>
        </span>
      </div>
      <figcaption>
        <ShieldCheck size={15} strokeWidth={1.8} /> Each user authorizes their
        own connection.
      </figcaption>
    </figure>
  );
}
