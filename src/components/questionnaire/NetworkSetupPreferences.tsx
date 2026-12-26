import { useEffect } from 'react'
import { Controller, useFormContext, useWatch } from 'react-hook-form'

import { QUESTIONNAIRE_LIMITS } from '@/lib/questionnaireLimits'
import { MANAGEMENT_PREFERENCE_LABELS } from '@/schemas/formatters'
import {
  FieldSet,
  FieldLegend,
  FieldGroup,
  Field,
  FieldLabel,
  FieldError,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/form-ui'
import UsageTile from './UsageTile'
import ChoiceButtons from './ChoiceButtons'
import {
  Briefcase,
  Cctv,
  CirclePlay,
  Cloud,
  CreditCard,
  Globe,
  Phone,
  Plus,
  Video,
  type LucideIcon,
} from 'lucide-react'

const APPLICATION_ICONS: Record<string, LucideIcon> = {
  videoConferencing: Video,
  voipCalls: Phone,
  posPayment: CreditCard,
  cloudStorage: Cloud,
  businessSoftware: Briefcase,
  videoStreaming: CirclePlay,
  securityCameraViewing: Cctv,
  basicBrowsingEmail: Globe,
}

function NetworkSetupPreferences() {
  const { control, clearErrors, setValue } = useFormContext()
  const otherUsageEnabled = useWatch({
    control,
    name: 'preferences.applications.otherEnabled',
  })

  useEffect(() => {
    if (!otherUsageEnabled) {
      setValue('preferences.applications.other', '', {
        shouldDirty: true,
        shouldValidate: false,
      })
      clearErrors(['preferences.applications.other'])
    }
  }, [clearErrors, otherUsageEnabled, setValue])

  const equipmentLocationLabels: Record<string, string> = {
    full_size_rack: 'Full-size rack in a dedicated closet/room',
    wall_cabinet: 'Wall cabinet',
    not_sure: 'Not sure / Recommend',
  }

  const applicationList = [
    { name: 'preferences.applications.videoConferencing', label: 'Video conferencing' },
    { name: 'preferences.applications.voipCalls', label: 'VoIP calls' },
    { name: 'preferences.applications.posPayment', label: 'POS / Payment' },
    { name: 'preferences.applications.cloudStorage', label: 'Cloud storage' },
    { name: 'preferences.applications.businessSoftware', label: 'Business software' },
    { name: 'preferences.applications.videoStreaming', label: 'Video streaming' },
    { name: 'preferences.applications.securityCameraViewing', label: 'Security camera viewing' },
    { name: 'preferences.applications.basicBrowsingEmail', label: 'Basic browsing / email' },
  ] as const

  return (
    <FieldSet>
      <FieldLegend>Network Setup Preferences</FieldLegend>

      <FieldGroup>
        {/* Guest Wi-Fi */}
        <Controller
          name="preferences.guestWifi"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel id={`${field.name}-label`} required>Do you need Guest Wi-Fi?</FieldLabel>
              <ChoiceButtons
                name={field.name}
                labelledBy={`${field.name}-label`}
                options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]}
                value={field.value === undefined ? '' : field.value ? 'yes' : 'no'}
                onChange={(val) => field.onChange(val === 'yes')}
                onBlur={field.onBlur}
                inputRef={field.ref}
                invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        {/* Sensitive Data */}
        <Controller
          name="preferences.sensitiveData"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} required>Will this network handle sensitive data?</FieldLabel>
              <Select
                value={field.value ?? ''}
                onValueChange={field.onChange}
              >
                <SelectTrigger id={field.name} aria-invalid={fieldState.invalid}>
                  {field.value ? (
                    <span className="flex-1 text-left">
                      {field.value === 'no' ? 'No' : field.value === 'yes' ? 'Yes' : 'Not sure'}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Select an answer</span>
                  )}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Yes</SelectItem>
                  <SelectItem value="no">No</SelectItem>
                  <SelectItem value="not_sure">Not sure</SelectItem>
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        {/* Application Checkboxes */}
        <Field>
          <FieldLabel id="applications-label">Which of these will your team regularly use on this network?</FieldLabel>
          <div role="group" aria-labelledby="applications-label" className="grid grid-cols-2 gap-2">
            {applicationList.map(({ name, label }) => (
              <Controller
                key={name}
                name={name}
                control={control}
                render={({ field }) => (
                  <UsageTile
                    id={name}
                    label={label}
                    icon={APPLICATION_ICONS[name.split('.').pop() as string]}
                    checked={!!field.value}
                    onChange={field.onChange}
                    inputRef={field.ref}
                  />
                )}
              />
            ))}

            {/* Other Network Usage Toggle */}
            <Controller
              name="preferences.applications.otherEnabled"
              control={control}
              render={({ field, fieldState }) => (
                <div className="col-span-2 space-y-1">
                  <UsageTile
                    id={field.name}
                    label="Other network usage"
                    icon={Plus}
                    checked={!!field.value}
                    onChange={field.onChange}
                    inputRef={field.ref}
                  />
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </div>
              )}
            />
          </div>
        </Field>

        {otherUsageEnabled && (
          <Controller
            name="preferences.applications.other"
            control={control}
            render={({ field: { value, ...field }, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name} required>Tell us what other network usage you have</FieldLabel>
                <Input
                  {...field}
                  value={value ?? ''}
                  id={field.name}
                  type="text"
                  maxLength={QUESTIONNAIRE_LIMITS.text.otherDescription.max}
                  placeholder="Enter other usage"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        )}

        {/* Equipment Location */}
        <Controller
          name="preferences.equipmentLocation"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} required>
                Where will the main network equipment (switches, router) be housed?
              </FieldLabel>
              <Select
                value={field.value ?? ''}
                onValueChange={field.onChange}
              >
                <SelectTrigger id={field.name} aria-invalid={fieldState.invalid}>
                  {field.value ? (
                    <span className="flex-1 text-left">
                      {equipmentLocationLabels[field.value]}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Select an option</span>
                  )}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_size_rack">
                    Full-size rack in a dedicated closet/room
                  </SelectItem>
                  <SelectItem value="wall_cabinet">Wall cabinet</SelectItem>
                  <SelectItem value="not_sure">Not sure / Recommend</SelectItem>
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        {/* Management Preference */}
        <Controller
          name="preferences.managementPreference"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} required>
                How would you like to manage the network day-to-day?
              </FieldLabel>
              <Select
                value={field.value ?? ''}
                onValueChange={field.onChange}
              >
                <SelectTrigger id={field.name} aria-invalid={fieldState.invalid}>
                  {field.value ? (
                    <span className="flex-1 text-left">
                      {MANAGEMENT_PREFERENCE_LABELS[field.value]}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Select an option</span>
                  )}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dashboard">
                    {MANAGEMENT_PREFERENCE_LABELS.dashboard}
                  </SelectItem>
                  <SelectItem value="command_line">
                    {MANAGEMENT_PREFERENCE_LABELS.command_line}
                  </SelectItem>
                  <SelectItem value="not_sure">
                    {MANAGEMENT_PREFERENCE_LABELS.not_sure}
                  </SelectItem>
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>
    </FieldSet>
  )
}

export default NetworkSetupPreferences