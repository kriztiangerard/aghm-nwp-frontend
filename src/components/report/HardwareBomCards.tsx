import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ReportBomLine, ReportViewModel } from "@/lib/report/report-view-model";
import { formatCategory, formatFirewallNote } from "@/lib/report/format-labels";
import type { NetworkPlanData } from "@/components/comparison/types";
import { toFlowGraph } from "@/components/topology/adapter";
import { buildNodeDetails, type NodeDetails } from "@/components/topology/node-details";
import { NodeDetailsSheet } from "@/components/topology/node-details-sheet";
import type { FlowNodeData } from "@/components/topology/types";

/**
 * Final Report: the recommended hardware and the Network Equipment Bill of Materials in one list.
 *
 * Each card is one BOM line: model, category, vendor, SKU and quantity (the hardware list), with the
 * estimated unit price, line total and price badges (the BOM, FR BOM 2 and 5–6). The firewall row and
 * the estimated total follow the cards. The PDF and CSV keep the BOM table.
 *
 * Clicking a card opens the same details panel as clicking the device in the topology.
 */

type Bom = ReportViewModel["bom"];

const WARN = "text-amber-700 dark:text-amber-400";

function formatMoney(value: number | null, currency: string): string {
  if (value === null || !Number.isFinite(value)) return "Price on request";

  return `${currency} ${value.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatVerifiedDate(value: string): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return value;

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return value;

  return `${day} ${months[month - 1]} ${match[1]}`;
}

function isValidReferenceUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Frontend BOM categories are display names ("Access Point"); topology roles are snake_case. */
const normalise = (value: string | undefined) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

/**
 * The topology node for a BOM line, so the panel shows what the diagram shows (including built-in
 * firewall or controller notes). A line with no node (an enclosure) gets a node built from the line.
 */
function nodeDataForLine(line: ReportBomLine, nodes: FlowNodeData[]): FlowNodeData {
  const sameSku = nodes.filter((node) => node.sku === line.sku);
  const match =
    sameSku.find((node) => normalise(node.role) === normalise(line.category)) ??
    sameSku.find((node) => !node.integratedWith) ??
    sameSku[0];

  return (
    match ?? {
      role: normalise(line.category) || "device",
      label: line.name,
      name: line.name,
      sku: line.sku,
      qty: line.qty,
      status: line.status,
    }
  );
}

function PriceBadges({ line }: { line: ReportBomLine }) {
  if (line.priceSource !== "synchronized" && line.priceSource !== "manual" && !line.isStale) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-1">
      {line.priceSource === "synchronized" && (
        <Badge variant="secondary" className="text-[10px]">
          Synced
        </Badge>
      )}
      {line.priceSource === "manual" && (
        <Badge variant="secondary" className="text-[10px]">
          Manual
        </Badge>
      )}
      {line.isStale && (
        <Badge variant="outline" className={`text-[10px] ${WARN}`}>
          Stale
        </Badge>
      )}
    </div>
  );
}

function HardwareCard({
  line,
  currency,
  onOpen,
}: {
  line: ReportBomLine;
  currency: string;
  onOpen: () => void;
}) {
  const priced = line.unitPrice !== null && Number.isFinite(line.unitPrice);
  const references = (line.priceReferences ?? []).filter(isValidReferenceUrl);
  const title = line.isGeneric ? "Generic enclosure" : line.name;

  return (
    <article className="relative flex flex-col rounded-lg border bg-card p-4 transition-colors focus-within:ring-2 focus-within:ring-ring hover:border-primary/50 hover:bg-muted/30">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-medium">
          {/* The whole card is the click target; the links below sit above it. */}
          <button
            type="button"
            onClick={onOpen}
            aria-haspopup="dialog"
            className="text-left after:absolute after:inset-0 after:rounded-lg after:content-[''] focus-visible:outline-none"
          >
            {title}
            <span className="sr-only">: show details</span>
          </button>
        </h3>
        <span className="rounded-full bg-muted px-2 py-1 text-xs">Qty: {line.qty}</span>
      </div>

      <p className="mt-1 text-sm text-muted-foreground">
        {formatCategory(line.category)} · {line.isGeneric ? "Not specified" : line.vendor}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">SKU: {line.sku}</p>

      {/* Same badge styles and order as the comparison page. */}
      {(line.isGeneric || line.status === "SUNSETTING") && (
        <div className="mt-2 flex flex-wrap gap-1">
          {line.isGeneric && (
            <Badge variant="outline" className="text-[10px]">
              Generic
            </Badge>
          )}
          {line.status === "SUNSETTING" && (
            <Badge variant="outline" className={`text-[10px] ${WARN}`}>
              <AlertTriangle aria-hidden="true" />
              <span>Sunsetting</span>
            </Badge>
          )}
        </div>
      )}

      <div className="mt-auto border-t pt-3">
        <div className="mt-1 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
          <div>
            <p className="text-xs text-muted-foreground">
              {priced ? `${formatMoney(line.unitPrice, currency)} × ${line.qty}` : "Estimated unit price"}
            </p>
            <p className="text-lg font-semibold">
              {priced ? formatMoney(line.lineTotal, currency) : "Price on request"}
            </p>
          </div>
          {/* Price statuses sit beside the price, or below it on a narrow card. */}
          <PriceBadges line={line} />
        </div>

        {line.isStale && line.priceUpdatedAt && (
          <p className="mt-1 text-[10px] text-muted-foreground">
            Last verified: {formatVerifiedDate(line.priceUpdatedAt)}
          </p>
        )}

        {references.length > 0 && (
          <div className="relative z-10 mt-2 flex flex-wrap gap-3">
            {references.map((url, index) => (
              <a
                key={`${url}-${index}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-primary-text underline underline-offset-2"
              >
                Reference {index + 1}
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

export default function HardwareBomCards({
  bom,
  plan,
}: {
  bom: Bom;
  plan: NetworkPlanData;
}) {
  const [details, setDetails] = useState<NodeDetails | null>(null);

  // The same graph the topology draws, for the details panel.
  const nodes = useMemo(() => {
    const graph = toFlowGraph({ bom: plan.bom, topology: plan.topology });
    return graph.status === "available" ? graph.nodes.map((node) => node.data) : [];
  }, [plan.bom, plan.topology]);

  const firewallNote = formatFirewallNote(bom.lines);
  const partial = bom.totalIsPartial || bom.lines.some((line) => line.unitPrice === null);

  if (bom.lines.length === 0) {
    return <p className="text-sm text-muted-foreground">No recommended hardware items were provided.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {bom.lines.map((line, index) => (
          <HardwareCard
            key={`${line.sku}-${index}`}
            line={line}
            currency={bom.currency}
            onOpen={() =>
              setDetails(buildNodeDetails(nodeDataForLine(line, nodes), plan.bom, plan.currency))
            }
          />
        ))}
      </div>

      {firewallNote && (
        <p className="rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">
          {firewallNote}. Shown as its own node in the topology; not a separate line or price.
        </p>
      )}

      <div className="rounded-xl border bg-card px-5 py-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              {/* Same wording as the comparison page and the CSV (NWP-REPORT-003 AC3). */}
              {partial ? "Partial total" : "Estimated total"}
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight">{formatMoney(bom.total, bom.currency)}</p>
          </div>
          <p className="text-xs text-muted-foreground">Network equipment only; cabling and materials not included.</p>
        </div>
        {partial && (
          <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
            This estimate may be incomplete due to unavailable equipment prices or unmet network requirements.
            Final equipment cost may be higher.
          </p>
        )}
      </div>

      <NodeDetailsSheet details={details} onClose={() => setDetails(null)} />
    </div>
  );
}
