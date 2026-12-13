/** Which accounts the list shows. */
export type AccountFilter =
  | 'all'
  | 'admins'
  | 'disabled'
  | 'unconfirmed'
  | 'never-signed-in'
  | 'signed-in-now'
  | 'password'
  | 'passkey'
  | 'oidc'

/** In which order the list shows them. */
export type AccountOrder = 'name' | 'last-sign-in' | 'created' | 'boards'

/** The filters in the order the list offers them; their names are in the texts. */
export const ACCOUNT_FILTERS: AccountFilter[] = [
  'all',
  'admins',
  'disabled',
  'unconfirmed',
  'never-signed-in',
  'signed-in-now',
  'password',
  'passkey',
  'oidc',
]

export const ACCOUNT_ORDERS: AccountOrder[] = [
  'name',
  'last-sign-in',
  'created',
  'boards',
]

/** How many accounts one page of the list shows. */
export const ACCOUNTS_PER_PAGE = 50
