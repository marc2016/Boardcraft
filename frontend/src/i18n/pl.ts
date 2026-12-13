import type { Messages } from './en'
import { plural } from './plural'

/*
 * Polski, na „ty”.
 * Terminy: board → tablica, sticky note → karteczka, element → element,
 * folder → folder, template → szablon, member → członek, guest → gość,
 * toolbar → pasek narzędzi, owner/editor/viewer → właściciel/edytor/widz,
 * passkey → klucz dostępu, sign in → zalogować się.
 */
export const messages: Messages = {
  nav: {
    allBoards: 'Wszystkie tablice',
    recent: 'Ostatnie',
    shared: 'Udostępnione mi',
    trash: 'Kosz',
    templates: 'Szablony',
    settings: 'Ustawienia',
    admin: 'Administracja',
  },
  shell: {
    accountMenu: (name) => `${name}, konto`,
    signOut: 'Wyloguj się',
    mainNavigation: 'Nawigacja główna',
    navigation: 'Nawigacja',
    openNavigation: 'Otwórz nawigację',
    closeNavigation: 'Zamknij nawigację',
  },
  versions: {
    webApp: 'Aplikacja webowa',
    server: 'Serwer',
    differ: 'wersje się różnią',
    version: 'Wersja',
  },
  common: {
    cancel: 'Anuluj',
    close: 'Zamknij',
    remove: 'Usuń',
    loading: 'Wczytywanie…',
    tryAgain: 'Spróbuj ponownie',
    copy: 'Kopiuj',
    copied: 'Skopiowano',
    copyFailed: 'Kopiowanie nie zadziałało. Zaznacz link i skopiuj go.',
  },
  auth: {
    signIn: 'Zaloguj się',
    register: 'Zarejestruj się',
    email: 'Adres e-mail',
    password: 'Hasło',
    name: 'Imię i nazwisko',
    nameHint: 'Widoczne dla osób, z którymi pracujesz.',
    passwordHint: 'Co najmniej 10 znaków.',
    accountDeleted: 'Twoje konto zostało usunięte.',
    confirmationSentAgain:
      'Jeśli ten adres czeka na potwierdzenie, wysłaliśmy nowy link.',
    sendLinkAgain: 'Wyślij link ponownie',
    forgotPasswordLink: 'Nie pamiętasz hasła?',
    or: 'lub',
    signInWithPasskey: 'Zaloguj się kluczem dostępu',
    signInWith: (provider) => `Zaloguj się przez ${provider}`,
    noAccountYet: 'Nie masz jeszcze konta?',
    haveAccount: 'Masz już konto?',
    backToSignIn: 'Wróć do logowania',
    confirmYourEmail: 'Potwierdź swój adres e-mail',
    linkSentTo: [
      'Wysłaliśmy link na adres ',
      '. Otwórz go, aby dokończyć rejestrację.',
    ],
    passkeyCancelled: 'Nie utworzono konta. Spróbuj ponownie albo użyj hasła.',
    createAccount: 'Utwórz konto',
    createAccountWithPasskey: 'Utwórz konto z kluczem dostępu',
    usePasskeyInstead: 'Użyj zamiast tego klucza dostępu',
    usePasswordInstead: 'Użyj zamiast tego hasła',
    passkeyExplained:
      'Logujesz się odciskiem palca, twarzą lub kodem PIN urządzenia. Hasło nie jest potrzebne.',
    forgotPassword: 'Nie pamiętasz hasła',
    noEmailDelivery:
      'Ta instancja nie wysyła e-maili. Poproś administratora tej instancji o link do ustawienia nowego hasła.',
    resetLinkSent:
      'Jeśli istnieje konto z tym adresem, wysłaliśmy link do ustawienia nowego hasła. Jest ważny przez godzinę.',
    forgotPasswordExplained:
      'Wpisz adres e-mail swojego konta. Wyślemy ci link do ustawienia nowego hasła.',
    sendLink: 'Wyślij link',
    setNewPassword: 'Ustaw nowe hasło',
    askForNewLink: 'Poproś o nowy link',
    passwordChanged: 'Twoje hasło zostało zmienione. Zaloguj się nowym.',
    newPassword: 'Nowe hasło',
    setPassword: 'Ustaw hasło',
    confirmation: 'Potwierdzenie adresu e-mail',
    confirming: 'Potwierdzanie…',
    confirmed: 'Twój adres e-mail jest potwierdzony.',
    goToBoardcraft: 'Przejdź do Boardcraft',
    signInFaster: 'Następnym razem zaloguj się szybciej',
    signInFasterExplained:
      'Z kluczem dostępu logujesz się odciskiem palca, twarzą lub kodem PIN urządzenia zamiast hasłem. Możesz to też zrobić później w ustawieniach.',
    setUpPasskey: 'Skonfiguruj klucz dostępu',
    notNow: 'Nie teraz',
  },
  passkeyName: {
    iPhone: 'iPhone lub iPad',
    android: 'urządzenie z Androidem',
    windows: 'komputer z Windows',
    linux: 'komputer z Linuksem',
    on: (system) => `Klucz dostępu na: ${system}`,
    passkey: 'Klucz dostępu',
  },
  notFound: {
    title: 'Nie znaleziono strony',
    text: 'Pod tym adresem nic jeszcze nie ma.',
    back: 'Wróć do wszystkich tablic',
  },
  update: {
    available: 'Dostępna jest nowa wersja Boardcraft.',
    availableOffline:
      'Dostępna jest nowa wersja Boardcraft. Twoje zmiany nie są jeszcze zapisane; strona przeładuje się, gdy wróci połączenie.',
    reload: {
      idle: 'Przeładuj teraz',
      saving: 'Zapisywanie…',
      offline: 'Czekam na połączenie…',
    },
    close: 'Zamknij informację o aktualizacji',
  },
  errors: {
    unreachable: 'Serwer jest nieosiągalny. Spróbuj za chwilę.',
    serverNotReachable: 'Serwer jest nieosiągalny',
    fallback: 'Coś poszło nie tak. Spróbuj ponownie.',
    tooManyAttempts: (minutes) =>
      plural('pl', minutes, {
        one: 'Zbyt wiele prób. Spróbuj ponownie za # minutę.',
        few: 'Zbyt wiele prób. Spróbuj ponownie za # minuty.',
        many: 'Zbyt wiele prób. Spróbuj ponownie za # minut.',
        other: 'Zbyt wiele prób. Spróbuj ponownie za # minuty.',
      }),
    invalidLinkLong:
      'Ten link jest już nieważny. Link działa raz i przez ograniczony czas.',
    codes: {
      invalid_credentials: 'Adres e-mail lub hasło są nieprawidłowe.',
      email_in_use: 'Konto z tym adresem e-mail już istnieje.',
      invalid_email: 'Wpisz prawidłowy adres e-mail.',
      password_too_short: 'Hasło musi mieć co najmniej 10 znaków.',
      registration_closed: 'Rejestracja na tej instancji jest zamknięta.',
      email_unconfirmed:
        'Najpierw potwierdź adres e-mail: otwórz link, który ci wysłaliśmy.',
      invalid_link: 'Ten link jest już nieważny.',
      wrong_password: 'Obecne hasło jest nieprawidłowe.',
      last_sign_in_method:
        'To jedyny sposób logowania do twojego konta. Najpierw dodaj inny.',
      oidc_unavailable: 'Usługa logowania jest teraz niedostępna.',
      oidc_failed:
        'Logowanie przez dostawcę nie powiodło się. Spróbuj ponownie.',
      oidc_no_email:
        'Dostawca nie podał adresu e-mail, a Boardcraft go potrzebuje.',
      oidc_account_exists:
        'Konto z tym adresem e-mail już istnieje. Zaloguj się na nie i połącz dostawcę w ustawieniach.',
      no_such_account:
        'Nie ma konta z tym adresem e-mail. Wyślij zamiast tego link z zaproszeniem.',
      already_member: 'Ta osoba jest już członkiem tablicy.',
      invitation_invalid: 'Ten link z zaproszeniem jest już nieważny.',
      forbidden: 'Twoja rola na to nie pozwala.',
      account_disabled:
        'To konto jest wyłączone. Zwróć się do administratora tej instancji.',
      own_account: 'Nie można tego zrobić z własnym kontem.',
      confirmation_mismatch:
        'Wpisz adres e-mail swojego konta, aby potwierdzić.',
      last_administrator:
        'Jesteś ostatnim administratorem. Najpierw nadaj komuś innemu uprawnienia administratora.',
      no_such_member: 'Ta osoba nie jest już członkiem tablicy.',
      invalid_description: 'Opis może mieć najwyżej 500 znaków.',
      template_exists:
        'Ta tablica jest już szablonem. Zamiast tego zaktualizuj szablon.',
      source_gone:
        'Tablica, z której pochodzi ten szablon, już nie istnieje lub nie należy do ciebie.',
      own_template: 'Nie możesz ocenić własnego szablonu.',
      template_gone: 'Ten szablon już nie istnieje.',
      oidc_connected_elsewhere:
        'To konto u dostawcy jest już połączone z innym kontem Boardcraft.',
      image_too_large: 'Obraz jest większy niż 10 MB.',
      unsupported_image:
        'Na tablicę można dodać tylko obrazy PNG, JPEG, GIF, WebP i SVG.',
      images_unavailable: 'Ta instancja nie ma miejsca na obrazy.',
      image_not_stored: 'Nie udało się zapisać obrazu. Spróbuj później.',
      not_a_video: 'Można pokazywać tylko filmy z YouTube i Vimeo.',
      video_unavailable: 'Ten film nie jest publiczny.',
      videos_off: 'Filmy są wyłączone na tej instancji.',
      invalid_language: 'Ten język nie jest dostępny.',
    },
  },
  roles: {
    owner: 'Właściciel',
    editor: 'Edytor',
    viewer: 'Widz',
  },
  join: {
    loading: 'Wczytywanie zaproszenia…',
    invalid: 'Ten link z zaproszeniem jest już nieważny',
    invalidExplained:
      'Został wycofany albo tablica już nie istnieje. Poproś właściciela tablicy o nowy link.',
    goToBoards: 'Przejdź do swoich tablic',
    alreadyMember: 'Jesteś już członkiem tablicy',
    openBoard: 'Otwórz tablicę',
    invites: (owner) => `${owner} zaprasza cię do tablicy`,
    upgrade: (current, offered) => {
      const is = { owner: 'właścicielem', editor: 'edytorem', viewer: 'widzem' }
      return `Jesteś ${is[current]} tej tablicy. Ten link czyni cię ${is[offered]}.`
    },
    asRole: {
      editor: 'Jako edytor możesz edytować tablicę.',
      viewer: 'Jako widz możesz oglądać tablicę.',
    },
    join: 'Dołącz do tablicy',
  },
  connect: {
    expired: 'To żądanie wygasło',
    expiredText:
      'Rozpocznij łączenie ponownie w aplikacji, która cię tu wysłała.',
    kicker: 'Połącz asystenta',
    wants: (name: string) => `${name} chce korzystać z twoich tablic`,
    checked: (host: string) => `Nazwę potwierdza ${host}.`,
    unchecked:
      'Aplikacja sama nadała sobie tę nazwę; Boardcraft nie może jej potwierdzić.',
    returnsTo: 'Po zgodzie wrócisz do',
    mayAs: (name: string) => `Jako ${name} może:`,
    read: 'Widzieć tablice, które możesz otwierać, i wszystko, co na nich jest',
    write:
      'Tworzyć, zmieniać, przesuwać i usuwać elementy na tablicach, które możesz edytować',
    offline: 'Pozostać połączona, dopóki jej nie odłączysz',
    limits:
      'Nigdy nie ma większych uprawnień niż ty na tablicy. Możesz ją odłączyć w dowolnej chwili w ustawieniach.',
    allow: 'Zezwól',
    deny: 'Odmów',
  },
  settings: {
    language: {
      title: 'Język',
      description:
        'Język Boardcraft i e-maili, które do ciebie wysyła. Zapisywany z twoim kontem.',
      browser: 'Jak w przeglądarce',
    },
    profile: {
      title: 'Profil',
      description:
        'Twoje zdjęcie i imię tak, jak widzą je inni, oraz adres, którym się logujesz.',
      changePicture: 'Zmień zdjęcie',
      choosePicture: 'Wybierz zdjęcie',
      removePicture: 'Usuń zdjęcie',
      pictureHint:
        'Pokazywane zamiast twoich inicjałów, na przykład na tablicach, na których jesteś.',
      nameSaved: 'Twoje imię zostało zapisane.',
      saveName: 'Zapisz imię',
      emailChanged: 'Twój adres e-mail został zmieniony.',
      emailLinkSent: [
        'Wysłaliśmy link na adres ',
        '. Twój adres zmieni się, gdy go otworzysz.',
      ],
      passwordNeeded: 'Potrzebne do zmiany adresu e-mail.',
      changeEmail: 'Zmień adres e-mail',
    },
    picture: {
      title: 'Zdjęcie profilowe',
      explained:
        'Przeciągnij zdjęcie lub użyj strzałek, aby wybrać, co widać; powiększaj suwakiem, kółkiem lub + i −. Inni widzą je w kółku.',
      notAnImage:
        'Tego pliku nie można pokazać jako obrazu. Wybierz obraz PNG, JPEG, GIF lub WebP.',
      section: 'Fragment zdjęcia',
      zoom: 'Powiększenie',
      save: 'Zapisz zdjęcie',
      cannotCrop: 'Ta przeglądarka nie potrafi przyciąć zdjęcia.',
      notSaved: 'Nie udało się zapisać zdjęcia. Spróbuj ponownie.',
    },
    password: {
      title: 'Hasło',
      descriptionWith:
        'Zmiana hasła wylogowuje cię na pozostałych urządzeniach.',
      descriptionWithout:
        'Twoje konto nie ma jeszcze hasła. Z hasłem możesz logować się także bez innych sposobów.',
      changed: 'Twoje hasło zostało zmienione.',
      removed: 'Twoje hasło zostało usunięte.',
      current: 'Obecne hasło',
      change: 'Zmień hasło',
      removeHint:
        'Z kluczem dostępu lub usługą logowania nie potrzebujesz hasła.',
      remove: 'Usuń hasło',
      removeTitle: 'Usunąć twoje hasło?',
      removeExplained:
        'Będziesz wtedy logować się tylko kluczem dostępu lub przez usługę logowania i zostaniesz wylogowany na pozostałych urządzeniach. Hasło możesz ustawić ponownie w każdej chwili.',
    },
    passkeys: {
      title: 'Klucze dostępu',
      description:
        'Loguj się odciskiem palca, twarzą lub kodem PIN urządzenia zamiast hasłem.',
      none: 'Nie masz jeszcze kluczy dostępu.',
      list: 'Twoje klucze dostępu',
      added: (when) => `Dodano ${when}`,
      lastUsed: (when) => `ostatnio użyto ${when}`,
      removeNamed: (name) => `Usuń ${name}`,
      unsupported: 'Ta przeglądarka nie obsługuje kluczy dostępu.',
      newName: 'Nazwa nowego klucza dostępu',
      newNameHint: 'Pomaga odróżnić klucze dostępu, na przykład po urządzeniu.',
      add: 'Dodaj klucz dostępu',
      removeTitle: 'Usunąć ten klucz dostępu?',
      removeExplained: (name) =>
        `„${name}” nie posłuży już do logowania. Klucz zostaje na urządzeniu, dopóki go tam nie usuniesz.`,
      removeConfirm: 'Usuń klucz dostępu',
    },
    oidc: {
      description: (provider) => `Loguj się do Boardcraft przez ${provider}.`,
      disconnected: (provider) => `${provider} nie jest już połączony.`,
      connected: (provider) => `${provider} jest teraz połączony.`,
      isConnected: 'Połączono z twoim kontem.',
      isNotConnected: 'Nie połączono z twoim kontem.',
      disconnect: 'Odłącz',
      connect: 'Połącz',
    },
    appearance: {
      title: 'Wygląd',
      description: 'Jak Boardcraft wygląda w tej przeglądarce.',
      scheme: 'Schemat kolorów',
      schemes: {
        light: 'Jasny',
        dark: 'Ciemny',
        system: 'Jak w systemie',
      },
      schemeHint:
        'Tablice zostają jasnym papierem w obu, aby to, co na nich narysowano, wyglądało tak samo dla wszystkich.',
      glass: 'Efekt szkła',
      glassHint:
        'Powierzchnie są półprzezroczyste i prześwituje przez nie deska kreślarska.',
      glassOverride:
        'Twój system prosi o mniejszą przezroczystość, więc efekt szkła pozostaje wyłączony.',
    },
    toolbar: {
      title: 'Pasek narzędzi',
      description:
        'Które narzędzia pokazuje pasek narzędzi tablicy i w jakiej kolejności. Pozostałe zostają w menu „Więcej narzędzi” i zachowują swoje klawisze. Zapisywane z twoim kontem.',
    },
    assistants: {
      title: 'Asystenci',
      description:
        'Pozwól asystentom AI, takim jak Claude, czytać i edytować twoje tablice, z twoimi uprawnieniami.',
      off: 'Administrator wyłączył asystentów.',
      address: 'Adres serwera MCP',
      howTo:
        'Dodaj ten adres jako własny konektor w Claude albo jako zdalny serwer MCP w innym asystencie. Logujesz się tutaj i wybierasz, co może robić. Dla asystentów, którzy nie mogą się zalogować, utwórz poniżej token i wysyłaj go jako',
      warning:
        'Tekst na tablicy może próbować sterować asystentem. Łącz tylko asystentów, którym ufasz, i wybieraj „Tylko odczyt”, gdy to wystarczy.',
      apps: 'Połączone aplikacje',
      noApps: 'Żadna aplikacja nie jest połączona.',
      appLine: (access: string, connected: string, lastUsed: string) =>
        `${access} · połączona ${connected} · ostatnio użyta ${lastUsed}`,
      disconnectNamed: (name: string) => `Odłącz ${name}`,
      disconnect: 'Odłącz',
      tokens: 'Tokeny dostępu',
      noTokens: 'Nie masz tokenów dostępu.',
      expires: (date: string) => `wygasa ${date}`,
      expired: (date: string) => `wygasł ${date}`,
      neverExpires: 'nie wygasa',
      lastUsed: (date: string) => `ostatnio użyty ${date}`,
      neverUsed: 'nigdy nieużyty',
      revokeNamed: (name: string) => `Unieważnij ${name}`,
      revoke: 'Unieważnij',
      readOnly: 'Tylko odczyt',
      readWrite: 'Odczyt i edycja',
      newToken: 'Nowy token dostępu',
      name: 'Nazwa nowego tokenu',
      nameHint: 'Gdzie go używasz, na przykład „Claude Code na moim laptopie”.',
      access: 'Co może robić',
      expiry: 'Wygasa po',
      days30: '30 dniach',
      days90: '90 dniach',
      year: 'roku',
      never: 'Nigdy',
      create: 'Utwórz token',
      createdTitle: 'Skopiuj nowy token',
      createdText:
        'Jest wyświetlany tylko ten jeden raz. Przechowuj go jak hasło: kto go ma, może pracować na twoich tablicach.',
      done: 'Gotowe',
      revokeTitle: 'Unieważnić ten token?',
      disconnectTitle: (name: string) => `Odłączyć ${name}?`,
      endText: (name: string) =>
        `„${name}” od teraz nie ma dostępu do twoich tablic.`,
      revokeToken: 'Unieważnij token',
    },
    about: {
      title: 'Informacje',
      product: 'Produkt',
      productName: 'Boardcraft, wspólna tablica w czasie rzeczywistym',
      differ: 'Aplikacja webowa i serwer działają w różnych wersjach.',
      commit: 'Commit',
    },
    deleteAccount: {
      title: 'Usuń konto',
      description: 'Usuń swoje konto i opuść tę instancję na dobre.',
      open: 'Usuń konto…',
      confirmTitle: 'Usunąć twoje konto?',
      explained:
        'Nie będziesz mógł się już zalogować i zostaniesz usunięty z każdej tablicy. To, co dodałeś na tablicach innych, tam zostaje. Tego nie można cofnąć.',
      looking: 'Sprawdzanie twoich tablic…',
      lastAdministrator:
        'Jesteś ostatnim administratorem tej instancji. Najpierw nadaj komuś uprawnienia administratora, aby instancja jakiegoś miała.',
      handedOver: (count) =>
        plural('pl', count, {
          one: '1 tablica, którą dzielisz z innymi, przechodzi na jednego z jej członków: edytora, jeśli jest, w przeciwnym razie widza.',
          few: '# tablice, które dzielisz z innymi, przechodzą na jednego z ich członków: edytora, jeśli jest, w przeciwnym razie widza.',
          many: '# tablic, które dzielisz z innymi, przechodzi na jednego z ich członków: edytora, jeśli jest, w przeciwnym razie widza.',
          other:
            '# tablicy, które dzielisz z innymi, przechodzą na jednego z ich członków: edytora, jeśli jest, w przeciwnym razie widza.',
        }),
      deleted: (count) =>
        plural('pl', count, {
          one: '1 tablica, której używasz tylko ty lub która jest w koszu, zostaje usunięta na zawsze.',
          few: '# tablice, których używasz tylko ty lub które są w koszu, zostają usunięte na zawsze.',
          many: '# tablic, których używasz tylko ty lub które są w koszu, zostaje usuniętych na zawsze.',
          other:
            '# tablicy, których używasz tylko ty lub które są w koszu, zostają usunięte na zawsze.',
        }),
      noBoards: 'Nie masz własnych tablic.',
      typeToConfirm: (email) => `Wpisz ${email}, aby potwierdzić`,
      confirm: 'Usuń moje konto',
    },
  },
}
