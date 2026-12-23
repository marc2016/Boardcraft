import type { Messages } from './en'
import { plural } from './plural'

/*
 * Italiano, dando del tu.
 * Termini: board → lavagna, sticky note → nota adesiva, element → elemento,
 * folder → cartella, template → modello, member → membro, guest → ospite,
 * toolbar → barra degli strumenti, owner/editor/viewer → proprietario/editor/lettore,
 * passkey → passkey, sign in → accedere.
 */
export const messages: Messages = {
  nav: {
    allBoards: 'Tutte le lavagne',
    recent: 'Recenti',
    shared: 'Condivise con me',
    trash: 'Cestino',
    templates: 'Modelli',
    settings: 'Impostazioni',
    admin: 'Amministrazione',
  },
  shell: {
    accountMenu: (name) => `${name}, account`,
    signOut: 'Esci',
    mainNavigation: 'Navigazione principale',
    navigation: 'Navigazione',
    openNavigation: 'Apri la navigazione',
    closeNavigation: 'Chiudi la navigazione',
  },
  versions: {
    webApp: 'App web',
    server: 'Server',
    differ: 'versioni diverse',
    version: 'Versione',
  },
  common: {
    save: 'Salva',
    saved: 'Salvato',
    yes: 'Sì',
    no: 'No',
    cancel: 'Annulla',
    close: 'Chiudi',
    remove: 'Rimuovi',
    loading: 'Caricamento…',
    tryAgain: 'Riprova',
    copy: 'Copia',
    copied: 'Copiato',
    copyFailed: 'La copia non è riuscita. Seleziona il link e copialo.',
  },
  auth: {
    signIn: 'Accedi',
    register: 'Registrati',
    email: 'Indirizzo email',
    password: 'Password',
    name: 'Nome',
    nameHint: 'Lo vedono le persone con cui lavori.',
    passwordHint: 'Almeno 10 caratteri.',
    accountDeleted: 'Il tuo account è stato eliminato.',
    confirmationSentAgain:
      'Se questo indirizzo è in attesa di conferma, ti abbiamo inviato un nuovo link.',
    sendLinkAgain: 'Invia di nuovo il link',
    forgotPasswordLink: 'Password dimenticata?',
    or: 'oppure',
    signInWithPasskey: 'Accedi con una passkey',
    signInWith: (provider) => `Accedi con ${provider}`,
    noAccountYet: 'Non hai ancora un account?',
    haveAccount: 'Hai già un account?',
    backToSignIn: 'Torna all’accesso',
    confirmYourEmail: 'Conferma il tuo indirizzo email',
    linkSentTo: [
      'Abbiamo inviato un link a ',
      '. Aprilo per completare la registrazione.',
    ],
    passkeyCancelled:
      'Nessun account è stato creato. Riprova, oppure usa una password.',
    createAccount: 'Crea account',
    createAccountWithPasskey: 'Crea account con una passkey',
    usePasskeyInstead: 'Usa invece una passkey',
    usePasswordInstead: 'Usa invece una password',
    passkeyExplained:
      'Accedi con l’impronta, il volto o il PIN del tuo dispositivo. Nessuna password necessaria.',
    forgotPassword: 'Password dimenticata',
    noEmailDelivery:
      'Questa istanza non invia email. Chiedi a un amministratore di questa istanza un link per impostare una nuova password.',
    resetLinkSent:
      'Se esiste un account con questo indirizzo, ti abbiamo inviato un link per impostare una nuova password. È valido per un’ora.',
    forgotPasswordExplained:
      'Inserisci l’indirizzo email del tuo account. Ti inviamo un link per impostare una nuova password.',
    sendLink: 'Invia link',
    setNewPassword: 'Imposta una nuova password',
    askForNewLink: 'Chiedi un nuovo link',
    passwordChanged:
      'La tua password è stata cambiata. Accedi con quella nuova.',
    newPassword: 'Nuova password',
    setPassword: 'Imposta password',
    confirmation: 'Conferma dell’indirizzo email',
    confirming: 'Conferma in corso…',
    confirmed: 'Il tuo indirizzo email è confermato.',
    goToBoardcraft: 'Vai a Boardcraft',
    signInFaster: 'Accedi più velocemente la prossima volta',
    signInFasterExplained:
      'Con una passkey accedi con l’impronta, il volto o il PIN del tuo dispositivo invece della password. Puoi farlo anche più tardi nelle impostazioni.',
    setUpPasskey: 'Configura una passkey',
    notNow: 'Non ora',
    chooseFirstPassword: 'Scegli la tua password',
  },
  passkeyName: {
    iPhone: 'iPhone o iPad',
    android: 'dispositivo Android',
    windows: 'PC Windows',
    linux: 'PC Linux',
    on: (system) => `Passkey su ${system}`,
    passkey: 'Passkey',
  },
  notFound: {
    title: 'Pagina non trovata',
    text: 'A questo indirizzo non c’è ancora niente.',
    back: 'Torna a tutte le lavagne',
  },
  update: {
    available: 'È disponibile una nuova versione di Boardcraft.',
    availableOffline:
      'È disponibile una nuova versione di Boardcraft. Le tue modifiche non sono ancora salvate; la pagina si ricarica appena torna la connessione.',
    reload: {
      idle: 'Ricarica ora',
      saving: 'Salvataggio…',
      offline: 'In attesa della connessione…',
    },
    close: 'Chiudi l’avviso di aggiornamento',
  },
  errors: {
    unreachable: 'Server non raggiungibile. Riprova tra un momento.',
    serverNotReachable: 'Server non raggiungibile',
    fallback: 'Qualcosa è andato storto. Riprova.',
    tooManyAttempts: (minutes) =>
      plural('it', minutes, {
        one: 'Troppi tentativi. Riprova tra # minuto.',
        other: 'Troppi tentativi. Riprova tra # minuti.',
      }),
    invalidLinkLong:
      'Questo link non è più valido. Un link funziona una sola volta e per un tempo limitato.',
    codes: {
      invalid_credentials: 'L’indirizzo email o la password non sono corretti.',
      email_in_use: 'Esiste già un account con questo indirizzo email.',
      invalid_email: 'Inserisci un indirizzo email valido.',
      disposable_email:
        'Gli indirizzi dei servizi di email usa e getta non si possono usare. Inserisci un indirizzo email normale.',
      invalid_email_domain:
        'Inserisci un dominio per riga, come example.com, e al massimo 1.000.',
      password_too_short: 'La password deve avere almeno 10 caratteri.',
      registration_closed: 'Le registrazioni sono chiuse su questa istanza.',
      email_unconfirmed:
        'Prima conferma il tuo indirizzo email: apri il link che ti abbiamo inviato.',
      invalid_link: 'Questo link non è più valido.',
      wrong_password: 'La password attuale non è corretta.',
      last_sign_in_method:
        'È l’unico modo per accedere al tuo account. Aggiungine prima un altro.',
      oidc_unavailable:
        'Il servizio di accesso non è raggiungibile al momento.',
      oidc_failed: 'L’accesso tramite il fornitore non è riuscito. Riprova.',
      oidc_no_email:
        'Il fornitore non ha comunicato un indirizzo email, che serve a Boardcraft.',
      oidc_account_exists:
        'Esiste già un account con questo indirizzo email. Accedi a quell’account e collega il fornitore nelle impostazioni.',
      no_such_account:
        'Non c’è nessun account con questo indirizzo email. Invia invece un link di invito.',
      already_member: 'Questa persona è già membro della lavagna.',
      invitation_invalid: 'Questo link di invito non è più valido.',
      forbidden: 'Il tuo ruolo non lo consente.',
      account_disabled:
        'Questo account è disattivato. Chiedi a un amministratore di questa istanza.',
      own_account: 'Non si può fare con il tuo account.',
      confirmation_mismatch:
        'Inserisci l’indirizzo email del tuo account per confermare.',
      last_administrator:
        'Sei l’ultimo amministratore. Nomina prima qualcun altro amministratore.',
      last_owner:
        'Una lavagna ha bisogno di un proprietario. Prima rendi proprietario qualcun altro.',
      no_such_member: 'Questa persona non è più membro della lavagna.',
      invalid_description: 'Una descrizione ha al massimo 500 caratteri.',
      template_exists:
        'Questa lavagna è già un modello. Aggiorna invece il modello.',
      source_gone:
        'La lavagna da cui proviene questo modello non esiste più o non è più tua.',
      own_template: 'Non puoi valutare il tuo modello.',
      template_gone: 'Questo modello non esiste più.',
      oidc_connected_elsewhere:
        'Questo account del fornitore è già collegato a un altro account Boardcraft.',
      image_too_large: 'L’immagine supera i 10 MB.',
      unsupported_image:
        'Su una lavagna si possono mettere solo immagini PNG, JPEG, GIF, WebP e SVG.',
      images_unavailable: 'Questa istanza non ha spazio per le immagini.',
      image_not_stored:
        'Non è stato possibile salvare l’immagine. Riprova più tardi.',
      not_a_video: 'Si possono mostrare solo video di YouTube e Vimeo.',
      video_unavailable: 'Questo video non è pubblico.',
      videos_off: 'I video sono disattivati su questa istanza.',
      not_a_link:
        'Si possono aggiungere solo indirizzi web che iniziano con http:// o https://.',
      video_too_large:
        'Il video è più grande di quanto consenta questa istanza.',
      unsupported_video:
        'Su una lavagna si possono mettere solo video MP4 e WebM.',
      video_uploads_off: 'Questa istanza non accetta file video.',
      video_not_stored:
        'Non è stato possibile salvare il video. Riprova più tardi.',
      video_not_received: 'Il video non è arrivato completo. Riprova.',
      invalid_board_file:
        'Il file non è un file di lavagna di Boardcraft valido.',
      board_file_too_large: 'Il file è troppo grande per essere importato.',
      board_file_too_new:
        'Il file proviene da una versione più recente di Boardcraft. Aggiorna questa istanza per importarlo.',
      board_file_not_read:
        'Non è stato possibile leggere il file. Riprova più tardi.',
      miro_backup_file:
        'Miro cifra i suoi file di backup (.rtb), quindi non si possono importare. Importa invece la lavagna tramite il suo link con «Importa da Miro».',
      board_file_video_too_large:
        'Un video nel file è più grande di quanto consenta questa istanza.',
      invalid_video_limit:
        'Il file video più grande deve essere tra 0 e 2000 MB.',
      too_many_videos: 'Si possono incollare al massimo 20 video alla volta.',
      invalid_language: 'Questa lingua non è disponibile.',
      guest_link_invalid: 'Questo link ospite non è più valido.',
      too_many_joins:
        'Sono entrati troppi ospiti da qui. Aspetta un momento e riprova.',
      invalid_guest_name: 'Inserisci un nome da 1 a 40 caratteri.',
      guest_links_off: 'I link ospite sono disattivati su questa istanza.',
      guest_not_joined: 'Entra prima nella lavagna con un nome.',
      no_encryption_key:
        'Questo server non può ancora salvare chiavi API. Il suo amministratore deve prima impostare BOARDCRAFT_ENCRYPTION_KEY.',
      invalid_provider: 'Scegli un fornitore.',
      invalid_key: 'Inserisci la chiave API.',
      invalid_address:
        'Inserisci l’indirizzo dell’API di OpenAI del server, per esempio http://ollama:11434/v1.',
      invalid_model: 'Scegli un modello.',
      invalid_limit: 'Un limite è un numero da 0 a 100.000.',
      board_keys_off:
        'Su questo server le lavagne non possono salvare chiavi proprie.',
      key_refused:
        'Il fornitore rifiuta la chiave API. Controlla la chiave nelle impostazioni.',
      model_refused:
        'Il fornitore non offre il modello scelto per questa chiave. Scegli un altro modello nelle impostazioni.',
      provider_busy:
        'Il fornitore di IA è sovraccarico o non raggiungibile. Riprova tra un momento.',
      limit_reached: 'Hai esaurito le tue richieste all’assistente per oggi.',
      board_limit_reached:
        'Questa lavagna ha esaurito le sue richieste all’assistente per oggi.',
      too_long:
        'La lavagna e la conversazione sono troppo lunghe per il modello. Inizia una nuova conversazione o seleziona meno elementi.',
      declined: 'Il modello ha rifiutato questa richiesta.',
      timeout:
        'La richiesta ha impiegato troppo tempo ed è stata fermata. Ciò che era fatto fino a quel momento resta.',
      failed: 'L’assistente non è riuscito a completare la richiesta. Riprova.',
      no_key:
        'Non è salvata alcuna chiave API per l’assistente di questa lavagna.',
      bad_audio:
        'Non è stato possibile usare la registrazione. Registra di nuovo, al massimo due minuti.',
      no_voice: 'Le richieste vocali non sono configurate per questa lavagna.',
      voice_limit_reached:
        'Troppe registrazioni in poco tempo. Riprova tra qualche minuto.',
      voice_refused:
        'Il servizio vocale rifiuta la chiave o il modello. Un amministratore deve controllare le impostazioni.',
      voice_failed:
        'Non è stato possibile trascrivere la registrazione. Riprova tra un attimo.',
      no_images:
        'Questo modello non sa leggere le immagini. Chiedi senza immagini o scegli un altro modello.',
      bad_image:
        'Non è stato possibile leggere un’immagine. Allega immagini PNG, JPEG, WebP o GIF fino a 5 MB.',
      assistant_busy: 'Una tua richiesta è ancora in corso su questa lavagna.',
      invalid_confirmation:
        'Questa conferma non è più valida. Chiedi di nuovo.',
      delete_refused: 'Non è stato possibile eliminare gli elementi.',
      invalid_text: 'Una richiesta ha da 1 a 4000 caratteri.',
    },
  },
  roles: {
    owner: 'Proprietario',
    editor: 'Editor',
    viewer: 'Lettore',
  },
  join: {
    loading: 'Caricamento dell’invito…',
    invalid: 'Questo link di invito non è più valido',
    invalidExplained:
      'È stato revocato, oppure la lavagna non esiste più. Chiedi un nuovo link a chi possiede la lavagna.',
    goToBoards: 'Vai alle tue lavagne',
    alreadyMember: 'Sei già membro di',
    openBoard: 'Apri la lavagna',
    invites: (owner) => `${owner} ti invita alla lavagna`,
    upgrade: (current, offered) => {
      const role = {
        owner: 'proprietario',
        editor: 'editor',
        viewer: 'lettore',
      }
      return `Sei ${role[current]} di questa lavagna. Con questo link diventi ${role[offered]}.`
    },
    asRole: {
      editor: 'Come editor puoi modificare la lavagna.',
      viewer: 'Come lettore puoi vedere la lavagna.',
    },
    join: 'Unisciti alla lavagna',
    folder: {
      invites: (owner: string) => `${owner} ti invita nella cartella`,
      open: 'Apri la cartella',
      upgrade: (
        current: 'owner' | 'editor' | 'viewer',
        offered: 'editor' | 'viewer',
      ) => {
        const role = {
          owner: 'proprietario',
          editor: 'editor',
          viewer: 'lettore',
        }
        return `Sei ${role[current]} di questa cartella. Con questo link diventi ${role[offered]}.`
      },
      asRole: {
        editor: 'Come editor puoi modificare ogni lavagna della cartella.',
        viewer: 'Come lettore puoi vedere ogni lavagna della cartella.',
      },
      join: 'Unisciti alla cartella',
    },
  },
  connect: {
    expired: 'Questa richiesta è scaduta',
    expiredText:
      'Avvia di nuovo il collegamento nell’app che ti ha mandato qui.',
    kicker: 'Collega un assistente',
    wants: (name: string) => `${name} vuole usare le tue lavagne`,
    checked: (host: string) => `Il nome è confermato da ${host}.`,
    unchecked:
      'L’app si è data questo nome da sola; Boardcraft non può confermarlo.',
    returnsTo: 'Se accetti, torni a',
    mayAs: (name: string) => `Come ${name}, può:`,
    read: 'Vedere le lavagne che puoi aprire e tutto ciò che contengono',
    write:
      'Creare, modificare, spostare ed eliminare elementi sulle lavagne che puoi modificare',
    offline: 'Restare collegata finché non la scolleghi',
    limits:
      'Non ha mai più permessi di quelli che hai tu su una lavagna. Puoi scollegarla in qualsiasi momento nelle impostazioni.',
    allow: 'Consenti',
    deny: 'Rifiuta',
  },
  settings: {
    language: {
      title: 'Lingua',
      description:
        'La lingua di Boardcraft e delle email che ti invia. Salvata con il tuo account.',
      browser: 'Come il browser',
    },
    profile: {
      title: 'Profilo',
      description:
        'La tua foto e il tuo nome come li vedono gli altri, e l’indirizzo con cui accedi.',
      changePicture: 'Cambia foto',
      choosePicture: 'Scegli foto',
      removePicture: 'Rimuovi foto',
      pictureHint:
        'Mostrata al posto delle tue iniziali, per esempio sulle lavagne dove sei.',
      nameSaved: 'Il tuo nome è stato salvato.',
      saveName: 'Salva nome',
      emailChanged: 'Il tuo indirizzo email è stato cambiato.',
      emailLinkSent: [
        'Abbiamo inviato un link a ',
        '. Il tuo indirizzo cambia quando lo apri.',
      ],
      passwordNeeded: 'Serve per cambiare l’indirizzo email.',
      changeEmail: 'Cambia indirizzo email',
    },
    picture: {
      title: 'Foto del profilo',
      explained:
        'Trascina la foto o usa le frecce per scegliere cosa si vede; ingrandisci con il cursore, la rotella o + e −. Gli altri la vedono in un cerchio.',
      notAnImage:
        'Questo file non si può mostrare come immagine. Scegli un’immagine PNG, JPEG, GIF o WebP.',
      section: 'Parte della foto',
      zoom: 'Zoom',
      save: 'Salva foto',
      cannotCrop: 'Questo browser non può ritagliare la foto.',
      notSaved: 'Non è stato possibile salvare la foto. Riprova.',
    },
    password: {
      title: 'Password',
      descriptionWith:
        'Cambiando la password esci dagli altri tuoi dispositivi.',
      descriptionWithout:
        'Il tuo account non ha ancora una password. Con una puoi accedere anche senza gli altri metodi.',
      changed: 'La tua password è stata cambiata.',
      removed: 'La tua password è stata rimossa.',
      current: 'Password attuale',
      change: 'Cambia password',
      removeHint:
        'Con una passkey o il servizio di accesso non ti serve una password.',
      remove: 'Rimuovi password',
      removeTitle: 'Rimuovere la tua password?',
      removeExplained:
        'Poi accedi solo con una passkey o il servizio di accesso, ed esci dagli altri tuoi dispositivi. Puoi impostare di nuovo una password in qualsiasi momento.',
    },
    passkeys: {
      title: 'Passkey',
      description:
        'Accedi con l’impronta, il volto o il PIN del tuo dispositivo invece della password.',
      none: 'Non hai ancora passkey.',
      list: 'Le tue passkey',
      added: (when) => `Aggiunta ${when}`,
      lastUsed: (when) => `ultimo uso ${when}`,
      removeNamed: (name) => `Rimuovi ${name}`,
      unsupported: 'Questo browser non supporta le passkey.',
      newName: 'Nome della nuova passkey',
      newNameHint:
        'Ti aiuta a distinguere le tue passkey, per esempio dal dispositivo.',
      add: 'Aggiungi una passkey',
      removeTitle: 'Rimuovere questa passkey?',
      removeExplained: (name) =>
        `«${name}» non può più essere usata per accedere. La passkey resta sul tuo dispositivo finché non la elimini lì.`,
      removeConfirm: 'Rimuovi passkey',
    },
    oidc: {
      description: (provider) => `Accedi a Boardcraft tramite ${provider}.`,
      disconnected: (provider) => `${provider} non è più collegato.`,
      connected: (provider) => `${provider} ora è collegato.`,
      isConnected: 'Collegato al tuo account.',
      isNotConnected: 'Non collegato al tuo account.',
      disconnect: 'Scollega',
      connect: 'Collega',
    },
    appearance: {
      title: 'Aspetto',
      description: 'Come appare Boardcraft in questo browser.',
      scheme: 'Schema di colori',
      schemes: {
        light: 'Chiaro',
        dark: 'Scuro',
        system: 'Come il sistema',
      },
      schemeHint:
        'Le lavagne restano carta chiara in entrambi, così ciò che vi è disegnato appare uguale per tutti.',
      glass: 'Effetto vetro',
      glassHint:
        'Le superfici sono traslucide e lasciano intravedere il tavolo da disegno.',
      glassOverride:
        'Il tuo sistema chiede meno trasparenza, quindi l’effetto vetro resta spento.',
      glassStrength: 'Intensità',
      glassStrengthHint:
        'Quanto di ciò che sta sotto traspare attraverso le superfici.',
    },
    toolbar: {
      title: 'Barra degli strumenti',
      description:
        'Quali strumenti mostra la barra degli strumenti di una lavagna, e in che ordine. Gli altri restano nel menu «Altri strumenti» e mantengono i loro tasti. Salvata con il tuo account.',
    },
    assistants: {
      title: 'Assistenti e API',
      description:
        'Lascia che assistenti IA come Claude leggano e modifichino le tue lavagne, con i tuoi permessi.',
      off: 'L’amministrazione ha disattivato gli assistenti.',
      address: 'Indirizzo del server MCP',
      howTo:
        'Aggiungi questo indirizzo come connettore personalizzato in Claude, o come server MCP remoto in un altro assistente. Accedi qui e scegli cosa può fare. Per gli assistenti che non possono accedere, crea un token qui sotto e invialo come',
      warning:
        'Il testo su una lavagna può cercare di guidare un assistente. Collega solo assistenti di cui ti fidi e preferisci «Solo lettura» quando basta.',
      apps: 'App collegate',
      noApps: 'Nessuna app è collegata.',
      appLine: (access: string, connected: string, lastUsed: string) =>
        `${access} · collegata il ${connected} · ultimo uso ${lastUsed}`,
      disconnectNamed: (name: string) => `Scollega ${name}`,
      disconnect: 'Scollega',
      tokens: 'Token di accesso',
      noTokens: 'Non hai token di accesso.',
      expires: (date: string) => `scade il ${date}`,
      expired: (date: string) => `scaduto il ${date}`,
      neverExpires: 'non scade',
      lastUsed: (date: string) => `ultimo uso ${date}`,
      neverUsed: 'mai usato',
      revokeNamed: (name: string) => `Revoca ${name}`,
      revoke: 'Revoca',
      readOnly: 'Solo lettura',
      readWrite: 'Lettura e modifica',
      newToken: 'Nuovo token di accesso',
      name: 'Nome del nuovo token',
      nameHint: 'Dove lo usi, ad esempio «Claude Code sul mio portatile».',
      access: 'Cosa può fare',
      expiry: 'Scade dopo',
      days30: '30 giorni',
      days90: '90 giorni',
      year: 'Un anno',
      never: 'Mai',
      create: 'Crea token',
      createdTitle: 'Copia il tuo nuovo token',
      createdText:
        'Viene mostrato solo questa volta. Custodiscilo come una password: chi lo ha può lavorare sulle tue lavagne.',
      done: 'Fatto',
      revokeTitle: 'Revocare questo token?',
      disconnectTitle: (name: string) => `Scollegare ${name}?`,
      endText: (name: string) =>
        `«${name}» non può più accedere alle tue lavagne, da subito.`,
      revokeToken: 'Revoca token',
      apiOff: 'L’amministrazione ha disattivato l’API pubblica.',
      apiAddress: 'Indirizzo dell’API pubblica',
      apiHowTo:
        'Script e altri strumenti la chiamano con un token creato qui sotto, inviato come',
      docs: 'Documentazione dell’API (Swagger)',
      allBoards: 'tutte le lavagne',
      onBoard: (name) => `solo «${name}»`,
      boardTokensHint:
        'Un token per una sola lavagna si crea nelle impostazioni di quella lavagna.',
    },
    about: {
      title: 'Informazioni',
      product: 'Prodotto',
      productName: 'Boardcraft, una lavagna collaborativa in tempo reale',
      differ: 'L’app web e il server hanno versioni diverse.',
      commit: 'Commit',
    },
    deleteAccount: {
      title: 'Elimina account',
      description: 'Elimina il tuo account e lascia questa istanza per sempre.',
      open: 'Elimina account…',
      confirmTitle: 'Eliminare il tuo account?',
      explained:
        'Non potrai più accedere e verrai rimosso da ogni lavagna. Ciò che hai messo sulle lavagne di altri resta lì. Non si può annullare.',
      looking: 'Controllo delle tue lavagne…',
      lastAdministrator:
        'Sei l’ultimo amministratore di questa istanza. Nomina prima qualcun altro amministratore, così l’istanza ne mantiene uno.',
      handedOver: (count) =>
        plural('it', count, {
          one: '1 lavagna che condividi con altri passa a uno dei suoi membri: un editor se c’è, altrimenti un lettore.',
          other:
            '# lavagne che condividi con altri passano a uno dei loro membri: un editor se c’è, altrimenti un lettore.',
        }),
      deleted: (count) =>
        plural('it', count, {
          one: '1 lavagna che usi solo tu o che è nel tuo cestino viene eliminata per sempre.',
          other:
            '# lavagne che usi solo tu o che sono nel tuo cestino vengono eliminate per sempre.',
        }),
      noBoards: 'Non possiedi lavagne.',
      typeToConfirm: (email) => `Scrivi ${email} per confermare`,
      confirm: 'Elimina il mio account',
    },
  },
  templates: {
    intro:
      'Lavagne che le persone di questa istanza condividono come punto di partenza.',
    order: 'Ordine',
    orders: { best: 'Più votati', newest: 'Più recenti' },
    search: 'Cerca modelli',
    loading: 'Caricamento dei modelli…',
    none: 'Ancora nessun modello',
    noneExplained:
      'Trasforma una lavagna tua in un modello con «Pubblica come modello» nel suo menu. Così chiunque su questa istanza può iniziare una lavagna da lì.',
    noMatch: (query) => `Nessun modello corrisponde a «${query}».`,
    startTitle: 'Inizia una lavagna da questo modello',
    createBoard: 'Crea lavagna',
    editTitle: 'Modifica modello',
    removeTitle: (name) => `Rimuovere «${name}»?`,
    removeConfirm: 'Rimuovi modello',
    removeExplained:
      'Il modello sparisce per tutti, insieme ai suoi voti. Le lavagne iniziate da lì restano come sono.',
    by: (author) => `Di ${author}`,
    authorUnknown: 'Autore sconosciuto',
    use: 'Usa modello',
    yourRating: (name) => `Il tuo voto per ${name}`,
    stars: (count) =>
      plural('it', count, { one: '1 stella', other: '# stelle' }),
    removeRating: 'Rimuovi voto',
    descriptionOptional: 'Descrizione (facoltativa)',
    show: (name) => `Mostra ${name}`,
    yours: 'Il tuo modello',
    menu: (name) => `Menu di ${name}`,
    editDetails: 'Modifica dettagli',
    noRatings: 'Ancora nessun voto',
    ratings: (count) => plural('it', count, { one: '# voto', other: '# voti' }),
  },
  admin: {
    sections: {
      label: 'Sezioni dell’amministrazione',
      overview: 'Panoramica',
      accounts: 'Account',
      settings: 'Impostazioni',
      features: 'Funzionalità',
      log: 'Registro',
      backToAccounts: 'Torna agli account',
    },
    cockpit: {
      title: 'Server',
      description:
        'Come stanno ora le istanze del server. Solo numeri: nessuno viene nominato.',
      people: 'Persone online',
      boards: 'Board aperte',
      connections: 'Connessioni',
      accounts: 'Account registrati',
      guests: (count) =>
        plural('it', count, {
          one: 'di cui 1 ospite',
          other: 'di cui # ospiti',
        }),
      tabs: 'Schede aperte sulle board',
      lastHour: 'Persone online nell’ultima ora',
      noHistory: 'Lo storico si riempie una volta al minuto.',
      chart: (now, max) =>
        `Persone online nell’ultima ora: ${now} ora, al massimo ${max}`,
      chartAt: (time, people) => `${time}: ${people} online`,
      instances: 'Istanze',
      running: 'In funzione',
      unreachable: 'Non raggiungibile',
      answered: 'Ha risposto a questa pagina',
      version: 'Versione',
      since: 'In funzione da',
      lastReport: 'Ultimo segnale',
      memory: 'Memoria',
      database: 'Connessioni al database',
      of: (used, max) => `${used} di ${max}`,
      noLimit: 'senza limite',
      updated: (time) => `Aggiornato alle ${time}`,
      loading: 'Caricamento dei numeri…',
    },
    registration: {
      title: 'Registrazione',
      description: 'Chi può creare un account su questa istanza.',
      open: 'Registrazione aperta',
      hint: 'Chiunque raggiunga questa istanza può registrarsi. Quando è disattivata, i nuovi account nascono solo dal primo accesso tramite un servizio di accesso configurato.',
    },
    notes: {
      title: 'Note adesive',
      description:
        'Quanto sono grandi le nuove note adesive su tutte le lavagne di questa istanza.',
      size: 'Dimensione delle nuove note adesive',
      hint: (min, max, step) =>
        `Il lato di una nuova nota in unità della lavagna, da ${min} a ${max} a passi di ${step}, la griglia della lavagna. Vale per le nuove note alla prossima apertura di una lavagna; le note già presenti mantengono la loro dimensione. Chi ha ridimensionato una nota ottiene invece quella dimensione per le nuove note sul proprio dispositivo.`,
    },
    disposableEmails: {
      title: 'Indirizzi email usa e getta',
      description:
        'Le caselle usa e getta non si possono usare per i nuovi account.',
      listed: (count: number) =>
        plural('it', count, {
          one: "L'elenco dei domini usa e getta noti contiene # dominio e viene aggiornato ogni giorno.",
          other:
            "L'elenco dei domini usa e getta noti contiene # domini e viene aggiornato ogni giorno.",
        }),
      blocked: 'Blocca anche questi domini',
      blockedHint:
        'Un dominio per riga. Vengono bloccati anche i sottodomini. Gli account esistenti mantengono il loro indirizzo.',
      allowed: 'Consenti questi domini',
      allowedHint:
        "Un dominio per riga, per i domini finiti nell'elenco per errore. Hanno la precedenza sull'elenco.",
    },
    videos: {
      title: 'Video',
      description: 'Video da YouTube e Vimeo sulle lavagne.',
      allow: 'Consenti i video',
      hint: 'Gli editor possono mettere video da YouTube e Vimeo sulle lavagne. Da lì non viene caricato nulla finché qualcuno non avvia un video. Quando è disattivato, i video mostrano solo la loro immagine di anteprima.',
      uploadLimit: 'File video più grande (MB)',
      uploadHint: (max: number) =>
        `Chi modifica può caricare i propri video MP4 e WebM fino a questa dimensione, da 0 a ${max} MB. 0 disattiva i caricamenti; i link a YouTube e Vimeo continuano a funzionare.`,
    },
    history: {
      title: 'Cronologia delle lavagne',
      description: 'La macchina del tempo di ogni lavagna.',
      keep: 'Conserva la cronologia delle lavagne',
      hint: 'Le lavagne conservano ogni modifica per 90 giorni, così i membri possono riprodurle e ripristinare uno stato precedente. Disattivarla ferma la registrazione e nasconde la cronologia; non viene cancellato nulla.',
    },
    assistants: {
      title: 'Assistenti (MCP)',
      description:
        'Assistenti IA come Claude, che lavorano sulle lavagne per le persone che li collegano.',
      allow: 'Consenti gli assistenti',
      hint: 'Ognuno può collegare un assistente al proprio account, che poi legge e modifica le sue lavagne con i suoi permessi. Disattivarli ferma tutti gli assistenti in una volta; collegamenti e token restano.',
    },
    publicApi: {
      title: 'API pubblica',
      description:
        'Script e altri strumenti che leggono e riempiono le lavagne con un token, sotto /api/v1.',
      allow: 'Consenti l’API pubblica',
      hint: 'Ognuno può creare token per il proprio account o per una lavagna e usarli con l’API REST, descritta con OpenAPI e Swagger. Disattivarla risponde subito con 404 a ogni chiamata; i token restano.',
    },
    guestLinks: {
      title: 'Link ospite',
      description:
        'Persone senza account su una lavagna, con un link del proprietario.',
      allow: 'Consenti link ospite',
      hint: 'I proprietari possono far entrare in una lavagna persone senza account con un link che scade. Disattivandolo, tutti gli ospiti escono subito; i link ancora validi tornano a funzionare quando lo riattivi.',
    },
    accounts: {
      title: 'Account',
      description: 'Tutte le persone che hanno un account su questa istanza.',
      find: 'Trova account',
      search: 'Cerca',
      searchPlaceholder: 'Nome o indirizzo email',
      show: 'Mostra',
      sortBy: 'Ordina per',
      count: (count) =>
        plural('it', count, { one: '1 account', other: '# account' }),
      countOf: (shown, all) => `${shown} di ${all} account`,
      administrator: 'Amministratore',
      disabled: 'Disattivato',
      none: 'Nessuno',
      never: 'Mai',
      signIn: 'Accesso',
      emailConfirmed: 'Email confermata',
      boards: 'Lavagne',
      created: 'Creato',
      lastSignIn: 'Ultimo accesso',
      sessions: 'Sessioni',
      actions: 'Azioni',
      moreActions: (name) => `Altre azioni per ${name}`,
      removeAdmin: 'Togli il ruolo di amministratore',
      makeAdmin: 'Rendi amministratore',
      enable: 'Attiva account',
      disable: 'Disattiva account',
      signOut: 'Disconnetti ovunque',
      edit: 'Modifica account…',
      passkeys: (count) =>
        plural('it', count, { one: '1 passkey', other: '# passkey' }),
      provider: 'Servizio di accesso',
      pages: 'Pagine degli account',
      range: (from: number, to: number, total: number) =>
        `${from}–${to} di ${total}`,
      previous: 'Precedente',
      next: 'Successiva',
    },
    filters: {
      all: 'Tutti gli account',
      admins: 'Amministratori',
      disabled: 'Disattivati',
      unconfirmed: 'Email non confermata',
      'never-signed-in': 'Mai entrati',
      'signed-in-now': 'Connessi ora',
      password: 'Accesso con password',
      passkey: 'Accesso con passkey',
      oidc: 'Accesso tramite single sign-on',
    },
    orders: {
      name: 'Nome',
      'last-sign-in': 'Ultimo accesso, più recenti prima',
      created: 'Creazione, più recenti prima',
      boards: 'Lavagne, più numerose prima',
    },
    delete: {
      title: (name) => `Eliminare l’account di ${name}?`,
      explained: (name, email) =>
        `${name} (${email}) non potrà più accedere e verrà rimosso da tutte le lavagne. Non si può annullare.`,
      owns: (count) =>
        plural('it', count, {
          one: 'Questo account possiede 1 lavagna. Che cosa ne facciamo?',
          other: 'Questo account possiede # lavagne. Che cosa ne facciamo?',
        }),
      takeOver: 'Prendi le lavagne',
      takeOverHint:
        'Ne diventi proprietario. Gli altri membri continuano a lavorarci.',
      deleteBoards: 'Elimina le lavagne',
      deleteBoardsHint:
        'Vengono eliminate per sempre, per tutti i loro membri.',
    },
    reset: {
      title: 'Link per reimpostare la password',
      titleFor: (name) => `Link per reimpostare la password di ${name}`,
      button: 'Link di reimpostazione',
      explained:
        'Chi apre il link può impostare una nuova password per questo account. Funziona una volta e per 24 ore. La password attuale resta valida fino ad allora.',
      generate: 'Genera link',
      passOn: (name, until) =>
        `Passa questo link a ${name}. È valido fino al ${until} e non verrà mostrato di nuovo.`,
    },
    edit: {
      title: (name) => `Modifica l’account di ${name}`,
      description:
        'Le modifiche valgono subito. La persona non riceve un’email.',
      confirmed: 'Indirizzo email confermato',
      confirmedHint:
        'Attivalo solo se sai che l’indirizzo appartiene alla persona.',
      ways: 'Modi di accesso',
      hasPassword: 'Ha una password.',
      hasNoPassword: 'Non ha una password.',
      lastWay:
        'L’ultimo modo di accesso non si può rimuovere; invia prima un link per reimpostare la password.',
      loadingPasskeys: 'Caricamento delle passkey…',
      noPasskeys: 'Nessuna passkey.',
      removePasskey: (name) => `Rimuovi la passkey ${name}`,
      oidc: 'Accede tramite single sign-on.',
    },
    log: {
      title: 'Registro',
      description:
        'Che cosa hanno fatto gli amministratori su questa istanza, dal più recente.',
      empty: 'Ancora niente.',
      entries: 'Voci del registro',
      refresh: 'Aggiorna',
      older: 'Mostra le precedenti',
      anAccount: 'un account',
      disabled: (target) => `ha disattivato ${target}`,
      enabled: (target) => `ha attivato ${target}`,
      madeAdmin: (target) => `ha reso ${target} amministratore`,
      removedAdmin: (target) =>
        `ha tolto il ruolo di amministratore a ${target}`,
      signedOut: (target) => `ha disconnesso ${target} ovunque`,
      renamed: (target, name) => `ha rinominato ${target} in ${name}`,
      changedEmail: (target, email) =>
        `ha cambiato l’indirizzo email di ${target} in ${email}`,
      confirmedEmail: (target) =>
        `ha confermato l’indirizzo email di ${target}`,
      edited: (target) => `ha modificato ${target}`,
      passkeyRemoved: (target, passkey) =>
        `ha rimosso la passkey «${passkey}» di ${target}`,
      aPasskeyRemoved: (target) => `ha rimosso una passkey di ${target}`,
      oidcDisconnected: (target) =>
        `ha scollegato il single sign-on di ${target}`,
      resetLink: (target) =>
        `ha creato un link per reimpostare la password di ${target}`,
      deleted: (target) => `ha eliminato ${target}`,
      deletedTookOver: (target, boards) =>
        `ha eliminato ${target} e preso ${plural('it', boards, { one: '1 lavagna', other: '# lavagne' })}`,
      deletedWithBoards: (target, boards) =>
        `ha eliminato ${target} e ${plural('it', boards, { one: '1 lavagna', other: '# lavagne' })}`,
      registration: (open) =>
        open ? 'ha aperto la registrazione' : 'ha chiuso la registrazione',
      videos: (on) => (on ? 'ha consentito i video' : 'ha disattivato i video'),
      history: (on) =>
        on
          ? 'ha attivato la cronologia delle lavagne'
          : 'ha disattivato la cronologia delle lavagne',
      assistants: (on) =>
        on ? 'ha attivato gli assistenti' : 'ha disattivato gli assistenti',
      publicApi: (on) =>
        on ? 'ha attivato l’API pubblica' : 'ha disattivato l’API pubblica',
      noteSize: (size) =>
        `ha impostato la dimensione delle nuove note adesive a ${size}`,
      blockedEmailDomains: 'ha modificato i domini email bloccati',
      allowedEmailDomains: 'ha modificato i domini email consentiti',
      videoUploadMb: (megabytes: string) =>
        `ha impostato il file video più grande a ${megabytes} MB`,
      changed: (key) => `ha cambiato ${key}`,
      created: (target: string) => `ha creato ${target}`,
      invited: (target: string) => `ha creato ${target} e inviato un invito`,
    },
    account: {
      data: 'Account',
      boards: 'Lavagne di proprietà',
      boardsExplained:
        'Solo nomi e numeri. Gli amministratori non vedono il contenuto di una lavagna.',
      noBoards: 'Questo account non possiede lavagne.',
      inBin: 'Nel cestino',
      boardCounts: (elements: number, members: number, changed: string) =>
        `${plural('it', elements, { one: '1 elemento', other: '# elementi' })} · ` +
        `${plural('it', members, { one: '1 membro', other: '# membri' })} · modificata il ${changed}`,
      signIns: 'Accessi recenti',
      signInsExplained:
        'Gli ultimi 20, il più recente per primo, registrati da questa versione. Gli indirizzi IP non vengono conservati.',
      noSignIns: 'Nessun accesso registrato finora.',
      methods: {
        password: 'Password',
        passkey: 'Passkey',
        oidc: 'Accesso unico (SSO)',
        registration: 'Registrazione',
      },
    },
    bulk: {
      toolbar: 'Account selezionati',
      select: (name: string) => `Seleziona ${name}`,
      selectPage: 'Seleziona tutti in questa pagina',
      selected: (count: number) =>
        plural('it', count, { one: '1 selezionato', other: '# selezionati' }),
      disable: 'Disattiva',
      enable: 'Attiva',
      delete: 'Elimina…',
      clear: 'Annulla selezione',
      failed: (failed: number, of: number) =>
        `${failed} su ${of} non sono stati modificati:`,
      deleteTitle: (count: number) => `Eliminare ${count} account?`,
      deleteExplained: (names: string) =>
        `${names} non possono più accedere e vengono rimossi da tutte le lavagne. Non si può annullare.`,
      owns: (count: number) =>
        plural('it', count, {
          one: 'Questi account possiedono 1 lavagna. Cosa succede?',
          other: 'Questi account possiedono # lavagne. Cosa succede?',
        }),
      deleteButton: (count: number) => `Elimina ${count} account`,
    },
    create: {
      button: 'Aggiungi account…',
      title: 'Aggiungi un account',
      explained:
        'Funziona anche con la registrazione chiusa. La persona sceglie una password tramite un link valido 7 giorni: inviato per e-mail se questa istanza può inviarne, altrimenti mostrato qui perché tu lo inoltri.',
      language: 'Lingua dell’invito',
      submit: 'Crea account',
      emailed: (name: string, email: string) =>
        `${name} riceve un’e-mail a ${email} con un link per scegliere una password.`,
      passOn: (name: string, until: string) =>
        `Inoltra questo link a ${name}. Funziona una volta, fino al ${until}, e non verrà mostrato di nuovo.`,
      link: 'Link per scegliere una password',
    },
  },
  trash: {
    intro:
      'Le lavagne che hai eliminato restano qui 30 giorni e poi vengono eliminate per sempre.',
    empty: 'Il cestino è vuoto.',
    list: 'Lavagne eliminate',
    dates: (deleted, purge) =>
      `Eliminata ${deleted} · verrà eliminata per sempre il ${purge}`,
    restoreNamed: (name) => `Ripristina ${name}`,
    restore: 'Ripristina',
    deleteNamed: (name) => `Elimina ${name} per sempre`,
    delete: 'Elimina per sempre',
    deleteTitle: (name) => `Eliminare «${name}» per sempre?`,
    deleteExplained:
      'La lavagna e tutto ciò che contiene spariscono per tutti i suoi membri. Non si può annullare.',
  },
  boards: {
    moved: (name, folder) =>
      folder === null
        ? `«${name}» spostata in Tutte le lavagne.`
        : `«${name}» spostata in «${folder}».`,
    menu: {
      rename: 'Rinomina',
      duplicate: 'Duplica',
      move: 'Sposta in una cartella',
      settings: 'Impostazioni',
      publish: 'Pubblica come modello',
      updateTemplate: 'Aggiorna modello',
      delete: 'Elimina',
      leave: 'Lascia la lavagna',
    },
    folder: {
      contents: (folders, boards) =>
        (folders > 0
          ? plural('it', folders, {
              one: '1 cartella, ',
              other: '# cartelle, ',
            })
          : '') +
        plural('it', boards, { one: '1 lavagna', other: '# lavagne' }),
      sharedBy: (name) => `Condivisa da ${name}`,
      sharedWith: (count) =>
        plural('it', count, {
          one: 'Condivisa con 1 persona',
          other: 'Condivisa con # persone',
        }),
      menu: (name) => `Menu della cartella ${name}`,
      leave: 'Lascia la cartella',
      share: 'Condividi…',
    },
    settings: {
      title: 'Impostazioni della lavagna',
      people: 'Persone con accesso',
      you: '(tu)',
      throughFolder: (role, folder) => `${role}, tramite la cartella ${folder}`,
      makeOwner: 'Rendi proprietario',
      makeOwnerNamed: (name) => `Rendi ${name} proprietario`,
      transferQuestion: (name) => `Rendere ${name} proprietario?`,
      transferExplained: (name, board) =>
        `Rendere ${name} proprietario anche di «${board}»? ${name} potrà fare tutto quello che puoi fare tu: gestire chi ha accesso, rimuovere persone, anche te, ed eliminare la lavagna. Tu resti proprietario.`,
      roleOf: (name) => `Ruolo di ${name}`,
      removeNamed: (name) => `Rimuovi ${name}`,
      addPerson: 'Aggiungi una persona',
      addPlaceholder: (letters) =>
        `Indirizzo email, o ${letters}+ lettere di un nome`,
      matching: 'Persone corrispondenti',
      alreadyMember: 'Già membro',
      newRole: 'Ruolo del nuovo membro',
      add: 'Aggiungi',
      invites: {
        title: 'Link di invito',
        explained:
          'Chi apre un link accede e può entrare nella lavagna con il ruolo del link. Revocare un link impedisce altri ingressi; chi è già entrato resta finché non lo rimuovi.',
        linkFor: (role) =>
          role === 'editor' ? 'Link per gli editor' : 'Link per i lettori',
        created: (date) => `Creato ${date}`,
        inviteLinkFor: (role) =>
          role === 'editor'
            ? 'Link di invito per gli editor'
            : 'Link di invito per i lettori',
        revoke: (role) =>
          role === 'editor'
            ? 'Revoca il link per gli editor'
            : 'Revoca il link per i lettori',
        create: (role) =>
          role === 'editor'
            ? 'Crea un link per gli editor'
            : 'Crea un link per i lettori',
      },
      tokens: {
        title: 'Token API',
        explained:
          'Token per script, assistenti e altri strumenti che raggiungono solo questa lavagna, tramite l’API pubblica e il server MCP. Non consentono mai più del ruolo di chi li ha creati.',
        ownerExplained:
          'Come proprietario vedi i token di tutti su questa lavagna e puoi revocarli.',
        none: 'Non ci sono token per questa lavagna.',
        by: (name) => `di ${name}`,
        off: 'L’amministrazione ha disattivato l’API pubblica e gli assistenti.',
        readOnlyRole: 'Come lettore puoi creare token che leggono soltanto.',
      },
      history: {
        title: 'Cronologia',
        on: 'Questa lavagna conserva una cronologia delle sue modifiche per 90 giorni.',
        off: 'Il proprietario ha disattivato la cronologia di questa lavagna.',
        keep: 'Conserva la cronologia',
        hint: 'I membri possono riprodurre le modifiche degli ultimi 90 giorni e ripristinare uno stato precedente. Disattivata, non viene registrato nulla e la cronologia è nascosta, ma non cancellata.',
      },
      details: {
        title: 'Dettagli',
        created: 'Creata',
        lastWorked: 'Ultima modifica',
        lastOpened: 'Ultima apertura',
        notOpened: 'Non ancora aperta',
        atBy: (at, name) => `${at} da ${name}`,
      },
      deleteExplained:
        'La lavagna finisce nel tuo cestino e sparisce per tutti i suoi membri. Da lì puoi ripristinarla per 30 giorni.',
      leaveExplained:
        'La lavagna sparisce dalla tua panoramica. Per tornare ti serve un nuovo invito.',
      toTrash: 'Sposta nel cestino',
      leave: 'Lascia',
      deleteBoard: 'Elimina lavagna',
    },
    share: {
      title: (name) => `Condividi «${name}»`,
      explained:
        'Le persone che aggiungi qui diventano membri di ogni lavagna tua in questa cartella e nelle cartelle al suo interno, anche di quelle che ci metterai dopo. Le lavagne che togli dalla cartella non sono più condivise con loro.',
      invitesExplained:
        'Chi apre un link accede e può unirsi alla cartella con il ruolo del link, e quindi a ogni tua lavagna al suo interno. Revocare un link impedisce nuovi ingressi; chi è già entrato resta finché non lo rimuovi.',
    },
    edited: (date) => `Modificata ${date}`,
    name: 'Nome',
    move: {
      title: (name) => `Sposta «${name}»`,
      description:
        'Le cartelle sono il tuo ordine personale. Gli altri membri non vedono dove metti una lavagna.',
      folder: 'Cartella',
      noFolder: 'Nessuna cartella',
      shared:
        'Viene spostato per tutte le persone con cui la cartella è condivisa.',
      noFolders:
        'Non hai ancora cartelle. Creane una con «Nuova cartella» nella panoramica.',
      submit: 'Sposta',
    },
  },
  overview: {
    titles: {
      all: 'Tutte le lavagne',
      recent: 'Recenti',
      shared: 'Condivise con me',
    },
    empty: {
      all: 'Qui non ci sono ancora lavagne.',
      folder: 'Questa cartella è vuota.',
      recent: 'Non hai ancora aperto nessuna lavagna.',
      shared: 'Nessuno ha ancora condiviso una lavagna con te.',
    },
    folderNotFound: 'Cartella non trovata',
    backToAll: 'Torna a tutte le lavagne',
    path: 'Percorso',
    search: 'Cerca lavagne',
    importBoard: 'Importa lavagna',
    newFolder: 'Nuova cartella',
    newBoard: 'Nuova lavagna',
    loading: 'Caricamento delle lavagne…',
    showMore: 'Mostra altre lavagne',
    shown: (shown: number, total: number) => `${shown} di ${total} lavagne`,
    imported: (name, skipped) =>
      `«${name}» è stata importata. ${plural('it', skipped, {
        one: '1 elemento è stato tralasciato',
        other: '# elementi sono stati tralasciati',
      })} perché questa versione di Boardcraft non li conosce.`,
    openBoard: 'Apri la lavagna',
    folders: 'Cartelle',
    boards: 'Lavagne',
    noMatch: (query) => `Nessuna lavagna corrisponde a «${query}».`,
    noneTitle: 'Ancora nessuna lavagna',
    noneExplained:
      'Una lavagna è una superficie condivisa per note, forme e frecce. Crea la tua prima lavagna o chiedi a qualcuno un link di invito.',
    createBoard: 'Crea una lavagna',
    untitled: 'Lavagna senza titolo',
    fromTemplate: 'Inizia da un modello',
    createFolder: 'Crea cartella',
    renameBoard: 'Rinomina lavagna',
    publishExplained:
      'Chiunque su questa istanza può iniziare una lavagna dal modello. Mostra la lavagna com’è adesso; le modifiche successive arrivano solo quando lo aggiorni.',
    publish: 'Pubblica',
    updateTitle: (name) => `Aggiornare il modello di «${name}»?`,
    updateExplained:
      'Il modello mostrerà la lavagna com’è adesso. Nome, descrizione e voti restano. Le lavagne già iniziate da lì non cambiano.',
    deleteTitle: (name) => `Eliminare «${name}»?`,
    leaveTitle: (name) => `Lasciare «${name}»?`,
    renameFolder: 'Rinomina cartella',
    leaveFolderTitle: (name) => `Lasciare la cartella «${name}»?`,
    leaveFolderExplained:
      'La cartella e le lavagne che hai tramite essa spariscono dalla tua panoramica. Le lavagne a cui sei stato aggiunto direttamente restano.',
    deleteFolderTitle: (name) => `Eliminare la cartella «${name}»?`,
    deleteFolder: 'Elimina cartella',
    deleteFolderExplained: (target) =>
      `Le lavagne e le cartelle al suo interno vengono conservate e passano in «${target}».`,
  },
  guests: {
    linksTitle: 'Link ospite',
    linksExplained:
      'Chi apre un link ospite entra nella lavagna senza account, con un nome a scelta, finché il link non scade. Gli ospiti non diventano mai membri e non possono reagire, commentare, caricare file né vedere chi ha accesso.',
    linkFor: (role) =>
      role === 'editor'
        ? 'Gli ospiti possono modificare'
        : 'Gli ospiti possono vedere',
    copyLabel: (role) =>
      role === 'editor'
        ? 'Link ospite per modificare'
        : 'Link ospite per vedere',
    endsOn: (date) => `Valido fino al ${date}`,
    untilRevoked: 'Valido finché non lo revochi',
    lifetime: 'Per quanto vale il link',
    lifetimes: {
      day: '1 giorno',
      week: '7 giorni',
      month: '30 giorni',
      none: 'Fino alla revoca',
    },
    create: (role) =>
      role === 'editor'
        ? 'Crea link ospite per modificare'
        : 'Crea link ospite per vedere',
    revoke: (role) =>
      role === 'editor'
        ? 'Revoca link ospite per modificare'
        : 'Revoca link ospite per vedere',
    guestsTitle: 'Ospiti di questo link',
    noGuests: 'Non è ancora entrato nessuno.',
    lastSeen: (date) => `visto l’ultima volta ${date}`,
    remove: (name) => `Rimuovi ${name}`,
    tag: 'Ospite',
    pageTitle: 'Entra come ospite',
    invitedTo: (board) => `Sei invitato su «${board}» come ospite.`,
    chooseTitle: 'Unisciti alla lavagna',
    invitedToBoard: (board) => `Sei invitato su «${board}».`,
    withAccount: 'Unisciti con il mio account',
    withAccountHint: (name) =>
      `Come ${name}. Diventi membro e trovi la lavagna tra le tue lavagne.`,
    alreadyMember: 'Sei già su questa lavagna. Si apre con il tuo account.',
    asGuest: 'Unisciti come ospite',
    asGuestHint: 'Con un nome a tua scelta, senza il tuo account.',
    canEdit: 'Puoi vedere e modificare la lavagna.',
    canView: 'Puoi vedere la lavagna.',
    yourName: 'Il tuo nome',
    nameHint: 'Lo vedono gli altri sulla lavagna.',
    join: 'Entra',
    joining: 'Ingresso…',
    nameMissing: 'Inserisci un nome.',
    invalid: 'Questo link ospite non è più valido.',
    invalidHint: 'Chiedine uno nuovo a chi te l’ha mandato.',
    boardFull:
      'Questa lavagna ha troppi ospiti in questo momento. Riprova più tardi.',
    ended: 'Il tuo accesso a questa lavagna è terminato.',
    endedHint:
      'Il link è stato revocato, è scaduto oppure il proprietario ti ha rimosso.',
  },
  board: {
    colors: {
      yellow: 'Giallo',
      orange: 'Arancione',
      pink: 'Rosa',
      purple: 'Viola',
      blue: 'Blu',
      green: 'Verde',
      ink: 'Nero',
      grey: 'Grigio',
      red: 'Rosso',
      white: 'Bianco',
      brown: 'Marrone',
      lime: 'Lime',
      teal: 'Verde acqua',
      cyan: 'Ciano',
      magenta: 'Magenta',
    },
    shapes: { rectangle: 'Rettangolo', ellipse: 'Ellisse', diamond: 'Rombo' },
    timerModes: { countdown: 'Conto alla rovescia', stopwatch: 'Cronometro' },
    routes: { straight: 'Dritta', elbow: 'Ad angolo', curved: 'Curva' },
    heads: {
      arrow: 'Freccia',
      open: 'Freccia aperta',
      circle: 'Cerchio',
      diamond: 'Rombo',
      bar: 'Barra',
      crowfoot: 'Zampa di gallina',
    },
    dashes: {
      solid: 'Continua',
      dashed: 'Tratteggiata',
      dotted: 'Punteggiata',
    },
    lineWidths: { thin: 'Sottile', medium: 'Media', thick: 'Spessa' },
    penWidths: {
      fine: 'Fine',
      medium: 'Medio',
      bold: 'Spesso',
      highlighter: 'Evidenziatore',
    },
    reactions: {
      'thumbs-up': 'Pollice su',
      'thumbs-down': 'Pollice giù',
      heart: 'Cuore',
      party: 'Festa',
      laugh: 'Risata',
      thinking: 'Pensieroso',
    },
    parkingLabel: 'Fatto',
    inboxLabel: 'Aggiungi le tue note',
    breakout: {
      room: 'Stanza',
      roomNumber: (n) => `Stanza ${n}`,
      menu: 'Stanze per gruppi',
      title: 'Stanze per gruppi',
      intro:
        'Dividi le persone della lavagna in gruppi. Ogni gruppo lavora in una stanza della lavagna.',
      noRooms: 'Sulla lavagna non ci sono ancora stanze.',
      createRooms: 'Crea stanze',
      count: 'Numero di stanze',
      copySelection: 'Copia la selezione in ogni stanza',
      create: 'Crea',
      created: (count) =>
        plural('it', count, {
          one: '1 stanza creata',
          other: '# stanze create',
        }),
      unassigned: 'In nessuna stanza',
      nobody: 'Ancora nessuno',
      away: 'assente',
      moveTo: (name) => `Stanza di ${name}`,
      noRoom: 'Nessuna stanza',
      shuffle: 'Mescola',
      shuffleHint: 'Distribuisci tutti in modo uniforme nelle stanze',
      duration: 'Durata',
      minutes: (minutes) => `${minutes} min`,
      noTimer: 'Senza timer',
      start: 'Avvia i gruppi',
      needsPeople: 'Prima metti delle persone nelle stanze.',
      running: 'Gruppi in corso',
      bringBack: 'Riporta indietro tutti',
      manage: 'Gestisci le stanze',
      goTo: 'Vai in una stanza',
      inRoom: (name) => `Sei in ${name}`,
      backToRoom: 'Torna nella mia stanza',
      timesUp: 'Tempo scaduto',
      notInRoom: 'Non sei in nessuna stanza',
      sentTo: (name) => `Ora sei in ${name}`,
      ended: 'I gruppi sono terminati',
      bar: 'Gruppi',
      refused: {
        breakout_running: 'Ci sono già gruppi in corso.',
        breakout_empty: 'Prima metti delle persone nelle stanze.',
        failed: 'Non è stato possibile modificare i gruppi.',
        offline: 'Nessuna connessione: ora non puoi modificare i gruppi.',
      },
    },
    tools: {
      select: 'Seleziona',
      hand: 'Sposta la vista',
      note: 'Nota adesiva',
      shape: 'Forma',
      text: 'Testo',
      pen: 'Penna',
      eraser: 'Gomma',
      arrow: 'Freccia',
      icon: 'Emoji e icone',
      timer: 'Timer',
      todo: 'Lista di cose da fare',
      parking: 'Parcheggio',
      inbox: 'Casella delle note',
      pad: 'Blocchetto di note',
      dotpool: 'Riserva di bollini',
      mood: 'Barometro dell’umore',
      ranking: 'Classifica',
      wheel: 'Ruota della fortuna',
      poll: 'Sondaggio',
      table: 'Tabella',
      timeline: 'Linea del tempo',
      matrix: 'Matrice 2×2',
      mindmap: 'Mappa mentale',
      room: 'Stanza',
      anonymous: 'Area anonima',
      image: 'Immagine',
      video: 'Video',
      link: 'Link',
    },
    table: {
      column: (n) => `Colonna ${n}`,
      row: (n) => `Riga ${n}`,
      unnamed: 'senza nome',
      name: (columns, columnNames, rows, rowNames) =>
        `Tabella con ${plural('it', columns, { one: '1 colonna', other: '# colonne' })}: ${columnNames}` +
        (rows === 0
          ? ''
          : `; ${plural('it', rows, { one: '1 riga', other: '# righe' })}: ${rowNames}`),
      sorted: (count, where) =>
        `${plural('it', count, { one: 'Una nota inserita', other: '# note inserite' })} in ${where}`,
      aColumn: 'una colonna',
      aRow: 'una riga',
      theColumn: 'la colonna',
      theRow: 'la riga',
      added: (name) => `Aggiunta: ${name}`,
      removed: (name) => `Rimossa: ${name}`,
    },
    timeline: {
      milestone: 'Traguardo',
      phase: 'Fase',
      today: 'Oggi',
      week: (n) => `S${n}`,
      quarter: (n) => `T${n}`,
      scales: {
        day: 'Giorni',
        week: 'Settimane',
        month: 'Mesi',
        quarter: 'Trimestri',
      },
      name: (start, end, milestones, phases) =>
        `Linea del tempo dal ${start} al ${end}, ${plural('it', milestones, { one: '1 traguardo', other: '# traguardi' })}, ${plural('it', phases, { one: '1 fase', other: '# fasi' })}`,
      dated: (count, date) =>
        `${plural('it', count, { one: 'Una nota messa', other: '# note messe' })} al ${date}`,
      settings: 'Impostazioni della linea del tempo',
      start: 'Inizio',
      end: 'Fine',
      scale: 'Scala',
      milestones: 'Traguardi',
      phases: 'Fasi',
      addMilestone: 'Aggiungi traguardo',
      addPhase: 'Aggiungi fase',
      noMilestones: 'Ancora nessun traguardo.',
      noPhases: 'Ancora nessuna fase.',
      title: 'Titolo',
      date: 'Data',
      from: 'Dal',
      to: 'Al',
      lane: 'Corsia',
      laneNumber: (n) => `Corsia ${n}`,
      remove: (name) => `Rimuovi ${name}`,
    },
    matrix: {
      templates: {
        effort: {
          name: 'Sforzo / valore',
          x: 'Sforzo',
          y: 'Valore',
          quadrants: [
            'Vittorie rapide',
            'Grandi scommesse',
            'Riempitivi',
            'Perdite di tempo',
          ],
        },
        urgent: {
          name: 'Urgente / importante',
          x: 'Urgenza',
          y: 'Importanza',
          quadrants: ['Pianificare', 'Fare subito', 'Eliminare', 'Delegare'],
        },
        risk: {
          name: 'Probabilità / impatto',
          x: 'Probabilità',
          y: 'Impatto',
          quadrants: ['Osservare', 'Agire subito', 'Accettare', 'Ridurre'],
        },
        blank: {
          name: 'Vuota',
          x: 'Asse 1',
          y: 'Asse 2',
        },
      },
      where: [
        'in alto a sinistra',
        'in alto a destra',
        'in basso a sinistra',
        'in basso a destra',
      ],
      untitled: 'senza titolo',
      quadrant: (where, title, count) =>
        `${where}: ${title}, ${plural('it', count, { one: '1 nota adesiva', other: '# note adesive' })}`,
      name: (x, y, quadrants) =>
        `Matrice 2×2, ${x} verso destra, ${y} verso l’alto; ${quadrants}`,
    },
    comments: {
      refusals: {
        too_many_comments:
          'Questo elemento ha già tutti i commenti che può avere.',
        forbidden:
          'Solo chi l’ha scritto e il proprietario della lavagna possono eliminare un commento.',
      },
    },
    announce: {
      wheelPicked: (text) => `La ruota ha scelto ${text}.`,
      pasted: (count) =>
        plural('it', count, {
          one: '1 elemento incollato.',
          other: '# elementi incollati.',
        }),
      copied: (count) =>
        plural('it', count, {
          one: '1 elemento copiato.',
          other: '# elementi copiati.',
        }),
      imagesNotPasted:
        'Non è stato possibile incollare le immagini su questa lavagna.',
      pastedWithoutImages:
        'Incollato senza le immagini, che non è stato possibile copiare su questa lavagna.',
      connected: (count) =>
        plural('it', count, {
          one: 'Collegati con una freccia.',
          other: 'Collegati con # frecce.',
        }),
      locked: 'Bloccato',
      unlocked: 'Sbloccato',
      deleted: (count) =>
        plural('it', count, {
          one: 'Eliminato',
          other: '# elementi eliminati',
        }),
      focus: (description, at, of, selected) =>
        `${description}, ${at} di ${of}${selected ? ', selezionato' : ''}`,
      selected: (count) =>
        plural('it', count, {
          one: 'Selezionato',
          other: 'Selezionato, # elementi in tutto',
        }),
      notSelected: (count) =>
        count === 0
          ? 'Non selezionato'
          : plural('it', count, {
              one: 'Non selezionato, 1 elemento resta selezionato',
              other: 'Non selezionato, # elementi restano selezionati',
            }),
      aligned: {
        left: 'Allineati a sinistra',
        centerX: 'Allineati sui centri orizzontali',
        right: 'Allineati a destra',
        top: 'Allineati in alto',
        centerY: 'Allineati sui centri verticali',
        bottom: 'Allineati in basso',
      },
      distributedX: 'Distribuiti orizzontalmente',
      distributedY: 'Distribuiti verticalmente',
      imagesPlaced: (count) =>
        plural('it', count, {
          one: 'Immagine posizionata',
          other: '# immagini posizionate',
        }),
      pastedImage: 'Immagine incollata',
      stacked: (count) =>
        plural('it', count, {
          one: 'Una nota impilata',
          other: '# note impilate',
        }),
      spread: (count) =>
        plural('it', count, {
          one: '1 nota distribuita',
          other: '# note distribuite',
        }),
      tookTop: 'Presa la nota in cima alla pila',
      grouped: (count) => `${count} elementi raggruppati`,
      ungrouped: 'Separati',
      inboxOffline:
        'La casella si potrà riaprire quando la lavagna sarà connessa.',
      commentsOffline:
        'I commenti si potranno scrivere ed eliminare quando la lavagna sarà connessa.',
      commentFailed: 'Non è stato possibile salvare il commento.',
      inboxFailed: 'Non è stato possibile aprire o chiudere la casella.',
      timesUp: (label) =>
        label === '' ? 'Tempo scaduto' : `Tempo scaduto: ${label}`,
      stoppedFollowing: (name) => `Non segui più ${name}.`,
      followsYou: (name) => `${name} segue la tua vista.`,
      tooManyReactions: (count) =>
        `Questa nota ha già ${count} reazioni diverse, tutte quelle che può mostrare.`,
      todoToggled: (text, done) =>
        `${text || 'Voce'} ${done ? 'fatta' : 'da fare'}`,
      chooseFirst: 'Scegli prima un’emoji o un’icona',
      linkPlaced: 'Scheda link posizionata',
      linkChanged: 'Link modificato',
      videoPlaced: 'Video posizionato',
      listFull: (count) => `Una lista contiene al massimo ${count} voci`,
      chosen: (name) =>
        `${name} scelto. Fai clic sulla lavagna per posizionarlo.`,
      linkCopied: 'Link copiato',
      timerRefusals: {
        timer_exists: 'C’è già un timer in corso.',
        forbidden: 'Solo gli editor possono controllare il timer.',
      },
      timerOffline:
        'Il timer si potrà di nuovo controllare quando la lavagna sarà connessa.',
      timersOffline:
        'I timer si potranno di nuovo controllare quando la lavagna sarà connessa.',
      videosOffline:
        'I video si potranno di nuovo controllare quando la lavagna sarà connessa.',
      timerFailed: 'Non è stato possibile modificare il timer.',
      videoFailed: 'Non è stato possibile controllare il video.',
    },
    you: 'Tu',
    reading: {
      locked: (described) => `${described}, bloccato`,
      noteWithDrawing: (color) =>
        `Nota adesiva (${color.toLowerCase()}) con disegno`,
      note: (color) => `Nota adesiva (${color.toLowerCase()})`,
      shape: (color, shape) => `${shape} (${color.toLowerCase()})`,
      text: 'Testo',
      drawing: (color) => `Disegno (${color.toLowerCase()})`,
      arrow: 'Freccia',
      line: 'Linea',
      icon: (color, icon) => `Icona «${icon}» (${color.toLowerCase()})`,
      emoji: (emoji) => `Emoji ${emoji}`,
      image: 'Immagine',
      link: (site) => `Link a ${site}`,
      video: (provider) => `Video di ${provider}`,
      timer: (color, mode) => `${mode} (${color.toLowerCase()})`,
      centre: 'Centro della mappa mentale',
      inName: (mode) => mode.toLowerCase(),
      topic: 'Argomento',
      parking: (color) => `Parcheggio (${color.toLowerCase()})`,
      inbox: (color) => `Casella delle note (${color.toLowerCase()})`,
      pad: (color) => `Blocchetto di note (${color.toLowerCase()})`,
      mood: (count, average, named) =>
        `Barometro dell’umore, ${named ? 'con nomi' : 'anonimo'}, ${plural('it', count, { one: '1 risposta', other: '# risposte' })}${average === null ? '' : `, media ${average} su 100`}`,
      ranking: (color, title, count, first) =>
        `Classifica (${color.toLowerCase()})${title === '' ? '' : ` «${title}»`}, ${plural('it', count, { one: '1 voce', other: '# voci' })}${first === '' ? '' : `, in testa: ${first}`}`,
      poll: (question, count, leading, named, closed) =>
        `Sondaggio «${question}», ${named ? 'con i nomi' : 'anonimo'}, ${plural('it', count, { one: '1 voto', other: '# voti' })}${leading === null ? '' : `, in testa: ${leading}`}${closed ? ', chiuso' : ''}`,
      dotPool: (colors, named) =>
        `Riserva di bollini (${colors.toLowerCase()}), ${named ? 'con nomi' : 'anonima'}`,
      wheel: (count, pick) =>
        `Ruota della fortuna, ${plural('it', count, { one: '1 voce', other: '# voci' })}${pick === undefined ? '' : `, ultima estrazione: ${pick}`}`,
      dot: (color, name) =>
        `Bollino (${color.toLowerCase()})${name === undefined ? '' : ` di ${name}`}`,
      room: (color, name) => `Stanza (${color.toLowerCase()}) «${name}»`,
      anonymousArea: (color, name) =>
        `Area anonima (${color.toLowerCase()}) «${name}»`,
      todo: (color, progress) =>
        `Lista di cose da fare (${color.toLowerCase()})${progress === '' ? '' : `, ${progress} fatte`}`,
      level: (depth) => `livello ${depth}`,
      children: (count) =>
        count === 0
          ? 'nessun sottoargomento'
          : plural('it', count, {
              one: '1 sottoargomento',
              other: '# sottoargomenti',
            }),
      folded: (hidden) => `chiuso, ${hidden} nascosti`,
      quoted: (kind, text) => `${kind} «${text}»`,
      between: (kind, start, end) => `${kind} tra ${start} e ${end}`,
      fromTo: (kind, start, end) =>
        [kind, start && `da ${start}`, end && `a ${end}`]
          .filter(Boolean)
          .join(' '),
      nothingSelected: 'Niente selezionato',
      oneSelected: (described) => `${described}, selezionato`,
      manySelected: (count) => `${count} elementi selezionati`,
    },
    timer: {
      notStarted: 'non avviato',
      setTo: (time) => `impostato su ${time}`,
      timesUp: 'tempo scaduto',
      left: (time, paused) => `mancano ${time}${paused ? ', in pausa' : ''}`,
      counted: (time, paused) => `${time}${paused ? ', in pausa' : ''}`,
    },
    ranking: {
      mine: 'La mia',
      result: 'Risultato',
      ownHint: 'Trascina per ordinare il tuo ordine',
      sortedCount: (count) =>
        count === 0
          ? 'Nessuno ha ancora ordinato'
          : plural('it', count, {
              one: '1 persona ha ordinato',
              other: '# persone hanno ordinato',
            }),
      sortedBy: (names) => `Ordinato da ${names}`,
      label: (title) => (title === '' ? 'Classifica' : `Classifica ${title}`),
      editing: (ranking) => `Modifica di ${ranking}`,
      titleField: 'Titolo della classifica',
      entry: (place) => `Posto ${place}`,
      emptyEntry: 'Voce vuota',
      moveHint: 'Trascina per spostare, oppure Alt + frecce',
      move: (entry) => `Sposta ${entry === '' ? 'la voce' : entry}`,
      frozen: 'Bloccata',
      settings: 'Impostazioni della classifica',
      own: 'Ognuno ordina per conto suo',
      ownOn:
        'Ogni persona ordina il proprio ordine; la classifica mostra il risultato.',
      ownOff: 'Tutti ordinano una lista comune.',
      names: 'Mostra i nomi',
      namesOn: 'Il risultato indica chi ha ordinato.',
      namesOff: 'Nessuno vede chi ha ordinato come.',
      top: 'Posti in evidenza',
      fewer: 'Evidenzia meno posti',
      more: 'Evidenzia più posti',
      freeze: 'Blocca l’ordine',
      thaw: 'Sblocca l’ordine',
      showMine: 'Mostra il mio ordine',
      showResult: 'Mostra il risultato',
      unrank: 'Ritira il mio ordine',
      clear: 'Ritira tutti gli ordini',
      addEntry: 'Aggiungi voce',
      full: (max) => `Una classifica contiene al massimo ${max} voci.`,
      moved: (entry, place) =>
        `${entry === '' ? 'Voce' : entry} spostata al posto ${place}`,
      added: (entry) =>
        `${entry === '' ? 'Nota' : entry} aggiunta alla classifica`,
      average: (average) => `posto medio ${average}`,
    },
    todo: {
      progress: (done, total, hidden) =>
        total === 0
          ? ''
          : `${done} di ${total}` + (hidden > 0 ? ` · ${hidden} nascoste` : ''),
    },
    poll: {
      newQuestion: 'Domanda?',
      yes: 'Sì',
      no: 'No',
      votes: (count) => plural('it', count, { one: '1 voto', other: '# voti' }),
      result: (count, percent) =>
        `${plural('it', count, { one: '1 voto', other: '# voti' })}, ${percent}`,
      closed: 'Chiuso',
      votedBy: (names) => `Scelta da ${names}`,
      yourChoice: 'La tua scelta',
      settings: 'Impostazioni del sondaggio',
      question: 'Domanda',
      answers: 'Risposte',
      answer: (n) => `Risposta ${n}`,
      addAnswer: 'Aggiungi una risposta',
      removeAnswer: (n) => `Rimuovi la risposta ${n}`,
      multi: 'Più risposte per persona',
      names: 'Mostra chi ha votato',
      namesOn: 'Ogni risposta mostra chi l’ha scelta.',
      namesOff: 'Nessuno vede chi ha votato cosa.',
      hide: 'Nascondi il risultato',
      hideOn: 'Si vede solo il numero dei voti finché non mostri il risultato.',
      hideOff: 'Tutti vedono il risultato mentre si vota.',
      close: 'Chiudi il sondaggio',
      open: 'Riapri il sondaggio',
      restart: 'Ricomincia',
      yourVote: 'Il tuo voto',
      closedHint: 'Il sondaggio è chiuso: nessuno può votare.',
    },
    menu: {
      board: 'Lavagna',
      selection: 'Selezione',
      selectAll: 'Seleziona tutto',
      selectSeveral: 'Seleziona più elementi',
      editLabel: 'Modifica il titolo',
      unparkAll: 'Togli tutti dal parcheggio',
      duplicate: 'Duplica',
      toFront: 'Porta in primo piano',
      toBack: 'Porta in fondo',
      connect: 'Collega con frecce',
      rotate: 'Ruota di 90°',
      straighten: 'Raddrizza',
      tearOff: 'Stacca una nota',
      takeDot: 'Prendi un bollino',
      stack: 'Impila',
      takeTop: 'Prendi la nota in cima',
      spreadRow: 'Distribuisci in fila',
      spreadGrid: 'Distribuisci a griglia',
      group: 'Raggruppa',
      ungroup: 'Separa',
      lock: 'Blocca',
      unlock: 'Sblocca',
      delete: 'Elimina',
      align: {
        left: 'Allinea a sinistra',
        centerX: 'Allinea i centri orizzontali',
        right: 'Allinea a destra',
        top: 'Allinea in alto',
        centerY: 'Allinea i centri verticali',
        bottom: 'Allinea in basso',
      },
      distribute: {
        x: 'Distribuisci orizzontalmente',
        y: 'Distribuisci verticalmente',
      },
    },
    bar: {
      colour: 'Colore',
      shapeColour: 'Colore della forma',
      timerColour: 'Colore del timer',
      iconColour: 'Colore dell’icona',
      comments: (count) => (count === 0 ? 'Commenti' : `Commenti (${count})`),
      editLink: 'Modifica link',
      playTogether: 'Riproduci per tutti',
      dotPool: 'Impostazioni della riserva',
      dotColours: 'Colori dei bollini',
      dotColoursHint: 'Fino a sei.',
      dotNames: 'Mostra i nomi sui bollini',
      dotNamesOn: 'Ogni bollino mostra chi l’ha messo.',
      dotNamesOff: 'Nessuno vede chi ha messo quale bollino.',
      moodSettings: 'Impostazioni del barometro dell’umore',
      moodMine: 'Il tuo cursore',
      moodNotYet: 'Non ancora posizionato',
      moodOf: 'su 100',
      moodUnset: 'Ritira il mio cursore',
      moodClear: 'Ritira tutti i cursori',
      moodNames: 'Mostra i nomi sui cursori',
      moodNamesOn: 'Ogni cursore mostra di chi è.',
      moodNamesOff: 'Nessuno vede di chi è ogni cursore.',
      moodHint: 'Premi la scala per posizionare il tuo cursore',
      wheelSettings: 'Impostazioni della ruota',
      wheelEntries: 'Voci',
      wheelEntriesHint: 'Una per riga, fino a 100.',
      wheelPeople: 'Aggiungi le persone sulla lavagna',
      wheelNotes: (count) =>
        plural('it', count, {
          one: 'Aggiungi la nota adesiva selezionata',
          other: 'Aggiungi le # note adesive selezionate',
        }),
      wheelOnce: 'Ognuno una sola volta',
      wheelOnceOn: 'Ciò che esce viene tolto finché non ricominci.',
      wheelOnceOff: 'Ogni voce può uscire di nuovo.',
      wheelSpin: 'Gira',
      wheelReset: 'Ricomincia',
      wheelLeft: (left, all) => `${left} di ${all} rimaste`,
      wheelTap: 'Premi il centro per girare',
      wheelEmpty: 'Aggiungi voci per girare',
      wheelAllPicked: 'È uscito tutto',
      matrixSettings: 'Impostazioni della matrice',
      matrixTemplate: 'Modello',
      matrixTemplateHint:
        'Imposta assi, titoli e colori. Le note adesive restano dove sono.',
      matrixCounts: 'Mostra il conteggio',
      matrixCountsHint: 'Ogni quadrante mostra quante note adesive contiene.',
      textSize: 'Dimensione del testo',
      showDone: 'Mostra fatte',
      hideDone: 'Nascondi fatte',
      defaultSize: 'Dimensione predefinita',
      spreadOut: 'Distribuisci',
      react: 'Reagisci',
      reactions: 'Reazioni',
      moreEmoji: 'Altre emoji…',
      reactWith: 'Reagisci con un’emoji',
      editText: 'Modifica il testo',
      mark: 'Segno',
      marks: 'Segni',
      moreMarks: 'Altre emoji e icone…',
      removeMark: 'Togli il segno',
      markWith: 'Segna con un’emoji o un’icona',
      markNames: {
        plus: 'Più',
        minus: 'Meno',
        thumbsUp: 'Pollice in su',
        thumbsDown: 'Pollice in giù',
        check: 'Spunta',
        cross: 'Croce',
        question: 'Punto interrogativo',
        star: 'Stella',
        warning: 'Attenzione',
        idea: 'Idea',
      },
    },
    island: {
      boardMenu: ', menu della lavagna',
      background: 'Sfondo',
      grid: 'Griglia',
      plain: 'Vuoto',
      timer: 'Timer',
      exportImage: 'Esporta come immagine',
      exportPdf: 'Esporta come PDF…',
      resultsPdf: 'Documento dei risultati (PDF)…',
      exportFile: 'Esporta come file Boardcraft',
      snapping: 'Aggancio',
      snapGrid: 'Aggancia alla griglia',
      noGrid: 'Questa lavagna non mostra una griglia.',
      snapElements: 'Aggancia agli elementi',
      snapsBoth: 'Si aggancia alla griglia e agli elementi',
      snapsGrid: 'Si aggancia solo alla griglia',
      snapsElements: 'Si aggancia solo agli elementi',
      snapsOff: 'Disattivato',
    },
    history: {
      of: (name) => `Cronologia di ${name}`,
      back: 'Torna alla lavagna',
      loading: 'Caricamento della cronologia…',
      empty:
        'Questa lavagna non ha ancora una cronologia. Inizia con la prossima modifica.',
      gap: 'Mentre la cronologia era disattivata',
      guest: 'Un ospite o un account eliminato',
      somebody: 'Qualcuno',
      title: 'Macchina del tempo',
      stepBack: 'Passo indietro',
      stepForward: 'Passo avanti',
      pause: 'Pausa',
      play: 'Riproduci',
      step: 'Passo',
      stepOf: (position, total) => `Passo ${position} di ${total}`,
      start: 'Inizio',
      speed: 'Velocità',
      restore: 'Ripristina questo stato',
      restoreTitle: 'Ripristinare questo stato?',
      restoreExplained: 'La lavagna tornerà com’era a questo passo, per tutti.',
    },
    editor: {
      label: 'Titolo',
      columnName: 'Nome della colonna',
      rowName: 'Nome della riga',
      quadrantTitle: 'Titolo del quadrante',
      axisName: 'Nome dell’asse',
      list: (title) =>
        title === ''
          ? 'Lista di cose da fare'
          : `Lista di cose da fare ${title}`,
      editing: (list) => `Modifica: ${list}`,
      emptyEntry: 'Voce vuota',
      listTitle: 'Titolo della lista',
      title: 'Titolo',
      move: (entry) => `Sposta ${entry === '' ? 'la voce' : entry}`,
      dragHint: 'Trascina per spostare, oppure Alt + frecce',
      entry: (n) => `Voce ${n}`,
    },
    inbox: {
      underAMinute: 'manca meno di un minuto',
      left: (hours, minutes) =>
        hours === 0
          ? `mancano ${minutes} min`
          : minutes === 0
            ? `mancano ${hours} h`
            : `mancano ${hours} h ${minutes} min`,
      minutes: (n) => `${n} min`,
      hours: (n) => `${n} h`,
      day: '1 giorno',
      fallbackName: 'casella delle note',
      closed: 'Chiusa agli ospiti',
      scan: (left) => `Scansiona per inviare una nota · ${left}`,
      howLong: 'Per quanto',
      openFor: (name, duration) => `Apri ${name} agli ospiti per ${duration}`,
      open: 'Apri agli ospiti',
      copyLink: 'Copia il link',
      qr: (name) => `Codice QR per inviare note a ${name}`,
      qrClosed: 'Chiusa',
      close: (name) => `Chiudi ${name}`,
    },
    commentsPanel: {
      title: 'Commenti',
      close: 'Chiudi i commenti',
      none: 'Ancora nessun commento.',
      deleteBy: (name) => `Elimina il commento di ${name}`,
      delete: 'Elimina il commento',
      write: 'Scrivi un commento',
      placeholder: 'Scrivi un commento…',
      send: 'Commenta',
    },
    parking: {
      lot: 'parcheggio',
      parkedIn: (lot) => `Parcheggiato in ${lot}`,
      nobody: 'Ancora nessuno parcheggiato',
      count: (done, total) =>
        plural('it', done, {
          one: `# su ${total} ha finito`,
          other: `# su ${total} hanno finito`,
        }),
      parkMe: 'Parcheggiami',
      unparkMe: 'Toglimi dal parcheggio',
      youUnpark: 'Tu, parcheggiato: esci',
      away: '(assente)',
    },
    timerUi: {
      board: 'Timer della lavagna',
      paused: 'In pausa',
      startedBy: (name) => `Avviato da ${name}`,
      startedByPrefix: 'Avviato da ',
      resume: 'Riprendi',
      stop: 'Ferma',
      endSound: 'Suono finale',
      dialogDescription:
        'Un conto alla rovescia che tutti vedono su questa lavagna.',
      presets: 'Preimpostati',
      ownTime: 'Tempo personalizzato',
      minutes: 'Minuti',
      seconds: 'Secondi',
      start: 'Avvia',
      range: 'Scegli un tempo da 5 secondi a 3 ore.',
      settings: 'Impostazioni del timer',
      labelExample: 'Gruppo A',
      mode: 'Modalità',
      time: 'Tempo',
      resets: 'Una nuova modalità o un nuovo tempo azzera il timer.',
      sound: 'Suono del timer',
      fallbackName: 'timer',
      reset: 'Azzera',
      addMinute: '+1 min',
      command: (action, label) => `${action}: ${label}`,
    },
    people: {
      reconnecting: 'Riconnessione…',
      list: 'Persone su questa lavagna',
      you: (name) => `${name} (tu)`,
      follow: (name) => `Segui ${name}`,
      stopFollowing: (name) => `Smetti di seguire ${name}`,
      following: (name) => `Stai seguendo ${name}`,
      share: 'Condividi',
    },
    video: {
      name: (title, provider) =>
        title === '' ? `Video di ${provider}` : `${title} (${provider})`,
      play: (name) => `Riproduci ${name}`,
      playTogether: (name) => `Riproduci ${name} per tutti`,
      pauseTogether: (name) => `Metti in pausa ${name} per tutti`,
      close: (name) => `Chiudi ${name}`,
      together: (name) => `${name}, riprodotto per tutti`,
      position: (name) => `Posizione in ${name}`,
      soundOn: 'Attiva l’audio',
      unmute: (name) => `Attiva l’audio di ${name}`,
      mute: (name) => `Disattiva l’audio di ${name}`,
      onlyProviders: 'Si possono mostrare solo video di YouTube e Vimeo.',
      dialogDescription:
        'Incolla un link a un video su YouTube o Vimeo. Da lì non viene caricato nulla finché qualcuno non lo riproduce.',
      link: 'Link',
      add: 'Aggiungi video',
      fileSource: 'file video',
      dialogDescriptionWithFiles:
        'Incolla un link a un video su YouTube o Vimeo, oppure carica un tuo file MP4 o WebM.',
      orFile: 'Oppure carica un file video',
      chooseFile: 'File video',
      fileHint: (megabytes: number) =>
        `MP4 o WebM, al massimo ${megabytes} MB. Un fotogramma del video diventa la sua anteprima.`,
      upload: 'Carica video',
      uploading: (percent: number) => `Caricamento … ${percent} %`,
      uploadProgress: 'Avanzamento del caricamento',
      tooLarge: (megabytes: number) =>
        `Il video è più grande di ${megabytes} MB.`,
      notPlayable:
        'Questo browser non può riprodurre il file. Sono accettati solo video MP4 e WebM.',
      cannotPlayHere: 'Questo video non può essere riprodotto qui.',
      dropHint: 'Rilascia un file video per caricarlo',
    },
    link: {
      open: (name) => `Apri ${name} in una nuova scheda`,
      openShort: 'Apri link',
      onlyWeb:
        'Si possono aggiungere solo indirizzi web che iniziano con http:// o https://.',
      dialogDescription:
        'Incolla l’indirizzo di una pagina web. Boardcraft legge una volta il suo titolo, la descrizione e l’immagine di anteprima; il tuo browser non carica la pagina.',
      address: 'Indirizzo',
      add: 'Aggiungi link',
      editTitle: 'Modifica link',
      reading: 'Lettura della pagina …',
    },
    pdf: {
      title: 'Esporta come PDF',
      paper: 'Carta',
      papers: {
        fit: 'Tutta la lavagna su una pagina',
        a4: 'A4',
        a3: 'A3',
        letter: 'Lettera',
      },
      orientation: 'Orientamento',
      landscape: 'Orizzontale',
      portrait: 'Verticale',
      split:
        'La lavagna viene stampata nella sua dimensione e divisa su tutte le pagine necessarie, al massimo 64.',
      print: 'Apri la finestra di stampa',
      failed: 'Non è stato possibile creare il PDF.',
    },
    picker: {
      emoji: 'Emoji',
      searchEmoji: 'Cerca emoji',
      loadingEmoji: 'Caricamento delle emoji…',
      emojiFailed: 'Non è stato possibile caricare le emoji.',
      noEmoji: 'Nessuna emoji trovata',
      allEmoji: 'Tutte le emoji',
      icons: 'Icone',
      searchIcons: 'Cerca icone',
      loadingIcons: 'Caricamento delle icone…',
      iconsFailed: 'Non è stato possibile caricare le icone.',
      noIcon: 'Nessuna icona trovata',
      allIcons: 'Tutte le icone',
      results: 'Risultati',
      recent: 'Recenti',
      reactHint: 'Scegli un’emoji per reagire.',
      markHint: 'Scegli un’emoji o un’icona per l’argomento.',
      emojiHint: 'Scegli un’emoji, poi fai clic sulla lavagna.',
      iconHint: 'Scegli un’icona, poi fai clic sulla lavagna.',
      place: (emoji) => `Fai clic sulla lavagna per posizionare ${emoji}.`,
      placeQuoted: (icon) =>
        `Fai clic sulla lavagna per posizionare «${icon}».`,
      kind: 'Tipo',
      category: 'Categoria',
      allCategories: 'Tutte le categorie',
      opacity: 'Opacità',
      noFill: 'Nessun riempimento',
      head: (end) => (end === 'start' ? 'Punta all’inizio' : 'Punta alla fine'),
      none: 'Nessuna',
      style: 'Stile',
      width: 'Spessore',
      form: 'Forma',
      skinTone: 'Carnagione',
      skinTones: {
        0: 'Nessuna carnagione',
        1: 'Carnagione chiara',
        2: 'Carnagione medio-chiara',
        3: 'Carnagione media',
        4: 'Carnagione medio-scura',
        5: 'Carnagione scura',
      },
    },
    tableControls: {
      'add-column': 'Aggiungi una colonna',
      'add-row': 'Aggiungi una riga',
      'remove-column': 'Rimuovi questa colonna',
      'remove-row': 'Rimuovi questa riga',
    },
    mindmap: {
      addChild: 'Aggiungi un sottoargomento (Tab)',
      addBelow: 'Aggiungi un argomento sotto (Invio)',
    },
    minimap: {
      name: 'Minimappa',
      description:
        'Una panoramica di tutta la lavagna. Premendoci sopra, la vista si sposta lì.',
    },
    words: {
      content: 'Contenuto della lavagna',
      empty: 'Su questa lavagna non c’è ancora niente.',
    },
    canvas: {
      description:
        'La lavagna. Gli elementi si creano, si spostano e si ridimensionano con un puntatore. Tab e Maiusc+Tab passano da un elemento all’altro in ordine di lettura, e Spazio aggiunge l’elemento alla selezione o lo toglie. Ctrl o Cmd con A seleziona tutto ciò che non è bloccato. Le frecce spostano la selezione, Invio ne modifica il testo, Canc la elimina, Ctrl o Cmd con Maiusc e L la blocca o la sblocca, e Maiusc+F10 o il tasto del menu contestuale apre il suo menu, che la duplica, la ordina, la allinea e la distribuisce. Con più elementi selezionati, il menu li collega con frecce nell’ordine in cui sono stati selezionati, e Alt+Maiusc con una freccia aggiunge una copia collegata accanto all’unico elemento selezionato. I due punti seguiti dal nome di un’emoji, e Invio, posizionano quell’emoji. Segue un elenco di tutto ciò che c’è sulla lavagna.',
    },
    screen: {
      loading: 'Caricamento della lavagna…',
      dismiss: 'Chiudi',
      imageFailed: 'Non è stato possibile creare l’immagine.',
      notFound: 'Lavagna non trovata',
      notFoundExplained: 'Questa lavagna non esiste, oppure non ne sei membro.',
    },
    toolbar: {
      twoRows: 'Due righe',
      twoColumns: 'Due colonne',
      noRoomForOneRow:
        'Una sola riga non entra nella finestra, quindi la barra degli strumenti resta su due righe',
      noRoomForOneColumn:
        'Una sola colonna non entra nella finestra, quindi la barra degli strumenti resta su due colonne',
      tools: 'Strumenti',
      move: 'Sposta la barra degli strumenti',
      moveHint:
        'Trascinala dove vuoi, doppio clic per ripristinarla; le frecce la portano su un bordo',
      more: 'Altri strumenti',
      customize: 'Personalizza la barra degli strumenti…',
      noteColour: 'Colore della nota adesiva',
      penColour: 'Colore della penna',
      penWidth: 'Spessore della penna',
      stylusOnly: 'Disegna solo lo stilo',
    },
    zoom: {
      island: 'Cronologia e zoom',
      undo: 'Annulla',
      redo: 'Ripeti',
      out: 'Riduci',
      in: 'Ingrandisci',
      reset: 'Torna al 100 %',
      level: (percent) => `Zoom ${percent} %, torna al 100 %`,
    },
    customizer: {
      title: 'Personalizza la barra degli strumenti',
      description:
        'Scegli quali strumenti stanno nella barra e in che ordine. Gli altri restano nel menu «Altri strumenti» e mantengono i loro tasti. La scelta viene salvata con il tuo account.',
      buttons: 'Pulsanti della barra degli strumenti',
      reset: 'Ripristina predefiniti',
      saveFailed: 'Non è stato possibile salvare la barra degli strumenti.',
      resetFailed:
        'Non è stato possibile ripristinare la barra degli strumenti.',
      isReset: 'La barra degli strumenti è tornata a quella predefinita.',
      shown: (name) => `${name} è nella barra degli strumenti.`,
      hidden: (name) => `${name} è nel menu «Altri strumenti».`,
      show: (name) => `Mostra ${name} nella barra degli strumenti`,
      up: (name) => `Sposta su ${name}`,
      down: (name) => `Sposta giù ${name}`,
    },
  },
  guest: {
    closed: 'Questa casella è chiusa',
    closedHint:
      'Chiedi alle persone alla lavagna di riaprirla e scansiona il nuovo codice.',
    offline: 'Nessuna connessione',
    offlineHint: 'Controlla la connessione del telefono e ricarica la pagina.',
    sendingAs: (name) =>
      name === '' ? 'Invii senza nome.' : `Invii come ${name}.`,
    change: 'Cambia',
    note: 'La tua nota',
    placeholder: 'Scrivi una nota…',
    sending: 'Invio…',
    send: 'Invia',
    sent: (count) =>
      count === 0
        ? ''
        : plural('it', count, {
            one: '1 nota inviata',
            other: '# note inviate',
          }),
    done: 'Fatto',
    name: 'Il tuo nome, mostrato sulle tue note (facoltativo)',
    continue: 'Continua',
    skip: 'Salta',
    problems: {
      failed: 'Non è stato possibile inviare la nota. Riprova.',
      closed: 'Questa casella è chiusa. La tua nota non è stata inviata.',
      tooFast: (seconds) =>
        `Non così in fretta: aspetta ${seconds} secondi e inviala di nuovo.`,
      inboxFull: 'Questa casella non accetta altre note.',
      boardFull: 'La lavagna è piena e non accetta altre note.',
      unreachable:
        'Nessuna connessione. La tua nota è ancora qui; inviala di nuovo.',
    },
  },
  timer: {
    units: {
      hours: (n) => plural('it', n, { one: '1 ora', other: '# ore' }),
      minutes: (n) => plural('it', n, { one: '1 minuto', other: '# minuti' }),
      seconds: (n) => plural('it', n, { one: '1 secondo', other: '# secondi' }),
    },
  },
  highlight: {
    menu: 'Mostra a tutti',
    sent: 'Mostrato a tutti sulla lavagna',
    title: (name) => `${name} vuole mostrarti qualcosa`,
    count: (count) =>
      plural('it', count, { one: '1 elemento', other: '# elementi' }),
    jump: 'Vai lì',
    dismiss: 'Ignora',
    you: 'Tu',
  },
  bring: {
    actions: (name) => `Azioni per ${name}`,
    one: (name) => `Porta ${name} da me`,
    everyone: 'Porta tutti da me',
    broughtOne: (name) => `Hai portato ${name} alla tua vista.`,
    broughtMany: (count) =>
      plural('it', count, {
        one: 'Hai portato 1 persona alla tua vista.',
        other: 'Hai portato # persone alla tua vista.',
      }),
    title: (name) => `${name} ti ha portato alla sua vista`,
    hint: 'Segui la sua vista finché non ti muovi.',
    back: 'Torna indietro',
    ok: 'OK',
  },
  assistant: {
    today: 'Oggi',
    yesterday: 'Ieri',
    button: 'Assistente IA',
    close: 'Chiudi l’assistente',
    title: 'Assistente IA',
    clear: 'Nuova conversazione',
    name: 'Assistente',
    you: 'Tu',
    log: 'Conversazione con l’assistente',
    write: 'Descrivi cosa vuoi',
    placeholder: 'Descrivi cosa vuoi sulla lavagna…',
    send: 'Invia',
    stop: 'Ferma',
    working: 'Al lavoro…',
    stopped: 'Fermato.',
    undoHint: 'Annulla ritira un’intera richiesta.',
    setUp:
      'All’assistente serve una chiave API. Salvane una per questa lavagna nelle sue impostazioni.',
    setUpAction: 'Apri le impostazioni della lavagna',
    gone: 'L’assistente non è più disponibile su questa lavagna.',
    privacy: (provider) =>
      `Le tue richieste, le immagini che alleghi e il contenuto di questa lavagna, con la chat, i commenti e i nomi delle persone presenti, vengono inviati a ${provider}, che risponde.`,
    privacyOwn: (address) =>
      `Le tue richieste, le immagini che alleghi e il contenuto di questa lavagna, con la chat, i commenti e i nomi delle persone presenti, vengono inviati al server IA all’indirizzo ${address}.`,
    privacyKept:
      'La tua conversazione viene conservata per te per 30 giorni. Solo tu puoi vederla; puoi cancellarla in qualsiasi momento.',
    speak: 'Detta la tua richiesta',
    stopSpeaking: 'Termina la registrazione',
    cancelSpeaking: 'Scarta la registrazione',
    recording: (time) => `Registrazione ${time}`,
    transcribing: 'Trascrivo quello che hai detto…',
    nothingHeard: 'Non si è capito nulla. Riprova, più vicino al microfono.',
    noMicrophone:
      'Il browser non lascia usare il microfono a Boardcraft. Consentilo per questa pagina nelle impostazioni del browser.',
    sendRightAway: 'Invia subito',
    privacyVoice:
      'Quello che dici viene inviato come registrazione al fornitore che lo trascrive. La registrazione non viene conservata da nessuna parte su questo server.',
    clearQuestion: 'Eliminare definitivamente questa conversazione?',
    clearYes: 'Elimina',
    confirmExpired:
      'Questa domanda è scaduta. Chiedi di nuovo se vuoi ancora eliminare.',
    showOnBoard: 'Mostra sulla lavagna',
    buttonBack: 'Torna alla risposta dell’assistente',
    starters: {
      greeting: 'Ciao! Che cosa facciamo su questa lavagna?',
      greetingReadOnly:
        'Chiedi qualcosa su questa lavagna, per esempio «Riassumi le note adesive». Qui puoi solo leggere, quindi l’assistente non modifica nulla.',
      show: 'Mostra i suggerimenti',
      hide: 'Torna alla conversazione',
      items: {
        abilities: {
          title: 'Che cosa sai fare?',
          line: 'Una panoramica con esempi',
          ask: 'Che cosa sai fare?',
        },
        retro: {
          title: 'Crea una retrospettiva',
          line: 'Tre colonne con titoli',
          ask: 'Crea una retrospettiva con le colonne «È andato bene», «Da migliorare» e «Azioni».',
        },
        brainstorm: {
          title: 'Raccogli idee',
          line: 'Note adesive su un tuo tema',
          ask: 'Raccogli dieci idee come note adesive sul tema: ',
        },
        mindMap: {
          title: 'Crea una mappa mentale',
          line: 'Argomenti e rami su un tema',
          ask: 'Crea una mappa mentale su: ',
        },
        tidy: {
          title: 'Riordina la lavagna',
          line: 'Raggruppa ciò che va insieme',
          ask: 'Riordina la lavagna e raggruppa ciò che va insieme.',
        },
        summaryNote: {
          title: 'Riassumi su una nota adesiva',
          line: 'I risultati in pochi punti',
          ask: 'Riassumi il contenuto di questa lavagna in pochi punti su una nota adesiva accanto.',
        },
        selectionSort: {
          title: 'Ordina la selezione',
          line: 'Raggruppa per tema le note selezionate',
          ask: 'Ordina per tema le note adesive selezionate.',
        },
        selectionMindMap: {
          title: 'Mappa mentale dalla selezione',
          line: 'Le note selezionate come argomenti',
          ask: 'Crea una mappa mentale dalle note adesive selezionate.',
        },
      },
    },
    abilities: {
      title: 'Che cosa sa fare l’assistente',
      intro: 'Tocca un esempio per metterlo nel campo e adattarlo.',
      back: 'Indietro',
      parts: {
        create: {
          title: 'Creare',
          text: 'Note adesive, forme, testi, tabelle, mappe mentali, cornici e interi modelli.',
          example: 'Crea una retro con tre colonne.',
        },
        format: {
          title: 'Modificare e formattare',
          text: 'Colori, dimensioni, testo, livelli, blocchi e copie degli elementi.',
          example: 'Colora di rosso tutte le note sui costi.',
        },
        tidy: {
          title: 'Riordinare',
          text: 'Allineare elementi in righe e griglie, o ordinare un’intera lavagna per tema o colore.',
          example: 'Riordina la lavagna per colore.',
        },
        summarise: {
          title: 'Riassumere',
          text: 'Risultati, punti aperti, temi, voti e prossimi passi, qui o sulla lavagna.',
          example: 'Riassumi i risultati su una nota adesiva.',
        },
        questions: {
          title: 'Rispondere alle domande',
          text: 'Su tutto ciò che è sulla lavagna, con link agli elementi a cui si riferisce.',
          example: 'Quali idee hanno ricevuto più punti?',
        },
        draw: {
          title: 'Disegnare',
          text: 'Disegni al tratto con la penna: schizzi, scarabocchi e segni a mano.',
          example: 'Disegna un leone.',
        },
        workshop: {
          title: 'Guidare un workshop',
          text: 'Timer, votazione a punti, stanze di gruppo e barometri dell’umore.',
          example: 'Avvia un timer di cinque minuti.',
        },
      },
    },
    suggestions: 'Suggerimenti',
    suggest: {
      summary: {
        label: 'Riassumi i risultati',
        ask: 'Riassumi i risultati di questa lavagna.',
      },
      open: {
        label: 'Che cosa è ancora aperto?',
        ask: 'Che cosa è ancora aperto su questa lavagna?',
      },
      selection: {
        label: 'Riassumi la selezione',
        ask: 'Riassumi gli elementi selezionati.',
      },
      themes: { label: 'Trova i temi', ask: 'Trova i temi di questa lavagna.' },
      votes: {
        label: 'Che cosa dicono i voti?',
        ask: 'Che cosa dicono i voti su questa lavagna?',
      },
      next_steps: {
        label: 'Ricava i prossimi passi',
        ask: 'Ricava i prossimi passi da questa lavagna.',
      },
      document: {
        label: 'Documento dei risultati (PDF)',
        ask: 'Scrivi un documento dei risultati di questa lavagna.',
      },
    },
    results: {
      save: 'Salva come PDF',
      withBoard: 'Con un’immagine della lavagna',
      boardHeading: 'La lavagna',
      meta: (board: string, date: string) => `${board} · ${date}`,
      fallbackTitle: (board: string) => `Risultati di ${board}`,
      failed: 'Non è stato possibile creare il PDF. Riprova.',
    },
    follow: {
      next_steps: {
        label: 'Crea come lista di cose da fare',
        ask: 'Crea una lista di cose da fare con questi prossimi passi.',
      },
      themes: {
        label: 'Ordina le note per tema',
        ask: 'Ordina le note secondo questi temi.',
      },
      votes: {
        label: 'Segna i vincitori',
        ask: 'Segna i vincitori sulla lavagna.',
      },
    },
    copy: 'Copia',
    copiedAnswer: 'Risposta copiata',
    putOnBoard: 'Metti sulla lavagna',
    putDone: 'La risposta è sulla lavagna.',
    putCut:
      'La risposta è sulla lavagna, accorciata alla lunghezza che un testo può avere.',
    grantRead: (name, where) =>
      `Permettere all’assistente di leggere «${name}»? Il contenuto viene inviato a ${where}.`,
    grantWrite: (name, where) =>
      `Permettere all’assistente di leggere «${name}» e di aggiungervi copie? Il contenuto viene inviato a ${where}.`,
    grantAllow: 'Consenti',
    grantNotNow: 'Non ora',
    grantDeclined: (name) => `«${name}» non è stata toccata.`,
    grantExpired: (name) =>
      `La domanda su «${name}» è scaduta. Chiedi di nuovo.`,
    openBoard: (name) => `Apri la lavagna «${name}»`,
    otherBoardNote: 'Annulla qui non rimuove le copie su un’altra lavagna.',
    privacyBoards:
      'Vengono inviati anche i nomi delle tue altre lavagne, il loro contenuto solo dopo il tuo consenso per una lavagna.',
    privacyOk: 'Ho capito',
    attach: 'Allega immagini',
    removePicture: (number) => `Rimuovi l’immagine ${number}`,
    pictureAlt: (number) => `Immagine ${number}`,
    tooManyPictures: 'Al massimo quattro immagini per richiesta.',
    pictureUnreadable:
      'Questa immagine non può essere letta. Prova con PNG o JPEG.',
    pictures: (count) =>
      plural('it', count, {
        one: '# immagine',
        other: '# immagini',
      }),
    steps: {
      timerStarted: (time) =>
        time === '' ? 'Timer avviato' : `Timer avviato: ${time}`,
      timerPaused: 'Timer in pausa',
      timerResumed: 'Timer ripreso',
      timerLonger: 'Timer: un minuto in più',
      timerStopped: 'Timer fermato',
      timerReset: 'Timer azzerato',
      breakoutAssigned: 'Persona assegnata a una stanza',
      breakoutStarted: (minutes) =>
        minutes === 0
          ? 'Stanze di gruppo avviate'
          : `Stanze di gruppo avviate: ${minutes} min`,
      breakoutEnded: 'Stanze di gruppo terminate, tutti richiamati',
      inboxOpened: 'Casella aperta',
      inboxClosed: 'Casella chiusa',
      wheelSpun: 'Ruota della fortuna girata',
      wheelReset: 'Ruota della fortuna ricominciata',
      highlighted: (count) =>
        plural('it', count, {
          one: '# elemento evidenziato per tutti',
          other: '# elementi evidenziati per tutti',
        }),
      chatSent: 'Messaggio inviato in chat',
      commented: 'Commento aggiunto',
      breakoutShuffled: (count) =>
        plural('it', count, {
          one: '# persona distribuita nelle stanze',
          other: '# persone distribuite nelle stanze',
        }),
      dotsPlaced: (count) =>
        plural('it', count, {
          one: '# punto piazzato',
          other: '# punti piazzati',
        }),
      peopleBrought: (count) =>
        plural('it', count, {
          one: '# persona portata da te',
          other: '# persone portate da te',
        }),
      broughtToFront: (count) =>
        plural('it', count, {
          one: '# elemento portato in primo piano',
          other: '# elementi portati in primo piano',
        }),
      copiedHere: (count) =>
        plural('it', count, {
          one: '1 elemento copiato qui da un’altra lavagna',
          other: '# elementi copiati qui da un’altra lavagna',
        }),
      copiedThere: (count) =>
        plural('it', count, {
          one: '1 elemento copiato su un’altra lavagna',
          other: '# elementi copiati su un’altra lavagna',
        }),
      boardCreated: 'Lavagna creata',
      sentToBack: (count) =>
        plural('it', count, {
          one: '# elemento portato in secondo piano',
          other: '# elementi portati in secondo piano',
        }),
      copied: (count) =>
        plural('it', count, {
          one: '# elemento copiato',
          other: '# elementi copiati',
        }),
      mindMap: (count) =>
        plural('it', count, {
          one: 'Mappa mentale creata con # argomento',
          other: 'Mappa mentale creata con # argomenti',
        }),
      topics: (count) =>
        plural('it', count, {
          one: '# argomento aggiunto',
          other: '# argomenti aggiunti',
        }),
      sorted: (count) =>
        plural('it', count, {
          one: '# nota adesiva ordinata nella tabella',
          other: '# note adesive ordinate nella tabella',
        }),
      table: 'Tabella creata',
      tableChanged: 'Tabella modificata',
      timeline: 'Linea del tempo creata',
      timelineChanged: 'Linea del tempo modificata',
      onTimeline: (count) =>
        plural('it', count, {
          one: '# nota adesiva messa sulla linea del tempo',
          other: '# note adesive messe sulla linea del tempo',
        }),
      sortedIntoMatrix: (count) =>
        plural('it', count, {
          one: '# nota adesiva ordinata nella matrice',
          other: '# note adesive ordinate nella matrice',
        }),
      drawingMoved: 'Disegno spostato',
      looked: 'Lavagna controllata',
      drawingLabelled: (count) =>
        plural('it', count, {
          one: '# etichetta aggiunta al disegno',
          other: '# etichette aggiunte al disegno',
        }),
      drew: (count) =>
        plural('it', count, {
          one: '# tratto disegnato con la penna',
          other: '# tratti disegnati con la penna',
        }),
      todo: 'Lista di cose da fare modificata',
      locked: (count) =>
        plural('it', count, {
          one: '# elemento bloccato',
          other: '# elementi bloccati',
        }),
      unlocked: (count) =>
        plural('it', count, {
          one: '# elemento sbloccato',
          other: '# elementi sbloccati',
        }),
      read: 'Lavagna consultata',
      search: 'Ricerca nella lavagna',
      created: (count) =>
        plural('it', count, {
          one: '# elemento creato',
          other: '# elementi creati',
        }),
      changed: (count) =>
        plural('it', count, {
          one: '# elemento modificato',
          other: '# elementi modificati',
        }),
      deleted: (count) =>
        plural('it', count, {
          one: '# elemento eliminato',
          other: '# elementi eliminati',
        }),
      grouped: (count) =>
        plural('it', count, {
          one: '# elemento raggruppato',
          other: '# elementi raggruppati',
        }),
      ungrouped: 'Elementi separati',
      arranged: (count) =>
        plural('it', count, {
          one: '# elemento disposto',
          other: '# elementi disposti',
        }),
      tidied: (count) =>
        plural('it', count, {
          one: '# elemento riordinato',
          other: '# elementi riordinati',
        }),
      other: 'Lavoro sulla lavagna',
      failed: 'Un passaggio non è riuscito',
    },
    confirm: (count) =>
      plural('it', count, {
        one: 'L’assistente vuole eliminare # elemento. Eliminarlo?',
        other: 'L’assistente vuole eliminare # elementi. Eliminarli?',
      }),
    confirmDelete: 'Elimina',
    confirmKeep: 'Tieni',
    question: {
      recommended: 'Consigliato',
      own: 'La tua risposta',
      send: 'Invia',
      choose: 'Invia la scelta',
      answered: (answer) => `La tua risposta: ${answer}`,
      skipped: 'Saltata: hai chiesto altro.',
    },
    deleted: (count) =>
      plural('it', count, {
        one: '# elemento è stato eliminato.',
        other: '# elementi sono stati eliminati.',
      }),
    kept: 'Non è stato eliminato nulla.',
    key: {
      provider: 'Fornitore',
      providers: {
        anthropic: 'Anthropic (Claude)',
        gemini: 'Google Gemini',
        openai: 'OpenAI',
        mistral: 'Mistral',
        openrouter: 'OpenRouter',
        custom: 'Server proprio (compatibile con OpenAI)',
      },
      address: 'Indirizzo del server',
      addressHint:
        'Dove il server offre l’API di OpenAI, per esempio Ollama. Il contenuto delle lavagne resta così sui tuoi sistemi.',
      key: 'Chiave API',
      keyHint:
        'Viene salvata cifrata e non viene più mostrata. Le richieste sono addebitate su questa chiave.',
      keyOptional: 'Solo se il tuo server ne chiede una.',
      model: 'Modello di IA',
      noModels:
        'Il server non indica alcun modello. Scrivi il nome del modello.',
      check: 'Verifica la chiave',
      store: 'Salva la chiave',
      replace: 'Sostituisci la chiave',
      remove: 'Rimuovi la chiave',
      stored: (provider, lastFour) =>
        lastFour === ''
          ? `È salvata una chiave per ${provider}.`
          : `È salvata una chiave per ${provider}. Termina con ${lastFour}.`,
      noEncryption:
        'Questo server non può ancora salvare chiavi API. Il suo amministratore deve prima impostare BOARDCRAFT_ENCRYPTION_KEY.',
    },
    settings: {
      title: 'Assistente IA',
      explained:
        'Chi è su questa lavagna descrive cosa vuole, e l’assistente legge e modifica la lavagna per quella persona. Non ha mai più permessi di chi chiede.',
      enabled: 'Assistente su questa lavagna',
      on: 'L’assistente è attivo su questa lavagna.',
      off: 'L’assistente è disattivato su questa lavagna.',
      usesServerKey:
        'Questa lavagna usa la chiave API del server. Con una chiave propria la lavagna ha limiti propri.',
      noKey:
        'Non è ancora salvata alcuna chiave API, quindi l’assistente non si può usare.',
      ownKey: 'Questa lavagna usa una chiave API propria.',
      boardKeysOff:
        'L’amministratore di questo server non permette alle lavagne di salvare chiavi proprie.',
      personLimit: 'Richieste per persona al giorno',
      boardLimit: 'Richieste su questa lavagna al giorno',
      limitHint:
        'Entrambi i limiti proteggono i costi della tua chiave. Con 0 nessuno può chiedere.',
      usedToday: (count) =>
        plural('it', count, {
          one: '# richiesta oggi su questa lavagna.',
          other: '# richieste oggi su questa lavagna.',
        }),
    },
    admin: {
      title: 'Assistente IA sulle lavagne',
      description:
        'Un pannello su ogni lavagna in cui le persone descrivono cosa vogliono. Serve una chiave API di un fornitore di IA: una per tutto il server oppure una per lavagna.',
      enabled: 'Offri l’assistente',
      enabledHint: 'Disattivato, nessuna lavagna mostra l’assistente.',
      boardKeys: 'Le lavagne possono salvare una chiave propria',
      boardKeysHint:
        'I proprietari salvano una chiave nelle impostazioni della lavagna e pagano da sé le sue richieste.',
      forAllBoards: 'Usa la chiave del server su tutte le lavagne',
      forAllBoardsHint:
        'Le lavagne senza chiave propria usano la chiave qui sotto. Disattivato, solo le lavagne con una chiave propria hanno l’assistente.',
      speech: 'Servizio vocale',
      speechHint:
        'Trascrive le richieste vocali sulle lavagne il cui fornitore non accetta la voce, come Claude. Le lavagne con Gemini, OpenAI o Mistral usano la propria chiave.',
      speechModelHint:
        'Il modello che trascrive la voce, per esempio gpt-4o-mini-transcribe, voxtral-mini-latest, whisper-1 o un modello Gemini.',
      speechStore: 'Salva il servizio vocale',
      speechRemove: 'Rimuovi il servizio vocale',
      speechStored: (provider, model) =>
        `La voce viene trascritta da ${provider} con il modello ${model}.`,
      serverKey: 'Chiave del server',
      keepConversations: 'Conserva le conversazioni con l’assistente',
      keepConversationsHint:
        'Conservate cifrate per 30 giorni, visibili solo alla persona. Se disattivato, una conversazione finisce con la scheda del browser.',
      keepConversationsOff:
        'Disattivando vengono eliminate tutte le conversazioni conservate.',
      keepConversationsOffYes: 'Disattiva ed elimina',
      readsImages: 'Il modello legge le immagini',
      readsImagesHint:
        'Per un server tuo: si possono allegare immagini e l’assistente guarda le immagini di una lavagna. Attivalo solo se il modello sa vedere.',
      dailyLimit: 'Richieste per persona al giorno',
      dailyLimitHint: 'Con la chiave del server, contate su tutte le lavagne.',
      month: (requests, input, output) =>
        `Questo mese con la chiave del server: ${requests} richieste, ${input} token letti, ${output} token scritti.`,
    },
  },
  chat: {
    button: 'Chat',
    close: 'Chiudi la chat',
    title: 'Chat',
    none: 'Ancora nessun messaggio. Saluta!',
    you: 'Tu',
    write: 'Scrivi un messaggio',
    placeholder: 'Scrivi un messaggio…',
    send: 'Invia',
    hint: 'Invio invia, Maiusc+Invio va a capo.',
    delete: 'Elimina messaggio',
    deleteBy: (name) => `Elimina il messaggio di ${name}`,
    newMessages: 'Nuovi messaggi',
    older: 'Caricamento dei messaggi precedenti…',
    log: 'Messaggi della chat',
    unread: (count) =>
      plural('it', count, {
        one: 'Chat, # nuovo messaggio',
        other: 'Chat, # nuovi messaggi',
      }),
    arrived: (name) => `Nuovo messaggio di ${name} nella chat`,
    offline: 'La chat funzionerà di nuovo appena torna la connessione.',
    failed: 'Non è stato possibile inviare il messaggio.',
    refusals: {
      chat_too_fast: 'Scrivi veloce. Aspetta un momento, poi invia di nuovo.',
      forbidden:
        'Solo chi l’ha scritto e il proprietario della lavagna possono eliminare un messaggio.',
      invalid_chat: 'Un messaggio ha da 1 a 1000 caratteri.',
    },
  },
  live: {
    button: 'Invia una reazione',
    row: 'Reazioni per tutti sulla lavagna',
    you: 'Tu',
    names: [
      'Pollice in su',
      'Cuore',
      'Applauso',
      'Risata',
      'Sorpresa',
      'Festa',
    ],
  },
  boardView: {
    showEverything: 'Mostra tutto',
  },
  miroImport: {
    button: 'Importa da Miro',
    title: 'Importa una lavagna da Miro',
    intro:
      'Incolla il link di una lavagna Miro. Boardcraft ne crea una nuova lavagna tua; la lavagna Miro resta com’è.',
    link: 'Link della lavagna Miro',
    linkPlaceholder: 'https://miro.com/app/board/…',
    access: 'Accesso a Miro',
    connect: 'Collega Miro',
    connectHint:
      'Miro ti chiede di permettere a Boardcraft di leggere le tue lavagne. L’accesso serve solo per questa importazione.',
    connected: 'Miro è collegato.',
    connectFailed:
      'Il collegamento con Miro non è riuscito. Riprova o usa un token.',
    connectUnavailable:
      'Il collegamento con Miro non è configurato su questa istanza. Usa un token.',
    orToken: 'Usa invece un token di Miro',
    token: 'Token di accesso di Miro',
    tokenHint:
      'In Miro apri le impostazioni del profilo e poi «Your apps». Crea un’app con il permesso boards:read, installala nel tuo team e copia il suo token di accesso. Serve solo per questa importazione e non viene salvato.',
    start: 'Importa',
    reading: (done, total) =>
      total > 0
        ? `Lettura della lavagna… ${done} di ${total} elementi`
        : 'Lettura della lavagna…',
    pictures: (done, total) => `Copia delle immagini… ${done} di ${total}`,
    saving: 'Creazione della lavagna…',
    background:
      'Puoi chiudere questa finestra. La nuova lavagna comparirà nella tua panoramica quando sarà pronta.',
    done: (name, count) =>
      plural('it', count, {
        one: `«${name}» è stata importata con # elemento.`,
        other: `«${name}» è stata importata con # elementi.`,
      }),
    skipped: 'Tralasciati:',
    kinds: {
      document: 'documenti',
      embed: 'contenuti incorporati',
      image: 'immagini che non è stato possibile copiare',
      connector: 'frecce senza entrambe le estremità',
      preview: 'anteprime di link',
      mindmap_node: 'argomenti di mappe mentali',
      doc_format: 'doc',
      data_table_format: 'tabelle',
      invalid: 'elementi che non rispettavano le regole',
      other: 'altri elementi',
    },
    frames: 'I frame sono diventati rettangoli con il loro titolo sopra.',
    open: 'Apri la lavagna',
    again: 'Importa un’altra lavagna',
    errors: {
      miro_link_invalid: 'Questo non è il link di una lavagna Miro.',
      miro_not_connected: 'Prima collega Miro o incolla un token di Miro.',
      miro_access_denied:
        'Miro non ha accettato l’accesso. Controlla il token o collega di nuovo Miro.',
      miro_board_not_found:
        'Miro non ha permesso l’accesso a questa lavagna. Controlla il link e se puoi aprire la lavagna in Miro.',
      miro_unavailable: 'Miro non è raggiungibile. Riprova più tardi.',
      miro_board_too_large:
        'La lavagna Miro ha più di 5.000 elementi, più di quanti ne possa contenere una lavagna qui.',
      miro_import_running:
        'È già in corso un’importazione da Miro. Aspetta che finisca.',
      miro_import_disabled:
        'L’importazione da Miro è disattivata su questa istanza.',
      miro_import_failed:
        'L’importazione non è riuscita. Non è stato creato nulla. Riprova.',
      images_unavailable: 'Questa istanza non ha spazio per le immagini.',
    },
    admin: {
      title: 'Importazione da Miro',
      description:
        'Chiunque può trasformare le proprie lavagne Miro in lavagne di Boardcraft.',
      allow: 'Consenti l’importazione da Miro',
      hint: 'Si incolla un token di Miro, oppure si collega Miro con un clic quando è configurata un’app Miro.',
      oauthOn: 'È configurata un’app Miro: si può collegare Miro.',
      oauthOff:
        'Non è configurata nessuna app Miro. Imposta BOARDCRAFT_MIRO_CLIENT_ID e BOARDCRAFT_MIRO_CLIENT_SECRET per poter collegare Miro.',
    },
    log: (on) =>
      on ? 'Importazione da Miro attiva' : 'Importazione da Miro disattivata',
  },
  textFormat: {
    title: 'Formato del testo',
    style: 'Stile',
    bold: 'Grassetto',
    italic: 'Corsivo',
    underline: 'Sottolineato',
    strike: 'Barrato',
    align: 'Allineamento orizzontale',
    left: 'Allinea a sinistra',
    center: 'Centra',
    right: 'Allinea a destra',
    valign: 'Allineamento verticale',
    top: 'In alto',
    middle: 'Al centro',
    bottom: 'In basso',
    font: 'Carattere',
    fonts: {
      sans: 'Senza grazie',
      serif: 'Con grazie',
      mono: 'Monospazio',
      hand: 'Scritto a mano',
    },
    size: 'Dimensione',
    sizes: {
      s: 'Piccola',
      m: 'Media',
      l: 'Grande',
      xl: 'Molto grande',
    },
  },
  floatingPanel: {
    move: 'Sposta il pannello',
    resize: 'Ridimensiona il pannello',
    reset: 'Riporta al bordo',
  },
}
