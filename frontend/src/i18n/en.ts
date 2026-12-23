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
      disposable_email:
        'Addresses of disposable email services cannot be used. Enter a regular email address.',
      invalid_email_domain:
        'Enter one domain per line, such as example.com, and at most 1,000.',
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
      last_owner: 'A board needs an owner. Make someone else an owner first.',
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
      not_a_link:
        'Only web addresses starting with http:// or https:// can be added.',
      video_too_large: 'The video is larger than this instance allows.',
      unsupported_video: 'Only MP4 and WebM videos can be put on a board.',
      video_uploads_off: 'This instance takes no video files.',
      video_not_stored: 'The video could not be stored. Try again later.',
      video_not_received: 'The video did not arrive completely. Try again.',
      invalid_board_file: 'The file is not a valid Boardcraft board file.',
      board_file_too_large: 'The file is too large to import.',
      board_file_too_new:
        'The file comes from a newer version of Boardcraft. Update this instance to import it.',
      board_file_not_read: 'The file could not be read. Try again later.',
      miro_backup_file:
        'Miro encrypts its backup files (.rtb), so they cannot be imported. Import the board by its link with “Import from Miro” instead.',
      board_file_video_too_large:
        'A video in the file is larger than this instance allows.',
      invalid_video_limit: 'The largest video file must be from 0 to 2000 MB.',
      too_many_videos: 'At most 20 videos can be pasted at once.',
      invalid_language: 'This language is not offered.',
      guest_link_invalid: 'This guest link is no longer valid.',
      too_many_joins:
        'Too many guests joined from here. Wait a moment and try again.',
      invalid_guest_name: 'Give a name of 1 to 40 characters.',
      guest_links_off: 'Guest links are switched off on this instance.',
      guest_not_joined: 'Join the board with a name first.',
      no_encryption_key:
        'This server cannot store API keys yet. Its administrator has to set BOARDCRAFT_ENCRYPTION_KEY first.',
      invalid_provider: 'Choose a provider.',
      invalid_key: 'Enter the API key.',
      invalid_address:
        'Enter the address of the server’s OpenAI API, such as http://ollama:11434/v1.',
      invalid_model: 'Choose a model.',
      invalid_limit: 'A limit is a number from 0 to 100,000.',
      board_keys_off: 'Boards cannot store keys of their own on this server.',
      key_refused:
        'The provider refuses the API key. Check the key in the settings.',
      model_refused:
        'The provider does not offer the chosen model for this key. Choose another model in the settings.',
      provider_busy:
        'The AI provider is busy or cannot be reached. Try again in a moment.',
      limit_reached:
        'You have used up your requests to the assistant for today.',
      board_limit_reached:
        'This board has used up its requests to the assistant for today.',
      too_long:
        'The board and the conversation are too long for the model. Start a new conversation or select fewer elements.',
      declined: 'The model declined this request.',
      timeout:
        'The request took too long and was stopped. What was done until then stays.',
      failed: 'The assistant could not finish the request. Try again.',
      no_key: 'No API key is stored for the assistant of this board.',
      bad_audio:
        'The recording could not be used. Record again, for at most two minutes.',
      no_voice: 'Spoken requests are not set up for this board.',
      voice_limit_reached:
        'Too many recordings in a short time. Try again in a few minutes.',
      voice_refused:
        'The speech provider refuses the key or the model. An administrator has to check the settings.',
      voice_failed:
        'The recording could not be written down. Try again in a moment.',
      no_images:
        'This model cannot read pictures. Ask without them or choose another model.',
      bad_image:
        'A picture could not be read. Attach PNG, JPEG, WebP or GIF pictures of up to 5 MB.',
      assistant_busy: 'A request of yours is still running on this board.',
      invalid_confirmation:
        'This confirmation is not valid any more. Ask again.',
      delete_refused: 'The elements could not be deleted.',
      invalid_text: 'A request has 1 to 4000 characters.',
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
      glassStrength: 'Strength',
      glassStrengthHint:
        'How much of what lies beneath shows through the surfaces.',
    },
    toolbar: {
      title: 'Toolbar',
      description:
        'Which tools the toolbar of a board shows, and in which order. The others stay in the menu “More tools” and keep their keys. Saved with your account.',
    },
    assistants: {
      title: 'Assistants and API',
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
      apiOff: 'The administrator has switched the public API off.',
      apiAddress: 'Address of the public API',
      apiHowTo:
        'Scripts and other tools call it with a token from below, sent as',
      docs: 'API documentation (Swagger)',
      allBoards: 'all boards',
      onBoard: (name: string) => `only “${name}”`,
      boardTokensHint:
        'A token for one board only is created in the settings of that board.',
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
    sections: {
      label: 'Sections of the administration',
      overview: 'Overview',
      accounts: 'Accounts',
      settings: 'Settings',
      features: 'Features',
      log: 'Log',
      backToAccounts: 'Back to the accounts',
    },
    cockpit: {
      title: 'Server',
      description:
        'How the server instances are doing right now. Counts only: nobody is named.',
      people: 'People online',
      boards: 'Open boards',
      connections: 'Connections',
      accounts: 'Registered accounts',
      guests: (count: number) =>
        plural('en', count, {
          one: 'of them 1 guest',
          other: 'of them # guests',
        }),
      tabs: 'Browser tabs on boards',
      lastHour: 'People online in the last hour',
      noHistory: 'The history fills up once a minute.',
      chart: (now: string, max: string) =>
        `People online in the last hour: ${now} now, at most ${max}`,
      chartAt: (time: string, people: string) => `${time}: ${people} online`,
      instances: 'Instances',
      running: 'Running',
      unreachable: 'Not reachable',
      answered: 'Answered this page',
      version: 'Version',
      since: 'Running since',
      lastReport: 'Last report',
      memory: 'Memory',
      database: 'Database connections',
      of: (used: string, max: string) => `${used} of ${max}`,
      noLimit: 'no limit',
      updated: (time: string) => `Updated ${time}`,
      loading: 'Loading the figures…',
    },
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
    disposableEmails: {
      title: 'Disposable email addresses',
      description: 'Throwaway mailboxes cannot be used for new accounts.',
      listed: (count: number) =>
        plural('en', count, {
          one: 'The list of known disposable domains holds # domain and is updated daily.',
          other:
            'The list of known disposable domains holds # domains and is updated daily.',
        }),
      blocked: 'Also block these domains',
      blockedHint:
        'One domain per line. Their subdomains are blocked too. Existing accounts keep their address.',
      allowed: 'Allow these domains',
      allowedHint:
        'One domain per line, for domains that are wrongly on the list. They win over the list.',
    },
    videos: {
      title: 'Videos',
      description: 'Videos from YouTube and Vimeo on boards.',
      allow: 'Allow videos',
      hint: 'Editors can put videos from YouTube and Vimeo on boards. Nothing is loaded from there until somebody plays a video. While it is off, videos on boards show only their preview picture.',
      uploadLimit: 'Largest video file (MB)',
      uploadHint: (max: number) =>
        `Editors can upload their own MP4 and WebM videos up to this size, from 0 to ${max} MB. 0 switches uploads off; links to YouTube and Vimeo keep working.`,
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
    publicApi: {
      title: 'Public API',
      description:
        'Scripts and other tools that read and fill boards with a token, under /api/v1.',
      allow: 'Allow the public API',
      hint: 'People can create tokens for their account or for one board and use them with the REST API, described with OpenAPI and Swagger. Switching it off answers every call with 404 at once; tokens are kept.',
    },
    guestLinks: {
      title: 'Guest links',
      description:
        'People without an account on a board, through a link from its owner.',
      allow: 'Allow guest links',
      hint: 'Owners can let people without an account onto a board through a link that ends. Switching it off takes every guest off at once; links that have not run out work again when you switch it back on.',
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
      publicApi: (on: boolean): string =>
        on ? 'switched the public API on' : 'switched the public API off',
      noteSize: (size: string) => `set the size of new sticky notes to ${size}`,
      blockedEmailDomains: 'changed the blocked email domains',
      allowedEmailDomains: 'changed the allowed email domains',
      videoUploadMb: (megabytes: string) =>
        `set the largest video file to ${megabytes} MB`,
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
    moved: (name: string, folder: string | null): string =>
      folder === null
        ? `Moved “${name}” to All boards.`
        : `Moved “${name}” to “${folder}”.`,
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
      makeOwnerNamed: (name: string) => `Make ${name} an owner`,
      transferQuestion: (name: string) => `Make ${name} an owner?`,
      transferExplained: (name: string, board: string) =>
        `Make ${name} an owner of “${board}” too? ${name} will be able to do everything you can: manage who has access, remove people, including you, and delete the board. You stay an owner.`,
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
      tokens: {
        title: 'API tokens',
        explained:
          'Tokens for scripts, assistants and other tools that reach only this board, through the public API and the MCP server. They never allow more than the role of the person who created them.',
        ownerExplained:
          'As an owner, you see the tokens of everybody on this board and can revoke them.',
        none: 'There are no tokens for this board.',
        by: (name: string) => `by ${name}`,
        off: 'The administrator has switched the public API and assistants off.',
        readOnlyRole: 'As a viewer, you can create tokens that only read.',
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
    showMore: 'Show more boards',
    shown: (shown: number, total: number) => `${shown} of ${total} boards`,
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
  guests: {
    linksTitle: 'Guest links',
    linksExplained:
      'Whoever opens a guest link joins the board without an account, under a name of their choice, until the link ends. Guests never become members and cannot react, comment, upload or see who has access.',
    linkFor: (role: 'editor' | 'viewer'): string =>
      role === 'editor' ? 'Guests can edit' : 'Guests can view',
    copyLabel: (role: 'editor' | 'viewer'): string =>
      role === 'editor' ? 'Guest link to edit' : 'Guest link to view',
    endsOn: (date: string) => `Works until ${date}`,
    untilRevoked: 'Works until you revoke it',
    lifetime: 'How long the link works',
    lifetimes: {
      day: '1 day',
      week: '7 days',
      month: '30 days',
      none: 'Until revoked',
    },
    create: (role: 'editor' | 'viewer'): string =>
      role === 'editor'
        ? 'Create guest link to edit'
        : 'Create guest link to view',
    revoke: (role: 'editor' | 'viewer'): string =>
      role === 'editor'
        ? 'Revoke guest link to edit'
        : 'Revoke guest link to view',
    guestsTitle: 'Guests of this link',
    noGuests: 'Nobody has joined yet.',
    lastSeen: (date: string) => `last there ${date}`,
    remove: (name: string) => `Remove ${name}`,
    tag: 'Guest',
    pageTitle: 'Join as a guest',
    invitedTo: (board: string) => `You are invited to “${board}” as a guest.`,
    chooseTitle: 'Join the board',
    invitedToBoard: (board: string) => `You are invited to “${board}”.`,
    withAccount: 'Join with my account',
    withAccountHint: (name: string) =>
      `As ${name}. You become a member and find the board among your boards.`,
    alreadyMember: 'You are already on this board. It opens with your account.',
    asGuest: 'Join as a guest',
    asGuestHint: 'Under a name of your choice, without your account.',
    canEdit: 'You can view and change the board.',
    canView: 'You can view the board.',
    yourName: 'Your name',
    nameHint: 'Shown to the others on the board.',
    join: 'Join',
    joining: 'Joining…',
    nameMissing: 'Enter a name.',
    invalid: 'This guest link is no longer valid.',
    invalidHint: 'Ask whoever sent it for a new one.',
    boardFull: 'This board has too many guests right now. Try again later.',
    ended: 'Your access to this board has ended.',
    endedHint: 'The link was revoked, has run out, or the owner removed you.',
  },
  board: {
    colors: {
      yellow: 'Yellow',
      orange: 'Orange',
      pink: 'Pink',
      purple: 'Purple',
      blue: 'Blue',
      green: 'Green',
      ink: 'Black',
      grey: 'Grey',
      red: 'Red',
      white: 'White',
      brown: 'Brown',
      lime: 'Lime',
      teal: 'Teal',
      cyan: 'Cyan',
      magenta: 'Magenta',
    },
    shapes: { rectangle: 'Rectangle', ellipse: 'Ellipse', diamond: 'Diamond' },
    timerModes: { countdown: 'Countdown', stopwatch: 'Stopwatch' },
    routes: { straight: 'Straight', elbow: 'Elbow', curved: 'Curved' },
    heads: {
      arrow: 'Arrow',
      open: 'Open arrow',
      circle: 'Circle',
      diamond: 'Diamond',
      bar: 'Bar',
      crowfoot: "Crow's foot",
    },
    dashes: { solid: 'Solid', dashed: 'Dashed', dotted: 'Dotted' },
    lineWidths: { thin: 'Thin', medium: 'Medium', thick: 'Thick' },
    penWidths: {
      fine: 'Fine',
      medium: 'Medium',
      bold: 'Bold',
      highlighter: 'Highlighter',
    },
    reactions: {
      'thumbs-up': 'Thumbs up',
      'thumbs-down': 'Thumbs down',
      heart: 'Heart',
      party: 'Party',
      laugh: 'Laugh',
      thinking: 'Thinking',
    },
    parkingLabel: 'Done',
    inboxLabel: 'Add your notes',
    breakout: {
      room: 'Room',
      roomNumber: (n: number) => `Room ${n}`,
      menu: 'Breakout rooms',
      title: 'Breakout rooms',
      intro:
        'Split the people on the board into groups. Each group works in a room of the board.',
      noRooms: 'There are no rooms on the board yet.',
      createRooms: 'Create rooms',
      count: 'Number of rooms',
      copySelection: 'Copy the selection into every room',
      create: 'Create',
      created: (count: number) =>
        plural('en', count, {
          one: 'Created 1 room',
          other: 'Created # rooms',
        }),
      unassigned: 'Not in a room',
      nobody: 'Nobody yet',
      away: 'away',
      moveTo: (name: string) => `Room of ${name}`,
      noRoom: 'No room',
      shuffle: 'Shuffle',
      shuffleHint: 'Spread everybody evenly over the rooms',
      duration: 'Duration',
      minutes: (minutes: number) => `${minutes} min`,
      noTimer: 'No timer',
      start: 'Start breakout',
      needsPeople: 'Put people into rooms first.',
      running: 'Breakout running',
      bringBack: 'Bring everyone back',
      manage: 'Manage rooms',
      goTo: 'Go to a room',
      inRoom: (name: string) => `You’re in ${name}`,
      backToRoom: 'Back to my room',
      timesUp: 'Time’s up',
      notInRoom: 'You’re not in a room',
      sentTo: (name: string) => `You’re now in ${name}`,
      ended: 'The breakout has ended',
      bar: 'Breakout',
      refused: {
        breakout_running: 'A breakout is already running.',
        breakout_empty: 'Put people into rooms first.',
        failed: 'The breakout could not be changed.',
        offline: 'Not connected: the breakout cannot be changed now.',
      },
    },
    tools: {
      select: 'Select',
      hand: 'Move the view',
      note: 'Sticky note',
      shape: 'Shape',
      text: 'Text',
      pen: 'Pen',
      eraser: 'Eraser',
      arrow: 'Arrow',
      icon: 'Emoji and icons',
      timer: 'Timer',
      todo: 'To-do list',
      parking: 'Parking lot',
      inbox: 'Note inbox',
      pad: 'Note pad',
      dotpool: 'Dot pool',
      mood: 'Mood meter',
      ranking: 'Ranking',
      wheel: 'Wheel of fortune',
      poll: 'Poll',
      table: 'Table',
      timeline: 'Timeline',
      matrix: '2×2 matrix',
      mindmap: 'Mind map',
      room: 'Room',
      anonymous: 'Anonymous area',
      image: 'Image',
      video: 'Video',
      link: 'Link',
    },
    table: {
      column: (n: number) => `Column ${n}`,
      row: (n: number) => `Row ${n}`,
      unnamed: 'unnamed',
      name: (
        columns: number,
        columnNames: string,
        rows: number,
        rowNames: string,
      ) =>
        `Table with ${plural('en', columns, { one: '1 column', other: '# columns' })}: ${columnNames}` +
        (rows === 0
          ? ''
          : `; ${plural('en', rows, { one: '1 row', other: '# rows' })}: ${rowNames}`),
      sorted: (count: number, where: string) =>
        `Sorted ${plural('en', count, { one: 'a note', other: '# notes' })} into ${where}`,
      aColumn: 'a column',
      aRow: 'a row',
      theColumn: 'the column',
      theRow: 'the row',
      added: (name: string) => `Added ${name}`,
      removed: (name: string) => `Removed ${name}`,
    },
    timeline: {
      milestone: 'Milestone',
      phase: 'Phase',
      today: 'Today',
      week: (n: number) => `W${n}`,
      quarter: (n: number) => `Q${n}`,
      scales: {
        day: 'Days',
        week: 'Weeks',
        month: 'Months',
        quarter: 'Quarters',
      },
      name: (start: string, end: string, milestones: number, phases: number) =>
        `Timeline from ${start} to ${end}, ${plural('en', milestones, { one: '1 milestone', other: '# milestones' })}, ${plural('en', phases, { one: '1 phase', other: '# phases' })}`,
      dated: (count: number, date: string) =>
        `Put ${plural('en', count, { one: 'a note', other: '# notes' })} on ${date}`,
      settings: 'Timeline settings',
      start: 'Start',
      end: 'End',
      scale: 'Scale',
      milestones: 'Milestones',
      phases: 'Phases',
      addMilestone: 'Add milestone',
      addPhase: 'Add phase',
      noMilestones: 'No milestones yet.',
      noPhases: 'No phases yet.',
      title: 'Title',
      date: 'Date',
      from: 'From',
      to: 'To',
      lane: 'Lane',
      laneNumber: (n: number) => `Lane ${n}`,
      remove: (name: string) => `Remove ${name}`,
    },
    matrix: {
      templates: {
        effort: {
          name: 'Effort / value',
          x: 'Effort',
          y: 'Value',
          quadrants: ['Quick wins', 'Big bets', 'Fill-ins', 'Time sinks'],
        },
        urgent: {
          name: 'Urgent / important',
          x: 'Urgency',
          y: 'Importance',
          quadrants: ['Schedule', 'Do now', 'Drop', 'Delegate'],
        },
        risk: {
          name: 'Probability / impact',
          x: 'Probability',
          y: 'Impact',
          quadrants: ['Watch', 'Act now', 'Accept', 'Reduce'],
        },
        blank: {
          name: 'Blank',
          x: 'Axis 1',
          y: 'Axis 2',
        },
      } as Record<
        'effort' | 'urgent' | 'risk' | 'blank',
        { name: string; x: string; y: string; quadrants?: string[] }
      >,
      where: ['top left', 'top right', 'bottom left', 'bottom right'],
      untitled: 'untitled',
      quadrant: (where: string, title: string, count: number): string =>
        `${where}: ${title}, ${plural('en', count, { one: '1 note', other: '# notes' })}`,
      name: (x: string, y: string, quadrants: string): string =>
        `2×2 matrix, ${x} across, ${y} up; ${quadrants}`,
    },
    comments: {
      refusals: {
        too_many_comments: 'This element holds as many comments as it can.',
        forbidden:
          'Only its writer and the owner of the board can delete a comment.',
      } as Record<string, string>,
    },
    announce: {
      wheelPicked: (text: string) => `The wheel picked ${text}.`,
      pasted: (count: number) =>
        plural('en', count, {
          one: 'Pasted 1 element.',
          other: 'Pasted # elements.',
        }),
      copied: (count: number) =>
        plural('en', count, {
          one: 'Copied 1 element.',
          other: 'Copied # elements.',
        }),
      imagesNotPasted: 'The images could not be pasted onto this board.',
      pastedWithoutImages:
        'Pasted without the images, which could not be copied onto this board.',
      connected: (count: number) =>
        plural('en', count, {
          one: 'Connected with an arrow.',
          other: 'Connected with # arrows.',
        }),
      locked: 'Locked',
      unlocked: 'Unlocked',
      deleted: (count: number) =>
        plural('en', count, { one: 'Deleted', other: 'Deleted # elements' }),
      focus: (description: string, at: number, of: number, selected: boolean) =>
        `${description}, ${at} of ${of}${selected ? ', selected' : ''}`,
      selected: (count: number) =>
        plural('en', count, {
          one: 'Selected',
          other: 'Selected, # elements in all',
        }),
      notSelected: (count: number) =>
        count === 0
          ? 'Not selected'
          : plural('en', count, {
              one: 'Not selected, 1 element remains selected',
              other: 'Not selected, # elements remain selected',
            }),
      aligned: {
        left: 'Aligned left',
        centerX: 'Aligned on their horizontal centres',
        right: 'Aligned right',
        top: 'Aligned top',
        centerY: 'Aligned on their vertical centres',
        bottom: 'Aligned bottom',
      },
      distributedX: 'Distributed horizontally',
      distributedY: 'Distributed vertically',
      imagesPlaced: (count: number) =>
        plural('en', count, { one: 'Image placed', other: '# images placed' }),
      pastedImage: 'Pasted image',
      stacked: (count: number) =>
        plural('en', count, {
          one: 'Stacked a note',
          other: 'Stacked # notes',
        }),
      spread: (count: number) =>
        plural('en', count, { one: 'Spread 1 note', other: 'Spread # notes' }),
      tookTop: 'Took the top note off the stack',
      grouped: (count: number) => `Grouped ${count} elements`,
      ungrouped: 'Ungrouped',
      inboxOffline:
        'The inbox can be opened again when the board is connected.',
      commentsOffline:
        'Comments can be written and deleted when the board is connected.',
      commentFailed: 'The comment could not be saved.',
      inboxFailed: 'The inbox could not be opened or closed.',
      timesUp: (label: string) =>
        label === '' ? "Time's up" : `Time's up: ${label}`,
      stoppedFollowing: (name: string) => `Stopped following ${name}.`,
      followsYou: (name: string) => `${name} follows your view.`,
      tooManyReactions: (count: number) =>
        `This note already has ${count} different reactions, as many as it can show.`,
      todoToggled: (text: string, done: boolean) =>
        `${text || 'Entry'} ${done ? 'done' : 'not done'}`,
      chooseFirst: 'Choose an emoji or an icon in the picker first',
      linkPlaced: 'Link card placed',
      linkChanged: 'Link changed',
      videoPlaced: 'Video placed',
      listFull: (count: number) => `A list holds at most ${count} entries`,
      chosen: (name: string) =>
        `${name} chosen. Click on the board to place it.`,
      linkCopied: 'Link copied',
      timerRefusals: {
        timer_exists: 'A timer is already running.',
        forbidden: 'Only editors can control the timer.',
      } as Record<string, string>,
      timerOffline:
        'The timer can be controlled again when the board is connected.',
      timersOffline:
        'Timers can be controlled again when the board is connected.',
      videosOffline:
        'Videos can be controlled again when the board is connected.',
      timerFailed: 'The timer could not be changed.',
      videoFailed: 'The video could not be controlled.',
    },
    you: 'You',
    reading: {
      locked: (described: string) => `${described}, locked`,
      noteWithDrawing: (color: string) => `${color} sticky note with drawing`,
      note: (color: string) => `${color} sticky note`,
      shape: (color: string, shape: string) =>
        `${color} ${shape.toLowerCase()}`,
      text: 'Text',
      drawing: (color: string) => `${color} drawing`,
      arrow: 'Arrow',
      line: 'Line',
      icon: (color: string, icon: string) => `${color} icon “${icon}”`,
      emoji: (emoji: string) => `Emoji ${emoji}`,
      image: 'Image',
      link: (site: string) => `Link to ${site}`,
      video: (provider: string) => `${provider} video`,
      timer: (color: string, mode: string) => `${color} ${mode.toLowerCase()}`,
      centre: 'Mind map centre',
      inName: (mode: string) => mode.toLowerCase(),
      topic: 'Topic',
      parking: (color: string) => `${color} parking lot`,
      inbox: (color: string) => `${color} note inbox`,
      pad: (color: string) => `${color} note pad`,
      mood: (count: number, average: number | null, named: boolean): string =>
        `Mood meter, ${named ? 'with names' : 'anonymous'}, ${plural('en', count, { one: '1 answer', other: '# answers' })}${average === null ? '' : `, average ${average} of 100`}`,
      ranking: (
        color: string,
        title: string,
        count: number,
        first: string,
      ): string =>
        `${color} ranking${title === '' ? '' : ` “${title}”`}, ${plural('en', count, { one: '1 entry', other: '# entries' })}${first === '' ? '' : `, first: ${first}`}`,
      poll: (
        question: string,
        count: number,
        leading: string | null,
        named: boolean,
        closed: boolean,
      ): string =>
        `Poll “${question}”, ${named ? 'with names' : 'anonymous'}, ${plural('en', count, { one: '1 vote', other: '# votes' })}${leading === null ? '' : `, leading: ${leading}`}${closed ? ', closed' : ''}`,
      dotPool: (colors: string, named: boolean): string =>
        `Dot pool (${colors.toLowerCase()}), ${named ? 'with names' : 'anonymous'}`,
      wheel: (count: number, pick?: string): string =>
        `Wheel of fortune, ${plural('en', count, { one: '1 entry', other: '# entries' })}${pick === undefined ? '' : `, last pick: ${pick}`}`,
      dot: (color: string, name?: string) =>
        `${color} dot${name === undefined ? '' : ` from ${name}`}`,
      room: (color: string, name: string) => `${color} room “${name}”`,
      anonymousArea: (color: string, name: string) =>
        `${color} anonymous area “${name}”`,
      todo: (color: string, progress: string) =>
        `${color} to-do list${progress === '' ? '' : `, ${progress} done`}`,
      level: (depth: number) => `level ${depth}`,
      children: (count: number) =>
        count === 0
          ? 'no children'
          : plural('en', count, { one: '1 child', other: '# children' }),
      folded: (hidden: number) => `folded, ${hidden} hidden`,
      quoted: (kind: string, text: string) => `${kind} “${text}”`,
      between: (kind: string, start: string, end: string) =>
        `${kind} between ${start} and ${end}`,
      fromTo: (kind: string, start: string | null, end: string | null) =>
        [kind, start && `from ${start}`, end && `to ${end}`]
          .filter(Boolean)
          .join(' '),
      nothingSelected: 'Nothing selected',
      oneSelected: (described: string) => `${described}, selected`,
      manySelected: (count: number) => `${count} elements selected`,
    },
    timer: {
      notStarted: 'not started',
      setTo: (time: string) => `set to ${time}`,
      timesUp: "time's up",
      left: (time: string, paused: boolean) =>
        `${time} left${paused ? ', paused' : ''}`,
      counted: (time: string, paused: boolean) =>
        `${time}${paused ? ', paused' : ''}`,
    },
    ranking: {
      mine: 'Mine',
      result: 'Result',
      ownHint: 'Drag to sort your own order',
      sortedCount: (count: number): string =>
        count === 0
          ? 'Nobody has sorted yet'
          : plural('en', count, {
              one: '1 person sorted',
              other: '# people sorted',
            }),
      sortedBy: (names: string) => `Sorted by ${names}`,
      label: (title: string): string =>
        title === '' ? 'Ranking' : `Ranking ${title}`,
      editing: (ranking: string) => `Editing ${ranking}`,
      titleField: 'Title of the ranking',
      entry: (place: number) => `Place ${place}`,
      emptyEntry: 'Empty entry',
      moveHint: 'Drag to move, or Alt + arrow keys',
      move: (entry: string) => `Move ${entry === '' ? 'entry' : entry}`,
      frozen: 'Frozen',
      settings: 'Ranking settings',
      own: 'Everyone sorts on their own',
      ownOn: 'Each person sorts their own order; the ranking shows the result.',
      ownOff: 'Everybody sorts one shared list.',
      names: 'Show names',
      namesOn: 'The result lists who sorted.',
      namesOff: 'Nobody sees who sorted how.',
      top: 'Highlighted places',
      fewer: 'Highlight fewer places',
      more: 'Highlight more places',
      freeze: 'Freeze order',
      thaw: 'Thaw order',
      showMine: 'Show my order',
      showResult: 'Show result',
      unrank: 'Take back my order',
      clear: 'Take all orders back',
      addEntry: 'Add entry',
      full: (max: number) => `A ranking holds at most ${max} entries.`,
      moved: (entry: string, place: number) =>
        `${entry === '' ? 'Entry' : entry} moved to place ${place}`,
      added: (entry: string) =>
        `${entry === '' ? 'Note' : entry} added to the ranking`,
      average: (average: string) => `average place ${average}`,
    },
    todo: {
      progress: (done: number, total: number, hidden: number) =>
        total === 0
          ? ''
          : `${done} of ${total}` + (hidden > 0 ? ` · ${hidden} hidden` : ''),
    },
    poll: {
      newQuestion: 'Question?',
      yes: 'Yes',
      no: 'No',
      votes: (count: number): string =>
        plural('en', count, { one: '1 vote', other: '# votes' }),
      result: (count: number, percent: string): string =>
        `${plural('en', count, { one: '1 vote', other: '# votes' })}, ${percent}`,
      closed: 'Closed',
      votedBy: (names: string) => `Voted by ${names}`,
      yourChoice: 'Your choice',
      settings: 'Poll settings',
      question: 'Question',
      answers: 'Answers',
      answer: (n: number) => `Answer ${n}`,
      addAnswer: 'Add an answer',
      removeAnswer: (n: number) => `Remove answer ${n}`,
      multi: 'Several answers per person',
      names: 'Show who voted',
      namesOn: 'Each answer shows who chose it.',
      namesOff: 'Nobody sees who voted for what.',
      hide: 'Hide the result',
      hideOn: 'Only the number of votes shows until you show the result.',
      hideOff: 'Everybody sees the result as the votes come in.',
      close: 'Close the poll',
      open: 'Open the poll again',
      restart: 'Start again',
      yourVote: 'Your vote',
      closedHint: 'The poll is closed: nobody can vote.',
    },
    menu: {
      board: 'Board',
      selection: 'Selection',
      selectAll: 'Select all',
      selectSeveral: 'Select several',
      editLabel: 'Edit label',
      unparkAll: 'Unpark all',
      duplicate: 'Duplicate',
      toFront: 'Bring to front',
      toBack: 'Send to back',
      connect: 'Connect with arrows',
      rotate: 'Rotate 90°',
      straighten: 'Straighten',
      tearOff: 'Tear off a note',
      takeDot: 'Take a dot',
      stack: 'Stack',
      takeTop: 'Take top note',
      spreadRow: 'Spread into a row',
      spreadGrid: 'Spread into a grid',
      group: 'Group',
      ungroup: 'Ungroup',
      lock: 'Lock',
      unlock: 'Unlock',
      delete: 'Delete',
      align: {
        left: 'Align left',
        centerX: 'Align horizontal centres',
        right: 'Align right',
        top: 'Align top',
        centerY: 'Align vertical centres',
        bottom: 'Align bottom',
      },
      distribute: {
        x: 'Distribute horizontally',
        y: 'Distribute vertically',
      },
    },
    bar: {
      colour: 'Colour',
      shapeColour: 'Colour of the shape',
      timerColour: 'Colour of the timer',
      iconColour: 'Colour of the icon',
      comments: (count: number) =>
        count === 0 ? 'Comments' : `Comments (${count})`,
      editLink: 'Edit link',
      playTogether: 'Play for everybody',
      dotPool: 'Dot pool settings',
      dotColours: 'Colours of the dots',
      dotColoursHint: 'Up to six.',
      dotNames: 'Show names on dots',
      dotNamesOn: 'Each dot shows who placed it.',
      dotNamesOff: 'Nobody sees who placed which dot.',
      moodSettings: 'Mood meter settings',
      moodMine: 'Your slider',
      moodNotYet: 'Not placed yet',
      moodOf: 'of 100',
      moodUnset: 'Take my slider back',
      moodClear: 'Take all sliders back',
      moodNames: 'Show names on sliders',
      moodNamesOn: 'Each slider shows whose it is.',
      moodNamesOff: 'Nobody sees whose slider is whose.',
      moodHint: 'Press the scale to place your slider',
      wheelSettings: 'Wheel settings',
      wheelEntries: 'Entries',
      wheelEntriesHint: 'One per line, up to 100.',
      wheelPeople: 'Add people on the board',
      wheelNotes: (count: number) =>
        plural('en', count, {
          one: 'Add the selected note',
          other: 'Add the # selected notes',
        }),
      wheelOnce: 'Each only once',
      wheelOnceOn: 'A pick is taken out until you start over.',
      wheelOnceOff: 'Every entry can come up again.',
      wheelSpin: 'Spin',
      wheelReset: 'Start over',
      wheelLeft: (left: number, all: number) => `${left} of ${all} left`,
      wheelTap: 'Press the middle to spin',
      wheelEmpty: 'Add entries to spin',
      wheelAllPicked: 'Everything was picked',
      matrixSettings: 'Matrix settings',
      matrixTemplate: 'Template',
      matrixTemplateHint:
        'Sets the axes, titles and colours. Notes stay where they are.',
      matrixCounts: 'Show counts',
      matrixCountsHint: 'Each quadrant shows how many notes lie in it.',
      textSize: 'Text size',
      showDone: 'Show done',
      hideDone: 'Hide done',
      defaultSize: 'Default size',
      spreadOut: 'Spread out',
      react: 'React',
      reactions: 'Reactions',
      moreEmoji: 'More emoji…',
      reactWith: 'React with an emoji',
      editText: 'Edit text',
      mark: 'Mark',
      marks: 'Marks',
      moreMarks: 'More emoji and icons…',
      removeMark: 'Remove mark',
      markWith: 'Mark with an emoji or an icon',
      markNames: {
        plus: 'Plus',
        minus: 'Minus',
        thumbsUp: 'Thumbs up',
        thumbsDown: 'Thumbs down',
        check: 'Check mark',
        cross: 'Cross',
        question: 'Question mark',
        star: 'Star',
        warning: 'Warning',
        idea: 'Idea',
      },
    },
    island: {
      boardMenu: ', board menu',
      background: 'Background',
      grid: 'Grid',
      plain: 'Plain',
      timer: 'Timer',
      exportImage: 'Export as image',
      exportPdf: 'Export as PDF…',
      resultsPdf: 'Results document (PDF)…',
      exportFile: 'Export as Boardcraft file',
      snapping: 'Snapping',
      snapGrid: 'Snap to grid',
      noGrid: 'This board shows no grid.',
      snapElements: 'Snap to elements',
      snapsBoth: 'Snaps to the grid and to elements',
      snapsGrid: 'Snaps to the grid only',
      snapsElements: 'Snaps to elements only',
      snapsOff: 'Off',
    },
    history: {
      of: (name: string) => `History of ${name}`,
      back: 'Back to the board',
      loading: 'Loading history…',
      empty: 'This board has no history yet. It starts with the next change.',
      gap: 'While history was off',
      guest: 'A guest or a removed account',
      somebody: 'Somebody',
      title: 'Time machine',
      stepBack: 'Step back',
      stepForward: 'Step forward',
      pause: 'Pause',
      play: 'Play',
      step: 'Step',
      stepOf: (position: number, total: number) =>
        `Step ${position} of ${total}`,
      start: 'Start',
      speed: 'Speed',
      restore: 'Restore this state',
      restoreTitle: 'Restore this state?',
      restoreExplained:
        'The board will look as it did at this step, for everybody on it.',
    },
    editor: {
      label: 'Label',
      columnName: 'Column name',
      rowName: 'Row name',
      quadrantTitle: 'Title of the quadrant',
      axisName: 'Name of the axis',
      list: (title: string) =>
        title === '' ? 'To-do list' : `To-do list ${title}`,
      editing: (list: string) => `Editing ${list.toLowerCase()}`,
      emptyEntry: 'Empty entry',
      listTitle: 'Title of the list',
      title: 'Title',
      move: (entry: string) => `Move ${entry === '' ? 'entry' : entry}`,
      dragHint: 'Drag to move, or Alt + arrow keys',
      entry: (n: number) => `Entry ${n}`,
    },
    inbox: {
      underAMinute: 'less than a minute left',
      left: (hours: number, minutes: number) =>
        hours === 0
          ? `${minutes} min left`
          : minutes === 0
            ? `${hours} h left`
            : `${hours} h ${minutes} min left`,
      minutes: (n: number) => `${n} min`,
      hours: (n: number) => `${n} h`,
      day: '1 day',
      fallbackName: 'note inbox',
      closed: 'Closed for guests',
      scan: (left: string) => `Scan to send a note · ${left}`,
      howLong: 'How long',
      openFor: (name: string, duration: string) =>
        `Open ${name} for guests for ${duration}`,
      open: 'Open for guests',
      copyLink: 'Copy link',
      qr: (name: string) => `QR code to send notes to ${name}`,
      qrClosed: 'Closed',
      close: (name: string) => `Close ${name}`,
    },
    commentsPanel: {
      title: 'Comments',
      close: 'Close comments',
      none: 'No comments yet.',
      deleteBy: (name: string) => `Delete comment by ${name}`,
      delete: 'Delete comment',
      write: 'Write a comment',
      placeholder: 'Write a comment…',
      send: 'Comment',
    },
    parking: {
      lot: 'parking lot',
      parkedIn: (lot: string) => `Parked in ${lot}`,
      nobody: 'Nobody parked yet',
      count: (done: number, total: number) => `${done} of ${total} done`,
      parkMe: 'Park me',
      unparkMe: 'Unpark me',
      youUnpark: 'You, parked: unpark',
      away: '(away)',
    },
    timerUi: {
      board: 'Board timer',
      paused: 'Paused',
      startedBy: (name: string) => `Started by ${name}`,
      startedByPrefix: 'Started by ',
      resume: 'Resume',
      stop: 'Stop',
      endSound: 'End sound',
      dialogDescription: 'A countdown that everybody on this board sees.',
      presets: 'Presets',
      ownTime: 'Own time',
      minutes: 'Minutes',
      seconds: 'Seconds',
      start: 'Start',
      range: 'Choose a time from 5 seconds to 3 hours.',
      settings: 'Timer settings',
      labelExample: 'Group A',
      mode: 'Mode',
      time: 'Time',
      resets: 'A new mode or time resets the timer.',
      sound: 'Timer sound',
      fallbackName: 'timer',
      reset: 'Reset',
      addMinute: '+1 min',
      command: (action: string, label: string) => `${action} ${label}`,
    },
    people: {
      reconnecting: 'Reconnecting…',
      list: 'People on this board',
      you: (name: string) => `${name} (you)`,
      follow: (name: string) => `Follow ${name}`,
      stopFollowing: (name: string) => `Stop following ${name}`,
      following: (name: string) => `Following ${name}`,
      share: 'Share',
    },
    video: {
      name: (title: string, provider: string) =>
        title === '' ? `${provider} video` : `${title} (${provider})`,
      play: (name: string) => `Play ${name}`,
      playTogether: (name: string) => `Play ${name} for everybody`,
      pauseTogether: (name: string) => `Pause ${name} for everybody`,
      close: (name: string) => `Close ${name}`,
      together: (name: string) => `${name}, played for everybody`,
      position: (name: string) => `Position in ${name}`,
      soundOn: 'Turn sound on',
      unmute: (name: string) => `Turn sound of ${name} on`,
      mute: (name: string) => `Mute ${name}`,
      onlyProviders: 'Only videos of YouTube and Vimeo can be shown.',
      dialogDescription:
        'Paste a link to a video on YouTube or Vimeo. Nothing is loaded from there until somebody plays it.',
      link: 'Link',
      add: 'Add video',
      fileSource: 'video file',
      dialogDescriptionWithFiles:
        'Paste a link to a video on YouTube or Vimeo, or upload an MP4 or WebM file of your own.',
      orFile: 'Or upload a video file',
      chooseFile: 'Video file',
      fileHint: (megabytes: number) =>
        `MP4 or WebM, at most ${megabytes} MB. A still from it becomes its preview picture.`,
      upload: 'Upload video',
      uploading: (percent: number) => `Uploading … ${percent} %`,
      uploadProgress: 'Upload progress',
      tooLarge: (megabytes: number) =>
        `The video is larger than ${megabytes} MB.`,
      notPlayable:
        'This browser cannot play the file. Only MP4 and WebM videos are accepted.',
      cannotPlayHere: 'This video cannot be played here.',
      dropHint: 'Drop a video file to upload it',
    },
    link: {
      open: (name: string) => `Open ${name} in a new tab`,
      openShort: 'Open link',
      onlyWeb:
        'Only web addresses starting with http:// or https:// can be added.',
      dialogDescription:
        'Paste the address of a web page. Boardcraft reads its title, description and preview picture once; your browser does not load the page.',
      address: 'Address',
      add: 'Add link',
      editTitle: 'Edit link',
      reading: 'Reading the page …',
    },
    pdf: {
      title: 'Export as PDF',
      paper: 'Paper',
      papers: {
        fit: 'The whole board on one page',
        a4: 'A4',
        a3: 'A3',
        letter: 'Letter',
      },
      orientation: 'Orientation',
      landscape: 'Landscape',
      portrait: 'Portrait',
      split:
        'The board is printed at its own size and split onto as many pages as it needs, at most 64.',
      print: 'Open print dialog',
      failed: 'The PDF could not be made.',
    },
    picker: {
      emoji: 'Emoji',
      searchEmoji: 'Search emoji',
      loadingEmoji: 'Loading emoji…',
      emojiFailed: 'The emoji could not be loaded.',
      noEmoji: 'No emoji found',
      allEmoji: 'All emoji',
      icons: 'Icons',
      searchIcons: 'Search icons',
      loadingIcons: 'Loading icons…',
      iconsFailed: 'The icons could not be loaded.',
      noIcon: 'No icon found',
      allIcons: 'All icons',
      results: 'Results',
      recent: 'Recent',
      reactHint: 'Choose an emoji to react with.',
      markHint: 'Choose an emoji or an icon for the topic.',
      emojiHint: 'Choose an emoji, then click on the board.',
      iconHint: 'Choose an icon, then click on the board.',
      place: (emoji: string) => `Click on the board to place ${emoji}.`,
      placeQuoted: (icon: string) => `Click on the board to place “${icon}”.`,
      kind: 'Kind',
      category: 'Category',
      allCategories: 'All categories',
      opacity: 'Opacity',
      noFill: 'No fill',
      head: (end: 'start' | 'end'): string =>
        end === 'start' ? 'Head at the start' : 'Head at the end',
      none: 'None',
      style: 'Style',
      width: 'Width',
      form: 'Form',
      skinTone: 'Skin tone',
      skinTones: {
        0: 'No skin tone',
        1: 'Light skin tone',
        2: 'Medium-light skin tone',
        3: 'Medium skin tone',
        4: 'Medium-dark skin tone',
        5: 'Dark skin tone',
      },
    },
    tableControls: {
      'add-column': 'Add a column',
      'add-row': 'Add a row',
      'remove-column': 'Remove this column',
      'remove-row': 'Remove this row',
    },
    mindmap: {
      addChild: 'Add a subtopic (Tab)',
      addBelow: 'Add a topic below (Enter)',
    },
    minimap: {
      name: 'Minimap',
      description:
        'An overview of the whole board. Pressing on it moves the view there.',
    },
    words: {
      content: 'Content of the board',
      empty: 'Nothing is on this board yet.',
    },
    canvas: {
      description:
        'The board. Elements are created, moved and resized with a pointer. Tab and Shift+Tab go from element to element in reading order, and Space adds the element to the selection or takes it out. Control or Command with A selects everything that is not locked. The arrow keys move what is selected, Enter edits its text, Delete removes it, Control or Command with Shift and L locks or unlocks it, and Shift+F10 or the context-menu key opens its menu, which duplicates, arranges, aligns and distributes it. With several elements selected, the menu connects them with arrows in the order they were selected, and Alt+Shift with an arrow key adds a connected copy beside the one selected element. A colon followed by the name of an emoji, and Enter, places that emoji. A list of everything on the board follows.',
    },
    screen: {
      loading: 'Loading board…',
      dismiss: 'Dismiss',
      imageFailed: 'The image could not be made.',
      notFound: 'Board not found',
      notFoundExplained:
        'This board does not exist, or you are not a member of it.',
    },
    toolbar: {
      /** Folds the toolbar at the top or bottom edge into two rows. */
      twoRows: 'Two rows',
      /** Folds the toolbar at a side into two columns. */
      twoColumns: 'Two columns',
      noRoomForOneRow:
        'One row does not fit the window, so the toolbar stays in two rows',
      noRoomForOneColumn:
        'One column does not fit the window, so the toolbar stays in two columns',
      tools: 'Tools',
      move: 'Move toolbar',
      moveHint:
        'Drag anywhere, double-click to reset; arrow keys dock it at an edge',
      more: 'More tools',
      customize: 'Customize toolbar…',
      noteColour: 'Colour of the sticky note',
      penColour: 'Colour of the pen',
      penWidth: 'Width of the pen',
      stylusOnly: 'Only the stylus draws',
    },
    zoom: {
      island: 'History and zoom',
      undo: 'Undo',
      redo: 'Redo',
      out: 'Zoom out',
      in: 'Zoom in',
      reset: 'Back to 100 %',
      level: (percent: number) => `Zoom ${percent} %, back to 100 %`,
    },
    customizer: {
      title: 'Customize toolbar',
      description:
        'Choose which tools sit in the toolbar and in which order. The others stay in the menu “More tools” and keep their keys. The choice is saved with your account.',
      buttons: 'Toolbar buttons',
      reset: 'Reset to default',
      saveFailed: 'The toolbar could not be saved.',
      resetFailed: 'The toolbar could not be reset.',
      isReset: 'The toolbar is back to its default.',
      shown: (name: string) => `${name} is shown in the toolbar.`,
      hidden: (name: string) => `${name} is in the menu "More tools".`,
      show: (name: string) => `Show ${name} in the toolbar`,
      up: (name: string) => `Move ${name} up`,
      down: (name: string) => `Move ${name} down`,
    },
  },
  guest: {
    closed: 'This inbox is closed',
    closedHint:
      'Ask the people at the board to open it again and scan the new code.',
    offline: 'No connection',
    offlineHint: 'Check the connection of your phone and load the page again.',
    sendingAs: (name: string) =>
      name === '' ? 'Sending without a name.' : `Sending as ${name}.`,
    change: 'Change',
    note: 'Your note',
    placeholder: 'Write a note…',
    sending: 'Sending…',
    send: 'Send',
    sent: (count: number) =>
      count === 0
        ? ''
        : plural('en', count, { one: '1 note sent', other: '# notes sent' }),
    done: 'Done',
    name: 'Your name, shown on your notes (optional)',
    continue: 'Continue',
    skip: 'Skip',
    problems: {
      failed: 'The note could not be sent. Try again.',
      closed: 'This inbox is closed. Your note was not sent.',
      tooFast: (seconds: number) =>
        `Not so fast: wait ${seconds} seconds and send again.`,
      inboxFull: 'This inbox takes no more notes.',
      boardFull: 'The board is full and takes no more notes.',
      unreachable: 'No connection. Your note is still here; send it again.',
    },
  },
  timer: {
    units: {
      hours: (n: number) =>
        plural('en', n, { one: '1 hour', other: '# hours' }),
      minutes: (n: number) =>
        plural('en', n, { one: '1 minute', other: '# minutes' }),
      seconds: (n: number) =>
        plural('en', n, { one: '1 second', other: '# seconds' }),
    },
  },
  highlight: {
    menu: 'Show to everyone',
    sent: 'Shown to everyone on the board',
    title: (name: string) => `${name} wants to show you something`,
    count: (count: number) =>
      plural('en', count, { one: '1 element', other: '# elements' }),
    jump: 'Jump there',
    dismiss: 'Dismiss',
    you: 'You',
  },
  bring: {
    actions: (name: string) => `Actions for ${name}`,
    one: (name: string) => `Bring ${name} to me`,
    everyone: 'Bring everyone to me',
    broughtOne: (name: string) => `Brought ${name} to your view.`,
    broughtMany: (count: number) =>
      plural('en', count, {
        one: 'Brought 1 person to your view.',
        other: 'Brought # people to your view.',
      }),
    title: (name: string) => `${name} brought you to their view`,
    hint: 'You follow their view until you move.',
    back: 'Go back',
    ok: 'OK',
  },
  assistant: {
    today: 'Today',
    yesterday: 'Yesterday',
    button: 'AI assistant',
    close: 'Close assistant',
    title: 'AI assistant',
    clear: 'New conversation',
    name: 'Assistant',
    you: 'You',
    log: 'Conversation with the assistant',
    write: 'Describe what you want',
    placeholder: 'Describe what you want on the board…',
    send: 'Send',
    stop: 'Stop',
    working: 'Working…',
    stopped: 'Stopped.',
    undoHint: 'Undo takes back a whole request.',
    setUp:
      'The assistant needs an API key. Store one for this board in its settings.',
    setUpAction: 'Open board settings',
    gone: 'The assistant is not available on this board any more.',
    privacy: (provider: string) =>
      `Your requests, the pictures you attach and the content of this board, with its chat, its comments and the names of the people on it are sent to ${provider}, which answers them.`,
    privacyOwn: (address: string) =>
      `Your requests, the pictures you attach and the content of this board, with its chat, its comments and the names of the people on it are sent to the AI server at ${address}.`,
    privacyKept:
      'Your conversation is kept for you for 30 days. Only you can see it; you can clear it at any time.',
    speak: 'Speak your request',
    stopSpeaking: 'Finish recording',
    cancelSpeaking: 'Discard recording',
    recording: (time: string) => `Recording ${time}`,
    transcribing: 'Writing down what you said…',
    nothingHeard:
      'Nothing was understood. Try again, closer to the microphone.',
    noMicrophone:
      'The browser does not let Boardcraft use the microphone. Allow it for this page in the browser’s settings.',
    sendRightAway: 'Send right away',
    privacyVoice:
      'What you speak is sent as a recording to the provider that writes it down. The recording is kept nowhere on this server.',
    clearQuestion: 'Delete this conversation for good?',
    clearYes: 'Delete',
    confirmExpired:
      'This question has expired. Ask again if you still want to delete.',
    showOnBoard: 'Show on the board',
    buttonBack: 'Back to the assistant’s answer',
    starters: {
      greeting: 'Hi! What shall we do on this board?',
      greetingReadOnly:
        'Ask about this board, for example “Summarise the notes”. You can only read here, so the assistant changes nothing.',
      show: 'Show suggestions',
      hide: 'Back to the conversation',
      items: {
        abilities: {
          title: 'What can you do?',
          line: 'An overview with examples',
          ask: 'What can you do?',
        },
        retro: {
          title: 'Build a retrospective',
          line: 'Three columns with headings',
          ask: 'Build a retrospective with the columns “Went well”, “To improve” and “Actions”.',
        },
        brainstorm: {
          title: 'Brainstorm ideas',
          line: 'Sticky notes on a topic of yours',
          ask: 'Brainstorm ten ideas as sticky notes on the topic: ',
        },
        mindMap: {
          title: 'Create a mind map',
          line: 'Topics and branches on a theme',
          ask: 'Create a mind map about: ',
        },
        tidy: {
          title: 'Tidy up the board',
          line: 'Sort what belongs together',
          ask: 'Tidy up the board and group what belongs together.',
        },
        summaryNote: {
          title: 'Summarise on a sticky note',
          line: 'The results in a few points',
          ask: 'Summarise the content of this board in a few points on a sticky note next to it.',
        },
        selectionSort: {
          title: 'Sort the selection',
          line: 'Group the selected notes by topic',
          ask: 'Sort the selected notes by topic.',
        },
        selectionMindMap: {
          title: 'Mind map from the selection',
          line: 'The selected notes as topics',
          ask: 'Create a mind map from the selected notes.',
        },
      },
    },
    abilities: {
      title: 'What the assistant can do',
      intro: 'Tap an example to put it into the field and adjust it.',
      back: 'Back',
      parts: {
        create: {
          title: 'Create',
          text: 'Sticky notes, shapes, texts, tables, mind maps, frames and whole templates.',
          example: 'Make a retro with three columns.',
        },
        format: {
          title: 'Change and format',
          text: 'Colours, sizes, text, layers, locks and copies of elements.',
          example: 'Colour all notes about costs red.',
        },
        tidy: {
          title: 'Tidy up',
          text: 'Arrange elements in rows and grids, or sort a whole board by topic or colour.',
          example: 'Tidy up the board by colour.',
        },
        summarise: {
          title: 'Summarise',
          text: 'Results, open points, themes, votes and next steps, here or on the board.',
          example: 'Summarise the results on a sticky note.',
        },
        questions: {
          title: 'Answer questions',
          text: 'About everything on the board, with links to the elements it means.',
          example: 'Which ideas got the most dots?',
        },
        draw: {
          title: 'Draw',
          text: 'Line drawings with the pen: sketches, doodles and marks by hand.',
          example: 'Draw a lion.',
        },
        workshop: {
          title: 'Run a workshop',
          text: 'Timers, dot voting, breakout rooms and mood meters.',
          example: 'Start a five-minute timer.',
        },
      },
    },
    suggestions: 'Suggestions',
    suggest: {
      summary: {
        label: 'Summarise the results',
        ask: 'Summarise the results of this board.',
      },
      open: {
        label: 'What is still open?',
        ask: 'What is still open on this board?',
      },
      selection: {
        label: 'Summarise the selection',
        ask: 'Summarise the selected elements.',
      },
      themes: {
        label: 'Find the themes',
        ask: 'Find the themes on this board.',
      },
      votes: {
        label: 'What do the votes say?',
        ask: 'What do the votes on this board say?',
      },
      next_steps: {
        label: 'Derive next steps',
        ask: 'Derive next steps from this board.',
      },
      document: {
        label: 'Results document (PDF)',
        ask: 'Write a results document of this board.',
      },
    },
    results: {
      save: 'Save as PDF',
      withBoard: 'With a picture of the board',
      boardHeading: 'The board',
      meta: (board: string, date: string) => `${board} · ${date}`,
      fallbackTitle: (board: string) => `Results of ${board}`,
      failed: 'The PDF could not be made. Try again.',
    },
    follow: {
      next_steps: {
        label: 'Create as to-do list',
        ask: 'Create a to-do list from these next steps.',
      },
      themes: {
        label: 'Sort the notes by theme',
        ask: 'Sort the notes by these themes.',
      },
      votes: {
        label: 'Mark the winners',
        ask: 'Mark the winners on the board.',
      },
    },
    copy: 'Copy',
    copiedAnswer: 'Answer copied',
    putOnBoard: 'Put on the board',
    putDone: 'The answer is on the board.',
    putCut:
      'The answer is on the board, shortened to the length a text can have.',
    grantRead: (name: string, where: string) =>
      `Let the assistant read “${name}”? Its content is sent to ${where}.`,
    grantWrite: (name: string, where: string) =>
      `Let the assistant read “${name}” and add copies to it? Its content is sent to ${where}.`,
    grantAllow: 'Allow',
    grantNotNow: 'Not now',
    grantDeclined: (name: string) => `“${name}” was left alone.`,
    grantExpired: (name: string) =>
      `The question about “${name}” has expired. Ask again.`,
    openBoard: (name: string) => `Open board “${name}”`,
    otherBoardNote: 'Copies on another board are not taken back by undo here.',
    privacyBoards:
      'The names of your other boards are sent too, their content only after you allow it for a board.',
    privacyOk: 'Understood',
    attach: 'Attach pictures',
    removePicture: (number: number) => `Remove picture ${number}`,
    pictureAlt: (number: number) => `Picture ${number}`,
    tooManyPictures: 'At most four pictures per request.',
    pictureUnreadable: 'This picture cannot be read. Try a PNG or JPEG.',
    pictures: (count: number): string =>
      plural('en', count, {
        one: '# picture',
        other: '# pictures',
      }),
    steps: {
      timerStarted: (time: string): string =>
        time === '' ? 'Timer started' : `Timer started: ${time}`,
      timerPaused: 'Timer paused',
      timerResumed: 'Timer resumed',
      timerLonger: 'Timer: one more minute',
      timerStopped: 'Timer stopped',
      timerReset: 'Timer reset',
      breakoutAssigned: 'Person assigned to a room',
      breakoutStarted: (minutes: number): string =>
        minutes === 0 ? 'Breakout started' : `Breakout started: ${minutes} min`,
      breakoutEnded: 'Breakout ended, everyone brought back',
      inboxOpened: 'Inbox opened',
      inboxClosed: 'Inbox closed',
      wheelSpun: 'Spun the wheel of fortune',
      wheelReset: 'Started the wheel of fortune over',
      highlighted: (count: number): string =>
        plural('en', count, {
          one: 'Highlighted # element for everybody',
          other: 'Highlighted # elements for everybody',
        }),
      chatSent: 'Chat message sent',
      commented: 'Comment added',
      breakoutShuffled: (count: number): string =>
        plural('en', count, {
          one: 'Shuffled # person into the rooms',
          other: 'Shuffled # people into the rooms',
        }),
      dotsPlaced: (count: number): string =>
        plural('en', count, {
          one: 'Placed # dot',
          other: 'Placed # dots',
        }),
      peopleBrought: (count: number): string =>
        plural('en', count, {
          one: 'Brought # person to you',
          other: 'Brought # people to you',
        }),
      broughtToFront: (count: number): string =>
        plural('en', count, {
          one: 'Brought # element to the front',
          other: 'Brought # elements to the front',
        }),
      copiedHere: (count: number): string =>
        plural('en', count, {
          one: 'Copied # element here from another board',
          other: 'Copied # elements here from another board',
        }),
      copiedThere: (count: number): string =>
        plural('en', count, {
          one: 'Copied # element to another board',
          other: 'Copied # elements to another board',
        }),
      boardCreated: 'Created a board',
      sentToBack: (count: number): string =>
        plural('en', count, {
          one: 'Sent # element to the back',
          other: 'Sent # elements to the back',
        }),
      copied: (count: number): string =>
        plural('en', count, {
          one: 'Copied # element',
          other: 'Copied # elements',
        }),
      mindMap: (count: number): string =>
        plural('en', count, {
          one: 'Built a mind map with # topic',
          other: 'Built a mind map with # topics',
        }),
      topics: (count: number): string =>
        plural('en', count, {
          one: 'Added # topic',
          other: 'Added # topics',
        }),
      sorted: (count: number): string =>
        plural('en', count, {
          one: 'Sorted # sticky note into the table',
          other: 'Sorted # sticky notes into the table',
        }),
      table: 'Created a table',
      tableChanged: 'Changed the table',
      timeline: 'Created a timeline',
      timelineChanged: 'Changed the timeline',
      onTimeline: (count: number): string =>
        plural('en', count, {
          one: 'Put # sticky note on the timeline',
          other: 'Put # sticky notes on the timeline',
        }),
      sortedIntoMatrix: (count: number): string =>
        plural('en', count, {
          one: 'Sorted # sticky note into the matrix',
          other: 'Sorted # sticky notes into the matrix',
        }),
      drawingMoved: 'Moved the drawing',
      looked: 'Looked at the board',
      drawingLabelled: (count: number): string =>
        plural('en', count, {
          one: 'Added # label to the drawing',
          other: 'Added # labels to the drawing',
        }),
      drew: (count: number): string =>
        plural('en', count, {
          one: 'Drew # stroke with the pen',
          other: 'Drew # strokes with the pen',
        }),
      todo: 'Changed the to-do list',
      locked: (count: number): string =>
        plural('en', count, {
          one: 'Locked # element',
          other: 'Locked # elements',
        }),
      unlocked: (count: number): string =>
        plural('en', count, {
          one: 'Unlocked # element',
          other: 'Unlocked # elements',
        }),
      read: 'Looked at the board',
      search: 'Searched the board',
      created: (count: number): string =>
        plural('en', count, {
          one: 'Created # element',
          other: 'Created # elements',
        }),
      changed: (count: number): string =>
        plural('en', count, {
          one: 'Changed # element',
          other: 'Changed # elements',
        }),
      deleted: (count: number): string =>
        plural('en', count, {
          one: 'Deleted # element',
          other: 'Deleted # elements',
        }),
      grouped: (count: number): string =>
        plural('en', count, {
          one: 'Grouped # element',
          other: 'Grouped # elements',
        }),
      ungrouped: 'Ungrouped elements',
      arranged: (count: number): string =>
        plural('en', count, {
          one: 'Arranged # element',
          other: 'Arranged # elements',
        }),
      tidied: (count: number): string =>
        plural('en', count, {
          one: 'Tidied up # element',
          other: 'Tidied up # elements',
        }),
      other: 'Worked on the board',
      failed: 'A step did not work',
    },
    confirm: (count: number): string =>
      plural('en', count, {
        one: 'The assistant wants to delete # element. Delete it?',
        other: 'The assistant wants to delete # elements. Delete them?',
      }),
    confirmDelete: 'Delete',
    confirmKeep: 'Keep',
    question: {
      recommended: 'Recommended',
      own: 'Your own answer',
      send: 'Send',
      choose: 'Send my choice',
      answered: (answer: string): string => `You answered: ${answer}`,
      skipped: 'Skipped: you asked something else.',
    },
    deleted: (count: number): string =>
      plural('en', count, {
        one: '# element was deleted.',
        other: '# elements were deleted.',
      }),
    kept: 'Nothing was deleted.',
    key: {
      provider: 'Provider',
      providers: {
        anthropic: 'Anthropic (Claude)',
        gemini: 'Google Gemini',
        openai: 'OpenAI',
        mistral: 'Mistral',
        openrouter: 'OpenRouter',
        custom: 'Own server (OpenAI-compatible)',
      },
      address: 'Address of the server',
      addressHint:
        'Where the server offers the OpenAI API, for example Ollama. Board content then stays on your own systems.',
      key: 'API key',
      keyHint:
        'Stored encrypted and never shown again. Requests are billed to this key.',
      keyOptional: 'Only if your server asks for one.',
      model: 'Model',
      noModels: 'The server names no models. Type the name of the model.',
      check: 'Check key',
      store: 'Store key',
      replace: 'Replace key',
      remove: 'Remove key',
      stored: (provider: string, lastFour: string): string =>
        lastFour === ''
          ? `A key for ${provider} is stored.`
          : `A key for ${provider} is stored. It ends in ${lastFour}.`,
      noEncryption:
        'This server cannot store API keys yet. Its administrator has to set BOARDCRAFT_ENCRYPTION_KEY first.',
    },
    settings: {
      title: 'AI assistant',
      explained:
        'People on this board describe what they want, and the assistant reads and changes the board for them. It never gets more rights than the person asking.',
      enabled: 'Assistant on this board',
      on: 'The assistant is switched on for this board.',
      off: 'The assistant is switched off for this board.',
      usesServerKey:
        'This board uses the API key of the server. With a key of your own the board gets its own limits.',
      noKey: 'No API key is stored yet, so the assistant cannot be used.',
      ownKey: 'This board uses an API key of its own.',
      boardKeysOff:
        'The administrator of this server does not let boards store keys of their own.',
      personLimit: 'Requests per person and day',
      boardLimit: 'Requests on this board per day',
      limitHint: 'Both limits guard the costs of your key. 0 lets nobody ask.',
      usedToday: (count: number): string =>
        plural('en', count, {
          one: '# request on this board today.',
          other: '# requests on this board today.',
        }),
    },
    admin: {
      title: 'AI assistant on boards',
      description:
        'A panel on every board in which people describe what they want. It needs an API key of an AI provider: one for the whole server, or one per board.',
      enabled: 'Offer the assistant',
      enabledHint: 'Switched off, no board shows the assistant.',
      boardKeys: 'Boards may store their own key',
      boardKeysHint:
        'Owners store a key in the board settings and pay for its requests themselves.',
      forAllBoards: 'Use the server’s key on all boards',
      forAllBoardsHint:
        'Boards without a key of their own use the key below. Switched off, only boards with their own key have the assistant.',
      speech: 'Speech service',
      speechHint:
        'Writes down spoken requests on boards whose provider takes no speech, such as Claude. Boards on Gemini, OpenAI or Mistral use their own key for it.',
      speechModelHint:
        'The model that writes down speech, for example gpt-4o-mini-transcribe, voxtral-mini-latest, whisper-1 or a Gemini model.',
      speechStore: 'Store speech service',
      speechRemove: 'Remove speech service',
      speechStored: (provider: string, model: string) =>
        `Speech is written down by ${provider} with the model ${model}.`,
      serverKey: 'Key of the server',
      keepConversations: 'Keep assistant conversations',
      keepConversationsHint:
        'Kept encrypted for 30 days, visible only to the person. Switched off, a conversation ends with the browser tab.',
      keepConversationsOff:
        'Switching this off deletes every kept conversation.',
      keepConversationsOffYes: 'Switch off and delete',
      readsImages: 'The model reads images',
      readsImagesHint:
        'For a server of your own: people can attach pictures and the assistant looks at images on a board. Switch it on only if the model can see.',
      dailyLimit: 'Requests per person and day',
      dailyLimitHint: 'With the server’s key, counted over all boards.',
      month: (requests: string, input: string, output: string) =>
        `This month with the server’s key: ${requests} requests, ${input} tokens read, ${output} tokens written.`,
    },
  },
  chat: {
    button: 'Chat',
    close: 'Close chat',
    title: 'Chat',
    none: 'No messages yet. Say hello!',
    you: 'You',
    write: 'Write a message',
    placeholder: 'Write a message…',
    send: 'Send',
    hint: 'Enter sends, Shift+Enter makes a new line.',
    delete: 'Delete message',
    deleteBy: (name: string) => `Delete message by ${name}`,
    newMessages: 'New messages',
    older: 'Loading older messages…',
    log: 'Chat messages',
    unread: (count: number): string =>
      plural('en', count, {
        one: 'Chat, # new message',
        other: 'Chat, # new messages',
      }),
    arrived: (name: string) => `New chat message from ${name}`,
    offline: 'The chat works again once the connection is back.',
    failed: 'The message could not be sent.',
    refusals: {
      chat_too_fast: 'You are writing fast. Wait a moment, then send again.',
      forbidden:
        'Only its writer and the owner of the board can delete a message.',
      invalid_chat: 'A message holds 1 to 1000 characters.',
    } as Record<string, string>,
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
  textFormat: {
    title: 'Text format',
    style: 'Style',
    bold: 'Bold',
    italic: 'Italic',
    underline: 'Underline',
    strike: 'Strikethrough',
    align: 'Horizontal alignment',
    left: 'Align left',
    center: 'Centre',
    right: 'Align right',
    valign: 'Vertical alignment',
    top: 'Top',
    middle: 'Middle',
    bottom: 'Bottom',
    font: 'Font',
    fonts: {
      sans: 'Sans-serif',
      serif: 'Serif',
      mono: 'Monospace',
      hand: 'Handwriting',
    },
    size: 'Size',
    sizes: {
      s: 'Small',
      m: 'Medium',
      l: 'Large',
      xl: 'Extra large',
    },
  },
  floatingPanel: {
    move: 'Move panel',
    resize: 'Resize panel',
    reset: 'Back to the edge',
  },
}

export type Messages = typeof en

export const messages: Messages = en
