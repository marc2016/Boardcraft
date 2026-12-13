import type { Messages } from './en'
import { plural } from './plural'

/*
 * Deutsch, in der Du-Form.
 * Begriffe: board → Board, sticky note → Haftnotiz, element → Element,
 * folder → Ordner, template → Vorlage, member → Mitglied, guest → Gast,
 * toolbar → Werkzeugleiste, owner/editor/viewer → Eigentümer/Bearbeiter/Betrachter,
 * passkey → Passkey, sign in → anmelden.
 */
export const messages: Messages = {
  nav: {
    allBoards: 'Alle Boards',
    recent: 'Zuletzt geöffnet',
    shared: 'Mit mir geteilt',
    trash: 'Papierkorb',
    templates: 'Vorlagen',
    settings: 'Einstellungen',
    admin: 'Administration',
  },
  shell: {
    accountMenu: (name) => `${name}, Konto`,
    signOut: 'Abmelden',
    mainNavigation: 'Hauptnavigation',
    navigation: 'Navigation',
    openNavigation: 'Navigation öffnen',
    closeNavigation: 'Navigation schließen',
  },
  versions: {
    webApp: 'Web-App',
    server: 'Server',
    differ: 'Versionen weichen ab',
    version: 'Version',
  },
  common: {
    save: 'Speichern',
    saved: 'Gespeichert',
    yes: 'Ja',
    no: 'Nein',
    cancel: 'Abbrechen',
    close: 'Schließen',
    remove: 'Entfernen',
    loading: 'Wird geladen…',
    tryAgain: 'Erneut versuchen',
    copy: 'Kopieren',
    copied: 'Kopiert',
    copyFailed:
      'Kopieren hat nicht geklappt. Markiere den Link und kopiere ihn selbst.',
  },
  auth: {
    signIn: 'Anmelden',
    register: 'Registrieren',
    email: 'E-Mail-Adresse',
    password: 'Passwort',
    name: 'Name',
    nameHint: 'Wird den Leuten angezeigt, mit denen du arbeitest.',
    passwordHint: 'Mindestens 10 Zeichen.',
    accountDeleted: 'Dein Konto wurde gelöscht.',
    confirmationSentAgain:
      'Falls diese Adresse auf ihre Bestätigung wartet, haben wir einen neuen Link geschickt.',
    sendLinkAgain: 'Link erneut senden',
    forgotPasswordLink: 'Passwort vergessen?',
    or: 'oder',
    signInWithPasskey: 'Mit einem Passkey anmelden',
    signInWith: (provider) => `Mit ${provider} anmelden`,
    noAccountYet: 'Noch kein Konto?',
    haveAccount: 'Schon ein Konto?',
    backToSignIn: 'Zurück zur Anmeldung',
    confirmYourEmail: 'Bestätige deine E-Mail-Adresse',
    linkSentTo: [
      'Wir haben einen Link an ',
      ' geschickt. Öffne ihn, um die Registrierung abzuschließen.',
    ],
    passkeyCancelled:
      'Es wurde kein Konto angelegt. Versuch es noch einmal oder nimm stattdessen ein Passwort.',
    createAccount: 'Konto anlegen',
    createAccountWithPasskey: 'Konto mit einem Passkey anlegen',
    usePasskeyInstead: 'Stattdessen einen Passkey verwenden',
    usePasswordInstead: 'Stattdessen ein Passwort verwenden',
    passkeyExplained:
      'Du meldest dich mit deinem Fingerabdruck, deinem Gesicht oder der PIN deines Geräts an. Kein Passwort nötig.',
    forgotPassword: 'Passwort vergessen',
    noEmailDelivery:
      'Diese Instanz verschickt keine E-Mails. Bitte eine Administratorin oder einen Administrator dieser Instanz um einen Link für ein neues Passwort.',
    resetLinkSent:
      'Falls es ein Konto mit dieser Adresse gibt, haben wir einen Link für ein neues Passwort geschickt. Er gilt eine Stunde.',
    forgotPasswordExplained:
      'Gib die E-Mail-Adresse deines Kontos ein. Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst.',
    sendLink: 'Link senden',
    setNewPassword: 'Neues Passwort festlegen',
    askForNewLink: 'Neuen Link anfordern',
    passwordChanged:
      'Dein Passwort wurde geändert. Melde dich mit dem neuen an.',
    newPassword: 'Neues Passwort',
    setPassword: 'Passwort festlegen',
    confirmation: 'Bestätigung der E-Mail-Adresse',
    confirming: 'Wird bestätigt…',
    confirmed: 'Deine E-Mail-Adresse ist bestätigt.',
    goToBoardcraft: 'Weiter zu Boardcraft',
    signInFaster: 'Nächstes Mal schneller anmelden',
    signInFasterExplained:
      'Mit einem Passkey meldest du dich mit deinem Fingerabdruck, deinem Gesicht oder der PIN deines Geräts an statt mit dem Passwort. Das geht auch später in den Einstellungen.',
    setUpPasskey: 'Passkey einrichten',
    notNow: 'Jetzt nicht',
    chooseFirstPassword: 'Wähle dein Passwort',
  },
  passkeyName: {
    iPhone: 'iPhone oder iPad',
    android: 'Android-Gerät',
    windows: 'Windows-PC',
    linux: 'Linux-PC',
    on: (system) => `Passkey auf ${system}`,
    passkey: 'Passkey',
  },
  notFound: {
    title: 'Seite nicht gefunden',
    text: 'Unter dieser Adresse gibt es noch nichts.',
    back: 'Zurück zu allen Boards',
  },
  update: {
    available: 'Eine neue Version von Boardcraft ist da.',
    availableOffline:
      'Eine neue Version von Boardcraft ist da. Deine Änderungen sind noch nicht gespeichert; die Seite lädt neu, sobald die Verbindung zurück ist.',
    reload: {
      idle: 'Jetzt neu laden',
      saving: 'Wird gespeichert…',
      offline: 'Warte auf die Verbindung…',
    },
    close: 'Hinweis auf das Update schließen',
  },
  errors: {
    unreachable: 'Server nicht erreichbar. Versuch es gleich noch einmal.',
    serverNotReachable: 'Server nicht erreichbar',
    fallback: 'Etwas ist schiefgegangen. Versuch es noch einmal.',
    tooManyAttempts: (minutes) =>
      plural('de', minutes, {
        one: 'Zu viele Versuche. Versuch es in # Minute noch einmal.',
        other: 'Zu viele Versuche. Versuch es in # Minuten noch einmal.',
      }),
    invalidLinkLong:
      'Dieser Link gilt nicht mehr. Ein Link funktioniert einmal und für begrenzte Zeit.',
    codes: {
      invalid_credentials: 'Die E-Mail-Adresse oder das Passwort stimmt nicht.',
      email_in_use: 'Es gibt schon ein Konto mit dieser E-Mail-Adresse.',
      invalid_email: 'Gib eine gültige E-Mail-Adresse ein.',
      password_too_short: 'Das Passwort braucht mindestens 10 Zeichen.',
      registration_closed:
        'Auf dieser Instanz ist die Registrierung geschlossen.',
      email_unconfirmed:
        'Bestätige zuerst deine E-Mail-Adresse: Öffne den Link, den wir dir geschickt haben.',
      invalid_link: 'Dieser Link gilt nicht mehr.',
      wrong_password: 'Das aktuelle Passwort stimmt nicht.',
      last_sign_in_method:
        'Das ist der einzige Weg, dich bei deinem Konto anzumelden. Füge zuerst einen anderen hinzu.',
      oidc_unavailable: 'Der Anmeldedienst ist gerade nicht erreichbar.',
      oidc_failed:
        'Die Anmeldung über den Anbieter hat nicht geklappt. Versuch es noch einmal.',
      oidc_no_email:
        'Der Anbieter hat keine E-Mail-Adresse mitgeteilt, die Boardcraft aber braucht.',
      oidc_account_exists:
        'Es gibt schon ein Konto mit dieser E-Mail-Adresse. Melde dich dort an und verbinde den Anbieter in den Einstellungen.',
      no_such_account:
        'Es gibt kein Konto mit dieser E-Mail-Adresse. Schick stattdessen einen Einladungslink.',
      already_member: 'Diese Person ist schon Mitglied des Boards.',
      invitation_invalid: 'Dieser Einladungslink gilt nicht mehr.',
      forbidden: 'Deine Rolle erlaubt das nicht.',
      account_disabled:
        'Dieses Konto ist deaktiviert. Wende dich an die Administration dieser Instanz.',
      own_account: 'Das geht nicht mit deinem eigenen Konto.',
      confirmation_mismatch:
        'Gib zur Bestätigung die E-Mail-Adresse deines Kontos ein.',
      last_administrator:
        'Du bist die letzte Person mit Administrationsrechten. Mach zuerst jemand anderen zum Administrator.',
      no_such_member: 'Diese Person ist kein Mitglied des Boards mehr.',
      invalid_description: 'Eine Beschreibung hat höchstens 500 Zeichen.',
      template_exists:
        'Dieses Board ist schon eine Vorlage. Aktualisiere stattdessen die Vorlage.',
      source_gone:
        'Das Board, aus dem diese Vorlage stammt, ist weg oder gehört dir nicht mehr.',
      own_template: 'Deine eigene Vorlage kannst du nicht bewerten.',
      template_gone: 'Diese Vorlage gibt es nicht mehr.',
      oidc_connected_elsewhere:
        'Dieses Konto beim Anbieter ist schon mit einem anderen Boardcraft-Konto verbunden.',
      image_too_large: 'Das Bild ist größer als 10 MB.',
      unsupported_image:
        'Auf ein Board passen nur Bilder im Format PNG, JPEG, GIF, WebP und SVG.',
      images_unavailable: 'Diese Instanz hat keinen Speicher für Bilder.',
      image_not_stored:
        'Das Bild konnte nicht gespeichert werden. Versuch es später noch einmal.',
      not_a_video: 'Es lassen sich nur Videos von YouTube und Vimeo zeigen.',
      video_unavailable: 'Dieses Video ist nicht öffentlich verfügbar.',
      videos_off: 'Videos sind auf dieser Instanz ausgeschaltet.',
      invalid_language: 'Diese Sprache gibt es nicht.',
    },
  },
  roles: {
    owner: 'Eigentümer',
    editor: 'Bearbeiter',
    viewer: 'Betrachter',
  },
  join: {
    loading: 'Einladung wird geladen…',
    invalid: 'Dieser Einladungslink gilt nicht mehr',
    invalidExplained:
      'Er wurde zurückgezogen oder das Board ist weg. Bitte die Person, der das Board gehört, um einen neuen Link.',
    goToBoards: 'Zu deinen Boards',
    alreadyMember: 'Du bist schon Mitglied von',
    openBoard: 'Board öffnen',
    invites: (owner) => `${owner} lädt dich zum Board ein`,
    upgrade: (current, offered) => {
      const role = {
        owner: 'Eigentümer',
        editor: 'Bearbeiter',
        viewer: 'Betrachter',
      }
      return `Du bist ${role[current]} dieses Boards. Mit diesem Link wirst du ${role[offered]}.`
    },
    asRole: {
      editor: 'Als Bearbeiter kannst du das Board bearbeiten.',
      viewer: 'Als Betrachter kannst du das Board ansehen.',
    },
    join: 'Board beitreten',
    folder: {
      invites: (owner: string) => `${owner} lädt dich zum Ordner ein`,
      open: 'Ordner öffnen',
      upgrade: (
        current: 'owner' | 'editor' | 'viewer',
        offered: 'editor' | 'viewer',
      ) => {
        const role = {
          owner: 'Eigentümer',
          editor: 'Bearbeiter',
          viewer: 'Betrachter',
        }
        return `Du bist ${role[current]} dieses Ordners. Mit diesem Link wirst du ${role[offered]}.`
      },
      asRole: {
        editor: 'Als Bearbeiter kannst du jedes Board im Ordner bearbeiten.',
        viewer: 'Als Betrachter kannst du jedes Board im Ordner ansehen.',
      },
      join: 'Ordner beitreten',
    },
  },
  connect: {
    expired: 'Diese Anfrage ist abgelaufen',
    expiredText:
      'Starte die Verbindung noch einmal in der App, die dich hergeschickt hat.',
    kicker: 'Assistenten verbinden',
    wants: (name: string) => `${name} möchte deine Boards nutzen`,
    checked: (host: string) => `Der Name ist von ${host} bestätigt.`,
    unchecked:
      'Die App hat sich diesen Namen selbst gegeben; Boardcraft kann ihn nicht bestätigen.',
    returnsTo: 'Wenn du zustimmst, kehrst du zurück zu',
    mayAs: (name: string) => `Als ${name} darf sie:`,
    read: 'Die Boards sehen, die du öffnen kannst, und alles darauf',
    write:
      'Elemente auf Boards erstellen, ändern, verschieben und löschen, die du bearbeiten darfst',
    offline: 'Verbunden bleiben, bis du sie trennst',
    limits:
      'Sie bekommt nie mehr Rechte, als du auf einem Board hast. Du kannst sie jederzeit in den Einstellungen trennen.',
    allow: 'Erlauben',
    deny: 'Ablehnen',
  },
  settings: {
    language: {
      title: 'Sprache',
      description:
        'Die Sprache von Boardcraft und der E-Mails, die es dir schickt. Wird mit deinem Konto gespeichert.',
      browser: 'Wie im Browser',
    },
    profile: {
      title: 'Profil',
      description:
        'Dein Bild und Name, wie andere sie sehen, und die Adresse, mit der du dich anmeldest.',
      changePicture: 'Bild ändern',
      choosePicture: 'Bild auswählen',
      removePicture: 'Bild entfernen',
      pictureHint:
        'Erscheint statt deiner Initialen, zum Beispiel auf Boards, auf denen du bist.',
      nameSaved: 'Dein Name wurde gespeichert.',
      saveName: 'Name speichern',
      emailChanged: 'Deine E-Mail-Adresse wurde geändert.',
      emailLinkSent: [
        'Wir haben einen Link an ',
        ' geschickt. Deine Adresse ändert sich, sobald du ihn öffnest.',
      ],
      passwordNeeded: 'Nötig, um die E-Mail-Adresse zu ändern.',
      changeEmail: 'E-Mail-Adresse ändern',
    },
    picture: {
      title: 'Profilbild',
      explained:
        'Zieh das Bild oder nimm die Pfeiltasten, um den Ausschnitt zu wählen; zoome mit dem Regler, dem Mausrad oder + und −. Andere sehen es in einem Kreis.',
      notAnImage:
        'Diese Datei lässt sich nicht als Bild zeigen. Wähle ein Bild im Format PNG, JPEG, GIF oder WebP.',
      section: 'Ausschnitt des Bildes',
      zoom: 'Zoom',
      save: 'Bild speichern',
      cannotCrop: 'Dieser Browser kann das Bild nicht zuschneiden.',
      notSaved:
        'Das Bild konnte nicht gespeichert werden. Versuch es noch einmal.',
    },
    password: {
      title: 'Passwort',
      descriptionWith:
        'Wenn du das Passwort änderst, wirst du auf deinen anderen Geräten abgemeldet.',
      descriptionWithout:
        'Dein Konto hat noch kein Passwort. Mit einem kannst du dich auch ohne die anderen Wege anmelden.',
      changed: 'Dein Passwort wurde geändert.',
      removed: 'Dein Passwort wurde entfernt.',
      current: 'Aktuelles Passwort',
      change: 'Passwort ändern',
      removeHint:
        'Mit einem Passkey oder dem Anmeldedienst brauchst du kein Passwort.',
      remove: 'Passwort entfernen',
      removeTitle: 'Dein Passwort entfernen?',
      removeExplained:
        'Du meldest dich dann nur noch mit einem Passkey oder dem Anmeldedienst an und wirst auf deinen anderen Geräten abgemeldet. Ein Passwort kannst du jederzeit wieder festlegen.',
    },
    passkeys: {
      title: 'Passkeys',
      description:
        'Melde dich mit deinem Fingerabdruck, deinem Gesicht oder der PIN deines Geräts an statt mit dem Passwort.',
      none: 'Du hast noch keine Passkeys.',
      list: 'Deine Passkeys',
      added: (when) => `Hinzugefügt ${when}`,
      lastUsed: (when) => `zuletzt benutzt ${when}`,
      removeNamed: (name) => `${name} entfernen`,
      unsupported: 'Dieser Browser unterstützt keine Passkeys.',
      newName: 'Name des neuen Passkeys',
      newNameHint:
        'Hilft dir, deine Passkeys auseinanderzuhalten, zum Beispiel das Gerät.',
      add: 'Passkey hinzufügen',
      removeTitle: 'Diesen Passkey entfernen?',
      removeExplained: (name) =>
        `Mit „${name}“ kannst du dich nicht mehr anmelden. Der Passkey bleibt auf deinem Gerät, bis du ihn dort löschst.`,
      removeConfirm: 'Passkey entfernen',
    },
    oidc: {
      description: (provider) => `Bei Boardcraft über ${provider} anmelden.`,
      disconnected: (provider) => `${provider} ist nicht mehr verbunden.`,
      connected: (provider) => `${provider} ist jetzt verbunden.`,
      isConnected: 'Mit deinem Konto verbunden.',
      isNotConnected: 'Nicht mit deinem Konto verbunden.',
      disconnect: 'Trennen',
      connect: 'Verbinden',
    },
    appearance: {
      title: 'Darstellung',
      description: 'Wie Boardcraft in diesem Browser aussieht.',
      scheme: 'Farbschema',
      schemes: {
        light: 'Hell',
        dark: 'Dunkel',
        system: 'Wie im System',
      },
      schemeHint:
        'Boards bleiben in beiden helles Papier, damit alles darauf für alle gleich aussieht.',
      glass: 'Glas-Optik',
      glassHint:
        'Flächen sind durchscheinend und lassen das Zeichenbrett durchschimmern.',
      glassOverride:
        'Dein System wünscht weniger Transparenz, darum bleibt die Glas-Optik aus.',
    },
    toolbar: {
      title: 'Werkzeugleiste',
      description:
        'Welche Werkzeuge die Werkzeugleiste eines Boards zeigt und in welcher Reihenfolge. Die anderen bleiben im Menü „Weitere Werkzeuge“ und behalten ihre Tasten. Wird mit deinem Konto gespeichert.',
    },
    assistants: {
      title: 'Assistenten',
      description:
        'Lass KI-Assistenten wie Claude deine Boards lesen und bearbeiten, mit deinen Rechten.',
      off: 'Die Administration hat Assistenten ausgeschaltet.',
      address: 'Adresse des MCP-Servers',
      howTo:
        'Füge diese Adresse in Claude als eigenen Connector hinzu oder in einem anderen Assistenten als entfernten MCP-Server. Du meldest dich hier an und legst fest, was er darf. Für Assistenten, die sich nicht anmelden können, erstellst du unten ein Token und schickst es als',
      warning:
        'Text auf einem Board kann versuchen, einen Assistenten zu lenken. Verbinde nur Assistenten, denen du vertraust, und nimm „Nur lesen“, wo das reicht.',
      apps: 'Verbundene Apps',
      noApps: 'Keine App ist verbunden.',
      appLine: (access: string, connected: string, lastUsed: string) =>
        `${access} · verbunden am ${connected} · zuletzt genutzt ${lastUsed}`,
      disconnectNamed: (name: string) => `${name} trennen`,
      disconnect: 'Trennen',
      tokens: 'Zugangstokens',
      noTokens: 'Du hast keine Zugangstokens.',
      expires: (date: string) => `läuft ab am ${date}`,
      expired: (date: string) => `abgelaufen am ${date}`,
      neverExpires: 'läuft nicht ab',
      lastUsed: (date: string) => `zuletzt genutzt ${date}`,
      neverUsed: 'nie genutzt',
      revokeNamed: (name: string) => `${name} widerrufen`,
      revoke: 'Widerrufen',
      readOnly: 'Nur lesen',
      readWrite: 'Lesen und bearbeiten',
      newToken: 'Neues Zugangstoken',
      name: 'Name des neuen Tokens',
      nameHint: 'Wo du es nutzt, zum Beispiel „Claude Code auf meinem Laptop“.',
      access: 'Was es darf',
      expiry: 'Läuft ab nach',
      days30: '30 Tagen',
      days90: '90 Tagen',
      year: 'einem Jahr',
      never: 'Nie',
      create: 'Token erstellen',
      createdTitle: 'Kopiere dein neues Token',
      createdText:
        'Es wird nur dieses eine Mal gezeigt. Bewahre es wie ein Passwort auf: Wer es hat, kann an deinen Boards arbeiten.',
      done: 'Fertig',
      revokeTitle: 'Dieses Token widerrufen?',
      disconnectTitle: (name: string) => `${name} trennen?`,
      endText: (name: string) =>
        `„${name}“ kommt ab sofort nicht mehr an deine Boards.`,
      revokeToken: 'Token widerrufen',
    },
    about: {
      title: 'Über',
      product: 'Produkt',
      productName: 'Boardcraft, ein gemeinsames Whiteboard in Echtzeit',
      differ: 'Web-App und Server laufen in verschiedenen Versionen.',
      commit: 'Commit',
    },
    deleteAccount: {
      title: 'Konto löschen',
      description: 'Lösche dein Konto und verlasse diese Instanz endgültig.',
      open: 'Konto löschen…',
      confirmTitle: 'Dein Konto löschen?',
      explained:
        'Du kannst dich dann nicht mehr anmelden und wirst aus jedem Board entfernt. Was du auf Boards anderer gelegt hast, bleibt dort. Das lässt sich nicht rückgängig machen.',
      looking: 'Deine Boards werden angesehen…',
      lastAdministrator:
        'Du bist die letzte Person mit Administrationsrechten auf dieser Instanz. Mach zuerst jemand anderen zum Administrator, damit die Instanz einen behält.',
      handedOver: (count) =>
        plural('de', count, {
          one: '1 Board, das du mit anderen teilst, geht an eines seiner Mitglieder: einen Bearbeiter, wenn es einen gibt, sonst einen Betrachter.',
          other:
            '# Boards, die du mit anderen teilst, gehen an eines ihrer Mitglieder: einen Bearbeiter, wenn es einen gibt, sonst einen Betrachter.',
        }),
      deleted: (count) =>
        plural('de', count, {
          one: '1 Board, das nur du nutzt oder das in deinem Papierkorb liegt, wird endgültig gelöscht.',
          other:
            '# Boards, die nur du nutzt oder die in deinem Papierkorb liegen, werden endgültig gelöscht.',
        }),
      noBoards: 'Dir gehören keine Boards.',
      typeToConfirm: (email) => `Gib ${email} zur Bestätigung ein`,
      confirm: 'Mein Konto löschen',
    },
  },
  templates: {
    intro: 'Boards, die Leute auf dieser Instanz als Vorlage teilen.',
    order: 'Reihenfolge',
    orders: { best: 'Am besten bewertet', newest: 'Neueste' },
    search: 'Vorlagen durchsuchen',
    loading: 'Vorlagen werden geladen…',
    none: 'Noch keine Vorlagen',
    noneExplained:
      'Mach aus einem Board, das dir gehört, eine Vorlage: mit „Als Vorlage veröffentlichen“ in seinem Menü. Dann kann jede Person auf dieser Instanz ein Board damit beginnen.',
    noMatch: (query) => `Keine Vorlage passt zu „${query}“.`,
    startTitle: 'Board mit dieser Vorlage beginnen',
    createBoard: 'Board erstellen',
    editTitle: 'Vorlage bearbeiten',
    removeTitle: (name) => `„${name}“ entfernen?`,
    removeConfirm: 'Vorlage entfernen',
    removeExplained:
      'Die Vorlage verschwindet für alle, zusammen mit ihren Bewertungen. Boards, die mit ihr begonnen wurden, bleiben, wie sie sind.',
    by: (author) => `Von ${author}`,
    authorUnknown: 'Autor unbekannt',
    use: 'Vorlage verwenden',
    yourRating: (name) => `Deine Bewertung von ${name}`,
    stars: (count) =>
      plural('de', count, { one: '1 Stern', other: '# Sterne' }),
    removeRating: 'Bewertung entfernen',
    descriptionOptional: 'Beschreibung (optional)',
    show: (name) => `${name} ansehen`,
    yours: 'Deine Vorlage',
    menu: (name) => `Menü von ${name}`,
    editDetails: 'Angaben bearbeiten',
    noRatings: 'Noch keine Bewertungen',
    ratings: (count) =>
      plural('de', count, { one: '# Bewertung', other: '# Bewertungen' }),
  },
  admin: {
    registration: {
      title: 'Registrierung',
      description: 'Wer auf dieser Instanz ein Konto anlegen kann.',
      open: 'Registrierung offen',
      hint: 'Alle, die diese Instanz erreichen, können sich registrieren. Ist sie aus, entstehen neue Konten nur bei der ersten Anmeldung über einen eingerichteten Anmeldedienst.',
    },
    notes: {
      title: 'Haftnotizen',
      description:
        'Wie groß neue Haftnotizen auf allen Boards dieser Instanz sind.',
      size: 'Größe neuer Haftnotizen',
      hint: (min, max, step) =>
        `Die Seitenlänge einer neuen Notiz in Board-Einheiten, von ${min} bis ${max} in Schritten von ${step}, dem Raster des Boards. Sie gilt für neue Notizen, sobald ein Board das nächste Mal geöffnet wird; Notizen auf einem Board behalten ihre Größe. Wer eine Notiz in der Größe verändert hat, bekommt stattdessen diese Größe für neue Notizen auf dem eigenen Gerät.`,
    },
    videos: {
      title: 'Videos',
      description: 'Videos von YouTube und Vimeo auf Boards.',
      allow: 'Videos erlauben',
      hint: 'Wer bearbeiten darf, kann Videos von YouTube und Vimeo auf Boards legen. Von dort wird erst etwas geladen, wenn jemand ein Video abspielt. Ist es aus, zeigen Videos auf Boards nur ihr Vorschaubild.',
    },
    history: {
      title: 'Board-Verlauf',
      description: 'Die Zeitmaschine jedes Boards.',
      keep: 'Board-Verlauf aufbewahren',
      hint: 'Boards behalten jede Änderung 90 Tage lang, damit Mitglieder sie abspielen und einen früheren Stand wiederherstellen können. Ausschalten beendet die Aufzeichnung und blendet den Verlauf aus; gelöscht wird nichts.',
    },
    assistants: {
      title: 'Assistenten (MCP)',
      description:
        'KI-Assistenten wie Claude, die für die Leute, die sie verbinden, an Boards arbeiten.',
      allow: 'Assistenten erlauben',
      hint: 'Jede und jeder kann einen Assistenten mit dem eigenen Konto verbinden, der dann die eigenen Boards mit den eigenen Rechten liest und bearbeitet. Ausschalten stoppt alle Assistenten auf einmal; Verbindungen und Tokens bleiben erhalten.',
    },
    accounts: {
      title: 'Konten',
      description: 'Alle, die auf dieser Instanz ein Konto haben.',
      find: 'Konten finden',
      search: 'Suchen',
      searchPlaceholder: 'Name oder E-Mail-Adresse',
      show: 'Zeigen',
      sortBy: 'Sortieren nach',
      count: (count) =>
        plural('de', count, { one: '1 Konto', other: '# Konten' }),
      countOf: (shown, all) => `${shown} von ${all} Konten`,
      administrator: 'Administrator',
      disabled: 'Gesperrt',
      none: 'Keine',
      never: 'Nie',
      signIn: 'Anmeldung',
      emailConfirmed: 'E-Mail bestätigt',
      boards: 'Boards',
      created: 'Angelegt',
      lastSignIn: 'Letzte Anmeldung',
      sessions: 'Sitzungen',
      actions: 'Aktionen',
      moreActions: (name) => `Weitere Aktionen für ${name}`,
      removeAdmin: 'Administratorrolle entziehen',
      makeAdmin: 'Zum Administrator machen',
      enable: 'Konto entsperren',
      disable: 'Konto sperren',
      signOut: 'Überall abmelden',
      edit: 'Konto bearbeiten…',
      passkeys: (count) =>
        plural('de', count, { one: '1 Passkey', other: '# Passkeys' }),
      provider: 'Anmeldedienst',
      pages: 'Seiten der Konten',
      range: (from: number, to: number, total: number) =>
        `${from}–${to} von ${total}`,
      previous: 'Zurück',
      next: 'Weiter',
    },
    filters: {
      all: 'Alle Konten',
      admins: 'Administratoren',
      disabled: 'Gesperrt',
      unconfirmed: 'E-Mail nicht bestätigt',
      'never-signed-in': 'Nie angemeldet',
      'signed-in-now': 'Gerade angemeldet',
      password: 'Anmeldung mit Passwort',
      passkey: 'Anmeldung mit Passkey',
      oidc: 'Anmeldung über Single Sign-on',
    },
    orders: {
      name: 'Name',
      'last-sign-in': 'Letzte Anmeldung, neueste zuerst',
      created: 'Angelegt, neueste zuerst',
      boards: 'Boards, meiste zuerst',
    },
    delete: {
      title: (name) => `Das Konto von ${name} löschen?`,
      explained: (name, email) =>
        `${name} (${email}) kann sich nicht mehr anmelden und wird aus allen Boards entfernt. Das lässt sich nicht rückgängig machen.`,
      owns: (count) =>
        plural('de', count, {
          one: 'Diesem Konto gehört 1 Board. Was passiert damit?',
          other: 'Diesem Konto gehören # Boards. Was passiert mit ihnen?',
        }),
      takeOver: 'Boards übernehmen',
      takeOverHint:
        'Du wirst Eigentümer. Die anderen Mitglieder arbeiten weiter daran.',
      deleteBoards: 'Boards löschen',
      deleteBoardsHint: 'Sie werden endgültig gelöscht, für alle Mitglieder.',
    },
    reset: {
      title: 'Link zum Zurücksetzen des Passworts',
      titleFor: (name) => `Link zum Zurücksetzen des Passworts für ${name}`,
      button: 'Link zum Zurücksetzen',
      explained:
        'Wer den Link öffnet, kann ein neues Passwort für dieses Konto setzen. Er funktioniert einmal und 24 Stunden lang. Das aktuelle Passwort bleibt bis dahin gültig.',
      generate: 'Link erzeugen',
      passOn: (name, until) =>
        `Gib diesen Link an ${name} weiter. Er gilt bis ${until} und wird nicht noch einmal angezeigt.`,
    },
    edit: {
      title: (name) => `Das Konto von ${name} bearbeiten`,
      description:
        'Änderungen wirken sofort. Die Person bekommt keine E-Mail darüber.',
      confirmed: 'E-Mail-Adresse bestätigt',
      confirmedHint:
        'Schalte das nur ein, wenn du weißt, dass die Adresse der Person gehört.',
      ways: 'Wege zur Anmeldung',
      hasPassword: 'Hat ein Passwort.',
      hasNoPassword: 'Hat kein Passwort.',
      lastWay:
        'Der letzte Weg zur Anmeldung lässt sich nicht entfernen; schick zuerst einen Link zum Zurücksetzen des Passworts.',
      loadingPasskeys: 'Passkeys werden geladen…',
      noPasskeys: 'Keine Passkeys.',
      removePasskey: (name) => `Passkey ${name} entfernen`,
      oidc: 'Meldet sich über Single Sign-on an.',
    },
    log: {
      title: 'Protokoll',
      description:
        'Was Administratoren auf dieser Instanz getan haben, neueste zuerst.',
      empty: 'Noch nichts.',
      entries: 'Protokolleinträge',
      refresh: 'Aktualisieren',
      older: 'Ältere zeigen',
      anAccount: 'ein Konto',
      disabled: (target) => `hat ${target} gesperrt`,
      enabled: (target) => `hat ${target} entsperrt`,
      madeAdmin: (target) => `hat ${target} zum Administrator gemacht`,
      removedAdmin: (target) => `hat ${target} die Administratorrolle entzogen`,
      signedOut: (target) => `hat ${target} überall abgemeldet`,
      renamed: (target, name) => `hat ${target} in ${name} umbenannt`,
      changedEmail: (target, email) =>
        `hat die E-Mail-Adresse von ${target} in ${email} geändert`,
      confirmedEmail: (target) =>
        `hat die E-Mail-Adresse von ${target} bestätigt`,
      edited: (target) => `hat ${target} bearbeitet`,
      passkeyRemoved: (target, passkey) =>
        `hat den Passkey „${passkey}“ von ${target} entfernt`,
      aPasskeyRemoved: (target) => `hat einen Passkey von ${target} entfernt`,
      oidcDisconnected: (target) =>
        `hat das Single Sign-on von ${target} getrennt`,
      resetLink: (target) =>
        `hat einen Link zum Zurücksetzen des Passworts für ${target} erzeugt`,
      deleted: (target) => `hat ${target} gelöscht`,
      deletedTookOver: (target, boards) =>
        `hat ${target} gelöscht und ${plural('de', boards, { one: '1 Board', other: '# Boards' })} übernommen`,
      deletedWithBoards: (target, boards) =>
        `hat ${target} und ${plural('de', boards, { one: '1 Board', other: '# Boards' })} gelöscht`,
      registration: (open) =>
        open
          ? 'hat die Registrierung geöffnet'
          : 'hat die Registrierung geschlossen',
      videos: (on) => (on ? 'hat Videos erlaubt' : 'hat Videos ausgeschaltet'),
      history: (on) =>
        on
          ? 'hat den Board-Verlauf eingeschaltet'
          : 'hat den Board-Verlauf ausgeschaltet',
      assistants: (on) =>
        on ? 'hat Assistenten eingeschaltet' : 'hat Assistenten ausgeschaltet',
      noteSize: (size) => `hat die Größe neuer Haftnotizen auf ${size} gesetzt`,
      changed: (key) => `hat ${key} geändert`,
      created: (target: string) => `hat ${target} angelegt`,
      invited: (target: string) => `hat ${target} angelegt und eingeladen`,
    },
    account: {
      data: 'Konto',
      boards: 'Eigene Boards',
      boardsExplained:
        'Nur Namen und Zahlen. Administratoren sehen nicht, was auf einem Board ist.',
      noBoards: 'Dieses Konto hat keine eigenen Boards.',
      inBin: 'Im Papierkorb',
      boardCounts: (elements: number, members: number, changed: string) =>
        `${plural('de', elements, { one: '1 Element', other: '# Elemente' })} · ` +
        `${plural('de', members, { one: '1 Mitglied', other: '# Mitglieder' })} · geändert ${changed}`,
      signIns: 'Letzte Anmeldungen',
      signInsExplained:
        'Die letzten 20, neueste zuerst, aufgezeichnet seit dieser Version. IP-Adressen werden nicht gespeichert.',
      noSignIns: 'Noch keine Anmeldungen aufgezeichnet.',
      methods: {
        password: 'Passwort',
        passkey: 'Passkey',
        oidc: 'Single Sign-on',
        registration: 'Registrierung',
      },
    },
    bulk: {
      toolbar: 'Ausgewählte Konten',
      select: (name: string) => `${name} auswählen`,
      selectPage: 'Alle auf dieser Seite auswählen',
      selected: (count: number) =>
        plural('de', count, { one: '1 ausgewählt', other: '# ausgewählt' }),
      disable: 'Deaktivieren',
      enable: 'Aktivieren',
      delete: 'Löschen…',
      clear: 'Auswahl aufheben',
      failed: (failed: number, of: number) =>
        `${failed} von ${of} konnten nicht geändert werden:`,
      deleteTitle: (count: number) => `${count} Konten löschen?`,
      deleteExplained: (names: string) =>
        `${names} können sich nicht mehr anmelden und werden von jedem Board entfernt. Das lässt sich nicht rückgängig machen.`,
      owns: (count: number) =>
        plural('de', count, {
          one: 'Diese Konten besitzen 1 Board. Was soll damit passieren?',
          other: 'Diese Konten besitzen # Boards. Was soll damit passieren?',
        }),
      deleteButton: (count: number) => `${count} Konten löschen`,
    },
    create: {
      button: 'Konto anlegen…',
      title: 'Konto anlegen',
      explained:
        'Geht auch, wenn die Registrierung geschlossen ist. Die Person wählt ihr Passwort über einen Link, der 7 Tage gilt: per E-Mail, wenn diese Instanz E-Mails senden kann, sonst hier angezeigt, damit du ihn weitergibst.',
      language: 'Sprache der Einladung',
      submit: 'Konto anlegen',
      emailed: (name: string, email: string) =>
        `${name} bekommt eine E-Mail an ${email} mit einem Link, um ein Passwort zu wählen.`,
      passOn: (name: string, until: string) =>
        `Gib diesen Link an ${name} weiter. Er funktioniert einmal, bis ${until}, und wird nicht noch einmal angezeigt.`,
      link: 'Link zum Wählen eines Passworts',
    },
  },
  trash: {
    intro:
      'Boards, die du gelöscht hast, bleiben 30 Tage hier und werden dann endgültig gelöscht.',
    empty: 'Der Papierkorb ist leer.',
    list: 'Gelöschte Boards',
    dates: (deleted, purge) =>
      `Gelöscht ${deleted} · wird am ${purge} endgültig gelöscht`,
    restoreNamed: (name) => `${name} wiederherstellen`,
    restore: 'Wiederherstellen',
    deleteNamed: (name) => `${name} endgültig löschen`,
    delete: 'Endgültig löschen',
    deleteTitle: (name) => `„${name}“ endgültig löschen?`,
    deleteExplained:
      'Das Board und alles darauf ist für alle Mitglieder weg. Das lässt sich nicht rückgängig machen.',
  },
  boards: {
    menu: {
      rename: 'Umbenennen',
      duplicate: 'Duplizieren',
      move: 'In Ordner verschieben',
      settings: 'Einstellungen',
      publish: 'Als Vorlage veröffentlichen',
      updateTemplate: 'Vorlage aktualisieren',
      delete: 'Löschen',
      leave: 'Board verlassen',
    },
    folder: {
      contents: (folders, boards) =>
        (folders > 0
          ? plural('de', folders, { one: '1 Ordner, ', other: '# Ordner, ' })
          : '') + plural('de', boards, { one: '1 Board', other: '# Boards' }),
      sharedBy: (name) => `Geteilt von ${name}`,
      sharedWith: (count) =>
        plural('de', count, {
          one: 'Mit 1 Person geteilt',
          other: 'Mit # Personen geteilt',
        }),
      menu: (name) => `Menü des Ordners ${name}`,
      leave: 'Ordner verlassen',
      share: 'Teilen…',
    },
    settings: {
      title: 'Board-Einstellungen',
      people: 'Personen mit Zugriff',
      you: '(du)',
      throughFolder: (role, folder) => `${role}, über den Ordner ${folder}`,
      makeOwner: 'Zum Eigentümer machen',
      makeOwnerNamed: (name) => `${name} zum Eigentümer machen`,
      transferQuestion: (name) => `${name} zum Eigentümer machen?`,
      transferExplained: (name, board) =>
        `${name} zum Eigentümer von „${board}“ machen? ${name} kann dann alles, auch das Board löschen. Du wirst Bearbeiter und kannst nicht mehr verwalten, wer Zugriff hat.`,
      roleOf: (name) => `Rolle von ${name}`,
      removeNamed: (name) => `${name} entfernen`,
      addPerson: 'Person hinzufügen',
      addPlaceholder: (letters) =>
        `E-Mail-Adresse oder ${letters}+ Buchstaben eines Namens`,
      matching: 'Passende Personen',
      alreadyMember: 'Schon Mitglied',
      newRole: 'Rolle des neuen Mitglieds',
      add: 'Hinzufügen',
      invites: {
        title: 'Einladungslinks',
        explained:
          'Wer einen Link öffnet, meldet sich an und kann dem Board mit der Rolle des Links beitreten. Ein widerrufener Link lässt niemanden mehr beitreten; wer schon beigetreten ist, bleibt, bis du die Person entfernst.',
        linkFor: (role) =>
          role === 'editor' ? 'Link für Bearbeiter' : 'Link für Betrachter',
        created: (date) => `Erstellt ${date}`,
        inviteLinkFor: (role) =>
          role === 'editor'
            ? 'Einladungslink für Bearbeiter'
            : 'Einladungslink für Betrachter',
        revoke: (role) =>
          role === 'editor'
            ? 'Link für Bearbeiter widerrufen'
            : 'Link für Betrachter widerrufen',
        create: (role) =>
          role === 'editor'
            ? 'Link für Bearbeiter erstellen'
            : 'Link für Betrachter erstellen',
      },
      history: {
        title: 'Verlauf',
        on: 'Dieses Board bewahrt einen Verlauf seiner Änderungen 90 Tage lang auf.',
        off: 'Der Eigentümer hat den Verlauf dieses Boards ausgeschaltet.',
        keep: 'Verlauf aufbewahren',
        hint: 'Mitglieder können die Änderungen der letzten 90 Tage abspielen und einen früheren Stand wiederherstellen. Ausgeschaltet wird nichts aufgezeichnet und der Verlauf ausgeblendet, aber nicht gelöscht.',
      },
      details: {
        title: 'Details',
        created: 'Erstellt',
        lastWorked: 'Zuletzt bearbeitet',
        lastOpened: 'Zuletzt geöffnet',
        notOpened: 'Noch nicht geöffnet',
        atBy: (at, name) => `${at} von ${name}`,
      },
      deleteExplained:
        'Das Board kommt in deinen Papierkorb und verschwindet für alle Mitglieder. Von dort kannst du es 30 Tage lang wiederherstellen.',
      leaveExplained:
        'Das Board verschwindet aus deiner Übersicht. Um zurückzukommen, brauchst du eine neue Einladung.',
      toTrash: 'In den Papierkorb',
      leave: 'Verlassen',
      deleteBoard: 'Board löschen',
    },
    share: {
      title: (name) => `„${name}“ teilen`,
      explained:
        'Personen, die du hier hinzufügst, werden Mitglieder aller Boards, die dir in diesem Ordner und in den Ordnern darin gehören, auch von Boards, die du später hineinlegst. Boards, die du aus dem Ordner nimmst, sind nicht mehr mit ihnen geteilt.',
      invitesExplained:
        'Wer einen Link öffnet, meldet sich an und kann dem Ordner mit der Rolle des Links beitreten, und damit jedem deiner Boards darin. Ein widerrufener Link lässt niemanden mehr beitreten; wer schon beigetreten ist, bleibt, bis du ihn entfernst.',
    },
    edited: (date) => `Bearbeitet ${date}`,
    name: 'Name',
    move: {
      title: (name) => `„${name}“ verschieben`,
      description:
        'Ordner sind deine eigene Ordnung. Andere Mitglieder sehen nicht, wo du ein Board ablegst.',
      folder: 'Ordner',
      noFolder: 'Kein Ordner',
      shared: 'Es wird für alle verschoben, mit denen der Ordner geteilt ist.',
      noFolders:
        'Du hast noch keine Ordner. Leg einen mit „Neuer Ordner“ in der Übersicht an.',
      submit: 'Verschieben',
    },
  },
  overview: {
    titles: {
      all: 'Alle Boards',
      recent: 'Zuletzt',
      shared: 'Mit mir geteilt',
    },
    empty: {
      all: 'Hier gibt es noch keine Boards.',
      folder: 'Dieser Ordner ist leer.',
      recent: 'Du hast noch kein Board geöffnet.',
      shared: 'Noch hat niemand ein Board mit dir geteilt.',
    },
    folderNotFound: 'Ordner nicht gefunden',
    backToAll: 'Zurück zu allen Boards',
    path: 'Pfad',
    search: 'Boards durchsuchen',
    importBoard: 'Board importieren',
    newFolder: 'Neuer Ordner',
    newBoard: 'Neues Board',
    loading: 'Boards werden geladen…',
    imported: (name, skipped) =>
      `„${name}“ wurde importiert. ${plural('de', skipped, {
        one: '1 Element wurde',
        other: '# Elemente wurden',
      })} weggelassen, weil diese Version von Boardcraft sie nicht kennt.`,
    openBoard: 'Board öffnen',
    folders: 'Ordner',
    boards: 'Boards',
    noMatch: (query) => `Kein Board passt zu „${query}“.`,
    noneTitle: 'Noch keine Boards',
    noneExplained:
      'Ein Board ist eine gemeinsame Fläche für Notizen, Formen und Pfeile. Erstelle dein erstes oder bitte jemanden um einen Einladungslink.',
    createBoard: 'Board erstellen',
    untitled: 'Unbenanntes Board',
    fromTemplate: 'Mit einer Vorlage beginnen',
    createFolder: 'Ordner erstellen',
    renameBoard: 'Board umbenennen',
    publishExplained:
      'Alle auf dieser Instanz können mit der Vorlage ein Board beginnen. Sie zeigt das Board, wie es jetzt ist; spätere Änderungen kommen nur hinein, wenn du sie aktualisierst.',
    publish: 'Veröffentlichen',
    updateTitle: (name) => `Die Vorlage von „${name}“ aktualisieren?`,
    updateExplained:
      'Die Vorlage zeigt dann das Board, wie es jetzt ist. Name, Beschreibung und Bewertungen bleiben. Boards, die schon damit begonnen wurden, ändern sich nicht.',
    deleteTitle: (name) => `„${name}“ löschen?`,
    leaveTitle: (name) => `„${name}“ verlassen?`,
    renameFolder: 'Ordner umbenennen',
    leaveFolderTitle: (name) => `Ordner „${name}“ verlassen?`,
    leaveFolderExplained:
      'Der Ordner und die Boards, die du über ihn hast, verschwinden aus deiner Übersicht. Boards, zu denen du selbst hinzugefügt wurdest, bleiben.',
    deleteFolderTitle: (name) => `Ordner „${name}“ löschen?`,
    deleteFolder: 'Ordner löschen',
    deleteFolderExplained: (target) =>
      `Die Boards und Ordner darin bleiben erhalten und kommen nach „${target}“.`,
  },
  board: {
    toolbar: {
      twoRows: 'Zwei Zeilen',
      twoColumns: 'Zwei Spalten',
    },
  },
  live: {
    button: 'Reaktion senden',
    row: 'Reaktionen für alle auf dem Board',
    you: 'Du',
    names: ['Daumen hoch', 'Herz', 'Applaus', 'Lachen', 'Überrascht', 'Feiern'],
  },
  boardView: {
    showEverything: 'Alles anzeigen',
  },
  miroImport: {
    button: 'Aus Miro importieren',
    title: 'Board aus Miro importieren',
    intro:
      'Füge den Link eines Miro-Boards ein. Boardcraft macht daraus ein neues Board für dich; das Miro-Board bleibt, wie es ist.',
    link: 'Link des Miro-Boards',
    linkPlaceholder: 'https://miro.com/app/board/…',
    access: 'Zugriff auf Miro',
    connect: 'Mit Miro verbinden',
    connectHint:
      'Miro fragt dich, ob Boardcraft deine Boards lesen darf. Der Zugriff gilt nur für diesen Import.',
    connected: 'Miro ist verbunden.',
    connectFailed:
      'Die Verbindung mit Miro hat nicht geklappt. Versuch es noch einmal oder nimm einen Token.',
    connectUnavailable:
      'Die Verbindung mit Miro ist auf dieser Instanz nicht eingerichtet. Nimm einen Token.',
    orToken: 'Stattdessen einen Miro-Token verwenden',
    token: 'Miro-Zugriffstoken',
    tokenHint:
      'Öffne in Miro deine Profileinstellungen und dann „Your apps“. Lege eine App mit der Berechtigung boards:read an, installiere sie in deinem Team und kopiere ihren Zugriffstoken. Er wird nur für diesen Import verwendet und nicht gespeichert.',
    start: 'Importieren',
    reading: (done, total) =>
      total > 0
        ? `Board wird gelesen … ${done} von ${total} Elementen`
        : 'Board wird gelesen …',
    pictures: (done, total) => `Bilder werden kopiert … ${done} von ${total}`,
    saving: 'Board wird angelegt …',
    background:
      'Du kannst dieses Fenster schließen. Das neue Board erscheint in deiner Übersicht, sobald es fertig ist.',
    done: (name, count) =>
      plural('de', count, {
        one: `„${name}“ wurde mit # Element importiert.`,
        other: `„${name}“ wurde mit # Elementen importiert.`,
      }),
    skipped: 'Ausgelassen:',
    kinds: {
      document: 'Dokumente',
      embed: 'eingebettete Inhalte',
      image: 'Bilder, die nicht kopiert werden konnten',
      connector: 'Pfeile ohne beide Enden',
      preview: 'Link-Vorschauen',
      mindmap_node: 'Mindmap-Themen',
      doc_format: 'Docs',
      data_table_format: 'Tabellen',
      invalid: 'Elemente, die gegen die Regeln verstießen',
      other: 'andere Elemente',
    },
    frames: 'Frames wurden zu Rechtecken mit ihrem Titel darüber.',
    open: 'Board öffnen',
    again: 'Weiteres Board importieren',
    errors: {
      miro_link_invalid: 'Das ist nicht der Link eines Miro-Boards.',
      miro_not_connected:
        'Verbinde zuerst Miro oder füge einen Miro-Token ein.',
      miro_access_denied:
        'Miro hat den Zugriff nicht akzeptiert. Prüf den Token oder verbinde Miro noch einmal.',
      miro_board_not_found:
        'Miro hat den Zugriff auf dieses Board nicht erlaubt. Prüf den Link und ob du das Board in Miro öffnen kannst.',
      miro_unavailable:
        'Miro ist nicht erreichbar. Versuch es später noch einmal.',
      miro_board_too_large:
        'Das Miro-Board hat mehr als 5.000 Elemente, mehr als ein Board hier fassen kann.',
      miro_import_running:
        'Es läuft schon ein Import aus Miro. Warte, bis er fertig ist.',
      miro_import_disabled:
        'Der Import aus Miro ist auf dieser Instanz ausgeschaltet.',
      miro_import_failed:
        'Der Import hat nicht geklappt. Es wurde nichts angelegt. Versuch es noch einmal.',
      images_unavailable: 'Diese Instanz hat keinen Speicher für Bilder.',
    },
    admin: {
      title: 'Import aus Miro',
      description:
        'Alle können ihre Miro-Boards in Boards von Boardcraft verwandeln.',
      allow: 'Import aus Miro erlauben',
      hint: 'Man fügt einen Miro-Token ein oder verbindet Miro mit einem Klick, wenn eine Miro-App eingerichtet ist.',
      oauthOn: 'Eine Miro-App ist eingerichtet: Man kann Miro verbinden.',
      oauthOff:
        'Es ist keine Miro-App eingerichtet. Setze BOARDCRAFT_MIRO_CLIENT_ID und BOARDCRAFT_MIRO_CLIENT_SECRET, damit man Miro verbinden kann.',
    },
    log: (on) => (on ? 'Miro-Import an' : 'Miro-Import aus'),
  },
}
