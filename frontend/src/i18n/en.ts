import { plural } from './plural'

/**
 * The texts of Boardcraft in English, the source of every other language.
 * A text with values is a function of them; `plural` picks the form a number needs.
 * Every other language file has the same keys, checked by the type `Messages`.
 */
export const en = {
  nav: {
    allBoards: 'All boards',
    recent: 'Recent',
    shared: 'Shared with me',
    trash: 'Trash',
    templates: 'Templates',
    settings: 'Settings',
    admin: 'Administration',
  },
  shell: {
    accountMenu: (name: string) => `${name}, account`,
    signOut: 'Sign out',
    mainNavigation: 'Main',
    navigation: 'Navigation',
    openNavigation: 'Open navigation',
    closeNavigation: 'Close navigation',
  },
  versions: {
    webApp: 'Web app',
    server: 'Server',
    differ: 'versions differ',
    version: 'Version',
  },
  common: {
    cancel: 'Cancel',
    close: 'Close',
    remove: 'Remove',
    loading: 'Loading…',
    tryAgain: 'Try again',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copying did not work. Select the link and copy it.',
  },
  auth: {
    signIn: 'Sign in',
    register: 'Register',
    email: 'Email address',
    password: 'Password',
    name: 'Name',
    nameHint: 'Shown to the people you work with.',
    passwordHint: 'At least 10 characters.',
    accountDeleted: 'Your account has been deleted.',
    confirmationSentAgain:
      'If this address is waiting to be confirmed, we sent a new link.',
    sendLinkAgain: 'Send the link again',
    forgotPasswordLink: 'Forgot password?',
    or: 'or',
    signInWithPasskey: 'Sign in with a passkey',
    signInWith: (provider: string) => `Sign in with ${provider}`,
    noAccountYet: 'No account yet?',
    haveAccount: 'Already have an account?',
    backToSignIn: 'Back to sign in',
    confirmYourEmail: 'Confirm your email address',
    /** Before and after the address the link went to. */
    linkSentTo: ['We sent a link to ', '. Open it to finish registering.'] as [
      string,
      string,
    ],
    passkeyCancelled:
      'No account was created. Try again, or use a password instead.',
    createAccount: 'Create account',
    createAccountWithPasskey: 'Create account with a passkey',
    usePasskeyInstead: 'Use a passkey instead',
    usePasswordInstead: 'Use a password instead',
    passkeyExplained:
      "You sign in with your fingerprint, your face or your device's PIN. No password needed.",
    forgotPassword: 'Forgot password',
    noEmailDelivery:
      'This instance does not send email. Ask an administrator of this instance for a link to set a new password.',
    resetLinkSent:
      'If an account with this address exists, we sent a link to set a new password. It is valid for one hour.',
    forgotPasswordExplained:
      'Enter the email address of your account. We send you a link to set a new password.',
    sendLink: 'Send link',
    setNewPassword: 'Set a new password',
    askForNewLink: 'Ask for a new link',
    passwordChanged:
      'Your password has been changed. Sign in with the new one.',
    newPassword: 'New password',
    setPassword: 'Set password',
    confirmation: 'Email address confirmation',
    confirming: 'Confirming…',
    confirmed: 'Your email address is confirmed.',
    goToBoardcraft: 'Go to Boardcraft',
    signInFaster: 'Sign in faster next time',
    signInFasterExplained:
      "With a passkey you sign in with your fingerprint, your face or your device's PIN instead of the password. You can also do this later in the settings.",
    setUpPasskey: 'Set up a passkey',
    notNow: 'Not now',
  },
  passkeyName: {
    iPhone: 'iPhone or iPad',
    android: 'Android device',
    windows: 'Windows PC',
    linux: 'Linux PC',
    on: (system: string) => `Passkey on ${system}`,
    passkey: 'Passkey',
  },
  notFound: {
    title: 'Page not found',
    text: 'There is nothing at this address yet.',
    back: 'Back to all boards',
  },
  update: {
    available: 'A new version of Boardcraft is available.',
    availableOffline:
      'A new version of Boardcraft is available. Your changes are not saved yet; the page reloads once the connection is back.',
    reload: {
      idle: 'Reload now',
      saving: 'Saving…',
      offline: 'Waiting for the connection…',
    },
    close: 'Close the update notice',
  },
  errors: {
    unreachable: 'Server not reachable. Try again in a moment.',
    serverNotReachable: 'Server not reachable',
    fallback: 'Something went wrong. Try again.',
    tooManyAttempts: (minutes: number) =>
      plural('en', minutes, {
        one: 'Too many attempts. Try again in # minute.',
        other: 'Too many attempts. Try again in # minutes.',
      }),
    invalidLinkLong:
      'This link is not valid any more. A link works once and for a limited time.',
    /** By the reason the server gives. */
    codes: {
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
      confirmation_mismatch:
        'Type the email address of your account to confirm.',
      last_administrator:
        'You are the last administrator. Make someone else an administrator first.',
      no_such_member: 'This person is no longer a member of the board.',
      invalid_description: 'A description has at most 500 characters.',
      template_exists:
        'This board is already a template. Update the template instead.',
      source_gone:
        'The board this template came from is gone or no longer yours.',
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
      invalid_language: 'This language is not offered.',
    },
  },
  roles: {
    owner: 'Owner',
    editor: 'Editor',
    viewer: 'Viewer',
  },
  join: {
    loading: 'Loading invitation…',
    invalid: 'This invite link is no longer valid',
    invalidExplained:
      'It was revoked, or the board is gone. Ask the owner of the board for a new link.',
    goToBoards: 'Go to your boards',
    alreadyMember: 'You are already a member of',
    openBoard: 'Open board',
    invites: (owner: string) => `${owner} invites you to the board`,
    upgrade: (
      current: 'owner' | 'editor' | 'viewer',
      offered: 'editor' | 'viewer',
    ) => {
      const role = {
        owner: 'the owner',
        editor: 'an editor',
        viewer: 'a viewer',
      }
      return `You are ${role[current]} of this board. This link makes you ${role[offered]}.`
    },
    asRole: {
      editor: 'As an editor you can edit the board.',
      viewer: 'As a viewer you can view the board.',
    },
    join: 'Join board',
  },
  connect: {
    expired: 'This request has expired',
    expiredText: 'Start connecting again in the app that sent you here.',
    kicker: 'Connect an assistant',
    wants: (name: string) => `${name} wants to use your boards`,
    checked: (host: string) => `The name is confirmed by ${host}.`,
    unchecked: 'The app gave this name itself; Boardcraft cannot confirm it.',
    returnsTo: 'After you agree, you return to',
    mayAs: (name: string) => `As ${name}, it may:`,
    read: 'See the boards you can open and everything on them',
    write: 'Create, change, move and delete elements on boards you may edit',
    offline: 'Stay connected until you disconnect it',
    limits:
      'It never gets more rights than you have on a board. You can disconnect it at any time in the settings.',
    allow: 'Allow',
    deny: 'Deny',
  },
  settings: {
    language: {
      title: 'Language',
      description:
        'The language of Boardcraft and of the emails it sends you. Saved with your account.',
      browser: 'Match the browser',
    },
    profile: {
      title: 'Profile',
      description:
        'Your picture and name as others see them, and the address you sign in with.',
      changePicture: 'Change picture',
      choosePicture: 'Choose picture',
      removePicture: 'Remove picture',
      pictureHint:
        'Shown in place of your initials, for example on boards you are on.',
      nameSaved: 'Your name has been saved.',
      saveName: 'Save name',
      emailChanged: 'Your email address has been changed.',
      /** Before and after the new address. */
      emailLinkSent: [
        'We sent a link to ',
        '. Your address changes when you open it.',
      ] as [string, string],
      passwordNeeded: 'Needed to change the email address.',
      changeEmail: 'Change email address',
    },
    picture: {
      title: 'Profile picture',
      explained:
        'Drag the picture or use the arrow keys to choose what is shown; zoom with the slider, the wheel or + and −. Others see it in a circle.',
      notAnImage:
        'This file cannot be shown as a picture. Choose a PNG, JPEG, GIF or WebP image.',
      section: 'Section of the picture',
      zoom: 'Zoom',
      save: 'Save picture',
      cannotCrop: 'This browser cannot crop the picture.',
      notSaved: 'The picture could not be saved. Try again.',
    },
    password: {
      title: 'Password',
      descriptionWith:
        'Changing the password signs you out on your other devices.',
      descriptionWithout:
        'Your account has no password yet. With one you can also sign in without the other ways.',
      changed: 'Your password has been changed.',
      removed: 'Your password has been removed.',
      current: 'Current password',
      change: 'Change password',
      removeHint:
        'With a passkey or the sign-in provider you do not need a password.',
      remove: 'Remove password',
      removeTitle: 'Remove your password?',
      removeExplained:
        'You then sign in with a passkey or the sign-in provider only, and you are signed out on your other devices. You can set a password again at any time.',
    },
    passkeys: {
      title: 'Passkeys',
      description:
        "Sign in with your fingerprint, your face or your device's PIN instead of the password.",
      none: 'You have no passkeys yet.',
      list: 'Your passkeys',
      added: (when: string) => `Added ${when}`,
      lastUsed: (when: string) => `last used ${when}`,
      removeNamed: (name: string) => `Remove ${name}`,
      unsupported: 'This browser does not support passkeys.',
      newName: 'Name of the new passkey',
      newNameHint:
        'Helps you tell your passkeys apart, for example the device.',
      add: 'Add a passkey',
      removeTitle: 'Remove this passkey?',
      removeExplained: (name: string) =>
        `“${name}” can no longer be used to sign in. The passkey stays on your device until you delete it there.`,
      removeConfirm: 'Remove passkey',
    },
    oidc: {
      description: (provider: string) =>
        `Sign in to Boardcraft through ${provider}.`,
      disconnected: (provider: string) => `${provider} is no longer connected.`,
      connected: (provider: string) => `${provider} is now connected.`,
      isConnected: 'Connected to your account.',
      isNotConnected: 'Not connected to your account.',
      disconnect: 'Disconnect',
      connect: 'Connect',
    },
    appearance: {
      title: 'Appearance',
      description: 'How Boardcraft looks in this browser.',
      scheme: 'Colour scheme',
      schemes: {
        light: 'Light',
        dark: 'Dark',
        system: 'Match the system',
      },
      schemeHint:
        'Boards stay light paper in both, so that what is drawn on them looks the same for everybody.',
      glass: 'Glass look',
      glassHint:
        'Surfaces are translucent and let the drafting board show through.',
      glassOverride:
        'Your system asks for reduced transparency, so the glass look stays off.',
    },
    toolbar: {
      title: 'Toolbar',
      description:
        'Which tools the toolbar of a board shows, and in which order. The others stay in the menu “More tools” and keep their keys. Saved with your account.',
    },
    assistants: {
      title: 'Assistants',
      description:
        'Let AI assistants such as Claude read and edit your boards, with your rights.',
      off: 'The administrator has switched assistants off.',
      address: 'Address of the MCP server',
      howTo:
        'Add this address as a custom connector in Claude, or as a remote MCP server in another assistant. You sign in here and choose what it may do. For assistants that cannot sign in, create a token below and send it as',
      warning:
        'Text on a board can try to steer an assistant. Connect only assistants you trust, and prefer “Read only” where that is enough.',
      apps: 'Connected apps',
      noApps: 'No app is connected.',
      appLine: (access: string, connected: string, lastUsed: string) =>
        `${access} · connected ${connected} · last used ${lastUsed}`,
      disconnectNamed: (name: string) => `Disconnect ${name}`,
      disconnect: 'Disconnect',
      tokens: 'Access tokens',
      noTokens: 'You have no access tokens.',
      expires: (date: string) => `expires ${date}`,
      expired: (date: string) => `expired ${date}`,
      neverExpires: 'does not expire',
      lastUsed: (date: string) => `last used ${date}`,
      neverUsed: 'never used',
      revokeNamed: (name: string) => `Revoke ${name}`,
      revoke: 'Revoke',
      readOnly: 'Read only',
      readWrite: 'Read and edit',
      newToken: 'New access token',
      name: 'Name of the new token',
      nameHint: 'Where you use it, for example “Claude Code on my laptop”.',
      access: 'What it may do',
      expiry: 'Expires after',
      days30: '30 days',
      days90: '90 days',
      year: 'One year',
      never: 'Never',
      create: 'Create token',
      createdTitle: 'Copy your new token',
      createdText:
        'This is the only time it is shown. Keep it like a password: whoever has it can work on your boards.',
      done: 'Done',
      revokeTitle: 'Revoke this token?',
      disconnectTitle: (name: string) => `Disconnect ${name}?`,
      endText: (name: string) =>
        `“${name}” can no longer reach your boards, starting now.`,
      revokeToken: 'Revoke token',
    },
    about: {
      title: 'About',
      product: 'Product',
      productName: 'Boardcraft, a collaborative real-time whiteboard',
      differ: 'The web app and the server run different versions.',
      commit: 'Commit',
    },
    deleteAccount: {
      title: 'Delete account',
      description: 'Delete your account and leave this instance for good.',
      open: 'Delete account…',
      confirmTitle: 'Delete your account?',
      explained:
        "You can no longer sign in, and you are removed from every board. What you put on other people's boards stays there. This cannot be undone.",
      looking: 'Looking at your boards…',
      lastAdministrator:
        'You are the last administrator of this instance. Make someone else an administrator first, so that the instance keeps one.',
      handedOver: (count: number) =>
        plural('en', count, {
          one: '1 board you own with other people goes to one of their members: an editor if there is one, otherwise a viewer.',
          other:
            '# boards you own with other people go to one of their members: an editor if there is one, otherwise a viewer.',
        }),
      deleted: (count: number) =>
        plural('en', count, {
          one: '1 board that only you use or that is in your trash is deleted for good.',
          other:
            '# boards that only you use or that are in your trash are deleted for good.',
        }),
      noBoards: 'You own no boards.',
      typeToConfirm: (email: string) => `Type ${email} to confirm`,
      confirm: 'Delete my account',
    },
  },
}

export type Messages = typeof en

export const messages: Messages = en
