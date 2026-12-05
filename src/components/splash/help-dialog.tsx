import { Dialog } from '@base-ui/react/dialog'
import { CircleQuestionMark, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

// TODO: placeholder content. Replace with the final questions and answers.
const QUESTIONS = [
  {
    question: 'What is PlanNet?',
    answer: 'Placeholder answer: a short description of the tool goes here.',
  },
  {
    question: 'What information do I need before I start?',
    answer: 'Placeholder answer: the details to prepare go here.',
  },
  {
    question: 'How long does it take?',
    answer: 'Placeholder answer: the expected time goes here.',
  },
  {
    question: 'Are my results saved?',
    answer: 'Placeholder answer: how answers and results are kept goes here.',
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
            <CircleQuestionMark aria-hidden="true" className="size-5" />
          </Button>
        }
      />

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60" />

        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border bg-background shadow-xl">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
            <Dialog.Title className="text-sm font-semibold">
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

          <dl className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {QUESTIONS.map(({ question, answer }) => (
              <div key={question}>
                <dt className="text-sm font-medium text-foreground">{question}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {answer}
                </dd>
              </div>
            ))}
          </dl>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
