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
    save: 'Zapisz',
    saved: 'Zapisano',
    yes: 'Tak',
    no: 'Nie',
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
    chooseFirstPassword: 'Ustaw swoje hasło',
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
      disposable_email:
        'Nie można używać adresów z jednorazowych skrzynek e-mail. Wpisz zwykły adres e-mail.',
      invalid_email_domain:
        'Wpisz jedną domenę w wierszu, np. example.com, najwyżej 1000.',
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
      last_owner:
        'Tablica potrzebuje właściciela. Najpierw ustaw kogoś innego jako właściciela.',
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
      not_a_link:
        'Można dodawać tylko adresy internetowe zaczynające się od http:// lub https://.',
      video_too_large: 'Film jest większy, niż pozwala ta instancja.',
      unsupported_video: 'Na tablicę można dodać tylko filmy MP4 i WebM.',
      video_uploads_off: 'Ta instancja nie przyjmuje plików wideo.',
      video_not_stored: 'Nie udało się zapisać filmu. Spróbuj później.',
      video_not_received: 'Film nie dotarł w całości. Spróbuj ponownie.',
      invalid_board_file:
        'Ten plik nie jest prawidłowym plikiem tablicy Boardcraft.',
      board_file_too_large: 'Plik jest za duży, aby go zaimportować.',
      board_file_too_new:
        'Plik pochodzi z nowszej wersji Boardcraft. Zaktualizuj tę instancję, aby go zaimportować.',
      board_file_not_read:
        'Nie udało się odczytać pliku. Spróbuj ponownie później.',
      miro_backup_file:
        'Miro szyfruje swoje pliki kopii zapasowych (.rtb), więc nie da się ich zaimportować. Zamiast tego zaimportuj tablicę przez jej link opcją „Importuj z Miro”.',
      board_file_video_too_large:
        'Film w pliku jest większy, niż pozwala ta instancja.',
      invalid_video_limit: 'Największy plik wideo musi mieć od 0 do 2000 MB.',
      too_many_videos: 'Naraz można wkleić najwyżej 20 filmów.',
      invalid_language: 'Ten język nie jest dostępny.',
      guest_link_invalid: 'Ten link dla gości nie jest już ważny.',
      too_many_joins:
        'Z tego miejsca dołączyło za dużo gości. Poczekaj chwilę i spróbuj ponownie.',
      invalid_guest_name: 'Podaj imię od 1 do 40 znaków.',
      guest_links_off: 'Linki dla gości są wyłączone w tej instancji.',
      guest_not_joined: 'Najpierw dołącz do tablicy z imieniem.',
      no_encryption_key:
        'Ten serwer nie może jeszcze zapisywać kluczy API. Jego administrator musi najpierw ustawić BOARDCRAFT_ENCRYPTION_KEY.',
      invalid_provider: 'Wybierz dostawcę.',
      invalid_key: 'Wpisz klucz API.',
      invalid_address:
        'Wpisz adres API OpenAI serwera, na przykład http://ollama:11434/v1.',
      invalid_model: 'Wybierz model.',
      invalid_limit: 'Limit to liczba od 0 do 100 000.',
      board_keys_off:
        'Na tym serwerze tablice nie mogą zapisywać własnych kluczy.',
      key_refused: 'Dostawca odrzuca klucz API. Sprawdź klucz w ustawieniach.',
      model_refused:
        'Dostawca nie oferuje wybranego modelu dla tego klucza. Wybierz inny model w ustawieniach.',
      provider_busy:
        'Dostawca AI jest przeciążony albo nieosiągalny. Spróbuj ponownie za chwilę.',
      limit_reached: 'Wykorzystałeś już dzisiejsze prośby do asystenta.',
      board_limit_reached:
        'Ta tablica wykorzystała już dzisiejsze prośby do asystenta.',
      too_long:
        'Tablica i rozmowa są za długie dla modelu. Zacznij nową rozmowę albo zaznacz mniej elementów.',
      declined: 'Model odrzucił tę prośbę.',
      timeout:
        'Prośba trwała zbyt długo i została zatrzymana. To, co zrobiono do tej pory, zostaje.',
      failed: 'Asystent nie mógł dokończyć prośby. Spróbuj ponownie.',
      no_key: 'Dla asystenta tej tablicy nie zapisano klucza API.',
      bad_audio:
        'Nie udało się użyć nagrania. Nagraj jeszcze raz, najwyżej dwie minuty.',
      no_voice: 'Prośby mówione nie są skonfigurowane dla tej tablicy.',
      voice_limit_reached:
        'Za dużo nagrań w krótkim czasie. Spróbuj ponownie za kilka minut.',
      voice_refused:
        'Usługa mowy odrzuca klucz albo model. Administrator musi sprawdzić ustawienia.',
      voice_failed:
        'Nie udało się zapisać nagrania jako tekstu. Spróbuj ponownie za chwilę.',
      no_images:
        'Ten model nie potrafi czytać obrazów. Zapytaj bez nich albo wybierz inny model.',
      bad_image:
        'Nie udało się odczytać obrazu. Załącz obrazy PNG, JPEG, WebP lub GIF do 5 MB.',
      assistant_busy: 'Twoja prośba na tej tablicy jeszcze trwa.',
      invalid_confirmation:
        'To potwierdzenie nie jest już ważne. Poproś jeszcze raz.',
      delete_refused: 'Nie udało się usunąć elementów.',
      invalid_text: 'Prośba ma od 1 do 4000 znaków.',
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
    folder: {
      invites: (owner: string) => `${owner} zaprasza cię do folderu`,
      open: 'Otwórz folder',
      upgrade: (
        current: 'owner' | 'editor' | 'viewer',
        offered: 'editor' | 'viewer',
      ) => {
        const role = {
          owner: 'właścicielem',
          editor: 'edytorem',
          viewer: 'widzem',
        }
        return `Jesteś ${role[current]} tego folderu. Ten link czyni cię ${role[offered]}.`
      },
      asRole: {
        editor: 'Jako edytor możesz edytować każdą tablicę w folderze.',
        viewer: 'Jako widz możesz oglądać każdą tablicę w folderze.',
      },
      join: 'Dołącz do folderu',
    },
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
      glassStrength: 'Intensywność',
      glassStrengthHint:
        'Ile z tego, co leży pod spodem, prześwituje przez powierzchnie.',
    },
    toolbar: {
      title: 'Pasek narzędzi',
      description:
        'Które narzędzia pokazuje pasek narzędzi tablicy i w jakiej kolejności. Pozostałe zostają w menu „Więcej narzędzi” i zachowują swoje klawisze. Zapisywane z twoim kontem.',
    },
    assistants: {
      title: 'Asystenci i API',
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
      apiOff: 'Administrator wyłączył publiczne API.',
      apiAddress: 'Adres publicznego API',
      apiHowTo:
        'Skrypty i inne narzędzia wywołują je z tokenem utworzonym poniżej, wysłanym jako',
      docs: 'Dokumentacja API (Swagger)',
      allBoards: 'wszystkie tablice',
      onBoard: (name) => `tylko „${name}”`,
      boardTokensHint:
        'Token tylko dla jednej tablicy tworzysz w ustawieniach tej tablicy.',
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
  templates: {
    intro: 'Tablice, które osoby na tej instancji udostępniają na start.',
    order: 'Kolejność',
    orders: { best: 'Najlepiej oceniane', newest: 'Najnowsze' },
    search: 'Szukaj szablonów',
    loading: 'Ładowanie szablonów…',
    none: 'Jeszcze nie ma szablonów',
    noneExplained:
      'Zrób szablon z tablicy, której jesteś właścicielem, przez „Opublikuj jako szablon” w jej menu. Wtedy każdy na tej instancji może zacząć z niego tablicę.',
    noMatch: (query) => `Żaden szablon nie pasuje do „${query}”.`,
    startTitle: 'Zacznij tablicę z tego szablonu',
    createBoard: 'Utwórz tablicę',
    editTitle: 'Edytuj szablon',
    removeTitle: (name) => `Usunąć „${name}”?`,
    removeConfirm: 'Usuń szablon',
    removeExplained:
      'Szablon znika dla wszystkich razem z ocenami. Tablice zaczęte z niego zostają bez zmian.',
    by: (author) => `Autor: ${author}`,
    authorUnknown: 'Autor nieznany',
    use: 'Użyj szablonu',
    yourRating: (name) => `Twoja ocena: ${name}`,
    stars: (count) =>
      plural('pl', count, {
        one: '1 gwiazdka',
        few: '# gwiazdki',
        many: '# gwiazdek',
        other: '# gwiazdki',
      }),
    removeRating: 'Usuń ocenę',
    descriptionOptional: 'Opis (opcjonalnie)',
    show: (name) => `Pokaż ${name}`,
    yours: 'Twój szablon',
    menu: (name) => `Menu: ${name}`,
    editDetails: 'Edytuj szczegóły',
    noRatings: 'Jeszcze bez ocen',
    ratings: (count) =>
      plural('pl', count, {
        one: '# ocena',
        few: '# oceny',
        many: '# ocen',
        other: '# oceny',
      }),
  },
  admin: {
    sections: {
      label: 'Sekcje administracji',
      overview: 'Przegląd',
      accounts: 'Konta',
      settings: 'Ustawienia',
      features: 'Funkcje',
      log: 'Dziennik',
      backToAccounts: 'Wróć do kont',
    },
    cockpit: {
      title: 'Serwer',
      description:
        'Jak teraz mają się instancje serwera. Tylko liczby: nikt nie jest wymieniony.',
      people: 'Osoby online',
      boards: 'Otwarte tablice',
      connections: 'Połączenia',
      accounts: 'Zarejestrowane konta',
      guests: (count) =>
        plural('pl', count, {
          one: 'w tym 1 gość',
          few: 'w tym # gości',
          many: 'w tym # gości',
          other: 'w tym # gościa',
        }),
      tabs: 'Karty przeglądarki na tablicach',
      lastHour: 'Osoby online w ostatniej godzinie',
      noHistory: 'Historia uzupełnia się co minutę.',
      chart: (now, max) =>
        `Osoby online w ostatniej godzinie: teraz ${now}, najwięcej ${max}`,
      chartAt: (time, people) => `${time}: ${people} online`,
      instances: 'Instancje',
      running: 'Działa',
      unreachable: 'Nieosiągalna',
      answered: 'Odpowiedziała na tę stronę',
      version: 'Wersja',
      since: 'Działa od',
      lastReport: 'Ostatni sygnał',
      memory: 'Pamięć',
      database: 'Połączenia z bazą danych',
      of: (used, max) => `${used} z ${max}`,
      noLimit: 'bez limitu',
      updated: (time) => `Zaktualizowano o ${time}`,
      loading: 'Wczytywanie liczb…',
    },
    registration: {
      title: 'Rejestracja',
      description: 'Kto może założyć konto na tej instancji.',
      open: 'Otwarta rejestracja',
      hint: 'Każdy, kto dotrze do tej instancji, może się zarejestrować. Gdy jest wyłączona, nowe konta powstają tylko przy pierwszym logowaniu przez skonfigurowaną usługę logowania.',
    },
    notes: {
      title: 'Karteczki',
      description:
        'Jak duże są nowe karteczki na wszystkich tablicach tej instancji.',
      size: 'Rozmiar nowych karteczek',
      hint: (min, max, step) =>
        `Bok nowej karteczki w jednostkach tablicy, od ${min} do ${max} co ${step}, zgodnie z siatką tablicy. Dotyczy nowych karteczek od następnego otwarcia tablicy; karteczki już na tablicy zachowują swój rozmiar. Kto zmienił rozmiar karteczki, dostaje zamiast tego ten rozmiar dla nowych karteczek na swoim urządzeniu.`,
    },
    disposableEmails: {
      title: 'Jednorazowe adresy e-mail',
      description:
        'Jednorazowych skrzynek nie można używać do zakładania kont.',
      listed: (count: number) =>
        plural('pl', count, {
          one: 'Lista znanych domen jednorazowych zawiera # domenę i jest codziennie aktualizowana.',
          few: 'Lista znanych domen jednorazowych zawiera # domeny i jest codziennie aktualizowana.',
          many: 'Lista znanych domen jednorazowych zawiera # domen i jest codziennie aktualizowana.',
          other:
            'Lista znanych domen jednorazowych zawiera # domeny i jest codziennie aktualizowana.',
        }),
      blocked: 'Blokuj też te domeny',
      blockedHint:
        'Jedna domena w wierszu. Ich subdomeny też są blokowane. Istniejące konta zachowują swój adres.',
      allowed: 'Zezwalaj na te domeny',
      allowedHint:
        'Jedna domena w wierszu, dla domen, które niesłusznie są na liście. Mają pierwszeństwo przed listą.',
    },
    videos: {
      title: 'Filmy',
      description: 'Filmy z YouTube i Vimeo na tablicach.',
      allow: 'Zezwalaj na filmy',
      hint: 'Edytorzy mogą umieszczać na tablicach filmy z YouTube i Vimeo. Nic stamtąd się nie ładuje, dopóki ktoś nie odtworzy filmu. Gdy jest wyłączone, filmy pokazują tylko obrazek podglądu.',
      uploadLimit: 'Największy plik wideo (MB)',
      uploadHint: (max: number) =>
        `Osoby edytujące mogą przesyłać własne filmy MP4 i WebM do tego rozmiaru, od 0 do ${max} MB. 0 wyłącza przesyłanie; linki do YouTube i Vimeo nadal działają.`,
    },
    history: {
      title: 'Historia tablic',
      description: 'Wehikuł czasu każdej tablicy.',
      keep: 'Zachowuj historię tablic',
      hint: 'Tablice zachowują każdą zmianę przez 90 dni, aby członkowie mogli je odtworzyć i przywrócić wcześniejszy stan. Wyłączenie zatrzymuje nagrywanie i ukrywa historię; nic nie jest usuwane.',
    },
    assistants: {
      title: 'Asystenci (MCP)',
      description:
        'Asystenci AI, tacy jak Claude, pracujący na tablicach dla osób, które ich połączą.',
      allow: 'Zezwalaj na asystentów',
      hint: 'Każdy może połączyć asystenta ze swoim kontem, który wtedy czyta i edytuje jego tablice z jego uprawnieniami. Wyłączenie zatrzymuje od razu wszystkich asystentów; połączenia i tokeny zostają.',
    },
    publicApi: {
      title: 'Publiczne API',
      description:
        'Skrypty i inne narzędzia, które czytają i wypełniają tablice tokenem, pod /api/v1.',
      allow: 'Zezwalaj na publiczne API',
      hint: 'Każdy może tworzyć tokeny dla swojego konta lub jednej tablicy i używać ich z REST API, opisanym przez OpenAPI i Swagger. Wyłączenie od razu odpowiada 404 na każde wywołanie; tokeny zostają.',
    },
    guestLinks: {
      title: 'Linki dla gości',
      description: 'Osoby bez konta na tablicy, przez link od jej właściciela.',
      allow: 'Zezwól na linki dla gości',
      hint: 'Właściciele mogą wpuszczać na tablicę osoby bez konta przez link, który wygasa. Wyłączenie od razu usuwa wszystkich gości; linki, które jeszcze nie wygasły, znów działają po ponownym włączeniu.',
    },
    accounts: {
      title: 'Konta',
      description: 'Wszyscy, którzy mają konto na tej instancji.',
      find: 'Znajdź konta',
      search: 'Szukaj',
      searchPlaceholder: 'Nazwa lub adres e-mail',
      show: 'Pokaż',
      sortBy: 'Sortuj według',
      count: (count) =>
        plural('pl', count, {
          one: '1 konto',
          few: '# konta',
          many: '# kont',
          other: '# konta',
        }),
      countOf: (shown, all) => `${shown} z ${all} kont`,
      administrator: 'Administrator',
      disabled: 'Wyłączone',
      none: 'Brak',
      never: 'Nigdy',
      signIn: 'Logowanie',
      emailConfirmed: 'E-mail potwierdzony',
      boards: 'Tablice',
      created: 'Utworzono',
      lastSignIn: 'Ostatnie logowanie',
      sessions: 'Sesje',
      actions: 'Akcje',
      moreActions: (name) => `Więcej akcji: ${name}`,
      removeAdmin: 'Odbierz rolę administratora',
      makeAdmin: 'Nadaj rolę administratora',
      enable: 'Włącz konto',
      disable: 'Wyłącz konto',
      signOut: 'Wyloguj wszędzie',
      edit: 'Edytuj konto…',
      passkeys: (count) =>
        plural('pl', count, {
          one: '1 klucz dostępu',
          few: '# klucze dostępu',
          many: '# kluczy dostępu',
          other: '# klucza dostępu',
        }),
      provider: 'Usługa logowania',
      pages: 'Strony kont',
      range: (from: number, to: number, total: number) =>
        `${from}–${to} z ${total}`,
      previous: 'Poprzednia',
      next: 'Następna',
    },
    filters: {
      all: 'Wszystkie konta',
      admins: 'Administratorzy',
      disabled: 'Wyłączone',
      unconfirmed: 'E-mail niepotwierdzony',
      'never-signed-in': 'Nigdy niezalogowani',
      'signed-in-now': 'Teraz zalogowani',
      password: 'Logowanie hasłem',
      passkey: 'Logowanie kluczem dostępu',
      oidc: 'Logowanie jednokrotne (SSO)',
    },
    orders: {
      name: 'Nazwa',
      'last-sign-in': 'Ostatnie logowanie, najnowsze najpierw',
      created: 'Utworzenie, najnowsze najpierw',
      boards: 'Tablice, najwięcej najpierw',
    },
    delete: {
      title: (name) => `Usunąć konto ${name}?`,
      explained: (name, email) =>
        `Osoba ${name} (${email}) nie będzie mogła się już zalogować i zostanie usunięta ze wszystkich tablic. Tego nie da się cofnąć.`,
      owns: (count) =>
        plural('pl', count, {
          one: 'To konto jest właścicielem 1 tablicy. Co z nią zrobić?',
          few: 'To konto jest właścicielem # tablic. Co z nimi zrobić?',
          many: 'To konto jest właścicielem # tablic. Co z nimi zrobić?',
          other: 'To konto jest właścicielem # tablicy. Co z nimi zrobić?',
        }),
      takeOver: 'Przejmij tablice',
      takeOverHint:
        'Zostajesz ich właścicielem. Pozostali członkowie dalej nad nimi pracują.',
      deleteBoards: 'Usuń tablice',
      deleteBoardsHint: 'Zostaną usunięte na zawsze, dla wszystkich członków.',
    },
    reset: {
      title: 'Link do zresetowania hasła',
      titleFor: (name) => `Link do zresetowania hasła: ${name}`,
      button: 'Link do resetu',
      explained:
        'Kto otworzy link, może ustawić nowe hasło dla tego konta. Działa raz i przez 24 godziny. Obecne hasło pozostaje do tego czasu ważne.',
      generate: 'Wygeneruj link',
      passOn: (name, until) =>
        `Przekaż ten link: ${name}. Jest ważny do ${until} i nie zostanie pokazany ponownie.`,
    },
    edit: {
      title: (name) => `Edytuj konto: ${name}`,
      description: 'Zmiany działają od razu. Osoba nie dostaje o tym e-maila.',
      confirmed: 'Adres e-mail potwierdzony',
      confirmedHint:
        'Włącz to tylko, jeśli wiesz, że adres należy do tej osoby.',
      ways: 'Sposoby logowania',
      hasPassword: 'Ma hasło.',
      hasNoPassword: 'Nie ma hasła.',
      lastWay:
        'Ostatniego sposobu logowania nie można usunąć; najpierw wyślij link do zresetowania hasła.',
      loadingPasskeys: 'Ładowanie kluczy dostępu…',
      noPasskeys: 'Brak kluczy dostępu.',
      removePasskey: (name) => `Usuń klucz dostępu ${name}`,
      oidc: 'Loguje się przez logowanie jednokrotne (SSO).',
    },
    log: {
      title: 'Dziennik',
      description:
        'Co administratorzy zrobili na tej instancji, od najnowszych.',
      empty: 'Jeszcze nic.',
      entries: 'Wpisy dziennika',
      refresh: 'Odśwież',
      older: 'Pokaż starsze',
      anAccount: 'konto',
      disabled: (target) => `wyłączył(a): ${target}`,
      enabled: (target) => `włączył(a): ${target}`,
      madeAdmin: (target) => `nadał(a) rolę administratora: ${target}`,
      removedAdmin: (target) => `odebrał(a) rolę administratora: ${target}`,
      signedOut: (target) => `wylogował(a) wszędzie: ${target}`,
      renamed: (target, name) => `zmienił(a) nazwę ${target} na ${name}`,
      changedEmail: (target, email) =>
        `zmienił(a) adres e-mail ${target} na ${email}`,
      confirmedEmail: (target) => `potwierdził(a) adres e-mail: ${target}`,
      edited: (target) => `edytował(a): ${target}`,
      passkeyRemoved: (target, passkey) =>
        `usunął(-ęła) klucz dostępu „${passkey}”: ${target}`,
      aPasskeyRemoved: (target) => `usunął(-ęła) klucz dostępu: ${target}`,
      oidcDisconnected: (target) =>
        `odłączył(a) logowanie jednokrotne: ${target}`,
      resetLink: (target) =>
        `utworzył(a) link do zresetowania hasła: ${target}`,
      deleted: (target) => `usunął(-ęła): ${target}`,
      deletedTookOver: (target, boards) =>
        `usunął(-ęła) ${target} i przejął(-ęła) ${plural('pl', boards, { one: '1 tablicę', few: '# tablice', many: '# tablic', other: '# tablicy' })}`,
      deletedWithBoards: (target, boards) =>
        `usunął(-ęła) ${target} i ${plural('pl', boards, { one: '1 tablicę', few: '# tablice', many: '# tablic', other: '# tablicy' })}`,
      registration: (open) =>
        open ? 'otworzył(a) rejestrację' : 'zamknął(-ęła) rejestrację',
      videos: (on) => (on ? 'zezwolił(a) na filmy' : 'wyłączył(a) filmy'),
      history: (on) =>
        on ? 'włączył(a) historię tablic' : 'wyłączył(a) historię tablic',
      assistants: (on) =>
        on ? 'włączył(a) asystentów' : 'wyłączył(a) asystentów',
      publicApi: (on) =>
        on ? 'włączył(a) publiczne API' : 'wyłączył(a) publiczne API',
      noteSize: (size) => `ustawił(a) rozmiar nowych karteczek na ${size}`,
      blockedEmailDomains: 'zmienił(a) zablokowane domeny e-mail',
      allowedEmailDomains: 'zmienił(a) dozwolone domeny e-mail',
      videoUploadMb: (megabytes: string) =>
        `ustawił(a) największy plik wideo na ${megabytes} MB`,
      changed: (key) => `zmienił(a): ${key}`,
      created: (target: string) => `utworzył(a) ${target}`,
      invited: (target: string) =>
        `utworzył(a) ${target} i wysłał(a) zaproszenie`,
    },
    account: {
      data: 'Konto',
      boards: 'Własne tablice',
      boardsExplained:
        'Tylko nazwy i liczby. Administratorzy nie widzą, co jest na tablicy.',
      noBoards: 'To konto nie ma własnych tablic.',
      inBin: 'W koszu',
      boardCounts: (elements: number, members: number, changed: string) =>
        `${plural('pl', elements, { one: '1 element', few: '# elementy', many: '# elementów', other: '# elementów' })} · ` +
        `${plural('pl', members, { one: '1 członek', few: '# członkowie', many: '# członków', other: '# członków' })} · zmieniono ${changed}`,
      signIns: 'Ostatnie logowania',
      signInsExplained:
        'Ostatnie 20, najnowsze najpierw, zapisywane od tej wersji. Adresy IP nie są przechowywane.',
      noSignIns: 'Brak zapisanych logowań.',
      methods: {
        password: 'Hasło',
        passkey: 'Klucz dostępu',
        oidc: 'Logowanie jednokrotne',
        registration: 'Rejestracja',
      },
    },
    bulk: {
      toolbar: 'Wybrane konta',
      select: (name: string) => `Wybierz ${name}`,
      selectPage: 'Zaznacz wszystkie na tej stronie',
      selected: (count: number) =>
        plural('pl', count, {
          one: '1 wybrane',
          few: '# wybrane',
          many: '# wybranych',
          other: '# wybranych',
        }),
      disable: 'Wyłącz',
      enable: 'Włącz',
      delete: 'Usuń…',
      clear: 'Wyczyść wybór',
      failed: (failed: number, of: number) =>
        `Nie udało się zmienić ${failed} z ${of}:`,
      deleteTitle: (count: number) => `Usunąć konta (${count})?`,
      deleteExplained: (names: string) =>
        `${names} nie mogą się już logować i zostają usunięci ze wszystkich tablic. Tego nie można cofnąć.`,
      owns: (count: number) =>
        plural('pl', count, {
          one: 'Te konta mają 1 tablicę. Co z nią zrobić?',
          few: 'Te konta mają # tablice. Co z nimi zrobić?',
          many: 'Te konta mają # tablic. Co z nimi zrobić?',
          other: 'Te konta mają # tablic. Co z nimi zrobić?',
        }),
      deleteButton: (count: number) => `Usuń konta (${count})`,
    },
    create: {
      button: 'Dodaj konto…',
      title: 'Dodaj konto',
      explained:
        'Działa także przy zamkniętej rejestracji. Osoba ustawia hasło przez link ważny 7 dni: wysłany e-mailem, jeśli ta instancja może wysyłać e-maile, w przeciwnym razie pokazany tutaj, abyś go przekazał(a).',
      language: 'Język zaproszenia',
      submit: 'Utwórz konto',
      emailed: (name: string, email: string) =>
        `${name} dostanie e-mail na ${email} z linkiem do ustawienia hasła.`,
      passOn: (name: string, until: string) =>
        `Przekaż ten link osobie ${name}. Działa raz, do ${until}, i nie zostanie pokazany ponownie.`,
      link: 'Link do ustawienia hasła',
    },
  },
  trash: {
    intro: 'Usunięte tablice zostają tu 30 dni, a potem są usuwane na zawsze.',
    empty: 'Kosz jest pusty.',
    list: 'Usunięte tablice',
    dates: (deleted, purge) =>
      `Usunięto ${deleted} · zostanie usunięta na zawsze ${purge}`,
    restoreNamed: (name) => `Przywróć ${name}`,
    restore: 'Przywróć',
    deleteNamed: (name) => `Usuń ${name} na zawsze`,
    delete: 'Usuń na zawsze',
    deleteTitle: (name) => `Usunąć „${name}” na zawsze?`,
    deleteExplained:
      'Tablica i wszystko na niej znika dla wszystkich członków. Tego nie da się cofnąć.',
  },
  boards: {
    moved: (name, folder) =>
      folder === null
        ? `Przeniesiono „${name}” do Wszystkich tablic.`
        : `Przeniesiono „${name}” do „${folder}”.`,
    menu: {
      rename: 'Zmień nazwę',
      duplicate: 'Duplikuj',
      move: 'Przenieś do folderu',
      settings: 'Ustawienia',
      publish: 'Opublikuj jako szablon',
      updateTemplate: 'Zaktualizuj szablon',
      delete: 'Usuń',
      leave: 'Opuść tablicę',
    },
    folder: {
      contents: (folders, boards) =>
        (folders > 0
          ? plural('pl', folders, {
              one: '1 folder, ',
              few: '# foldery, ',
              many: '# folderów, ',
              other: '# folderu, ',
            })
          : '') +
        plural('pl', boards, {
          one: '1 tablica',
          few: '# tablice',
          many: '# tablic',
          other: '# tablicy',
        }),
      sharedBy: (name) => `Udostępnia: ${name}`,
      sharedWith: (count) =>
        plural('pl', count, {
          one: 'Udostępniono 1 osobie',
          few: 'Udostępniono # osobom',
          many: 'Udostępniono # osobom',
          other: 'Udostępniono # osoby',
        }),
      menu: (name) => `Menu folderu ${name}`,
      leave: 'Opuść folder',
      share: 'Udostępnij…',
    },
    settings: {
      title: 'Ustawienia tablicy',
      people: 'Osoby z dostępem',
      you: '(ty)',
      throughFolder: (role, folder) => `${role}, przez folder ${folder}`,
      makeOwner: 'Ustaw jako właściciela',
      makeOwnerNamed: (name) => `Ustaw jako właściciela: ${name}`,
      transferQuestion: (name) => `Ustawić jako właściciela: ${name}?`,
      transferExplained: (name, board) =>
        `Ustawić jako współwłaściciela tablicy „${board}”: ${name}? Ta osoba będzie mogła wszystko to, co ty: zarządzać dostępem, usuwać osoby, także ciebie, i usunąć tablicę. Ty nadal jesteś właścicielem.`,
      roleOf: (name) => `Rola: ${name}`,
      removeNamed: (name) => `Usuń: ${name}`,
      addPerson: 'Dodaj osobę',
      addPlaceholder: (letters) => `Adres e-mail lub ${letters}+ litery nazwy`,
      matching: 'Pasujące osoby',
      alreadyMember: 'Już członek',
      newRole: 'Rola nowego członka',
      add: 'Dodaj',
      invites: {
        title: 'Linki z zaproszeniem',
        explained:
          'Kto otworzy link, loguje się i może dołączyć do tablicy z rolą linku. Unieważnienie linku blokuje kolejne dołączenia; osoby, które już dołączyły, zostają, dopóki ich nie usuniesz.',
        linkFor: (role) =>
          role === 'editor' ? 'Link dla edytorów' : 'Link dla widzów',
        created: (date) => `Utworzono ${date}`,
        inviteLinkFor: (role) =>
          role === 'editor'
            ? 'Link z zaproszeniem dla edytorów'
            : 'Link z zaproszeniem dla widzów',
        revoke: (role) =>
          role === 'editor'
            ? 'Unieważnij link dla edytorów'
            : 'Unieważnij link dla widzów',
        create: (role) =>
          role === 'editor'
            ? 'Utwórz link dla edytorów'
            : 'Utwórz link dla widzów',
      },
      tokens: {
        title: 'Tokeny API',
        explained:
          'Tokeny dla skryptów, asystentów i innych narzędzi, które sięgają tylko do tej tablicy, przez publiczne API i serwer MCP. Nigdy nie pozwalają na więcej niż rola osoby, która je utworzyła.',
        ownerExplained:
          'Jako właściciel widzisz tokeny wszystkich osób na tej tablicy i możesz je unieważnić.',
        none: 'Ta tablica nie ma tokenów.',
        by: (name) => `od ${name}`,
        off: 'Administrator wyłączył publiczne API i asystentów.',
        readOnlyRole:
          'Jako przeglądający możesz tworzyć tylko tokeny do odczytu.',
      },
      history: {
        title: 'Historia',
        on: 'Ta tablica przechowuje historię zmian przez 90 dni.',
        off: 'Właściciel wyłączył historię tej tablicy.',
        keep: 'Zachowuj historię',
        hint: 'Członkowie mogą odtworzyć zmiany z ostatnich 90 dni i przywrócić wcześniejszy stan. Po wyłączeniu nic nie jest nagrywane, a historia jest ukryta, ale nie usunięta.',
      },
      details: {
        title: 'Szczegóły',
        created: 'Utworzono',
        lastWorked: 'Ostatnia praca',
        lastOpened: 'Ostatnie otwarcie',
        notOpened: 'Jeszcze nieotwarta',
        atBy: (at, name) => `${at}, ${name}`,
      },
      deleteExplained:
        'Tablica trafia do twojego kosza i znika dla wszystkich członków. Możesz ją stamtąd przywrócić przez 30 dni.',
      leaveExplained:
        'Tablica znika z twojego przeglądu. Aby wrócić, potrzebujesz nowego zaproszenia.',
      toTrash: 'Przenieś do kosza',
      leave: 'Opuść',
      deleteBoard: 'Usuń tablicę',
    },
    share: {
      title: (name) => `Udostępnij „${name}”`,
      explained:
        'Osoby dodane tutaj zostają członkami każdej twojej tablicy w tym folderze i w folderach wewnątrz niego, także tablic dodanych później. Tablice wyjęte z folderu przestają być im udostępniane.',
      invitesExplained:
        'Kto otworzy link, loguje się i może dołączyć do folderu z rolą linku, a tym samym do każdej twojej tablicy w nim. Cofnięty link nie pozwala już dołączać; kto już dołączył, zostaje, dopóki go nie usuniesz.',
    },
    edited: (date) => `Edytowano ${date}`,
    name: 'Nazwa',
    move: {
      title: (name) => `Przenieś „${name}”`,
      description:
        'Foldery to twój własny porządek. Inni członkowie nie widzą, gdzie odkładasz tablicę.',
      folder: 'Folder',
      noFolder: 'Bez folderu',
      shared:
        'Zostanie przeniesione dla wszystkich, którym udostępniono folder.',
      noFolders:
        'Nie masz jeszcze folderów. Utwórz folder przez „Nowy folder” w przeglądzie.',
      submit: 'Przenieś',
    },
  },
  overview: {
    titles: {
      all: 'Wszystkie tablice',
      recent: 'Ostatnie',
      shared: 'Udostępnione mi',
    },
    empty: {
      all: 'Nie ma tu jeszcze tablic.',
      folder: 'Ten folder jest pusty.',
      recent: 'Nie otworzono jeszcze żadnej tablicy.',
      shared: 'Nikt jeszcze nie udostępnił ci tablicy.',
    },
    folderNotFound: 'Nie znaleziono folderu',
    backToAll: 'Wróć do wszystkich tablic',
    path: 'Ścieżka',
    search: 'Szukaj tablic',
    importBoard: 'Importuj tablicę',
    newFolder: 'Nowy folder',
    newBoard: 'Nowa tablica',
    loading: 'Ładowanie tablic…',
    showMore: 'Pokaż więcej tablic',
    shown: (shown: number, total: number) => `${shown} z ${total} tablic`,
    imported: (name, skipped) =>
      `Zaimportowano „${name}”. ${plural('pl', skipped, {
        one: 'Pominięto 1 element',
        few: 'Pominięto # elementy',
        many: 'Pominięto # elementów',
        other: 'Pominięto # elementu',
      })}, bo ta wersja Boardcraft ich nie zna.`,
    openBoard: 'Otwórz tablicę',
    folders: 'Foldery',
    boards: 'Tablice',
    noMatch: (query) => `Żadna tablica nie pasuje do „${query}”.`,
    noneTitle: 'Jeszcze nie ma tablic',
    noneExplained:
      'Tablica to wspólna przestrzeń na notatki, kształty i strzałki. Utwórz pierwszą albo poproś kogoś o link z zaproszeniem.',
    createBoard: 'Utwórz tablicę',
    untitled: 'Tablica bez nazwy',
    fromTemplate: 'Zacznij od szablonu',
    createFolder: 'Utwórz folder',
    renameBoard: 'Zmień nazwę tablicy',
    publishExplained:
      'Każdy na tej instancji może zacząć tablicę z szablonu. Pokazuje on tablicę w obecnym stanie; późniejsze zmiany trafiają do niego dopiero po aktualizacji.',
    publish: 'Opublikuj',
    updateTitle: (name) => `Zaktualizować szablon tablicy „${name}”?`,
    updateExplained:
      'Szablon pokaże wtedy tablicę w obecnym stanie. Nazwa, opis i oceny zostają. Tablice już z niego zaczęte się nie zmieniają.',
    deleteTitle: (name) => `Usunąć „${name}”?`,
    leaveTitle: (name) => `Opuścić „${name}”?`,
    renameFolder: 'Zmień nazwę folderu',
    leaveFolderTitle: (name) => `Opuścić folder „${name}”?`,
    leaveFolderExplained:
      'Folder i tablice, które masz przez niego, znikają z twojego przeglądu. Tablice, do których dodano cię bezpośrednio, zostają.',
    deleteFolderTitle: (name) => `Usunąć folder „${name}”?`,
    deleteFolder: 'Usuń folder',
    deleteFolderExplained: (target) =>
      `Tablice i foldery w nim zostają zachowane i trafiają do „${target}”.`,
  },
  guests: {
    linksTitle: 'Linki dla gości',
    linksExplained:
      'Kto otworzy link dla gości, dołącza do tablicy bez konta, pod wybranym przez siebie imieniem, aż link wygaśnie. Goście nigdy nie zostają członkami i nie mogą reagować, komentować, przesyłać plików ani widzieć, kto ma dostęp.',
    linkFor: (role) =>
      role === 'editor' ? 'Goście mogą edytować' : 'Goście mogą przeglądać',
    copyLabel: (role) =>
      role === 'editor'
        ? 'Link dla gości do edycji'
        : 'Link dla gości do przeglądania',
    endsOn: (date) => `Ważny do ${date}`,
    untilRevoked: 'Ważny, dopóki go nie unieważnisz',
    lifetime: 'Jak długo link jest ważny',
    lifetimes: {
      day: '1 dzień',
      week: '7 dni',
      month: '30 dni',
      none: 'Do unieważnienia',
    },
    create: (role) =>
      role === 'editor'
        ? 'Utwórz link dla gości do edycji'
        : 'Utwórz link dla gości do przeglądania',
    revoke: (role) =>
      role === 'editor'
        ? 'Unieważnij link dla gości do edycji'
        : 'Unieważnij link dla gości do przeglądania',
    guestsTitle: 'Goście tego linku',
    noGuests: 'Nikt jeszcze nie dołączył.',
    lastSeen: (date) => `ostatnio ${date}`,
    remove: (name) => `Usuń: ${name}`,
    tag: 'Gość',
    pageTitle: 'Dołącz jako gość',
    invitedTo: (board) => `Zaproszono cię jako gościa do „${board}”.`,
    chooseTitle: 'Dołącz do tablicy',
    invitedToBoard: (board) => `Zaproszono cię do „${board}”.`,
    withAccount: 'Dołącz z moim kontem',
    withAccountHint: (name) =>
      `Jako ${name}. Zostajesz członkiem i znajdziesz tablicę wśród swoich tablic.`,
    alreadyMember: 'Jesteś już na tej tablicy. Otworzy się z twoim kontem.',
    asGuest: 'Dołącz jako gość',
    asGuestHint: 'Pod wybraną nazwą, bez twojego konta.',
    canEdit: 'Możesz przeglądać i zmieniać tablicę.',
    canView: 'Możesz przeglądać tablicę.',
    yourName: 'Twoje imię',
    nameHint: 'Widoczne dla innych na tablicy.',
    join: 'Dołącz',
    joining: 'Dołączanie…',
    nameMissing: 'Wpisz imię.',
    invalid: 'Ten link dla gości nie jest już ważny.',
    invalidHint: 'Poproś osobę, która go wysłała, o nowy.',
    boardFull: 'Na tej tablicy jest teraz za dużo gości. Spróbuj później.',
    ended: 'Twój dostęp do tej tablicy się zakończył.',
    endedHint: 'Link unieważniono, wygasł albo właściciel cię usunął.',
  },
  board: {
    colors: {
      yellow: 'Żółty',
      orange: 'Pomarańczowy',
      pink: 'Różowy',
      purple: 'Fioletowy',
      blue: 'Niebieski',
      green: 'Zielony',
      ink: 'Czarny',
      grey: 'Szary',
      red: 'Czerwony',
      white: 'Biały',
      brown: 'Brązowy',
      lime: 'Limonkowy',
      teal: 'Morski',
      cyan: 'Cyjan',
      magenta: 'Magenta',
    },
    shapes: { rectangle: 'Prostokąt', ellipse: 'Elipsa', diamond: 'Romb' },
    timerModes: { countdown: 'Odliczanie', stopwatch: 'Stoper' },
    routes: { straight: 'Prosta', elbow: 'Łamana', curved: 'Zakrzywiona' },
    heads: {
      arrow: 'Strzałka',
      open: 'Otwarta strzałka',
      circle: 'Koło',
      diamond: 'Romb',
      bar: 'Kreska',
      crowfoot: 'Kurza stopka',
    },
    dashes: { solid: 'Ciągła', dashed: 'Kreskowana', dotted: 'Kropkowana' },
    lineWidths: { thin: 'Cienka', medium: 'Średnia', thick: 'Gruba' },
    penWidths: {
      fine: 'Cienki',
      medium: 'Średni',
      bold: 'Gruby',
      highlighter: 'Zakreślacz',
    },
    reactions: {
      'thumbs-up': 'Kciuk w górę',
      'thumbs-down': 'Kciuk w dół',
      heart: 'Serce',
      party: 'Impreza',
      laugh: 'Śmiech',
      thinking: 'Zamyślenie',
    },
    parkingLabel: 'Gotowe',
    inboxLabel: 'Dodaj swoje karteczki',
    breakout: {
      room: 'Pokój',
      roomNumber: (n) => `Pokój ${n}`,
      menu: 'Pokoje grup',
      title: 'Pokoje grup',
      intro:
        'Podziel osoby na tablicy na grupy. Każda grupa pracuje w jednym pokoju tablicy.',
      noRooms: 'Na tablicy nie ma jeszcze pokoi.',
      createRooms: 'Utwórz pokoje',
      count: 'Liczba pokoi',
      copySelection: 'Skopiuj zaznaczenie do każdego pokoju',
      create: 'Utwórz',
      created: (count) =>
        plural('pl', count, {
          one: 'Utworzono 1 pokój',
          few: 'Utworzono # pokoje',
          many: 'Utworzono # pokoi',
          other: 'Utworzono # pokoju',
        }),
      unassigned: 'Poza pokojami',
      nobody: 'Jeszcze nikogo',
      away: 'nieobecny',
      moveTo: (name) => `Pokój: ${name}`,
      noRoom: 'Bez pokoju',
      shuffle: 'Losuj',
      shuffleHint: 'Rozdziel wszystkich równo na pokoje',
      duration: 'Czas',
      minutes: (minutes) => `${minutes} min`,
      noTimer: 'Bez minutnika',
      start: 'Rozpocznij pracę w grupach',
      needsPeople: 'Najpierw przydziel osoby do pokoi.',
      running: 'Praca w grupach trwa',
      bringBack: 'Przywróć wszystkich',
      manage: 'Zarządzaj pokojami',
      goTo: 'Przejdź do pokoju',
      inRoom: (name) => `Jesteś w: ${name}`,
      backToRoom: 'Wróć do mojego pokoju',
      timesUp: 'Czas minął',
      notInRoom: 'Nie jesteś w żadnym pokoju',
      sentTo: (name) => `Jesteś teraz w: ${name}`,
      ended: 'Praca w grupach się zakończyła',
      bar: 'Praca w grupach',
      refused: {
        breakout_running: 'Praca w grupach już trwa.',
        breakout_empty: 'Najpierw przydziel osoby do pokoi.',
        failed: 'Nie udało się zmienić pracy w grupach.',
        offline: 'Brak połączenia: teraz nie możesz zmienić pracy w grupach.',
      },
    },
    tools: {
      select: 'Zaznaczanie',
      hand: 'Przesuwanie widoku',
      note: 'Karteczka',
      shape: 'Kształt',
      text: 'Tekst',
      pen: 'Pióro',
      eraser: 'Gumka',
      arrow: 'Strzałka',
      icon: 'Emoji i ikony',
      timer: 'Minutnik',
      todo: 'Lista zadań',
      parking: 'Parking',
      inbox: 'Skrzynka na karteczki',
      pad: 'Bloczek karteczek',
      dotpool: 'Pula kropek',
      mood: 'Barometr nastroju',
      ranking: 'Ranking',
      wheel: 'Koło fortuny',
      poll: 'Ankieta',
      table: 'Tabela',
      timeline: 'Oś czasu',
      matrix: 'Macierz 2×2',
      mindmap: 'Mapa myśli',
      room: 'Pokój',
      anonymous: 'Obszar anonimowy',
      image: 'Obraz',
      video: 'Wideo',
      link: 'Link',
    },
    table: {
      column: (n) => `Kolumna ${n}`,
      row: (n) => `Wiersz ${n}`,
      unnamed: 'bez nazwy',
      name: (columns, columnNames, rows, rowNames) =>
        `Tabela, ${plural('pl', columns, { one: '1 kolumna', few: '# kolumny', many: '# kolumn', other: '# kolumny' })}: ${columnNames}` +
        (rows === 0
          ? ''
          : `; ${plural('pl', rows, { one: '1 wiersz', few: '# wiersze', many: '# wierszy', other: '# wiersza' })}: ${rowNames}`),
      sorted: (count, where) =>
        `Umieszczono ${plural('pl', count, { one: 'karteczkę', few: '# karteczki', many: '# karteczek', other: '# karteczki' })} w: ${where}`,
      aColumn: 'kolumna',
      aRow: 'wiersz',
      theColumn: 'kolumna',
      theRow: 'wiersz',
      added: (name) => `Dodano: ${name}`,
      removed: (name) => `Usunięto: ${name}`,
    },
    timeline: {
      milestone: 'Kamień milowy',
      phase: 'Faza',
      today: 'Dziś',
      week: (n) => `T${n}`,
      quarter: (n) => `K${n}`,
      scales: {
        day: 'Dni',
        week: 'Tygodnie',
        month: 'Miesiące',
        quarter: 'Kwartały',
      },
      name: (start, end, milestones, phases) =>
        `Oś czasu od ${start} do ${end}, ${plural('pl', milestones, { one: '1 kamień milowy', few: '# kamienie milowe', many: '# kamieni milowych', other: '# kamienia milowego' })}, ${plural('pl', phases, { one: '1 faza', few: '# fazy', many: '# faz', other: '# fazy' })}`,
      dated: (count, date) =>
        `${plural('pl', count, { one: 'Położono 1 karteczkę', few: 'Położono # karteczki', many: 'Położono # karteczek', other: 'Położono # karteczki' })} na ${date}`,
      settings: 'Ustawienia osi czasu',
      start: 'Początek',
      end: 'Koniec',
      scale: 'Skala',
      milestones: 'Kamienie milowe',
      phases: 'Fazy',
      addMilestone: 'Dodaj kamień milowy',
      addPhase: 'Dodaj fazę',
      noMilestones: 'Jeszcze brak kamieni milowych.',
      noPhases: 'Jeszcze brak faz.',
      title: 'Tytuł',
      date: 'Data',
      from: 'Od',
      to: 'Do',
      lane: 'Tor',
      laneNumber: (n) => `Tor ${n}`,
      remove: (name) => `Usuń: ${name}`,
    },
    matrix: {
      templates: {
        effort: {
          name: 'Wysiłek / wartość',
          x: 'Wysiłek',
          y: 'Wartość',
          quadrants: [
            'Szybkie wygrane',
            'Duże zakłady',
            'Wypełniacze',
            'Pożeracze czasu',
          ],
        },
        urgent: {
          name: 'Pilne / ważne',
          x: 'Pilność',
          y: 'Ważność',
          quadrants: ['Zaplanuj', 'Zrób teraz', 'Porzuć', 'Deleguj'],
        },
        risk: {
          name: 'Prawdopodobieństwo / wpływ',
          x: 'Prawdopodobieństwo',
          y: 'Wpływ',
          quadrants: ['Obserwuj', 'Działaj teraz', 'Zaakceptuj', 'Ogranicz'],
        },
        blank: {
          name: 'Pusta',
          x: 'Oś 1',
          y: 'Oś 2',
        },
      },
      where: [
        'u góry po lewej',
        'u góry po prawej',
        'na dole po lewej',
        'na dole po prawej',
      ],
      untitled: 'bez tytułu',
      quadrant: (where, title, count) =>
        `${where}: ${title}, ${plural('pl', count, { one: '1 karteczka', few: '# karteczki', many: '# karteczek', other: '# karteczki' })}`,
      name: (x, y, quadrants) =>
        `Macierz 2×2, ${x} w prawo, ${y} w górę; ${quadrants}`,
    },
    comments: {
      refusals: {
        too_many_comments: 'Ten element ma już tyle komentarzy, ile może mieć.',
        forbidden:
          'Komentarz może usunąć tylko jego autor i właściciel tablicy.',
      },
    },
    announce: {
      wheelPicked: (text) => `Koło wylosowało: ${text}.`,
      pasted: (count) =>
        plural('pl', count, {
          one: 'Wklejono 1 element.',
          few: 'Wklejono # elementy.',
          many: 'Wklejono # elementów.',
          other: 'Wklejono # elementu.',
        }),
      copied: (count) =>
        plural('pl', count, {
          one: 'Skopiowano 1 element.',
          few: 'Skopiowano # elementy.',
          many: 'Skopiowano # elementów.',
          other: 'Skopiowano # elementu.',
        }),
      imagesNotPasted: 'Nie udało się wkleić obrazów na tę tablicę.',
      pastedWithoutImages:
        'Wklejono bez obrazów, których nie udało się skopiować na tę tablicę.',
      connected: (count) =>
        plural('pl', count, {
          one: 'Połączono strzałką.',
          few: 'Połączono # strzałkami.',
          many: 'Połączono # strzałkami.',
          other: 'Połączono # strzałki.',
        }),
      locked: 'Zablokowano',
      unlocked: 'Odblokowano',
      deleted: (count) =>
        plural('pl', count, {
          one: 'Usunięto',
          few: 'Usunięto # elementy',
          many: 'Usunięto # elementów',
          other: 'Usunięto # elementu',
        }),
      focus: (description, at, of, selected) =>
        `${description}, ${at} z ${of}${selected ? ', zaznaczony' : ''}`,
      selected: (count) =>
        plural('pl', count, {
          one: 'Zaznaczono',
          few: 'Zaznaczono, razem # elementy',
          many: 'Zaznaczono, razem # elementów',
          other: 'Zaznaczono, razem # elementu',
        }),
      notSelected: (count) =>
        count === 0
          ? 'Odznaczono'
          : plural('pl', count, {
              one: 'Odznaczono, 1 element pozostaje zaznaczony',
              few: 'Odznaczono, # elementy pozostają zaznaczone',
              many: 'Odznaczono, # elementów pozostaje zaznaczonych',
              other: 'Odznaczono, # elementu pozostaje zaznaczone',
            }),
      aligned: {
        left: 'Wyrównano do lewej',
        centerX: 'Wyrównano do środków w poziomie',
        right: 'Wyrównano do prawej',
        top: 'Wyrównano do góry',
        centerY: 'Wyrównano do środków w pionie',
        bottom: 'Wyrównano do dołu',
      },
      distributedX: 'Rozłożono w poziomie',
      distributedY: 'Rozłożono w pionie',
      imagesPlaced: (count) =>
        plural('pl', count, {
          one: 'Umieszczono obraz',
          few: 'Umieszczono # obrazy',
          many: 'Umieszczono # obrazów',
          other: 'Umieszczono # obrazu',
        }),
      pastedImage: 'Wklejono obraz',
      stacked: (count) =>
        plural('pl', count, {
          one: 'Ułożono karteczkę na stosie',
          few: 'Ułożono # karteczki na stosie',
          many: 'Ułożono # karteczek na stosie',
          other: 'Ułożono # karteczki na stosie',
        }),
      spread: (count) =>
        plural('pl', count, {
          one: 'Rozłożono 1 karteczkę',
          few: 'Rozłożono # karteczki',
          many: 'Rozłożono # karteczek',
          other: 'Rozłożono # karteczki',
        }),
      tookTop: 'Zdjęto górną karteczkę ze stosu',
      grouped: (count) => `Zgrupowano elementy: ${count}`,
      ungrouped: 'Rozgrupowano',
      inboxOffline:
        'Skrzynkę będzie można znowu otworzyć, gdy tablica się połączy.',
      commentsOffline:
        'Komentarze będzie można pisać i usuwać, gdy tablica się połączy.',
      commentFailed: 'Nie udało się zapisać komentarza.',
      inboxFailed: 'Nie udało się otworzyć ani zamknąć skrzynki.',
      timesUp: (label) =>
        label === '' ? 'Czas minął' : `Czas minął: ${label}`,
      stoppedFollowing: (name) => `Już nie obserwujesz: ${name}.`,
      followsYou: (name) => `${name} śledzi twój widok.`,
      tooManyReactions: (count) =>
        `Ta karteczka ma już ${count} różnych reakcji, tyle, ile może pokazać.`,
      todoToggled: (text, done) =>
        `${text || 'Pozycja'}: ${done ? 'zrobione' : 'niezrobione'}`,
      chooseFirst: 'Najpierw wybierz emoji albo ikonę',
      linkPlaced: 'Karta linku umieszczona',
      linkChanged: 'Link zmieniony',
      videoPlaced: 'Umieszczono wideo',
      listFull: (count) => `Lista może mieć najwyżej ${count} pozycji`,
      chosen: (name) => `Wybrano: ${name}. Kliknij tablicę, aby to umieścić.`,
      linkCopied: 'Skopiowano link',
      timerRefusals: {
        timer_exists: 'Minutnik już działa.',
        forbidden: 'Minutnikiem mogą sterować tylko edytorzy.',
      },
      timerOffline:
        'Minutnikiem będzie można znowu sterować, gdy tablica się połączy.',
      timersOffline:
        'Minutnikami będzie można znowu sterować, gdy tablica się połączy.',
      videosOffline:
        'Wideo będzie można znowu sterować, gdy tablica się połączy.',
      timerFailed: 'Nie udało się zmienić minutnika.',
      videoFailed: 'Nie udało się sterować wideo.',
    },
    you: 'Ty',
    reading: {
      locked: (described) => `${described}, zablokowany`,
      noteWithDrawing: (color) =>
        `Karteczka (${color.toLowerCase()}) z rysunkiem`,
      note: (color) => `Karteczka (${color.toLowerCase()})`,
      shape: (color, shape) => `${shape} (${color.toLowerCase()})`,
      text: 'Tekst',
      drawing: (color) => `Rysunek (${color.toLowerCase()})`,
      arrow: 'Strzałka',
      line: 'Linia',
      icon: (color, icon) => `Ikona „${icon}” (${color.toLowerCase()})`,
      emoji: (emoji) => `Emoji ${emoji}`,
      image: 'Obraz',
      link: (site) => `Link do ${site}`,
      video: (provider) => `Wideo z ${provider}`,
      timer: (color, mode) => `${mode} (${color.toLowerCase()})`,
      centre: 'Środek mapy myśli',
      inName: (mode) => mode.toLowerCase(),
      topic: 'Temat',
      parking: (color) => `Parking (${color.toLowerCase()})`,
      inbox: (color) => `Skrzynka na karteczki (${color.toLowerCase()})`,
      pad: (color) => `Bloczek karteczek (${color.toLowerCase()})`,
      mood: (count, average, named) =>
        `Barometr nastroju, ${named ? 'z imionami' : 'anonimowy'}, ${plural('pl', count, { one: '1 odpowiedź', few: '# odpowiedzi', many: '# odpowiedzi', other: '# odpowiedzi' })}${average === null ? '' : `, średnia ${average} ze 100`}`,
      ranking: (color, title, count, first) =>
        `Ranking (${color.toLowerCase()})${title === '' ? '' : ` „${title}”`}, ${plural('pl', count, { one: '1 pozycja', few: '# pozycje', many: '# pozycji', other: '# pozycji' })}${first === '' ? '' : `, na czele: ${first}`}`,
      poll: (question, count, leading, named, closed) =>
        `Ankieta „${question}”, ${named ? 'z imionami' : 'anonimowa'}, ${plural('pl', count, { one: '1 głos', few: '# głosy', many: '# głosów', other: '# głosu' })}${leading === null ? '' : `, prowadzi: ${leading}`}${closed ? ', zamknięta' : ''}`,
      dotPool: (colors, named) =>
        `Pula kropek (${colors.toLowerCase()}), ${named ? 'z imionami' : 'anonimowa'}`,
      wheel: (count, pick) =>
        `Koło fortuny, ${plural('pl', count, { one: '1 wpis', few: '# wpisy', many: '# wpisów', other: '# wpisu' })}${pick === undefined ? '' : `, ostatnio wylosowano: ${pick}`}`,
      dot: (color, name) =>
        `Kropka (${color.toLowerCase()})${name === undefined ? '' : `: ${name}`}`,
      room: (color, name) => `Pokój (${color.toLowerCase()}) „${name}”`,
      anonymousArea: (color, name) =>
        `Obszar anonimowy (${color.toLowerCase()}) „${name}”`,
      todo: (color, progress) =>
        `Lista zadań (${color.toLowerCase()})${progress === '' ? '' : `, zrobione ${progress}`}`,
      level: (depth) => `poziom ${depth}`,
      children: (count) =>
        count === 0
          ? 'bez podtematów'
          : plural('pl', count, {
              one: '1 podtemat',
              few: '# podtematy',
              many: '# podtematów',
              other: '# podtematu',
            }),
      folded: (hidden) => `zwinięty, ukryte: ${hidden}`,
      quoted: (kind, text) => `${kind} „${text}”`,
      between: (kind, start, end) => `${kind} między ${start} a ${end}`,
      fromTo: (kind, start, end) =>
        [kind, start && `od ${start}`, end && `do ${end}`]
          .filter(Boolean)
          .join(' '),
      nothingSelected: 'Nic nie zaznaczono',
      oneSelected: (described) => `${described}, zaznaczony`,
      manySelected: (count) => `Zaznaczone elementy: ${count}`,
    },
    timer: {
      notStarted: 'nie uruchomiony',
      setTo: (time) => `ustawiony na ${time}`,
      timesUp: 'czas minął',
      left: (time, paused) =>
        `pozostało: ${time}${paused ? ', wstrzymany' : ''}`,
      counted: (time, paused) => `${time}${paused ? ', wstrzymany' : ''}`,
    },
    ranking: {
      mine: 'Moja',
      result: 'Wynik',
      ownHint: 'Przeciągaj, aby ułożyć własną kolejność',
      sortedCount: (count) =>
        count === 0
          ? 'Nikt jeszcze nie sortował'
          : plural('pl', count, {
              one: 'Sortowała 1 osoba',
              few: 'Sortowały # osoby',
              many: 'Sortowało # osób',
              other: 'Sortowało # osób',
            }),
      sortedBy: (names) => `Sortowali: ${names}`,
      label: (title) => (title === '' ? 'Ranking' : `Ranking ${title}`),
      editing: (ranking) => `Edycja: ${ranking}`,
      titleField: 'Tytuł rankingu',
      entry: (place) => `Miejsce ${place}`,
      emptyEntry: 'Pusta pozycja',
      moveHint: 'Przeciągnij, aby przesunąć, albo Alt + strzałki',
      move: (entry) => `Przesuń ${entry === '' ? 'pozycję' : entry}`,
      frozen: 'Zamrożony',
      settings: 'Ustawienia rankingu',
      own: 'Każdy sortuje sam',
      ownOn: 'Każda osoba układa własną kolejność; ranking pokazuje wynik.',
      ownOff: 'Wszyscy sortują jedną wspólną listę.',
      names: 'Pokaż imiona',
      namesOn: 'Wynik podaje, kto sortował.',
      namesOff: 'Nikt nie widzi, kto jak sortował.',
      top: 'Wyróżnione miejsca',
      fewer: 'Wyróżnij mniej miejsc',
      more: 'Wyróżnij więcej miejsc',
      freeze: 'Zamroź kolejność',
      thaw: 'Odmroź kolejność',
      showMine: 'Pokaż moją kolejność',
      showResult: 'Pokaż wynik',
      unrank: 'Wycofaj moją kolejność',
      clear: 'Wycofaj wszystkie kolejności',
      addEntry: 'Dodaj pozycję',
      full: (max) => `Ranking mieści najwyżej ${max} pozycji.`,
      moved: (entry, place) =>
        `${entry === '' ? 'Pozycja' : entry}: przesunięto na miejsce ${place}`,
      added: (entry) =>
        `${entry === '' ? 'Karteczka' : entry}: dodano do rankingu`,
      average: (average) => `średnie miejsce ${average}`,
    },
    todo: {
      progress: (done, total, hidden) =>
        total === 0
          ? ''
          : `${done} z ${total}` + (hidden > 0 ? ` · ukryte: ${hidden}` : ''),
    },
    poll: {
      newQuestion: 'Pytanie?',
      yes: 'Tak',
      no: 'Nie',
      votes: (count) =>
        plural('pl', count, {
          one: '1 głos',
          few: '# głosy',
          many: '# głosów',
          other: '# głosu',
        }),
      result: (count, percent) =>
        `${plural('pl', count, { one: '1 głos', few: '# głosy', many: '# głosów', other: '# głosu' })}, ${percent}`,
      closed: 'Zamknięta',
      votedBy: (names) => `Wybrali: ${names}`,
      yourChoice: 'Twój wybór',
      settings: 'Ustawienia ankiety',
      question: 'Pytanie',
      answers: 'Odpowiedzi',
      answer: (n) => `Odpowiedź ${n}`,
      addAnswer: 'Dodaj odpowiedź',
      removeAnswer: (n) => `Usuń odpowiedź ${n}`,
      multi: 'Kilka odpowiedzi na osobę',
      names: 'Pokaż, kto głosował',
      namesOn: 'Każda odpowiedź pokazuje, kto ją wybrał.',
      namesOff: 'Nikt nie widzi, kto na co głosował.',
      hide: 'Ukryj wynik',
      hideOn: 'Widać tylko liczbę głosów, dopóki nie pokażesz wyniku.',
      hideOff: 'Wszyscy widzą wynik w trakcie głosowania.',
      close: 'Zamknij ankietę',
      open: 'Otwórz ankietę ponownie',
      restart: 'Zacznij od nowa',
      yourVote: 'Twój głos',
      closedHint: 'Ankieta jest zamknięta: nikt nie może głosować.',
    },
    menu: {
      board: 'Tablica',
      selection: 'Zaznaczenie',
      selectAll: 'Zaznacz wszystko',
      selectSeveral: 'Zaznacz kilka',
      editLabel: 'Edytuj tytuł',
      unparkAll: 'Wyprowadź wszystkich z parkingu',
      duplicate: 'Duplikuj',
      toFront: 'Przesuń na wierzch',
      toBack: 'Przesuń na spód',
      connect: 'Połącz strzałkami',
      rotate: 'Obróć o 90°',
      straighten: 'Wyprostuj',
      tearOff: 'Oderwij karteczkę',
      takeDot: 'Weź kropkę',
      stack: 'Ułóż w stos',
      takeTop: 'Weź górną karteczkę',
      spreadRow: 'Rozłóż w rzędzie',
      spreadGrid: 'Rozłóż w siatce',
      group: 'Grupuj',
      ungroup: 'Rozgrupuj',
      lock: 'Zablokuj',
      unlock: 'Odblokuj',
      delete: 'Usuń',
      align: {
        left: 'Wyrównaj do lewej',
        centerX: 'Wyrównaj środki w poziomie',
        right: 'Wyrównaj do prawej',
        top: 'Wyrównaj do góry',
        centerY: 'Wyrównaj środki w pionie',
        bottom: 'Wyrównaj do dołu',
      },
      distribute: {
        x: 'Rozłóż w poziomie',
        y: 'Rozłóż w pionie',
      },
    },
    bar: {
      colour: 'Kolor',
      shapeColour: 'Kolor kształtu',
      timerColour: 'Kolor minutnika',
      iconColour: 'Kolor ikony',
      comments: (count) =>
        count === 0 ? 'Komentarze' : `Komentarze (${count})`,
      editLink: 'Edytuj link',
      playTogether: 'Odtwórz dla wszystkich',
      dotPool: 'Ustawienia puli kropek',
      dotColours: 'Kolory kropek',
      dotColoursHint: 'Do sześciu.',
      dotNames: 'Pokaż imiona na kropkach',
      dotNamesOn: 'Każda kropka pokazuje, kto ją postawił.',
      dotNamesOff: 'Nikt nie widzi, kto postawił którą kropkę.',
      moodSettings: 'Ustawienia barometru nastroju',
      moodMine: 'Twój suwak',
      moodNotYet: 'Jeszcze nie ustawiony',
      moodOf: 'ze 100',
      moodUnset: 'Cofnij mój suwak',
      moodClear: 'Cofnij wszystkie suwaki',
      moodNames: 'Pokaż imiona na suwakach',
      moodNamesOn: 'Każdy suwak pokazuje, czyj jest.',
      moodNamesOff: 'Nikt nie widzi, czyj jest który suwak.',
      moodHint: 'Naciśnij skalę, aby ustawić swój suwak',
      wheelSettings: 'Ustawienia koła',
      wheelEntries: 'Wpisy',
      wheelEntriesHint: 'Jeden w wierszu, do 100.',
      wheelPeople: 'Dodaj osoby z tablicy',
      wheelNotes: (count) =>
        plural('pl', count, {
          one: 'Dodaj zaznaczoną karteczkę',
          few: 'Dodaj # zaznaczone karteczki',
          many: 'Dodaj # zaznaczonych karteczek',
          other: 'Dodaj # zaznaczonej karteczki',
        }),
      wheelOnce: 'Każdy tylko raz',
      wheelOnceOn: 'Wylosowany wpis odpada, dopóki nie zaczniesz od nowa.',
      wheelOnceOff: 'Każdy wpis może wypaść ponownie.',
      wheelSpin: 'Zakręć',
      wheelReset: 'Zacznij od nowa',
      wheelLeft: (left, all) => `Zostało ${left} z ${all}`,
      wheelTap: 'Naciśnij środek, aby zakręcić',
      wheelEmpty: 'Dodaj wpisy, aby zakręcić',
      wheelAllPicked: 'Wszystko wylosowane',
      matrixSettings: 'Ustawienia macierzy',
      matrixTemplate: 'Szablon',
      matrixTemplateHint:
        'Ustawia osie, tytuły i kolory. Karteczki zostają na swoim miejscu.',
      matrixCounts: 'Pokaż liczbę',
      matrixCountsHint: 'Każda ćwiartka pokazuje, ile karteczek w niej leży.',
      textSize: 'Rozmiar tekstu',
      showDone: 'Pokaż zrobione',
      hideDone: 'Ukryj zrobione',
      defaultSize: 'Domyślny rozmiar',
      spreadOut: 'Rozłóż',
      react: 'Zareaguj',
      reactions: 'Reakcje',
      moreEmoji: 'Więcej emoji…',
      reactWith: 'Zareaguj emoji',
      editText: 'Edytuj tekst',
      mark: 'Znacznik',
      marks: 'Znaczniki',
      moreMarks: 'Więcej emoji i ikon…',
      removeMark: 'Usuń znacznik',
      markWith: 'Oznacz emoji lub ikoną',
      markNames: {
        plus: 'Plus',
        minus: 'Minus',
        thumbsUp: 'Kciuk w górę',
        thumbsDown: 'Kciuk w dół',
        check: 'Ptaszek',
        cross: 'Krzyżyk',
        question: 'Znak zapytania',
        star: 'Gwiazdka',
        warning: 'Ostrzeżenie',
        idea: 'Pomysł',
      },
    },
    island: {
      boardMenu: ', menu tablicy',
      background: 'Tło',
      grid: 'Siatka',
      plain: 'Gładkie',
      timer: 'Minutnik',
      exportImage: 'Eksportuj jako obraz',
      exportPdf: 'Eksportuj jako PDF…',
      resultsPdf: 'Dokument z wynikami (PDF)…',
      exportFile: 'Eksportuj jako plik Boardcraft',
      snapping: 'Przyciąganie',
      snapGrid: 'Przyciągaj do siatki',
      noGrid: 'Ta tablica nie pokazuje siatki.',
      snapElements: 'Przyciągaj do elementów',
      snapsBoth: 'Przyciąga do siatki i elementów',
      snapsGrid: 'Przyciąga tylko do siatki',
      snapsElements: 'Przyciąga tylko do elementów',
      snapsOff: 'Wyłączone',
    },
    history: {
      of: (name) => `Historia: ${name}`,
      back: 'Wróć do tablicy',
      loading: 'Wczytywanie historii…',
      empty:
        'Ta tablica nie ma jeszcze historii. Zacznie się od następnej zmiany.',
      gap: 'Gdy historia była wyłączona',
      guest: 'Gość albo usunięte konto',
      somebody: 'Ktoś',
      title: 'Wehikuł czasu',
      stepBack: 'Krok wstecz',
      stepForward: 'Krok naprzód',
      pause: 'Pauza',
      play: 'Odtwórz',
      step: 'Krok',
      stepOf: (position, total) => `Krok ${position} z ${total}`,
      start: 'Początek',
      speed: 'Szybkość',
      restore: 'Przywróć ten stan',
      restoreTitle: 'Przywrócić ten stan?',
      restoreExplained:
        'Tablica będzie wyglądać jak w tym kroku, dla wszystkich.',
    },
    editor: {
      label: 'Tytuł',
      columnName: 'Nazwa kolumny',
      rowName: 'Nazwa wiersza',
      quadrantTitle: 'Tytuł ćwiartki',
      axisName: 'Nazwa osi',
      list: (title) => (title === '' ? 'Lista zadań' : `Lista zadań ${title}`),
      editing: (list) => `Edycja: ${list}`,
      emptyEntry: 'Pusta pozycja',
      listTitle: 'Tytuł listy',
      title: 'Tytuł',
      move: (entry) => `Przesuń: ${entry === '' ? 'pozycja' : entry}`,
      dragHint: 'Przeciągnij, aby przesunąć, albo Alt + strzałki',
      entry: (n) => `Pozycja ${n}`,
    },
    inbox: {
      underAMinute: 'zostało mniej niż minutę',
      left: (hours, minutes) =>
        hours === 0
          ? `zostało ${minutes} min`
          : minutes === 0
            ? `zostało ${hours} godz.`
            : `zostało ${hours} godz. ${minutes} min`,
      minutes: (n) => `${n} min`,
      hours: (n) => `${n} godz.`,
      day: '1 dzień',
      fallbackName: 'skrzynka na karteczki',
      closed: 'Zamknięta dla gości',
      scan: (left) => `Zeskanuj, aby wysłać karteczkę · ${left}`,
      howLong: 'Na jak długo',
      openFor: (name, duration) => `Otwórz dla gości: ${name}, na ${duration}`,
      open: 'Otwórz dla gości',
      copyLink: 'Kopiuj link',
      qr: (name) => `Kod QR do wysyłania karteczek: ${name}`,
      qrClosed: 'Zamknięta',
      close: (name) => `Zamknij: ${name}`,
    },
    commentsPanel: {
      title: 'Komentarze',
      close: 'Zamknij komentarze',
      none: 'Jeszcze brak komentarzy.',
      deleteBy: (name) => `Usuń komentarz, autor: ${name}`,
      delete: 'Usuń komentarz',
      write: 'Napisz komentarz',
      placeholder: 'Napisz komentarz…',
      send: 'Skomentuj',
    },
    parking: {
      lot: 'parking',
      parkedIn: (lot) => `Na parkingu: ${lot}`,
      nobody: 'Nikt jeszcze nie zaparkował',
      count: (done, total) => `Gotowe: ${done} z ${total}`,
      parkMe: 'Zaparkuj mnie',
      unparkMe: 'Wyprowadź mnie',
      youUnpark: 'Ty, na parkingu: wyprowadź',
      away: '(nieobecny)',
    },
    timerUi: {
      board: 'Minutnik tablicy',
      paused: 'Wstrzymany',
      startedBy: (name) => `Uruchomił(a): ${name}`,
      startedByPrefix: 'Uruchomił(a): ',
      resume: 'Wznów',
      stop: 'Zatrzymaj',
      endSound: 'Dźwięk na koniec',
      dialogDescription: 'Odliczanie, które widzą wszyscy na tej tablicy.',
      presets: 'Gotowe ustawienia',
      ownTime: 'Własny czas',
      minutes: 'Minuty',
      seconds: 'Sekundy',
      start: 'Uruchom',
      range: 'Wybierz czas od 5 sekund do 3 godzin.',
      settings: 'Ustawienia minutnika',
      labelExample: 'Grupa A',
      mode: 'Tryb',
      time: 'Czas',
      resets: 'Nowy tryb albo czas zeruje minutnik.',
      sound: 'Dźwięk minutnika',
      fallbackName: 'minutnik',
      reset: 'Wyzeruj',
      addMinute: '+1 min',
      command: (action, label) => `${action}: ${label}`,
    },
    people: {
      reconnecting: 'Ponowne łączenie…',
      list: 'Osoby na tej tablicy',
      you: (name) => `${name} (ty)`,
      follow: (name) => `Obserwuj: ${name}`,
      stopFollowing: (name) => `Przestań obserwować: ${name}`,
      following: (name) => `Obserwujesz: ${name}`,
      share: 'Udostępnij',
    },
    video: {
      name: (title, provider) =>
        title === '' ? `Wideo z ${provider}` : `${title} (${provider})`,
      play: (name) => `Odtwórz: ${name}`,
      playTogether: (name) => `Odtwórz dla wszystkich: ${name}`,
      pauseTogether: (name) => `Wstrzymaj dla wszystkich: ${name}`,
      close: (name) => `Zamknij: ${name}`,
      together: (name) => `${name}, odtwarzane dla wszystkich`,
      position: (name) => `Pozycja w: ${name}`,
      soundOn: 'Włącz dźwięk',
      unmute: (name) => `Włącz dźwięk: ${name}`,
      mute: (name) => `Wycisz: ${name}`,
      onlyProviders: 'Można pokazywać tylko wideo z YouTube i Vimeo.',
      dialogDescription:
        'Wklej link do wideo na YouTube albo Vimeo. Nic stamtąd się nie wczytuje, dopóki ktoś go nie odtworzy.',
      link: 'Link',
      add: 'Dodaj wideo',
      fileSource: 'plik wideo',
      dialogDescriptionWithFiles:
        'Wklej link do filmu na YouTube lub Vimeo albo prześlij własny plik MP4 lub WebM.',
      orFile: 'Albo prześlij plik wideo',
      chooseFile: 'Plik wideo',
      fileHint: (megabytes: number) =>
        `MP4 lub WebM, najwyżej ${megabytes} MB. Kadr z filmu staje się jego obrazem podglądu.`,
      upload: 'Prześlij film',
      uploading: (percent: number) => `Przesyłanie … ${percent} %`,
      uploadProgress: 'Postęp przesyłania',
      tooLarge: (megabytes: number) => `Film jest większy niż ${megabytes} MB.`,
      notPlayable:
        'Ta przeglądarka nie może odtworzyć pliku. Przyjmowane są tylko filmy MP4 i WebM.',
      cannotPlayHere: 'Tego filmu nie można tu odtworzyć.',
      dropHint: 'Upuść plik wideo, aby go przesłać',
    },
    link: {
      open: (name) => `Otwórz ${name} w nowej karcie`,
      openShort: 'Otwórz link',
      onlyWeb:
        'Można dodawać tylko adresy internetowe zaczynające się od http:// lub https://.',
      dialogDescription:
        'Wklej adres strony internetowej. Boardcraft raz odczytuje jej tytuł, opis i obraz podglądu; twoja przeglądarka nie wczytuje strony.',
      address: 'Adres',
      add: 'Dodaj link',
      editTitle: 'Edytuj link',
      reading: 'Odczytywanie strony …',
    },
    pdf: {
      title: 'Eksportuj jako PDF',
      paper: 'Papier',
      papers: {
        fit: 'Cała tablica na jednej stronie',
        a4: 'A4',
        a3: 'A3',
        letter: 'Letter',
      },
      orientation: 'Orientacja',
      landscape: 'Pozioma',
      portrait: 'Pionowa',
      split:
        'Tablica jest drukowana w swoim rozmiarze i dzielona na tyle stron, ile trzeba, najwyżej 64.',
      print: 'Otwórz okno drukowania',
      failed: 'Nie udało się utworzyć pliku PDF.',
    },
    picker: {
      emoji: 'Emoji',
      searchEmoji: 'Szukaj emoji',
      loadingEmoji: 'Wczytywanie emoji…',
      emojiFailed: 'Nie udało się wczytać emoji.',
      noEmoji: 'Nie znaleziono emoji',
      allEmoji: 'Wszystkie emoji',
      icons: 'Ikony',
      searchIcons: 'Szukaj ikon',
      loadingIcons: 'Wczytywanie ikon…',
      iconsFailed: 'Nie udało się wczytać ikon.',
      noIcon: 'Nie znaleziono ikony',
      allIcons: 'Wszystkie ikony',
      results: 'Wyniki',
      recent: 'Ostatnie',
      reactHint: 'Wybierz emoji, którym zareagujesz.',
      markHint: 'Wybierz emoji lub ikonę dla tematu.',
      emojiHint: 'Wybierz emoji, a potem kliknij tablicę.',
      iconHint: 'Wybierz ikonę, a potem kliknij tablicę.',
      place: (emoji) => `Kliknij tablicę, aby umieścić ${emoji}.`,
      placeQuoted: (icon) => `Kliknij tablicę, aby umieścić „${icon}”.`,
      kind: 'Rodzaj',
      category: 'Kategoria',
      allCategories: 'Wszystkie kategorie',
      opacity: 'Krycie',
      noFill: 'Bez wypełnienia',
      head: (end) => (end === 'start' ? 'Grot na początku' : 'Grot na końcu'),
      none: 'Brak',
      style: 'Styl',
      width: 'Grubość',
      form: 'Kształt',
      skinTone: 'Odcień skóry',
      skinTones: {
        0: 'Bez odcienia skóry',
        1: 'Jasny odcień skóry',
        2: 'Średnio jasny odcień skóry',
        3: 'Średni odcień skóry',
        4: 'Średnio ciemny odcień skóry',
        5: 'Ciemny odcień skóry',
      },
    },
    tableControls: {
      'add-column': 'Dodaj kolumnę',
      'add-row': 'Dodaj wiersz',
      'remove-column': 'Usuń tę kolumnę',
      'remove-row': 'Usuń ten wiersz',
    },
    mindmap: {
      addChild: 'Dodaj podtemat (Tab)',
      addBelow: 'Dodaj temat poniżej (Enter)',
    },
    minimap: {
      name: 'Minimapa',
      description: 'Podgląd całej tablicy. Naciśnięcie go przenosi tam widok.',
    },
    words: {
      content: 'Zawartość tablicy',
      empty: 'Na tej tablicy jeszcze nic nie ma.',
    },
    canvas: {
      description:
        'Tablica. Elementy tworzy się, przesuwa i zmienia ich rozmiar wskaźnikiem. Tab i Shift+Tab przechodzą od elementu do elementu w kolejności czytania, a Spacja dodaje element do zaznaczenia albo go z niego usuwa. Control lub Command z A zaznacza wszystko, co nie jest zablokowane. Strzałki przesuwają zaznaczenie, Enter edytuje jego tekst, Delete je usuwa, Control lub Command z Shift i L je blokuje albo odblokowuje, a Shift+F10 lub klawisz menu kontekstowego otwiera jego menu, które je duplikuje, porządkuje, wyrównuje i rozkłada. Gdy zaznaczonych jest kilka elementów, menu łączy je strzałkami w kolejności zaznaczenia, a Alt+Shift ze strzałką dodaje połączoną kopię obok jedynego zaznaczonego elementu. Dwukropek, po nim nazwa emoji i Enter umieszczają to emoji. Dalej następuje lista wszystkiego, co jest na tablicy.',
    },
    screen: {
      loading: 'Wczytywanie tablicy…',
      dismiss: 'Zamknij',
      imageFailed: 'Nie udało się utworzyć obrazu.',
      notFound: 'Nie znaleziono tablicy',
      notFoundExplained:
        'Ta tablica nie istnieje albo nie jesteś jej członkiem.',
    },
    toolbar: {
      twoRows: 'Dwa rzędy',
      twoColumns: 'Dwie kolumny',
      noRoomForOneRow:
        'Jeden rząd nie mieści się w oknie, więc pasek narzędzi zostaje w dwóch rzędach',
      noRoomForOneColumn:
        'Jedna kolumna nie mieści się w oknie, więc pasek narzędzi zostaje w dwóch kolumnach',
      tools: 'Narzędzia',
      move: 'Przesuń pasek narzędzi',
      moveHint:
        'Przeciągnij w dowolne miejsce, kliknij dwukrotnie, by przywrócić; strzałki dosuwają do krawędzi',
      more: 'Więcej narzędzi',
      customize: 'Dostosuj pasek narzędzi…',
      noteColour: 'Kolor karteczki',
      penColour: 'Kolor pióra',
      penWidth: 'Grubość pióra',
      stylusOnly: 'Rysuje tylko rysik',
    },
    zoom: {
      island: 'Historia i powiększenie',
      undo: 'Cofnij',
      redo: 'Ponów',
      out: 'Pomniejsz',
      in: 'Powiększ',
      reset: 'Wróć do 100 %',
      level: (percent) => `Powiększenie ${percent} %, wróć do 100 %`,
    },
    customizer: {
      title: 'Dostosuj pasek narzędzi',
      description:
        'Wybierz, które narzędzia są na pasku i w jakiej kolejności. Pozostałe zostają w menu „Więcej narzędzi” i zachowują swoje klawisze. Wybór jest zapisywany na twoim koncie.',
      buttons: 'Przyciski paska narzędzi',
      reset: 'Przywróć domyślne',
      saveFailed: 'Nie udało się zapisać paska narzędzi.',
      resetFailed: 'Nie udało się przywrócić paska narzędzi.',
      isReset: 'Pasek narzędzi jest znowu domyślny.',
      shown: (name) => `${name}: na pasku narzędzi.`,
      hidden: (name) => `${name}: w menu „Więcej narzędzi”.`,
      show: (name) => `Pokaż na pasku narzędzi: ${name}`,
      up: (name) => `Przesuń w górę: ${name}`,
      down: (name) => `Przesuń w dół: ${name}`,
    },
  },
  guest: {
    closed: 'Ta skrzynka jest zamknięta',
    closedHint:
      'Poproś osoby przy tablicy, aby ją znowu otworzyły, i zeskanuj nowy kod.',
    offline: 'Brak połączenia',
    offlineHint: 'Sprawdź połączenie telefonu i wczytaj stronę ponownie.',
    sendingAs: (name) =>
      name === '' ? 'Wysyłasz bez imienia.' : `Wysyłasz jako ${name}.`,
    change: 'Zmień',
    note: 'Twoja karteczka',
    placeholder: 'Napisz karteczkę…',
    sending: 'Wysyłanie…',
    send: 'Wyślij',
    sent: (count) =>
      count === 0
        ? ''
        : plural('pl', count, {
            one: 'Wysłano 1 karteczkę',
            few: 'Wysłano # karteczki',
            many: 'Wysłano # karteczek',
            other: 'Wysłano # karteczki',
          }),
    done: 'Gotowe',
    name: 'Twoje imię, widoczne na karteczkach (opcjonalne)',
    continue: 'Dalej',
    skip: 'Pomiń',
    problems: {
      failed: 'Nie udało się wysłać karteczki. Spróbuj jeszcze raz.',
      closed:
        'Ta skrzynka jest zamknięta. Twoja karteczka nie została wysłana.',
      tooFast: (seconds) =>
        `Nie tak szybko: poczekaj ${seconds} s i wyślij ponownie.`,
      inboxFull: 'Ta skrzynka nie przyjmuje już karteczek.',
      boardFull: 'Tablica jest pełna i nie przyjmuje już karteczek.',
      unreachable:
        'Brak połączenia. Twoja karteczka wciąż tu jest; wyślij ją ponownie.',
    },
  },
  timer: {
    units: {
      hours: (n) =>
        plural('pl', n, {
          one: '1 godzina',
          few: '# godziny',
          many: '# godzin',
          other: '# godziny',
        }),
      minutes: (n) =>
        plural('pl', n, {
          one: '1 minuta',
          few: '# minuty',
          many: '# minut',
          other: '# minuty',
        }),
      seconds: (n) =>
        plural('pl', n, {
          one: '1 sekunda',
          few: '# sekundy',
          many: '# sekund',
          other: '# sekundy',
        }),
    },
  },
  highlight: {
    menu: 'Pokaż wszystkim',
    sent: 'Pokazano wszystkim na tablicy',
    title: (name) => `${name} chce ci coś pokazać`,
    count: (count) =>
      plural('pl', count, {
        one: '1 element',
        few: '# elementy',
        many: '# elementów',
        other: '# elementu',
      }),
    jump: 'Przejdź tam',
    dismiss: 'Zamknij',
    you: 'Ty',
  },
  bring: {
    actions: (name) => `Działania dla: ${name}`,
    one: (name) => `Przyprowadź do mnie: ${name}`,
    everyone: 'Przyprowadź wszystkich do mnie',
    broughtOne: (name) => `Przyprowadzono do twojego widoku: ${name}.`,
    broughtMany: (count) =>
      plural('pl', count, {
        one: 'Przyprowadzono 1 osobę do twojego widoku.',
        few: 'Przyprowadzono # osoby do twojego widoku.',
        many: 'Przyprowadzono # osób do twojego widoku.',
        other: 'Przyprowadzono # osoby do twojego widoku.',
      }),
    title: (name) => `${name} przyprowadza cię do swojego widoku`,
    hint: 'Śledzisz ten widok, dopóki sam się nie ruszysz.',
    back: 'Wróć',
    ok: 'OK',
  },
  assistant: {
    today: 'Dzisiaj',
    yesterday: 'Wczoraj',
    button: 'Asystent AI',
    close: 'Zamknij asystenta',
    title: 'Asystent AI',
    clear: 'Nowa rozmowa',
    name: 'Asystent',
    you: 'Ty',
    log: 'Rozmowa z asystentem',
    write: 'Opisz, czego chcesz',
    placeholder: 'Opisz, czego chcesz na tablicy…',
    send: 'Wyślij',
    stop: 'Zatrzymaj',
    working: 'Pracuje…',
    stopped: 'Zatrzymano.',
    undoHint: 'Cofnięcie wycofuje całą prośbę.',
    setUp:
      'Asystent potrzebuje klucza API. Zapisz go dla tej tablicy w jej ustawieniach.',
    setUpAction: 'Otwórz ustawienia tablicy',
    gone: 'Asystent nie jest już dostępny na tej tablicy.',
    privacy: (provider) =>
      `Twoje prośby, załączone obrazy i zawartość tej tablicy wraz z czatem, komentarzami i imionami osób na niej są wysyłane do ${provider}, gdzie powstaje odpowiedź.`,
    privacyOwn: (address) =>
      `Twoje prośby, załączone obrazy i zawartość tej tablicy wraz z czatem, komentarzami i imionami osób na niej są wysyłane do serwera AI pod adresem ${address}.`,
    privacyKept:
      'Twoja rozmowa jest przechowywana dla ciebie przez 30 dni. Tylko ty ją widzisz; możesz ją usunąć w każdej chwili.',
    speak: 'Powiedz swoją prośbę',
    stopSpeaking: 'Zakończ nagrywanie',
    cancelSpeaking: 'Odrzuć nagranie',
    recording: (time) => `Nagrywanie ${time}`,
    transcribing: 'Zapisuję, co powiedziałeś…',
    nothingHeard:
      'Nic nie zostało zrozumiane. Spróbuj ponownie, bliżej mikrofonu.',
    noMicrophone:
      'Przeglądarka nie pozwala Boardcraft używać mikrofonu. Zezwól na to dla tej strony w ustawieniach przeglądarki.',
    sendRightAway: 'Wyślij od razu',
    privacyVoice:
      'To, co mówisz, trafia jako nagranie do dostawcy, który zapisuje je jako tekst. Nagranie nie jest nigdzie przechowywane na tym serwerze.',
    clearQuestion: 'Usunąć tę rozmowę na dobre?',
    clearYes: 'Usuń',
    confirmExpired:
      'To pytanie wygasło. Poproś ponownie, jeśli nadal chcesz usunąć.',
    showOnBoard: 'Pokaż na tablicy',
    buttonBack: 'Wróć do odpowiedzi asystenta',
    starters: {
      greeting: 'Cześć! Co robimy na tej tablicy?',
      greetingReadOnly:
        'Zapytaj o tę tablicę, na przykład „Streść karteczki”. Możesz tu tylko czytać, więc asystent niczego nie zmienia.',
      show: 'Pokaż propozycje',
      hide: 'Wróć do rozmowy',
      items: {
        abilities: {
          title: 'Co potrafisz?',
          line: 'Przegląd z przykładami',
          ask: 'Co potrafisz?',
        },
        retro: {
          title: 'Utwórz retrospektywę',
          line: 'Trzy kolumny z nagłówkami',
          ask: 'Utwórz retrospektywę z kolumnami „Poszło dobrze”, „Do poprawy” i „Działania”.',
        },
        brainstorm: {
          title: 'Zbierz pomysły',
          line: 'Karteczki na twój temat',
          ask: 'Zbierz dziesięć pomysłów jako karteczki na temat: ',
        },
        mindMap: {
          title: 'Utwórz mapę myśli',
          line: 'Tematy i gałęzie wokół jednego tematu',
          ask: 'Utwórz mapę myśli na temat: ',
        },
        tidy: {
          title: 'Uporządkuj tablicę',
          line: 'Zgrupuj to, co do siebie pasuje',
          ask: 'Uporządkuj tablicę i zgrupuj to, co do siebie pasuje.',
        },
        summaryNote: {
          title: 'Podsumuj na karteczce',
          line: 'Wyniki w kilku punktach',
          ask: 'Podsumuj zawartość tej tablicy w kilku punktach na karteczce obok.',
        },
        selectionSort: {
          title: 'Posortuj zaznaczenie',
          line: 'Zgrupuj zaznaczone karteczki według tematu',
          ask: 'Posortuj zaznaczone karteczki według tematu.',
        },
        selectionMindMap: {
          title: 'Mapa myśli z zaznaczenia',
          line: 'Zaznaczone karteczki jako tematy',
          ask: 'Utwórz mapę myśli z zaznaczonych karteczek.',
        },
      },
    },
    abilities: {
      title: 'Co potrafi asystent',
      intro: 'Stuknij przykład, aby wstawić go do pola i dopasować.',
      back: 'Wstecz',
      parts: {
        create: {
          title: 'Tworzenie',
          text: 'Karteczki, kształty, teksty, tabele, mapy myśli, ramki i całe szablony.',
          example: 'Utwórz retro z trzema kolumnami.',
        },
        format: {
          title: 'Zmiany i formatowanie',
          text: 'Kolory, rozmiary, tekst, warstwy, blokady i kopie elementów.',
          example: 'Pokoloruj na czerwono wszystkie karteczki o kosztach.',
        },
        tidy: {
          title: 'Porządkowanie',
          text: 'Ustawianie elementów w rzędach i siatkach albo sortowanie całej tablicy według tematu lub koloru.',
          example: 'Uporządkuj tablicę według kolorów.',
        },
        summarise: {
          title: 'Podsumowania',
          text: 'Wyniki, otwarte punkty, tematy, głosy i następne kroki, tutaj lub na tablicy.',
          example: 'Podsumuj wyniki na karteczce.',
        },
        questions: {
          title: 'Odpowiedzi na pytania',
          text: 'O wszystkim na tablicy, z linkami do elementów, o które chodzi.',
          example: 'Które pomysły dostały najwięcej kropek?',
        },
        draw: {
          title: 'Rysowanie',
          text: 'Rysunki kreską wykonane piórem: szkice, bazgroły i odręczne oznaczenia.',
          example: 'Narysuj lwa.',
        },
        workshop: {
          title: 'Prowadzenie warsztatów',
          text: 'Minutniki, głosowanie kropkami, pokoje grupowe i barometry nastroju.',
          example: 'Uruchom minutnik na pięć minut.',
        },
      },
    },
    suggestions: 'Propozycje',
    suggest: {
      summary: {
        label: 'Podsumuj wyniki',
        ask: 'Podsumuj wyniki tej tablicy.',
      },
      open: {
        label: 'Co jest jeszcze otwarte?',
        ask: 'Co na tej tablicy jest jeszcze otwarte?',
      },
      selection: {
        label: 'Podsumuj zaznaczenie',
        ask: 'Podsumuj zaznaczone elementy.',
      },
      themes: { label: 'Znajdź tematy', ask: 'Znajdź tematy na tej tablicy.' },
      votes: {
        label: 'Co mówią głosy?',
        ask: 'Co mówią głosy na tej tablicy?',
      },
      next_steps: {
        label: 'Wyprowadź kolejne kroki',
        ask: 'Wyprowadź kolejne kroki z tej tablicy.',
      },
      document: {
        label: 'Dokument z wynikami (PDF)',
        ask: 'Napisz dokument z wynikami tej tablicy.',
      },
    },
    results: {
      save: 'Zapisz jako PDF',
      withBoard: 'Z obrazem tablicy',
      boardHeading: 'Tablica',
      meta: (board: string, date: string) => `${board} · ${date}`,
      fallbackTitle: (board: string) => `Wyniki: ${board}`,
      failed: 'Nie udało się utworzyć pliku PDF. Spróbuj ponownie.',
    },
    follow: {
      next_steps: {
        label: 'Utwórz jako listę zadań',
        ask: 'Utwórz listę zadań z tych kolejnych kroków.',
      },
      themes: {
        label: 'Posortuj karteczki według tematu',
        ask: 'Posortuj karteczki według tych tematów.',
      },
      votes: {
        label: 'Oznacz zwycięzców',
        ask: 'Oznacz zwycięzców na tablicy.',
      },
    },
    copy: 'Kopiuj',
    copiedAnswer: 'Skopiowano odpowiedź',
    putOnBoard: 'Umieść na tablicy',
    putDone: 'Odpowiedź jest na tablicy.',
    putCut:
      'Odpowiedź jest na tablicy, skrócona do długości, jaką może mieć tekst.',
    grantRead: (name, where) =>
      `Czy asystent może przeczytać „${name}”? Jej zawartość zostanie wysłana do ${where}.`,
    grantWrite: (name, where) =>
      `Czy asystent może przeczytać „${name}” i dodać tam kopie? Jej zawartość zostanie wysłana do ${where}.`,
    grantAllow: 'Zezwól',
    grantNotNow: 'Nie teraz',
    grantDeclined: (name) => `„${name}” pozostała nietknięta.`,
    grantExpired: (name) => `Pytanie o „${name}” wygasło. Poproś ponownie.`,
    openBoard: (name) => `Otwórz tablicę „${name}”`,
    otherBoardNote: 'Cofnięcie tutaj nie usuwa kopii na innej tablicy.',
    privacyBoards:
      'Wysyłane są też nazwy twoich innych tablic, a ich zawartość dopiero wtedy, gdy na to zezwolisz dla danej tablicy.',
    privacyOk: 'Rozumiem',
    attach: 'Załącz obrazy',
    removePicture: (number) => `Usuń obraz ${number}`,
    pictureAlt: (number) => `Obraz ${number}`,
    tooManyPictures: 'Najwyżej cztery obrazy na prośbę.',
    pictureUnreadable: 'Nie można odczytać tego obrazu. Spróbuj PNG lub JPEG.',
    pictures: (count) =>
      plural('pl', count, {
        one: '# obraz',
        few: '# obrazy',
        many: '# obrazów',
        other: '# obrazu',
      }),
    steps: {
      timerStarted: (time) =>
        time === '' ? 'Uruchomiono minutnik' : `Uruchomiono minutnik: ${time}`,
      timerPaused: 'Wstrzymano minutnik',
      timerResumed: 'Wznowiono minutnik',
      timerLonger: 'Minutnik: minuta więcej',
      timerStopped: 'Zatrzymano minutnik',
      timerReset: 'Wyzerowano minutnik',
      breakoutAssigned: 'Przypisano osobę do pokoju',
      breakoutStarted: (minutes) =>
        minutes === 0
          ? 'Rozpoczęto pracę w pokojach'
          : `Rozpoczęto pracę w pokojach: ${minutes} min`,
      breakoutEnded: 'Zakończono pracę w pokojach, wszyscy wrócili',
      inboxOpened: 'Otwarto skrzynkę',
      inboxClosed: 'Zamknięto skrzynkę',
      wheelSpun: 'Zakręcono kołem fortuny',
      wheelReset: 'Zaczęto koło fortuny od nowa',
      highlighted: (count) =>
        plural('pl', count, {
          one: 'Wyróżniono # element dla wszystkich',
          few: 'Wyróżniono # elementy dla wszystkich',
          many: 'Wyróżniono # elementów dla wszystkich',
          other: 'Wyróżniono # elementu dla wszystkich',
        }),
      chatSent: 'Wysłano wiadomość na czacie',
      commented: 'Dodano komentarz',
      breakoutShuffled: (count) =>
        plural('pl', count, {
          one: 'Rozdzielono # osobę do pokojów',
          few: 'Rozdzielono # osoby do pokojów',
          many: 'Rozdzielono # osób do pokojów',
          other: 'Rozdzielono # osoby do pokojów',
        }),
      dotsPlaced: (count) =>
        plural('pl', count, {
          one: 'Postawiono # kropkę',
          few: 'Postawiono # kropki',
          many: 'Postawiono # kropek',
          other: 'Postawiono # kropki',
        }),
      peopleBrought: (count) =>
        plural('pl', count, {
          one: 'Sprowadzono do ciebie # osobę',
          few: 'Sprowadzono do ciebie # osoby',
          many: 'Sprowadzono do ciebie # osób',
          other: 'Sprowadzono do ciebie # osoby',
        }),
      broughtToFront: (count) =>
        plural('pl', count, {
          one: 'Przeniesiono # element na wierzch',
          few: 'Przeniesiono # elementy na wierzch',
          many: 'Przeniesiono # elementów na wierzch',
          other: 'Przeniesiono # elementu na wierzch',
        }),
      copiedHere: (count) =>
        plural('pl', count, {
          one: 'Skopiowano tutaj 1 element z innej tablicy',
          few: 'Skopiowano tutaj # elementy z innej tablicy',
          many: 'Skopiowano tutaj # elementów z innej tablicy',
          other: 'Skopiowano tutaj # elementu z innej tablicy',
        }),
      copiedThere: (count) =>
        plural('pl', count, {
          one: 'Skopiowano 1 element na inną tablicę',
          few: 'Skopiowano # elementy na inną tablicę',
          many: 'Skopiowano # elementów na inną tablicę',
          other: 'Skopiowano # elementu na inną tablicę',
        }),
      boardCreated: 'Utworzono tablicę',
      sentToBack: (count) =>
        plural('pl', count, {
          one: 'Przeniesiono # element na spód',
          few: 'Przeniesiono # elementy na spód',
          many: 'Przeniesiono # elementów na spód',
          other: 'Przeniesiono # elementu na spód',
        }),
      copied: (count) =>
        plural('pl', count, {
          one: 'Skopiowano # element',
          few: 'Skopiowano # elementy',
          many: 'Skopiowano # elementów',
          other: 'Skopiowano # elementu',
        }),
      mindMap: (count) =>
        plural('pl', count, {
          one: 'Utworzono mapę myśli z # tematem',
          few: 'Utworzono mapę myśli z # tematami',
          many: 'Utworzono mapę myśli z # tematami',
          other: 'Utworzono mapę myśli z # tematu',
        }),
      topics: (count) =>
        plural('pl', count, {
          one: 'Dodano # temat',
          few: 'Dodano # tematy',
          many: 'Dodano # tematów',
          other: 'Dodano # tematu',
        }),
      sorted: (count) =>
        plural('pl', count, {
          one: 'Posortowano # karteczkę do tabeli',
          few: 'Posortowano # karteczki do tabeli',
          many: 'Posortowano # karteczek do tabeli',
          other: 'Posortowano # karteczki do tabeli',
        }),
      table: 'Utworzono tabelę',
      tableChanged: 'Zmieniono tabelę',
      timeline: 'Utworzono oś czasu',
      timelineChanged: 'Zmieniono oś czasu',
      onTimeline: (count) =>
        plural('pl', count, {
          one: 'Umieszczono # karteczkę na osi czasu',
          few: 'Umieszczono # karteczki na osi czasu',
          many: 'Umieszczono # karteczek na osi czasu',
          other: 'Umieszczono # karteczki na osi czasu',
        }),
      sortedIntoMatrix: (count) =>
        plural('pl', count, {
          one: 'Posortowano # karteczkę do macierzy',
          few: 'Posortowano # karteczki do macierzy',
          many: 'Posortowano # karteczek do macierzy',
          other: 'Posortowano # karteczki do macierzy',
        }),
      drawingMoved: 'Przeniesiono rysunek',
      looked: 'Obejrzano tablicę',
      drawingLabelled: (count) =>
        plural('pl', count, {
          one: 'Dodano # podpis do rysunku',
          few: 'Dodano # podpisy do rysunku',
          many: 'Dodano # podpisów do rysunku',
          other: 'Dodano # podpisu do rysunku',
        }),
      drew: (count) =>
        plural('pl', count, {
          one: 'Narysowano # kreskę piórem',
          few: 'Narysowano # kreski piórem',
          many: 'Narysowano # kresek piórem',
          other: 'Narysowano # kreski piórem',
        }),
      todo: 'Zmieniono listę zadań',
      locked: (count) =>
        plural('pl', count, {
          one: 'Zablokowano # element',
          few: 'Zablokowano # elementy',
          many: 'Zablokowano # elementów',
          other: 'Zablokowano # elementu',
        }),
      unlocked: (count) =>
        plural('pl', count, {
          one: 'Odblokowano # element',
          few: 'Odblokowano # elementy',
          many: 'Odblokowano # elementów',
          other: 'Odblokowano # elementu',
        }),
      read: 'Przejrzano tablicę',
      search: 'Przeszukano tablicę',
      created: (count) =>
        plural('pl', count, {
          one: 'Utworzono # element',
          few: 'Utworzono # elementy',
          many: 'Utworzono # elementów',
          other: 'Utworzono # elementu',
        }),
      changed: (count) =>
        plural('pl', count, {
          one: 'Zmieniono # element',
          few: 'Zmieniono # elementy',
          many: 'Zmieniono # elementów',
          other: 'Zmieniono # elementu',
        }),
      deleted: (count) =>
        plural('pl', count, {
          one: 'Usunięto # element',
          few: 'Usunięto # elementy',
          many: 'Usunięto # elementów',
          other: 'Usunięto # elementu',
        }),
      grouped: (count) =>
        plural('pl', count, {
          one: 'Zgrupowano # element',
          few: 'Zgrupowano # elementy',
          many: 'Zgrupowano # elementów',
          other: 'Zgrupowano # elementu',
        }),
      ungrouped: 'Rozgrupowano elementy',
      arranged: (count) =>
        plural('pl', count, {
          one: 'Ułożono # element',
          few: 'Ułożono # elementy',
          many: 'Ułożono # elementów',
          other: 'Ułożono # elementu',
        }),
      tidied: (count) =>
        plural('pl', count, {
          one: 'Uporządkowano # element',
          few: 'Uporządkowano # elementy',
          many: 'Uporządkowano # elementów',
          other: 'Uporządkowano # elementu',
        }),
      other: 'Praca na tablicy',
      failed: 'Jeden krok się nie udał',
    },
    confirm: (count) =>
      plural('pl', count, {
        one: 'Asystent chce usunąć # element. Usunąć?',
        few: 'Asystent chce usunąć # elementy. Usunąć?',
        many: 'Asystent chce usunąć # elementów. Usunąć?',
        other: 'Asystent chce usunąć # elementu. Usunąć?',
      }),
    confirmDelete: 'Usuń',
    confirmKeep: 'Zostaw',
    question: {
      recommended: 'Polecane',
      own: 'Twoja własna odpowiedź',
      send: 'Wyślij',
      choose: 'Wyślij wybór',
      answered: (answer) => `Twoja odpowiedź: ${answer}`,
      skipped: 'Pominięte: padło inne pytanie.',
    },
    deleted: (count) =>
      plural('pl', count, {
        one: 'Usunięto # element.',
        few: 'Usunięto # elementy.',
        many: 'Usunięto # elementów.',
        other: 'Usunięto # elementu.',
      }),
    kept: 'Niczego nie usunięto.',
    key: {
      provider: 'Dostawca',
      providers: {
        anthropic: 'Anthropic (Claude)',
        gemini: 'Google Gemini',
        openai: 'OpenAI',
        mistral: 'Mistral',
        openrouter: 'OpenRouter',
        custom: 'Własny serwer (zgodny z OpenAI)',
      },
      address: 'Adres serwera',
      addressHint:
        'Tam, gdzie serwer udostępnia API OpenAI, na przykład Ollama. Zawartość tablic zostaje wtedy w twoich własnych systemach.',
      key: 'Klucz API',
      keyHint:
        'Zapisywany w postaci zaszyfrowanej i nigdy więcej niepokazywany. Prośby są rozliczane na ten klucz.',
      keyOptional: 'Tylko jeśli twój serwer go wymaga.',
      model: 'Model',
      noModels: 'Serwer nie podaje żadnych modeli. Wpisz nazwę modelu.',
      check: 'Sprawdź klucz',
      store: 'Zapisz klucz',
      replace: 'Zastąp klucz',
      remove: 'Usuń klucz',
      stored: (provider, lastFour) =>
        lastFour === ''
          ? `Zapisano klucz dla ${provider}.`
          : `Zapisano klucz dla ${provider}. Kończy się na ${lastFour}.`,
      noEncryption:
        'Ten serwer nie może jeszcze zapisywać kluczy API. Jego administrator musi najpierw ustawić BOARDCRAFT_ENCRYPTION_KEY.',
    },
    settings: {
      title: 'Asystent AI',
      explained:
        'Osoby na tej tablicy opisują, czego chcą, a asystent czyta i zmienia tablicę za nie. Nigdy nie ma większych uprawnień niż osoba, która prosi.',
      enabled: 'Asystent na tej tablicy',
      on: 'Asystent jest włączony na tej tablicy.',
      off: 'Asystent jest wyłączony na tej tablicy.',
      usesServerKey:
        'Ta tablica korzysta z klucza API serwera. Z własnym kluczem tablica ma własne limity.',
      noKey:
        'Nie zapisano jeszcze klucza API, więc z asystenta nie można korzystać.',
      ownKey: 'Ta tablica korzysta z własnego klucza API.',
      boardKeysOff:
        'Administrator tego serwera nie pozwala tablicom zapisywać własnych kluczy.',
      personLimit: 'Prośby na osobę dziennie',
      boardLimit: 'Prośby na tej tablicy dziennie',
      limitHint:
        'Oba limity chronią koszty twojego klucza. Przy 0 nikt nie może pytać.',
      usedToday: (count) =>
        plural('pl', count, {
          one: '# prośba dzisiaj na tej tablicy.',
          few: '# prośby dzisiaj na tej tablicy.',
          many: '# próśb dzisiaj na tej tablicy.',
          other: '# prośby dzisiaj na tej tablicy.',
        }),
    },
    admin: {
      title: 'Asystent AI na tablicach',
      description:
        'Panel na każdej tablicy, w którym ludzie opisują, czego chcą. Potrzebuje klucza API dostawcy AI: jednego dla całego serwera albo po jednym na tablicę.',
      enabled: 'Udostępnij asystenta',
      enabledHint: 'Po wyłączeniu żadna tablica nie pokazuje asystenta.',
      boardKeys: 'Tablice mogą zapisywać własny klucz',
      boardKeysHint:
        'Właściciele zapisują klucz w ustawieniach tablicy i sami płacą za jego prośby.',
      forAllBoards: 'Używaj klucza serwera na wszystkich tablicach',
      forAllBoardsHint:
        'Tablice bez własnego klucza korzystają z klucza poniżej. Po wyłączeniu asystenta mają tylko tablice z własnym kluczem.',
      speech: 'Usługa mowy',
      speechHint:
        'Zapisuje prośby mówione jako tekst na tablicach, których dostawca nie przyjmuje mowy, na przykład Claude. Tablice z Gemini, OpenAI lub Mistral używają do tego własnego klucza.',
      speechModelHint:
        'Model, który zapisuje mowę jako tekst, na przykład gpt-4o-mini-transcribe, voxtral-mini-latest, whisper-1 albo model Gemini.',
      speechStore: 'Zapisz usługę mowy',
      speechRemove: 'Usuń usługę mowy',
      speechStored: (provider, model) =>
        `Mowę zapisuje ${provider} modelem ${model}.`,
      serverKey: 'Klucz serwera',
      keepConversations: 'Przechowuj rozmowy z asystentem',
      keepConversationsHint:
        'Przechowywane w postaci zaszyfrowanej przez 30 dni, widoczne tylko dla danej osoby. Po wyłączeniu rozmowa kończy się wraz z kartą przeglądarki.',
      keepConversationsOff: 'Wyłączenie usuwa wszystkie przechowywane rozmowy.',
      keepConversationsOffYes: 'Wyłącz i usuń',
      readsImages: 'Model czyta obrazy',
      readsImagesHint:
        'Dla własnego serwera: można załączać obrazy, a asystent ogląda obrazy na tablicy. Włącz tylko wtedy, gdy model potrafi widzieć.',
      dailyLimit: 'Prośby na osobę dziennie',
      dailyLimitHint:
        'Z kluczem serwera, liczone łącznie na wszystkich tablicach.',
      month: (requests, input, output) =>
        `W tym miesiącu z kluczem serwera: prośby: ${requests}, tokeny odczytane: ${input}, tokeny zapisane: ${output}.`,
    },
  },
  chat: {
    button: 'Czat',
    close: 'Zamknij czat',
    title: 'Czat',
    none: 'Brak wiadomości. Przywitaj się!',
    you: 'Ty',
    write: 'Napisz wiadomość',
    placeholder: 'Napisz wiadomość…',
    send: 'Wyślij',
    hint: 'Enter wysyła, Shift+Enter tworzy nową linię.',
    delete: 'Usuń wiadomość',
    deleteBy: (name) => `Usuń wiadomość od ${name}`,
    newMessages: 'Nowe wiadomości',
    older: 'Wczytywanie starszych wiadomości…',
    log: 'Wiadomości czatu',
    unread: (count) =>
      plural('pl', count, {
        one: 'Czat, # nowa wiadomość',
        few: 'Czat, # nowe wiadomości',
        many: 'Czat, # nowych wiadomości',
        other: 'Czat, # nowej wiadomości',
      }),
    arrived: (name) => `Nowa wiadomość na czacie od ${name}`,
    offline: 'Czat zadziała znowu, gdy wróci połączenie.',
    failed: 'Nie udało się wysłać wiadomości.',
    refusals: {
      chat_too_fast: 'Piszesz szybko. Poczekaj chwilę i wyślij ponownie.',
      forbidden: 'Wiadomość może usunąć tylko jej autor i właściciel tablicy.',
      invalid_chat: 'Wiadomość ma od 1 do 1000 znaków.',
    },
  },
  live: {
    button: 'Wyślij reakcję',
    row: 'Reakcje dla wszystkich na tablicy',
    you: 'Ty',
    names: [
      'Kciuk w górę',
      'Serce',
      'Brawa',
      'Śmiech',
      'Zaskoczenie',
      'Świętuj',
    ],
  },
  boardView: {
    showEverything: 'Pokaż wszystko',
  },
  miroImport: {
    button: 'Importuj z Miro',
    title: 'Importuj tablicę z Miro',
    intro:
      'Wklej link do tablicy Miro. Boardcraft zrobi z niej nową tablicę dla ciebie; tablica w Miro zostanie bez zmian.',
    link: 'Link do tablicy Miro',
    linkPlaceholder: 'https://miro.com/app/board/…',
    access: 'Dostęp do Miro',
    connect: 'Połącz z Miro',
    connectHint:
      'Miro zapyta cię, czy Boardcraft może czytać twoje tablice. Dostęp służy tylko do tego importu.',
    connected: 'Miro jest połączone.',
    connectFailed:
      'Połączenie z Miro się nie udało. Spróbuj ponownie albo użyj tokenu.',
    connectUnavailable:
      'Połączenie z Miro nie jest skonfigurowane w tej instancji. Użyj tokenu.',
    orToken: 'Użyj zamiast tego tokenu Miro',
    token: 'Token dostępu Miro',
    tokenHint:
      'W Miro otwórz ustawienia profilu, a potem „Your apps”. Utwórz aplikację z uprawnieniem boards:read, zainstaluj ją w swoim zespole i skopiuj jej token dostępu. Służy tylko do tego importu i nie jest zapisywany.',
    start: 'Importuj',
    reading: (done, total) =>
      total > 0
        ? `Czytanie tablicy… ${done} z ${total} elementów`
        : 'Czytanie tablicy…',
    pictures: (done, total) => `Kopiowanie obrazów… ${done} z ${total}`,
    saving: 'Tworzenie tablicy…',
    background:
      'Możesz zamknąć to okno. Nowa tablica pojawi się w twoim przeglądzie, gdy będzie gotowa.',
    done: (name, count) =>
      plural('pl', count, {
        one: `„${name}” zaimportowano z # elementem.`,
        few: `„${name}” zaimportowano z # elementami.`,
        many: `„${name}” zaimportowano z # elementami.`,
        other: `„${name}” zaimportowano z # elementu.`,
      }),
    skipped: 'Pominięte:',
    kinds: {
      document: 'dokumenty',
      embed: 'osadzone treści',
      image: 'obrazy, których nie udało się skopiować',
      connector: 'strzałki bez obu końców',
      preview: 'podglądy linków',
      mindmap_node: 'tematy map myśli',
      doc_format: 'dokumenty Docs',
      data_table_format: 'tabele',
      invalid: 'elementy niezgodne z zasadami',
      other: 'inne elementy',
    },
    frames: 'Ramki stały się prostokątami z tytułem nad nimi.',
    open: 'Otwórz tablicę',
    again: 'Importuj kolejną tablicę',
    errors: {
      miro_link_invalid: 'To nie jest link do tablicy Miro.',
      miro_not_connected: 'Najpierw połącz Miro albo wklej token Miro.',
      miro_access_denied:
        'Miro nie przyjęło dostępu. Sprawdź token albo połącz Miro ponownie.',
      miro_board_not_found:
        'Miro nie pozwoliło na dostęp do tej tablicy. Sprawdź link i czy możesz otworzyć tablicę w Miro.',
      miro_unavailable: 'Nie można połączyć się z Miro. Spróbuj później.',
      miro_board_too_large:
        'Tablica Miro ma ponad 5000 elementów, więcej niż zmieści tablica tutaj.',
      miro_import_running: 'Import z Miro już trwa. Poczekaj, aż się skończy.',
      miro_import_disabled: 'Import z Miro jest wyłączony w tej instancji.',
      miro_import_failed:
        'Import się nie udał. Nic nie zostało utworzone. Spróbuj ponownie.',
      images_unavailable: 'Ta instancja nie ma miejsca na obrazy.',
    },
    admin: {
      title: 'Import z Miro',
      description:
        'Każdy może zamienić swoje tablice Miro w tablice Boardcraft.',
      allow: 'Zezwalaj na import z Miro',
      hint: 'Wkleja się token Miro albo łączy Miro jednym kliknięciem, gdy skonfigurowano aplikację Miro.',
      oauthOn: 'Aplikacja Miro jest skonfigurowana: można połączyć Miro.',
      oauthOff:
        'Nie skonfigurowano aplikacji Miro. Ustaw BOARDCRAFT_MIRO_CLIENT_ID i BOARDCRAFT_MIRO_CLIENT_SECRET, aby można było połączyć Miro.',
    },
    log: (on) => (on ? 'Import z Miro włączony' : 'Import z Miro wyłączony'),
  },
  textFormat: {
    title: 'Formatowanie tekstu',
    style: 'Styl',
    bold: 'Pogrubienie',
    italic: 'Kursywa',
    underline: 'Podkreślenie',
    strike: 'Przekreślenie',
    align: 'Wyrównanie w poziomie',
    left: 'Do lewej',
    center: 'Wyśrodkuj',
    right: 'Do prawej',
    valign: 'Wyrównanie w pionie',
    top: 'Do góry',
    middle: 'Pośrodku',
    bottom: 'Do dołu',
    font: 'Czcionka',
    fonts: {
      sans: 'Bezszeryfowa',
      serif: 'Szeryfowa',
      mono: 'O stałej szerokości',
      hand: 'Odręczna',
    },
    size: 'Rozmiar',
    sizes: {
      s: 'Mały',
      m: 'Średni',
      l: 'Duży',
      xl: 'Bardzo duży',
    },
  },
  floatingPanel: {
    move: 'Przesuń panel',
    resize: 'Zmień rozmiar panelu',
    reset: 'Wróć do krawędzi',
  },
}
