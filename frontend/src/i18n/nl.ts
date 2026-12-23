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
      disposable_email:
        'Adressen van wegwerp-e-maildiensten kun je niet gebruiken. Vul een gewoon e-mailadres in.',
      invalid_email_domain:
        'Vul één domein per regel in, zoals example.com, en hoogstens 1000.',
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
      last_owner:
        'Een bord heeft een eigenaar nodig. Maak eerst iemand anders eigenaar.',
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
      not_a_link:
        'Alleen webadressen die met http:// of https:// beginnen, kunnen worden toegevoegd.',
      video_too_large: 'De video is groter dan deze instantie toestaat.',
      unsupported_video: 'Alleen MP4- en WebM-video’s kunnen op een bord.',
      video_uploads_off: 'Deze instantie neemt geen videobestanden aan.',
      video_not_stored:
        'De video kon niet worden opgeslagen. Probeer het later opnieuw.',
      video_not_received:
        'De video is niet volledig aangekomen. Probeer het opnieuw.',
      invalid_board_file:
        'Het bestand is geen geldig bordbestand van Boardcraft.',
      board_file_too_large: 'Het bestand is te groot om te importeren.',
      board_file_too_new:
        'Het bestand komt uit een nieuwere versie van Boardcraft. Werk deze instantie bij om het te importeren.',
      board_file_not_read:
        'Het bestand kon niet worden gelezen. Probeer het later opnieuw.',
      miro_backup_file:
        'Miro versleutelt zijn back-upbestanden (.rtb), daarom kunnen ze niet worden geïmporteerd. Importeer het bord in plaats daarvan via de link met ‘Importeren uit Miro’.',
      board_file_video_too_large:
        'Een video in het bestand is groter dan deze instantie toestaat.',
      invalid_video_limit:
        'Het grootste videobestand moet tussen 0 en 2000 MB liggen.',
      too_many_videos:
        'Er kunnen hoogstens 20 video’s tegelijk worden geplakt.',
      invalid_language: 'Deze taal wordt niet aangeboden.',
      guest_link_invalid: 'Deze gastlink is niet meer geldig.',
      too_many_joins:
        'Er zijn vanaf hier te veel gasten binnengekomen. Wacht even en probeer het opnieuw.',
      invalid_guest_name: 'Geef een naam van 1 tot 40 tekens.',
      guest_links_off: 'Gastlinks staan uit op deze instantie.',
      guest_not_joined: 'Doe eerst met een naam mee aan het bord.',
      no_encryption_key:
        'Deze server kan nog geen API-sleutels opslaan. De beheerder moet eerst BOARDCRAFT_ENCRYPTION_KEY instellen.',
      invalid_provider: 'Kies een aanbieder.',
      invalid_key: 'Vul de API-sleutel in.',
      invalid_address:
        'Vul het adres van de OpenAI-API van de server in, bijvoorbeeld http://ollama:11434/v1.',
      invalid_model: 'Kies een model.',
      invalid_limit: 'Een limiet is een getal van 0 tot 100.000.',
      board_keys_off:
        'Op deze server kunnen borden geen eigen sleutels opslaan.',
      key_refused:
        'De aanbieder weigert de API-sleutel. Controleer de sleutel in de instellingen.',
      model_refused:
        'De aanbieder biedt het gekozen model niet aan voor deze sleutel. Kies een ander model in de instellingen.',
      provider_busy:
        'De AI-aanbieder is druk of niet bereikbaar. Probeer het zo nog eens.',
      limit_reached:
        'Je hebt je vragen aan de assistent voor vandaag opgebruikt.',
      board_limit_reached:
        'Dit bord heeft zijn vragen aan de assistent voor vandaag opgebruikt.',
      too_long:
        'Het bord en het gesprek zijn te lang voor het model. Begin een nieuw gesprek of selecteer minder elementen.',
      declined: 'Het model heeft deze vraag geweigerd.',
      timeout:
        'De vraag duurde te lang en is gestopt. Wat tot dan toe gedaan was, blijft.',
      failed: 'De assistent kon de vraag niet afmaken. Probeer het opnieuw.',
      no_key:
        'Er is geen API-sleutel opgeslagen voor de assistent van dit bord.',
      bad_audio:
        'De opname kon niet worden gebruikt. Neem opnieuw op, hooguit twee minuten.',
      no_voice: 'Gesproken verzoeken zijn voor dit bord niet ingesteld.',
      voice_limit_reached:
        'Te veel opnamen in korte tijd. Probeer het over een paar minuten opnieuw.',
      voice_refused:
        'De spraakdienst weigert de sleutel of het model. Een beheerder moet de instellingen controleren.',
      voice_failed:
        'De opname kon niet worden uitgeschreven. Probeer het zo opnieuw.',
      no_images:
        'Dit model kan geen afbeeldingen lezen. Vraag het zonder afbeeldingen of kies een ander model.',
      bad_image:
        'Een afbeelding kon niet worden gelezen. Voeg PNG-, JPEG-, WebP- of GIF-afbeeldingen tot 5 MB toe.',
      assistant_busy: 'Er loopt nog een vraag van jou op dit bord.',
      invalid_confirmation:
        'Deze bevestiging is niet meer geldig. Vraag het opnieuw.',
      delete_refused: 'De elementen konden niet worden verwijderd.',
      invalid_text: 'Een vraag heeft 1 tot 4000 tekens.',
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
      glassStrength: 'Sterkte',
      glassStrengthHint:
        'Hoeveel van wat eronder ligt door de vlakken heen schijnt.',
    },
    toolbar: {
      title: 'Werkbalk',
      description:
        'Welke gereedschappen de werkbalk van een bord toont, en in welke volgorde. De andere blijven in het menu „Meer gereedschap” en houden hun toetsen. Opgeslagen bij je account.',
    },
    assistants: {
      title: 'Assistenten en API',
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
      apiOff: 'De beheerder heeft de openbare API uitgeschakeld.',
      apiAddress: 'Adres van de openbare API',
      apiHowTo:
        'Scripts en andere tools roepen hem aan met een token van hieronder, verstuurd als',
      docs: 'API-documentatie (Swagger)',
      allBoards: 'alle borden',
      onBoard: (name) => `alleen ‘${name}’`,
      boardTokensHint:
        'Een token voor één bord maak je in de instellingen van dat bord.',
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
    sections: {
      label: 'Onderdelen van het beheer',
      overview: 'Overzicht',
      accounts: 'Accounts',
      settings: 'Instellingen',
      features: 'Functies',
      log: 'Logboek',
      backToAccounts: 'Terug naar de accounts',
    },
    cockpit: {
      title: 'Server',
      description:
        'Hoe het nu met de serverinstanties gaat. Alleen aantallen: niemand wordt genoemd.',
      people: 'Mensen online',
      boards: 'Open boards',
      connections: 'Verbindingen',
      accounts: 'Geregistreerde accounts',
      guests: (count) =>
        plural('nl', count, {
          one: 'waarvan 1 gast',
          other: 'waarvan # gasten',
        }),
      tabs: 'Browsertabbladen op boards',
      lastHour: 'Mensen online in het afgelopen uur',
      noHistory: 'De geschiedenis vult zich eens per minuut.',
      chart: (now, max) =>
        `Mensen online in het afgelopen uur: nu ${now}, hoogstens ${max}`,
      chartAt: (time, people) => `${time}: ${people} online`,
      instances: 'Instanties',
      running: 'Actief',
      unreachable: 'Niet bereikbaar',
      answered: 'Heeft deze pagina beantwoord',
      version: 'Versie',
      since: 'Actief sinds',
      lastReport: 'Laatste melding',
      memory: 'Geheugen',
      database: 'Databaseverbindingen',
      of: (used, max) => `${used} van ${max}`,
      noLimit: 'geen grens',
      updated: (time) => `Bijgewerkt om ${time}`,
      loading: 'De aantallen worden geladen…',
    },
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
    disposableEmails: {
      title: 'Wegwerp-e-mailadressen',
      description:
        'Wegwerpmailboxen kun je niet gebruiken voor nieuwe accounts.',
      listed: (count: number) =>
        plural('nl', count, {
          one: 'De lijst met bekende wegwerpdomeinen bevat # domein en wordt dagelijks bijgewerkt.',
          other:
            'De lijst met bekende wegwerpdomeinen bevat # domeinen en wordt dagelijks bijgewerkt.',
        }),
      blocked: 'Deze domeinen ook blokkeren',
      blockedHint:
        'Eén domein per regel. Hun subdomeinen worden ook geblokkeerd. Bestaande accounts houden hun adres.',
      allowed: 'Deze domeinen toestaan',
      allowedHint:
        'Eén domein per regel, voor domeinen die ten onrechte op de lijst staan. Ze gaan voor de lijst.',
    },
    videos: {
      title: 'Video’s',
      description: 'Video’s van YouTube en Vimeo op borden.',
      allow: 'Video’s toestaan',
      hint: 'Bewerkers kunnen video’s van YouTube en Vimeo op borden zetten. Daar wordt niets van geladen tot iemand een video afspeelt. Staat het uit, dan tonen video’s alleen hun voorbeeldafbeelding.',
      uploadLimit: 'Grootste videobestand (MB)',
      uploadHint: (max: number) =>
        `Bewerkers kunnen eigen MP4- en WebM-video’s uploaden tot deze grootte, van 0 tot ${max} MB. 0 zet uploaden uit; links naar YouTube en Vimeo blijven werken.`,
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
    publicApi: {
      title: 'Openbare API',
      description:
        'Scripts en andere tools die borden met een token lezen en vullen, onder /api/v1.',
      allow: 'Openbare API toestaan',
      hint: 'Iedereen kan tokens maken voor zijn account of voor één bord en daarmee de REST-API gebruiken, beschreven met OpenAPI en Swagger. Uitzetten beantwoordt elke aanroep meteen met 404; tokens blijven bewaard.',
    },
    guestLinks: {
      title: 'Gastlinks',
      description:
        'Mensen zonder account op een bord, via een link van de eigenaar.',
      allow: 'Gastlinks toestaan',
      hint: 'Eigenaren kunnen mensen zonder account op een bord laten via een link die afloopt. Uitzetten haalt alle gasten meteen van de borden; links die nog geldig zijn werken weer als je het opnieuw aanzet.',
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
      publicApi: (on) =>
        on
          ? 'heeft de openbare API aangezet'
          : 'heeft de openbare API uitgezet',
      noteSize: (size) =>
        `heeft de grootte van nieuwe plakbriefjes op ${size} gezet`,
      blockedEmailDomains: 'heeft de geblokkeerde e-maildomeinen gewijzigd',
      allowedEmailDomains: 'heeft de toegestane e-maildomeinen gewijzigd',
      videoUploadMb: (megabytes: string) =>
        `heeft het grootste videobestand op ${megabytes} MB gezet`,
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
    moved: (name, folder) =>
      folder === null
        ? `‘${name}’ verplaatst naar Alle borden.`
        : `‘${name}’ verplaatst naar ‘${folder}’.`,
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
        `${name} ook eigenaar maken van ‘${board}’? ${name} kan dan alles wat jij kunt: beheren wie toegang heeft, mensen verwijderen, ook jou, en het bord verwijderen. Jij blijft eigenaar.`,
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
      tokens: {
        title: 'API-tokens',
        explained:
          'Tokens voor scripts, assistenten en andere tools die alleen dit bord bereiken, via de openbare API en de MCP-server. Ze staan nooit meer toe dan de rol van wie ze heeft gemaakt.',
        ownerExplained:
          'Als eigenaar zie je de tokens van iedereen op dit bord en kun je ze intrekken.',
        none: 'Er zijn geen tokens voor dit bord.',
        by: (name) => `van ${name}`,
        off: 'De beheerder heeft de openbare API en assistenten uitgeschakeld.',
        readOnlyRole: 'Als kijker kun je tokens maken die alleen lezen.',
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
    showMore: 'Meer borden tonen',
    shown: (shown: number, total: number) => `${shown} van ${total} borden`,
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
  guests: {
    linksTitle: 'Gastlinks',
    linksExplained:
      'Wie een gastlink opent, komt zonder account op het bord, onder een zelfgekozen naam, tot de link afloopt. Gasten worden nooit lid en kunnen niet reageren, opmerkingen plaatsen, uploaden of zien wie toegang heeft.',
    linkFor: (role) =>
      role === 'editor' ? 'Gasten kunnen bewerken' : 'Gasten kunnen bekijken',
    copyLabel: (role) =>
      role === 'editor' ? 'Gastlink om te bewerken' : 'Gastlink om te bekijken',
    endsOn: (date) => `Geldig tot ${date}`,
    untilRevoked: 'Geldig tot je hem intrekt',
    lifetime: 'Hoe lang de link geldig is',
    lifetimes: {
      day: '1 dag',
      week: '7 dagen',
      month: '30 dagen',
      none: 'Tot intrekken',
    },
    create: (role) =>
      role === 'editor'
        ? 'Gastlink om te bewerken maken'
        : 'Gastlink om te bekijken maken',
    revoke: (role) =>
      role === 'editor'
        ? 'Gastlink om te bewerken intrekken'
        : 'Gastlink om te bekijken intrekken',
    guestsTitle: 'Gasten van deze link',
    noGuests: 'Nog niemand is binnengekomen.',
    lastSeen: (date) => `laatst gezien ${date}`,
    remove: (name) => `${name} verwijderen`,
    tag: 'Gast',
    pageTitle: 'Meedoen als gast',
    invitedTo: (board) => `Je bent als gast uitgenodigd voor ‘${board}’.`,
    chooseTitle: 'Deelnemen aan het bord',
    invitedToBoard: (board) => `Je bent uitgenodigd voor ‘${board}’.`,
    withAccount: 'Deelnemen met mijn account',
    withAccountHint: (name) =>
      `Als ${name}. Je wordt lid en vindt het bord bij je borden.`,
    alreadyMember: 'Je zit al op dit bord. Het opent met je account.',
    asGuest: 'Deelnemen als gast',
    asGuestHint: 'Onder een naam naar keuze, zonder je account.',
    canEdit: 'Je kunt het bord bekijken en wijzigen.',
    canView: 'Je kunt het bord bekijken.',
    yourName: 'Je naam',
    nameHint: 'Zichtbaar voor de anderen op het bord.',
    join: 'Meedoen',
    joining: 'Bezig…',
    nameMissing: 'Vul een naam in.',
    invalid: 'Deze gastlink is niet meer geldig.',
    invalidHint: 'Vraag degene die hem stuurde om een nieuwe.',
    boardFull:
      'Er zijn nu te veel gasten op dit bord. Probeer het later opnieuw.',
    ended: 'Je toegang tot dit bord is beëindigd.',
    endedHint:
      'De link is ingetrokken, verlopen, of de eigenaar heeft je verwijderd.',
  },
  board: {
    colors: {
      yellow: 'Geel',
      orange: 'Oranje',
      pink: 'Roze',
      purple: 'Paars',
      blue: 'Blauw',
      green: 'Groen',
      ink: 'Zwart',
      grey: 'Grijs',
      red: 'Rood',
      white: 'Wit',
      brown: 'Bruin',
      lime: 'Limoen',
      teal: 'Petrol',
      cyan: 'Cyaan',
      magenta: 'Magenta',
    },
    shapes: { rectangle: 'Rechthoek', ellipse: 'Ellips', diamond: 'Ruit' },
    timerModes: { countdown: 'Aftellen', stopwatch: 'Stopwatch' },
    routes: { straight: 'Recht', elbow: 'Haaks', curved: 'Gebogen' },
    heads: {
      arrow: 'Pijl',
      open: 'Open pijl',
      circle: 'Cirkel',
      diamond: 'Ruit',
      bar: 'Streep',
      crowfoot: 'Kraaienpoot',
    },
    dashes: {
      solid: 'Doorgetrokken',
      dashed: 'Gestreept',
      dotted: 'Gestippeld',
    },
    lineWidths: { thin: 'Dun', medium: 'Middel', thick: 'Dik' },
    penWidths: {
      fine: 'Fijn',
      medium: 'Middel',
      bold: 'Dik',
      highlighter: 'Markeerstift',
    },
    reactions: {
      'thumbs-up': 'Duim omhoog',
      'thumbs-down': 'Duim omlaag',
      heart: 'Hart',
      party: 'Feest',
      laugh: 'Lachen',
      thinking: 'Nadenken',
    },
    parkingLabel: 'Klaar',
    inboxLabel: 'Voeg je briefjes toe',
    breakout: {
      room: 'Ruimte',
      roomNumber: (n) => `Ruimte ${n}`,
      menu: 'Groepsruimtes',
      title: 'Groepsruimtes',
      intro:
        'Verdeel de mensen op het bord in groepen. Elke groep werkt in een ruimte van het bord.',
      noRooms: 'Er staan nog geen ruimtes op het bord.',
      createRooms: 'Ruimtes maken',
      count: 'Aantal ruimtes',
      copySelection: 'De selectie naar elke ruimte kopiëren',
      create: 'Maken',
      created: (count) =>
        plural('nl', count, {
          one: '1 ruimte gemaakt',
          other: '# ruimtes gemaakt',
        }),
      unassigned: 'In geen ruimte',
      nobody: 'Nog niemand',
      away: 'weg',
      moveTo: (name) => `Ruimte van ${name}`,
      noRoom: 'Geen ruimte',
      shuffle: 'Schudden',
      shuffleHint: 'Verdeel iedereen gelijk over de ruimtes',
      duration: 'Duur',
      minutes: (minutes) => `${minutes} min`,
      noTimer: 'Zonder timer',
      start: 'Groepen starten',
      needsPeople: 'Zet eerst mensen in de ruimtes.',
      running: 'Groepen bezig',
      bringBack: 'Iedereen terughalen',
      manage: 'Ruimtes beheren',
      goTo: 'Naar een ruimte',
      inRoom: (name) => `Je bent in ${name}`,
      backToRoom: 'Terug naar mijn ruimte',
      timesUp: 'De tijd is om',
      notInRoom: 'Je bent in geen ruimte',
      sentTo: (name) => `Je bent nu in ${name}`,
      ended: 'De groepen zijn afgelopen',
      bar: 'Groepen',
      refused: {
        breakout_running: 'Er zijn al groepen bezig.',
        breakout_empty: 'Zet eerst mensen in de ruimtes.',
        failed: 'De groepen konden niet worden gewijzigd.',
        offline: 'Geen verbinding: je kunt de groepen nu niet wijzigen.',
      },
    },
    tools: {
      select: 'Selecteren',
      hand: 'Weergave verschuiven',
      note: 'Plakbriefje',
      shape: 'Vorm',
      text: 'Tekst',
      pen: 'Pen',
      eraser: 'Gum',
      arrow: 'Pijl',
      icon: 'Emoji en pictogrammen',
      timer: 'Timer',
      todo: 'Takenlijst',
      parking: 'Parkeerplaats',
      inbox: 'Briefjesbus',
      pad: 'Notitieblok',
      dotpool: 'Stippenbak',
      mood: 'Stemmingsmeter',
      ranking: 'Ranglijst',
      wheel: 'Rad van fortuin',
      poll: 'Peiling',
      table: 'Tabel',
      timeline: 'Tijdlijn',
      matrix: '2×2-matrix',
      mindmap: 'Mindmap',
      room: 'Ruimte',
      anonymous: 'Anoniem gebied',
      image: 'Afbeelding',
      video: 'Video',
      link: 'Link',
    },
    table: {
      column: (n) => `Kolom ${n}`,
      row: (n) => `Rij ${n}`,
      unnamed: 'zonder naam',
      name: (columns, columnNames, rows, rowNames) =>
        `Tabel met ${plural('nl', columns, { one: '1 kolom', other: '# kolommen' })}: ${columnNames}` +
        (rows === 0
          ? ''
          : `; ${plural('nl', rows, { one: '1 rij', other: '# rijen' })}: ${rowNames}`),
      sorted: (count, where) =>
        `${plural('nl', count, { one: 'Eén briefje', other: '# briefjes' })} ingedeeld in ${where}`,
      aColumn: 'een kolom',
      aRow: 'een rij',
      theColumn: 'de kolom',
      theRow: 'de rij',
      added: (name) => `Toegevoegd: ${name}`,
      removed: (name) => `Verwijderd: ${name}`,
    },
    timeline: {
      milestone: 'Mijlpaal',
      phase: 'Fase',
      today: 'Vandaag',
      week: (n) => `W${n}`,
      quarter: (n) => `K${n}`,
      scales: {
        day: 'Dagen',
        week: 'Weken',
        month: 'Maanden',
        quarter: 'Kwartalen',
      },
      name: (start, end, milestones, phases) =>
        `Tijdlijn van ${start} tot ${end}, ${plural('nl', milestones, { one: '1 mijlpaal', other: '# mijlpalen' })}, ${plural('nl', phases, { one: '1 fase', other: '# fasen' })}`,
      dated: (count, date) =>
        `${plural('nl', count, { one: 'Een notitie', other: '# notities' })} op ${date} gezet`,
      settings: 'Instellingen van de tijdlijn',
      start: 'Begin',
      end: 'Einde',
      scale: 'Schaal',
      milestones: 'Mijlpalen',
      phases: 'Fasen',
      addMilestone: 'Mijlpaal toevoegen',
      addPhase: 'Fase toevoegen',
      noMilestones: 'Nog geen mijlpalen.',
      noPhases: 'Nog geen fasen.',
      title: 'Titel',
      date: 'Datum',
      from: 'Van',
      to: 'Tot',
      lane: 'Baan',
      laneNumber: (n) => `Baan ${n}`,
      remove: (name) => `${name} verwijderen`,
    },
    matrix: {
      templates: {
        effort: {
          name: 'Moeite / waarde',
          x: 'Moeite',
          y: 'Waarde',
          quadrants: [
            'Snelle winst',
            'Grote projecten',
            'Opvullers',
            'Tijdvreters',
          ],
        },
        urgent: {
          name: 'Urgent / belangrijk',
          x: 'Urgentie',
          y: 'Belang',
          quadrants: ['Inplannen', 'Nu doen', 'Schrappen', 'Delegeren'],
        },
        risk: {
          name: 'Kans / impact',
          x: 'Kans',
          y: 'Impact',
          quadrants: [
            'In de gaten houden',
            'Nu handelen',
            'Accepteren',
            'Verkleinen',
          ],
        },
        blank: {
          name: 'Leeg',
          x: 'As 1',
          y: 'As 2',
        },
      },
      where: ['linksboven', 'rechtsboven', 'linksonder', 'rechtsonder'],
      untitled: 'zonder titel',
      quadrant: (where, title, count) =>
        `${where}: ${title}, ${plural('nl', count, { one: '1 plakbriefje', other: '# plakbriefjes' })}`,
      name: (x, y, quadrants) =>
        `2×2-matrix, ${x} naar rechts, ${y} naar boven; ${quadrants}`,
    },
    comments: {
      refusals: {
        too_many_comments:
          'Dit element heeft al zoveel opmerkingen als het kan hebben.',
        forbidden:
          'Alleen wie de opmerking schreef en de eigenaar van het bord kunnen haar verwijderen.',
      },
    },
    announce: {
      wheelPicked: (text) => `Het rad koos ${text}.`,
      pasted: (count) =>
        plural('nl', count, {
          one: '1 element geplakt.',
          other: '# elementen geplakt.',
        }),
      copied: (count) =>
        plural('nl', count, {
          one: '1 element gekopieerd.',
          other: '# elementen gekopieerd.',
        }),
      imagesNotPasted:
        'De afbeeldingen konden niet op dit bord worden geplakt.',
      pastedWithoutImages:
        'Geplakt zonder de afbeeldingen, die niet naar dit bord konden worden gekopieerd.',
      connected: (count) =>
        plural('nl', count, {
          one: 'Verbonden met een pijl.',
          other: 'Verbonden met # pijlen.',
        }),
      locked: 'Vergrendeld',
      unlocked: 'Ontgrendeld',
      deleted: (count) =>
        plural('nl', count, {
          one: 'Verwijderd',
          other: '# elementen verwijderd',
        }),
      focus: (description, at, of, selected) =>
        `${description}, ${at} van ${of}${selected ? ', geselecteerd' : ''}`,
      selected: (count) =>
        plural('nl', count, {
          one: 'Geselecteerd',
          other: 'Geselecteerd, # elementen in totaal',
        }),
      notSelected: (count) =>
        count === 0
          ? 'Niet geselecteerd'
          : plural('nl', count, {
              one: 'Niet geselecteerd, 1 element blijft geselecteerd',
              other: 'Niet geselecteerd, # elementen blijven geselecteerd',
            }),
      aligned: {
        left: 'Links uitgelijnd',
        centerX: 'Op hun horizontale midden uitgelijnd',
        right: 'Rechts uitgelijnd',
        top: 'Boven uitgelijnd',
        centerY: 'Op hun verticale midden uitgelijnd',
        bottom: 'Onder uitgelijnd',
      },
      distributedX: 'Horizontaal verdeeld',
      distributedY: 'Verticaal verdeeld',
      imagesPlaced: (count) =>
        plural('nl', count, {
          one: 'Afbeelding geplaatst',
          other: '# afbeeldingen geplaatst',
        }),
      pastedImage: 'Afbeelding geplakt',
      stacked: (count) =>
        plural('nl', count, {
          one: 'Eén briefje gestapeld',
          other: '# briefjes gestapeld',
        }),
      spread: (count) =>
        plural('nl', count, {
          one: '1 briefje uitgespreid',
          other: '# briefjes uitgespreid',
        }),
      tookTop: 'Bovenste briefje van de stapel gepakt',
      grouped: (count) => `${count} elementen gegroepeerd`,
      ungrouped: 'Groep opgeheven',
      inboxOffline:
        'De bus kan weer worden geopend zodra het bord verbonden is.',
      commentsOffline:
        'Opmerkingen kunnen worden geschreven en verwijderd zodra het bord verbonden is.',
      commentFailed: 'De opmerking kon niet worden opgeslagen.',
      inboxFailed: 'De bus kon niet worden geopend of gesloten.',
      timesUp: (label) =>
        label === '' ? 'De tijd is om' : `De tijd is om: ${label}`,
      stoppedFollowing: (name) => `Je volgt ${name} niet meer.`,
      followsYou: (name) => `${name} volgt jouw weergave.`,
      tooManyReactions: (count) =>
        `Dit briefje heeft al ${count} verschillende reacties, zoveel als het kan tonen.`,
      todoToggled: (text, done) =>
        `${text || 'Item'} ${done ? 'klaar' : 'niet klaar'}`,
      chooseFirst: 'Kies eerst een emoji of een pictogram',
      linkPlaced: 'Linkkaart geplaatst',
      linkChanged: 'Link gewijzigd',
      videoPlaced: 'Video geplaatst',
      listFull: (count) => `Een lijst bevat hoogstens ${count} items`,
      chosen: (name) => `${name} gekozen. Klik op het bord om het te plaatsen.`,
      linkCopied: 'Link gekopieerd',
      timerRefusals: {
        timer_exists: 'Er loopt al een timer.',
        forbidden: 'Alleen bewerkers kunnen de timer bedienen.',
      },
      timerOffline:
        'De timer kan weer worden bediend zodra het bord verbonden is.',
      timersOffline:
        'Timers kunnen weer worden bediend zodra het bord verbonden is.',
      videosOffline:
        'Video’s kunnen weer worden bediend zodra het bord verbonden is.',
      timerFailed: 'De timer kon niet worden gewijzigd.',
      videoFailed: 'De video kon niet worden bediend.',
    },
    you: 'Jij',
    reading: {
      locked: (described) => `${described}, vergrendeld`,
      noteWithDrawing: (color) =>
        `Plakbriefje (${color.toLowerCase()}) met tekening`,
      note: (color) => `Plakbriefje (${color.toLowerCase()})`,
      shape: (color, shape) => `${shape} (${color.toLowerCase()})`,
      text: 'Tekst',
      drawing: (color) => `Tekening (${color.toLowerCase()})`,
      arrow: 'Pijl',
      line: 'Lijn',
      icon: (color, icon) => `Pictogram ‘${icon}’ (${color.toLowerCase()})`,
      emoji: (emoji) => `Emoji ${emoji}`,
      image: 'Afbeelding',
      link: (site) => `Link naar ${site}`,
      video: (provider) => `${provider}-video`,
      timer: (color, mode) => `${mode} (${color.toLowerCase()})`,
      centre: 'Midden van de mindmap',
      inName: (mode) => mode.toLowerCase(),
      topic: 'Onderwerp',
      parking: (color) => `Parkeerplaats (${color.toLowerCase()})`,
      inbox: (color) => `Briefjesbus (${color.toLowerCase()})`,
      pad: (color) => `Notitieblok (${color.toLowerCase()})`,
      mood: (count, average, named) =>
        `Stemmingsmeter, ${named ? 'met namen' : 'anoniem'}, ${plural('nl', count, { one: '1 antwoord', other: '# antwoorden' })}${average === null ? '' : `, gemiddeld ${average} van 100`}`,
      ranking: (color, title, count, first) =>
        `Ranglijst (${color.toLowerCase()})${title === '' ? '' : ` ‘${title}’`}, ${plural('nl', count, { one: '1 item', other: '# items' })}${first === '' ? '' : `, bovenaan: ${first}`}`,
      poll: (question, count, leading, named, closed) =>
        `Peiling ‘${question}’, ${named ? 'met namen' : 'anoniem'}, ${plural('nl', count, { one: '1 stem', other: '# stemmen' })}${leading === null ? '' : `, voorop: ${leading}`}${closed ? ', gesloten' : ''}`,
      dotPool: (colors, named) =>
        `Stippenbak (${colors.toLowerCase()}), ${named ? 'met namen' : 'anoniem'}`,
      wheel: (count, pick) =>
        `Rad van fortuin, ${plural('nl', count, { one: '1 item', other: '# items' })}${pick === undefined ? '' : `, laatst gekozen: ${pick}`}`,
      dot: (color, name) =>
        `Stip (${color.toLowerCase()})${name === undefined ? '' : ` van ${name}`}`,
      room: (color, name) => `Ruimte (${color.toLowerCase()}) ‘${name}’`,
      anonymousArea: (color, name) =>
        `Anoniem gebied (${color.toLowerCase()}) ‘${name}’`,
      todo: (color, progress) =>
        `Takenlijst (${color.toLowerCase()})${progress === '' ? '' : `, ${progress} klaar`}`,
      level: (depth) => `niveau ${depth}`,
      children: (count) =>
        count === 0
          ? 'geen subonderwerpen'
          : plural('nl', count, {
              one: '1 subonderwerp',
              other: '# subonderwerpen',
            }),
      folded: (hidden) => `ingeklapt, ${hidden} verborgen`,
      quoted: (kind, text) => `${kind} ‘${text}’`,
      between: (kind, start, end) => `${kind} tussen ${start} en ${end}`,
      fromTo: (kind, start, end) =>
        [kind, start && `van ${start}`, end && `naar ${end}`]
          .filter(Boolean)
          .join(' '),
      nothingSelected: 'Niets geselecteerd',
      oneSelected: (described) => `${described}, geselecteerd`,
      manySelected: (count) => `${count} elementen geselecteerd`,
    },
    timer: {
      notStarted: 'niet gestart',
      setTo: (time) => `ingesteld op ${time}`,
      timesUp: 'de tijd is om',
      left: (time, paused) => `nog ${time}${paused ? ', gepauzeerd' : ''}`,
      counted: (time, paused) => `${time}${paused ? ', gepauzeerd' : ''}`,
    },
    ranking: {
      mine: 'Mijn',
      result: 'Resultaat',
      ownHint: 'Sleep om je eigen volgorde te maken',
      sortedCount: (count) =>
        count === 0
          ? 'Nog niemand heeft gesorteerd'
          : plural('nl', count, {
              one: '1 persoon heeft gesorteerd',
              other: '# personen hebben gesorteerd',
            }),
      sortedBy: (names) => `Gesorteerd door ${names}`,
      label: (title) => (title === '' ? 'Ranglijst' : `Ranglijst ${title}`),
      editing: (ranking) => `${ranking} bewerken`,
      titleField: 'Titel van de ranglijst',
      entry: (place) => `Plaats ${place}`,
      emptyEntry: 'Leeg item',
      moveHint: 'Sleep om te verplaatsen, of Alt + pijltjestoetsen',
      move: (entry) => `${entry === '' ? 'Item' : entry} verplaatsen`,
      frozen: 'Bevroren',
      settings: 'Instellingen van de ranglijst',
      own: 'Iedereen sorteert zelf',
      ownOn:
        'Iedereen sorteert een eigen volgorde; de ranglijst toont het resultaat.',
      ownOff: 'Iedereen sorteert één gedeelde lijst.',
      names: 'Namen tonen',
      namesOn: 'Het resultaat noemt wie heeft gesorteerd.',
      namesOff: 'Niemand ziet wie hoe heeft gesorteerd.',
      top: 'Uitgelichte plaatsen',
      fewer: 'Minder plaatsen uitlichten',
      more: 'Meer plaatsen uitlichten',
      freeze: 'Volgorde bevriezen',
      thaw: 'Volgorde ontdooien',
      showMine: 'Mijn volgorde tonen',
      showResult: 'Resultaat tonen',
      unrank: 'Mijn volgorde terugnemen',
      clear: 'Alle volgordes terugnemen',
      addEntry: 'Item toevoegen',
      full: (max) => `Een ranglijst bevat hoogstens ${max} items.`,
      moved: (entry, place) =>
        `${entry === '' ? 'Item' : entry} naar plaats ${place} verplaatst`,
      added: (entry) =>
        `${entry === '' ? 'Notitie' : entry} aan de ranglijst toegevoegd`,
      average: (average) => `gemiddelde plaats ${average}`,
    },
    todo: {
      progress: (done, total, hidden) =>
        total === 0
          ? ''
          : `${done} van ${total}` +
            (hidden > 0 ? ` · ${hidden} verborgen` : ''),
    },
    poll: {
      newQuestion: 'Vraag?',
      yes: 'Ja',
      no: 'Nee',
      votes: (count) =>
        plural('nl', count, { one: '1 stem', other: '# stemmen' }),
      result: (count, percent) =>
        `${plural('nl', count, { one: '1 stem', other: '# stemmen' })}, ${percent}`,
      closed: 'Gesloten',
      votedBy: (names) => `Gekozen door ${names}`,
      yourChoice: 'Jouw keuze',
      settings: 'Instellingen van de peiling',
      question: 'Vraag',
      answers: 'Antwoorden',
      answer: (n) => `Antwoord ${n}`,
      addAnswer: 'Antwoord toevoegen',
      removeAnswer: (n) => `Antwoord ${n} verwijderen`,
      multi: 'Meerdere antwoorden per persoon',
      names: 'Laten zien wie heeft gestemd',
      namesOn: 'Elk antwoord laat zien wie het koos.',
      namesOff: 'Niemand ziet wie wat heeft gestemd.',
      hide: 'Uitslag verbergen',
      hideOn:
        'Alleen het aantal stemmen is te zien tot je de uitslag laat zien.',
      hideOff: 'Iedereen ziet de uitslag terwijl er wordt gestemd.',
      close: 'Peiling sluiten',
      open: 'Peiling weer openen',
      restart: 'Opnieuw beginnen',
      yourVote: 'Jouw stem',
      closedHint: 'De peiling is gesloten: niemand kan stemmen.',
    },
    menu: {
      board: 'Bord',
      selection: 'Selectie',
      selectAll: 'Alles selecteren',
      selectSeveral: 'Meerdere selecteren',
      editLabel: 'Titel bewerken',
      unparkAll: 'Iedereen uitparkeren',
      duplicate: 'Dupliceren',
      toFront: 'Naar voren brengen',
      toBack: 'Naar achteren sturen',
      connect: 'Met pijlen verbinden',
      rotate: '90° draaien',
      straighten: 'Rechtzetten',
      tearOff: 'Briefje afscheuren',
      takeDot: 'Stip pakken',
      stack: 'Stapelen',
      takeTop: 'Bovenste briefje pakken',
      spreadRow: 'In een rij uitspreiden',
      spreadGrid: 'In een raster uitspreiden',
      group: 'Groeperen',
      ungroup: 'Groep opheffen',
      lock: 'Vergrendelen',
      unlock: 'Ontgrendelen',
      delete: 'Verwijderen',
      align: {
        left: 'Links uitlijnen',
        centerX: 'Horizontale middens uitlijnen',
        right: 'Rechts uitlijnen',
        top: 'Boven uitlijnen',
        centerY: 'Verticale middens uitlijnen',
        bottom: 'Onder uitlijnen',
      },
      distribute: {
        x: 'Horizontaal verdelen',
        y: 'Verticaal verdelen',
      },
    },
    bar: {
      colour: 'Kleur',
      shapeColour: 'Kleur van de vorm',
      timerColour: 'Kleur van de timer',
      iconColour: 'Kleur van het pictogram',
      comments: (count) =>
        count === 0 ? 'Opmerkingen' : `Opmerkingen (${count})`,
      editLink: 'Link bewerken',
      playTogether: 'Voor iedereen afspelen',
      dotPool: 'Instellingen van de stippenbak',
      dotColours: 'Kleuren van de stippen',
      dotColoursHint: 'Maximaal zes.',
      dotNames: 'Namen op de stippen tonen',
      dotNamesOn: 'Elke stip toont wie hem heeft gezet.',
      dotNamesOff: 'Niemand ziet wie welke stip heeft gezet.',
      moodSettings: 'Instellingen van de stemmingsmeter',
      moodMine: 'Jouw schuifje',
      moodNotYet: 'Nog niet geplaatst',
      moodOf: 'van 100',
      moodUnset: 'Mijn schuifje terugnemen',
      moodClear: 'Alle schuifjes terugnemen',
      moodNames: 'Namen bij de schuifjes tonen',
      moodNamesOn: 'Elk schuifje toont van wie het is.',
      moodNamesOff: 'Niemand ziet van wie welk schuifje is.',
      moodHint: 'Druk op de schaal om je schuifje te plaatsen',
      wheelSettings: 'Instellingen van het rad',
      wheelEntries: 'Items',
      wheelEntriesHint: 'Eén per regel, tot 100.',
      wheelPeople: 'Mensen op het bord toevoegen',
      wheelNotes: (count) =>
        plural('nl', count, {
          one: 'Het geselecteerde plakbriefje toevoegen',
          other: 'De # geselecteerde plakbriefjes toevoegen',
        }),
      wheelOnce: 'Elk maar één keer',
      wheelOnceOn: 'Wat gekozen is, valt af tot je opnieuw begint.',
      wheelOnceOff: 'Elk item kan opnieuw gekozen worden.',
      wheelSpin: 'Draaien',
      wheelReset: 'Opnieuw beginnen',
      wheelLeft: (left, all) => `${left} van ${all} over`,
      wheelTap: 'Druk op het midden om te draaien',
      wheelEmpty: 'Voeg items toe om te draaien',
      wheelAllPicked: 'Alles is gekozen',
      matrixSettings: 'Instellingen van de matrix',
      matrixTemplate: 'Sjabloon',
      matrixTemplateHint:
        'Stelt de assen, titels en kleuren in. De plakbriefjes blijven waar ze zijn.',
      matrixCounts: 'Aantal tonen',
      matrixCountsHint: 'Elk kwadrant toont hoeveel plakbriefjes erin liggen.',
      textSize: 'Tekstgrootte',
      showDone: 'Afgeronde tonen',
      hideDone: 'Afgeronde verbergen',
      defaultSize: 'Standaardgrootte',
      spreadOut: 'Uitspreiden',
      react: 'Reageren',
      reactions: 'Reacties',
      moreEmoji: 'Meer emoji…',
      reactWith: 'Reageren met een emoji',
      editText: 'Tekst bewerken',
      mark: 'Markering',
      marks: 'Markeringen',
      moreMarks: 'Meer emoji en iconen…',
      removeMark: 'Markering weghalen',
      markWith: 'Markeren met een emoji of icoon',
      markNames: {
        plus: 'Plus',
        minus: 'Min',
        thumbsUp: 'Duim omhoog',
        thumbsDown: 'Duim omlaag',
        check: 'Vinkje',
        cross: 'Kruis',
        question: 'Vraagteken',
        star: 'Ster',
        warning: 'Waarschuwing',
        idea: 'Idee',
      },
    },
    island: {
      boardMenu: ', bordmenu',
      background: 'Achtergrond',
      grid: 'Raster',
      plain: 'Leeg',
      timer: 'Timer',
      exportImage: 'Exporteren als afbeelding',
      exportPdf: 'Exporteren als pdf…',
      resultsPdf: 'Resultatendocument (pdf)…',
      exportFile: 'Exporteren als Boardcraft-bestand',
      snapping: 'Uitlijnhulp',
      snapGrid: 'Aan raster vastklikken',
      noGrid: 'Dit bord toont geen raster.',
      snapElements: 'Aan elementen vastklikken',
      snapsBoth: 'Klikt vast aan het raster en aan elementen',
      snapsGrid: 'Klikt alleen vast aan het raster',
      snapsElements: 'Klikt alleen vast aan elementen',
      snapsOff: 'Uit',
    },
    history: {
      of: (name) => `Geschiedenis van ${name}`,
      back: 'Terug naar het bord',
      loading: 'Geschiedenis laden…',
      empty:
        'Dit bord heeft nog geen geschiedenis. Die begint bij de volgende wijziging.',
      gap: 'Terwijl de geschiedenis uit stond',
      guest: 'Een gast of een verwijderd account',
      somebody: 'Iemand',
      title: 'Tijdmachine',
      stepBack: 'Stap terug',
      stepForward: 'Stap vooruit',
      pause: 'Pauze',
      play: 'Afspelen',
      step: 'Stap',
      stepOf: (position, total) => `Stap ${position} van ${total}`,
      start: 'Begin',
      speed: 'Snelheid',
      restore: 'Deze stand herstellen',
      restoreTitle: 'Deze stand herstellen?',
      restoreExplained:
        'Het bord ziet er dan voor iedereen uit zoals bij deze stap.',
    },
    editor: {
      label: 'Titel',
      columnName: 'Naam van de kolom',
      rowName: 'Naam van de rij',
      quadrantTitle: 'Titel van het kwadrant',
      axisName: 'Naam van de as',
      list: (title) => (title === '' ? 'Takenlijst' : `Takenlijst ${title}`),
      editing: (list) => `${list} bewerken`,
      emptyEntry: 'Leeg item',
      listTitle: 'Titel van de lijst',
      title: 'Titel',
      move: (entry) => `${entry === '' ? 'Item' : entry} verplaatsen`,
      dragHint: 'Sleep om te verplaatsen, of Alt + pijltjestoetsen',
      entry: (n) => `Item ${n}`,
    },
    inbox: {
      underAMinute: 'nog minder dan een minuut',
      left: (hours, minutes) =>
        hours === 0
          ? `nog ${minutes} min`
          : minutes === 0
            ? `nog ${hours} u`
            : `nog ${hours} u ${minutes} min`,
      minutes: (n) => `${n} min`,
      hours: (n) => `${n} u`,
      day: '1 dag',
      fallbackName: 'briefjesbus',
      closed: 'Gesloten voor gasten',
      scan: (left) => `Scan om een briefje te sturen · ${left}`,
      howLong: 'Hoe lang',
      openFor: (name, duration) => `${name} ${duration} openen voor gasten`,
      open: 'Openen voor gasten',
      copyLink: 'Link kopiëren',
      qr: (name) => `QR-code om briefjes naar ${name} te sturen`,
      qrClosed: 'Gesloten',
      close: (name) => `${name} sluiten`,
    },
    commentsPanel: {
      title: 'Opmerkingen',
      close: 'Opmerkingen sluiten',
      none: 'Nog geen opmerkingen.',
      deleteBy: (name) => `Opmerking van ${name} verwijderen`,
      delete: 'Opmerking verwijderen',
      write: 'Opmerking schrijven',
      placeholder: 'Schrijf een opmerking…',
      send: 'Plaatsen',
    },
    parking: {
      lot: 'parkeerplaats',
      parkedIn: (lot) => `Geparkeerd in ${lot}`,
      nobody: 'Nog niemand geparkeerd',
      count: (done, total) => `${done} van ${total} klaar`,
      parkMe: 'Parkeer mij',
      unparkMe: 'Parkeer mij uit',
      youUnpark: 'Jij, geparkeerd: uitparkeren',
      away: '(weg)',
    },
    timerUi: {
      board: 'Bordtimer',
      paused: 'Gepauzeerd',
      startedBy: (name) => `Gestart door ${name}`,
      startedByPrefix: 'Gestart door ',
      resume: 'Hervatten',
      stop: 'Stoppen',
      endSound: 'Eindgeluid',
      dialogDescription: 'Een aftelling die iedereen op dit bord ziet.',
      presets: 'Voorinstellingen',
      ownTime: 'Eigen tijd',
      minutes: 'Minuten',
      seconds: 'Seconden',
      start: 'Starten',
      range: 'Kies een tijd van 5 seconden tot 3 uur.',
      settings: 'Timerinstellingen',
      labelExample: 'Groep A',
      mode: 'Modus',
      time: 'Tijd',
      resets: 'Een nieuwe modus of tijd zet de timer terug.',
      sound: 'Geluid van de timer',
      fallbackName: 'timer',
      reset: 'Terugzetten',
      addMinute: '+1 min',
      command: (action, label) => `${action}: ${label}`,
    },
    people: {
      reconnecting: 'Opnieuw verbinden…',
      list: 'Mensen op dit bord',
      you: (name) => `${name} (jij)`,
      follow: (name) => `${name} volgen`,
      stopFollowing: (name) => `${name} niet meer volgen`,
      following: (name) => `Je volgt ${name}`,
      share: 'Delen',
    },
    video: {
      name: (title, provider) =>
        title === '' ? `${provider}-video` : `${title} (${provider})`,
      play: (name) => `${name} afspelen`,
      playTogether: (name) => `${name} voor iedereen afspelen`,
      pauseTogether: (name) => `${name} voor iedereen pauzeren`,
      close: (name) => `${name} sluiten`,
      together: (name) => `${name}, voor iedereen afgespeeld`,
      position: (name) => `Positie in ${name}`,
      soundOn: 'Geluid aanzetten',
      unmute: (name) => `Geluid van ${name} aanzetten`,
      mute: (name) => `${name} dempen`,
      onlyProviders:
        'Alleen video’s van YouTube en Vimeo kunnen worden getoond.',
      dialogDescription:
        'Plak een link naar een video op YouTube of Vimeo. Er wordt daar pas iets geladen als iemand hem afspeelt.',
      link: 'Link',
      add: 'Video toevoegen',
      fileSource: 'videobestand',
      dialogDescriptionWithFiles:
        'Plak een link naar een video op YouTube of Vimeo, of upload je eigen MP4- of WebM-bestand.',
      orFile: 'Of upload een videobestand',
      chooseFile: 'Videobestand',
      fileHint: (megabytes: number) =>
        `MP4 of WebM, hoogstens ${megabytes} MB. Een still uit de video wordt de voorbeeldafbeelding.`,
      upload: 'Video uploaden',
      uploading: (percent: number) => `Uploaden … ${percent} %`,
      uploadProgress: 'Voortgang van het uploaden',
      tooLarge: (megabytes: number) =>
        `De video is groter dan ${megabytes} MB.`,
      notPlayable:
        'Deze browser kan het bestand niet afspelen. Alleen MP4- en WebM-video’s worden aangenomen.',
      cannotPlayHere: 'Deze video kan hier niet worden afgespeeld.',
      dropHint: 'Laat een videobestand los om het te uploaden',
    },
    link: {
      open: (name) => `${name} openen in een nieuw tabblad`,
      openShort: 'Link openen',
      onlyWeb:
        'Alleen webadressen die met http:// of https:// beginnen, kunnen worden toegevoegd.',
      dialogDescription:
        'Plak het adres van een webpagina. Boardcraft leest één keer de titel, de beschrijving en de voorbeeldafbeelding; je browser laadt de pagina niet.',
      address: 'Adres',
      add: 'Link toevoegen',
      editTitle: 'Link bewerken',
      reading: 'Pagina wordt gelezen …',
    },
    pdf: {
      title: 'Exporteren als pdf',
      paper: 'Papier',
      papers: {
        fit: 'Het hele bord op één pagina',
        a4: 'A4',
        a3: 'A3',
        letter: 'Letter',
      },
      orientation: 'Afdrukstand',
      landscape: 'Liggend',
      portrait: 'Staand',
      split:
        'Het bord wordt op zijn eigen grootte afgedrukt en over zoveel pagina’s verdeeld als nodig, hoogstens 64.',
      print: 'Afdrukvenster openen',
      failed: 'De pdf kon niet worden gemaakt.',
    },
    picker: {
      emoji: 'Emoji',
      searchEmoji: 'Emoji zoeken',
      loadingEmoji: 'Emoji laden…',
      emojiFailed: 'De emoji konden niet worden geladen.',
      noEmoji: 'Geen emoji gevonden',
      allEmoji: 'Alle emoji',
      icons: 'Pictogrammen',
      searchIcons: 'Pictogrammen zoeken',
      loadingIcons: 'Pictogrammen laden…',
      iconsFailed: 'De pictogrammen konden niet worden geladen.',
      noIcon: 'Geen pictogram gevonden',
      allIcons: 'Alle pictogrammen',
      results: 'Resultaten',
      recent: 'Recent',
      reactHint: 'Kies een emoji om mee te reageren.',
      markHint: 'Kies een emoji of een icoon voor het onderwerp.',
      emojiHint: 'Kies een emoji en klik dan op het bord.',
      iconHint: 'Kies een pictogram en klik dan op het bord.',
      place: (emoji) => `Klik op het bord om ${emoji} te plaatsen.`,
      placeQuoted: (icon) => `Klik op het bord om ‘${icon}’ te plaatsen.`,
      kind: 'Soort',
      category: 'Categorie',
      allCategories: 'Alle categorieën',
      opacity: 'Dekking',
      noFill: 'Geen vulling',
      head: (end) =>
        end === 'start' ? 'Punt aan het begin' : 'Punt aan het eind',
      none: 'Geen',
      style: 'Stijl',
      width: 'Dikte',
      form: 'Vorm',
      skinTone: 'Huidskleur',
      skinTones: {
        0: 'Geen huidskleur',
        1: 'Lichte huidskleur',
        2: 'Middellichte huidskleur',
        3: 'Middelkleurige huidskleur',
        4: 'Middeldonkere huidskleur',
        5: 'Donkere huidskleur',
      },
    },
    tableControls: {
      'add-column': 'Kolom toevoegen',
      'add-row': 'Rij toevoegen',
      'remove-column': 'Deze kolom verwijderen',
      'remove-row': 'Deze rij verwijderen',
    },
    mindmap: {
      addChild: 'Subonderwerp toevoegen (Tab)',
      addBelow: 'Onderwerp eronder toevoegen (Enter)',
    },
    minimap: {
      name: 'Minikaart',
      description:
        'Een overzicht van het hele bord. Als je erop drukt, gaat de weergave daarheen.',
    },
    words: {
      content: 'Inhoud van het bord',
      empty: 'Er staat nog niets op dit bord.',
    },
    canvas: {
      description:
        'Het bord. Elementen worden met een aanwijzer gemaakt, verplaatst en van grootte veranderd. Tab en Shift+Tab gaan in leesvolgorde van element naar element, en Spatie voegt het element aan de selectie toe of haalt het eruit. Control of Command met A selecteert alles wat niet vergrendeld is. De pijltjestoetsen verplaatsen de selectie, Enter bewerkt de tekst, Delete verwijdert haar, Control of Command met Shift en L vergrendelt of ontgrendelt haar, en Shift+F10 of de contextmenutoets opent het menu, dat haar dupliceert, schikt, uitlijnt en verdeelt. Met meerdere elementen geselecteerd verbindt het menu ze met pijlen in de volgorde waarin ze geselecteerd zijn, en Alt+Shift met een pijltjestoets voegt een verbonden kopie toe naast het ene geselecteerde element. Een dubbele punt, gevolgd door de naam van een emoji, en Enter plaatsen die emoji. Hierna volgt een lijst van alles op het bord.',
    },
    screen: {
      loading: 'Bord laden…',
      dismiss: 'Sluiten',
      imageFailed: 'De afbeelding kon niet worden gemaakt.',
      notFound: 'Bord niet gevonden',
      notFoundExplained: 'Dit bord bestaat niet, of je bent er geen lid van.',
    },
    toolbar: {
      twoRows: 'Twee rijen',
      twoColumns: 'Twee kolommen',
      noRoomForOneRow:
        'Eén rij past niet in het venster, dus de werkbalk blijft in twee rijen',
      noRoomForOneColumn:
        'Eén kolom past niet in het venster, dus de werkbalk blijft in twee kolommen',
      tools: 'Gereedschap',
      move: 'Werkbalk verplaatsen',
      moveHint:
        'Sleep hem waar je wilt, dubbelklik om terug te zetten; pijltjestoetsen zetten hem aan een rand',
      more: 'Meer gereedschap',
      customize: 'Werkbalk aanpassen…',
      noteColour: 'Kleur van het plakbriefje',
      penColour: 'Kleur van de pen',
      penWidth: 'Dikte van de pen',
      stylusOnly: 'Alleen de stylus tekent',
    },
    zoom: {
      island: 'Geschiedenis en zoom',
      undo: 'Ongedaan maken',
      redo: 'Opnieuw',
      out: 'Uitzoomen',
      in: 'Inzoomen',
      reset: 'Terug naar 100 %',
      level: (percent) => `Zoom ${percent} %, terug naar 100 %`,
    },
    customizer: {
      title: 'Werkbalk aanpassen',
      description:
        'Kies welk gereedschap in de werkbalk staat en in welke volgorde. De rest blijft in het menu ‘Meer gereedschap’ en houdt zijn toetsen. Je keuze wordt bij je account opgeslagen.',
      buttons: 'Knoppen van de werkbalk',
      reset: 'Standaard herstellen',
      saveFailed: 'De werkbalk kon niet worden opgeslagen.',
      resetFailed: 'De werkbalk kon niet worden hersteld.',
      isReset: 'De werkbalk is weer standaard.',
      shown: (name) => `${name} staat in de werkbalk.`,
      hidden: (name) => `${name} staat in het menu ‘Meer gereedschap’.`,
      show: (name) => `${name} in de werkbalk tonen`,
      up: (name) => `${name} omhoog verplaatsen`,
      down: (name) => `${name} omlaag verplaatsen`,
    },
  },
  guest: {
    closed: 'Deze bus is gesloten',
    closedHint:
      'Vraag de mensen bij het bord om hem weer te openen en scan de nieuwe code.',
    offline: 'Geen verbinding',
    offlineHint:
      'Controleer de verbinding van je telefoon en laad de pagina opnieuw.',
    sendingAs: (name) =>
      name === '' ? 'Je stuurt zonder naam.' : `Je stuurt als ${name}.`,
    change: 'Wijzigen',
    note: 'Jouw briefje',
    placeholder: 'Schrijf een briefje…',
    sending: 'Versturen…',
    send: 'Versturen',
    sent: (count) =>
      count === 0
        ? ''
        : plural('nl', count, {
            one: '1 briefje verstuurd',
            other: '# briefjes verstuurd',
          }),
    done: 'Klaar',
    name: 'Je naam, op je briefjes getoond (optioneel)',
    continue: 'Verder',
    skip: 'Overslaan',
    problems: {
      failed: 'Het briefje kon niet worden verstuurd. Probeer het opnieuw.',
      closed: 'Deze bus is gesloten. Je briefje is niet verstuurd.',
      tooFast: (seconds) =>
        `Niet zo snel: wacht ${seconds} seconden en verstuur het opnieuw.`,
      inboxFull: 'Deze bus neemt geen briefjes meer aan.',
      boardFull: 'Het bord is vol en neemt geen briefjes meer aan.',
      unreachable:
        'Geen verbinding. Je briefje is er nog; verstuur het opnieuw.',
    },
  },
  timer: {
    units: {
      hours: (n) => plural('nl', n, { one: '1 uur', other: '# uur' }),
      minutes: (n) => plural('nl', n, { one: '1 minuut', other: '# minuten' }),
      seconds: (n) =>
        plural('nl', n, { one: '1 seconde', other: '# seconden' }),
    },
  },
  highlight: {
    menu: 'Aan iedereen laten zien',
    sent: 'Aan iedereen op het bord laten zien',
    title: (name) => `${name} wil je iets laten zien`,
    count: (count) =>
      plural('nl', count, { one: '1 element', other: '# elementen' }),
    jump: 'Ernaartoe',
    dismiss: 'Sluiten',
    you: 'Jij',
  },
  bring: {
    actions: (name) => `Acties voor ${name}`,
    one: (name) => `${name} naar mij halen`,
    everyone: 'Iedereen naar mij halen',
    broughtOne: (name) => `${name} naar jouw weergave gehaald.`,
    broughtMany: (count) =>
      plural('nl', count, {
        one: '1 persoon naar jouw weergave gehaald.',
        other: '# personen naar jouw weergave gehaald.',
      }),
    title: (name) => `${name} heeft je naar zijn of haar weergave gehaald`,
    hint: 'Je volgt die weergave tot je zelf beweegt.',
    back: 'Terug',
    ok: 'OK',
  },
  assistant: {
    today: 'Vandaag',
    yesterday: 'Gisteren',
    button: 'AI-assistent',
    close: 'Assistent sluiten',
    title: 'AI-assistent',
    clear: 'Nieuw gesprek',
    name: 'Assistent',
    you: 'Jij',
    log: 'Gesprek met de assistent',
    write: 'Beschrijf wat je wilt',
    placeholder: 'Beschrijf wat je op het bord wilt…',
    send: 'Versturen',
    stop: 'Stoppen',
    working: 'Bezig…',
    stopped: 'Gestopt.',
    undoHint: 'Ongedaan maken draait een hele vraag terug.',
    setUp:
      'De assistent heeft een API-sleutel nodig. Sla er een op voor dit bord in de instellingen.',
    setUpAction: 'Bordinstellingen openen',
    gone: 'De assistent is op dit bord niet meer beschikbaar.',
    privacy: (provider) =>
      `Je vragen, de afbeeldingen die je toevoegt en de inhoud van dit bord, met de chat, de opmerkingen en de namen van de mensen erop, worden naar ${provider} gestuurd en daar beantwoord.`,
    privacyOwn: (address) =>
      `Je vragen, de afbeeldingen die je toevoegt en de inhoud van dit bord, met de chat, de opmerkingen en de namen van de mensen erop, worden naar de AI-server op ${address} gestuurd.`,
    privacyKept:
      'Je gesprek wordt 30 dagen voor je bewaard. Alleen jij kunt het zien; je kunt het op elk moment wissen.',
    speak: 'Je verzoek inspreken',
    stopSpeaking: 'Opname beëindigen',
    cancelSpeaking: 'Opname weggooien',
    recording: (time) => `Opname ${time}`,
    transcribing: 'Bezig met uitschrijven wat je zei…',
    nothingHeard:
      'Er is niets verstaan. Probeer het opnieuw, dichter bij de microfoon.',
    noMicrophone:
      'De browser laat Boardcraft de microfoon niet gebruiken. Sta het voor deze pagina toe in de instellingen van de browser.',
    sendRightAway: 'Meteen versturen',
    privacyVoice:
      'Wat je zegt gaat als opname naar de aanbieder die het uitschrijft. De opname wordt nergens op deze server bewaard.',
    clearQuestion: 'Dit gesprek definitief verwijderen?',
    clearYes: 'Verwijderen',
    confirmExpired:
      'Deze vraag is verlopen. Vraag het opnieuw als je nog steeds wilt verwijderen.',
    showOnBoard: 'Op het bord tonen',
    buttonBack: 'Terug naar het antwoord van de assistent',
    starters: {
      greeting: 'Hoi! Wat gaan we op dit bord doen?',
      greetingReadOnly:
        'Vraag iets over dit bord, bijvoorbeeld ‘Vat de plakbriefjes samen’. Je kunt hier alleen lezen, dus de assistent verandert niets.',
      show: 'Suggesties tonen',
      hide: 'Terug naar het gesprek',
      items: {
        abilities: {
          title: 'Wat kun je?',
          line: 'Een overzicht met voorbeelden',
          ask: 'Wat kun je?',
        },
        retro: {
          title: 'Retrospectief maken',
          line: 'Drie kolommen met koppen',
          ask: 'Maak een retrospectief met de kolommen ‘Ging goed’, ‘Kan beter’ en ‘Acties’.',
        },
        brainstorm: {
          title: 'Ideeën bedenken',
          line: 'Plakbriefjes over jouw onderwerp',
          ask: 'Bedenk tien ideeën als plakbriefjes over het onderwerp: ',
        },
        mindMap: {
          title: 'Mindmap maken',
          line: 'Onderwerpen en takken over een thema',
          ask: 'Maak een mindmap over: ',
        },
        tidy: {
          title: 'Bord opruimen',
          line: 'Ordenen wat bij elkaar hoort',
          ask: 'Ruim het bord op en groepeer wat bij elkaar hoort.',
        },
        summaryNote: {
          title: 'Samenvatten op een plakbriefje',
          line: 'De resultaten in een paar punten',
          ask: 'Vat de inhoud van dit bord in een paar punten samen op een plakbriefje ernaast.',
        },
        selectionSort: {
          title: 'Selectie sorteren',
          line: 'Geselecteerde briefjes per onderwerp groeperen',
          ask: 'Sorteer de geselecteerde plakbriefjes per onderwerp.',
        },
        selectionMindMap: {
          title: 'Mindmap van de selectie',
          line: 'De geselecteerde briefjes als onderwerpen',
          ask: 'Maak een mindmap van de geselecteerde plakbriefjes.',
        },
      },
    },
    abilities: {
      title: 'Wat de assistent kan',
      intro:
        'Tik op een voorbeeld om het in het veld te zetten en aan te passen.',
      back: 'Terug',
      parts: {
        create: {
          title: 'Maken',
          text: 'Plakbriefjes, vormen, teksten, tabellen, mindmaps, kaders en hele sjablonen.',
          example: 'Maak een retro met drie kolommen.',
        },
        format: {
          title: 'Wijzigen en opmaken',
          text: 'Kleuren, maten, tekst, lagen, vergrendelingen en kopieën van elementen.',
          example: 'Maak alle briefjes over kosten rood.',
        },
        tidy: {
          title: 'Opruimen',
          text: 'Elementen in rijen en rasters zetten, of een heel bord sorteren op onderwerp of kleur.',
          example: 'Ruim het bord op per kleur.',
        },
        summarise: {
          title: 'Samenvatten',
          text: 'Resultaten, open punten, thema’s, stemmen en volgende stappen, hier of op het bord.',
          example: 'Vat de resultaten samen op een plakbriefje.',
        },
        questions: {
          title: 'Vragen beantwoorden',
          text: 'Over alles op het bord, met links naar de bedoelde elementen.',
          example: 'Welke ideeën kregen de meeste stippen?',
        },
        draw: {
          title: 'Tekenen',
          text: 'Lijntekeningen met de pen: schetsen, krabbels en markeringen met de hand.',
          example: 'Teken een leeuw.',
        },
        workshop: {
          title: 'Workshops leiden',
          text: 'Timers, stemmen met stippen, breakoutruimtes en stemmingsmeters.',
          example: 'Start een timer van vijf minuten.',
        },
      },
    },
    suggestions: 'Suggesties',
    suggest: {
      summary: {
        label: 'Resultaten samenvatten',
        ask: 'Vat de resultaten van dit bord samen.',
      },
      open: {
        label: 'Wat staat nog open?',
        ask: 'Wat staat er op dit bord nog open?',
      },
      selection: {
        label: 'Selectie samenvatten',
        ask: 'Vat de geselecteerde elementen samen.',
      },
      themes: { label: 'Thema’s vinden', ask: 'Vind de thema’s op dit bord.' },
      votes: {
        label: 'Wat zeggen de stemmen?',
        ask: 'Wat zeggen de stemmen op dit bord?',
      },
      next_steps: {
        label: 'Volgende stappen afleiden',
        ask: 'Leid volgende stappen af uit dit bord.',
      },
      document: {
        label: 'Resultatendocument (pdf)',
        ask: 'Schrijf een resultatendocument van dit bord.',
      },
    },
    results: {
      save: 'Opslaan als pdf',
      withBoard: 'Met een afbeelding van het bord',
      boardHeading: 'Het bord',
      meta: (board: string, date: string) => `${board} · ${date}`,
      fallbackTitle: (board: string) => `Resultaten van ${board}`,
      failed: 'De pdf kon niet worden gemaakt. Probeer het opnieuw.',
    },
    follow: {
      next_steps: {
        label: 'Als takenlijst aanmaken',
        ask: 'Maak van deze volgende stappen een takenlijst.',
      },
      themes: {
        label: 'Notities op thema sorteren',
        ask: 'Sorteer de notities op deze thema’s.',
      },
      votes: {
        label: 'Winnaars markeren',
        ask: 'Markeer de winnaars op het bord.',
      },
    },
    copy: 'Kopiëren',
    copiedAnswer: 'Antwoord gekopieerd',
    putOnBoard: 'Op het bord zetten',
    putDone: 'Het antwoord staat op het bord.',
    putCut:
      'Het antwoord staat op het bord, ingekort tot de lengte die een tekst kan hebben.',
    grantRead: (name, where) =>
      `Mag de assistent ‘${name}’ lezen? De inhoud wordt naar ${where} gestuurd.`,
    grantWrite: (name, where) =>
      `Mag de assistent ‘${name}’ lezen en er kopieën aan toevoegen? De inhoud wordt naar ${where} gestuurd.`,
    grantAllow: 'Toestaan',
    grantNotNow: 'Nu niet',
    grantDeclined: (name) => `‘${name}’ is met rust gelaten.`,
    grantExpired: (name) =>
      `De vraag over ‘${name}’ is verlopen. Vraag het opnieuw.`,
    openBoard: (name) => `Bord ‘${name}’ openen`,
    otherBoardNote:
      'Ongedaan maken hier haalt kopieën op een ander bord niet weg.',
    privacyBoards:
      'De namen van je andere borden worden meegestuurd, hun inhoud pas nadat je het voor een bord toestaat.',
    privacyOk: 'Begrepen',
    attach: 'Afbeeldingen toevoegen',
    removePicture: (number) => `Afbeelding ${number} verwijderen`,
    pictureAlt: (number) => `Afbeelding ${number}`,
    tooManyPictures: 'Hoogstens vier afbeeldingen per vraag.',
    pictureUnreadable:
      'Deze afbeelding kan niet worden gelezen. Probeer PNG of JPEG.',
    pictures: (count) =>
      plural('nl', count, {
        one: '# afbeelding',
        other: '# afbeeldingen',
      }),
    steps: {
      timerStarted: (time) =>
        time === '' ? 'Timer gestart' : `Timer gestart: ${time}`,
      timerPaused: 'Timer gepauzeerd',
      timerResumed: 'Timer loopt weer',
      timerLonger: 'Timer: een minuut erbij',
      timerStopped: 'Timer gestopt',
      timerReset: 'Timer teruggezet',
      breakoutAssigned: 'Persoon aan een ruimte toegewezen',
      breakoutStarted: (minutes) =>
        minutes === 0
          ? 'Break-out gestart'
          : `Break-out gestart: ${minutes} min`,
      breakoutEnded: 'Break-out beëindigd, iedereen teruggehaald',
      inboxOpened: 'Inbox geopend',
      inboxClosed: 'Inbox gesloten',
      wheelSpun: 'Rad van fortuin gedraaid',
      wheelReset: 'Rad van fortuin opnieuw begonnen',
      highlighted: (count) =>
        plural('nl', count, {
          one: '# element voor iedereen uitgelicht',
          other: '# elementen voor iedereen uitgelicht',
        }),
      chatSent: 'Chatbericht verzonden',
      commented: 'Opmerking toegevoegd',
      breakoutShuffled: (count) =>
        plural('nl', count, {
          one: '# persoon over de ruimtes verdeeld',
          other: '# personen over de ruimtes verdeeld',
        }),
      dotsPlaced: (count) =>
        plural('nl', count, {
          one: '# stip geplaatst',
          other: '# stippen geplaatst',
        }),
      peopleBrought: (count) =>
        plural('nl', count, {
          one: '# persoon naar je toe gehaald',
          other: '# personen naar je toe gehaald',
        }),
      broughtToFront: (count) =>
        plural('nl', count, {
          one: '# element naar voren gehaald',
          other: '# elementen naar voren gehaald',
        }),
      copiedHere: (count) =>
        plural('nl', count, {
          one: '1 element van een ander bord hierheen gekopieerd',
          other: '# elementen van een ander bord hierheen gekopieerd',
        }),
      copiedThere: (count) =>
        plural('nl', count, {
          one: '1 element naar een ander bord gekopieerd',
          other: '# elementen naar een ander bord gekopieerd',
        }),
      boardCreated: 'Bord aangemaakt',
      sentToBack: (count) =>
        plural('nl', count, {
          one: '# element naar achteren gestuurd',
          other: '# elementen naar achteren gestuurd',
        }),
      copied: (count) =>
        plural('nl', count, {
          one: '# element gekopieerd',
          other: '# elementen gekopieerd',
        }),
      mindMap: (count) =>
        plural('nl', count, {
          one: 'Mindmap met # onderwerp gebouwd',
          other: 'Mindmap met # onderwerpen gebouwd',
        }),
      topics: (count) =>
        plural('nl', count, {
          one: '# onderwerp toegevoegd',
          other: '# onderwerpen toegevoegd',
        }),
      sorted: (count) =>
        plural('nl', count, {
          one: '# plakbriefje in de tabel gesorteerd',
          other: '# plakbriefjes in de tabel gesorteerd',
        }),
      table: 'Tabel gemaakt',
      tableChanged: 'Tabel gewijzigd',
      timeline: 'Tijdlijn gemaakt',
      timelineChanged: 'Tijdlijn gewijzigd',
      onTimeline: (count) =>
        plural('nl', count, {
          one: '# plakbriefje op de tijdlijn gezet',
          other: '# plakbriefjes op de tijdlijn gezet',
        }),
      sortedIntoMatrix: (count) =>
        plural('nl', count, {
          one: '# plakbriefje in de matrix gesorteerd',
          other: '# plakbriefjes in de matrix gesorteerd',
        }),
      drawingMoved: 'Tekening verplaatst',
      looked: 'Bord bekeken',
      drawingLabelled: (count) =>
        plural('nl', count, {
          one: '# label aan de tekening toegevoegd',
          other: '# labels aan de tekening toegevoegd',
        }),
      drew: (count) =>
        plural('nl', count, {
          one: '# streep met de pen getekend',
          other: '# strepen met de pen getekend',
        }),
      todo: 'Takenlijst gewijzigd',
      locked: (count) =>
        plural('nl', count, {
          one: '# element vergrendeld',
          other: '# elementen vergrendeld',
        }),
      unlocked: (count) =>
        plural('nl', count, {
          one: '# element ontgrendeld',
          other: '# elementen ontgrendeld',
        }),
      read: 'Bord bekeken',
      search: 'Bord doorzocht',
      created: (count) =>
        plural('nl', count, {
          one: '# element gemaakt',
          other: '# elementen gemaakt',
        }),
      changed: (count) =>
        plural('nl', count, {
          one: '# element gewijzigd',
          other: '# elementen gewijzigd',
        }),
      deleted: (count) =>
        plural('nl', count, {
          one: '# element verwijderd',
          other: '# elementen verwijderd',
        }),
      grouped: (count) =>
        plural('nl', count, {
          one: '# element gegroepeerd',
          other: '# elementen gegroepeerd',
        }),
      ungrouped: 'Groepering opgeheven',
      arranged: (count) =>
        plural('nl', count, {
          one: '# element geordend',
          other: '# elementen geordend',
        }),
      tidied: (count) =>
        plural('nl', count, {
          one: '# element opgeruimd',
          other: '# elementen opgeruimd',
        }),
      other: 'Aan het bord gewerkt',
      failed: 'Een stap is niet gelukt',
    },
    confirm: (count) =>
      plural('nl', count, {
        one: 'De assistent wil # element verwijderen. Verwijderen?',
        other: 'De assistent wil # elementen verwijderen. Verwijderen?',
      }),
    confirmDelete: 'Verwijderen',
    confirmKeep: 'Houden',
    question: {
      recommended: 'Aanbevolen',
      own: 'Je eigen antwoord',
      send: 'Versturen',
      choose: 'Mijn keuze versturen',
      answered: (answer) => `Jouw antwoord: ${answer}`,
      skipped: 'Overgeslagen: je vroeg iets anders.',
    },
    deleted: (count) =>
      plural('nl', count, {
        one: '# element is verwijderd.',
        other: '# elementen zijn verwijderd.',
      }),
    kept: 'Er is niets verwijderd.',
    key: {
      provider: 'Aanbieder',
      providers: {
        anthropic: 'Anthropic (Claude)',
        gemini: 'Google Gemini',
        openai: 'OpenAI',
        mistral: 'Mistral',
        openrouter: 'OpenRouter',
        custom: 'Eigen server (OpenAI-compatibel)',
      },
      address: 'Adres van de server',
      addressHint:
        'Waar de server de OpenAI-API aanbiedt, bijvoorbeeld Ollama. De inhoud van borden blijft dan op je eigen systemen.',
      key: 'API-sleutel',
      keyHint:
        'Wordt versleuteld opgeslagen en nooit meer getoond. Vragen worden op deze sleutel afgerekend.',
      keyOptional: 'Alleen als je server erom vraagt.',
      model: 'Model',
      noModels: 'De server noemt geen modellen. Typ de naam van het model.',
      check: 'Sleutel controleren',
      store: 'Sleutel opslaan',
      replace: 'Sleutel vervangen',
      remove: 'Sleutel verwijderen',
      stored: (provider, lastFour) =>
        lastFour === ''
          ? `Er is een sleutel voor ${provider} opgeslagen.`
          : `Er is een sleutel voor ${provider} opgeslagen. Hij eindigt op ${lastFour}.`,
      noEncryption:
        'Deze server kan nog geen API-sleutels opslaan. De beheerder moet eerst BOARDCRAFT_ENCRYPTION_KEY instellen.',
    },
    settings: {
      title: 'AI-assistent',
      explained:
        'Wie op dit bord is, beschrijft wat die wil, en de assistent leest en verandert het bord daarvoor. Hij krijgt nooit meer rechten dan degene die vraagt.',
      enabled: 'Assistent op dit bord',
      on: 'De assistent staat aan voor dit bord.',
      off: 'De assistent staat uit voor dit bord.',
      usesServerKey:
        'Dit bord gebruikt de API-sleutel van de server. Met een eigen sleutel krijgt het bord eigen limieten.',
      noKey:
        'Er is nog geen API-sleutel opgeslagen, dus de assistent kan niet worden gebruikt.',
      ownKey: 'Dit bord gebruikt een eigen API-sleutel.',
      boardKeysOff:
        'De beheerder van deze server laat borden geen eigen sleutels opslaan.',
      personLimit: 'Vragen per persoon per dag',
      boardLimit: 'Vragen op dit bord per dag',
      limitHint:
        'Beide limieten beschermen de kosten van je sleutel. Met 0 kan niemand iets vragen.',
      usedToday: (count) =>
        plural('nl', count, {
          one: '# vraag vandaag op dit bord.',
          other: '# vragen vandaag op dit bord.',
        }),
    },
    admin: {
      title: 'AI-assistent op borden',
      description:
        'Een paneel op elk bord waarin mensen beschrijven wat ze willen. Het heeft een API-sleutel van een AI-aanbieder nodig: één voor de hele server of één per bord.',
      enabled: 'Assistent aanbieden',
      enabledHint: 'Uitgeschakeld toont geen enkel bord de assistent.',
      boardKeys: 'Borden mogen een eigen sleutel opslaan',
      boardKeysHint:
        'Eigenaren slaan een sleutel op in de bordinstellingen en betalen de vragen ervan zelf.',
      forAllBoards: 'Sleutel van de server op alle borden gebruiken',
      forAllBoardsHint:
        'Borden zonder eigen sleutel gebruiken de sleutel hieronder. Uitgeschakeld hebben alleen borden met een eigen sleutel de assistent.',
      speech: 'Spraakdienst',
      speechHint:
        'Schrijft gesproken verzoeken uit op borden waarvan de aanbieder geen spraak aanneemt, zoals Claude. Borden met Gemini, OpenAI of Mistral gebruiken daarvoor hun eigen sleutel.',
      speechModelHint:
        'Het model dat spraak uitschrijft, bijvoorbeeld gpt-4o-mini-transcribe, voxtral-mini-latest, whisper-1 of een Gemini-model.',
      speechStore: 'Spraakdienst opslaan',
      speechRemove: 'Spraakdienst verwijderen',
      speechStored: (provider, model) =>
        `Spraak wordt uitgeschreven door ${provider} met het model ${model}.`,
      serverKey: 'Sleutel van de server',
      keepConversations: 'Gesprekken met de assistent bewaren',
      keepConversationsHint:
        'Versleuteld bewaard voor 30 dagen, alleen zichtbaar voor de persoon zelf. Uitgeschakeld eindigt een gesprek met het browsertabblad.',
      keepConversationsOff:
        'Bij uitschakelen worden alle bewaarde gesprekken verwijderd.',
      keepConversationsOffYes: 'Uitschakelen en verwijderen',
      readsImages: 'Het model leest afbeeldingen',
      readsImagesHint:
        'Voor een eigen server: mensen kunnen afbeeldingen toevoegen en de assistent bekijkt afbeeldingen op een bord. Zet dit alleen aan als het model kan zien.',
      dailyLimit: 'Vragen per persoon per dag',
      dailyLimitHint: 'Met de sleutel van de server, geteld over alle borden.',
      month: (requests, input, output) =>
        `Deze maand met de sleutel van de server: ${requests} vragen, ${input} tokens gelezen, ${output} tokens geschreven.`,
    },
  },
  chat: {
    button: 'Chat',
    close: 'Chat sluiten',
    title: 'Chat',
    none: 'Nog geen berichten. Zeg hallo!',
    you: 'Jij',
    write: 'Bericht schrijven',
    placeholder: 'Schrijf een bericht…',
    send: 'Versturen',
    hint: 'Enter verstuurt, Shift+Enter maakt een nieuwe regel.',
    delete: 'Bericht verwijderen',
    deleteBy: (name) => `Bericht van ${name} verwijderen`,
    newMessages: 'Nieuwe berichten',
    older: 'Oudere berichten laden…',
    log: 'Chatberichten',
    unread: (count) =>
      plural('nl', count, {
        one: 'Chat, # nieuw bericht',
        other: 'Chat, # nieuwe berichten',
      }),
    arrived: (name) => `Nieuw chatbericht van ${name}`,
    offline: 'De chat werkt weer zodra de verbinding terug is.',
    failed: 'Het bericht kon niet worden verstuurd.',
    refusals: {
      chat_too_fast:
        'Je schrijft snel. Wacht even en verstuur het dan opnieuw.',
      forbidden:
        'Alleen de schrijver en de eigenaar van het bord kunnen een bericht verwijderen.',
      invalid_chat: 'Een bericht heeft 1 tot 1000 tekens.',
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
  textFormat: {
    title: 'Tekstopmaak',
    style: 'Stijl',
    bold: 'Vet',
    italic: 'Cursief',
    underline: 'Onderstreept',
    strike: 'Doorgehaald',
    align: 'Horizontale uitlijning',
    left: 'Links uitlijnen',
    center: 'Centreren',
    right: 'Rechts uitlijnen',
    valign: 'Verticale uitlijning',
    top: 'Boven',
    middle: 'Midden',
    bottom: 'Onder',
    font: 'Lettertype',
    fonts: {
      sans: 'Schreefloos',
      serif: 'Met schreef',
      mono: 'Vaste breedte',
      hand: 'Handschrift',
    },
    size: 'Grootte',
    sizes: {
      s: 'Klein',
      m: 'Middel',
      l: 'Groot',
      xl: 'Extra groot',
    },
  },
  floatingPanel: {
    move: 'Paneel verplaatsen',
    resize: 'Paneelgrootte wijzigen',
    reset: 'Terug naar de rand',
  },
}
