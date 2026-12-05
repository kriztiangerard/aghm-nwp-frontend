// The "Notes and Limitations" part of the PDF: short labelled lines and a grid of planning values.
// A flag or limitation that is not recognised here is shown in the engine's own words.

import { formatCategory } from './format-labels'
import { humanizeField, humanizeValue } from './format-assumptions'
import { FLAG_COPY, selectPlanFlags } from './planning-notes'

export interface PdfNote {
  label: string
  text: string
}

export interface PdfAssumption {
  label: string
  value: string
}

export interface PdfNotes {
  equipment: PdfNote[]
  system: PdfNote[]
  regulations: PdfNote[]
  assumptions: PdfAssumption[]
  powerAdvisory: string | null
}

export interface PdfNotesInput {
  vendor: string
  planType: 'CE' | 'HP'
  ledger: unknown[]
  flags: unknown[]
  limitations: string[]
}

const PLAN_NAMES = { CE: 'Cost-Efficient', HP: 'High-Performance' }

function joinList(items: string[]): string {
  if (items.length < 2) return items.join('')
  if (items.length === 2) return items.join(' and ')
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

/** Notes sharing a label are shown as one line. */
function add(list: PdfNote[], label: string, text: string) {
  const existing = list.find((note) => note.label === label)
  if (!existing) list.push({ label, text })
  else if (!existing.text.includes(text)) existing.text += ` ${text}`
}

/** Labels for flags that use the report page's plain wording, matched by code prefix. */
const CODE_LABELS: Array<[RegExp, string]> = [
  [/^GATEWAY_/, 'Gateway'],
  [/^(?:CONTROLLER_)/, 'Controller'],
  [/^TOPOLOGY_/, 'Topology'],
  [/^OPTICS_/, 'Fiber modules'],
  [/^(?:AP_|WIFI_|LARGE_ROOM)/, 'Wi-Fi'],
  [/^CORE_SWITCH/, 'Core switch'],
  [/^(?:ENCLOSURE|RACK_)/, 'Enclosure'],
  [/^BOM_PLAN/, 'Plan'],
  [/^EDGE_DEVICES/, 'Physical connections'],
  [/^Q10_|^CONNECTION_TYPE/, 'Internet connection'],
  [/LOCATION|FUTURE_SITE/, 'Other locations'],
  [/^existing-equipment/, 'Existing equipment'],
  [/^other-devices/, 'Other devices'],
]

/** Flags that a limitation line already states. */
const COVERED_BY_LIMITATION: Record<string, RegExp> = {
  'existing-equipment-advisory':
    /^(?:This is a full greenfield|Existing equipment was reported)/,
  'other-devices-not-sized': /^You listed other devices:/,
  ENCLOSURE_GENERIC: /^The rack or cabinet in the Bill of Materials is a generic size/,
  BOM_PLAN_INCOMPLETE: /^Requirement not met by /,
}

interface LimitationRule {
  match: RegExp
  list: 'equipment' | 'system' | 'regulations'
  label: string
  text: (...parts: string[]) => string
}

const LIMITATION_RULES: LimitationRule[] = [
  {
    match: /^The Bill of Materials covers major network equipment only/,
    list: 'system',
    label: 'Bill of Materials',
    text: () =>
      'Covers major network equipment only; excludes cabling, accessories, and minor installation materials. The gateway provides the firewall, so no separate firewall is priced.',
  },
  {
    match: /^The topology is a logical design only/,
    list: 'system',
    label: 'Logical topology',
    text: () =>
      'Excludes IP addressing, rack elevations, wireless coverage analysis, cable routing, and network simulation.',
  },
  {
    match: /^In the topology, the attachment of devices to switches/,
    list: 'system',
    label: 'Physical connections',
    text: () =>
      'Device-to-switch assignments are illustrative and subject to actual site conditions.',
  },
  {
    match: /^(?:This is a full greenfield replacement estimate|Existing equipment was reported or is unknown)/,
    list: 'system',
    label: 'Existing equipment',
    text: () =>
      'This is a full greenfield replacement estimate. Reusing working cabling or equipment after a site inspection may lower the cost.',
  },
  {
    match: /^The rack or cabinet in the Bill of Materials is a generic size/,
    list: 'system',
    label: 'Enclosure',
    text: () => 'The size is generic; any model with at least that capacity can be used.',
  },
  {
    match: /^The plan assumes one network closet or small wall cabinet on each floor/,
    list: 'system',
    label: 'Network closets',
    text: () =>
      'One per floor is assumed, with the gateway, core switch, and any hardware controller on Floor 1. A site survey may combine closets.',
  },
  {
    match: /^(Floors? .+? (?:is|are) larger than .+)$/,
    list: 'equipment',
    label: 'Floor size',
    text: (line) => line,
  },
  {
    match: /^You listed other devices: "([\s\S]*)"\. They are not counted/,
    list: 'equipment',
    label: 'Other devices',
    text: (devices) =>
      `“${devices}” are not counted in switch ports or the PoE budget; check their connection and power needs.`,
  },
  {
    match: /^The total cost is partial/,
    list: 'equipment',
    label: 'Pricing',
    text: () => 'The total does not include every item.',
  },
  {
    match: /^Requirement not met by .+?: (.+?) — ([\s\S]+)$/,
    list: 'equipment',
    label: 'Not met',
    text: (category, reason) => `${formatCategory(category)}: ${reason}`,
  },
  {
    match: /^The Data Privacy Act of 2012 \(RA 10173\) (likely applies|may apply)/,
    list: 'regulations',
    label: 'Data Privacy Act of 2012 (RA 10173)',
    text: (applies) =>
      `${applies === 'may apply' ? 'May apply' : 'Likely applies'}. This system does not check compliance or give legal advice.`,
  },
  {
    match: /^PCI DSS applies/,
    list: 'regulations',
    label: 'PCI DSS',
    text: () =>
      'Applies if you accept or process payment cards. This system does not check compliance or give legal advice.',
  },
]

function flagNotes(input: PdfNotesInput): PdfNote[] {
  const notes: PdfNote[] = []
  const noPowerDraw: string[] = []

  for (const { code, message } of selectPlanFlags(input.flags, input.vendor, input.planType)) {
    const covering = COVERED_BY_LIMITATION[code]
    if (covering && input.limitations.some((line) => covering.test(line))) continue

    const part = (pattern: RegExp) => message.match(pattern)?.[1]
    const sunsetting = code === 'SKU_SUNSETTING' ? part(/^(.+?) is sunsetting/) : undefined
    const shelf = code === 'DEVICE_NOT_RACK_MOUNTABLE' ? part(/^SKU (.+?) requires/) : undefined
    const noRackSize = code === 'RACK_UNITS_UNKNOWN' ? part(/for SKU (.+?)\.?$/) : undefined
    const noDraw =
      code === 'POWER_DRAW_UNKNOWN' ? part(/^Maximum power draw is unavailable for (.+?)\. /) : undefined

    if (sunsetting) add(notes, sunsetting, 'Sunsetting; verify availability.')
    else if (shelf) add(notes, shelf, 'Requires shelf or wall placement.')
    else if (noRackSize) add(notes, noRackSize, 'Rack size unknown; check that it fits.')
    else if (noDraw) noPowerDraw.push(noDraw)
    else if (code === 'POWER_DRAW_UNKNOWN') add(notes, 'Power specifications', message)
    else if (code === 'UNPRICED_SKUS_EXCLUDED') add(notes, 'Pricing', 'Unpriced SKUs are excluded.')
    else if (code === 'BOM_PARTIAL_PRICE') {
      const skus = part(/selected SKU\(s\): (.+?)\.?$/)
      add(notes, 'Pricing', skus ? `The total excludes unpriced items: ${skus}.` : message)
    } else if (code === 'BOM_PRICE_STALE') {
      add(notes, 'Pricing', 'Some prices may be out of date; confirm them with a supplier.')
    } else if (code === 'OPTICS_COMPATIBILITY_ADVISORY') {
      add(
        notes,
        'Fiber backbone',
        'SFP modules are listed separately. Verify compatibility and quantities through a site survey.',
      )
    } else if (code === 'DEFAULT_VENDOR_NO_COMPLETE_CE_PLAN') {
      add(notes, 'Cost-Efficient plan', 'No complete vendor plan is available.')
    } else if (code === 'DEFAULT_VENDOR_NO_COMPLETE_HP_PLAN') {
      add(notes, 'High-Performance plan', 'No complete vendor plan is available.')
    } else {
      const label = CODE_LABELS.find(([pattern]) => pattern.test(code))?.[1] ?? 'Note'
      add(notes, label, FLAG_COPY[code]?.text(message) ?? message)
    }
  }

  if (noPowerDraw.length > 0) {
    add(
      notes,
      'Power specifications',
      `Maximum power draw is unavailable for ${joinList(noPowerDraw)}. UPS rating may be understated.`,
    )
  }

  return notes
}

interface Entry {
  field: string
  valueUsed: unknown
  reason: string
}

/** The order of the grid; anything else follows in ledger order. */
const FIELD_ORDER = [
  'wireless.standard',
  'wireless.planStandard',
  'wireless.coveragePerFloor',
  'wireless.largeRoomOccupants',
  'wireless.growth',
  'housing',
  'powerProtection.estimatedLoadW',
  'powerProtection.UPS_LOAD_RATIO',
  'powerProtection.minUpsRatingW',
]

const FIELD_LABELS: Record<string, string> = {
  // The values already say "Wi-Fi 6", so these labels do not repeat it.
  'wireless.standard': 'Design standard',
  'wireless.planStandard': 'Standard used instead',
  'wireless.coveragePerFloor': 'Coverage per floor',
  'wireless.largeRoomOccupants': 'Large-room occupants excluded',
  'wireless.growth': 'Wireless growth allowance',
  housing: 'Equipment housing',
  'powerProtection.estimatedLoadW': 'Estimated equipment load',
  'powerProtection.UPS_LOAD_RATIO': 'UPS load ratio',
  'powerProtection.minUpsRatingW': 'Minimum UPS rating',
}

function assumptionValue({ field, valueUsed, reason }: Entry): string {
  if (field === 'wireless.coveragePerFloor' && Array.isArray(valueUsed) && valueUsed.length > 0) {
    return valueUsed.every((count) => count === valueUsed[0])
      ? `${valueUsed[0]} AP${valueUsed[0] === 1 ? '' : 's'}`
      : humanizeValue(field, valueUsed)
  }
  if (field.endsWith('LoadW') || field.endsWith('RatingW')) return `${String(valueUsed)} W`
  if (field === 'housing') {
    const units = reason.match(/Required (\d+)U/)?.[1]
    return `${humanizeValue(field, valueUsed)}${units ? ` (${units}U required)` : ''}`
  }
  return humanizeValue(field, valueUsed)
}

function assumptionGrid(entries: Entry[], planType: 'CE' | 'HP'): PdfAssumption[] {
  const rank = ({ field }: Entry) => {
    const index = FIELD_ORDER.indexOf(field)
    return index === -1 ? FIELD_ORDER.length : index
  }

  return [...entries]
    .sort((a, b) => rank(a) - rank(b))
    .flatMap((entry) => {
      const { field, valueUsed, reason } = entry

      // The assumed layout is already a System Limitations line.
      if (field === 'topology.attachment') return []

      // Of the vendor-suggestion entries, only the price tier and this plan's pick are values.
      if (field.startsWith('defaultVendor.')) {
        if (field === 'defaultVendor.preferredTier') {
          return [{ label: 'Preferred price tier', value: humanizeValue(field, valueUsed) }]
        }
        return field === `defaultVendor.${planType}`
          ? [{ label: `Suggested ${PLAN_NAMES[planType]} vendor`, value: humanizeValue(field, valueUsed) }]
          : []
      }

      const floor = reason.match(/^Floor (\d+) closet:/)?.[1]
      const label = FIELD_LABELS[field] ?? humanizeField(field)
      return [{ label: floor ? `${label} (Floor ${floor})` : label, value: assumptionValue(entry) }]
    })
}

export function buildPdfNotes(input: PdfNotesInput): PdfNotes {
  const entries: Entry[] = input.ledger.flatMap((item) => {
    const { field, valueUsed, reason } = (item ?? {}) as Record<string, unknown>
    return typeof field === 'string'
      ? [{ field, valueUsed, reason: typeof reason === 'string' ? reason : '' }]
      : []
  })

  const lists = {
    equipment: flagNotes(input),
    system: [] as PdfNote[],
    regulations: [] as PdfNote[],
  }

  for (const line of input.limitations) {
    // Assumptions repeated as limitations are in the grid.
    if (line.startsWith('Default or estimate used: ')) continue

    const rule = LIMITATION_RULES.find((candidate) => candidate.match.test(line))
    if (!rule) {
      add(lists.system, 'Note', line)
      continue
    }

    // The flag naming the unpriced items already says the total is partial.
    if (rule.label === 'Pricing' && lists.equipment.some((note) => note.label === 'Pricing' && note.text.includes('total excludes'))) {
      continue
    }

    add(lists[rule.list], rule.label, rule.text(...(line.match(rule.match)?.slice(1) ?? [])))
  }

  const ratio = entries.find((entry) => entry.field === 'powerProtection.UPS_LOAD_RATIO')?.valueUsed

  return {
    ...lists,
    assumptions: assumptionGrid(entries, input.planType),
    powerAdvisory:
      typeof ratio === 'number'
        ? `The ${Math.round(ratio * 100)}% UPS load ratio is an unverified planning assumption. Confirm the appropriate rating against manufacturer specifications.`
        : null,
  }
}
