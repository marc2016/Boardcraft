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
}
