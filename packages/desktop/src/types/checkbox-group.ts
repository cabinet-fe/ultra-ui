import type {
  CheckboxGroupBaseEmits,
  CheckboxGroupBaseProps
} from '@veltra/ui-shared/checkbox-group/types.ts'

export interface CheckboxGroupProps extends CheckboxGroupBaseProps {
  block?: boolean
}

export interface CheckboxGroupEmits extends CheckboxGroupBaseEmits {}

export interface CheckboxGroupExposed {}
