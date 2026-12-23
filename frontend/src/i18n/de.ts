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
      disposable_email:
        'Adressen von Wegwerf-E-Mail-Diensten können nicht verwendet werden. Gib eine reguläre E-Mail-Adresse ein.',
      invalid_email_domain:
        'Gib eine Domain pro Zeile ein, etwa example.com, und höchstens 1.000.',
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
      last_owner:
        'Ein Board braucht einen Eigentümer. Mach zuerst jemand anderen zum Eigentümer.',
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
      not_a_link:
        'Nur Webadressen, die mit http:// oder https:// beginnen, können hinzugefügt werden.',
      video_too_large: 'Das Video ist größer, als diese Instanz erlaubt.',
      unsupported_video: 'Nur MP4- und WebM-Videos können auf ein Board.',
      video_uploads_off: 'Diese Instanz nimmt keine Videodateien an.',
      video_not_stored:
        'Das Video konnte nicht gespeichert werden. Versuch es später noch einmal.',
      video_not_received:
        'Das Video ist nicht vollständig angekommen. Versuch es noch einmal.',
      invalid_board_file:
        'Die Datei ist keine gültige Board-Datei von Boardcraft.',
      board_file_too_large: 'Die Datei ist zu groß zum Importieren.',
      board_file_too_new:
        'Die Datei stammt aus einer neueren Version von Boardcraft. Aktualisiere diese Instanz, um sie zu importieren.',
      board_file_not_read:
        'Die Datei konnte nicht gelesen werden. Versuch es später noch einmal.',
      miro_backup_file:
        'Miro verschlüsselt seine Sicherungsdateien (.rtb), deshalb lassen sie sich nicht importieren. Importiere das Board stattdessen über seinen Link mit „Aus Miro importieren“.',
      board_file_video_too_large:
        'Ein Video in der Datei ist größer, als diese Instanz erlaubt.',
      invalid_video_limit:
        'Die größte Videodatei muss zwischen 0 und 2000 MB liegen.',
      too_many_videos:
        'Höchstens 20 Videos können auf einmal eingefügt werden.',
      invalid_language: 'Diese Sprache gibt es nicht.',
      guest_link_invalid: 'Dieser Gast-Link gilt nicht mehr.',
      too_many_joins:
        'Von hier sind zu viele Gäste beigetreten. Warte einen Moment und versuch es noch einmal.',
      invalid_guest_name: 'Gib einen Namen mit 1 bis 40 Zeichen ein.',
      guest_links_off: 'Gast-Links sind auf dieser Instanz ausgeschaltet.',
      guest_not_joined: 'Tritt dem Board zuerst mit einem Namen bei.',
      no_encryption_key:
        'Dieser Server kann noch keine API-Schlüssel speichern. Sein Administrator muss zuerst BOARDCRAFT_ENCRYPTION_KEY setzen.',
      invalid_provider: 'Wähle einen Anbieter.',
      invalid_key: 'Gib den API-Schlüssel ein.',
      invalid_address:
        'Gib die Adresse der OpenAI-API des Servers ein, zum Beispiel http://ollama:11434/v1.',
      invalid_model: 'Wähle ein Modell.',
      invalid_limit: 'Ein Limit ist eine Zahl von 0 bis 100.000.',
      board_keys_off:
        'Auf diesem Server können Boards keine eigenen Schlüssel speichern.',
      key_refused:
        'Der Anbieter lehnt den API-Schlüssel ab. Prüfe den Schlüssel in den Einstellungen.',
      model_refused:
        'Der Anbieter bietet das gewählte Modell für diesen Schlüssel nicht an. Wähle in den Einstellungen ein anderes Modell.',
      provider_busy:
        'Der KI-Anbieter ist ausgelastet oder nicht erreichbar. Versuch es gleich noch einmal.',
      limit_reached:
        'Du hast deine Anfragen an den Assistenten für heute aufgebraucht.',
      board_limit_reached:
        'Dieses Board hat seine Anfragen an den Assistenten für heute aufgebraucht.',
      too_long:
        'Das Board und das Gespräch sind zu lang für das Modell. Beginne ein neues Gespräch oder wähle weniger Elemente aus.',
      declined: 'Das Modell hat diese Anfrage abgelehnt.',
      timeout:
        'Die Anfrage hat zu lange gedauert und wurde gestoppt. Was bis dahin erledigt war, bleibt.',
      failed:
        'Der Assistent konnte die Anfrage nicht abschließen. Versuch es noch einmal.',
      no_key:
        'Für den Assistenten dieses Boards ist kein API-Schlüssel hinterlegt.',
      bad_audio:
        'Die Aufnahme konnte nicht verwendet werden. Nimm noch einmal auf, höchstens zwei Minuten.',
      no_voice:
        'Gesprochene Anfragen sind für dieses Board nicht eingerichtet.',
      voice_limit_reached:
        'Zu viele Aufnahmen in kurzer Zeit. Versuch es in ein paar Minuten noch einmal.',
      voice_refused:
        'Der Sprachdienst lehnt den Schlüssel oder das Modell ab. Eine Administratorin oder ein Administrator muss die Einstellungen prüfen.',
      voice_failed:
        'Die Aufnahme konnte nicht in Text umgewandelt werden. Versuch es gleich noch einmal.',
      no_images:
        'Dieses Modell kann keine Bilder lesen. Frag ohne Bilder oder wähle ein anderes Modell.',
      bad_image:
        'Ein Bild konnte nicht gelesen werden. Hänge PNG-, JPEG-, WebP- oder GIF-Bilder bis 5 MB an.',
      assistant_busy: 'Eine Anfrage von dir läuft noch auf diesem Board.',
      invalid_confirmation:
        'Diese Bestätigung gilt nicht mehr. Frag noch einmal.',
      delete_refused: 'Die Elemente konnten nicht gelöscht werden.',
      invalid_text: 'Eine Anfrage hat 1 bis 4000 Zeichen.',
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
      glassStrength: 'Stärke',
      glassStrengthHint:
        'Wie viel von dem, was darunter liegt, durch die Flächen scheint.',
    },
    toolbar: {
      title: 'Werkzeugleiste',
      description:
        'Welche Werkzeuge die Werkzeugleiste eines Boards zeigt und in welcher Reihenfolge. Die anderen bleiben im Menü „Weitere Werkzeuge“ und behalten ihre Tasten. Wird mit deinem Konto gespeichert.',
    },
    assistants: {
      title: 'Assistenten und API',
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
      apiOff: 'Die Administration hat die öffentliche API ausgeschaltet.',
      apiAddress: 'Adresse der öffentlichen API',
      apiHowTo:
        'Skripte und andere Werkzeuge rufen sie mit einem Token von unten auf, gesendet als',
      docs: 'API-Dokumentation (Swagger)',
      allBoards: 'alle Boards',
      onBoard: (name) => `nur „${name}“`,
      boardTokensHint:
        'Ein Token nur für ein Board legst du in den Einstellungen dieses Boards an.',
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
    sections: {
      label: 'Bereiche der Administration',
      overview: 'Übersicht',
      accounts: 'Konten',
      settings: 'Einstellungen',
      features: 'Funktionen',
      log: 'Protokoll',
      backToAccounts: 'Zurück zu den Konten',
    },
    cockpit: {
      title: 'Server',
      description:
        'Wie es den Server-Instanzen gerade geht. Nur Zahlen: niemand wird genannt.',
      people: 'Personen online',
      boards: 'Offene Boards',
      connections: 'Verbindungen',
      accounts: 'Registrierte Konten',
      guests: (count) =>
        plural('de', count, { one: 'davon 1 Gast', other: 'davon # Gäste' }),
      tabs: 'Browser-Tabs auf Boards',
      lastHour: 'Personen online in der letzten Stunde',
      noHistory: 'Der Verlauf füllt sich einmal pro Minute.',
      chart: (now, max) =>
        `Personen online in der letzten Stunde: jetzt ${now}, höchstens ${max}`,
      chartAt: (time, people) => `${time}: ${people} online`,
      instances: 'Instanzen',
      running: 'Läuft',
      unreachable: 'Nicht erreichbar',
      answered: 'Hat diese Seite beantwortet',
      version: 'Version',
      since: 'Läuft seit',
      lastReport: 'Letzte Meldung',
      memory: 'Arbeitsspeicher',
      database: 'Datenbankverbindungen',
      of: (used, max) => `${used} von ${max}`,
      noLimit: 'ohne Grenze',
      updated: (time) => `Aktualisiert ${time}`,
      loading: 'Die Zahlen werden geladen …',
    },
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
    disposableEmails: {
      title: 'Wegwerf-E-Mail-Adressen',
      description:
        'Wegwerf-Postfächer können für neue Konten nicht verwendet werden.',
      listed: (count: number) =>
        plural('de', count, {
          one: 'Die Liste bekannter Wegwerf-Domains umfasst # Domain und wird täglich aktualisiert.',
          other:
            'Die Liste bekannter Wegwerf-Domains umfasst # Domains und wird täglich aktualisiert.',
        }),
      blocked: 'Diese Domains zusätzlich sperren',
      blockedHint:
        'Eine Domain pro Zeile. Ihre Subdomains werden mitgesperrt. Bestehende Konten behalten ihre Adresse.',
      allowed: 'Diese Domains erlauben',
      allowedHint:
        'Eine Domain pro Zeile, für Domains, die zu Unrecht auf der Liste stehen. Sie haben Vorrang vor der Liste.',
    },
    videos: {
      title: 'Videos',
      description: 'Videos von YouTube und Vimeo auf Boards.',
      allow: 'Videos erlauben',
      hint: 'Wer bearbeiten darf, kann Videos von YouTube und Vimeo auf Boards legen. Von dort wird erst etwas geladen, wenn jemand ein Video abspielt. Ist es aus, zeigen Videos auf Boards nur ihr Vorschaubild.',
      uploadLimit: 'Größte Videodatei (MB)',
      uploadHint: (max: number) =>
        `Wer bearbeiten darf, kann eigene MP4- und WebM-Videos bis zu dieser Größe hochladen, von 0 bis ${max} MB. 0 schaltet das Hochladen aus; Links zu YouTube und Vimeo funktionieren weiter.`,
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
    publicApi: {
      title: 'Öffentliche API',
      description:
        'Skripte und andere Werkzeuge, die Boards mit einem Token lesen und befüllen, unter /api/v1.',
      allow: 'Öffentliche API erlauben',
      hint: 'Alle können Tokens für ihr Konto oder für ein Board anlegen und damit die REST-API nutzen, beschrieben mit OpenAPI und Swagger. Ausschalten beantwortet jeden Aufruf sofort mit 404; Tokens bleiben erhalten.',
    },
    guestLinks: {
      title: 'Gast-Links',
      description:
        'Menschen ohne Konto auf einem Board, über einen Link vom Eigentümer.',
      allow: 'Gast-Links erlauben',
      hint: 'Eigentümer können Menschen ohne Konto über einen Link mit Ablauf auf ein Board lassen. Ausschalten nimmt alle Gäste sofort vom Board; noch gültige Links funktionieren wieder, wenn du es erneut einschaltest.',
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
      publicApi: (on) =>
        on
          ? 'hat die öffentliche API eingeschaltet'
          : 'hat die öffentliche API ausgeschaltet',
      noteSize: (size) => `hat die Größe neuer Haftnotizen auf ${size} gesetzt`,
      blockedEmailDomains: 'hat die gesperrten E-Mail-Domains geändert',
      allowedEmailDomains: 'hat die erlaubten E-Mail-Domains geändert',
      videoUploadMb: (megabytes: string) =>
        `hat die größte Videodatei auf ${megabytes} MB gesetzt`,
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
    moved: (name, folder) =>
      folder === null
        ? `„${name}“ nach „Alle Boards“ verschoben.`
        : `„${name}“ nach „${folder}“ verschoben.`,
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
        `${name} auch zum Eigentümer von „${board}“ machen? ${name} kann dann alles, was du kannst: verwalten, wer Zugriff hat, Personen entfernen, auch dich, und das Board löschen. Du bleibst Eigentümer.`,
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
      tokens: {
        title: 'API-Tokens',
        explained:
          'Tokens für Skripte, Assistenten und andere Werkzeuge, die nur dieses Board erreichen, über die öffentliche API und den MCP-Server. Sie erlauben nie mehr als die Rolle der Person, die sie angelegt hat.',
        ownerExplained:
          'Als Eigentümer siehst du die Tokens aller auf diesem Board und kannst sie widerrufen.',
        none: 'Für dieses Board gibt es keine Tokens.',
        by: (name) => `von ${name}`,
        off: 'Die Administration hat die öffentliche API und Assistenten ausgeschaltet.',
        readOnlyRole: 'Als Betrachter kannst du Tokens anlegen, die nur lesen.',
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
    showMore: 'Mehr Boards zeigen',
    shown: (shown: number, total: number) => `${shown} von ${total} Boards`,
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
  guests: {
    linksTitle: 'Gast-Links',
    linksExplained:
      'Wer einen Gast-Link öffnet, kommt ohne Konto unter einem selbst gewählten Namen aufs Board, bis der Link endet. Gäste werden nie Mitglieder und können nicht reagieren, kommentieren, hochladen oder sehen, wer Zugriff hat.',
    linkFor: (role) =>
      role === 'editor' ? 'Gäste können bearbeiten' : 'Gäste können ansehen',
    copyLabel: (role) =>
      role === 'editor' ? 'Gast-Link zum Bearbeiten' : 'Gast-Link zum Ansehen',
    endsOn: (date) => `Gilt bis ${date}`,
    untilRevoked: 'Gilt, bis du ihn widerrufst',
    lifetime: 'Wie lange der Link gilt',
    lifetimes: {
      day: '1 Tag',
      week: '7 Tage',
      month: '30 Tage',
      none: 'Bis zum Widerruf',
    },
    create: (role) =>
      role === 'editor'
        ? 'Gast-Link zum Bearbeiten erstellen'
        : 'Gast-Link zum Ansehen erstellen',
    revoke: (role) =>
      role === 'editor'
        ? 'Gast-Link zum Bearbeiten widerrufen'
        : 'Gast-Link zum Ansehen widerrufen',
    guestsTitle: 'Gäste dieses Links',
    noGuests: 'Noch niemand ist beigetreten.',
    lastSeen: (date) => `zuletzt da ${date}`,
    remove: (name) => `${name} entfernen`,
    tag: 'Gast',
    pageTitle: 'Als Gast beitreten',
    invitedTo: (board) => `Du bist als Gast zu „${board}“ eingeladen.`,
    chooseTitle: 'Dem Board beitreten',
    invitedToBoard: (board) => `Du bist zu „${board}“ eingeladen.`,
    withAccount: 'Mit meinem Konto beitreten',
    withAccountHint: (name) =>
      `Als ${name}. Du wirst Mitglied und findest das Board bei deinen Boards.`,
    alreadyMember:
      'Du bist schon auf diesem Board. Es öffnet sich mit deinem Konto.',
    asGuest: 'Als Gast beitreten',
    asGuestHint: 'Unter einem Namen deiner Wahl, ohne dein Konto.',
    canEdit: 'Du kannst das Board ansehen und ändern.',
    canView: 'Du kannst das Board ansehen.',
    yourName: 'Dein Name',
    nameHint: 'Wird den anderen auf dem Board angezeigt.',
    join: 'Beitreten',
    joining: 'Trete bei…',
    nameMissing: 'Gib einen Namen ein.',
    invalid: 'Dieser Gast-Link gilt nicht mehr.',
    invalidHint: 'Bitte die Person, die ihn geschickt hat, um einen neuen.',
    boardFull:
      'Auf diesem Board sind gerade zu viele Gäste. Versuch es später noch einmal.',
    ended: 'Dein Zugang zu diesem Board ist beendet.',
    endedHint:
      'Der Link wurde widerrufen, ist abgelaufen, oder der Eigentümer hat dich entfernt.',
  },
  board: {
    colors: {
      yellow: 'Gelb',
      orange: 'Orange',
      pink: 'Rosa',
      purple: 'Lila',
      blue: 'Blau',
      green: 'Grün',
      ink: 'Schwarz',
      grey: 'Grau',
      red: 'Rot',
      white: 'Weiß',
      brown: 'Braun',
      lime: 'Hellgrün',
      teal: 'Petrol',
      cyan: 'Türkis',
      magenta: 'Magenta',
    },
    shapes: { rectangle: 'Rechteck', ellipse: 'Ellipse', diamond: 'Raute' },
    timerModes: { countdown: 'Countdown', stopwatch: 'Stoppuhr' },
    routes: { straight: 'Gerade', elbow: 'Gewinkelt', curved: 'Gebogen' },
    heads: {
      arrow: 'Pfeil',
      open: 'Offener Pfeil',
      circle: 'Kreis',
      diamond: 'Raute',
      bar: 'Strich',
      crowfoot: 'Krähenfuß',
    },
    dashes: {
      solid: 'Durchgezogen',
      dashed: 'Gestrichelt',
      dotted: 'Gepunktet',
    },
    lineWidths: { thin: 'Dünn', medium: 'Mittel', thick: 'Dick' },
    penWidths: {
      fine: 'Fein',
      medium: 'Mittel',
      bold: 'Kräftig',
      highlighter: 'Textmarker',
    },
    reactions: {
      'thumbs-up': 'Daumen hoch',
      'thumbs-down': 'Daumen runter',
      heart: 'Herz',
      party: 'Party',
      laugh: 'Lachen',
      thinking: 'Nachdenken',
    },
    parkingLabel: 'Fertig',
    inboxLabel: 'Deine Haftnotizen',
    breakout: {
      room: 'Raum',
      roomNumber: (n) => `Raum ${n}`,
      menu: 'Breakout-Räume',
      title: 'Breakout-Räume',
      intro:
        'Teile die Leute auf dem Board in Gruppen auf. Jede Gruppe arbeitet in einem Raum des Boards.',
      noRooms: 'Auf dem Board gibt es noch keine Räume.',
      createRooms: 'Räume anlegen',
      count: 'Anzahl der Räume',
      copySelection: 'Die Auswahl in jeden Raum kopieren',
      create: 'Anlegen',
      created: (count) =>
        plural('de', count, {
          one: '1 Raum angelegt',
          other: '# Räume angelegt',
        }),
      unassigned: 'In keinem Raum',
      nobody: 'Noch niemand',
      away: 'weg',
      moveTo: (name) => `Raum von ${name}`,
      noRoom: 'Kein Raum',
      shuffle: 'Mischen',
      shuffleHint: 'Alle gleichmäßig auf die Räume verteilen',
      duration: 'Dauer',
      minutes: (minutes) => `${minutes} Min.`,
      noTimer: 'Ohne Timer',
      start: 'Breakout starten',
      needsPeople: 'Teile zuerst Leute auf die Räume auf.',
      running: 'Breakout läuft',
      bringBack: 'Alle zurückholen',
      manage: 'Räume verwalten',
      goTo: 'Zu einem Raum',
      inRoom: (name) => `Du bist in ${name}`,
      backToRoom: 'Zurück in meinen Raum',
      timesUp: 'Zeit um',
      notInRoom: 'Du bist in keinem Raum',
      sentTo: (name) => `Du bist jetzt in ${name}`,
      ended: 'Der Breakout ist zu Ende',
      bar: 'Breakout',
      refused: {
        breakout_running: 'Es läuft schon ein Breakout.',
        breakout_empty: 'Teile zuerst Leute auf die Räume auf.',
        failed: 'Der Breakout ließ sich nicht ändern.',
        offline:
          'Keine Verbindung: Der Breakout lässt sich gerade nicht ändern.',
      },
    },
    tools: {
      select: 'Auswählen',
      hand: 'Ansicht verschieben',
      note: 'Haftnotiz',
      shape: 'Form',
      text: 'Text',
      pen: 'Stift',
      eraser: 'Radierer',
      arrow: 'Pfeil',
      icon: 'Emoji und Symbole',
      timer: 'Timer',
      todo: 'To-do-Liste',
      parking: 'Parkplatz',
      inbox: 'Notizen-Eingang',
      pad: 'Notizblock',
      dotpool: 'Punkte-Pool',
      mood: 'Stimmungsbarometer',
      ranking: 'Rangliste',
      wheel: 'Glücksrad',
      poll: 'Umfrage',
      table: 'Tabelle',
      timeline: 'Zeitstrahl',
      matrix: '2×2-Matrix',
      mindmap: 'Mindmap',
      room: 'Raum',
      anonymous: 'Anonymer Bereich',
      image: 'Bild',
      video: 'Video',
      link: 'Link',
    },
    table: {
      column: (n) => `Spalte ${n}`,
      row: (n) => `Zeile ${n}`,
      unnamed: 'ohne Namen',
      name: (columns, columnNames, rows, rowNames) =>
        `Tabelle mit ${plural('de', columns, { one: '1 Spalte', other: '# Spalten' })}: ${columnNames}` +
        (rows === 0
          ? ''
          : `; ${plural('de', rows, { one: '1 Zeile', other: '# Zeilen' })}: ${rowNames}`),
      sorted: (count, where) =>
        `${plural('de', count, { one: 'Eine Haftnotiz', other: '# Haftnotizen' })} einsortiert in ${where}`,
      aColumn: 'eine Spalte',
      aRow: 'eine Zeile',
      theColumn: 'die Spalte',
      theRow: 'die Zeile',
      added: (name) => `Hinzugefügt: ${name}`,
      removed: (name) => `Entfernt: ${name}`,
    },
    timeline: {
      milestone: 'Meilenstein',
      phase: 'Phase',
      today: 'Heute',
      week: (n) => `KW ${n}`,
      quarter: (n) => `Q${n}`,
      scales: {
        day: 'Tage',
        week: 'Wochen',
        month: 'Monate',
        quarter: 'Quartale',
      },
      name: (start, end, milestones, phases) =>
        `Zeitstrahl vom ${start} bis ${end}, ${plural('de', milestones, { one: '1 Meilenstein', other: '# Meilensteine' })}, ${plural('de', phases, { one: '1 Phase', other: '# Phasen' })}`,
      dated: (count, date) =>
        `${plural('de', count, { one: 'Eine Haftnotiz', other: '# Haftnotizen' })} auf den ${date} gelegt`,
      settings: 'Einstellungen des Zeitstrahls',
      start: 'Beginn',
      end: 'Ende',
      scale: 'Einteilung',
      milestones: 'Meilensteine',
      phases: 'Phasen',
      addMilestone: 'Meilenstein hinzufügen',
      addPhase: 'Phase hinzufügen',
      noMilestones: 'Noch keine Meilensteine.',
      noPhases: 'Noch keine Phasen.',
      title: 'Titel',
      date: 'Datum',
      from: 'Von',
      to: 'Bis',
      lane: 'Spur',
      laneNumber: (n) => `Spur ${n}`,
      remove: (name) => `${name} entfernen`,
    },
    matrix: {
      templates: {
        effort: {
          name: 'Aufwand / Nutzen',
          x: 'Aufwand',
          y: 'Nutzen',
          quadrants: [
            'Schnelle Erfolge',
            'Große Vorhaben',
            'Lückenfüller',
            'Zeitfresser',
          ],
        },
        urgent: {
          name: 'Dringend / wichtig',
          x: 'Dringlichkeit',
          y: 'Wichtigkeit',
          quadrants: ['Einplanen', 'Sofort erledigen', 'Streichen', 'Abgeben'],
        },
        risk: {
          name: 'Wahrscheinlichkeit / Auswirkung',
          x: 'Wahrscheinlichkeit',
          y: 'Auswirkung',
          quadrants: [
            'Beobachten',
            'Sofort handeln',
            'Hinnehmen',
            'Verringern',
          ],
        },
        blank: {
          name: 'Leer',
          x: 'Achse 1',
          y: 'Achse 2',
        },
      },
      where: ['oben links', 'oben rechts', 'unten links', 'unten rechts'],
      untitled: 'ohne Titel',
      quadrant: (where, title, count) =>
        `${where}: ${title}, ${plural('de', count, { one: '1 Haftnotiz', other: '# Haftnotizen' })}`,
      name: (x, y, quadrants) =>
        `2×2-Matrix, ${x} nach rechts, ${y} nach oben; ${quadrants}`,
    },
    comments: {
      refusals: {
        too_many_comments:
          'Dieses Element hat schon so viele Kommentare, wie es haben kann.',
        forbidden:
          'Nur wer einen Kommentar geschrieben hat und der Eigentümer des Boards können ihn löschen.',
      },
    },
    announce: {
      wheelPicked: (text) => `Das Glücksrad hat ${text} gezogen.`,
      pasted: (count) =>
        plural('de', count, {
          one: '1 Element eingefügt.',
          other: '# Elemente eingefügt.',
        }),
      copied: (count) =>
        plural('de', count, {
          one: '1 Element kopiert.',
          other: '# Elemente kopiert.',
        }),
      imagesNotPasted:
        'Die Bilder konnten nicht in dieses Board eingefügt werden.',
      pastedWithoutImages:
        'Ohne die Bilder eingefügt, die nicht in dieses Board kopiert werden konnten.',
      connected: (count) =>
        plural('de', count, {
          one: 'Mit einem Pfeil verbunden.',
          other: 'Mit # Pfeilen verbunden.',
        }),
      locked: 'Gesperrt',
      unlocked: 'Entsperrt',
      deleted: (count) =>
        plural('de', count, { one: 'Gelöscht', other: '# Elemente gelöscht' }),
      focus: (description, at, of, selected) =>
        `${description}, ${at} von ${of}${selected ? ', ausgewählt' : ''}`,
      selected: (count) =>
        plural('de', count, {
          one: 'Ausgewählt',
          other: 'Ausgewählt, insgesamt # Elemente',
        }),
      notSelected: (count) =>
        count === 0
          ? 'Nicht ausgewählt'
          : plural('de', count, {
              one: 'Nicht ausgewählt, 1 Element bleibt ausgewählt',
              other: 'Nicht ausgewählt, # Elemente bleiben ausgewählt',
            }),
      aligned: {
        left: 'Links ausgerichtet',
        centerX: 'Horizontal mittig ausgerichtet',
        right: 'Rechts ausgerichtet',
        top: 'Oben ausgerichtet',
        centerY: 'Vertikal mittig ausgerichtet',
        bottom: 'Unten ausgerichtet',
      },
      distributedX: 'Horizontal verteilt',
      distributedY: 'Vertikal verteilt',
      imagesPlaced: (count) =>
        plural('de', count, {
          one: 'Bild platziert',
          other: '# Bilder platziert',
        }),
      pastedImage: 'Bild eingefügt',
      stacked: (count) =>
        plural('de', count, {
          one: 'Eine Haftnotiz gestapelt',
          other: '# Haftnotizen gestapelt',
        }),
      spread: (count) =>
        plural('de', count, {
          one: '1 Haftnotiz ausgebreitet',
          other: '# Haftnotizen ausgebreitet',
        }),
      tookTop: 'Oberste Haftnotiz vom Stapel genommen',
      grouped: (count) => `${count} Elemente gruppiert`,
      ungrouped: 'Gruppierung aufgehoben',
      inboxOffline:
        'Der Eingang kann wieder geöffnet werden, sobald das Board verbunden ist.',
      commentsOffline:
        'Kommentare können geschrieben und gelöscht werden, sobald das Board verbunden ist.',
      commentFailed: 'Der Kommentar konnte nicht gespeichert werden.',
      inboxFailed: 'Der Eingang konnte nicht geöffnet oder geschlossen werden.',
      timesUp: (label) => (label === '' ? 'Zeit um' : `Zeit um: ${label}`),
      stoppedFollowing: (name) => `Du folgst ${name} nicht mehr.`,
      followsYou: (name) => `${name} folgt deiner Ansicht.`,
      tooManyReactions: (count) =>
        `Diese Haftnotiz hat schon ${count} verschiedene Reaktionen, so viele, wie sie zeigen kann.`,
      todoToggled: (text, done) =>
        `${text || 'Eintrag'} ${done ? 'erledigt' : 'nicht erledigt'}`,
      chooseFirst: 'Wähle zuerst ein Emoji oder ein Symbol aus',
      linkPlaced: 'Link-Karte platziert',
      linkChanged: 'Link geändert',
      videoPlaced: 'Video platziert',
      listFull: (count) => `Eine Liste hat höchstens ${count} Einträge`,
      chosen: (name) =>
        `${name} ausgewählt. Klicke auf das Board, um es zu platzieren.`,
      linkCopied: 'Link kopiert',
      timerRefusals: {
        timer_exists: 'Es läuft schon ein Timer.',
        forbidden: 'Nur Bearbeiter können den Timer bedienen.',
      },
      timerOffline:
        'Der Timer kann wieder bedient werden, sobald das Board verbunden ist.',
      timersOffline:
        'Timer können wieder bedient werden, sobald das Board verbunden ist.',
      videosOffline:
        'Videos können wieder bedient werden, sobald das Board verbunden ist.',
      timerFailed: 'Der Timer konnte nicht geändert werden.',
      videoFailed: 'Das Video konnte nicht gesteuert werden.',
    },
    you: 'Du',
    reading: {
      locked: (described) => `${described}, gesperrt`,
      noteWithDrawing: (color) => `Haftnotiz in ${color} mit Zeichnung`,
      note: (color) => `Haftnotiz in ${color}`,
      shape: (color, shape) => `${shape} in ${color}`,
      text: 'Text',
      drawing: (color) => `Zeichnung in ${color}`,
      arrow: 'Pfeil',
      line: 'Linie',
      icon: (color, icon) => `Symbol „${icon}“ in ${color}`,
      emoji: (emoji) => `Emoji ${emoji}`,
      image: 'Bild',
      link: (site) => `Link zu ${site}`,
      video: (provider) => `${provider}-Video`,
      timer: (color, mode) => `${mode} in ${color}`,
      centre: 'Mitte der Mindmap',
      inName: (mode) => mode,
      topic: 'Thema',
      parking: (color) => `Parkplatz in ${color}`,
      inbox: (color) => `Notizen-Eingang in ${color}`,
      pad: (color) => `Notizblock in ${color}`,
      mood: (count, average, named) =>
        `Stimmungsbarometer, ${named ? 'mit Namen' : 'anonym'}, ${plural('de', count, { one: '1 Antwort', other: '# Antworten' })}${average === null ? '' : `, Durchschnitt ${average} von 100`}`,
      ranking: (color, title, count, first) =>
        `Rangliste in ${color}${title === '' ? '' : ` „${title}“`}, ${plural('de', count, { one: '1 Eintrag', other: '# Einträge' })}${first === '' ? '' : `, vorne: ${first}`}`,
      poll: (question, count, leading, named, closed) =>
        `Umfrage „${question}“, ${named ? 'mit Namen' : 'anonym'}, ${plural('de', count, { one: '1 Stimme', other: '# Stimmen' })}${leading === null ? '' : `, vorn: ${leading}`}${closed ? ', geschlossen' : ''}`,
      dotPool: (colors, named) =>
        `Punkte-Pool (${colors}), ${named ? 'mit Namen' : 'anonym'}`,
      wheel: (count, pick) =>
        `Glücksrad, ${plural('de', count, { one: '1 Eintrag', other: '# Einträge' })}${pick === undefined ? '' : `, zuletzt gezogen: ${pick}`}`,
      dot: (color, name) =>
        `Punkt in ${color}${name === undefined ? '' : ` von ${name}`}`,
      room: (color, name) => `Raum in ${color} „${name}“`,
      anonymousArea: (color, name) => `Anonymer Bereich in ${color} „${name}“`,
      todo: (color, progress) =>
        `To-do-Liste in ${color}${progress === '' ? '' : `, ${progress} erledigt`}`,
      level: (depth) => `Ebene ${depth}`,
      children: (count) =>
        count === 0
          ? 'keine Unterthemen'
          : plural('de', count, {
              one: '1 Unterthema',
              other: '# Unterthemen',
            }),
      folded: (hidden) => `eingeklappt, ${hidden} verborgen`,
      quoted: (kind, text) => `${kind} „${text}“`,
      between: (kind, start, end) => `${kind} zwischen ${start} und ${end}`,
      fromTo: (kind, start, end) =>
        [kind, start && `von ${start}`, end && `nach ${end}`]
          .filter(Boolean)
          .join(' '),
      nothingSelected: 'Nichts ausgewählt',
      oneSelected: (described) => `${described}, ausgewählt`,
      manySelected: (count) => `${count} Elemente ausgewählt`,
    },
    timer: {
      notStarted: 'nicht gestartet',
      setTo: (time) => `gestellt auf ${time}`,
      timesUp: 'Zeit um',
      left: (time, paused) => `noch ${time}${paused ? ', pausiert' : ''}`,
      counted: (time, paused) => `${time}${paused ? ', pausiert' : ''}`,
    },
    ranking: {
      mine: 'Meine',
      result: 'Ergebnis',
      ownHint: 'Zieh Einträge in deine eigene Reihenfolge',
      sortedCount: (count) =>
        count === 0
          ? 'Noch hat niemand sortiert'
          : plural('de', count, {
              one: '1 Person hat sortiert',
              other: '# Personen haben sortiert',
            }),
      sortedBy: (names) => `Sortiert von ${names}`,
      label: (title) => (title === '' ? 'Rangliste' : `Rangliste ${title}`),
      editing: (ranking) => `${ranking} bearbeiten`,
      titleField: 'Titel der Rangliste',
      entry: (place) => `Platz ${place}`,
      emptyEntry: 'Leerer Eintrag',
      moveHint: 'Zum Verschieben ziehen, oder Alt + Pfeiltasten',
      move: (entry) => `${entry === '' ? 'Eintrag' : entry} verschieben`,
      frozen: 'Eingefroren',
      settings: 'Einstellungen der Rangliste',
      own: 'Jede Person sortiert selbst',
      ownOn:
        'Jede Person sortiert ihre eigene Reihenfolge; die Rangliste zeigt das Ergebnis.',
      ownOff: 'Alle sortieren eine gemeinsame Liste.',
      names: 'Namen zeigen',
      namesOn: 'Das Ergebnis nennt, wer sortiert hat.',
      namesOff: 'Niemand sieht, wer wie sortiert hat.',
      top: 'Hervorgehobene Plätze',
      fewer: 'Weniger Plätze hervorheben',
      more: 'Mehr Plätze hervorheben',
      freeze: 'Reihenfolge einfrieren',
      thaw: 'Reihenfolge auftauen',
      showMine: 'Meine Reihenfolge zeigen',
      showResult: 'Ergebnis zeigen',
      unrank: 'Meine Reihenfolge zurücknehmen',
      clear: 'Alle Reihenfolgen zurücknehmen',
      addEntry: 'Eintrag hinzufügen',
      full: (max) => `Eine Rangliste fasst höchstens ${max} Einträge.`,
      moved: (entry, place) =>
        `${entry === '' ? 'Eintrag' : entry} auf Platz ${place} verschoben`,
      added: (entry) =>
        `${entry === '' ? 'Haftnotiz' : entry} in die Rangliste übernommen`,
      average: (average) => `durchschnittlicher Platz ${average}`,
    },
    todo: {
      progress: (done, total, hidden) =>
        total === 0
          ? ''
          : `${done} von ${total}` +
            (hidden > 0 ? ` · ${hidden} verborgen` : ''),
    },
    poll: {
      newQuestion: 'Frage?',
      yes: 'Ja',
      no: 'Nein',
      votes: (count) =>
        plural('de', count, { one: '1 Stimme', other: '# Stimmen' }),
      result: (count, percent) =>
        `${plural('de', count, { one: '1 Stimme', other: '# Stimmen' })}, ${percent}`,
      closed: 'Geschlossen',
      votedBy: (names) => `Gewählt von ${names}`,
      yourChoice: 'Deine Wahl',
      settings: 'Umfrage-Einstellungen',
      question: 'Frage',
      answers: 'Antworten',
      answer: (n) => `Antwort ${n}`,
      addAnswer: 'Antwort hinzufügen',
      removeAnswer: (n) => `Antwort ${n} entfernen`,
      multi: 'Mehrere Antworten pro Person',
      names: 'Zeigen, wer gewählt hat',
      namesOn: 'Jede Antwort zeigt, wer sie gewählt hat.',
      namesOff: 'Niemand sieht, wer was gewählt hat.',
      hide: 'Ergebnis verbergen',
      hideOn:
        'Nur die Zahl der Stimmen ist zu sehen, bis du das Ergebnis zeigst.',
      hideOff: 'Alle sehen das Ergebnis, während abgestimmt wird.',
      close: 'Umfrage schließen',
      open: 'Umfrage wieder öffnen',
      restart: 'Neu starten',
      yourVote: 'Deine Stimme',
      closedHint: 'Die Umfrage ist geschlossen: Niemand kann abstimmen.',
    },
    menu: {
      board: 'Board',
      selection: 'Auswahl',
      selectAll: 'Alles auswählen',
      selectSeveral: 'Mehrere auswählen',
      editLabel: 'Beschriftung bearbeiten',
      unparkAll: 'Alle ausparken',
      duplicate: 'Duplizieren',
      toFront: 'In den Vordergrund',
      toBack: 'In den Hintergrund',
      connect: 'Mit Pfeilen verbinden',
      rotate: 'Um 90° drehen',
      straighten: 'Gerade ausrichten',
      tearOff: 'Haftnotiz abreißen',
      takeDot: 'Punkt nehmen',
      stack: 'Stapeln',
      takeTop: 'Oberste Haftnotiz nehmen',
      spreadRow: 'In einer Reihe ausbreiten',
      spreadGrid: 'In einem Raster ausbreiten',
      group: 'Gruppieren',
      ungroup: 'Gruppierung aufheben',
      lock: 'Sperren',
      unlock: 'Entsperren',
      delete: 'Löschen',
      align: {
        left: 'Links ausrichten',
        centerX: 'Horizontal mittig ausrichten',
        right: 'Rechts ausrichten',
        top: 'Oben ausrichten',
        centerY: 'Vertikal mittig ausrichten',
        bottom: 'Unten ausrichten',
      },
      distribute: {
        x: 'Horizontal verteilen',
        y: 'Vertikal verteilen',
      },
    },
    bar: {
      colour: 'Farbe',
      shapeColour: 'Farbe der Form',
      timerColour: 'Farbe des Timers',
      iconColour: 'Farbe des Symbols',
      comments: (count) =>
        count === 0 ? 'Kommentare' : `Kommentare (${count})`,
      editLink: 'Link bearbeiten',
      playTogether: 'Für alle abspielen',
      dotPool: 'Einstellungen des Punkte-Pools',
      dotColours: 'Farben der Punkte',
      dotColoursHint: 'Bis zu sechs.',
      dotNames: 'Namen an den Punkten zeigen',
      dotNamesOn: 'Jeder Punkt zeigt, wer ihn gesetzt hat.',
      dotNamesOff: 'Niemand sieht, wer welchen Punkt gesetzt hat.',
      moodSettings: 'Einstellungen des Stimmungsbarometers',
      moodMine: 'Dein Regler',
      moodNotYet: 'Noch nicht gesetzt',
      moodOf: 'von 100',
      moodUnset: 'Meinen Regler zurücknehmen',
      moodClear: 'Alle Regler zurücknehmen',
      moodNames: 'Namen an den Reglern zeigen',
      moodNamesOn: 'Jeder Regler zeigt, wem er gehört.',
      moodNamesOff: 'Niemand sieht, wem welcher Regler gehört.',
      moodHint: 'Tippe auf die Skala, um deinen Regler zu setzen',
      wheelSettings: 'Einstellungen des Glücksrads',
      wheelEntries: 'Einträge',
      wheelEntriesHint: 'Einer pro Zeile, bis zu 100.',
      wheelPeople: 'Personen auf dem Board hinzufügen',
      wheelNotes: (count) =>
        plural('de', count, {
          one: 'Die ausgewählte Haftnotiz hinzufügen',
          other: 'Die # ausgewählten Haftnotizen hinzufügen',
        }),
      wheelOnce: 'Jeden nur einmal',
      wheelOnceOn: 'Gezogenes fällt raus, bis du neu startest.',
      wheelOnceOff: 'Jeder Eintrag kann wieder drankommen.',
      wheelSpin: 'Drehen',
      wheelReset: 'Neu starten',
      wheelLeft: (left, all) => `${left} von ${all} übrig`,
      wheelTap: 'Tippe auf die Mitte zum Drehen',
      wheelEmpty: 'Füge Einträge hinzu, um zu drehen',
      wheelAllPicked: 'Alles wurde gezogen',
      matrixSettings: 'Einstellungen der Matrix',
      matrixTemplate: 'Vorlage',
      matrixTemplateHint:
        'Setzt Achsen, Titel und Farben. Die Haftnotizen bleiben, wo sie sind.',
      matrixCounts: 'Anzahl zeigen',
      matrixCountsHint:
        'Jeder Quadrant zeigt, wie viele Haftnotizen in ihm liegen.',
      textSize: 'Textgröße',
      showDone: 'Erledigte zeigen',
      hideDone: 'Erledigte ausblenden',
      defaultSize: 'Standardgröße',
      spreadOut: 'Ausbreiten',
      react: 'Reagieren',
      reactions: 'Reaktionen',
      moreEmoji: 'Mehr Emoji…',
      reactWith: 'Mit einem Emoji reagieren',
      editText: 'Text bearbeiten',
      mark: 'Markierung',
      marks: 'Markierungen',
      moreMarks: 'Mehr Emoji und Icons…',
      removeMark: 'Markierung entfernen',
      markWith: 'Mit einem Emoji oder Icon markieren',
      markNames: {
        plus: 'Plus',
        minus: 'Minus',
        thumbsUp: 'Daumen hoch',
        thumbsDown: 'Daumen runter',
        check: 'Haken',
        cross: 'Kreuz',
        question: 'Fragezeichen',
        star: 'Stern',
        warning: 'Warnung',
        idea: 'Idee',
      },
    },
    island: {
      boardMenu: ', Board-Menü',
      background: 'Hintergrund',
      grid: 'Raster',
      plain: 'Leer',
      timer: 'Timer',
      exportImage: 'Als Bild exportieren',
      exportPdf: 'Als PDF exportieren…',
      resultsPdf: 'Ergebnisdokument (PDF)…',
      exportFile: 'Als Boardcraft-Datei exportieren',
      snapping: 'Einrasten',
      snapGrid: 'Am Raster einrasten',
      noGrid: 'Dieses Board zeigt kein Raster.',
      snapElements: 'An Elementen einrasten',
      snapsBoth: 'Rastet am Raster und an Elementen ein',
      snapsGrid: 'Rastet nur am Raster ein',
      snapsElements: 'Rastet nur an Elementen ein',
      snapsOff: 'Aus',
    },
    history: {
      of: (name) => `Verlauf von ${name}`,
      back: 'Zurück zum Board',
      loading: 'Verlauf wird geladen…',
      empty:
        'Dieses Board hat noch keinen Verlauf. Er beginnt mit der nächsten Änderung.',
      gap: 'Während der Verlauf aus war',
      guest: 'Ein Gast oder ein gelöschtes Konto',
      somebody: 'Jemand',
      title: 'Zeitmaschine',
      stepBack: 'Schritt zurück',
      stepForward: 'Schritt vor',
      pause: 'Pause',
      play: 'Abspielen',
      step: 'Schritt',
      stepOf: (position, total) => `Schritt ${position} von ${total}`,
      start: 'Anfang',
      speed: 'Geschwindigkeit',
      restore: 'Diesen Stand wiederherstellen',
      restoreTitle: 'Diesen Stand wiederherstellen?',
      restoreExplained:
        'Das Board sieht dann für alle so aus wie bei diesem Schritt.',
    },
    editor: {
      label: 'Beschriftung',
      columnName: 'Name der Spalte',
      rowName: 'Name der Zeile',
      quadrantTitle: 'Titel des Quadranten',
      axisName: 'Name der Achse',
      list: (title) => (title === '' ? 'To-do-Liste' : `To-do-Liste ${title}`),
      editing: (list) => `${list} bearbeiten`,
      emptyEntry: 'Leerer Eintrag',
      listTitle: 'Titel der Liste',
      title: 'Titel',
      move: (entry) => `${entry === '' ? 'Eintrag' : entry} verschieben`,
      dragHint: 'Zum Verschieben ziehen, oder Alt + Pfeiltasten',
      entry: (n) => `Eintrag ${n}`,
    },
    inbox: {
      underAMinute: 'weniger als eine Minute übrig',
      left: (hours, minutes) =>
        hours === 0
          ? `noch ${minutes} min`
          : minutes === 0
            ? `noch ${hours} h`
            : `noch ${hours} h ${minutes} min`,
      minutes: (n) => `${n} min`,
      hours: (n) => `${n} h`,
      day: '1 Tag',
      fallbackName: 'Notizen-Eingang',
      closed: 'Für Gäste geschlossen',
      scan: (left) => `Scannen, um eine Haftnotiz zu schicken · ${left}`,
      howLong: 'Wie lange',
      openFor: (name, duration) => `${name} für ${duration} für Gäste öffnen`,
      open: 'Für Gäste öffnen',
      copyLink: 'Link kopieren',
      qr: (name) => `QR-Code, um Haftnotizen an ${name} zu schicken`,
      qrClosed: 'Geschlossen',
      close: (name) => `${name} schließen`,
    },
    commentsPanel: {
      title: 'Kommentare',
      close: 'Kommentare schließen',
      none: 'Noch keine Kommentare.',
      deleteBy: (name) => `Kommentar von ${name} löschen`,
      delete: 'Kommentar löschen',
      write: 'Kommentar schreiben',
      placeholder: 'Schreib einen Kommentar…',
      send: 'Kommentieren',
    },
    parking: {
      lot: 'Parkplatz',
      parkedIn: (lot) => `Geparkt in ${lot}`,
      nobody: 'Noch niemand geparkt',
      count: (done, total) => `${done} von ${total} fertig`,
      parkMe: 'Mich parken',
      unparkMe: 'Mich ausparken',
      youUnpark: 'Du, geparkt: ausparken',
      away: '(weg)',
    },
    timerUi: {
      board: 'Board-Timer',
      paused: 'Pausiert',
      startedBy: (name) => `Gestartet von ${name}`,
      startedByPrefix: 'Gestartet von ',
      resume: 'Fortsetzen',
      stop: 'Stoppen',
      endSound: 'Ton am Ende',
      dialogDescription: 'Ein Countdown, den alle auf diesem Board sehen.',
      presets: 'Vorgaben',
      ownTime: 'Eigene Zeit',
      minutes: 'Minuten',
      seconds: 'Sekunden',
      start: 'Starten',
      range: 'Wähle eine Zeit von 5 Sekunden bis 3 Stunden.',
      settings: 'Timer-Einstellungen',
      labelExample: 'Gruppe A',
      mode: 'Modus',
      time: 'Zeit',
      resets: 'Ein neuer Modus oder eine neue Zeit setzt den Timer zurück.',
      sound: 'Ton des Timers',
      fallbackName: 'Timer',
      reset: 'Zurücksetzen',
      addMinute: '+1 min',
      command: (action, label) => `${action}: ${label}`,
    },
    people: {
      reconnecting: 'Verbinde neu…',
      list: 'Personen auf diesem Board',
      you: (name) => `${name} (du)`,
      follow: (name) => `${name} folgen`,
      stopFollowing: (name) => `${name} nicht mehr folgen`,
      following: (name) => `Du folgst ${name}`,
      share: 'Teilen',
    },
    video: {
      name: (title, provider) =>
        title === '' ? `${provider}-Video` : `${title} (${provider})`,
      play: (name) => `${name} abspielen`,
      playTogether: (name) => `${name} für alle abspielen`,
      pauseTogether: (name) => `${name} für alle pausieren`,
      close: (name) => `${name} schließen`,
      together: (name) => `${name}, für alle abgespielt`,
      position: (name) => `Position in ${name}`,
      soundOn: 'Ton einschalten',
      unmute: (name) => `Ton von ${name} einschalten`,
      mute: (name) => `${name} stummschalten`,
      onlyProviders: 'Nur Videos von YouTube und Vimeo können gezeigt werden.',
      dialogDescription:
        'Füge einen Link zu einem Video auf YouTube oder Vimeo ein. Von dort wird erst etwas geladen, wenn jemand es abspielt.',
      link: 'Link',
      add: 'Video hinzufügen',
      fileSource: 'Videodatei',
      dialogDescriptionWithFiles:
        'Füge einen Link zu einem Video auf YouTube oder Vimeo ein oder lade eine eigene MP4- oder WebM-Datei hoch.',
      orFile: 'Oder lade eine Videodatei hoch',
      chooseFile: 'Videodatei',
      fileHint: (megabytes: number) =>
        `MP4 oder WebM, höchstens ${megabytes} MB. Ein Standbild daraus wird sein Vorschaubild.`,
      upload: 'Video hochladen',
      uploading: (percent: number) => `Wird hochgeladen … ${percent} %`,
      uploadProgress: 'Fortschritt des Hochladens',
      tooLarge: (megabytes: number) =>
        `Das Video ist größer als ${megabytes} MB.`,
      notPlayable:
        'Dieser Browser kann die Datei nicht abspielen. Nur MP4- und WebM-Videos werden angenommen.',
      cannotPlayHere: 'Dieses Video kann hier nicht abgespielt werden.',
      dropHint: 'Lass eine Videodatei los, um sie hochzuladen',
    },
    link: {
      open: (name) => `${name} in neuem Tab öffnen`,
      openShort: 'Link öffnen',
      onlyWeb:
        'Nur Webadressen, die mit http:// oder https:// beginnen, können hinzugefügt werden.',
      dialogDescription:
        'Füge die Adresse einer Webseite ein. Boardcraft liest einmal ihren Titel, ihre Beschreibung und ihr Vorschaubild; dein Browser lädt die Seite nicht.',
      address: 'Adresse',
      add: 'Link hinzufügen',
      editTitle: 'Link bearbeiten',
      reading: 'Seite wird gelesen …',
    },
    pdf: {
      title: 'Als PDF exportieren',
      paper: 'Papier',
      papers: {
        fit: 'Das ganze Board auf einer Seite',
        a4: 'A4',
        a3: 'A3',
        letter: 'Letter',
      },
      orientation: 'Ausrichtung',
      landscape: 'Querformat',
      portrait: 'Hochformat',
      split:
        'Das Board wird in seiner eigenen Größe gedruckt und auf so viele Seiten verteilt, wie es braucht, höchstens 64.',
      print: 'Druckdialog öffnen',
      failed: 'Das PDF konnte nicht erstellt werden.',
    },
    picker: {
      emoji: 'Emoji',
      searchEmoji: 'Emoji suchen',
      loadingEmoji: 'Emoji werden geladen…',
      emojiFailed: 'Die Emoji konnten nicht geladen werden.',
      noEmoji: 'Kein Emoji gefunden',
      allEmoji: 'Alle Emoji',
      icons: 'Symbole',
      searchIcons: 'Symbole suchen',
      loadingIcons: 'Symbole werden geladen…',
      iconsFailed: 'Die Symbole konnten nicht geladen werden.',
      noIcon: 'Kein Symbol gefunden',
      allIcons: 'Alle Symbole',
      results: 'Ergebnisse',
      recent: 'Zuletzt benutzt',
      reactHint: 'Wähle ein Emoji für deine Reaktion.',
      markHint: 'Wähle ein Emoji oder ein Icon für das Thema.',
      emojiHint: 'Wähle ein Emoji und klicke dann auf das Board.',
      iconHint: 'Wähle ein Symbol und klicke dann auf das Board.',
      place: (emoji) => `Klicke auf das Board, um ${emoji} zu platzieren.`,
      placeQuoted: (icon) =>
        `Klicke auf das Board, um „${icon}“ zu platzieren.`,
      kind: 'Art',
      category: 'Kategorie',
      allCategories: 'Alle Kategorien',
      opacity: 'Deckkraft',
      noFill: 'Keine Füllung',
      head: (end) => (end === 'start' ? 'Spitze am Anfang' : 'Spitze am Ende'),
      none: 'Keine',
      style: 'Stil',
      width: 'Breite',
      form: 'Form',
      skinTone: 'Hautfarbe',
      skinTones: {
        0: 'Keine Hautfarbe',
        1: 'Helle Hautfarbe',
        2: 'Mittelhelle Hautfarbe',
        3: 'Mittlere Hautfarbe',
        4: 'Mitteldunkle Hautfarbe',
        5: 'Dunkle Hautfarbe',
      },
    },
    tableControls: {
      'add-column': 'Spalte hinzufügen',
      'add-row': 'Zeile hinzufügen',
      'remove-column': 'Diese Spalte entfernen',
      'remove-row': 'Diese Zeile entfernen',
    },
    mindmap: {
      addChild: 'Unterthema hinzufügen (Tab)',
      addBelow: 'Thema darunter hinzufügen (Enter)',
    },
    minimap: {
      name: 'Übersichtskarte',
      description:
        'Eine Übersicht über das ganze Board. Ein Druck darauf bewegt die Ansicht dorthin.',
    },
    words: {
      content: 'Inhalt des Boards',
      empty: 'Auf diesem Board ist noch nichts.',
    },
    canvas: {
      description:
        'Das Board. Elemente werden mit einem Zeiger erstellt, verschoben und in der Größe geändert. Tab und Umschalt+Tab gehen in Lesereihenfolge von Element zu Element, und die Leertaste nimmt das Element in die Auswahl auf oder aus ihr heraus. Strg oder Befehl mit A wählt alles aus, was nicht gesperrt ist. Die Pfeiltasten verschieben die Auswahl, Enter bearbeitet ihren Text, Entf entfernt sie, Strg oder Befehl mit Umschalt und L sperrt oder entsperrt sie, und Umschalt+F10 oder die Kontextmenütaste öffnet ihr Menü, das sie dupliziert, anordnet, ausrichtet und verteilt. Sind mehrere Elemente ausgewählt, verbindet das Menü sie mit Pfeilen in der Reihenfolge, in der sie ausgewählt wurden, und Alt+Umschalt mit einer Pfeiltaste fügt neben dem einen ausgewählten Element eine verbundene Kopie hinzu. Ein Doppelpunkt, gefolgt vom Namen eines Emoji, und Enter platzieren dieses Emoji. Es folgt eine Liste von allem, was auf dem Board ist.',
    },
    screen: {
      loading: 'Board wird geladen…',
      dismiss: 'Schließen',
      imageFailed: 'Das Bild konnte nicht erstellt werden.',
      notFound: 'Board nicht gefunden',
      notFoundExplained:
        'Dieses Board gibt es nicht, oder du bist kein Mitglied davon.',
    },
    toolbar: {
      twoRows: 'Zwei Zeilen',
      twoColumns: 'Zwei Spalten',
      noRoomForOneRow:
        'Eine Zeile passt nicht ins Fenster, darum bleibt die Werkzeugleiste zweizeilig',
      noRoomForOneColumn:
        'Eine Spalte passt nicht ins Fenster, darum bleibt die Werkzeugleiste zweispaltig',
      tools: 'Werkzeuge',
      move: 'Werkzeugleiste verschieben',
      moveHint:
        'Irgendwohin ziehen, Doppelklick setzt zurück; Pfeiltasten legen sie an einen Rand',
      more: 'Weitere Werkzeuge',
      customize: 'Werkzeugleiste anpassen…',
      noteColour: 'Farbe der Haftnotiz',
      penColour: 'Farbe des Stifts',
      penWidth: 'Stärke des Stifts',
      stylusOnly: 'Nur der Eingabestift zeichnet',
    },
    zoom: {
      island: 'Verlauf und Zoom',
      undo: 'Rückgängig',
      redo: 'Wiederholen',
      out: 'Verkleinern',
      in: 'Vergrößern',
      reset: 'Zurück auf 100 %',
      level: (percent) => `Zoom ${percent} %, zurück auf 100 %`,
    },
    customizer: {
      title: 'Werkzeugleiste anpassen',
      description:
        'Wähle, welche Werkzeuge in der Werkzeugleiste stehen und in welcher Reihenfolge. Die anderen bleiben im Menü „Weitere Werkzeuge“ und behalten ihre Tasten. Die Auswahl wird mit deinem Konto gespeichert.',
      buttons: 'Knöpfe der Werkzeugleiste',
      reset: 'Auf Standard zurücksetzen',
      saveFailed: 'Die Werkzeugleiste konnte nicht gespeichert werden.',
      resetFailed: 'Die Werkzeugleiste konnte nicht zurückgesetzt werden.',
      isReset: 'Die Werkzeugleiste ist wieder im Standard.',
      shown: (name) => `${name} steht in der Werkzeugleiste.`,
      hidden: (name) => `${name} steht im Menü „Weitere Werkzeuge“.`,
      show: (name) => `${name} in der Werkzeugleiste zeigen`,
      up: (name) => `${name} nach oben verschieben`,
      down: (name) => `${name} nach unten verschieben`,
    },
  },
  guest: {
    closed: 'Dieser Eingang ist geschlossen',
    closedHint:
      'Bitte die Leute am Board, ihn wieder zu öffnen, und scanne den neuen Code.',
    offline: 'Keine Verbindung',
    offlineHint: 'Prüfe die Verbindung deines Handys und lade die Seite neu.',
    sendingAs: (name) =>
      name === '' ? 'Du schickst ohne Namen.' : `Du schickst als ${name}.`,
    change: 'Ändern',
    note: 'Deine Haftnotiz',
    placeholder: 'Schreib eine Notiz…',
    sending: 'Wird geschickt…',
    send: 'Schicken',
    sent: (count) =>
      count === 0
        ? ''
        : plural('de', count, {
            one: '1 Haftnotiz geschickt',
            other: '# Haftnotizen geschickt',
          }),
    done: 'Fertig',
    name: 'Dein Name, auf deinen Haftnotizen gezeigt (freiwillig)',
    continue: 'Weiter',
    skip: 'Überspringen',
    problems: {
      failed:
        'Die Haftnotiz konnte nicht geschickt werden. Versuch es noch einmal.',
      closed:
        'Dieser Eingang ist geschlossen. Deine Haftnotiz wurde nicht geschickt.',
      tooFast: (seconds) =>
        `Nicht so schnell: Warte ${seconds} Sekunden und schick sie noch einmal.`,
      inboxFull: 'Dieser Eingang nimmt keine Haftnotizen mehr an.',
      boardFull: 'Das Board ist voll und nimmt keine Haftnotizen mehr an.',
      unreachable:
        'Keine Verbindung. Deine Haftnotiz ist noch da; schick sie noch einmal.',
    },
  },
  timer: {
    units: {
      hours: (n) => plural('de', n, { one: '1 Stunde', other: '# Stunden' }),
      minutes: (n) => plural('de', n, { one: '1 Minute', other: '# Minuten' }),
      seconds: (n) =>
        plural('de', n, { one: '1 Sekunde', other: '# Sekunden' }),
    },
  },
  highlight: {
    menu: 'Allen zeigen',
    sent: 'Allen auf dem Board gezeigt',
    title: (name) => `${name} möchte dir etwas zeigen`,
    count: (count) =>
      plural('de', count, { one: '1 Element', other: '# Elemente' }),
    jump: 'Hinspringen',
    dismiss: 'Abbrechen',
    you: 'Du',
  },
  bring: {
    actions: (name) => `Aktionen für ${name}`,
    one: (name) => `${name} zu mir holen`,
    everyone: 'Alle zu mir holen',
    broughtOne: (name) => `${name} zu deiner Ansicht geholt.`,
    broughtMany: (count) =>
      plural('de', count, {
        one: '1 Person zu deiner Ansicht geholt.',
        other: '# Personen zu deiner Ansicht geholt.',
      }),
    title: (name) => `${name} hat dich zu sich geholt`,
    hint: 'Du folgst der Ansicht, bis du dich selbst bewegst.',
    back: 'Zurück',
    ok: 'OK',
  },
  assistant: {
    today: 'Heute',
    yesterday: 'Gestern',
    button: 'KI-Assistent',
    close: 'Assistent schließen',
    title: 'KI-Assistent',
    clear: 'Neues Gespräch',
    name: 'Assistent',
    you: 'Du',
    log: 'Gespräch mit dem Assistenten',
    write: 'Beschreibe, was du möchtest',
    placeholder: 'Beschreibe, was du auf dem Board möchtest…',
    send: 'Senden',
    stop: 'Stopp',
    working: 'Arbeitet…',
    stopped: 'Gestoppt.',
    undoHint: 'Rückgängig nimmt eine ganze Anfrage zurück.',
    setUp:
      'Der Assistent braucht einen API-Schlüssel. Hinterlege einen für dieses Board in den Einstellungen.',
    setUpAction: 'Board-Einstellungen öffnen',
    gone: 'Der Assistent ist auf diesem Board nicht mehr verfügbar.',
    privacy: (provider) =>
      `Deine Anfragen, angehängte Bilder und der Inhalt dieses Boards samt Chat, Kommentaren und den Namen der Personen darauf werden an ${provider} gesendet und dort beantwortet.`,
    privacyOwn: (address) =>
      `Deine Anfragen, angehängte Bilder und der Inhalt dieses Boards samt Chat, Kommentaren und den Namen der Personen darauf werden an den KI-Server unter ${address} gesendet.`,
    privacyKept:
      'Dein Verlauf wird 30 Tage für dich aufbewahrt. Nur du kannst ihn sehen; du kannst ihn jederzeit löschen.',
    speak: 'Anfrage sprechen',
    stopSpeaking: 'Aufnahme beenden',
    cancelSpeaking: 'Aufnahme verwerfen',
    recording: (time) => `Aufnahme ${time}`,
    transcribing: 'Schreibe auf, was du gesagt hast …',
    nothingHeard:
      'Es wurde nichts verstanden. Versuch es noch einmal, näher am Mikrofon.',
    noMicrophone:
      'Der Browser lässt Boardcraft das Mikrofon nicht nutzen. Erlaube es für diese Seite in den Einstellungen des Browsers.',
    sendRightAway: 'Sofort senden',
    privacyVoice:
      'Was du sprichst, geht als Aufnahme an den Anbieter, der es in Text umwandelt. Die Aufnahme wird auf diesem Server nirgends aufbewahrt.',
    clearQuestion: 'Diesen Verlauf endgültig löschen?',
    clearYes: 'Löschen',
    confirmExpired:
      'Diese Rückfrage ist abgelaufen. Frag noch einmal, wenn du weiterhin löschen möchtest.',
    showOnBoard: 'Auf dem Board zeigen',
    buttonBack: 'Zurück zur Antwort des Assistenten',
    starters: {
      greeting: 'Hallo! Was machen wir auf diesem Board?',
      greetingReadOnly:
        'Frag etwas zu diesem Board, zum Beispiel „Fasse die Haftnotizen zusammen“. Du darfst hier nur lesen, deshalb ändert der Assistent nichts.',
      show: 'Vorschläge zeigen',
      hide: 'Zurück zum Gespräch',
      items: {
        abilities: {
          title: 'Was kannst du?',
          line: 'Ein Überblick mit Beispielen',
          ask: 'Was kannst du?',
        },
        retro: {
          title: 'Retrospektive anlegen',
          line: 'Drei Spalten mit Überschriften',
          ask: 'Lege eine Retrospektive mit den Spalten „Lief gut“, „Verbessern“ und „Maßnahmen“ an.',
        },
        brainstorm: {
          title: 'Ideen sammeln',
          line: 'Haftnotizen zu deinem Thema',
          ask: 'Sammle zehn Ideen als Haftnotizen zum Thema: ',
        },
        mindMap: {
          title: 'Mindmap erstellen',
          line: 'Themen und Zweige zu einem Thema',
          ask: 'Erstelle eine Mindmap zu: ',
        },
        tidy: {
          title: 'Board aufräumen',
          line: 'Ordnen, was zusammengehört',
          ask: 'Räum das Board auf und gruppiere, was zusammengehört.',
        },
        summaryNote: {
          title: 'Auf einer Haftnotiz zusammenfassen',
          line: 'Die Ergebnisse in wenigen Punkten',
          ask: 'Fasse den Inhalt dieses Boards in wenigen Punkten auf einer Haftnotiz daneben zusammen.',
        },
        selectionSort: {
          title: 'Auswahl sortieren',
          line: 'Ausgewählte Haftnotizen nach Thema gruppieren',
          ask: 'Sortiere die ausgewählten Haftnotizen nach Thema.',
        },
        selectionMindMap: {
          title: 'Mindmap aus der Auswahl',
          line: 'Die ausgewählten Haftnotizen als Themen',
          ask: 'Erstelle eine Mindmap aus den ausgewählten Haftnotizen.',
        },
      },
    },
    abilities: {
      title: 'Was der Assistent kann',
      intro:
        'Tippe auf ein Beispiel, um es ins Feld zu übernehmen und anzupassen.',
      back: 'Zurück',
      parts: {
        create: {
          title: 'Erstellen',
          text: 'Haftnotizen, Formen, Texte, Tabellen, Mindmaps, Rahmen und ganze Vorlagen.',
          example: 'Lege eine Retro mit drei Spalten an.',
        },
        format: {
          title: 'Ändern und formatieren',
          text: 'Farben, Größen, Text, Ebenen, Sperren und Kopien von Elementen.',
          example: 'Färbe alle Haftnotizen zu Kosten rot.',
        },
        tidy: {
          title: 'Aufräumen',
          text: 'Elemente in Reihen und Rastern anordnen oder ein ganzes Board nach Thema oder Farbe sortieren.',
          example: 'Räum das Board nach Farben auf.',
        },
        summarise: {
          title: 'Zusammenfassen',
          text: 'Ergebnisse, offene Punkte, Themen, Abstimmungen und nächste Schritte, hier oder auf dem Board.',
          example: 'Fasse die Ergebnisse auf einer Haftnotiz zusammen.',
        },
        questions: {
          title: 'Fragen beantworten',
          text: 'Zu allem auf dem Board, mit Links zu den gemeinten Elementen.',
          example: 'Welche Ideen haben die meisten Punkte bekommen?',
        },
        draw: {
          title: 'Zeichnen',
          text: 'Strichzeichnungen mit dem Stift: Skizzen, Kritzeleien und Markierungen von Hand.',
          example: 'Zeichne einen Löwen.',
        },
        workshop: {
          title: 'Workshops leiten',
          text: 'Timer, Punktabstimmung, Breakout-Räume und Stimmungsbarometer.',
          example: 'Starte einen Timer für fünf Minuten.',
        },
      },
    },
    suggestions: 'Vorschläge',
    suggest: {
      summary: {
        label: 'Ergebnisse zusammenfassen',
        ask: 'Fasse die Ergebnisse dieses Boards zusammen.',
      },
      open: {
        label: 'Was ist noch offen?',
        ask: 'Was ist auf diesem Board noch offen?',
      },
      selection: {
        label: 'Auswahl zusammenfassen',
        ask: 'Fasse die ausgewählten Elemente zusammen.',
      },
      themes: {
        label: 'Themen finden',
        ask: 'Finde die Themen auf diesem Board.',
      },
      votes: {
        label: 'Was sagen die Stimmen?',
        ask: 'Was sagen die Stimmen auf diesem Board?',
      },
      next_steps: {
        label: 'Nächste Schritte ableiten',
        ask: 'Leite nächste Schritte aus diesem Board ab.',
      },
      document: {
        label: 'Ergebnisdokument (PDF)',
        ask: 'Schreib ein Ergebnisdokument zu diesem Board.',
      },
    },
    results: {
      save: 'Als PDF speichern',
      withBoard: 'Mit Bild des Boards',
      boardHeading: 'Das Board',
      meta: (board: string, date: string) => `${board} · ${date}`,
      fallbackTitle: (board: string) => `Ergebnisse von ${board}`,
      failed: 'Das PDF konnte nicht erstellt werden. Versuch es noch einmal.',
    },
    follow: {
      next_steps: {
        label: 'Als To-do-Liste anlegen',
        ask: 'Lege aus diesen nächsten Schritten eine To-do-Liste an.',
      },
      themes: {
        label: 'Haftnotizen nach Thema sortieren',
        ask: 'Sortiere die Haftnotizen nach diesen Themen.',
      },
      votes: {
        label: 'Gewinner markieren',
        ask: 'Markiere die Gewinner auf dem Board.',
      },
    },
    copy: 'Kopieren',
    copiedAnswer: 'Antwort kopiert',
    putOnBoard: 'Aufs Board legen',
    putDone: 'Die Antwort liegt auf dem Board.',
    putCut:
      'Die Antwort liegt auf dem Board, gekürzt auf die Länge, die ein Text haben kann.',
    grantRead: (name, where) =>
      `Darf der Assistent „${name}“ lesen? Der Inhalt wird an ${where} gesendet.`,
    grantWrite: (name, where) =>
      `Darf der Assistent „${name}“ lesen und Kopien dort ablegen? Der Inhalt wird an ${where} gesendet.`,
    grantAllow: 'Erlauben',
    grantNotNow: 'Jetzt nicht',
    grantDeclined: (name) => `„${name}“ wurde nicht angerührt.`,
    grantExpired: (name) =>
      `Die Frage zu „${name}“ ist abgelaufen. Frag noch einmal.`,
    openBoard: (name) => `Board „${name}“ öffnen`,
    otherBoardNote:
      'Kopien auf einem anderen Board nimmt Rückgängig hier nicht zurück.',
    privacyBoards:
      'Die Namen deiner anderen Boards werden mitgesendet, ihr Inhalt erst, wenn du es für ein Board erlaubst.',
    privacyOk: 'Verstanden',
    attach: 'Bilder anhängen',
    removePicture: (number) => `Bild ${number} entfernen`,
    pictureAlt: (number) => `Bild ${number}`,
    tooManyPictures: 'Höchstens vier Bilder pro Anfrage.',
    pictureUnreadable:
      'Dieses Bild kann nicht gelesen werden. Versuch es mit PNG oder JPEG.',
    pictures: (count) =>
      plural('de', count, {
        one: '# Bild',
        other: '# Bilder',
      }),
    steps: {
      timerStarted: (time) =>
        time === '' ? 'Timer gestartet' : `Timer gestartet: ${time}`,
      timerPaused: 'Timer angehalten',
      timerResumed: 'Timer läuft weiter',
      timerLonger: 'Timer: eine Minute mehr',
      timerStopped: 'Timer beendet',
      timerReset: 'Timer zurückgesetzt',
      breakoutAssigned: 'Person einem Raum zugeteilt',
      breakoutStarted: (minutes) =>
        minutes === 0
          ? 'Breakout gestartet'
          : `Breakout gestartet: ${minutes} Min.`,
      breakoutEnded: 'Breakout beendet, alle zurückgeholt',
      inboxOpened: 'Eingang geöffnet',
      inboxClosed: 'Eingang geschlossen',
      wheelSpun: 'Glücksrad gedreht',
      wheelReset: 'Glücksrad neu gestartet',
      highlighted: (count) =>
        plural('de', count, {
          one: '# Element für alle hervorgehoben',
          other: '# Elemente für alle hervorgehoben',
        }),
      chatSent: 'Chat-Nachricht gesendet',
      commented: 'Kommentar hinzugefügt',
      breakoutShuffled: (count) =>
        plural('de', count, {
          one: '# Person auf die Räume verteilt',
          other: '# Personen auf die Räume verteilt',
        }),
      dotsPlaced: (count) =>
        plural('de', count, {
          one: '# Punkt gesetzt',
          other: '# Punkte gesetzt',
        }),
      peopleBrought: (count) =>
        plural('de', count, {
          one: '# Person zu dir geholt',
          other: '# Personen zu dir geholt',
        }),
      broughtToFront: (count) =>
        plural('de', count, {
          one: '# Element nach vorn geholt',
          other: '# Elemente nach vorn geholt',
        }),
      copiedHere: (count) =>
        plural('de', count, {
          one: '1 Element von einem anderen Board hierher kopiert',
          other: '# Elemente von einem anderen Board hierher kopiert',
        }),
      copiedThere: (count) =>
        plural('de', count, {
          one: '1 Element auf ein anderes Board kopiert',
          other: '# Elemente auf ein anderes Board kopiert',
        }),
      boardCreated: 'Board angelegt',
      sentToBack: (count) =>
        plural('de', count, {
          one: '# Element nach hinten gestellt',
          other: '# Elemente nach hinten gestellt',
        }),
      copied: (count) =>
        plural('de', count, {
          one: '# Element kopiert',
          other: '# Elemente kopiert',
        }),
      mindMap: (count) =>
        plural('de', count, {
          one: 'Mindmap mit # Thema gebaut',
          other: 'Mindmap mit # Themen gebaut',
        }),
      topics: (count) =>
        plural('de', count, {
          one: '# Thema ergänzt',
          other: '# Themen ergänzt',
        }),
      sorted: (count) =>
        plural('de', count, {
          one: '# Haftnotiz in die Tabelle sortiert',
          other: '# Haftnotizen in die Tabelle sortiert',
        }),
      table: 'Tabelle angelegt',
      tableChanged: 'Tabelle geändert',
      timeline: 'Zeitstrahl angelegt',
      timelineChanged: 'Zeitstrahl geändert',
      onTimeline: (count) =>
        plural('de', count, {
          one: '# Haftnotiz auf den Zeitstrahl gesetzt',
          other: '# Haftnotizen auf den Zeitstrahl gesetzt',
        }),
      sortedIntoMatrix: (count) =>
        plural('de', count, {
          one: '# Haftnotiz in die Matrix sortiert',
          other: '# Haftnotizen in die Matrix sortiert',
        }),
      drawingMoved: 'Zeichnung verschoben',
      looked: 'Board angesehen',
      drawingLabelled: (count) =>
        plural('de', count, {
          one: '# Beschriftung zur Zeichnung ergänzt',
          other: '# Beschriftungen zur Zeichnung ergänzt',
        }),
      drew: (count) =>
        plural('de', count, {
          one: '# Strich mit dem Stift gezeichnet',
          other: '# Striche mit dem Stift gezeichnet',
        }),
      todo: 'To-do-Liste geändert',
      locked: (count) =>
        plural('de', count, {
          one: '# Element gesperrt',
          other: '# Elemente gesperrt',
        }),
      unlocked: (count) =>
        plural('de', count, {
          one: '# Element entsperrt',
          other: '# Elemente entsperrt',
        }),
      read: 'Board angesehen',
      search: 'Board durchsucht',
      created: (count) =>
        plural('de', count, {
          one: '# Element erstellt',
          other: '# Elemente erstellt',
        }),
      changed: (count) =>
        plural('de', count, {
          one: '# Element geändert',
          other: '# Elemente geändert',
        }),
      deleted: (count) =>
        plural('de', count, {
          one: '# Element gelöscht',
          other: '# Elemente gelöscht',
        }),
      grouped: (count) =>
        plural('de', count, {
          one: '# Element gruppiert',
          other: '# Elemente gruppiert',
        }),
      ungrouped: 'Gruppierung aufgehoben',
      arranged: (count) =>
        plural('de', count, {
          one: '# Element angeordnet',
          other: '# Elemente angeordnet',
        }),
      tidied: (count) =>
        plural('de', count, {
          one: '# Element aufgeräumt',
          other: '# Elemente aufgeräumt',
        }),
      other: 'Am Board gearbeitet',
      failed: 'Ein Schritt hat nicht geklappt',
    },
    confirm: (count) =>
      plural('de', count, {
        one: 'Der Assistent möchte # Element löschen. Löschen?',
        other: 'Der Assistent möchte # Elemente löschen. Löschen?',
      }),
    confirmDelete: 'Löschen',
    confirmKeep: 'Behalten',
    question: {
      recommended: 'Empfohlen',
      own: 'Eigene Antwort',
      send: 'Senden',
      choose: 'Auswahl senden',
      answered: (answer) => `Deine Antwort: ${answer}`,
      skipped: 'Übersprungen: Du hast etwas anderes gefragt.',
    },
    deleted: (count) =>
      plural('de', count, {
        one: '# Element wurde gelöscht.',
        other: '# Elemente wurden gelöscht.',
      }),
    kept: 'Nichts wurde gelöscht.',
    key: {
      provider: 'Anbieter',
      providers: {
        anthropic: 'Anthropic (Claude)',
        gemini: 'Google Gemini',
        openai: 'OpenAI',
        mistral: 'Mistral',
        openrouter: 'OpenRouter',
        custom: 'Eigener Server (OpenAI-kompatibel)',
      },
      address: 'Adresse des Servers',
      addressHint:
        'Wo der Server die OpenAI-API anbietet, zum Beispiel Ollama. Der Inhalt der Boards bleibt dann auf deinen eigenen Systemen.',
      key: 'API-Schlüssel',
      keyHint:
        'Wird verschlüsselt gespeichert und nie wieder angezeigt. Anfragen werden über diesen Schlüssel abgerechnet.',
      keyOptional: 'Nur, wenn dein Server einen verlangt.',
      model: 'Modell',
      noModels:
        'Der Server nennt keine Modelle. Gib den Namen des Modells ein.',
      check: 'Schlüssel prüfen',
      store: 'Schlüssel speichern',
      replace: 'Schlüssel ersetzen',
      remove: 'Schlüssel entfernen',
      stored: (provider, lastFour) =>
        lastFour === ''
          ? `Ein Schlüssel für ${provider} ist hinterlegt.`
          : `Ein Schlüssel für ${provider} ist hinterlegt. Er endet auf ${lastFour}.`,
      noEncryption:
        'Dieser Server kann noch keine API-Schlüssel speichern. Sein Administrator muss zuerst BOARDCRAFT_ENCRYPTION_KEY setzen.',
    },
    settings: {
      title: 'KI-Assistent',
      explained:
        'Wer auf diesem Board ist, beschreibt, was er möchte, und der Assistent liest und ändert das Board dafür. Er bekommt nie mehr Rechte als die Person, die fragt.',
      enabled: 'Assistent auf diesem Board',
      on: 'Der Assistent ist für dieses Board eingeschaltet.',
      off: 'Der Assistent ist für dieses Board ausgeschaltet.',
      usesServerKey:
        'Dieses Board nutzt den API-Schlüssel des Servers. Mit einem eigenen Schlüssel bekommt das Board eigene Limits.',
      noKey:
        'Noch ist kein API-Schlüssel hinterlegt, deshalb kann der Assistent nicht genutzt werden.',
      ownKey: 'Dieses Board nutzt einen eigenen API-Schlüssel.',
      boardKeysOff:
        'Der Administrator dieses Servers lässt Boards keine eigenen Schlüssel speichern.',
      personLimit: 'Anfragen pro Person und Tag',
      boardLimit: 'Anfragen auf diesem Board pro Tag',
      limitHint:
        'Beide Limits schützen die Kosten deines Schlüssels. Mit 0 kann niemand fragen.',
      usedToday: (count) =>
        plural('de', count, {
          one: '# Anfrage heute auf diesem Board.',
          other: '# Anfragen heute auf diesem Board.',
        }),
    },
    admin: {
      title: 'KI-Assistent auf Boards',
      description:
        'Ein Panel auf jedem Board, in dem Leute beschreiben, was sie möchten. Es braucht einen API-Schlüssel eines KI-Anbieters: einen für den ganzen Server oder einen pro Board.',
      enabled: 'Assistent anbieten',
      enabledHint: 'Ausgeschaltet zeigt kein Board den Assistenten.',
      boardKeys: 'Boards dürfen einen eigenen Schlüssel speichern',
      boardKeysHint:
        'Eigentümer hinterlegen einen Schlüssel in den Board-Einstellungen und zahlen dessen Anfragen selbst.',
      forAllBoards: 'Schlüssel des Servers auf allen Boards nutzen',
      forAllBoardsHint:
        'Boards ohne eigenen Schlüssel nutzen den Schlüssel unten. Ausgeschaltet haben nur Boards mit eigenem Schlüssel den Assistenten.',
      speech: 'Sprachdienst',
      speechHint:
        'Wandelt gesprochene Anfragen in Text um, auf Boards, deren Anbieter keine Sprache annimmt, etwa Claude. Boards mit Gemini, OpenAI oder Mistral nutzen dafür ihren eigenen Schlüssel.',
      speechModelHint:
        'Das Modell, das Sprache in Text umwandelt, zum Beispiel gpt-4o-mini-transcribe, voxtral-mini-latest, whisper-1 oder ein Gemini-Modell.',
      speechStore: 'Sprachdienst speichern',
      speechRemove: 'Sprachdienst entfernen',
      speechStored: (provider, model) =>
        `Sprache wird von ${provider} mit dem Modell ${model} in Text umgewandelt.`,
      serverKey: 'Schlüssel des Servers',
      keepConversations: 'Verläufe mit dem Assistenten aufbewahren',
      keepConversationsHint:
        'Verschlüsselt für 30 Tage aufbewahrt, nur für die jeweilige Person sichtbar. Ausgeschaltet endet ein Verlauf mit dem Browser-Tab.',
      keepConversationsOff:
        'Beim Ausschalten werden alle aufbewahrten Verläufe gelöscht.',
      keepConversationsOffYes: 'Ausschalten und löschen',
      readsImages: 'Das Modell liest Bilder',
      readsImagesHint:
        'Für einen eigenen Server: Man kann Bilder anhängen, und der Assistent sieht sich Bilder auf einem Board an. Nur einschalten, wenn das Modell sehen kann.',
      dailyLimit: 'Anfragen pro Person und Tag',
      dailyLimitHint:
        'Mit dem Schlüssel des Servers, über alle Boards gezählt.',
      month: (requests, input, output) =>
        `Diesen Monat mit dem Schlüssel des Servers: ${requests} Anfragen, ${input} Tokens gelesen, ${output} Tokens geschrieben.`,
    },
  },
  chat: {
    button: 'Chat',
    close: 'Chat schließen',
    title: 'Chat',
    none: 'Noch keine Nachrichten. Sag Hallo!',
    you: 'Du',
    write: 'Nachricht schreiben',
    placeholder: 'Nachricht schreiben…',
    send: 'Senden',
    hint: 'Enter sendet, Umschalt+Enter macht eine neue Zeile.',
    delete: 'Nachricht löschen',
    deleteBy: (name) => `Nachricht von ${name} löschen`,
    newMessages: 'Neue Nachrichten',
    older: 'Ältere Nachrichten werden geladen…',
    log: 'Chat-Nachrichten',
    unread: (count) =>
      plural('de', count, {
        one: 'Chat, # neue Nachricht',
        other: 'Chat, # neue Nachrichten',
      }),
    arrived: (name) => `Neue Chat-Nachricht von ${name}`,
    offline: 'Der Chat geht wieder, sobald die Verbindung zurück ist.',
    failed: 'Die Nachricht konnte nicht gesendet werden.',
    refusals: {
      chat_too_fast:
        'Du schreibst schnell. Warte einen Moment und sende dann noch mal.',
      forbidden:
        'Nur wer sie geschrieben hat und der Eigentümer des Boards können eine Nachricht löschen.',
      invalid_chat: 'Eine Nachricht hat 1 bis 1000 Zeichen.',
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
  textFormat: {
    title: 'Textformat',
    style: 'Stil',
    bold: 'Fett',
    italic: 'Kursiv',
    underline: 'Unterstrichen',
    strike: 'Durchgestrichen',
    align: 'Horizontale Ausrichtung',
    left: 'Linksbündig',
    center: 'Zentriert',
    right: 'Rechtsbündig',
    valign: 'Vertikale Ausrichtung',
    top: 'Oben',
    middle: 'Mitte',
    bottom: 'Unten',
    font: 'Schriftart',
    fonts: {
      sans: 'Serifenlos',
      serif: 'Mit Serifen',
      mono: 'Festbreite',
      hand: 'Handschrift',
    },
    size: 'Größe',
    sizes: {
      s: 'Klein',
      m: 'Mittel',
      l: 'Groß',
      xl: 'Sehr groß',
    },
  },
  floatingPanel: {
    move: 'Panel verschieben',
    resize: 'Panelgröße ändern',
    reset: 'Zurück an den Rand',
  },
}
