import type { CardBaseProps } from '@veltra/ui-shared/card/types.ts'

export type { CardEmits, CardExposed, _CardExposed } from '@veltra/ui-shared/card/types.ts'

export interface CardProps extends CardBaseProps {}

export interface CardActionProps {
  alignRight?: boolean
}

export interface CardContentProps {
  cover?: boolean
}

export interface CardCoverProps {
  src: string
  height?: string | number
}
