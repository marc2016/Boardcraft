import type { Messages } from './en'
import { plural } from './plural'

/*
 * Nederlands, met je en jij.
 * Termen: board → bord, sticky note → plakbriefje, element → element,
 * folder → map, template → sjabloon, member → lid, guest → gast,
 * toolbar → werkbalk, owner/editor/viewer → eigenaar/bewerker/kijker,
 * passkey → passkey, sign in → inloggen.
 */
export const messages: Messages = {
  nav: {
    allBoards: 'Alle borden',
    recent: 'Recent',
    shared: 'Gedeeld met mij',
    trash: 'Prullenbak',
    templates: 'Sjablonen',
    settings: 'Instellingen',
    admin: 'Beheer',
  },
  shell: {
    accountMenu: (name) => `${name}, account`,
    signOut: 'Uitloggen',
    mainNavigation: 'Hoofdnavigatie',
    navigation: 'Navigatie',
    openNavigation: 'Navigatie openen',
    closeNavigation: 'Navigatie sluiten',
  },
  versions: {
    webApp: 'Web-app',
    server: 'Server',
    differ: 'versies verschillen',
    version: 'Versie',
  },
  common: {
    save: 'Opslaan',
    saved: 'Opgeslagen',
    yes: 'Ja',
    no: 'Nee',
    cancel: 'Annuleren',
    close: 'Sluiten',
    remove: 'Verwijderen',
    loading: 'Laden…',
    tryAgain: 'Opnieuw proberen',
    copy: 'Kopiëren',
    copied: 'Gekopieerd',
    copyFailed: 'Kopiëren is niet gelukt. Selecteer de link en kopieer hem.',
  },
  auth: {
    signIn: 'Inloggen',
    register: 'Registreren',
    email: 'E-mailadres',
    password: 'Wachtwoord',
    name: 'Naam',
    nameHint: 'Zichtbaar voor de mensen met wie je werkt.',
    passwordHint: 'Minstens 10 tekens.',
    accountDeleted: 'Je account is verwijderd.',
    confirmationSentAgain:
      'Als dit adres nog bevestigd moet worden, hebben we een nieuwe link gestuurd.',
    sendLinkAgain: 'Link opnieuw sturen',
    forgotPasswordLink: 'Wachtwoord vergeten?',
    or: 'of',
    signInWithPasskey: 'Inloggen met een passkey',
    signInWith: (provider) => `Inloggen met ${provider}`,
    noAccountYet: 'Nog geen account?',
    haveAccount: 'Heb je al een account?',
    backToSignIn: 'Terug naar inloggen',
    confirmYourEmail: 'Bevestig je e-mailadres',
    linkSentTo: [
      'We hebben een link gestuurd naar ',
      '. Open hem om je registratie af te ronden.',
    ],
    passkeyCancelled:
      'Er is geen account aangemaakt. Probeer het opnieuw, of gebruik een wachtwoord.',
    createAccount: 'Account aanmaken',
    createAccountWithPasskey: 'Account aanmaken met een passkey',
    usePasskeyInstead: 'Liever een passkey gebruiken',
    usePasswordInstead: 'Liever een wachtwoord gebruiken',
    passkeyExplained:
      'Je logt in met je vingerafdruk, je gezicht of de pincode van je apparaat. Geen wachtwoord nodig.',
    forgotPassword: 'Wachtwoord vergeten',
    noEmailDelivery:
      'Deze instantie verstuurt geen e-mail. Vraag een beheerder van deze instantie om een link voor een nieuw wachtwoord.',
    resetLinkSent:
      'Als er een account met dit adres bestaat, hebben we een link voor een nieuw wachtwoord gestuurd. Hij is een uur geldig.',
    forgotPasswordExplained:
      'Vul het e-mailadres van je account in. We sturen je een link om een nieuw wachtwoord te kiezen.',
    sendLink: 'Link sturen',
    setNewPassword: 'Nieuw wachtwoord kiezen',
    askForNewLink: 'Nieuwe link aanvragen',
    passwordChanged:
      'Je wachtwoord is gewijzigd. Log in met het nieuwe wachtwoord.',
    newPassword: 'Nieuw wachtwoord',
    setPassword: 'Wachtwoord instellen',
    confirmation: 'Bevestiging van het e-mailadres',
    confirming: 'Bevestigen…',
    confirmed: 'Je e-mailadres is bevestigd.',
    goToBoardcraft: 'Naar Boardcraft',
    signInFaster: 'Volgende keer sneller inloggen',
    signInFasterExplained:
      'Met een passkey log je in met je vingerafdruk, je gezicht of de pincode van je apparaat in plaats van je wachtwoord. Dit kan ook later in de instellingen.',
    setUpPasskey: 'Passkey instellen',
    notNow: 'Niet nu',
    chooseFirstPassword: 'Kies je wachtwoord',
  },
  passkeyName: {
    iPhone: 'iPhone of iPad',
    android: 'Android-apparaat',
    windows: 'Windows-pc',
    linux: 'Linux-pc',
    on: (system) => `Passkey op ${system}`,
    passkey: 'Passkey',
  },
  notFound: {
    title: 'Pagina niet gevonden',
    text: 'Op dit adres staat nog niets.',
    back: 'Terug naar alle borden',
  },
  update: {
    available: 'Er is een nieuwe versie van Boardcraft.',
    availableOffline:
      'Er is een nieuwe versie van Boardcraft. Je wijzigingen zijn nog niet opgeslagen; de pagina laadt opnieuw zodra de verbinding terug is.',
    reload: {
      idle: 'Nu opnieuw laden',
      saving: 'Opslaan…',
      offline: 'Wachten op de verbinding…',
    },
    close: 'Updatemelding sluiten',
  },
  errors: {
    unreachable: 'Server niet bereikbaar. Probeer het zo opnieuw.',
    serverNotReachable: 'Server niet bereikbaar',
    fallback: 'Er ging iets mis. Probeer het opnieuw.',
    tooManyAttempts: (minutes) =>
      plural('nl', minutes, {
        one: 'Te veel pogingen. Probeer het over # minuut opnieuw.',
        other: 'Te veel pogingen. Probeer het over # minuten opnieuw.',
      }),
    invalidLinkLong:
      'Deze link is niet meer geldig. Een link werkt één keer en een beperkte tijd.',
    codes: {
      invalid_credentials: 'Het e-mailadres of het wachtwoord klopt niet.',
      email_in_use: 'Er bestaat al een account met dit e-mailadres.',
      invalid_email: 'Vul een geldig e-mailadres in.',
      password_too_short: 'Het wachtwoord moet minstens 10 tekens hebben.',
      registration_closed: 'Registreren is gesloten op deze instantie.',
      email_unconfirmed:
        'Bevestig eerst je e-mailadres: open de link die we je hebben gestuurd.',
      invalid_link: 'Deze link is niet meer geldig.',
      wrong_password: 'Het huidige wachtwoord klopt niet.',
      last_sign_in_method:
        'Dit is de enige manier om in te loggen op je account. Voeg eerst een andere toe.',
      oidc_unavailable: 'De inlogdienst is op dit moment niet bereikbaar.',
      oidc_failed:
        'Inloggen via de provider is niet gelukt. Probeer het opnieuw.',
      oidc_no_email:
        'De provider heeft geen e-mailadres doorgegeven, en Boardcraft heeft dat nodig.',
      oidc_account_exists:
        'Er bestaat al een account met dit e-mailadres. Log daarop in en koppel de provider in de instellingen.',
      no_such_account:
        'Er is geen account met dit e-mailadres. Stuur in plaats daarvan een uitnodigingslink.',
      already_member: 'Deze persoon is al lid van het bord.',
      invitation_invalid: 'Deze uitnodigingslink is niet meer geldig.',
      forbidden: 'Je rol staat dit niet toe.',
      account_disabled:
        'Dit account is uitgeschakeld. Vraag het een beheerder van deze instantie.',
      own_account: 'Dit kan niet met je eigen account.',
      confirmation_mismatch:
        'Typ het e-mailadres van je account om te bevestigen.',
      last_administrator:
        'Je bent de laatste beheerder. Maak eerst iemand anders beheerder.',
      no_such_member: 'Deze persoon is geen lid meer van het bord.',
      invalid_description: 'Een beschrijving heeft hoogstens 500 tekens.',
      template_exists:
        'Dit bord is al een sjabloon. Werk in plaats daarvan het sjabloon bij.',
      source_gone:
        'Het bord waar dit sjabloon vandaan komt bestaat niet meer of is niet meer van jou.',
      own_template: 'Je kunt je eigen sjabloon niet beoordelen.',
      template_gone: 'Dit sjabloon bestaat niet meer.',
      oidc_connected_elsewhere:
        'Dit account bij de provider is al gekoppeld aan een ander Boardcraft-account.',
      image_too_large: 'De afbeelding is groter dan 10 MB.',
      unsupported_image:
        'Alleen afbeeldingen in PNG, JPEG, GIF, WebP en SVG kunnen op een bord.',
      images_unavailable: 'Deze instantie heeft geen opslag voor afbeeldingen.',
      image_not_stored:
        'De afbeelding kon niet worden opgeslagen. Probeer het later opnieuw.',
      not_a_video: 'Alleen video’s van YouTube en Vimeo kunnen worden getoond.',
      video_unavailable: 'Deze video is niet openbaar.',
      videos_off: 'Video’s zijn uitgeschakeld op deze instantie.',
      invalid_language: 'Deze taal wordt niet aangeboden.',
    },
  },
  roles: {
    owner: 'Eigenaar',
    editor: 'Bewerker',
    viewer: 'Kijker',
  },
  join: {
    loading: 'Uitnodiging laden…',
    invalid: 'Deze uitnodigingslink is niet meer geldig',
    invalidExplained:
      'Hij is ingetrokken, of het bord bestaat niet meer. Vraag de eigenaar van het bord om een nieuwe link.',
    goToBoards: 'Naar je borden',
    alreadyMember: 'Je bent al lid van',
    openBoard: 'Bord openen',
    invites: (owner) => `${owner} nodigt je uit voor het bord`,
    upgrade: (current, offered) => {
      const role = { owner: 'eigenaar', editor: 'bewerker', viewer: 'kijker' }
      return `Je bent ${role[current]} van dit bord. Met deze link word je ${role[offered]}.`
    },
    asRole: {
      editor: 'Als bewerker kun je het bord bewerken.',
      viewer: 'Als kijker kun je het bord bekijken.',
    },
    join: 'Lid worden van het bord',
    folder: {
      invites: (owner: string) => `${owner} nodigt je uit voor de map`,
      open: 'Map openen',
      upgrade: (
        current: 'owner' | 'editor' | 'viewer',
        offered: 'editor' | 'viewer',
      ) => {
        const role = { owner: 'eigenaar', editor: 'bewerker', viewer: 'kijker' }
        return `Je bent ${role[current]} van deze map. Met deze link word je ${role[offered]}.`
      },
      asRole: {
        editor: 'Als bewerker kun je elk bord in de map bewerken.',
        viewer: 'Als kijker kun je elk bord in de map bekijken.',
      },
      join: 'Lid worden van de map',
    },
  },
  connect: {
    expired: 'Dit verzoek is verlopen',
    expiredText:
      'Start het verbinden opnieuw in de app die je hierheen stuurde.',
    kicker: 'Een assistent verbinden',
    wants: (name: string) => `${name} wil je borden gebruiken`,
    checked: (host: string) => `De naam is bevestigd door ${host}.`,
    unchecked:
      'De app heeft zichzelf deze naam gegeven; Boardcraft kan die niet bevestigen.',
    returnsTo: 'Als je akkoord gaat, keer je terug naar',
    mayAs: (name: string) => `Als ${name} mag de app:`,
    read: 'De borden zien die je kunt openen en alles wat erop staat',
    write:
      'Elementen maken, wijzigen, verplaatsen en verwijderen op borden die je mag bewerken',
    offline: 'Verbonden blijven tot je de app ontkoppelt',
    limits:
      'De app krijgt nooit meer rechten dan jij op een bord hebt. Je kunt hem altijd ontkoppelen in de instellingen.',
    allow: 'Toestaan',
    deny: 'Weigeren',
  },
  settings: {
    language: {
      title: 'Taal',
      description:
        'De taal van Boardcraft en van de e-mails die het je stuurt. Opgeslagen bij je account.',
      browser: 'Zoals de browser',
    },
    profile: {
      title: 'Profiel',
      description:
        'Je foto en naam zoals anderen ze zien, en het adres waarmee je inlogt.',
      changePicture: 'Foto wijzigen',
      choosePicture: 'Foto kiezen',
      removePicture: 'Foto verwijderen',
      pictureHint:
        'Getoond in plaats van je initialen, bijvoorbeeld op borden waar je op staat.',
      nameSaved: 'Je naam is opgeslagen.',
      saveName: 'Naam opslaan',
      emailChanged: 'Je e-mailadres is gewijzigd.',
      emailLinkSent: [
        'We hebben een link gestuurd naar ',
        '. Je adres verandert zodra je hem opent.',
      ],
      passwordNeeded: 'Nodig om het e-mailadres te wijzigen.',
      changeEmail: 'E-mailadres wijzigen',
    },
    picture: {
      title: 'Profielfoto',
      explained:
        'Sleep de foto of gebruik de pijltjestoetsen om te kiezen wat zichtbaar is; zoom met de schuifregelaar, het scrollwiel of + en −. Anderen zien hem in een cirkel.',
      notAnImage:
        'Dit bestand kan niet als afbeelding worden getoond. Kies een afbeelding in PNG, JPEG, GIF of WebP.',
      section: 'Uitsnede van de foto',
      zoom: 'Zoom',
      save: 'Foto opslaan',
      cannotCrop: 'Deze browser kan de foto niet bijsnijden.',
      notSaved: 'De foto kon niet worden opgeslagen. Probeer het opnieuw.',
    },
    password: {
      title: 'Wachtwoord',
      descriptionWith:
        'Als je je wachtwoord wijzigt, word je op je andere apparaten uitgelogd.',
      descriptionWithout:
        'Je account heeft nog geen wachtwoord. Met een wachtwoord kun je ook zonder de andere manieren inloggen.',
      changed: 'Je wachtwoord is gewijzigd.',
      removed: 'Je wachtwoord is verwijderd.',
      current: 'Huidig wachtwoord',
      change: 'Wachtwoord wijzigen',
      removeHint:
        'Met een passkey of de inlogdienst heb je geen wachtwoord nodig.',
      remove: 'Wachtwoord verwijderen',
      removeTitle: 'Je wachtwoord verwijderen?',
      removeExplained:
        'Je logt dan alleen nog in met een passkey of de inlogdienst, en je wordt op je andere apparaten uitgelogd. Je kunt altijd weer een wachtwoord instellen.',
    },
    passkeys: {
      title: 'Passkeys',
      description:
        'Log in met je vingerafdruk, je gezicht of de pincode van je apparaat in plaats van je wachtwoord.',
      none: 'Je hebt nog geen passkeys.',
      list: 'Je passkeys',
      added: (when) => `Toegevoegd ${when}`,
      lastUsed: (when) => `laatst gebruikt ${when}`,
      removeNamed: (name) => `${name} verwijderen`,
      unsupported: 'Deze browser ondersteunt geen passkeys.',
      newName: 'Naam van de nieuwe passkey',
      newNameHint:
        'Helpt je je passkeys uit elkaar te houden, bijvoorbeeld het apparaat.',
      add: 'Passkey toevoegen',
      removeTitle: 'Deze passkey verwijderen?',
      removeExplained: (name) =>
        `Met „${name}” kun je niet meer inloggen. De passkey blijft op je apparaat tot je hem daar verwijdert.`,
      removeConfirm: 'Passkey verwijderen',
    },
    oidc: {
      description: (provider) => `Log in op Boardcraft via ${provider}.`,
      disconnected: (provider) => `${provider} is niet meer gekoppeld.`,
      connected: (provider) => `${provider} is nu gekoppeld.`,
      isConnected: 'Gekoppeld aan je account.',
      isNotConnected: 'Niet gekoppeld aan je account.',
      disconnect: 'Ontkoppelen',
      connect: 'Koppelen',
    },
    appearance: {
      title: 'Weergave',
      description: 'Hoe Boardcraft er in deze browser uitziet.',
      scheme: 'Kleurenschema',
      schemes: {
        light: 'Licht',
        dark: 'Donker',
        system: 'Zoals het systeem',
      },
      schemeHint:
        'Borden blijven in beide licht papier, zodat wat erop getekend wordt er voor iedereen hetzelfde uitziet.',
      glass: 'Glaslook',
      glassHint:
        'Vlakken zijn doorschijnend en laten de tekentafel doorschemeren.',
      glassOverride:
        'Je systeem vraagt om minder transparantie, dus de glaslook blijft uit.',
    },
    toolbar: {
      title: 'Werkbalk',
      description:
        'Welke gereedschappen de werkbalk van een bord toont, en in welke volgorde. De andere blijven in het menu „Meer gereedschap” en houden hun toetsen. Opgeslagen bij je account.',
    },
    assistants: {
      title: 'Assistenten',
      description:
        'Laat AI-assistenten zoals Claude je borden lezen en bewerken, met jouw rechten.',
      off: 'De beheerder heeft assistenten uitgeschakeld.',
      address: 'Adres van de MCP-server',
      howTo:
        'Voeg dit adres toe als eigen connector in Claude, of als externe MCP-server in een andere assistent. Je meldt je hier aan en kiest wat hij mag. Voor assistenten die zich niet kunnen aanmelden maak je hieronder een token en stuur je het als',
      warning:
        'Tekst op een bord kan proberen een assistent te sturen. Verbind alleen assistenten die je vertrouwt, en kies “Alleen lezen” waar dat genoeg is.',
      apps: 'Verbonden apps',
      noApps: 'Er is geen app verbonden.',
      appLine: (access: string, connected: string, lastUsed: string) =>
        `${access} · verbonden op ${connected} · laatst gebruikt ${lastUsed}`,
      disconnectNamed: (name: string) => `${name} ontkoppelen`,
      disconnect: 'Ontkoppelen',
      tokens: 'Toegangstokens',
      noTokens: 'Je hebt geen toegangstokens.',
      expires: (date: string) => `verloopt op ${date}`,
      expired: (date: string) => `verlopen op ${date}`,
      neverExpires: 'verloopt niet',
      lastUsed: (date: string) => `laatst gebruikt ${date}`,
      neverUsed: 'nooit gebruikt',
      revokeNamed: (name: string) => `${name} intrekken`,
      revoke: 'Intrekken',
      readOnly: 'Alleen lezen',
      readWrite: 'Lezen en bewerken',
      newToken: 'Nieuw toegangstoken',
      name: 'Naam van het nieuwe token',
      nameHint:
        'Waar je het gebruikt, bijvoorbeeld “Claude Code op mijn laptop”.',
      access: 'Wat het mag',
      expiry: 'Verloopt na',
      days30: '30 dagen',
      days90: '90 dagen',
      year: 'Een jaar',
      never: 'Nooit',
      create: 'Token maken',
      createdTitle: 'Kopieer je nieuwe token',
      createdText:
        'Het wordt alleen deze keer getoond. Bewaar het als een wachtwoord: wie het heeft, kan aan je borden werken.',
      done: 'Klaar',
      revokeTitle: 'Dit token intrekken?',
      disconnectTitle: (name: string) => `${name} ontkoppelen?`,
      endText: (name: string) =>
        `“${name}” kan vanaf nu niet meer bij je borden.`,
      revokeToken: 'Token intrekken',
    },
    about: {
      title: 'Over',
      product: 'Product',
      productName: 'Boardcraft, een gezamenlijk whiteboard in realtime',
      differ: 'De web-app en de server draaien verschillende versies.',
      commit: 'Commit',
    },
    deleteAccount: {
      title: 'Account verwijderen',
      description: 'Verwijder je account en verlaat deze instantie voorgoed.',
      open: 'Account verwijderen…',
      confirmTitle: 'Je account verwijderen?',
      explained:
        'Je kunt dan niet meer inloggen en je wordt van elk bord verwijderd. Wat je op borden van anderen hebt gezet, blijft daar. Dit kan niet ongedaan worden gemaakt.',
      looking: 'Je borden worden bekeken…',
      lastAdministrator:
        'Je bent de laatste beheerder van deze instantie. Maak eerst iemand anders beheerder, zodat de instantie er een houdt.',
      handedOver: (count) =>
        plural('nl', count, {
          one: '1 bord dat je met anderen deelt gaat naar een van de leden: een bewerker als die er is, anders een kijker.',
          other:
            '# borden die je met anderen deelt gaan naar een van hun leden: een bewerker als die er is, anders een kijker.',
        }),
      deleted: (count) =>
        plural('nl', count, {
          one: '1 bord dat alleen jij gebruikt of dat in je prullenbak ligt, wordt voorgoed verwijderd.',
          other:
            '# borden die alleen jij gebruikt of die in je prullenbak liggen, worden voorgoed verwijderd.',
        }),
      noBoards: 'Je hebt geen eigen borden.',
      typeToConfirm: (email) => `Typ ${email} om te bevestigen`,
      confirm: 'Mijn account verwijderen',
    },
  },
  templates: {
    intro: 'Borden die mensen op deze instantie delen om mee te beginnen.',
    order: 'Volgorde',
    orders: { best: 'Best beoordeeld', newest: 'Nieuwste' },
    search: 'Sjablonen zoeken',
    loading: 'Sjablonen laden…',
    none: 'Nog geen sjablonen',
    noneExplained:
      'Maak van een bord dat van jou is een sjabloon met ‘Publiceren als sjabloon’ in het menu. Dan kan iedereen op deze instantie er een bord mee beginnen.',
    noMatch: (query) => `Geen sjabloon past bij ‘${query}’.`,
    startTitle: 'Een bord beginnen met dit sjabloon',
    createBoard: 'Bord maken',
    editTitle: 'Sjabloon bewerken',
    removeTitle: (name) => `‘${name}’ verwijderen?`,
    removeConfirm: 'Sjabloon verwijderen',
    removeExplained:
      'Het sjabloon verdwijnt voor iedereen, samen met de beoordelingen. Borden die ermee begonnen zijn, blijven zoals ze zijn.',
    by: (author) => `Door ${author}`,
    authorUnknown: 'Auteur onbekend',
    use: 'Sjabloon gebruiken',
    yourRating: (name) => `Jouw beoordeling van ${name}`,
    stars: (count) =>
      plural('nl', count, { one: '1 ster', other: '# sterren' }),
    removeRating: 'Beoordeling verwijderen',
    descriptionOptional: 'Beschrijving (optioneel)',
    show: (name) => `${name} bekijken`,
    yours: 'Jouw sjabloon',
    menu: (name) => `Menu van ${name}`,
    editDetails: 'Gegevens bewerken',
    noRatings: 'Nog geen beoordelingen',
    ratings: (count) =>
      plural('nl', count, { one: '# beoordeling', other: '# beoordelingen' }),
  },
  admin: {
    registration: {
      title: 'Registratie',
      description: 'Wie een account kan maken op deze instantie.',
      open: 'Registratie open',
      hint: 'Iedereen die deze instantie bereikt, kan zich registreren. Staat ze uit, dan ontstaan nieuwe accounts alleen bij de eerste keer inloggen via een ingestelde inlogdienst.',
    },
    notes: {
      title: 'Plakbriefjes',
      description:
        'Hoe groot nieuwe plakbriefjes zijn op alle borden van deze instantie.',
      size: 'Grootte van nieuwe plakbriefjes',
      hint: (min, max, step) =>
        `De zijde van een nieuw briefje in bordeenheden, van ${min} tot ${max} in stappen van ${step}, het raster van het bord. Het geldt voor nieuwe briefjes zodra een bord de volgende keer wordt geopend; briefjes die al op een bord staan, houden hun grootte. Wie een briefje van grootte heeft veranderd, krijgt die grootte voor nieuwe briefjes op het eigen apparaat.`,
    },
    videos: {
      title: 'Video’s',
      description: 'Video’s van YouTube en Vimeo op borden.',
      allow: 'Video’s toestaan',
      hint: 'Bewerkers kunnen video’s van YouTube en Vimeo op borden zetten. Daar wordt niets van geladen tot iemand een video afspeelt. Staat het uit, dan tonen video’s alleen hun voorbeeldafbeelding.',
    },
    history: {
      title: 'Bordgeschiedenis',
      description: 'De tijdmachine van elk bord.',
      keep: 'Bordgeschiedenis bewaren',
      hint: 'Borden bewaren elke wijziging 90 dagen, zodat leden ze kunnen afspelen en een eerdere stand kunnen herstellen. Uitzetten stopt het opnemen en verbergt de geschiedenis; er wordt niets verwijderd.',
    },
    assistants: {
      title: 'Assistenten (MCP)',
      description:
        'AI-assistenten zoals Claude, die aan borden werken voor de mensen die ze koppelen.',
      allow: 'Assistenten toestaan',
      hint: 'Iedereen kan een assistent aan zijn account koppelen, die dan zijn borden leest en bewerkt met zijn rechten. Uitzetten stopt alle assistenten tegelijk; koppelingen en tokens blijven bewaard.',
    },
    accounts: {
      title: 'Accounts',
      description: 'Iedereen die een account heeft op deze instantie.',
      find: 'Accounts zoeken',
      search: 'Zoeken',
      searchPlaceholder: 'Naam of e-mailadres',
      show: 'Tonen',
      sortBy: 'Sorteren op',
      count: (count) =>
        plural('nl', count, { one: '1 account', other: '# accounts' }),
      countOf: (shown, all) => `${shown} van ${all} accounts`,
      administrator: 'Beheerder',
      disabled: 'Uitgeschakeld',
      none: 'Geen',
      never: 'Nooit',
      signIn: 'Inloggen',
      emailConfirmed: 'E-mail bevestigd',
      boards: 'Borden',
      created: 'Aangemaakt',
      lastSignIn: 'Laatst ingelogd',
      sessions: 'Sessies',
      actions: 'Acties',
      moreActions: (name) => `Meer acties voor ${name}`,
      removeAdmin: 'Beheerdersrol afnemen',
      makeAdmin: 'Beheerder maken',
      enable: 'Account inschakelen',
      disable: 'Account uitschakelen',
      signOut: 'Overal uitloggen',
      edit: 'Account bewerken…',
      passkeys: (count) =>
        plural('nl', count, { one: '1 passkey', other: '# passkeys' }),
      provider: 'Inlogdienst',
      pages: 'Pagina’s met accounts',
      range: (from: number, to: number, total: number) =>
        `${from}–${to} van ${total}`,
      previous: 'Vorige',
      next: 'Volgende',
    },
    filters: {
      all: 'Alle accounts',
      admins: 'Beheerders',
      disabled: 'Uitgeschakeld',
      unconfirmed: 'E-mail niet bevestigd',
      'never-signed-in': 'Nooit ingelogd',
      'signed-in-now': 'Nu ingelogd',
      password: 'Inloggen met wachtwoord',
      passkey: 'Inloggen met passkey',
      oidc: 'Inloggen via single sign-on',
    },
    orders: {
      name: 'Naam',
      'last-sign-in': 'Laatst ingelogd, nieuwste eerst',
      created: 'Aangemaakt, nieuwste eerst',
      boards: 'Borden, meeste eerst',
    },
    delete: {
      title: (name) => `Het account van ${name} verwijderen?`,
      explained: (name, email) =>
        `${name} (${email}) kan niet meer inloggen en wordt van alle borden verwijderd. Dit kan niet ongedaan worden gemaakt.`,
      owns: (count) =>
        plural('nl', count, {
          one: 'Dit account is eigenaar van 1 bord. Wat gebeurt ermee?',
          other: 'Dit account is eigenaar van # borden. Wat gebeurt ermee?',
        }),
      takeOver: 'Borden overnemen',
      takeOverHint:
        'Jij wordt eigenaar. De andere leden werken er gewoon aan verder.',
      deleteBoards: 'Borden verwijderen',
      deleteBoardsHint: 'Ze worden definitief verwijderd, voor al hun leden.',
    },
    reset: {
      title: 'Link om het wachtwoord opnieuw in te stellen',
      titleFor: (name) =>
        `Link om het wachtwoord van ${name} opnieuw in te stellen`,
      button: 'Herstellink',
      explained:
        'Wie de link opent, kan een nieuw wachtwoord voor dit account instellen. Hij werkt één keer en 24 uur lang. Het huidige wachtwoord blijft tot dan geldig.',
      generate: 'Link maken',
      passOn: (name, until) =>
        `Geef deze link aan ${name}. Hij is geldig tot ${until} en wordt niet nog eens getoond.`,
    },
    edit: {
      title: (name) => `Het account van ${name} bewerken`,
      description:
        'Wijzigingen gelden meteen. De persoon krijgt er geen e-mail over.',
      confirmed: 'E-mailadres bevestigd',
      confirmedHint:
        'Zet dit alleen aan als je weet dat het adres van de persoon is.',
      ways: 'Manieren om in te loggen',
      hasPassword: 'Heeft een wachtwoord.',
      hasNoPassword: 'Heeft geen wachtwoord.',
      lastWay:
        'De laatste manier om in te loggen kan niet worden verwijderd; stuur eerst een link om het wachtwoord opnieuw in te stellen.',
      loadingPasskeys: 'Passkeys laden…',
      noPasskeys: 'Geen passkeys.',
      removePasskey: (name) => `Passkey ${name} verwijderen`,
      oidc: 'Logt in via single sign-on.',
    },
    log: {
      title: 'Logboek',
      description:
        'Wat beheerders op deze instantie hebben gedaan, nieuwste eerst.',
      empty: 'Nog niets.',
      entries: 'Logboekregels',
      refresh: 'Vernieuwen',
      older: 'Oudere tonen',
      anAccount: 'een account',
      disabled: (target) => `heeft ${target} uitgeschakeld`,
      enabled: (target) => `heeft ${target} ingeschakeld`,
      madeAdmin: (target) => `heeft ${target} beheerder gemaakt`,
      removedAdmin: (target) => `heeft ${target} de beheerdersrol afgenomen`,
      signedOut: (target) => `heeft ${target} overal uitgelogd`,
      renamed: (target, name) => `heeft ${target} hernoemd naar ${name}`,
      changedEmail: (target, email) =>
        `heeft het e-mailadres van ${target} gewijzigd in ${email}`,
      confirmedEmail: (target) =>
        `heeft het e-mailadres van ${target} bevestigd`,
      edited: (target) => `heeft ${target} bewerkt`,
      passkeyRemoved: (target, passkey) =>
        `heeft de passkey ‘${passkey}’ van ${target} verwijderd`,
      aPasskeyRemoved: (target) => `heeft een passkey van ${target} verwijderd`,
      oidcDisconnected: (target) =>
        `heeft de single sign-on van ${target} losgekoppeld`,
      resetLink: (target) =>
        `heeft een link gemaakt om het wachtwoord van ${target} opnieuw in te stellen`,
      deleted: (target) => `heeft ${target} verwijderd`,
      deletedTookOver: (target, boards) =>
        `heeft ${target} verwijderd en ${plural('nl', boards, { one: '1 bord', other: '# borden' })} overgenomen`,
      deletedWithBoards: (target, boards) =>
        `heeft ${target} en ${plural('nl', boards, { one: '1 bord', other: '# borden' })} verwijderd`,
      registration: (open) =>
        open ? 'heeft de registratie geopend' : 'heeft de registratie gesloten',
      videos: (on) =>
        on ? 'heeft video’s toegestaan' : 'heeft video’s uitgezet',
      history: (on) =>
        on
          ? 'heeft de bordgeschiedenis aangezet'
          : 'heeft de bordgeschiedenis uitgezet',
      assistants: (on) =>
        on ? 'heeft assistenten aangezet' : 'heeft assistenten uitgezet',
      noteSize: (size) =>
        `heeft de grootte van nieuwe plakbriefjes op ${size} gezet`,
      changed: (key) => `heeft ${key} gewijzigd`,
      created: (target: string) => `heeft ${target} aangemaakt`,
      invited: (target: string) => `heeft ${target} aangemaakt en uitgenodigd`,
    },
    account: {
      data: 'Account',
      boards: 'Eigen borden',
      boardsExplained:
        'Alleen namen en aantallen. Beheerders zien niet wat er op een bord staat.',
      noBoards: 'Dit account heeft geen eigen borden.',
      inBin: 'In de prullenbak',
      boardCounts: (elements: number, members: number, changed: string) =>
        `${plural('nl', elements, { one: '1 element', other: '# elementen' })} · ` +
        `${plural('nl', members, { one: '1 lid', other: '# leden' })} · gewijzigd ${changed}`,
      signIns: 'Recente aanmeldingen',
      signInsExplained:
        'De laatste 20, nieuwste eerst, vastgelegd sinds deze versie. IP-adressen worden niet bewaard.',
      noSignIns: 'Nog geen aanmeldingen vastgelegd.',
      methods: {
        password: 'Wachtwoord',
        passkey: 'Passkey',
        oidc: 'Single sign-on',
        registration: 'Registratie',
      },
    },
    bulk: {
      toolbar: 'Geselecteerde accounts',
      select: (name: string) => `${name} selecteren`,
      selectPage: 'Alles op deze pagina selecteren',
      selected: (count: number) =>
        plural('nl', count, { one: '1 geselecteerd', other: '# geselecteerd' }),
      disable: 'Uitschakelen',
      enable: 'Inschakelen',
      delete: 'Verwijderen…',
      clear: 'Selectie opheffen',
      failed: (failed: number, of: number) =>
        `${failed} van ${of} konden niet worden gewijzigd:`,
      deleteTitle: (count: number) => `${count} accounts verwijderen?`,
      deleteExplained: (names: string) =>
        `${names} kunnen niet meer aanmelden en worden van elk bord verwijderd. Dit kan niet ongedaan worden gemaakt.`,
      owns: (count: number) =>
        plural('nl', count, {
          one: 'Deze accounts hebben 1 bord. Wat gebeurt ermee?',
          other: 'Deze accounts hebben # borden. Wat gebeurt ermee?',
        }),
      deleteButton: (count: number) => `${count} accounts verwijderen`,
    },
    create: {
      button: 'Account toevoegen…',
      title: 'Een account toevoegen',
      explained:
        'Werkt ook als registratie gesloten is. De persoon kiest een wachtwoord via een link die 7 dagen werkt: per e-mail als deze instantie e-mail kan sturen, anders hier getoond zodat jij hem doorgeeft.',
      language: 'Taal van de uitnodiging',
      submit: 'Account aanmaken',
      emailed: (name: string, email: string) =>
        `${name} krijgt een e-mail op ${email} met een link om een wachtwoord te kiezen.`,
      passOn: (name: string, until: string) =>
        `Geef deze link door aan ${name}. Hij werkt één keer, tot ${until}, en wordt niet opnieuw getoond.`,
      link: 'Link om een wachtwoord te kiezen',
    },
  },
  trash: {
    intro:
      'Borden die je hebt verwijderd, blijven hier 30 dagen en worden daarna definitief verwijderd.',
    empty: 'De prullenbak is leeg.',
    list: 'Verwijderde borden',
    dates: (deleted, purge) =>
      `Verwijderd ${deleted} · wordt op ${purge} definitief verwijderd`,
    restoreNamed: (name) => `${name} terugzetten`,
    restore: 'Terugzetten',
    deleteNamed: (name) => `${name} definitief verwijderen`,
    delete: 'Definitief verwijderen',
    deleteTitle: (name) => `‘${name}’ definitief verwijderen?`,
    deleteExplained:
      'Het bord en alles erop is weg voor al zijn leden. Dit kan niet ongedaan worden gemaakt.',
  },
  boards: {
    menu: {
      rename: 'Naam wijzigen',
      duplicate: 'Dupliceren',
      move: 'Naar map verplaatsen',
      settings: 'Instellingen',
      publish: 'Publiceren als sjabloon',
      updateTemplate: 'Sjabloon bijwerken',
      delete: 'Verwijderen',
      leave: 'Bord verlaten',
    },
    folder: {
      contents: (folders, boards) =>
        (folders > 0
          ? plural('nl', folders, { one: '1 map, ', other: '# mappen, ' })
          : '') + plural('nl', boards, { one: '1 bord', other: '# borden' }),
      sharedBy: (name) => `Gedeeld door ${name}`,
      sharedWith: (count) =>
        plural('nl', count, {
          one: 'Gedeeld met 1 persoon',
          other: 'Gedeeld met # personen',
        }),
      menu: (name) => `Menu van map ${name}`,
      leave: 'Map verlaten',
      share: 'Delen…',
    },
    settings: {
      title: 'Bordinstellingen',
      people: 'Mensen met toegang',
      you: '(jij)',
      throughFolder: (role, folder) => `${role}, via map ${folder}`,
      makeOwner: 'Eigenaar maken',
      makeOwnerNamed: (name) => `${name} eigenaar maken`,
      transferQuestion: (name) => `${name} eigenaar maken?`,
      transferExplained: (name, board) =>
        `${name} eigenaar maken van ‘${board}’? ${name} kan dan alles, ook het bord verwijderen. Jij wordt bewerker en kunt niet meer beheren wie toegang heeft.`,
      roleOf: (name) => `Rol van ${name}`,
      removeNamed: (name) => `${name} verwijderen`,
      addPerson: 'Iemand toevoegen',
      addPlaceholder: (letters) =>
        `E-mailadres, of ${letters}+ letters van een naam`,
      matching: 'Passende mensen',
      alreadyMember: 'Al lid',
      newRole: 'Rol van het nieuwe lid',
      add: 'Toevoegen',
      invites: {
        title: 'Uitnodigingslinks',
        explained:
          'Wie een link opent, logt in en kan met de rol van de link lid worden van het bord. Een ingetrokken link laat niemand meer toe; wie al lid is, blijft tot je diegene verwijdert.',
        linkFor: (role) =>
          role === 'editor' ? 'Link voor bewerkers' : 'Link voor kijkers',
        created: (date) => `Gemaakt ${date}`,
        inviteLinkFor: (role) =>
          role === 'editor'
            ? 'Uitnodigingslink voor bewerkers'
            : 'Uitnodigingslink voor kijkers',
        revoke: (role) =>
          role === 'editor'
            ? 'Link voor bewerkers intrekken'
            : 'Link voor kijkers intrekken',
        create: (role) =>
          role === 'editor'
            ? 'Link voor bewerkers maken'
            : 'Link voor kijkers maken',
      },
      history: {
        title: 'Geschiedenis',
        on: 'Dit bord bewaart 90 dagen een geschiedenis van zijn wijzigingen.',
        off: 'De eigenaar heeft de geschiedenis van dit bord uitgezet.',
        keep: 'Geschiedenis bewaren',
        hint: 'Leden kunnen de wijzigingen van de laatste 90 dagen afspelen en een eerdere stand herstellen. Uitgezet wordt niets opgenomen en is de geschiedenis verborgen, maar niet verwijderd.',
      },
      details: {
        title: 'Details',
        created: 'Gemaakt',
        lastWorked: 'Laatst bewerkt',
        lastOpened: 'Laatst geopend',
        notOpened: 'Nog niet geopend',
        atBy: (at, name) => `${at} door ${name}`,
      },
      deleteExplained:
        'Het bord gaat naar je prullenbak en verdwijnt voor al zijn leden. Je kunt het daar 30 dagen lang terugzetten.',
      leaveExplained:
        'Het bord verdwijnt uit je overzicht. Om terug te komen heb je een nieuwe uitnodiging nodig.',
      toTrash: 'Naar prullenbak',
      leave: 'Verlaten',
      deleteBoard: 'Bord verwijderen',
    },
    share: {
      title: (name) => `‘${name}’ delen`,
      explained:
        'Mensen die je hier toevoegt, worden lid van elk bord van jou in deze map en in de mappen erin, ook van borden die je er later in zet. Borden die je uit de map haalt, worden niet meer met hen gedeeld.',
      invitesExplained:
        'Wie een link opent, meldt zich aan en kan met de rol van de link lid worden van de map, en zo van elk bord van jou erin. Een ingetrokken link laat niemand meer toe; wie al lid werd, blijft tot je diegene verwijdert.',
    },
    edited: (date) => `Bewerkt ${date}`,
    name: 'Naam',
    move: {
      title: (name) => `‘${name}’ verplaatsen`,
      description:
        'Mappen zijn je eigen ordening. Andere leden zien niet waar je een bord opbergt.',
      folder: 'Map',
      noFolder: 'Geen map',
      shared: 'Het wordt verplaatst voor iedereen met wie de map gedeeld is.',
      noFolders:
        'Je hebt nog geen mappen. Maak er een met ‘Nieuwe map’ in het overzicht.',
      submit: 'Verplaatsen',
    },
  },
  overview: {
    titles: {
      all: 'Alle borden',
      recent: 'Recent',
      shared: 'Met mij gedeeld',
    },
    empty: {
      all: 'Hier zijn nog geen borden.',
      folder: 'Deze map is leeg.',
      recent: 'Je hebt nog geen bord geopend.',
      shared: 'Nog niemand heeft een bord met je gedeeld.',
    },
    folderNotFound: 'Map niet gevonden',
    backToAll: 'Terug naar alle borden',
    path: 'Pad',
    search: 'Borden zoeken',
    importBoard: 'Bord importeren',
    newFolder: 'Nieuwe map',
    newBoard: 'Nieuw bord',
    loading: 'Borden laden…',
    imported: (name, skipped) =>
      `‘${name}’ is geïmporteerd. ${plural('nl', skipped, {
        one: '1 element is',
        other: '# elementen zijn',
      })} weggelaten omdat deze versie van Boardcraft ze niet kent.`,
    openBoard: 'Het bord openen',
    folders: 'Mappen',
    boards: 'Borden',
    noMatch: (query) => `Geen bord past bij ‘${query}’.`,
    noneTitle: 'Nog geen borden',
    noneExplained:
      'Een bord is een gedeeld canvas voor briefjes, vormen en pijlen. Maak je eerste, of vraag iemand om een uitnodigingslink.',
    createBoard: 'Een bord maken',
    untitled: 'Naamloos bord',
    fromTemplate: 'Beginnen met een sjabloon',
    createFolder: 'Map maken',
    renameBoard: 'Naam van bord wijzigen',
    publishExplained:
      'Iedereen op deze instantie kan met het sjabloon een bord beginnen. Het toont het bord zoals het nu is; latere wijzigingen komen er pas in als je het bijwerkt.',
    publish: 'Publiceren',
    updateTitle: (name) => `Het sjabloon van ‘${name}’ bijwerken?`,
    updateExplained:
      'Het sjabloon toont dan het bord zoals het nu is. Naam, beschrijving en beoordelingen blijven. Borden die er al mee begonnen zijn, veranderen niet.',
    deleteTitle: (name) => `‘${name}’ verwijderen?`,
    leaveTitle: (name) => `‘${name}’ verlaten?`,
    renameFolder: 'Naam van map wijzigen',
    leaveFolderTitle: (name) => `Map ‘${name}’ verlaten?`,
    leaveFolderExplained:
      'De map en de borden die je via de map hebt, verdwijnen uit je overzicht. Borden waaraan je zelf bent toegevoegd, blijven.',
    deleteFolderTitle: (name) => `Map ‘${name}’ verwijderen?`,
    deleteFolder: 'Map verwijderen',
    deleteFolderExplained: (target) =>
      `De borden en mappen erin blijven bewaard en gaan naar ‘${target}’.`,
  },
  board: {
    toolbar: {
      twoRows: 'Twee rijen',
      twoColumns: 'Twee kolommen',
    },
  },
  live: {
    button: 'Reactie sturen',
    row: 'Reacties voor iedereen op het bord',
    you: 'Jij',
    names: ['Duim omhoog', 'Hart', 'Applaus', 'Lachen', 'Verrast', 'Feest'],
  },
  boardView: {
    showEverything: 'Alles tonen',
  },
  miroImport: {
    button: 'Importeren uit Miro',
    title: 'Een bord uit Miro importeren',
    intro:
      'Plak de link van een Miro-bord. Boardcraft maakt er een nieuw bord van jou van; het Miro-bord blijft zoals het is.',
    link: 'Link van het Miro-bord',
    linkPlaceholder: 'https://miro.com/app/board/…',
    access: 'Toegang tot Miro',
    connect: 'Miro koppelen',
    connectHint:
      'Miro vraagt je of Boardcraft je borden mag lezen. De toegang wordt alleen voor deze import gebruikt.',
    connected: 'Miro is gekoppeld.',
    connectFailed:
      'Miro koppelen is niet gelukt. Probeer het opnieuw of gebruik een token.',
    connectUnavailable:
      'Miro koppelen is op deze instantie niet ingesteld. Gebruik een token.',
    orToken: 'In plaats daarvan een Miro-token gebruiken',
    token: 'Miro-toegangstoken',
    tokenHint:
      'Open in Miro je profielinstellingen en dan „Your apps”. Maak een app met de rechten boards:read, installeer die in je team en kopieer het toegangstoken. Het wordt alleen voor deze import gebruikt en niet bewaard.',
    start: 'Importeren',
    reading: (done, total) =>
      total > 0
        ? `Bord wordt gelezen… ${done} van ${total} items`
        : 'Bord wordt gelezen…',
    pictures: (done, total) =>
      `Afbeeldingen worden gekopieerd… ${done} van ${total}`,
    saving: 'Bord wordt gemaakt…',
    background:
      'Je kunt dit venster sluiten. Het nieuwe bord verschijnt in je overzicht zodra het klaar is.',
    done: (name, count) =>
      plural('nl', count, {
        one: `„${name}” is geïmporteerd met # element.`,
        other: `„${name}” is geïmporteerd met # elementen.`,
      }),
    skipped: 'Weggelaten:',
    kinds: {
      document: 'documenten',
      embed: 'ingesloten inhoud',
      image: 'afbeeldingen die niet gekopieerd konden worden',
      connector: 'pijlen zonder beide uiteinden',
      preview: 'linkvoorbeelden',
      mindmap_node: 'mindmaponderwerpen',
      doc_format: 'docs',
      data_table_format: 'tabellen',
      invalid: 'elementen die de regels braken',
      other: 'andere items',
    },
    frames: 'Frames zijn rechthoeken geworden met hun titel erboven.',
    open: 'Bord openen',
    again: 'Nog een bord importeren',
    errors: {
      miro_link_invalid: 'Dit is geen link van een Miro-bord.',
      miro_not_connected: 'Koppel eerst Miro of plak een Miro-token.',
      miro_access_denied:
        'Miro heeft de toegang niet geaccepteerd. Controleer het token of koppel Miro opnieuw.',
      miro_board_not_found:
        'Miro gaf geen toegang tot dit bord. Controleer de link en of je het bord in Miro kunt openen.',
      miro_unavailable: 'Miro is niet bereikbaar. Probeer het later opnieuw.',
      miro_board_too_large:
        'Het Miro-bord heeft meer dan 5.000 elementen, meer dan een bord hier kan bevatten.',
      miro_import_running:
        'Er loopt al een import uit Miro. Wacht tot die klaar is.',
      miro_import_disabled:
        'Importeren uit Miro is op deze instantie uitgeschakeld.',
      miro_import_failed:
        'De import is niet gelukt. Er is niets gemaakt. Probeer het opnieuw.',
      images_unavailable: 'Deze instantie heeft geen opslag voor afbeeldingen.',
    },
    admin: {
      title: 'Importeren uit Miro',
      description:
        'Iedereen kan zijn Miro-borden omzetten in borden van Boardcraft.',
      allow: 'Importeren uit Miro toestaan',
      hint: 'Je plakt een Miro-token, of koppelt Miro met één klik als er een Miro-app is ingesteld.',
      oauthOn: 'Er is een Miro-app ingesteld: Miro kan gekoppeld worden.',
      oauthOff:
        'Er is geen Miro-app ingesteld. Stel BOARDCRAFT_MIRO_CLIENT_ID en BOARDCRAFT_MIRO_CLIENT_SECRET in om Miro te kunnen koppelen.',
    },
    log: (on) => (on ? 'Miro-import aan' : 'Miro-import uit'),
  },
}
