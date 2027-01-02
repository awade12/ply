// iPhones reuse old fields, and one keeps the last line height and letter spacing unless the next sets its own.
// So every className here needs a `leading-` and a `tracking-`.
import type { Ref } from 'react'
import { TextInput, type TextInputInstance, type TextInputProps } from 'react-native'

type InputProps = Pick<
  TextInputProps,
  | 'accessibilityLabel'
  | 'onSelectionChange'
  | 'onKeyPress'
  | 'onFocus'
  | 'onBlur'
  | 'children'
  | 'keyboardAppearance'
  | 'maxFontSizeMultiplier'
  | 'placeholder'
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'autoFocus'
  | 'value'
  | 'enablesReturnKeyAutomatically'
  | 'enterKeyHint'
  | 'inputMode'
  | 'maxLength'
  | 'multiline'
  | 'onChangeText'
  | 'onSubmitEditing'
  | 'scrollEnabled'
  | 'spellCheck'
  | 'submitBehavior'
  | 'textContentType'
> & { ref?: Ref<TextInputInstance>; className?: string }

type FieldProps = Omit<InputProps, 'placeholder'> & {
  label: string
  hint?: string
  className: string
}

export function Field({ label, hint = label, className, ...props }: FieldProps) {
  return (
    <TextInput
      accessibilityLabel={label}
      placeholder={hint}
      keyboardAppearance="dark"
      maxFontSizeMultiplier={1.5}
      className={`placeholder:text-ink-muted selection:text-accent ${className}`}
      {...props}
    />
  )
}
