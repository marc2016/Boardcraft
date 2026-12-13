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
    save: 'Save',
    saved: 'Saved',
    yes: 'Yes',
    no: 'No',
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
    chooseFirstPassword: 'Choose your password',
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
    folder: {
      invites: (owner: string) => `${owner} invites you to the folder`,
      open: 'Open folder',
      upgrade: (
        current: 'owner' | 'editor' | 'viewer',
        offered: 'editor' | 'viewer',
      ) => {
        const role = {
          owner: 'the owner',
          editor: 'an editor',
          viewer: 'a viewer',
        }
        return `You are ${role[current]} of this folder. This link makes you ${role[offered]}.`
      },
      asRole: {
        editor: 'As an editor you can edit every board in the folder.',
        viewer: 'As a viewer you can view every board in the folder.',
      },
      join: 'Join folder',
    },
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
  templates: {
    intro: 'Boards that people on this instance share to start from.',
    order: 'Order',
    orders: { best: 'Best rated', newest: 'Newest' },
    search: 'Search templates',
    loading: 'Loading templates…',
    none: 'No templates yet',
    noneExplained:
      'Turn a board you own into a template with “Publish as template” in its menu. Everybody on this instance can then start a board from it.',
    noMatch: (query: string) => `No template matches “${query}”.`,
    startTitle: 'Start a board from this template',
    createBoard: 'Create board',
    editTitle: 'Edit template',
    removeTitle: (name: string) => `Remove “${name}”?`,
    removeConfirm: 'Remove template',
    removeExplained:
      'The template disappears for everybody, together with its ratings. Boards started from it stay as they are.',
    by: (author: string) => `By ${author}`,
    authorUnknown: 'Author unknown',
    use: 'Use template',
    yourRating: (name: string) => `Your rating of ${name}`,
    stars: (count: number) =>
      plural('en', count, { one: '1 star', other: '# stars' }),
    removeRating: 'Remove rating',
    descriptionOptional: 'Description (optional)',
    show: (name: string) => `Show ${name}`,
    yours: 'Your template',
    menu: (name: string) => `Menu of ${name}`,
    editDetails: 'Edit details',
    noRatings: 'No ratings yet',
    ratings: (count: number) =>
      plural('en', count, { one: '# rating', other: '# ratings' }),
  },
  admin: {
    registration: {
      title: 'Registration',
      description: 'Who can create an account on this instance.',
      open: 'Open registration',
      hint: 'Anyone who reaches this instance can register. While it is off, new accounts only come from the first sign-in at a configured sign-in provider.',
    },
    notes: {
      title: 'Sticky notes',
      description:
        'How big new sticky notes are on every board of this instance.',
      size: 'Size of new sticky notes',
      hint: (min: number, max: number, step: number) =>
        `The side of a new note in board units, from ${min} to ${max} in steps of ${step}, the grid of the board. It applies to new notes the next time a board is opened; notes already on a board keep their size. A person who resized a note gets that size for new notes on their device instead.`,
    },
    videos: {
      title: 'Videos',
      description: 'Videos from YouTube and Vimeo on boards.',
      allow: 'Allow videos',
      hint: 'Editors can put videos from YouTube and Vimeo on boards. Nothing is loaded from there until somebody plays a video. While it is off, videos on boards show only their preview picture.',
    },
    history: {
      title: 'Board history',
      description: 'The time machine of every board.',
      keep: 'Keep board history',
      hint: 'Boards keep every change for 90 days, so that members can play them back and restore an earlier state. Switching it off stops recording and hides the history; nothing is deleted.',
    },
    assistants: {
      title: 'Assistants (MCP)',
      description:
        'AI assistants such as Claude, working on boards for the people who connect them.',
      allow: 'Allow assistants',
      hint: 'People can connect an assistant to their account, which then reads and edits their boards with their rights. Switching it off stops every assistant at once; connections and tokens are kept.',
    },
    accounts: {
      title: 'Accounts',
      description: 'Everyone who has an account on this instance.',
      find: 'Find accounts',
      search: 'Search',
      searchPlaceholder: 'Name or email address',
      show: 'Show',
      sortBy: 'Sort by',
      count: (count: number) =>
        plural('en', count, { one: '1 account', other: '# accounts' }),
      countOf: (shown: number, all: number) => `${shown} of ${all} accounts`,
      administrator: 'Administrator',
      disabled: 'Disabled',
      none: 'None',
      never: 'Never',
      signIn: 'Sign-in',
      emailConfirmed: 'Email confirmed',
      boards: 'Boards',
      created: 'Created',
      lastSignIn: 'Last sign-in',
      sessions: 'Sessions',
      actions: 'Actions',
      moreActions: (name: string) => `More actions for ${name}`,
      removeAdmin: 'Remove administrator role',
      makeAdmin: 'Make administrator',
      enable: 'Enable account',
      disable: 'Disable account',
      signOut: 'Sign out everywhere',
      edit: 'Edit account…',
      passkeys: (count: number) =>
        plural('en', count, { one: '1 passkey', other: '# passkeys' }),
      provider: 'Sign-in provider',
      pages: 'Pages of accounts',
      range: (from: number, to: number, total: number) =>
        `${from}–${to} of ${total}`,
      previous: 'Previous',
      next: 'Next',
    },
    filters: {
      all: 'All accounts',
      admins: 'Administrators',
      disabled: 'Disabled',
      unconfirmed: 'Email not confirmed',
      'never-signed-in': 'Never signed in',
      'signed-in-now': 'Signed in now',
      password: 'Sign in with a password',
      passkey: 'Sign in with a passkey',
      oidc: 'Sign in through single sign-on',
    },
    orders: {
      name: 'Name',
      'last-sign-in': 'Last sign-in, newest first',
      created: 'Created, newest first',
      boards: 'Boards, most first',
    },
    delete: {
      title: (name: string) => `Delete the account of ${name}?`,
      explained: (name: string, email: string) =>
        `${name} (${email}) can no longer sign in and is removed from every board. This cannot be undone.`,
      owns: (count: number) =>
        plural('en', count, {
          one: 'This account owns 1 board. What happens to it?',
          other: 'This account owns # boards. What happens to them?',
        }),
      takeOver: 'Take over the boards',
      takeOverHint:
        'You become their owner. The other members keep working on them.',
      deleteBoards: 'Delete the boards',
      deleteBoardsHint: 'They are deleted for good, for all their members.',
    },
    reset: {
      title: 'Password reset link',
      titleFor: (name: string) => `Password reset link for ${name}`,
      button: 'Reset link',
      explained:
        'Whoever opens the link can set a new password for this account. It works once and for 24 hours. The current password stays valid until then.',
      generate: 'Generate link',
      passOn: (name: string, until: string) =>
        `Pass this link on to ${name}. It is valid until ${until} and is not shown again.`,
    },
    edit: {
      title: (name: string) => `Edit the account of ${name}`,
      description:
        'Changes take effect at once. The person is not told by email.',
      confirmed: 'Email address confirmed',
      confirmedHint:
        'Only switch this on if you know the address belongs to the person.',
      ways: 'Ways to sign in',
      hasPassword: 'Has a password.',
      hasNoPassword: 'Has no password.',
      lastWay:
        'The last way to sign in cannot be removed; send a password reset link first.',
      loadingPasskeys: 'Loading passkeys…',
      noPasskeys: 'No passkeys.',
      removePasskey: (name: string) => `Remove passkey ${name}`,
      oidc: 'Signs in with single sign-on.',
    },
    log: {
      title: 'Log',
      description: 'What administrators did on this instance, newest first.',
      empty: 'Nothing yet.',
      entries: 'Log entries',
      refresh: 'Refresh',
      older: 'Show older',
      anAccount: 'an account',
      disabled: (target: string) => `disabled ${target}`,
      enabled: (target: string) => `enabled ${target}`,
      madeAdmin: (target: string) => `made ${target} an administrator`,
      removedAdmin: (target: string) =>
        `took the administrator role from ${target}`,
      signedOut: (target: string) => `signed ${target} out everywhere`,
      renamed: (target: string, name: string) => `renamed ${target} to ${name}`,
      changedEmail: (target: string, email: string) =>
        `changed the email address of ${target} to ${email}`,
      confirmedEmail: (target: string) =>
        `confirmed the email address of ${target}`,
      edited: (target: string) => `edited ${target}`,
      passkeyRemoved: (target: string, passkey: string) =>
        `removed the passkey “${passkey}” of ${target}`,
      aPasskeyRemoved: (target: string) => `removed a passkey of ${target}`,
      oidcDisconnected: (target: string) =>
        `disconnected the single sign-on of ${target}`,
      resetLink: (target: string) =>
        `created a password reset link for ${target}`,
      deleted: (target: string) => `deleted ${target}`,
      deletedTookOver: (target: string, boards: number) =>
        `deleted ${target} and took over ${plural('en', boards, { one: '1 board', other: '# boards' })}`,
      deletedWithBoards: (target: string, boards: number) =>
        `deleted ${target} and ${plural('en', boards, { one: '1 board', other: '# boards' })}`,
      registration: (open: boolean): string =>
        open ? 'opened registration' : 'closed registration',
      videos: (on: boolean): string =>
        on ? 'allowed videos' : 'switched videos off',
      history: (on: boolean): string =>
        on ? 'switched board history on' : 'switched board history off',
      assistants: (on: boolean): string =>
        on ? 'switched assistants on' : 'switched assistants off',
      noteSize: (size: string) => `set the size of new sticky notes to ${size}`,
      changed: (key: string) => `changed ${key}`,
      created: (target: string) => `created ${target}`,
      invited: (target: string) => `created ${target} and sent an invitation`,
    },
    account: {
      data: 'Account',
      boards: 'Boards it owns',
      boardsExplained:
        'Names and counts only. Administrators do not see what is on a board.',
      noBoards: 'This account owns no boards.',
      inBin: 'In the trash',
      boardCounts: (elements: number, members: number, changed: string) =>
        `${plural('en', elements, { one: '1 element', other: '# elements' })} · ` +
        `${plural('en', members, { one: '1 member', other: '# members' })} · changed ${changed}`,
      signIns: 'Recent sign-ins',
      signInsExplained:
        'The last 20, newest first, recorded since this version. No IP addresses are kept.',
      noSignIns: 'No sign-ins recorded yet.',
      methods: {
        password: 'Password',
        passkey: 'Passkey',
        oidc: 'Single sign-on',
        registration: 'Registration',
      },
    },
    bulk: {
      toolbar: 'Selected accounts',
      select: (name: string) => `Select ${name}`,
      selectPage: 'Select all on this page',
      selected: (count: number) =>
        plural('en', count, { one: '1 selected', other: '# selected' }),
      disable: 'Disable',
      enable: 'Enable',
      delete: 'Delete…',
      clear: 'Clear selection',
      failed: (failed: number, of: number) =>
        `${failed} of ${of} could not be changed:`,
      deleteTitle: (count: number) => `Delete ${count} accounts?`,
      deleteExplained: (names: string) =>
        `${names} can no longer sign in and are removed from every board. This cannot be undone.`,
      owns: (count: number) =>
        plural('en', count, {
          one: 'These accounts own 1 board. What happens to it?',
          other: 'These accounts own # boards. What happens to them?',
        }),
      deleteButton: (count: number) => `Delete ${count} accounts`,
    },
    create: {
      button: 'Add account…',
      title: 'Add an account',
      explained:
        'Works while registration is closed, too. The person chooses a password through a link that works for 7 days: sent by email when this instance can send email, otherwise shown here for you to pass on.',
      language: 'Language of the invitation',
      submit: 'Create account',
      emailed: (name: string, email: string) =>
        `${name} gets an email at ${email} with a link to choose a password.`,
      passOn: (name: string, until: string) =>
        `Pass this link on to ${name}. It works once, until ${until}, and is not shown again.`,
      link: 'Link to choose a password',
    },
  },
  trash: {
    intro:
      'Boards you deleted stay here for 30 days and are then deleted for good.',
    empty: 'The trash is empty.',
    list: 'Deleted boards',
    dates: (deleted: string, purge: string) =>
      `Deleted ${deleted} · will be deleted for good on ${purge}`,
    restoreNamed: (name: string) => `Restore ${name}`,
    restore: 'Restore',
    deleteNamed: (name: string) => `Delete ${name} for good`,
    delete: 'Delete for good',
    deleteTitle: (name: string) => `Delete “${name}” for good?`,
    deleteExplained:
      'The board and everything on it are gone for all its members. This cannot be undone.',
  },
  boards: {
    menu: {
      rename: 'Rename',
      duplicate: 'Duplicate',
      move: 'Move to folder',
      settings: 'Settings',
      publish: 'Publish as template',
      updateTemplate: 'Update template',
      delete: 'Delete',
      leave: 'Leave board',
    },
    folder: {
      contents: (folders: number, boards: number) =>
        (folders > 0
          ? plural('en', folders, { one: '1 folder, ', other: '# folders, ' })
          : '') + plural('en', boards, { one: '1 board', other: '# boards' }),
      sharedBy: (name: string) => `Shared by ${name}`,
      sharedWith: (count: number) =>
        plural('en', count, {
          one: 'Shared with 1 person',
          other: 'Shared with # people',
        }),
      menu: (name: string) => `Menu of folder ${name}`,
      leave: 'Leave folder',
      share: 'Share…',
    },
    settings: {
      title: 'Board settings',
      people: 'People with access',
      you: '(you)',
      throughFolder: (role: string, folder: string) =>
        `${role}, through folder ${folder}`,
      makeOwner: 'Make owner',
      makeOwnerNamed: (name: string) => `Make ${name} the owner`,
      transferQuestion: (name: string) => `Make ${name} the owner?`,
      transferExplained: (name: string, board: string) =>
        `Make ${name} the owner of “${board}”? ${name} will be able to do everything, including deleting the board. You become an editor and can no longer manage who has access.`,
      roleOf: (name: string) => `Role of ${name}`,
      removeNamed: (name: string) => `Remove ${name}`,
      addPerson: 'Add a person',
      addPlaceholder: (letters: number) =>
        `Email address, or ${letters}+ letters of a name`,
      matching: 'Matching people',
      alreadyMember: 'Already a member',
      newRole: 'Role of the new member',
      add: 'Add',
      invites: {
        title: 'Invite links',
        explained:
          'Whoever opens a link signs in and can join the board with the role of the link. Revoking a link stops further joining; people who already joined stay until you remove them.',
        linkFor: (role: 'editor' | 'viewer'): string =>
          role === 'editor' ? 'Link for editors' : 'Link for viewers',
        created: (date: string) => `Created ${date}`,
        inviteLinkFor: (role: 'editor' | 'viewer'): string =>
          role === 'editor'
            ? 'Invite link for editors'
            : 'Invite link for viewers',
        revoke: (role: 'editor' | 'viewer'): string =>
          role === 'editor'
            ? 'Revoke link for editors'
            : 'Revoke link for viewers',
        create: (role: 'editor' | 'viewer'): string =>
          role === 'editor'
            ? 'Create link for editors'
            : 'Create link for viewers',
      },
      history: {
        title: 'History',
        on: 'This board keeps a history of its changes for 90 days.',
        off: 'The owner switched the history of this board off.',
        keep: 'Keep history',
        hint: 'Members can play back the changes of the last 90 days and restore an earlier state. Switched off, nothing is recorded and the history is hidden, but not deleted.',
      },
      details: {
        title: 'Details',
        created: 'Created',
        lastWorked: 'Last worked on',
        lastOpened: 'Last opened',
        notOpened: 'Not opened yet',
        atBy: (at: string, name: string) => `${at} by ${name}`,
      },
      deleteExplained:
        'The board moves to your trash and disappears for all its members. You can restore it from there for 30 days.',
      leaveExplained:
        'The board disappears from your overview. You need a new invitation to come back.',
      toTrash: 'Move to trash',
      leave: 'Leave',
      deleteBoard: 'Delete board',
    },
    share: {
      title: (name: string) => `Share “${name}”`,
      explained:
        'People you add here become members of every board you own in this folder and in the folders inside it, also of boards you put there later. Boards you take out of the folder are no longer shared with them.',
      invitesExplained:
        'Whoever opens a link signs in and can join the folder with the role of the link, and so every board you own in it. Revoking a link stops further joining; people who already joined stay until you remove them.',
    },
    edited: (date: string) => `Edited ${date}`,
    name: 'Name',
    move: {
      title: (name: string) => `Move “${name}”`,
      description:
        'Folders are your own order. Other members do not see where you file a board.',
      folder: 'Folder',
      noFolder: 'No folder',
      shared: 'It moves for everybody the folder is shared with.',
      noFolders:
        'You have no folders yet. Create one with “New folder” in the overview.',
      submit: 'Move',
    },
  },
  overview: {
    titles: {
      all: 'All boards',
      recent: 'Recent',
      shared: 'Shared with me',
    },
    empty: {
      all: 'There are no boards here yet.',
      folder: 'This folder is empty.',
      recent: 'You have not opened a board yet.',
      shared: 'Nobody has shared a board with you yet.',
    },
    folderNotFound: 'Folder not found',
    backToAll: 'Back to all boards',
    path: 'Path',
    search: 'Search boards',
    importBoard: 'Import board',
    newFolder: 'New folder',
    newBoard: 'New board',
    loading: 'Loading boards…',
    imported: (name: string, skipped: number) =>
      `“${name}” was imported. ${plural('en', skipped, {
        one: '1 element was',
        other: '# elements were',
      })} left out because this version of Boardcraft does not know them.`,
    openBoard: 'Open the board',
    folders: 'Folders',
    boards: 'Boards',
    noMatch: (query: string) => `No board matches “${query}”.`,
    noneTitle: 'No boards yet',
    noneExplained:
      'A board is a shared canvas for notes, shapes and arrows. Create your first one, or ask somebody for an invite link.',
    createBoard: 'Create a board',
    untitled: 'Untitled board',
    fromTemplate: 'Start from a template',
    createFolder: 'Create folder',
    renameBoard: 'Rename board',
    publishExplained:
      'Everybody on this instance can start a board from the template. It shows the board as it is now; later changes reach it only when you update it.',
    publish: 'Publish',
    updateTitle: (name: string) => `Update the template of “${name}”?`,
    updateExplained:
      'The template then shows the board as it is now. Its name, description and ratings stay. Boards already started from it do not change.',
    deleteTitle: (name: string) => `Delete “${name}”?`,
    leaveTitle: (name: string) => `Leave “${name}”?`,
    renameFolder: 'Rename folder',
    leaveFolderTitle: (name: string) => `Leave folder “${name}”?`,
    leaveFolderExplained:
      'The folder and the boards you have through it disappear from your overview. Boards you were added to yourself stay.',
    deleteFolderTitle: (name: string) => `Delete folder “${name}”?`,
    deleteFolder: 'Delete folder',
    deleteFolderExplained: (target: string) =>
      `The boards and folders in it are kept and move to “${target}”.`,
  },
  board: {
    toolbar: {
      /** Folds the toolbar at the top or bottom edge into two rows. */
      twoRows: 'Two rows',
      /** Folds the toolbar at a side into two columns. */
      twoColumns: 'Two columns',
    },
  },
  live: {
    button: 'Send a reaction',
    row: 'Reactions for everybody on the board',
    you: 'You',
    names: [
      'Thumbs up',
      'Heart',
      'Applause',
      'Laughing',
      'Surprised',
      'Celebrate',
    ],
  },
  boardView: {
    showEverything: 'Show everything',
  },
  miroImport: {
    button: 'Import from Miro',
    title: 'Import a board from Miro',
    intro:
      'Paste the link of a Miro board. Boardcraft makes a new board of yours from it; the Miro board stays as it is.',
    link: 'Link of the Miro board',
    linkPlaceholder: 'https://miro.com/app/board/…',
    access: 'Access to Miro',
    connect: 'Connect Miro',
    connectHint:
      'Miro asks you to let Boardcraft read your boards. The access is used for this import only.',
    connected: 'Miro is connected.',
    connectFailed: 'Connecting Miro did not work. Try again, or use a token.',
    connectUnavailable:
      'Connecting Miro is not set up on this instance. Use a token.',
    orToken: 'Use a Miro token instead',
    token: 'Miro access token',
    tokenHint:
      'In Miro, open your profile settings, then “Your apps”. Create an app with the permission boards:read, install it to your team and copy its access token. It is used for this import only and is not stored.',
    start: 'Import',
    reading: (done: number, total: number): string =>
      total > 0
        ? `Reading the board… ${done} of ${total} items`
        : 'Reading the board…',
    pictures: (done: number, total: number) =>
      `Copying pictures… ${done} of ${total}`,
    saving: 'Creating the board…',
    background:
      'You can close this window. The new board appears in your overview when it is ready.',
    done: (name: string, count: number) =>
      plural('en', count, {
        one: `“${name}” was imported with # element.`,
        other: `“${name}” was imported with # elements.`,
      }),
    skipped: 'Left out:',
    kinds: {
      document: 'documents',
      embed: 'embedded content',
      image: 'pictures that could not be copied',
      connector: 'arrows without both ends',
      preview: 'link previews',
      mindmap_node: 'mind map topics',
      doc_format: 'docs',
      data_table_format: 'tables',
      invalid: 'elements that broke the rules',
      other: 'other items',
    } as Record<string, string>,
    frames: 'Frames became rectangles with their title above them.',
    open: 'Open the board',
    again: 'Import another board',
    errors: {
      miro_link_invalid: 'This is not the link of a Miro board.',
      miro_not_connected: 'Connect Miro or paste a Miro token first.',
      miro_access_denied:
        'Miro did not accept the access. Check the token, or connect Miro again.',
      miro_board_not_found:
        'Miro did not allow access to this board. Check the link and whether you can open the board in Miro.',
      miro_unavailable: 'Miro could not be reached. Try again later.',
      miro_board_too_large:
        'The Miro board holds more than 5,000 elements, more than a board here can hold.',
      miro_import_running:
        'An import from Miro is already running. Wait until it is done.',
      miro_import_disabled:
        'The import from Miro is switched off on this instance.',
      miro_import_failed:
        'The import did not work. Nothing was created. Try again.',
      images_unavailable: 'This instance has no storage for images.',
    } as Record<string, string>,
    admin: {
      title: 'Import from Miro',
      description:
        'People can turn their Miro boards into boards of Boardcraft.',
      allow: 'Allow importing from Miro',
      hint: 'People paste a Miro token, or connect Miro with one click when a Miro app is set up.',
      oauthOn: 'A Miro app is set up: people can connect Miro.',
      oauthOff:
        'No Miro app is set up. Set BOARDCRAFT_MIRO_CLIENT_ID and BOARDCRAFT_MIRO_CLIENT_SECRET to let people connect Miro.',
    },
    log: (on: boolean): string => (on ? 'Miro import on' : 'Miro import off'),
  },
}

export type Messages = typeof en

export const messages: Messages = en
