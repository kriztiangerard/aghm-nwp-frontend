import { mapFormToNetworkConfiguration } from '../../lib/network-config-mapper'
import { closeOpenSelectPortals } from '../../lib/closeOpenSelectPortals'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom' // NWP-COMPARE-002
import {
  FormProvider,
  useForm,
  type FieldPath,
} from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// shadcn components
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { MultiStepLoader } from '@/components/ui/multi-step-loader'
import {
  Card,
  CardContent,
  CardHeader,
} from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

import ProjectBasics from './ProjectBasics'
import PhysicalSpace from './PhysicalSpace'
import ExistingEnvironment from './ExistingEnvironment'
import InternetConnection from './InternetConnection'
import Devices from './Devices'
import NetworkSetupPreferences from './NetworkSetupPreferences'
import BudgetBusinessContext from './BudgetBusinessContext'
import OverallSummary from './OverallSummary'
import SummaryPanel from './SummaryPanel'

import { questionnaireSchema } from '../../schemas/questionnaireSchema'
import { SECTION_TITLES } from '../../lib/summary'

// NWP-COMPARE-002
import { usePlanResult } from '../comparison/plan-result-context'
import { useSelectedPlan } from '../comparison/selected-plan-context'
import { adaptEngineResponse } from '../comparison/adapt-engine-response'
import type { PlanResult } from '../comparison/plan-result-context'
import { ENGINE_STEPS, ENGINE_STEP_DURATION_MS } from './engine-steps' //for the multi-step loader
import {
  readQuestionnaireDraft,
  saveQuestionnaireDraft,
} from '@/lib/questionnaireDraftStorage'

const sectionSteps = [
  ProjectBasics,
  PhysicalSpace,
  ExistingEnvironment,
  InternetConnection,
  Devices,
  NetworkSetupPreferences,
  BudgetBusinessContext,
  OverallSummary,
] as const

const sectionKeys = Object.keys(SECTION_TITLES) as Array<keyof typeof SECTION_TITLES>

const steps = [...sectionSteps]

const fullSchema = questionnaireSchema

type FormInput = z.input<typeof fullSchema>
type FormOutput = z.output<typeof fullSchema>
type FormField = FieldPath<FormInput>

function Questionnaire() {
  const location = useLocation()
  const [submitError, setSubmitError] = useState<string | null>(null)
  // True from the Generate click until the loader has finished and we navigate away.
  const [isGenerating, setIsGenerating] = useState(false)
  // True once the engine has answered; tells the loader to finish its remaining steps.
  const [isRequestDone, setIsRequestDone] = useState(false)
  const pendingResult = useRef<PlanResult | null>(null)

  // NWP-COMPARE-002
  const navigate = useNavigate()
  const { questionnaireDraft, setQuestionnaireDraft, setResult } = usePlanResult()
  const { clear: clearSelected } = useSelectedPlan()

  // Coming back from the comparison page: reopen on the summary with the answers in memory.
  // Otherwise (a refresh, for example) restore what this tab saved in sessionStorage.
  const returnToSummary =
    location.state?.returnToSummary === true && questionnaireDraft !== null
  const [savedDraft] = useState(readQuestionnaireDraft)
  const [currentStep, setCurrentStep] = useState(
    returnToSummary
      ? steps.length - 1
      : Math.min(savedDraft?.step ?? 0, steps.length - 1),
  )

  const sectionHeadingRef = useRef<HTMLHeadingElement>(null)
  const isInitialRender = useRef(true)

  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(fullSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldUnregister: false,

    defaultValues: returnToSummary && questionnaireDraft ? questionnaireDraft : {
      businessContext: {},
      ...(savedDraft?.values as Partial<FormInput> | undefined),
      preferences: {
        ...(savedDraft?.values.preferences as object | undefined),
        applications: {
          videoConferencing: false,
          voipCalls: false,
          posPayment: false,
          cloudStorage: false,
          businessSoftware: false,
          videoStreaming: false,
          securityCameraViewing: false,
          basicBrowsingEmail: false,
          otherEnabled: false,
          other: '',
          ...(savedDraft?.values.preferences as { applications?: object } | undefined)
            ?.applications,
        },
      } as FormInput['preferences'],
    },
  })

  // Save the answers and step for this tab as they change. Results are never saved.
  const { watch, getValues } = form
  useEffect(() => {
    // Nothing to save until the user has answered something or moved on.
    if (currentStep > 0 || readQuestionnaireDraft()) {
      saveQuestionnaireDraft(currentStep, getValues())
    }

    const subscription = watch((_, { name }) => {
      if (name) saveQuestionnaireDraft(currentStep, getValues())
    })
    return () => subscription.unsubscribe()
  }, [currentStep, watch, getValues])

  const { isSubmitting } = form.formState
  const CurrentSection = steps[currentStep]
  const currentSectionKey = currentStep < sectionKeys.length ? sectionKeys[currentStep] : undefined
  const totalSteps = steps.length

  useEffect(() => {
    if (typeof document !== 'undefined') {
      closeOpenSelectPortals(document)
      const active = document.activeElement
      if (active instanceof HTMLElement) {
        active.blur()
      }
    }

    if (isInitialRender.current) {
      isInitialRender.current = false
      return
    }

    sectionHeadingRef.current?.focus()
  }, [currentStep])

  const showSummaryPanel = currentStep < totalSteps - 1
  const mainGridClass = showSummaryPanel
    ? 'lg:grid-cols-[minmax(15rem,0.8fr)_minmax(0,1.4fr)] lg:gap-12'
    : 'lg:grid-cols-1 lg:justify-center'

  /*
   * Paths aligned strictly with schema key locations:
   * Step 1 uses `project.*` namespace.
   */
  const fieldsByStep: FormField[][] = [
    // Step 1 - Project Basics
    [
      'project.name' as FormField,
      'project.numberOfSites' as FormField,
      'project.totalUsers' as FormField,
    ],

    // Step 2 - Physical Space
    [
      'physicalSpace.numberOfFloors' as FormField,
      'physicalSpace.floorAreaPerFloor' as FormField,
      'physicalSpace.roomsPerFloor' as FormField,
      'physicalSpace.largeGroupRooms.hasLargeGroupRooms' as FormField,
    ],

    // Step 3 - Existing Environment
    ['existingNetwork' as FormField],

    // Step 4 - Internet Connection
    ['internet' as FormField],

    // Step 5 - Devices
    ['devices' as FormField],

    // Step 6 - Network Setup Preferences
    ['preferences' as FormField],

    // Step 7 - Budget / Business Context
    ['businessContext' as FormField],
  ]

  const handleNext = async () => {
    closeOpenSelectPortals(typeof document !== 'undefined' ? document : null)
    setSubmitError(null)
    form.clearErrors()

    const currentFields = [...fieldsByStep[currentStep]]

    // Dynamically validate details array only if large rooms are selected in Step 2
    if (
      currentStep === 1 &&
      form.getValues(
        'physicalSpace.largeGroupRooms.hasLargeGroupRooms' as FormField,
      ) === true
    ) {
      currentFields.push(
        'physicalSpace.largeGroupRooms.rooms' as FormField,
      )
    }

    const isValid = await form.trigger(currentFields, {
      shouldFocus: true,
    })

    if (!isValid) {
      return
    }

    if (currentStep < steps.length - 1) {
      setCurrentStep((step) => step + 1)
    }
  }

  const handleBack = () => {
    closeOpenSelectPortals(typeof document !== 'undefined' ? document : null)
    setSubmitError(null)
    form.clearErrors()

    if (currentStep > 0) {
      setCurrentStep((step) => step - 1)
    }
  }

  // Runs only after validation passes, and only from the Generate button.
  // The loader is tied to isGenerating (not to formState.isSubmitting, which is also
  // true while validation runs), so it never shows on validation errors or when
  // returning to the summary. On success we do NOT navigate here: the loader first
  // finishes its steps, then calls handleLoaderComplete.
  const onSubmit = async (data: FormOutput) => {
    setIsGenerating(true)
    setIsRequestDone(false)
    pendingResult.current = null

    let planResult: PlanResult | null = null
    try {
      planResult = await generate(data)
    } finally {
      if (!planResult) setIsGenerating(false)
    }

    if (planResult) {
      pendingResult.current = planResult
      setIsRequestDone(true)
    }
  }

  // The summary has no fields to show errors on. A restored draft can still hold
  // an invalid large-room answer, so send the user back to that step.
  const onInvalid = (errors: typeof form.formState.errors) => {
    if (errors.physicalSpace) setCurrentStep(1)
  }

  // NWP-COMPARE-002: store the generated plans in memory (no storage, no router
  // state), drop any previous selection, then go to the comparison page.
  const handleLoaderComplete = () => {
    const planResult = pendingResult.current
    pendingResult.current = null
    if (!planResult) {
      setIsGenerating(false)
      return
    }
    setResult(planResult)
    clearSelected()
    navigate('/comparison')
    setIsGenerating(false)
  }

  const generate = async (data: FormOutput): Promise<PlanResult | null> => {
    closeOpenSelectPortals(typeof document !== 'undefined' ? document : null)
    setSubmitError(null)
    setQuestionnaireDraft(data)

    const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
    const apiUrl = configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:8000' : '')

    if (!apiUrl) {
      // show a clear error to the user instead of sending the request
      throw new Error('VITE_API_URL is not configured for this build.')
    }

    const payload = mapFormToNetworkConfiguration(data)
    const requestUrl = `${apiUrl.replace(/\/$/, '')}/generate`

    try {
      const response = await fetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      const responseText = await response.text()
      let responseBody: unknown = responseText

      try {
        responseBody = JSON.parse(responseText)
      } catch {
        // Response body is not JSON; keep the plain text for debugging.
      }

      if (!response.ok) {
        console.error(`[Questionnaire] API request failed: HTTP ${response.status}`)
        setSubmitError('Unable to submit your questionnaire. Please check your connection and try again.')
        return null
      }

      try {
        return adaptEngineResponse(responseBody, data)
      } catch (adaptError) {
        console.error('[Questionnaire] Unexpected response shape:', adaptError)
        setSubmitError('We received an unexpected response. Please try again.')
        return null
      }
    } catch (error) {
      const fetchError = error instanceof Error ? error : new Error('Unknown fetch error')

      console.error('[Questionnaire] API request failed:', fetchError.message)

      setSubmitError('Unable to submit your questionnaire. Please check your connection and try again.')
      return null
    }
  }

  return (
    <FormProvider {...form}>
        <MultiStepLoader
          loadingStates={ENGINE_STEPS}
          loading={isGenerating}
          done={isRequestDone}
          onComplete={handleLoaderComplete}
          duration={ENGINE_STEP_DURATION_MS}
          loop={false}
        />
      <main className="fade-in min-h-screen bg-muted/30 px-4 py-8 max-lg:pb-28 sm:px-8 sm:py-12">
        <div className={`mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-8 ${mainGridClass}`}>
          {showSummaryPanel && <SummaryPanel sectionKey={currentSectionKey} />}

          <Card className={`flex flex-col overflow-hidden lg:h-[calc(100dvh-6rem)] lg:min-h-[36rem] ${!showSummaryPanel ? 'mx-auto w-full max-w-5xl' : ''}`}>
            <form
              // Never submit natively (Enter key, button type swaps). Generation starts
              // only from the Generate button's click handler below.
              onSubmit={(event) => event.preventDefault()}
              className="flex min-h-0 flex-1 flex-col lg:h-full"
              aria-labelledby="questionnaire-title"
            >
              <CardHeader className="shrink-0">
                <h1
                  id="questionnaire-title"
                  className="text-2xl font-bold tracking-tight"
                >
                  Tell us more about your project.
                </h1>

                <div className="space-y-2 pt-2">
                  <Progress
                    value={
                      ((currentStep + 1) / totalSteps) * 100
                    }
                    aria-label={`Step ${currentStep + 1} of ${totalSteps}`}
                  />

                  <p
                    className="text-sm text-muted-foreground"
                    aria-live="polite"
                  >
                    Step {currentStep + 1} of {totalSteps}
                  </p>
                </div>
              </CardHeader>

              <Separator />

              <ScrollArea className="min-h-0 lg:h-0 lg:flex-1">
              {/* pb-10: room between the last field (and its open dropdown) and the Back/Next bar. */}
              <CardContent className="space-y-6 pt-6 pb-10">
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-md bg-destructive/15 p-3 text-sm text-destructive"
                  >
                    {submitError}
                  </div>
                )}

                <section
                  aria-labelledby="current-section-title"
                  // More room between questions than inside one, and keep a focused
                  // field clear of the bottom bar on small screens.
                  className="[&_[data-slot=field-group]]:gap-8 max-lg:[&_input]:scroll-mb-28 max-lg:[&_button]:scroll-mb-28"
                >
                  <h2
                    id="current-section-title"
                    ref={sectionHeadingRef}
                    tabIndex={-1}
                    className="sr-only"
                  >
                    {currentSectionKey
                      ? SECTION_TITLES[currentSectionKey]
                      : 'Overall Network Planning Summary'}
                  </h2>

                  <CurrentSection />
                </section>

              </CardContent>
            </ScrollArea>

              <Separator className="max-lg:hidden" />

              {/* Below the lg breakpoint this is a bar fixed to the bottom of the screen. */}
              <CardContent className="flex shrink-0 justify-between gap-4 py-5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:border-t max-lg:border-border max-lg:bg-background/75 max-lg:px-8 max-lg:pt-3 max-lg:pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] max-lg:shadow-[0_-2px_8px_rgb(0_0_0/0.05)] max-lg:backdrop-blur-md sm:max-lg:px-12 max-lg:[&>button]:h-11 max-lg:[&>button]:min-w-28">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBack}
                  disabled={
                    currentStep === 0 ||
                    isSubmitting ||
                    isGenerating
                  }
                >
                  Back
                </Button>

                {currentStep < totalSteps - 1 ? (
                  <Button
                    key="next"
                    type="button"
                    onClick={handleNext}
                    disabled={isSubmitting}
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    key="generate"
                    type="button"
                    onClick={form.handleSubmit(onSubmit, onInvalid)}
                    disabled={isSubmitting || isGenerating}
                  >
                    {isSubmitting || isGenerating
                      ? 'Generating comparison...'
                      : 'Generate plans'}
                  </Button>
                )}
              </CardContent>
            </form>
          </Card>
        </div>
      </main>
    </FormProvider>
  )
}

export default Questionnaire