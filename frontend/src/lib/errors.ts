import { ApiError, UNREACHABLE } from './api'

/**
 * What the web app says for the server's reasons. A reason that is not listed
 * here is shown with the server's own sentence.
 */
const MESSAGES: Record<string, string> = {
  [UNREACHABLE]: 'Server not reachable. Try again in a moment.',
  invalid_credentials: 'The email address or the password is wrong.',
  email_in_use: 'An account with this email address already exists.',
  invalid_email: 'Enter a valid email address.',
  password_too_short: 'The password needs at least 10 characters.',
  registration_closed: 'Registration is closed on this instance.',
  email_unconfirmed:
    'Confirm your email address first: open the link we sent you.',
  invalid_link: 'This link is not valid any more.',
  wrong_password: 'The current password is wrong.',
  last_sign_in_method:
    'This is the only way to sign in to your account. Add another one first.',
  oidc_unavailable: 'The sign-in provider cannot be reached at the moment.',
  oidc_failed: 'Signing in through the provider did not work. Try again.',
  oidc_no_email:
    'The provider did not report an email address, which Boardcraft needs.',
  oidc_account_exists:
    'An account with this email address already exists. Sign in to it and connect the provider in the settings.',
  no_such_account:
    'There is no account with this email address. Send an invite link instead.',
  already_member: 'This person is already a member of the board.',
  invitation_invalid: 'This invite link is no longer valid.',
  forbidden: 'Your role does not allow this.',
  account_disabled:
    'This account is disabled. Ask an administrator of this instance.',
  own_account: 'This cannot be done to your own account.',
  confirmation_mismatch: 'Type the email address of your account to confirm.',
  last_administrator:
    'You are the last administrator. Make someone else an administrator first.',
  no_such_member: 'This person is no longer a member of the board.',
  invalid_description: 'A description has at most 500 characters.',
  template_exists:
    'This board is already a template. Update the template instead.',
  source_gone: 'The board this template came from is gone or no longer yours.',
  own_template: 'You cannot rate your own template.',
  template_gone: 'This template no longer exists.',
  oidc_connected_elsewhere:
    'This provider account is already connected to another Boardcraft account.',
  image_too_large: 'The image is larger than 10 MB.',
  unsupported_image:
    'Only PNG, JPEG, GIF, WebP and SVG images can be put on a board.',
  images_unavailable: 'This instance has no storage for images.',
  image_not_stored: 'The image could not be stored. Try again later.',
  not_a_video: 'Only videos of YouTube and Vimeo can be shown.',
  video_unavailable: 'This video is not available to the public.',
  videos_off: 'Videos are switched off on this instance.',
}

const FALLBACK = 'Something went wrong. Try again.'

/** The sentence to show for a reason given by the server, for example in an address. */
export function messageForCode(code: string): string {
  return MESSAGES[code] ?? FALLBACK
}

/** The sentence to show to the person when a request has failed. */
export function describeError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return FALLBACK
  }
  if (error.code === 'too_many_attempts') {
    const minutes = Math.max(1, Math.ceil((error.retryAfterSeconds ?? 60) / 60))
    return `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`
  }
  return MESSAGES[error.code] ?? (error.message || FALLBACK)
}
