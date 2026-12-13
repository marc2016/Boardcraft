import type { Language } from './languages'

/** The forms of a text that a number decides. Languages that need more than one and other give them. */
export type PluralForms = {
  zero?: string
  one?: string
  two?: string
  few?: string
  many?: string
  other: string
}

const RULES = new Map<string, Intl.PluralRules>()

/** The form of the text for the count, with `#` replaced by the number written for the language. */
export function plural(
  language: Language,
  count: number,
  forms: PluralForms,
): string {
  let rules = RULES.get(language)
  if (!rules) {
    rules = new Intl.PluralRules(language)
    RULES.set(language, rules)
  }
  const form = forms[rules.select(count)] ?? forms.other
  return form.replaceAll('#', count.toLocaleString(language))
}
