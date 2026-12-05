import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'

const QUESTIONS = [
  {
    question: 'What is PlanNet?',
    answer: [
      'A planning tool for small and medium-sized businesses. You answer questions about your site, and it suggests the network equipment you may need.',
    ],
  },
  {
    question: 'What should I prepare before I start?',
    answer: ['A rough idea is enough for most of these:'],
    points: [
      'Number of people, floors and sites',
      'Size of your space',
      'Internet speed',
      'Devices you will connect, such as laptops, phones and cameras',
      'What your team uses the network for',
      'Your budget',
    ],
  },
  {
    question: 'What will I get?',
    answer: ['Two plans to compare, Cost-Efficient and High-Performance. For the plan you choose, you get:'],
    points: [
      'A list of equipment (bill of materials)',
      'Estimated costs in pesos',
      'A diagram of how the equipment connects (logical topology)',
      'A report you can download as PDF, and the equipment list as CSV',
    ],
  },
  {
    question: 'Are my answers and results saved?',
    answer: [
      'Your answers stay in this browser tab, so refreshing the questionnaire keeps them. Closing the tab clears them.',
      'Your results are not saved. Download your report before you refresh or close the page.',
    ],
  },
  {
    question: 'Are the prices final?',
    answer: [
      'No. They are estimates for planning and budgeting, not a quote. Confirm prices and availability with a distributor before you buy.',
    ],
  },
  {
    question: 'Why is a plan incomplete or showing a warning?',
    answer: [
      'Sometimes a vendor has no product that meets all your requirements. The plan tells you what is not met. Try another vendor, or ask a network professional.',
    ],
  },
  {
    question: 'Can I install the network straight from the plan?',
    answer: [
      'No. It is a starting point, not a deployment-ready design. A qualified professional should do a site survey and handle the installation.',
    ],
  },
]

export function HelpDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            aria-label="Help and common questions"
            className="size-10! border-black! bg-transparent! text-black! hover:bg-black! hover:text-white! dark:border-white! dark:text-white! dark:hover:bg-white! dark:hover:text-black!"
          >
            {/* A plain question mark; drawn here so it has no surrounding circle. */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M8 8a4 4 0 1 1 6 3.5c-1.2.7-2 1.5-2 3v.5" />
              <path d="M12 20h.01" />
            </svg>
          </Button>
        }
      />

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60" />

        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[min(85dvh,48rem)] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border bg-background shadow-xl">
          <div className="flex items-center justify-between gap-3 border-b px-5 py-4 sm:px-8">
            <Dialog.Title className="font-heading text-xl font-semibold tracking-tight sm:text-2xl">
              Common questions
            </Dialog.Title>

            <Dialog.Close
              render={
                <Button variant="ghost" size="icon" aria-label="Close help">
                  <X className="h-4 w-4" />
                </Button>
              }
            />
          </div>

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
            {QUESTIONS.map(({ question, answer, points }) => (
              <section key={question}>
                <h3 className="font-heading text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                  {question}
                </h3>
                <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {answer.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {points && (
                    <ul className="list-disc space-y-1 pl-5">
                      {points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
