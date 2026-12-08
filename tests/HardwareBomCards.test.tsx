import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import HardwareBomCards from "../src/components/report/HardwareBomCards";
import type { NetworkPlanData } from "../src/components/comparison/types";
import type { ReportViewModel } from "../src/lib/report/report-view-model";

// NWP-REPORT-003 criteria, on the hardware and BOM cards that replaced BomTable
// (the report page's "Recommended hardware and Bill of Materials" section).

afterEach(() => {
  cleanup();
});

type Bom = ReportViewModel["bom"];

// The cards only use the plan for the details panel; no topology means no graph.
const plan = { bom: [], topology: null, currency: "PHP" } as unknown as NetworkPlanData;

const renderCards = (bom: Bom) => render(<HardwareBomCards bom={bom} plan={plan} />);

const mockBom: Bom = {
  currency: "PHP",
  lines: [
    {
      category: "gateway",
      sku: "ER605",
      name: "Omada ER605 Gateway",
      vendor: "TP-Link Omada",
      qty: 2,
      unitPrice: 3500,
      lineTotal: 7000,
      status: "ACTIVE",
      isGeneric: false,
      priceSource: "manual",
      isStale: false,
      priceUpdatedAt: "2026-11-14",
    },
  ],
  total: 7000,
  totalIsPartial: false,
};

const card = () => screen.getByRole("article");

describe("NWP-REPORT-003: hardware and BOM cards", () => {
  it("AC 1: displays required fields and estimated total in BOM currency", () => {
    renderCards(mockBom);

    const item = card();
    expect(within(item).getByText("Omada ER605 Gateway")).toBeTruthy();
    expect(item.textContent).toContain("Gateway · TP-Link Omada");
    expect(within(item).getByText("SKU: ER605")).toBeTruthy();
    expect(within(item).getByText("Qty: 2")).toBeTruthy();
    expect(within(item).getByText("PHP 3,500.00 × 2")).toBeTruthy();
    expect(within(item).getByText("PHP 7,000.00")).toBeTruthy();

    expect(screen.getByText("Estimated total")).toBeTruthy();
    // Line total on the card, and the estimated total below the cards.
    expect(screen.getAllByText("PHP 7,000.00")).toHaveLength(2);
  });

  it("AC 4: shows a stale price badge and last verified date", () => {
    renderCards({
      ...mockBom,
      lines: [{ ...mockBom.lines[0], isStale: true, priceUpdatedAt: "2026-11-10" }],
    });

    expect(screen.getByText("Stale")).toBeTruthy();
    expect(screen.getByText("Last verified: 10 Nov 2026")).toBeTruthy();
  });

  it("AC 4: does not show stale price information for current prices", () => {
    renderCards(mockBom);

    expect(screen.queryByText("Stale")).toBeNull();
    expect(screen.queryByText(/Last verified:/)).toBeNull();
  });

  it("AC 5: displays Synced for synchronized prices", () => {
    renderCards({ ...mockBom, lines: [{ ...mockBom.lines[0], priceSource: "synchronized" }] });

    expect(screen.getByText("Synced")).toBeTruthy();
    expect(screen.queryByText("Manual")).toBeNull();
  });

  it("AC 5: displays Manual for manual prices", () => {
    renderCards(mockBom);

    expect(screen.getByText("Manual")).toBeTruthy();
    expect(screen.queryByText("Synced")).toBeNull();
  });

  it("AC 5: does not guess a price source when absent", () => {
    renderCards({ ...mockBom, lines: [{ ...mockBom.lines[0], priceSource: undefined }] });

    expect(screen.queryByText("Synced")).toBeNull();
    expect(screen.queryByText("Manual")).toBeNull();
  });

  it("AC 6: marks sunsetting equipment", () => {
    renderCards({ ...mockBom, lines: [{ ...mockBom.lines[0], status: "SUNSETTING" }] });

    expect(screen.getByText("Sunsetting")).toBeTruthy();
    expect(screen.queryByText("Confirm availability before purchase.")).toBeNull();
  });

  it("AC 6: does not show a sunsetting badge for active equipment", () => {
    renderCards(mockBom);

    expect(screen.queryByText("Sunsetting")).toBeNull();
  });

  it("AC 7: labels generic enclosures without claiming a vendor model", () => {
    renderCards({
      ...mockBom,
      lines: [
        {
          ...mockBom.lines[0],
          isGeneric: true,
          name: "Example Vendor Rack Model",
          vendor: "Example Vendor",
        },
      ],
    });

    expect(screen.getAllByText("Generic enclosure").length).toBeGreaterThan(0);
    expect(card().textContent).toContain("Not specified");
    expect(screen.queryByText("Example Vendor Rack Model")).toBeNull();
    expect(card().textContent).not.toContain("Example Vendor");
  });

  it("AC 7: preserves product names and vendors for non-generic equipment", () => {
    renderCards(mockBom);

    expect(screen.getByText("Omada ER605 Gateway")).toBeTruthy();
    expect(card().textContent).toContain("TP-Link Omada");
    expect(screen.queryByText("Generic enclosure")).toBeNull();
  });

  it("AC 13: displays firewall as Firewall", () => {
    renderCards({ ...mockBom, lines: [{ ...mockBom.lines[0], category: "firewall" }] });

    expect(card().textContent).toContain("Firewall · TP-Link Omada");
  });

  it("AC 13: title-cases unknown categories without crashing", () => {
    renderCards({ ...mockBom, lines: [{ ...mockBom.lines[0], category: "custom_network_device" }] });

    expect(card().textContent).toContain("Custom Network Device");
  });

  it("AC 2: shows Price on request and partial total for an unpriced item", () => {
    renderCards({
      ...mockBom,
      lines: [{ ...mockBom.lines[0], unitPrice: null, lineTotal: null }],
      total: 0,
      totalIsPartial: false,
    });

    expect(within(card()).getByText("Price on request")).toBeTruthy();
    expect(screen.getByText("Partial total")).toBeTruthy();
  });

  it("AC 3: labels the total partial when totalIsPartial is true", () => {
    renderCards({ ...mockBom, totalIsPartial: true });

    expect(screen.getByText("Partial total")).toBeTruthy();
    expect(
      screen.getByText(
        "This estimate may be incomplete due to unavailable equipment prices or unmet network requirements. Final equipment cost may be higher.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Estimated total")).toBeNull();
  });

  it("AC 3: keeps Estimated total for a complete, fully priced BOM", () => {
    renderCards(mockBom);

    expect(screen.getByText("Estimated total")).toBeTruthy();
    expect(screen.queryByText("Partial total")).toBeNull();
  });

  it("AC 10: displays numbered safe price reference links", () => {
    renderCards({
      ...mockBom,
      lines: [
        {
          ...mockBom.lines[0],
          priceReferences: ["https://example.com/price-one", "http://example.com/price-two"],
        },
      ],
    });

    const reference1 = screen.getByRole("link", { name: "Reference 1" });
    const reference2 = screen.getByRole("link", { name: "Reference 2" });

    expect(reference1.getAttribute("href")).toBe("https://example.com/price-one");
    expect(reference2.getAttribute("href")).toBe("http://example.com/price-two");

    for (const link of [reference1, reference2]) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    }
  });

  it("AC 10: excludes unsafe and invalid URLs", () => {
    renderCards({
      ...mockBom,
      lines: [
        {
          ...mockBom.lines[0],
          priceReferences: [
            "javascript:alert(1)",
            "not-a-url",
            "https://example.com/valid",
            "ftp://example.com/file",
          ],
        },
      ],
    });

    const links = screen.getAllByRole("link");

    expect(links).toHaveLength(1);
    expect(links[0].textContent).toBe("Reference 1");
    expect(links[0].getAttribute("href")).toBe("https://example.com/valid");
  });

  it("AC 10: displays no reference links when references are absent", () => {
    renderCards(mockBom);

    expect(screen.queryByRole("link")).toBeNull();
  });
});
