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
}
