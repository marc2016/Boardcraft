import type { Messages } from './en'
import { plural } from './plural'

/*
 * Español, tuteando.
 * Términos: board → tablero, sticky note → nota adhesiva, element → elemento,
 * folder → carpeta, template → plantilla, member → miembro, guest → invitado,
 * toolbar → barra de herramientas, owner/editor/viewer → propietario/editor/lector,
 * passkey → llave de acceso, sign in → iniciar sesión.
 */
export const messages: Messages = {
  nav: {
    allBoards: 'Todos los tableros',
    recent: 'Recientes',
    shared: 'Compartidos conmigo',
    trash: 'Papelera',
    templates: 'Plantillas',
    settings: 'Ajustes',
    admin: 'Administración',
  },
  shell: {
    accountMenu: (name) => `${name}, cuenta`,
    signOut: 'Cerrar sesión',
    mainNavigation: 'Navegación principal',
    navigation: 'Navegación',
    openNavigation: 'Abrir la navegación',
    closeNavigation: 'Cerrar la navegación',
  },
  versions: {
    webApp: 'Aplicación web',
    server: 'Servidor',
    differ: 'las versiones no coinciden',
    version: 'Versión',
  },
  common: {
    save: 'Guardar',
    saved: 'Guardado',
    yes: 'Sí',
    no: 'No',
    cancel: 'Cancelar',
    close: 'Cerrar',
    remove: 'Quitar',
    loading: 'Cargando…',
    tryAgain: 'Reintentar',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'No se pudo copiar. Selecciona el enlace y cópialo.',
  },
  auth: {
    signIn: 'Iniciar sesión',
    register: 'Registrarse',
    email: 'Correo electrónico',
    password: 'Contraseña',
    name: 'Nombre',
    nameHint: 'Lo ven las personas con las que trabajas.',
    passwordHint: 'Al menos 10 caracteres.',
    accountDeleted: 'Tu cuenta se ha eliminado.',
    confirmationSentAgain:
      'Si esta dirección está pendiente de confirmar, te hemos enviado un enlace nuevo.',
    sendLinkAgain: 'Enviar el enlace de nuevo',
    forgotPasswordLink: '¿Has olvidado la contraseña?',
    or: 'o',
    signInWithPasskey: 'Iniciar sesión con una llave de acceso',
    signInWith: (provider) => `Iniciar sesión con ${provider}`,
    noAccountYet: '¿Aún no tienes cuenta?',
    haveAccount: '¿Ya tienes cuenta?',
    backToSignIn: 'Volver a iniciar sesión',
    confirmYourEmail: 'Confirma tu correo electrónico',
    linkSentTo: [
      'Hemos enviado un enlace a ',
      '. Ábrelo para terminar el registro.',
    ],
    passkeyCancelled:
      'No se ha creado ninguna cuenta. Inténtalo de nuevo o usa una contraseña.',
    createAccount: 'Crear cuenta',
    createAccountWithPasskey: 'Crear cuenta con una llave de acceso',
    usePasskeyInstead: 'Usar una llave de acceso',
    usePasswordInstead: 'Usar una contraseña',
    passkeyExplained:
      'Inicias sesión con tu huella, tu cara o el PIN de tu dispositivo. Sin contraseña.',
    forgotPassword: 'Contraseña olvidada',
    noEmailDelivery:
      'Esta instancia no envía correos. Pide a un administrador de esta instancia un enlace para elegir una contraseña nueva.',
    resetLinkSent:
      'Si existe una cuenta con esta dirección, te hemos enviado un enlace para elegir una contraseña nueva. Es válido durante una hora.',
    forgotPasswordExplained:
      'Escribe el correo electrónico de tu cuenta. Te enviamos un enlace para elegir una contraseña nueva.',
    sendLink: 'Enviar enlace',
    setNewPassword: 'Elegir una contraseña nueva',
    askForNewLink: 'Pedir un enlace nuevo',
    passwordChanged:
      'Tu contraseña se ha cambiado. Inicia sesión con la nueva.',
    newPassword: 'Contraseña nueva',
    setPassword: 'Guardar contraseña',
    confirmation: 'Confirmación del correo electrónico',
    confirming: 'Confirmando…',
    confirmed: 'Tu correo electrónico está confirmado.',
    goToBoardcraft: 'Ir a Boardcraft',
    signInFaster: 'Inicia sesión más rápido la próxima vez',
    signInFasterExplained:
      'Con una llave de acceso inicias sesión con tu huella, tu cara o el PIN de tu dispositivo en lugar de la contraseña. También puedes hacerlo más tarde en los ajustes.',
    setUpPasskey: 'Configurar una llave de acceso',
    notNow: 'Ahora no',
    chooseFirstPassword: 'Elige tu contraseña',
  },
  passkeyName: {
    iPhone: 'iPhone o iPad',
    android: 'dispositivo Android',
    windows: 'PC con Windows',
    linux: 'PC con Linux',
    on: (system) => `Llave de acceso en ${system}`,
    passkey: 'Llave de acceso',
  },
  notFound: {
    title: 'Página no encontrada',
    text: 'Todavía no hay nada en esta dirección.',
    back: 'Volver a todos los tableros',
  },
  update: {
    available: 'Hay una nueva versión de Boardcraft.',
    availableOffline:
      'Hay una nueva versión de Boardcraft. Tus cambios aún no se han guardado; la página se recargará cuando vuelva la conexión.',
    reload: {
      idle: 'Recargar ahora',
      saving: 'Guardando…',
      offline: 'Esperando la conexión…',
    },
    close: 'Cerrar el aviso de actualización',
  },
  errors: {
    unreachable:
      'No se puede conectar con el servidor. Inténtalo en un momento.',
    serverNotReachable: 'No se puede conectar con el servidor',
    fallback: 'Algo ha salido mal. Inténtalo de nuevo.',
    tooManyAttempts: (minutes) =>
      plural('es', minutes, {
        one: 'Demasiados intentos. Inténtalo de nuevo en # minuto.',
        other: 'Demasiados intentos. Inténtalo de nuevo en # minutos.',
      }),
    invalidLinkLong:
      'Este enlace ya no es válido. Un enlace funciona una vez y durante un tiempo limitado.',
    codes: {
      invalid_credentials:
        'El correo electrónico o la contraseña no son correctos.',
      email_in_use: 'Ya existe una cuenta con este correo electrónico.',
      invalid_email: 'Escribe un correo electrónico válido.',
      disposable_email:
        'No se pueden usar direcciones de servicios de correo desechable. Escribe un correo electrónico habitual.',
      invalid_email_domain:
        'Escribe un dominio por línea, como example.com, y 1000 como máximo.',
      password_too_short: 'La contraseña necesita al menos 10 caracteres.',
      registration_closed: 'El registro está cerrado en esta instancia.',
      email_unconfirmed:
        'Confirma primero tu correo electrónico: abre el enlace que te hemos enviado.',
      invalid_link: 'Este enlace ya no es válido.',
      wrong_password: 'La contraseña actual no es correcta.',
      last_sign_in_method:
        'Es la única forma de iniciar sesión en tu cuenta. Añade otra primero.',
      oidc_unavailable:
        'El servicio de inicio de sesión no está disponible en este momento.',
      oidc_failed:
        'No se pudo iniciar sesión a través del proveedor. Inténtalo de nuevo.',
      oidc_no_email:
        'El proveedor no ha indicado un correo electrónico, y Boardcraft lo necesita.',
      oidc_account_exists:
        'Ya existe una cuenta con este correo electrónico. Inicia sesión en ella y conecta el proveedor en los ajustes.',
      no_such_account:
        'No hay ninguna cuenta con este correo electrónico. Envía un enlace de invitación.',
      already_member: 'Esta persona ya es miembro del tablero.',
      invitation_invalid: 'Este enlace de invitación ya no es válido.',
      forbidden: 'Tu rol no lo permite.',
      account_disabled:
        'Esta cuenta está desactivada. Pregunta a un administrador de esta instancia.',
      own_account: 'No se puede hacer esto con tu propia cuenta.',
      confirmation_mismatch:
        'Escribe el correo electrónico de tu cuenta para confirmar.',
      last_administrator:
        'Eres el último administrador. Haz administrador a otra persona primero.',
      last_owner:
        'Un tablero necesita un propietario. Primero haz propietario a otra persona.',
      no_such_member: 'Esta persona ya no es miembro del tablero.',
      invalid_description: 'Una descripción tiene como máximo 500 caracteres.',
      template_exists:
        'Este tablero ya es una plantilla. Actualiza la plantilla.',
      source_gone:
        'El tablero de origen de esta plantilla ya no existe o ya no es tuyo.',
      own_template: 'No puedes valorar tu propia plantilla.',
      template_gone: 'Esta plantilla ya no existe.',
      oidc_connected_elsewhere:
        'Esta cuenta del proveedor ya está conectada a otra cuenta de Boardcraft.',
      image_too_large: 'La imagen ocupa más de 10 MB.',
      unsupported_image:
        'Solo se pueden poner en un tablero imágenes PNG, JPEG, GIF, WebP y SVG.',
      images_unavailable:
        'Esta instancia no tiene almacenamiento para imágenes.',
      image_not_stored: 'No se pudo guardar la imagen. Inténtalo más tarde.',
      not_a_video: 'Solo se pueden mostrar vídeos de YouTube y Vimeo.',
      video_unavailable: 'Este vídeo no es público.',
      videos_off: 'Los vídeos están desactivados en esta instancia.',
      not_a_link:
        'Solo se pueden añadir direcciones web que empiecen por http:// o https://.',
      video_too_large:
        'El vídeo es más grande de lo que permite esta instancia.',
      unsupported_video:
        'Solo se pueden poner vídeos MP4 y WebM en un tablero.',
      video_uploads_off: 'Esta instancia no acepta archivos de vídeo.',
      video_not_stored: 'No se pudo guardar el vídeo. Inténtalo más tarde.',
      video_not_received: 'El vídeo no llegó completo. Inténtalo de nuevo.',
      invalid_board_file:
        'El archivo no es un archivo de tablero de Boardcraft válido.',
      board_file_too_large: 'El archivo es demasiado grande para importarlo.',
      board_file_too_new:
        'El archivo viene de una versión más reciente de Boardcraft. Actualiza esta instancia para importarlo.',
      board_file_not_read:
        'No se pudo leer el archivo. Inténtalo de nuevo más tarde.',
      miro_backup_file:
        'Miro cifra sus archivos de copia de seguridad (.rtb), así que no se pueden importar. Importa el tablero con su enlace mediante «Importar desde Miro».',
      board_file_video_too_large:
        'Un vídeo del archivo es más grande de lo que permite esta instancia.',
      invalid_video_limit:
        'El archivo de vídeo más grande debe estar entre 0 y 2000 MB.',
      too_many_videos: 'Se pueden pegar como máximo 20 vídeos a la vez.',
      invalid_language: 'Este idioma no está disponible.',
      guest_link_invalid: 'Este enlace de invitado ya no es válido.',
      too_many_joins:
        'Se han unido demasiados invitados desde aquí. Espera un momento e inténtalo de nuevo.',
      invalid_guest_name: 'Escribe un nombre de 1 a 40 caracteres.',
      guest_links_off:
        'Los enlaces de invitado están desactivados en esta instancia.',
      guest_not_joined: 'Únete primero al tablero con un nombre.',
      no_encryption_key:
        'Este servidor todavía no puede guardar claves de API. Su administrador tiene que definir antes BOARDCRAFT_ENCRYPTION_KEY.',
      invalid_provider: 'Elige un proveedor.',
      invalid_key: 'Escribe la clave de API.',
      invalid_address:
        'Escribe la dirección de la API de OpenAI del servidor, por ejemplo http://ollama:11434/v1.',
      invalid_model: 'Elige un modelo.',
      invalid_limit: 'Un límite es un número de 0 a 100 000.',
      board_keys_off:
        'En este servidor los tableros no pueden guardar claves propias.',
      key_refused:
        'El proveedor rechaza la clave de API. Revisa la clave en los ajustes.',
      model_refused:
        'El proveedor no ofrece el modelo elegido para esta clave. Elige otro modelo en los ajustes.',
      provider_busy:
        'El proveedor de IA está saturado o no responde. Inténtalo de nuevo en un momento.',
      limit_reached: 'Has gastado tus peticiones al asistente por hoy.',
      board_limit_reached:
        'Este tablero ha gastado sus peticiones al asistente por hoy.',
      too_long:
        'El tablero y la conversación son demasiado largos para el modelo. Empieza una conversación nueva o selecciona menos elementos.',
      declined: 'El modelo ha rechazado esta petición.',
      timeout:
        'La petición ha tardado demasiado y se ha detenido. Lo hecho hasta entonces se queda.',
      failed:
        'El asistente no ha podido terminar la petición. Inténtalo de nuevo.',
      no_key:
        'No hay ninguna clave de API guardada para el asistente de este tablero.',
      bad_audio:
        'No se pudo usar la grabación. Graba de nuevo, dos minutos como máximo.',
      no_voice:
        'Las peticiones habladas no están configuradas para este tablero.',
      voice_limit_reached:
        'Demasiadas grabaciones en poco tiempo. Inténtalo de nuevo en unos minutos.',
      voice_refused:
        'El servicio de voz rechaza la clave o el modelo. Un administrador tiene que revisar los ajustes.',
      voice_failed:
        'No se pudo transcribir la grabación. Inténtalo de nuevo en un momento.',
      no_images:
        'Este modelo no puede leer imágenes. Pregunta sin ellas o elige otro modelo.',
      bad_image:
        'No se pudo leer una imagen. Adjunta imágenes PNG, JPEG, WebP o GIF de hasta 5 MB.',
      assistant_busy:
        'Todavía hay una petición tuya en marcha en este tablero.',
      invalid_confirmation:
        'Esta confirmación ya no es válida. Pregunta de nuevo.',
      delete_refused: 'No se han podido eliminar los elementos.',
      invalid_text: 'Una petición tiene de 1 a 4000 caracteres.',
    },
  },
  roles: {
    owner: 'Propietario',
    editor: 'Editor',
    viewer: 'Lector',
  },
  join: {
    loading: 'Cargando la invitación…',
    invalid: 'Este enlace de invitación ya no es válido',
    invalidExplained:
      'Se ha revocado o el tablero ya no existe. Pide un enlace nuevo a quien sea propietario del tablero.',
    goToBoards: 'Ir a tus tableros',
    alreadyMember: 'Ya eres miembro de',
    openBoard: 'Abrir tablero',
    invites: (owner) => `${owner} te invita al tablero`,
    upgrade: (current, offered) => {
      const role = { owner: 'propietario', editor: 'editor', viewer: 'lector' }
      return `Eres ${role[current]} de este tablero. Este enlace te hace ${role[offered]}.`
    },
    asRole: {
      editor: 'Como editor puedes editar el tablero.',
      viewer: 'Como lector puedes ver el tablero.',
    },
    join: 'Unirse al tablero',
    folder: {
      invites: (owner: string) => `${owner} te invita a la carpeta`,
      open: 'Abrir la carpeta',
      upgrade: (
        current: 'owner' | 'editor' | 'viewer',
        offered: 'editor' | 'viewer',
      ) => {
        const role = {
          owner: 'propietario',
          editor: 'editor',
          viewer: 'lector',
        }
        return `Eres ${role[current]} de esta carpeta. Este enlace te hace ${role[offered]}.`
      },
      asRole: {
        editor: 'Como editor puedes editar todos los tableros de la carpeta.',
        viewer: 'Como lector puedes ver todos los tableros de la carpeta.',
      },
      join: 'Unirse a la carpeta',
    },
  },
  connect: {
    expired: 'Esta solicitud ha caducado',
    expiredText:
      'Vuelve a iniciar la conexión en la aplicación que te envió aquí.',
    kicker: 'Conectar un asistente',
    wants: (name: string) => `${name} quiere usar tus tableros`,
    checked: (host: string) => `El nombre lo confirma ${host}.`,
    unchecked:
      'La aplicación se ha dado este nombre a sí misma; Boardcraft no puede confirmarlo.',
    returnsTo: 'Si aceptas, vuelves a',
    mayAs: (name: string) => `Como ${name}, puede:`,
    read: 'Ver los tableros que puedes abrir y todo lo que contienen',
    write:
      'Crear, cambiar, mover y eliminar elementos en los tableros que puedes editar',
    offline: 'Seguir conectada hasta que la desconectes',
    limits:
      'Nunca tiene más permisos que tú en un tablero. Puedes desconectarla en cualquier momento en los ajustes.',
    allow: 'Permitir',
    deny: 'Rechazar',
  },
  settings: {
    language: {
      title: 'Idioma',
      description:
        'El idioma de Boardcraft y de los correos que te envía. Se guarda con tu cuenta.',
      browser: 'Como el navegador',
    },
    profile: {
      title: 'Perfil',
      description:
        'Tu foto y tu nombre tal como los ven los demás, y la dirección con la que inicias sesión.',
      changePicture: 'Cambiar foto',
      choosePicture: 'Elegir foto',
      removePicture: 'Quitar foto',
      pictureHint:
        'Se muestra en lugar de tus iniciales, por ejemplo en los tableros donde estás.',
      nameSaved: 'Tu nombre se ha guardado.',
      saveName: 'Guardar nombre',
      emailChanged: 'Tu correo electrónico se ha cambiado.',
      emailLinkSent: [
        'Hemos enviado un enlace a ',
        '. Tu dirección cambia cuando lo abras.',
      ],
      passwordNeeded: 'Necesaria para cambiar el correo electrónico.',
      changeEmail: 'Cambiar correo electrónico',
    },
    picture: {
      title: 'Foto de perfil',
      explained:
        'Arrastra la foto o usa las flechas para elegir lo que se ve; haz zoom con el control, la rueda o + y −. Los demás la ven en un círculo.',
      notAnImage:
        'Este archivo no se puede mostrar como imagen. Elige una imagen PNG, JPEG, GIF o WebP.',
      section: 'Parte de la foto',
      zoom: 'Zoom',
      save: 'Guardar foto',
      cannotCrop: 'Este navegador no puede recortar la foto.',
      notSaved: 'No se pudo guardar la foto. Inténtalo de nuevo.',
    },
    password: {
      title: 'Contraseña',
      descriptionWith:
        'Al cambiar la contraseña se cierra tu sesión en tus otros dispositivos.',
      descriptionWithout:
        'Tu cuenta aún no tiene contraseña. Con una también puedes iniciar sesión sin las otras formas.',
      changed: 'Tu contraseña se ha cambiado.',
      removed: 'Tu contraseña se ha quitado.',
      current: 'Contraseña actual',
      change: 'Cambiar contraseña',
      removeHint:
        'Con una llave de acceso o el servicio de inicio de sesión no necesitas contraseña.',
      remove: 'Quitar contraseña',
      removeTitle: '¿Quitar tu contraseña?',
      removeExplained:
        'Entonces solo inicias sesión con una llave de acceso o el servicio de inicio de sesión, y se cierra tu sesión en tus otros dispositivos. Puedes volver a poner una contraseña cuando quieras.',
    },
    passkeys: {
      title: 'Llaves de acceso',
      description:
        'Inicia sesión con tu huella, tu cara o el PIN de tu dispositivo en lugar de la contraseña.',
      none: 'Aún no tienes llaves de acceso.',
      list: 'Tus llaves de acceso',
      added: (when) => `Añadida ${when}`,
      lastUsed: (when) => `último uso ${when}`,
      removeNamed: (name) => `Quitar ${name}`,
      unsupported: 'Este navegador no admite llaves de acceso.',
      newName: 'Nombre de la nueva llave de acceso',
      newNameHint:
        'Te ayuda a distinguir tus llaves de acceso, por ejemplo por el dispositivo.',
      add: 'Añadir una llave de acceso',
      removeTitle: '¿Quitar esta llave de acceso?',
      removeExplained: (name) =>
        `«${name}» ya no sirve para iniciar sesión. La llave sigue en tu dispositivo hasta que la borres allí.`,
      removeConfirm: 'Quitar llave de acceso',
    },
    oidc: {
      description: (provider) =>
        `Inicia sesión en Boardcraft a través de ${provider}.`,
      disconnected: (provider) => `${provider} ya no está conectado.`,
      connected: (provider) => `${provider} ya está conectado.`,
      isConnected: 'Conectado a tu cuenta.',
      isNotConnected: 'No conectado a tu cuenta.',
      disconnect: 'Desconectar',
      connect: 'Conectar',
    },
    appearance: {
      title: 'Apariencia',
      description: 'Cómo se ve Boardcraft en este navegador.',
      scheme: 'Esquema de colores',
      schemes: {
        light: 'Claro',
        dark: 'Oscuro',
        system: 'Como el sistema',
      },
      schemeHint:
        'Los tableros siguen siendo papel claro en ambos, para que lo que se dibuja en ellos se vea igual para todos.',
      glass: 'Efecto cristal',
      glassHint:
        'Las superficies son translúcidas y dejan ver el tablero de dibujo.',
      glassOverride:
        'Tu sistema pide menos transparencia, así que el efecto cristal sigue desactivado.',
      glassStrength: 'Intensidad',
      glassStrengthHint:
        'Cuánto de lo que hay debajo se ve a través de las superficies.',
    },
    toolbar: {
      title: 'Barra de herramientas',
      description:
        'Qué herramientas muestra la barra de herramientas de un tablero y en qué orden. Las demás quedan en el menú «Más herramientas» y conservan sus teclas. Se guarda con tu cuenta.',
    },
    assistants: {
      title: 'Asistentes y API',
      description:
        'Deja que asistentes de IA como Claude lean y editen tus tableros, con tus permisos.',
      off: 'La administración ha desactivado los asistentes.',
      address: 'Dirección del servidor MCP',
      howTo:
        'Añade esta dirección como conector personalizado en Claude, o como servidor MCP remoto en otro asistente. Inicias sesión aquí y eliges lo que puede hacer. Para asistentes que no pueden iniciar sesión, crea un token abajo y envíalo como',
      warning:
        'El texto de un tablero puede intentar dirigir a un asistente. Conecta solo asistentes de confianza y prefiere «Solo lectura» cuando baste.',
      apps: 'Aplicaciones conectadas',
      noApps: 'No hay ninguna aplicación conectada.',
      appLine: (access: string, connected: string, lastUsed: string) =>
        `${access} · conectada el ${connected} · último uso ${lastUsed}`,
      disconnectNamed: (name: string) => `Desconectar ${name}`,
      disconnect: 'Desconectar',
      tokens: 'Tokens de acceso',
      noTokens: 'No tienes tokens de acceso.',
      expires: (date: string) => `caduca el ${date}`,
      expired: (date: string) => `caducó el ${date}`,
      neverExpires: 'no caduca',
      lastUsed: (date: string) => `último uso ${date}`,
      neverUsed: 'nunca usado',
      revokeNamed: (name: string) => `Revocar ${name}`,
      revoke: 'Revocar',
      readOnly: 'Solo lectura',
      readWrite: 'Lectura y edición',
      newToken: 'Nuevo token de acceso',
      name: 'Nombre del nuevo token',
      nameHint: 'Dónde lo usas, por ejemplo «Claude Code en mi portátil».',
      access: 'Qué puede hacer',
      expiry: 'Caduca tras',
      days30: '30 días',
      days90: '90 días',
      year: 'Un año',
      never: 'Nunca',
      create: 'Crear token',
      createdTitle: 'Copia tu nuevo token',
      createdText:
        'Solo se muestra esta vez. Guárdalo como una contraseña: quien lo tenga puede trabajar en tus tableros.',
      done: 'Listo',
      revokeTitle: '¿Revocar este token?',
      disconnectTitle: (name: string) => `¿Desconectar ${name}?`,
      endText: (name: string) =>
        `«${name}» ya no puede acceder a tus tableros desde ahora.`,
      revokeToken: 'Revocar token',
      apiOff: 'La administración ha desactivado la API pública.',
      apiAddress: 'Dirección de la API pública',
      apiHowTo:
        'Los scripts y otras herramientas la llaman con un token de abajo, enviado como',
      docs: 'Documentación de la API (Swagger)',
      allBoards: 'todos los tableros',
      onBoard: (name) => `solo «${name}»`,
      boardTokensHint:
        'Un token para un solo tablero se crea en los ajustes de ese tablero.',
    },
    about: {
      title: 'Acerca de',
      product: 'Producto',
      productName: 'Boardcraft, una pizarra colaborativa en tiempo real',
      differ: 'La aplicación web y el servidor tienen versiones distintas.',
      commit: 'Commit',
    },
    deleteAccount: {
      title: 'Eliminar cuenta',
      description: 'Elimina tu cuenta y deja esta instancia para siempre.',
      open: 'Eliminar cuenta…',
      confirmTitle: '¿Eliminar tu cuenta?',
      explained:
        'Ya no podrás iniciar sesión y se te quitará de todos los tableros. Lo que pusiste en tableros de otras personas se queda allí. No se puede deshacer.',
      looking: 'Revisando tus tableros…',
      lastAdministrator:
        'Eres el último administrador de esta instancia. Haz administrador a otra persona primero, para que la instancia conserve uno.',
      handedOver: (count) =>
        plural('es', count, {
          one: '1 tablero que compartes con otras personas pasa a uno de sus miembros: un editor si lo hay, si no, un lector.',
          other:
            '# tableros que compartes con otras personas pasan a uno de sus miembros: un editor si lo hay, si no, un lector.',
        }),
      deleted: (count) =>
        plural('es', count, {
          one: '1 tablero que solo usas tú o que está en tu papelera se elimina para siempre.',
          other:
            '# tableros que solo usas tú o que están en tu papelera se eliminan para siempre.',
        }),
      noBoards: 'No tienes tableros propios.',
      typeToConfirm: (email) => `Escribe ${email} para confirmar`,
      confirm: 'Eliminar mi cuenta',
    },
  },
  templates: {
    intro:
      'Tableros que las personas de esta instancia comparten para empezar.',
    order: 'Orden',
    orders: { best: 'Mejor valoradas', newest: 'Más recientes' },
    search: 'Buscar plantillas',
    loading: 'Cargando plantillas…',
    none: 'Aún no hay plantillas',
    noneExplained:
      'Convierte un tablero tuyo en plantilla con «Publicar como plantilla» en su menú. Así cualquiera en esta instancia puede empezar un tablero con ella.',
    noMatch: (query) => `Ninguna plantilla coincide con «${query}».`,
    startTitle: 'Empezar un tablero con esta plantilla',
    createBoard: 'Crear tablero',
    editTitle: 'Editar plantilla',
    removeTitle: (name) => `¿Quitar «${name}»?`,
    removeConfirm: 'Quitar plantilla',
    removeExplained:
      'La plantilla desaparece para todos, junto con sus valoraciones. Los tableros empezados con ella se quedan como están.',
    by: (author) => `De ${author}`,
    authorUnknown: 'Autor desconocido',
    use: 'Usar plantilla',
    yourRating: (name) => `Tu valoración de ${name}`,
    stars: (count) =>
      plural('es', count, { one: '1 estrella', other: '# estrellas' }),
    removeRating: 'Quitar valoración',
    descriptionOptional: 'Descripción (opcional)',
    show: (name) => `Ver ${name}`,
    yours: 'Tu plantilla',
    menu: (name) => `Menú de ${name}`,
    editDetails: 'Editar detalles',
    noRatings: 'Aún sin valoraciones',
    ratings: (count) =>
      plural('es', count, { one: '# valoración', other: '# valoraciones' }),
  },
  admin: {
    sections: {
      label: 'Secciones de la administración',
      overview: 'Resumen',
      accounts: 'Cuentas',
      settings: 'Ajustes',
      features: 'Funciones',
      log: 'Registro de actividad',
      backToAccounts: 'Volver a las cuentas',
    },
    cockpit: {
      title: 'Servidor',
      description:
        'Cómo están ahora las instancias del servidor. Solo cifras: no se nombra a nadie.',
      people: 'Personas en línea',
      boards: 'Tableros abiertos',
      connections: 'Conexiones',
      accounts: 'Cuentas registradas',
      guests: (count) =>
        plural('es', count, {
          one: 'de ellas 1 invitado',
          other: 'de ellas # invitados',
        }),
      tabs: 'Pestañas abiertas en tableros',
      lastHour: 'Personas en línea en la última hora',
      noHistory: 'El historial se llena una vez por minuto.',
      chart: (now, max) =>
        `Personas en línea en la última hora: ${now} ahora, ${max} como máximo`,
      chartAt: (time, people) => `${time}: ${people} en línea`,
      instances: 'Instancias',
      running: 'En marcha',
      unreachable: 'No responde',
      answered: 'Ha respondido a esta página',
      version: 'Versión',
      since: 'En marcha desde',
      lastReport: 'Último aviso',
      memory: 'Memoria',
      database: 'Conexiones a la base de datos',
      of: (used, max) => `${used} de ${max}`,
      noLimit: 'sin límite',
      updated: (time) => `Actualizado a las ${time}`,
      loading: 'Cargando las cifras…',
    },
    registration: {
      title: 'Registro',
      description: 'Quién puede crear una cuenta en esta instancia.',
      open: 'Registro abierto',
      hint: 'Cualquiera que llegue a esta instancia puede registrarse. Mientras está desactivado, las cuentas nuevas solo surgen del primer inicio de sesión en un proveedor de inicio de sesión configurado.',
    },
    notes: {
      title: 'Notas adhesivas',
      description:
        'El tamaño de las notas adhesivas nuevas en todos los tableros de esta instancia.',
      size: 'Tamaño de las notas adhesivas nuevas',
      hint: (min, max, step) =>
        `El lado de una nota nueva en unidades del tablero, de ${min} a ${max} en pasos de ${step}, la cuadrícula del tablero. Se aplica a las notas nuevas la próxima vez que se abre un tablero; las notas que ya están mantienen su tamaño. Quien haya cambiado el tamaño de una nota obtiene ese tamaño para las notas nuevas en su dispositivo.`,
    },
    disposableEmails: {
      title: 'Correos electrónicos desechables',
      description:
        'Los buzones desechables no se pueden usar para cuentas nuevas.',
      listed: (count: number) =>
        plural('es', count, {
          one: 'La lista de dominios desechables conocidos tiene # dominio y se actualiza a diario.',
          other:
            'La lista de dominios desechables conocidos tiene # dominios y se actualiza a diario.',
        }),
      blocked: 'Bloquear también estos dominios',
      blockedHint:
        'Un dominio por línea. También se bloquean sus subdominios. Las cuentas existentes conservan su dirección.',
      allowed: 'Permitir estos dominios',
      allowedHint:
        'Un dominio por línea, para dominios que están en la lista por error. Tienen prioridad sobre la lista.',
    },
    videos: {
      title: 'Vídeos',
      description: 'Vídeos de YouTube y Vimeo en los tableros.',
      allow: 'Permitir vídeos',
      hint: 'Los editores pueden poner vídeos de YouTube y Vimeo en los tableros. No se carga nada de allí hasta que alguien reproduce un vídeo. Mientras está desactivado, los vídeos solo muestran su imagen de vista previa.',
      uploadLimit: 'Archivo de vídeo más grande (MB)',
      uploadHint: (max: number) =>
        `Quienes editan pueden subir sus propios vídeos MP4 y WebM hasta este tamaño, de 0 a ${max} MB. 0 desactiva las subidas; los enlaces a YouTube y Vimeo siguen funcionando.`,
    },
    history: {
      title: 'Historial de tableros',
      description: 'La máquina del tiempo de cada tablero.',
      keep: 'Guardar el historial de tableros',
      hint: 'Los tableros guardan cada cambio durante 90 días, para que los miembros puedan reproducirlos y restaurar un estado anterior. Desactivarlo detiene la grabación y oculta el historial; no se borra nada.',
    },
    assistants: {
      title: 'Asistentes (MCP)',
      description:
        'Asistentes de IA como Claude, que trabajan en los tableros para las personas que los conectan.',
      allow: 'Permitir asistentes',
      hint: 'Cada persona puede conectar un asistente a su cuenta, que entonces lee y edita sus tableros con sus permisos. Desactivarlo detiene todos los asistentes a la vez; las conexiones y los tokens se conservan.',
    },
    publicApi: {
      title: 'API pública',
      description:
        'Scripts y otras herramientas que leen y llenan tableros con un token, en /api/v1.',
      allow: 'Permitir la API pública',
      hint: 'Cada persona puede crear tokens para su cuenta o para un tablero y usarlos con la API REST, descrita con OpenAPI y Swagger. Desactivarla responde al instante con 404 a cada llamada; los tokens se conservan.',
    },
    guestLinks: {
      title: 'Enlaces de invitado',
      description:
        'Personas sin cuenta en un tablero, mediante un enlace de su propietario.',
      allow: 'Permitir enlaces de invitado',
      hint: 'Los propietarios pueden dejar entrar en un tablero a personas sin cuenta con un enlace que caduca. Al desactivarlo, todos los invitados salen al instante; los enlaces aún válidos vuelven a funcionar al activarlo de nuevo.',
    },
    accounts: {
      title: 'Cuentas',
      description: 'Todas las personas con una cuenta en esta instancia.',
      find: 'Buscar cuentas',
      search: 'Buscar',
      searchPlaceholder: 'Nombre o correo electrónico',
      show: 'Mostrar',
      sortBy: 'Ordenar por',
      count: (count) =>
        plural('es', count, { one: '1 cuenta', other: '# cuentas' }),
      countOf: (shown, all) => `${shown} de ${all} cuentas`,
      administrator: 'Administrador',
      disabled: 'Desactivada',
      none: 'Ninguno',
      never: 'Nunca',
      signIn: 'Inicio de sesión',
      emailConfirmed: 'Correo confirmado',
      boards: 'Tableros',
      created: 'Creada',
      lastSignIn: 'Último inicio de sesión',
      sessions: 'Sesiones',
      actions: 'Acciones',
      moreActions: (name) => `Más acciones para ${name}`,
      removeAdmin: 'Quitar el rol de administrador',
      makeAdmin: 'Hacer administrador',
      enable: 'Activar cuenta',
      disable: 'Desactivar cuenta',
      signOut: 'Cerrar sesión en todas partes',
      edit: 'Editar cuenta…',
      passkeys: (count) =>
        plural('es', count, {
          one: '1 llave de acceso',
          other: '# llaves de acceso',
        }),
      provider: 'Proveedor de inicio de sesión',
      pages: 'Páginas de cuentas',
      range: (from: number, to: number, total: number) =>
        `${from}–${to} de ${total}`,
      previous: 'Anterior',
      next: 'Siguiente',
    },
    filters: {
      all: 'Todas las cuentas',
      admins: 'Administradores',
      disabled: 'Desactivadas',
      unconfirmed: 'Correo sin confirmar',
      'never-signed-in': 'Nunca han iniciado sesión',
      'signed-in-now': 'Con sesión iniciada ahora',
      password: 'Inicio de sesión con contraseña',
      passkey: 'Inicio de sesión con llave de acceso',
      oidc: 'Inicio de sesión único',
    },
    orders: {
      name: 'Nombre',
      'last-sign-in': 'Último inicio de sesión, recientes primero',
      created: 'Creación, recientes primero',
      boards: 'Tableros, más primero',
    },
    delete: {
      title: (name) => `¿Eliminar la cuenta de ${name}?`,
      explained: (name, email) =>
        `${name} (${email}) ya no podrá iniciar sesión y se quitará de todos los tableros. No se puede deshacer.`,
      owns: (count) =>
        plural('es', count, {
          one: 'Esta cuenta es propietaria de 1 tablero. ¿Qué pasa con él?',
          other:
            'Esta cuenta es propietaria de # tableros. ¿Qué pasa con ellos?',
        }),
      takeOver: 'Quedarme con los tableros',
      takeOverHint:
        'Pasas a ser su propietario. Los demás miembros siguen trabajando en ellos.',
      deleteBoards: 'Eliminar los tableros',
      deleteBoardsHint: 'Se eliminan para siempre, para todos sus miembros.',
    },
    reset: {
      title: 'Enlace para restablecer la contraseña',
      titleFor: (name) => `Enlace para restablecer la contraseña de ${name}`,
      button: 'Enlace de restablecimiento',
      explained:
        'Quien abra el enlace puede poner una contraseña nueva a esta cuenta. Funciona una vez y durante 24 horas. La contraseña actual sigue siendo válida hasta entonces.',
      generate: 'Generar enlace',
      passOn: (name, until) =>
        `Pasa este enlace a ${name}. Es válido hasta ${until} y no se vuelve a mostrar.`,
    },
    edit: {
      title: (name) => `Editar la cuenta de ${name}`,
      description:
        'Los cambios se aplican al momento. La persona no recibe ningún correo.',
      confirmed: 'Correo electrónico confirmado',
      confirmedHint:
        'Actívalo solo si sabes que la dirección pertenece a la persona.',
      ways: 'Formas de iniciar sesión',
      hasPassword: 'Tiene contraseña.',
      hasNoPassword: 'No tiene contraseña.',
      lastWay:
        'La última forma de iniciar sesión no se puede quitar; envía antes un enlace para restablecer la contraseña.',
      loadingPasskeys: 'Cargando llaves de acceso…',
      noPasskeys: 'No hay llaves de acceso.',
      removePasskey: (name) => `Quitar la llave de acceso ${name}`,
      oidc: 'Inicia sesión con inicio de sesión único.',
    },
    log: {
      title: 'Registro de actividad',
      description:
        'Lo que los administradores hicieron en esta instancia, lo más reciente primero.',
      empty: 'Nada todavía.',
      entries: 'Entradas del registro',
      refresh: 'Actualizar',
      older: 'Mostrar anteriores',
      anAccount: 'una cuenta',
      disabled: (target) => `desactivó ${target}`,
      enabled: (target) => `activó ${target}`,
      madeAdmin: (target) => `hizo administrador a ${target}`,
      removedAdmin: (target) => `quitó el rol de administrador a ${target}`,
      signedOut: (target) => `cerró la sesión de ${target} en todas partes`,
      renamed: (target, name) => `cambió el nombre de ${target} a ${name}`,
      changedEmail: (target, email) =>
        `cambió el correo de ${target} a ${email}`,
      confirmedEmail: (target) => `confirmó el correo de ${target}`,
      edited: (target) => `editó ${target}`,
      passkeyRemoved: (target, passkey) =>
        `quitó la llave de acceso «${passkey}» de ${target}`,
      aPasskeyRemoved: (target) => `quitó una llave de acceso de ${target}`,
      oidcDisconnected: (target) =>
        `desconectó el inicio de sesión único de ${target}`,
      resetLink: (target) =>
        `creó un enlace para restablecer la contraseña de ${target}`,
      deleted: (target) => `eliminó ${target}`,
      deletedTookOver: (target, boards) =>
        `eliminó ${target} y se quedó con ${plural('es', boards, { one: '1 tablero', other: '# tableros' })}`,
      deletedWithBoards: (target, boards) =>
        `eliminó ${target} y ${plural('es', boards, { one: '1 tablero', other: '# tableros' })}`,
      registration: (open) =>
        open ? 'abrió el registro' : 'cerró el registro',
      videos: (on) => (on ? 'permitió los vídeos' : 'desactivó los vídeos'),
      history: (on) =>
        on
          ? 'activó el historial de tableros'
          : 'desactivó el historial de tableros',
      assistants: (on) =>
        on ? 'activó los asistentes' : 'desactivó los asistentes',
      publicApi: (on) =>
        on ? 'activó la API pública' : 'desactivó la API pública',
      noteSize: (size) =>
        `fijó el tamaño de las notas adhesivas nuevas en ${size}`,
      blockedEmailDomains: 'cambió los dominios de correo bloqueados',
      allowedEmailDomains: 'cambió los dominios de correo permitidos',
      videoUploadMb: (megabytes: string) =>
        `fijó el archivo de vídeo más grande en ${megabytes} MB`,
      changed: (key) => `cambió ${key}`,
      created: (target: string) => `creó ${target}`,
      invited: (target: string) => `creó ${target} y envió una invitación`,
    },
    account: {
      data: 'Cuenta',
      boards: 'Tableros propios',
      boardsExplained:
        'Solo nombres y cifras. Los administradores no ven lo que hay en un tablero.',
      noBoards: 'Esta cuenta no tiene tableros propios.',
      inBin: 'En la papelera',
      boardCounts: (elements: number, members: number, changed: string) =>
        `${plural('es', elements, { one: '1 elemento', other: '# elementos' })} · ` +
        `${plural('es', members, { one: '1 miembro', other: '# miembros' })} · modificado el ${changed}`,
      signIns: 'Inicios de sesión recientes',
      signInsExplained:
        'Los últimos 20, el más reciente primero, registrados desde esta versión. No se guardan direcciones IP.',
      noSignIns: 'Aún no hay inicios de sesión registrados.',
      methods: {
        password: 'Contraseña',
        passkey: 'Llave de acceso',
        oidc: 'Inicio de sesión único',
        registration: 'Registro',
      },
    },
    bulk: {
      toolbar: 'Cuentas seleccionadas',
      select: (name: string) => `Seleccionar ${name}`,
      selectPage: 'Seleccionar todas en esta página',
      selected: (count: number) =>
        plural('es', count, {
          one: '1 seleccionada',
          other: '# seleccionadas',
        }),
      disable: 'Desactivar',
      enable: 'Activar',
      delete: 'Eliminar…',
      clear: 'Quitar la selección',
      failed: (failed: number, of: number) =>
        `No se pudieron cambiar ${failed} de ${of}:`,
      deleteTitle: (count: number) => `¿Eliminar ${count} cuentas?`,
      deleteExplained: (names: string) =>
        `${names} ya no pueden iniciar sesión y se quitan de todos los tableros. No se puede deshacer.`,
      owns: (count: number) =>
        plural('es', count, {
          one: 'Estas cuentas tienen 1 tablero. ¿Qué pasa con él?',
          other: 'Estas cuentas tienen # tableros. ¿Qué pasa con ellos?',
        }),
      deleteButton: (count: number) => `Eliminar ${count} cuentas`,
    },
    create: {
      button: 'Añadir cuenta…',
      title: 'Añadir una cuenta',
      explained:
        'Funciona también con el registro cerrado. La persona elige una contraseña con un enlace válido 7 días: enviado por correo si esta instancia puede enviar correos; si no, se muestra aquí para que lo pases.',
      language: 'Idioma de la invitación',
      submit: 'Crear cuenta',
      emailed: (name: string, email: string) =>
        `${name} recibe un correo en ${email} con un enlace para elegir una contraseña.`,
      passOn: (name: string, until: string) =>
        `Pasa este enlace a ${name}. Funciona una vez, hasta el ${until}, y no se vuelve a mostrar.`,
      link: 'Enlace para elegir una contraseña',
    },
  },
  trash: {
    intro:
      'Los tableros que eliminaste se quedan aquí 30 días y después se eliminan para siempre.',
    empty: 'La papelera está vacía.',
    list: 'Tableros eliminados',
    dates: (deleted, purge) =>
      `Eliminado ${deleted} · se eliminará para siempre el ${purge}`,
    restoreNamed: (name) => `Restaurar ${name}`,
    restore: 'Restaurar',
    deleteNamed: (name) => `Eliminar ${name} para siempre`,
    delete: 'Eliminar para siempre',
    deleteTitle: (name) => `¿Eliminar «${name}» para siempre?`,
    deleteExplained:
      'El tablero y todo lo que contiene desaparecen para todos sus miembros. No se puede deshacer.',
  },
  boards: {
    moved: (name, folder) =>
      folder === null
        ? `«${name}» movido a Todos los tableros.`
        : `«${name}» movido a «${folder}».`,
    menu: {
      rename: 'Cambiar nombre',
      duplicate: 'Duplicar',
      move: 'Mover a carpeta',
      settings: 'Ajustes',
      publish: 'Publicar como plantilla',
      updateTemplate: 'Actualizar plantilla',
      delete: 'Eliminar',
      leave: 'Salir del tablero',
    },
    folder: {
      contents: (folders, boards) =>
        (folders > 0
          ? plural('es', folders, { one: '1 carpeta, ', other: '# carpetas, ' })
          : '') +
        plural('es', boards, { one: '1 tablero', other: '# tableros' }),
      sharedBy: (name) => `Compartida por ${name}`,
      sharedWith: (count) =>
        plural('es', count, {
          one: 'Compartida con 1 persona',
          other: 'Compartida con # personas',
        }),
      menu: (name) => `Menú de la carpeta ${name}`,
      leave: 'Salir de la carpeta',
      share: 'Compartir…',
    },
    settings: {
      title: 'Ajustes del tablero',
      people: 'Personas con acceso',
      you: '(tú)',
      throughFolder: (role, folder) =>
        `${role}, a través de la carpeta ${folder}`,
      makeOwner: 'Hacer propietario',
      makeOwnerNamed: (name) => `Hacer propietario a ${name}`,
      transferQuestion: (name) => `¿Hacer propietario a ${name}?`,
      transferExplained: (name, board) =>
        `¿Hacer a ${name} también propietario de «${board}»? ${name} podrá hacer todo lo que tú puedes: gestionar quién tiene acceso, quitar personas, incluido tú, y eliminar el tablero. Tú sigues siendo propietario.`,
      roleOf: (name) => `Rol de ${name}`,
      removeNamed: (name) => `Quitar a ${name}`,
      addPerson: 'Añadir una persona',
      addPlaceholder: (letters) =>
        `Correo electrónico, o ${letters}+ letras de un nombre`,
      matching: 'Personas que coinciden',
      alreadyMember: 'Ya es miembro',
      newRole: 'Rol del nuevo miembro',
      add: 'Añadir',
      invites: {
        title: 'Enlaces de invitación',
        explained:
          'Quien abre un enlace inicia sesión y puede unirse al tablero con el rol del enlace. Revocar un enlace impide que se una nadie más; quien ya se unió se queda hasta que lo quites.',
        linkFor: (role) =>
          role === 'editor' ? 'Enlace para editores' : 'Enlace para lectores',
        created: (date) => `Creado ${date}`,
        inviteLinkFor: (role) =>
          role === 'editor'
            ? 'Enlace de invitación para editores'
            : 'Enlace de invitación para lectores',
        revoke: (role) =>
          role === 'editor'
            ? 'Revocar el enlace para editores'
            : 'Revocar el enlace para lectores',
        create: (role) =>
          role === 'editor'
            ? 'Crear enlace para editores'
            : 'Crear enlace para lectores',
      },
      tokens: {
        title: 'Tokens de API',
        explained:
          'Tokens para scripts, asistentes y otras herramientas que solo llegan a este tablero, a través de la API pública y el servidor MCP. Nunca permiten más que el rol de la persona que los creó.',
        ownerExplained:
          'Como propietario, ves los tokens de todas las personas de este tablero y puedes revocarlos.',
        none: 'No hay tokens para este tablero.',
        by: (name) => `de ${name}`,
        off: 'La administración ha desactivado la API pública y los asistentes.',
        readOnlyRole: 'Como lector, puedes crear tokens que solo leen.',
      },
      history: {
        title: 'Historial',
        on: 'Este tablero guarda un historial de sus cambios durante 90 días.',
        off: 'El propietario desactivó el historial de este tablero.',
        keep: 'Guardar historial',
        hint: 'Los miembros pueden reproducir los cambios de los últimos 90 días y restaurar un estado anterior. Desactivado, no se graba nada y el historial se oculta, pero no se borra.',
      },
      details: {
        title: 'Detalles',
        created: 'Creado',
        lastWorked: 'Última edición',
        lastOpened: 'Última apertura',
        notOpened: 'Aún no se ha abierto',
        atBy: (at, name) => `${at} por ${name}`,
      },
      deleteExplained:
        'El tablero va a tu papelera y desaparece para todos sus miembros. Puedes restaurarlo desde allí durante 30 días.',
      leaveExplained:
        'El tablero desaparece de tu vista general. Necesitas una nueva invitación para volver.',
      toTrash: 'Mover a la papelera',
      leave: 'Salir',
      deleteBoard: 'Eliminar tablero',
    },
    share: {
      title: (name) => `Compartir «${name}»`,
      explained:
        'Las personas que añadas aquí pasan a ser miembros de cada tablero tuyo en esta carpeta y en las carpetas que contiene, también de los tableros que pongas después. Los tableros que saques de la carpeta dejan de estar compartidos con ellas.',
      invitesExplained:
        'Quien abre un enlace inicia sesión y puede unirse a la carpeta con el rol del enlace, y así a cada tablero tuyo que contenga. Revocar un enlace impide nuevas uniones; quien ya se unió se queda hasta que lo quites.',
    },
    edited: (date) => `Editado ${date}`,
    name: 'Nombre',
    move: {
      title: (name) => `Mover «${name}»`,
      description:
        'Las carpetas son tu propio orden. Los demás miembros no ven dónde guardas un tablero.',
      folder: 'Carpeta',
      noFolder: 'Sin carpeta',
      shared:
        'Se mueve para todas las personas con quienes se comparte la carpeta.',
      noFolders:
        'Aún no tienes carpetas. Crea una con «Nueva carpeta» en la vista general.',
      submit: 'Mover',
    },
  },
  overview: {
    titles: {
      all: 'Todos los tableros',
      recent: 'Recientes',
      shared: 'Compartidos conmigo',
    },
    empty: {
      all: 'Aún no hay tableros aquí.',
      folder: 'Esta carpeta está vacía.',
      recent: 'Aún no has abierto ningún tablero.',
      shared: 'Nadie ha compartido todavía un tablero contigo.',
    },
    folderNotFound: 'Carpeta no encontrada',
    backToAll: 'Volver a todos los tableros',
    path: 'Ruta',
    search: 'Buscar tableros',
    importBoard: 'Importar tablero',
    newFolder: 'Nueva carpeta',
    newBoard: 'Nuevo tablero',
    loading: 'Cargando tableros…',
    showMore: 'Mostrar más tableros',
    shown: (shown: number, total: number) => `${shown} de ${total} tableros`,
    imported: (name, skipped) =>
      `«${name}» se importó. ${plural('es', skipped, {
        one: '1 elemento se dejó',
        other: '# elementos se dejaron',
      })} fuera porque esta versión de Boardcraft no los conoce.`,
    openBoard: 'Abrir el tablero',
    folders: 'Carpetas',
    boards: 'Tableros',
    noMatch: (query) => `Ningún tablero coincide con «${query}».`,
    noneTitle: 'Aún no hay tableros',
    noneExplained:
      'Un tablero es un lienzo compartido para notas, formas y flechas. Crea el primero o pide a alguien un enlace de invitación.',
    createBoard: 'Crear un tablero',
    untitled: 'Tablero sin título',
    fromTemplate: 'Empezar con una plantilla',
    createFolder: 'Crear carpeta',
    renameBoard: 'Cambiar el nombre del tablero',
    publishExplained:
      'Cualquiera en esta instancia puede empezar un tablero con la plantilla. Muestra el tablero tal como está ahora; los cambios posteriores solo llegan cuando la actualizas.',
    publish: 'Publicar',
    updateTitle: (name) => `¿Actualizar la plantilla de «${name}»?`,
    updateExplained:
      'La plantilla mostrará el tablero tal como está ahora. Su nombre, descripción y valoraciones se mantienen. Los tableros ya empezados con ella no cambian.',
    deleteTitle: (name) => `¿Eliminar «${name}»?`,
    leaveTitle: (name) => `¿Salir de «${name}»?`,
    renameFolder: 'Cambiar el nombre de la carpeta',
    leaveFolderTitle: (name) => `¿Salir de la carpeta «${name}»?`,
    leaveFolderExplained:
      'La carpeta y los tableros que tienes a través de ella desaparecen de tu vista general. Los tableros a los que te añadieron directamente se quedan.',
    deleteFolderTitle: (name) => `¿Eliminar la carpeta «${name}»?`,
    deleteFolder: 'Eliminar carpeta',
    deleteFolderExplained: (target) =>
      `Los tableros y carpetas que contiene se conservan y pasan a «${target}».`,
  },
  guests: {
    linksTitle: 'Enlaces de invitado',
    linksExplained:
      'Quien abre un enlace de invitado entra en el tablero sin cuenta, con el nombre que elija, hasta que el enlace termine. Los invitados nunca son miembros y no pueden reaccionar, comentar, subir archivos ni ver quién tiene acceso.',
    linkFor: (role) =>
      role === 'editor'
        ? 'Los invitados pueden editar'
        : 'Los invitados pueden ver',
    copyLabel: (role) =>
      role === 'editor'
        ? 'Enlace de invitado para editar'
        : 'Enlace de invitado para ver',
    endsOn: (date) => `Válido hasta ${date}`,
    untilRevoked: 'Válido hasta que lo revoques',
    lifetime: 'Cuánto tiempo vale el enlace',
    lifetimes: {
      day: '1 día',
      week: '7 días',
      month: '30 días',
      none: 'Hasta revocarlo',
    },
    create: (role) =>
      role === 'editor'
        ? 'Crear enlace de invitado para editar'
        : 'Crear enlace de invitado para ver',
    revoke: (role) =>
      role === 'editor'
        ? 'Revocar enlace de invitado para editar'
        : 'Revocar enlace de invitado para ver',
    guestsTitle: 'Invitados de este enlace',
    noGuests: 'Todavía no se ha unido nadie.',
    lastSeen: (date) => `visto por última vez ${date}`,
    remove: (name) => `Quitar a ${name}`,
    tag: 'Invitado',
    pageTitle: 'Unirte como invitado',
    invitedTo: (board) => `Estás invitado a «${board}» como invitado.`,
    chooseTitle: 'Unirse al tablero',
    invitedToBoard: (board) => `Estás invitado a «${board}».`,
    withAccount: 'Unirme con mi cuenta',
    withAccountHint: (name) =>
      `Como ${name}. Te haces miembro y encuentras el tablero entre tus tableros.`,
    alreadyMember: 'Ya estás en este tablero. Se abre con tu cuenta.',
    asGuest: 'Unirme como invitado',
    asGuestHint: 'Con un nombre que elijas, sin tu cuenta.',
    canEdit: 'Puedes ver y cambiar el tablero.',
    canView: 'Puedes ver el tablero.',
    yourName: 'Tu nombre',
    nameHint: 'Lo verán los demás en el tablero.',
    join: 'Unirte',
    joining: 'Uniéndote…',
    nameMissing: 'Escribe un nombre.',
    invalid: 'Este enlace de invitado ya no es válido.',
    invalidHint: 'Pide uno nuevo a quien te lo envió.',
    boardFull:
      'Este tablero tiene demasiados invitados ahora mismo. Inténtalo más tarde.',
    ended: 'Tu acceso a este tablero ha terminado.',
    endedHint: 'El enlace se revocó, caducó o el propietario te quitó.',
  },
  board: {
    colors: {
      yellow: 'Amarillo',
      orange: 'Naranja',
      pink: 'Rosa',
      purple: 'Morado',
      blue: 'Azul',
      green: 'Verde',
      ink: 'Negro',
      grey: 'Gris',
      red: 'Rojo',
      white: 'Blanco',
      brown: 'Marrón',
      lime: 'Lima',
      teal: 'Verde azulado',
      cyan: 'Cian',
      magenta: 'Magenta',
    },
    shapes: { rectangle: 'Rectángulo', ellipse: 'Elipse', diamond: 'Rombo' },
    timerModes: { countdown: 'Cuenta atrás', stopwatch: 'Cronómetro' },
    routes: { straight: 'Recta', elbow: 'En ángulo', curved: 'Curva' },
    heads: {
      arrow: 'Flecha',
      open: 'Flecha abierta',
      circle: 'Círculo',
      diamond: 'Rombo',
      bar: 'Barra',
      crowfoot: 'Pata de gallo',
    },
    dashes: { solid: 'Continua', dashed: 'Discontinua', dotted: 'Punteada' },
    lineWidths: { thin: 'Fina', medium: 'Media', thick: 'Gruesa' },
    penWidths: {
      fine: 'Fino',
      medium: 'Medio',
      bold: 'Grueso',
      highlighter: 'Rotulador',
    },
    reactions: {
      'thumbs-up': 'Pulgar arriba',
      'thumbs-down': 'Pulgar abajo',
      heart: 'Corazón',
      party: 'Fiesta',
      laugh: 'Risa',
      thinking: 'Pensando',
    },
    parkingLabel: 'Hecho',
    inboxLabel: 'Añade tus notas',
    breakout: {
      room: 'Sala',
      roomNumber: (n) => `Sala ${n}`,
      menu: 'Salas de grupos',
      title: 'Salas de grupos',
      intro:
        'Divide a las personas del tablero en grupos. Cada grupo trabaja en una sala del tablero.',
      noRooms: 'Todavía no hay salas en el tablero.',
      createRooms: 'Crear salas',
      count: 'Número de salas',
      copySelection: 'Copiar la selección en cada sala',
      create: 'Crear',
      created: (count) =>
        plural('es', count, { one: '1 sala creada', other: '# salas creadas' }),
      unassigned: 'En ninguna sala',
      nobody: 'Nadie todavía',
      away: 'ausente',
      moveTo: (name) => `Sala de ${name}`,
      noRoom: 'Ninguna sala',
      shuffle: 'Mezclar',
      shuffleHint: 'Repartir a todos por igual entre las salas',
      duration: 'Duración',
      minutes: (minutes) => `${minutes} min`,
      noTimer: 'Sin temporizador',
      start: 'Empezar los grupos',
      needsPeople: 'Primero pon a personas en las salas.',
      running: 'Grupos en marcha',
      bringBack: 'Traer a todos de vuelta',
      manage: 'Gestionar salas',
      goTo: 'Ir a una sala',
      inRoom: (name) => `Estás en ${name}`,
      backToRoom: 'Volver a mi sala',
      timesUp: 'Se acabó el tiempo',
      notInRoom: 'No estás en ninguna sala',
      sentTo: (name) => `Ahora estás en ${name}`,
      ended: 'Los grupos han terminado',
      bar: 'Grupos',
      refused: {
        breakout_running: 'Ya hay grupos en marcha.',
        breakout_empty: 'Primero pon a personas en las salas.',
        failed: 'No se pudieron cambiar los grupos.',
        offline: 'Sin conexión: ahora no se pueden cambiar los grupos.',
      },
    },
    tools: {
      select: 'Seleccionar',
      hand: 'Mover la vista',
      note: 'Nota adhesiva',
      shape: 'Forma',
      text: 'Texto',
      pen: 'Lápiz',
      eraser: 'Borrador',
      arrow: 'Flecha',
      icon: 'Emoji e iconos',
      timer: 'Temporizador',
      todo: 'Lista de tareas',
      parking: 'Aparcamiento',
      inbox: 'Buzón de notas',
      pad: 'Bloc de notas',
      dotpool: 'Reserva de puntos',
      mood: 'Barómetro de ánimo',
      ranking: 'Clasificación',
      wheel: 'Ruleta de la suerte',
      poll: 'Encuesta',
      table: 'Tabla',
      timeline: 'Línea de tiempo',
      matrix: 'Matriz 2×2',
      mindmap: 'Mapa mental',
      room: 'Sala',
      anonymous: 'Zona anónima',
      image: 'Imagen',
      video: 'Vídeo',
      link: 'Enlace',
    },
    table: {
      column: (n) => `Columna ${n}`,
      row: (n) => `Fila ${n}`,
      unnamed: 'sin nombre',
      name: (columns, columnNames, rows, rowNames) =>
        `Tabla con ${plural('es', columns, { one: '1 columna', other: '# columnas' })}: ${columnNames}` +
        (rows === 0
          ? ''
          : `; ${plural('es', rows, { one: '1 fila', other: '# filas' })}: ${rowNames}`),
      sorted: (count, where) =>
        `${plural('es', count, { one: 'Una nota colocada', other: '# notas colocadas' })} en ${where}`,
      aColumn: 'una columna',
      aRow: 'una fila',
      theColumn: 'la columna',
      theRow: 'la fila',
      added: (name) => `Añadido: ${name}`,
      removed: (name) => `Quitado: ${name}`,
    },
    timeline: {
      milestone: 'Hito',
      phase: 'Fase',
      today: 'Hoy',
      week: (n) => `S${n}`,
      quarter: (n) => `T${n}`,
      scales: {
        day: 'Días',
        week: 'Semanas',
        month: 'Meses',
        quarter: 'Trimestres',
      },
      name: (start, end, milestones, phases) =>
        `Línea de tiempo del ${start} al ${end}, ${plural('es', milestones, { one: '1 hito', other: '# hitos' })}, ${plural('es', phases, { one: '1 fase', other: '# fases' })}`,
      dated: (count, date) =>
        `${plural('es', count, { one: 'Una nota puesta', other: '# notas puestas' })} en el ${date}`,
      settings: 'Ajustes de la línea de tiempo',
      start: 'Inicio',
      end: 'Fin',
      scale: 'Escala',
      milestones: 'Hitos',
      phases: 'Fases',
      addMilestone: 'Añadir hito',
      addPhase: 'Añadir fase',
      noMilestones: 'Aún no hay hitos.',
      noPhases: 'Aún no hay fases.',
      title: 'Título',
      date: 'Fecha',
      from: 'Desde',
      to: 'Hasta',
      lane: 'Carril',
      laneNumber: (n) => `Carril ${n}`,
      remove: (name) => `Quitar ${name}`,
    },
    matrix: {
      templates: {
        effort: {
          name: 'Esfuerzo / valor',
          x: 'Esfuerzo',
          y: 'Valor',
          quadrants: [
            'Victorias rápidas',
            'Grandes apuestas',
            'Rellenos',
            'Pozos de tiempo',
          ],
        },
        urgent: {
          name: 'Urgente / importante',
          x: 'Urgencia',
          y: 'Importancia',
          quadrants: ['Planificar', 'Hacer ya', 'Descartar', 'Delegar'],
        },
        risk: {
          name: 'Probabilidad / impacto',
          x: 'Probabilidad',
          y: 'Impacto',
          quadrants: ['Vigilar', 'Actuar ya', 'Aceptar', 'Reducir'],
        },
        blank: {
          name: 'En blanco',
          x: 'Eje 1',
          y: 'Eje 2',
        },
      },
      where: [
        'arriba a la izquierda',
        'arriba a la derecha',
        'abajo a la izquierda',
        'abajo a la derecha',
      ],
      untitled: 'sin título',
      quadrant: (where, title, count) =>
        `${where}: ${title}, ${plural('es', count, { one: '1 nota adhesiva', other: '# notas adhesivas' })}`,
      name: (x, y, quadrants) =>
        `Matriz 2×2, ${x} hacia la derecha, ${y} hacia arriba; ${quadrants}`,
    },
    comments: {
      refusals: {
        too_many_comments:
          'Este elemento ya tiene tantos comentarios como puede tener.',
        forbidden:
          'Solo quien lo escribió y el propietario del tablero pueden borrar un comentario.',
      },
    },
    announce: {
      wheelPicked: (text) => `La ruleta ha elegido ${text}.`,
      pasted: (count) =>
        plural('es', count, {
          one: '1 elemento pegado.',
          other: '# elementos pegados.',
        }),
      copied: (count) =>
        plural('es', count, {
          one: '1 elemento copiado.',
          other: '# elementos copiados.',
        }),
      imagesNotPasted: 'Las imágenes no se pudieron pegar en este tablero.',
      pastedWithoutImages:
        'Pegado sin las imágenes, que no se pudieron copiar en este tablero.',
      connected: (count) =>
        plural('es', count, {
          one: 'Conectado con una flecha.',
          other: 'Conectados con # flechas.',
        }),
      locked: 'Bloqueado',
      unlocked: 'Desbloqueado',
      deleted: (count) =>
        plural('es', count, { one: 'Borrado', other: '# elementos borrados' }),
      focus: (description, at, of, selected) =>
        `${description}, ${at} de ${of}${selected ? ', seleccionado' : ''}`,
      selected: (count) =>
        plural('es', count, {
          one: 'Seleccionado',
          other: 'Seleccionado, # elementos en total',
        }),
      notSelected: (count) =>
        count === 0
          ? 'No seleccionado'
          : plural('es', count, {
              one: 'No seleccionado, 1 elemento sigue seleccionado',
              other: 'No seleccionado, # elementos siguen seleccionados',
            }),
      aligned: {
        left: 'Alineados a la izquierda',
        centerX: 'Alineados por sus centros horizontales',
        right: 'Alineados a la derecha',
        top: 'Alineados arriba',
        centerY: 'Alineados por sus centros verticales',
        bottom: 'Alineados abajo',
      },
      distributedX: 'Distribuidos horizontalmente',
      distributedY: 'Distribuidos verticalmente',
      imagesPlaced: (count) =>
        plural('es', count, {
          one: 'Imagen colocada',
          other: '# imágenes colocadas',
        }),
      pastedImage: 'Imagen pegada',
      stacked: (count) =>
        plural('es', count, {
          one: 'Una nota apilada',
          other: '# notas apiladas',
        }),
      spread: (count) =>
        plural('es', count, {
          one: '1 nota repartida',
          other: '# notas repartidas',
        }),
      tookTop: 'Nota de arriba sacada de la pila',
      grouped: (count) => `${count} elementos agrupados`,
      ungrouped: 'Desagrupado',
      inboxOffline:
        'El buzón se podrá abrir de nuevo cuando el tablero esté conectado.',
      commentsOffline:
        'Los comentarios se podrán escribir y borrar cuando el tablero esté conectado.',
      commentFailed: 'No se pudo guardar el comentario.',
      inboxFailed: 'No se pudo abrir o cerrar el buzón.',
      timesUp: (label) =>
        label === '' ? 'Se acabó el tiempo' : `Se acabó el tiempo: ${label}`,
      stoppedFollowing: (name) => `Ya no sigues a ${name}.`,
      followsYou: (name) => `${name} sigue tu vista.`,
      tooManyReactions: (count) =>
        `Esta nota ya tiene ${count} reacciones distintas, tantas como puede mostrar.`,
      todoToggled: (text, done) =>
        `${text || 'Entrada'} ${done ? 'hecha' : 'sin hacer'}`,
      chooseFirst: 'Elige primero un emoji o un icono',
      linkPlaced: 'Tarjeta de enlace colocada',
      linkChanged: 'Enlace cambiado',
      videoPlaced: 'Vídeo colocado',
      listFull: (count) => `Una lista tiene como máximo ${count} entradas`,
      chosen: (name) =>
        `${name} elegido. Haz clic en el tablero para colocarlo.`,
      linkCopied: 'Enlace copiado',
      timerRefusals: {
        timer_exists: 'Ya hay un temporizador en marcha.',
        forbidden: 'Solo los editores pueden controlar el temporizador.',
      },
      timerOffline:
        'El temporizador se podrá controlar de nuevo cuando el tablero esté conectado.',
      timersOffline:
        'Los temporizadores se podrán controlar de nuevo cuando el tablero esté conectado.',
      videosOffline:
        'Los vídeos se podrán controlar de nuevo cuando el tablero esté conectado.',
      timerFailed: 'No se pudo cambiar el temporizador.',
      videoFailed: 'No se pudo controlar el vídeo.',
    },
    you: 'Tú',
    reading: {
      locked: (described) => `${described}, bloqueado`,
      noteWithDrawing: (color) =>
        `Nota adhesiva (${color.toLowerCase()}) con dibujo`,
      note: (color) => `Nota adhesiva (${color.toLowerCase()})`,
      shape: (color, shape) => `${shape} (${color.toLowerCase()})`,
      text: 'Texto',
      drawing: (color) => `Dibujo (${color.toLowerCase()})`,
      arrow: 'Flecha',
      line: 'Línea',
      icon: (color, icon) => `Icono «${icon}» (${color.toLowerCase()})`,
      emoji: (emoji) => `Emoji ${emoji}`,
      image: 'Imagen',
      link: (site) => `Enlace a ${site}`,
      video: (provider) => `Vídeo de ${provider}`,
      timer: (color, mode) => `${mode} (${color.toLowerCase()})`,
      centre: 'Centro del mapa mental',
      inName: (mode) => mode.toLowerCase(),
      topic: 'Tema',
      parking: (color) => `Aparcamiento (${color.toLowerCase()})`,
      inbox: (color) => `Buzón de notas (${color.toLowerCase()})`,
      pad: (color) => `Bloc de notas (${color.toLowerCase()})`,
      mood: (count, average, named) =>
        `Barómetro de ánimo, ${named ? 'con nombres' : 'anónimo'}, ${plural('es', count, { one: '1 respuesta', other: '# respuestas' })}${average === null ? '' : `, media ${average} de 100`}`,
      ranking: (color, title, count, first) =>
        `Clasificación (${color.toLowerCase()})${title === '' ? '' : ` «${title}»`}, ${plural('es', count, { one: '1 entrada', other: '# entradas' })}${first === '' ? '' : `, primera: ${first}`}`,
      poll: (question, count, leading, named, closed) =>
        `Encuesta «${question}», ${named ? 'con nombres' : 'anónima'}, ${plural('es', count, { one: '1 voto', other: '# votos' })}${leading === null ? '' : `, en cabeza: ${leading}`}${closed ? ', cerrada' : ''}`,
      dotPool: (colors, named) =>
        `Reserva de puntos (${colors.toLowerCase()}), ${named ? 'con nombres' : 'anónima'}`,
      wheel: (count, pick) =>
        `Ruleta de la suerte, ${plural('es', count, { one: '1 entrada', other: '# entradas' })}${pick === undefined ? '' : `, último resultado: ${pick}`}`,
      dot: (color, name) =>
        `Punto (${color.toLowerCase()})${name === undefined ? '' : ` de ${name}`}`,
      room: (color, name) => `Sala (${color.toLowerCase()}) «${name}»`,
      anonymousArea: (color, name) =>
        `Zona anónima (${color.toLowerCase()}) «${name}»`,
      todo: (color, progress) =>
        `Lista de tareas (${color.toLowerCase()})${progress === '' ? '' : `, ${progress} hechas`}`,
      level: (depth) => `nivel ${depth}`,
      children: (count) =>
        count === 0
          ? 'sin subtemas'
          : plural('es', count, { one: '1 subtema', other: '# subtemas' }),
      folded: (hidden) => `plegado, ${hidden} ocultos`,
      quoted: (kind, text) => `${kind} «${text}»`,
      between: (kind, start, end) => `${kind} entre ${start} y ${end}`,
      fromTo: (kind, start, end) =>
        [kind, start && `desde ${start}`, end && `hasta ${end}`]
          .filter(Boolean)
          .join(' '),
      nothingSelected: 'Nada seleccionado',
      oneSelected: (described) => `${described}, seleccionado`,
      manySelected: (count) => `${count} elementos seleccionados`,
    },
    timer: {
      notStarted: 'sin empezar',
      setTo: (time) => `puesto en ${time}`,
      timesUp: 'se acabó el tiempo',
      left: (time, paused) => `quedan ${time}${paused ? ', en pausa' : ''}`,
      counted: (time, paused) => `${time}${paused ? ', en pausa' : ''}`,
    },
    ranking: {
      mine: 'Mía',
      result: 'Resultado',
      ownHint: 'Arrastra para ordenar tu propio orden',
      sortedCount: (count) =>
        count === 0
          ? 'Nadie ha ordenado todavía'
          : plural('es', count, {
              one: '1 persona ha ordenado',
              other: '# personas han ordenado',
            }),
      sortedBy: (names) => `Ordenado por ${names}`,
      label: (title) =>
        title === '' ? 'Clasificación' : `Clasificación ${title}`,
      editing: (ranking) => `Editando ${ranking}`,
      titleField: 'Título de la clasificación',
      entry: (place) => `Puesto ${place}`,
      emptyEntry: 'Entrada vacía',
      moveHint: 'Arrastra para mover, o Alt + flechas',
      move: (entry) => `Mover ${entry === '' ? 'la entrada' : entry}`,
      frozen: 'Congelada',
      settings: 'Ajustes de la clasificación',
      own: 'Cada persona ordena por su cuenta',
      ownOn:
        'Cada persona ordena su propio orden; la clasificación muestra el resultado.',
      ownOff: 'Todos ordenan una lista común.',
      names: 'Mostrar nombres',
      namesOn: 'El resultado indica quién ha ordenado.',
      namesOff: 'Nadie ve quién ha ordenado cómo.',
      top: 'Puestos destacados',
      fewer: 'Destacar menos puestos',
      more: 'Destacar más puestos',
      freeze: 'Congelar el orden',
      thaw: 'Descongelar el orden',
      showMine: 'Mostrar mi orden',
      showResult: 'Mostrar el resultado',
      unrank: 'Retirar mi orden',
      clear: 'Retirar todos los órdenes',
      addEntry: 'Añadir entrada',
      full: (max) => `Una clasificación admite como máximo ${max} entradas.`,
      moved: (entry, place) =>
        `${entry === '' ? 'Entrada' : entry} movida al puesto ${place}`,
      added: (entry) =>
        `${entry === '' ? 'Nota' : entry} añadida a la clasificación`,
      average: (average) => `puesto medio ${average}`,
    },
    todo: {
      progress: (done, total, hidden) =>
        total === 0
          ? ''
          : `${done} de ${total}` + (hidden > 0 ? ` · ${hidden} ocultas` : ''),
    },
    poll: {
      newQuestion: '¿Pregunta?',
      yes: 'Sí',
      no: 'No',
      votes: (count) =>
        plural('es', count, { one: '1 voto', other: '# votos' }),
      result: (count, percent) =>
        `${plural('es', count, { one: '1 voto', other: '# votos' })}, ${percent}`,
      closed: 'Cerrada',
      votedBy: (names) => `Elegida por ${names}`,
      yourChoice: 'Tu elección',
      settings: 'Ajustes de la encuesta',
      question: 'Pregunta',
      answers: 'Respuestas',
      answer: (n) => `Respuesta ${n}`,
      addAnswer: 'Añadir una respuesta',
      removeAnswer: (n) => `Quitar la respuesta ${n}`,
      multi: 'Varias respuestas por persona',
      names: 'Mostrar quién votó',
      namesOn: 'Cada respuesta muestra quién la eligió.',
      namesOff: 'Nadie ve quién votó qué.',
      hide: 'Ocultar el resultado',
      hideOn: 'Solo se ve el número de votos hasta que muestres el resultado.',
      hideOff: 'Todos ven el resultado mientras se vota.',
      close: 'Cerrar la encuesta',
      open: 'Volver a abrir la encuesta',
      restart: 'Empezar de nuevo',
      yourVote: 'Tu voto',
      closedHint: 'La encuesta está cerrada: nadie puede votar.',
    },
    menu: {
      board: 'Tablero',
      selection: 'Selección',
      selectAll: 'Seleccionar todo',
      selectSeveral: 'Seleccionar varios',
      editLabel: 'Editar el título',
      unparkAll: 'Sacar a todos',
      duplicate: 'Duplicar',
      toFront: 'Traer al frente',
      toBack: 'Enviar al fondo',
      connect: 'Conectar con flechas',
      rotate: 'Girar 90°',
      straighten: 'Enderezar',
      tearOff: 'Arrancar una nota',
      takeDot: 'Tomar un punto',
      stack: 'Apilar',
      takeTop: 'Tomar la nota de arriba',
      spreadRow: 'Repartir en una fila',
      spreadGrid: 'Repartir en una cuadrícula',
      group: 'Agrupar',
      ungroup: 'Desagrupar',
      lock: 'Bloquear',
      unlock: 'Desbloquear',
      delete: 'Borrar',
      align: {
        left: 'Alinear a la izquierda',
        centerX: 'Alinear centros horizontales',
        right: 'Alinear a la derecha',
        top: 'Alinear arriba',
        centerY: 'Alinear centros verticales',
        bottom: 'Alinear abajo',
      },
      distribute: {
        x: 'Distribuir horizontalmente',
        y: 'Distribuir verticalmente',
      },
    },
    bar: {
      colour: 'Color',
      shapeColour: 'Color de la forma',
      timerColour: 'Color del temporizador',
      iconColour: 'Color del icono',
      comments: (count) =>
        count === 0 ? 'Comentarios' : `Comentarios (${count})`,
      editLink: 'Editar enlace',
      playTogether: 'Reproducir para todos',
      dotPool: 'Ajustes de la reserva',
      dotColours: 'Colores de los puntos',
      dotColoursHint: 'Hasta seis.',
      dotNames: 'Mostrar nombres en los puntos',
      dotNamesOn: 'Cada punto muestra quién lo ha puesto.',
      dotNamesOff: 'Nadie ve quién ha puesto cada punto.',
      moodSettings: 'Ajustes del barómetro de ánimo',
      moodMine: 'Tu control',
      moodNotYet: 'Aún sin colocar',
      moodOf: 'de 100',
      moodUnset: 'Quitar mi control',
      moodClear: 'Quitar todos los controles',
      moodNames: 'Mostrar nombres en los controles',
      moodNamesOn: 'Cada control muestra de quién es.',
      moodNamesOff: 'Nadie ve de quién es cada control.',
      moodHint: 'Pulsa la escala para colocar tu control',
      wheelSettings: 'Ajustes de la ruleta',
      wheelEntries: 'Entradas',
      wheelEntriesHint: 'Una por línea, hasta 100.',
      wheelPeople: 'Añadir a las personas del tablero',
      wheelNotes: (count) =>
        plural('es', count, {
          one: 'Añadir la nota adhesiva seleccionada',
          other: 'Añadir las # notas adhesivas seleccionadas',
        }),
      wheelOnce: 'Cada uno solo una vez',
      wheelOnceOn: 'Lo que sale se retira hasta que vuelvas a empezar.',
      wheelOnceOff: 'Cada entrada puede volver a salir.',
      wheelSpin: 'Girar',
      wheelReset: 'Empezar de nuevo',
      wheelLeft: (left, all) => `Quedan ${left} de ${all}`,
      wheelTap: 'Pulsa el centro para girar',
      wheelEmpty: 'Añade entradas para girar',
      wheelAllPicked: 'Ya ha salido todo',
      matrixSettings: 'Ajustes de la matriz',
      matrixTemplate: 'Plantilla',
      matrixTemplateHint:
        'Fija los ejes, los títulos y los colores. Las notas adhesivas se quedan donde están.',
      matrixCounts: 'Mostrar recuento',
      matrixCountsHint:
        'Cada cuadrante muestra cuántas notas adhesivas contiene.',
      textSize: 'Tamaño del texto',
      showDone: 'Mostrar hechas',
      hideDone: 'Ocultar hechas',
      defaultSize: 'Tamaño predeterminado',
      spreadOut: 'Repartir',
      react: 'Reaccionar',
      reactions: 'Reacciones',
      moreEmoji: 'Más emoji…',
      reactWith: 'Reaccionar con un emoji',
      editText: 'Editar el texto',
      mark: 'Marca',
      marks: 'Marcas',
      moreMarks: 'Más emoji e iconos…',
      removeMark: 'Quitar marca',
      markWith: 'Marcar con un emoji o un icono',
      markNames: {
        plus: 'Más',
        minus: 'Menos',
        thumbsUp: 'Pulgar arriba',
        thumbsDown: 'Pulgar abajo',
        check: 'Marca de verificación',
        cross: 'Cruz',
        question: 'Signo de interrogación',
        star: 'Estrella',
        warning: 'Advertencia',
        idea: 'Idea',
      },
    },
    island: {
      boardMenu: ', menú del tablero',
      background: 'Fondo',
      grid: 'Cuadrícula',
      plain: 'Liso',
      timer: 'Temporizador',
      exportImage: 'Exportar como imagen',
      exportPdf: 'Exportar como PDF…',
      resultsPdf: 'Documento de resultados (PDF)…',
      exportFile: 'Exportar como archivo de Boardcraft',
      snapping: 'Ajuste',
      snapGrid: 'Ajustar a la cuadrícula',
      noGrid: 'Este tablero no muestra cuadrícula.',
      snapElements: 'Ajustar a los elementos',
      snapsBoth: 'Se ajusta a la cuadrícula y a los elementos',
      snapsGrid: 'Se ajusta solo a la cuadrícula',
      snapsElements: 'Se ajusta solo a los elementos',
      snapsOff: 'Desactivado',
    },
    history: {
      of: (name) => `Historial de ${name}`,
      back: 'Volver al tablero',
      loading: 'Cargando el historial…',
      empty:
        'Este tablero aún no tiene historial. Empieza con el próximo cambio.',
      gap: 'Mientras el historial estaba desactivado',
      guest: 'Un invitado o una cuenta borrada',
      somebody: 'Alguien',
      title: 'Máquina del tiempo',
      stepBack: 'Paso atrás',
      stepForward: 'Paso adelante',
      pause: 'Pausa',
      play: 'Reproducir',
      step: 'Paso',
      stepOf: (position, total) => `Paso ${position} de ${total}`,
      start: 'Inicio',
      speed: 'Velocidad',
      restore: 'Restaurar este estado',
      restoreTitle: '¿Restaurar este estado?',
      restoreExplained:
        'El tablero quedará como estaba en este paso, para todos.',
    },
    editor: {
      label: 'Título',
      columnName: 'Nombre de la columna',
      rowName: 'Nombre de la fila',
      quadrantTitle: 'Título del cuadrante',
      axisName: 'Nombre del eje',
      list: (title) =>
        title === '' ? 'Lista de tareas' : `Lista de tareas ${title}`,
      editing: (list) => `Editando: ${list}`,
      emptyEntry: 'Entrada vacía',
      listTitle: 'Título de la lista',
      title: 'Título',
      move: (entry) => `Mover ${entry === '' ? 'la entrada' : entry}`,
      dragHint: 'Arrastra para mover, o Alt + flechas',
      entry: (n) => `Entrada ${n}`,
    },
    inbox: {
      underAMinute: 'queda menos de un minuto',
      left: (hours, minutes) =>
        hours === 0
          ? `quedan ${minutes} min`
          : minutes === 0
            ? `quedan ${hours} h`
            : `quedan ${hours} h ${minutes} min`,
      minutes: (n) => `${n} min`,
      hours: (n) => `${n} h`,
      day: '1 día',
      fallbackName: 'buzón de notas',
      closed: 'Cerrado para invitados',
      scan: (left) => `Escanea para enviar una nota · ${left}`,
      howLong: 'Cuánto tiempo',
      openFor: (name, duration) =>
        `Abrir ${name} a invitados durante ${duration}`,
      open: 'Abrir a invitados',
      copyLink: 'Copiar enlace',
      qr: (name) => `Código QR para enviar notas a ${name}`,
      qrClosed: 'Cerrado',
      close: (name) => `Cerrar ${name}`,
    },
    commentsPanel: {
      title: 'Comentarios',
      close: 'Cerrar los comentarios',
      none: 'Aún no hay comentarios.',
      deleteBy: (name) => `Borrar el comentario de ${name}`,
      delete: 'Borrar el comentario',
      write: 'Escribir un comentario',
      placeholder: 'Escribe un comentario…',
      send: 'Comentar',
    },
    parking: {
      lot: 'aparcamiento',
      parkedIn: (lot) => `Aparcado en ${lot}`,
      nobody: 'Aún no ha aparcado nadie',
      count: (done, total) =>
        plural('es', done, {
          one: `# de ${total} ha terminado`,
          other: `# de ${total} han terminado`,
        }),
      parkMe: 'Aparcarme',
      unparkMe: 'Sacarme',
      youUnpark: 'Tú, aparcado: salir',
      away: '(ausente)',
    },
    timerUi: {
      board: 'Temporizador del tablero',
      paused: 'En pausa',
      startedBy: (name) => `Iniciado por ${name}`,
      startedByPrefix: 'Iniciado por ',
      resume: 'Reanudar',
      stop: 'Detener',
      endSound: 'Sonido final',
      dialogDescription: 'Una cuenta atrás que ven todos en este tablero.',
      presets: 'Predefinidos',
      ownTime: 'Tiempo propio',
      minutes: 'Minutos',
      seconds: 'Segundos',
      start: 'Iniciar',
      range: 'Elige un tiempo de 5 segundos a 3 horas.',
      settings: 'Ajustes del temporizador',
      labelExample: 'Grupo A',
      mode: 'Modo',
      time: 'Tiempo',
      resets: 'Un modo o un tiempo nuevo reinicia el temporizador.',
      sound: 'Sonido del temporizador',
      fallbackName: 'temporizador',
      reset: 'Reiniciar',
      addMinute: '+1 min',
      command: (action, label) => `${action}: ${label}`,
    },
    people: {
      reconnecting: 'Reconectando…',
      list: 'Personas en este tablero',
      you: (name) => `${name} (tú)`,
      follow: (name) => `Seguir a ${name}`,
      stopFollowing: (name) => `Dejar de seguir a ${name}`,
      following: (name) => `Siguiendo a ${name}`,
      share: 'Compartir',
    },
    video: {
      name: (title, provider) =>
        title === '' ? `Vídeo de ${provider}` : `${title} (${provider})`,
      play: (name) => `Reproducir ${name}`,
      playTogether: (name) => `Reproducir ${name} para todos`,
      pauseTogether: (name) => `Pausar ${name} para todos`,
      close: (name) => `Cerrar ${name}`,
      together: (name) => `${name}, reproducido para todos`,
      position: (name) => `Posición en ${name}`,
      soundOn: 'Activar el sonido',
      unmute: (name) => `Activar el sonido de ${name}`,
      mute: (name) => `Silenciar ${name}`,
      onlyProviders: 'Solo se pueden mostrar vídeos de YouTube y Vimeo.',
      dialogDescription:
        'Pega un enlace a un vídeo de YouTube o Vimeo. No se carga nada de allí hasta que alguien lo reproduce.',
      link: 'Enlace',
      add: 'Añadir vídeo',
      fileSource: 'archivo de vídeo',
      dialogDescriptionWithFiles:
        'Pega un enlace a un vídeo de YouTube o Vimeo, o sube tu propio archivo MP4 o WebM.',
      orFile: 'O sube un archivo de vídeo',
      chooseFile: 'Archivo de vídeo',
      fileHint: (megabytes: number) =>
        `MP4 o WebM, como máximo ${megabytes} MB. Un fotograma del vídeo será su imagen de vista previa.`,
      upload: 'Subir vídeo',
      uploading: (percent: number) => `Subiendo … ${percent} %`,
      uploadProgress: 'Progreso de la subida',
      tooLarge: (megabytes: number) =>
        `El vídeo es más grande que ${megabytes} MB.`,
      notPlayable:
        'Este navegador no puede reproducir el archivo. Solo se aceptan vídeos MP4 y WebM.',
      cannotPlayHere: 'Este vídeo no se puede reproducir aquí.',
      dropHint: 'Suelta un archivo de vídeo para subirlo',
    },
    link: {
      open: (name) => `Abrir ${name} en una pestaña nueva`,
      openShort: 'Abrir enlace',
      onlyWeb:
        'Solo se pueden añadir direcciones web que empiecen por http:// o https://.',
      dialogDescription:
        'Pega la dirección de una página web. Boardcraft lee una vez su título, su descripción y su imagen de vista previa; tu navegador no carga la página.',
      address: 'Dirección',
      add: 'Añadir enlace',
      editTitle: 'Editar enlace',
      reading: 'Leyendo la página …',
    },
    pdf: {
      title: 'Exportar como PDF',
      paper: 'Papel',
      papers: {
        fit: 'Todo el tablero en una página',
        a4: 'A4',
        a3: 'A3',
        letter: 'Carta',
      },
      orientation: 'Orientación',
      landscape: 'Horizontal',
      portrait: 'Vertical',
      split:
        'El tablero se imprime a su propio tamaño y se reparte en tantas páginas como necesite, 64 como máximo.',
      print: 'Abrir el diálogo de impresión',
      failed: 'No se pudo crear el PDF.',
    },
    picker: {
      emoji: 'Emoji',
      searchEmoji: 'Buscar emoji',
      loadingEmoji: 'Cargando emoji…',
      emojiFailed: 'No se pudieron cargar los emoji.',
      noEmoji: 'No se encontró ningún emoji',
      allEmoji: 'Todos los emoji',
      icons: 'Iconos',
      searchIcons: 'Buscar iconos',
      loadingIcons: 'Cargando iconos…',
      iconsFailed: 'No se pudieron cargar los iconos.',
      noIcon: 'No se encontró ningún icono',
      allIcons: 'Todos los iconos',
      results: 'Resultados',
      recent: 'Recientes',
      reactHint: 'Elige un emoji para reaccionar.',
      markHint: 'Elige un emoji o un icono para el tema.',
      emojiHint: 'Elige un emoji y haz clic en el tablero.',
      iconHint: 'Elige un icono y haz clic en el tablero.',
      place: (emoji) => `Haz clic en el tablero para colocar ${emoji}.`,
      placeQuoted: (icon) => `Haz clic en el tablero para colocar «${icon}».`,
      kind: 'Tipo',
      category: 'Categoría',
      allCategories: 'Todas las categorías',
      opacity: 'Opacidad',
      noFill: 'Sin relleno',
      head: (end) =>
        end === 'start' ? 'Punta al principio' : 'Punta al final',
      none: 'Ninguna',
      style: 'Estilo',
      width: 'Grosor',
      form: 'Forma',
      skinTone: 'Tono de piel',
      skinTones: {
        0: 'Sin tono de piel',
        1: 'Tono de piel claro',
        2: 'Tono de piel claro medio',
        3: 'Tono de piel medio',
        4: 'Tono de piel oscuro medio',
        5: 'Tono de piel oscuro',
      },
    },
    tableControls: {
      'add-column': 'Añadir una columna',
      'add-row': 'Añadir una fila',
      'remove-column': 'Quitar esta columna',
      'remove-row': 'Quitar esta fila',
    },
    mindmap: {
      addChild: 'Añadir un subtema (Tab)',
      addBelow: 'Añadir un tema debajo (Intro)',
    },
    minimap: {
      name: 'Minimapa',
      description:
        'Una vista general de todo el tablero. Al pulsar en él, la vista se mueve allí.',
    },
    words: {
      content: 'Contenido del tablero',
      empty: 'Aún no hay nada en este tablero.',
    },
    canvas: {
      description:
        'El tablero. Los elementos se crean, se mueven y se redimensionan con un puntero. Tab y Mayús+Tab van de un elemento a otro en orden de lectura, y Espacio añade el elemento a la selección o lo quita. Control o Comando con A selecciona todo lo que no está bloqueado. Las flechas mueven la selección, Intro edita su texto, Supr la borra, Control o Comando con Mayús y L la bloquea o desbloquea, y Mayús+F10 o la tecla de menú contextual abre su menú, que la duplica, ordena, alinea y distribuye. Con varios elementos seleccionados, el menú los conecta con flechas en el orden en que se seleccionaron, y Alt+Mayús con una flecha añade una copia conectada junto al único elemento seleccionado. Dos puntos seguidos del nombre de un emoji, e Intro, colocan ese emoji. Sigue una lista de todo lo que hay en el tablero.',
    },
    screen: {
      loading: 'Cargando el tablero…',
      dismiss: 'Cerrar',
      imageFailed: 'No se pudo crear la imagen.',
      notFound: 'Tablero no encontrado',
      notFoundExplained: 'Este tablero no existe o no eres miembro de él.',
    },
    toolbar: {
      twoRows: 'Dos filas',
      twoColumns: 'Dos columnas',
      noRoomForOneRow:
        'Una sola fila no cabe en la ventana, así que la barra de herramientas se queda en dos filas',
      noRoomForOneColumn:
        'Una sola columna no cabe en la ventana, así que la barra de herramientas se queda en dos columnas',
      tools: 'Herramientas',
      move: 'Mover la barra de herramientas',
      moveHint:
        'Arrástrala a cualquier sitio, doble clic para restablecer; las flechas la llevan a un borde',
      more: 'Más herramientas',
      customize: 'Personalizar la barra de herramientas…',
      noteColour: 'Color de la nota adhesiva',
      penColour: 'Color del lápiz',
      penWidth: 'Grosor del lápiz',
      stylusOnly: 'Solo dibuja el lápiz digital',
    },
    zoom: {
      island: 'Historial y zoom',
      undo: 'Deshacer',
      redo: 'Rehacer',
      out: 'Alejar',
      in: 'Acercar',
      reset: 'Volver al 100 %',
      level: (percent) => `Zoom ${percent} %, volver al 100 %`,
    },
    customizer: {
      title: 'Personalizar la barra de herramientas',
      description:
        'Elige qué herramientas están en la barra y en qué orden. Las demás se quedan en el menú «Más herramientas» y conservan sus teclas. Tu elección se guarda con tu cuenta.',
      buttons: 'Botones de la barra de herramientas',
      reset: 'Restablecer',
      saveFailed: 'No se pudo guardar la barra de herramientas.',
      resetFailed: 'No se pudo restablecer la barra de herramientas.',
      isReset: 'La barra de herramientas vuelve a estar como al principio.',
      shown: (name) => `${name} se muestra en la barra de herramientas.`,
      hidden: (name) => `${name} está en el menú «Más herramientas».`,
      show: (name) => `Mostrar ${name} en la barra de herramientas`,
      up: (name) => `Subir ${name}`,
      down: (name) => `Bajar ${name}`,
    },
  },
  guest: {
    closed: 'Este buzón está cerrado',
    closedHint:
      'Pide a las personas del tablero que lo abran de nuevo y escanea el código nuevo.',
    offline: 'Sin conexión',
    offlineHint:
      'Comprueba la conexión de tu móvil y vuelve a cargar la página.',
    sendingAs: (name) =>
      name === '' ? 'Envías sin nombre.' : `Envías como ${name}.`,
    change: 'Cambiar',
    note: 'Tu nota',
    placeholder: 'Escribe una nota…',
    sending: 'Enviando…',
    send: 'Enviar',
    sent: (count) =>
      count === 0
        ? ''
        : plural('es', count, {
            one: '1 nota enviada',
            other: '# notas enviadas',
          }),
    done: 'Hecho',
    name: 'Tu nombre, visible en tus notas (opcional)',
    continue: 'Continuar',
    skip: 'Omitir',
    problems: {
      failed: 'No se pudo enviar la nota. Inténtalo de nuevo.',
      closed: 'Este buzón está cerrado. Tu nota no se envió.',
      tooFast: (seconds) =>
        `No tan rápido: espera ${seconds} segundos y vuelve a enviarla.`,
      inboxFull: 'Este buzón ya no acepta notas.',
      boardFull: 'El tablero está lleno y ya no acepta notas.',
      unreachable: 'Sin conexión. Tu nota sigue aquí; vuelve a enviarla.',
    },
  },
  timer: {
    units: {
      hours: (n) => plural('es', n, { one: '1 hora', other: '# horas' }),
      minutes: (n) => plural('es', n, { one: '1 minuto', other: '# minutos' }),
      seconds: (n) =>
        plural('es', n, { one: '1 segundo', other: '# segundos' }),
    },
  },
  highlight: {
    menu: 'Mostrar a todos',
    sent: 'Mostrado a todos en el tablero',
    title: (name) => `${name} quiere enseñarte algo`,
    count: (count) =>
      plural('es', count, { one: '1 elemento', other: '# elementos' }),
    jump: 'Ir allí',
    dismiss: 'Descartar',
    you: 'Tú',
  },
  bring: {
    actions: (name) => `Acciones para ${name}`,
    one: (name) => `Traer a ${name} a mi vista`,
    everyone: 'Traer a todos a mi vista',
    broughtOne: (name) => `Has traído a ${name} a tu vista.`,
    broughtMany: (count) =>
      plural('es', count, {
        one: 'Has traído a 1 persona a tu vista.',
        other: 'Has traído a # personas a tu vista.',
      }),
    title: (name) => `${name} te ha traído a su vista`,
    hint: 'Sigues su vista hasta que te muevas.',
    back: 'Volver',
    ok: 'OK',
  },
  assistant: {
    today: 'Hoy',
    yesterday: 'Ayer',
    button: 'Asistente de IA',
    close: 'Cerrar el asistente',
    title: 'Asistente de IA',
    clear: 'Nueva conversación',
    name: 'Asistente',
    you: 'Tú',
    log: 'Conversación con el asistente',
    write: 'Describe lo que quieres',
    placeholder: 'Describe lo que quieres en el tablero…',
    send: 'Enviar',
    stop: 'Detener',
    working: 'Trabajando…',
    stopped: 'Detenido.',
    undoHint: 'Deshacer retira una petición entera.',
    setUp:
      'El asistente necesita una clave de API. Guarda una para este tablero en sus ajustes.',
    setUpAction: 'Abrir los ajustes del tablero',
    gone: 'El asistente ya no está disponible en este tablero.',
    privacy: (provider) =>
      `Tus peticiones, las imágenes que adjuntas y el contenido de este tablero, con su chat, sus comentarios y los nombres de las personas que están en él, se envían a ${provider}, que las responde.`,
    privacyOwn: (address) =>
      `Tus peticiones, las imágenes que adjuntas y el contenido de este tablero, con su chat, sus comentarios y los nombres de las personas que están en él, se envían al servidor de IA en ${address}.`,
    privacyKept:
      'Tu conversación se guarda para ti durante 30 días. Solo tú puedes verla; puedes borrarla en cualquier momento.',
    speak: 'Decir tu petición',
    stopSpeaking: 'Terminar la grabación',
    cancelSpeaking: 'Descartar la grabación',
    recording: (time) => `Grabando ${time}`,
    transcribing: 'Transcribiendo lo que has dicho…',
    nothingHeard:
      'No se entendió nada. Inténtalo de nuevo, más cerca del micrófono.',
    noMicrophone:
      'El navegador no deja que Boardcraft use el micrófono. Permítelo para esta página en los ajustes del navegador.',
    sendRightAway: 'Enviar enseguida',
    privacyVoice:
      'Lo que dices se envía como grabación al proveedor que lo transcribe. La grabación no se guarda en ninguna parte de este servidor.',
    clearQuestion: '¿Eliminar esta conversación definitivamente?',
    clearYes: 'Eliminar',
    confirmExpired:
      'Esta pregunta ha caducado. Vuelve a pedirlo si aún quieres eliminar.',
    showOnBoard: 'Mostrar en el tablero',
    buttonBack: 'Volver a la respuesta del asistente',
    starters: {
      greeting: '¡Hola! ¿Qué hacemos en este tablero?',
      greetingReadOnly:
        'Pregunta algo sobre este tablero, por ejemplo «Resume las notas adhesivas». Aquí solo puedes leer, así que el asistente no cambia nada.',
      show: 'Mostrar sugerencias',
      hide: 'Volver a la conversación',
      items: {
        abilities: {
          title: '¿Qué sabes hacer?',
          line: 'Un resumen con ejemplos',
          ask: '¿Qué sabes hacer?',
        },
        retro: {
          title: 'Crear una retrospectiva',
          line: 'Tres columnas con títulos',
          ask: 'Crea una retrospectiva con las columnas «Fue bien», «A mejorar» y «Acciones».',
        },
        brainstorm: {
          title: 'Generar ideas',
          line: 'Notas adhesivas sobre tu tema',
          ask: 'Genera diez ideas como notas adhesivas sobre el tema: ',
        },
        mindMap: {
          title: 'Crear un mapa mental',
          line: 'Temas y ramas sobre un asunto',
          ask: 'Crea un mapa mental sobre: ',
        },
        tidy: {
          title: 'Ordenar el tablero',
          line: 'Agrupar lo que va junto',
          ask: 'Ordena el tablero y agrupa lo que va junto.',
        },
        summaryNote: {
          title: 'Resumir en una nota adhesiva',
          line: 'Los resultados en pocos puntos',
          ask: 'Resume el contenido de este tablero en pocos puntos en una nota adhesiva al lado.',
        },
        selectionSort: {
          title: 'Ordenar la selección',
          line: 'Agrupar las notas seleccionadas por tema',
          ask: 'Ordena por tema las notas adhesivas seleccionadas.',
        },
        selectionMindMap: {
          title: 'Mapa mental de la selección',
          line: 'Las notas seleccionadas como temas',
          ask: 'Crea un mapa mental con las notas adhesivas seleccionadas.',
        },
      },
    },
    abilities: {
      title: 'Lo que sabe hacer el asistente',
      intro: 'Toca un ejemplo para ponerlo en el campo y ajustarlo.',
      back: 'Volver',
      parts: {
        create: {
          title: 'Crear',
          text: 'Notas adhesivas, formas, textos, tablas, mapas mentales, marcos y plantillas enteras.',
          example: 'Crea una retro con tres columnas.',
        },
        format: {
          title: 'Cambiar y dar formato',
          text: 'Colores, tamaños, texto, capas, bloqueos y copias de elementos.',
          example: 'Pon en rojo todas las notas sobre costes.',
        },
        tidy: {
          title: 'Ordenar',
          text: 'Alinear elementos en filas y cuadrículas, u ordenar un tablero entero por tema o color.',
          example: 'Ordena el tablero por colores.',
        },
        summarise: {
          title: 'Resumir',
          text: 'Resultados, puntos abiertos, temas, votos y próximos pasos, aquí o en el tablero.',
          example: 'Resume los resultados en una nota adhesiva.',
        },
        questions: {
          title: 'Responder preguntas',
          text: 'Sobre todo lo que hay en el tablero, con enlaces a los elementos a los que se refiere.',
          example: '¿Qué ideas recibieron más puntos?',
        },
        draw: {
          title: 'Dibujar',
          text: 'Dibujos de líneas con el lápiz: bocetos, garabatos y marcas a mano.',
          example: 'Dibuja un león.',
        },
        workshop: {
          title: 'Dirigir un taller',
          text: 'Temporizadores, votación con puntos, salas de grupos y barómetros de ánimo.',
          example: 'Inicia un temporizador de cinco minutos.',
        },
      },
    },
    suggestions: 'Sugerencias',
    suggest: {
      summary: {
        label: 'Resumir los resultados',
        ask: 'Resume los resultados de este tablero.',
      },
      open: {
        label: '¿Qué sigue abierto?',
        ask: '¿Qué sigue abierto en este tablero?',
      },
      selection: {
        label: 'Resumir la selección',
        ask: 'Resume los elementos seleccionados.',
      },
      themes: {
        label: 'Encontrar los temas',
        ask: 'Encuentra los temas de este tablero.',
      },
      votes: {
        label: '¿Qué dicen los votos?',
        ask: '¿Qué dicen los votos de este tablero?',
      },
      next_steps: {
        label: 'Derivar los próximos pasos',
        ask: 'Deriva los próximos pasos de este tablero.',
      },
      document: {
        label: 'Documento de resultados (PDF)',
        ask: 'Escribe un documento de resultados de este tablero.',
      },
    },
    results: {
      save: 'Guardar como PDF',
      withBoard: 'Con una imagen del tablero',
      boardHeading: 'El tablero',
      meta: (board: string, date: string) => `${board} · ${date}`,
      fallbackTitle: (board: string) => `Resultados de ${board}`,
      failed: 'No se pudo crear el PDF. Inténtalo de nuevo.',
    },
    follow: {
      next_steps: {
        label: 'Crear como lista de tareas',
        ask: 'Crea una lista de tareas con estos próximos pasos.',
      },
      themes: {
        label: 'Ordenar las notas por tema',
        ask: 'Ordena las notas según estos temas.',
      },
      votes: {
        label: 'Marcar los ganadores',
        ask: 'Marca los ganadores en el tablero.',
      },
    },
    copy: 'Copiar',
    copiedAnswer: 'Respuesta copiada',
    putOnBoard: 'Poner en el tablero',
    putDone: 'La respuesta está en el tablero.',
    putCut:
      'La respuesta está en el tablero, acortada a la longitud que puede tener un texto.',
    grantRead: (name, where) =>
      `¿Permitir que el asistente lea «${name}»? Su contenido se envía a ${where}.`,
    grantWrite: (name, where) =>
      `¿Permitir que el asistente lea «${name}» y añada copias allí? Su contenido se envía a ${where}.`,
    grantAllow: 'Permitir',
    grantNotNow: 'Ahora no',
    grantDeclined: (name) => `«${name}» no se ha tocado.`,
    grantExpired: (name) =>
      `La pregunta sobre «${name}» ha caducado. Vuelve a pedirlo.`,
    openBoard: (name) => `Abrir el tablero «${name}»`,
    otherBoardNote: 'Deshacer aquí no retira las copias de otro tablero.',
    privacyBoards:
      'También se envían los nombres de tus otros tableros, su contenido solo cuando lo permites para un tablero.',
    privacyOk: 'Entendido',
    attach: 'Adjuntar imágenes',
    removePicture: (number) => `Quitar la imagen ${number}`,
    pictureAlt: (number) => `Imagen ${number}`,
    tooManyPictures: 'Como máximo cuatro imágenes por petición.',
    pictureUnreadable: 'No se puede leer esta imagen. Prueba con PNG o JPEG.',
    pictures: (count) =>
      plural('es', count, {
        one: '# imagen',
        other: '# imágenes',
      }),
    steps: {
      timerStarted: (time) =>
        time === ''
          ? 'Temporizador iniciado'
          : `Temporizador iniciado: ${time}`,
      timerPaused: 'Temporizador en pausa',
      timerResumed: 'Temporizador reanudado',
      timerLonger: 'Temporizador: un minuto más',
      timerStopped: 'Temporizador detenido',
      timerReset: 'Temporizador restablecido',
      breakoutAssigned: 'Persona asignada a una sala',
      breakoutStarted: (minutes) =>
        minutes === 0
          ? 'Salas de grupo iniciadas'
          : `Salas de grupo iniciadas: ${minutes} min`,
      breakoutEnded: 'Salas de grupo terminadas, todos de vuelta',
      inboxOpened: 'Buzón abierto',
      inboxClosed: 'Buzón cerrado',
      wheelSpun: 'Ruleta de la suerte girada',
      wheelReset: 'Ruleta de la suerte reiniciada',
      highlighted: (count) =>
        plural('es', count, {
          one: '# elemento resaltado para todos',
          other: '# elementos resaltados para todos',
        }),
      chatSent: 'Mensaje de chat enviado',
      commented: 'Comentario añadido',
      breakoutShuffled: (count) =>
        plural('es', count, {
          one: '# persona repartida en las salas',
          other: '# personas repartidas en las salas',
        }),
      dotsPlaced: (count) =>
        plural('es', count, {
          one: '# punto colocado',
          other: '# puntos colocados',
        }),
      peopleBrought: (count) =>
        plural('es', count, {
          one: '# persona traída hasta ti',
          other: '# personas traídas hasta ti',
        }),
      broughtToFront: (count) =>
        plural('es', count, {
          one: '# elemento traído al frente',
          other: '# elementos traídos al frente',
        }),
      copiedHere: (count) =>
        plural('es', count, {
          one: '1 elemento copiado aquí desde otro tablero',
          other: '# elementos copiados aquí desde otro tablero',
        }),
      copiedThere: (count) =>
        plural('es', count, {
          one: '1 elemento copiado a otro tablero',
          other: '# elementos copiados a otro tablero',
        }),
      boardCreated: 'Tablero creado',
      sentToBack: (count) =>
        plural('es', count, {
          one: '# elemento enviado al fondo',
          other: '# elementos enviados al fondo',
        }),
      copied: (count) =>
        plural('es', count, {
          one: '# elemento copiado',
          other: '# elementos copiados',
        }),
      mindMap: (count) =>
        plural('es', count, {
          one: 'Mapa mental creado con # tema',
          other: 'Mapa mental creado con # temas',
        }),
      topics: (count) =>
        plural('es', count, {
          one: '# tema añadido',
          other: '# temas añadidos',
        }),
      sorted: (count) =>
        plural('es', count, {
          one: '# nota adhesiva ordenada en la tabla',
          other: '# notas adhesivas ordenadas en la tabla',
        }),
      table: 'Tabla creada',
      tableChanged: 'Tabla modificada',
      timeline: 'Línea de tiempo creada',
      timelineChanged: 'Línea de tiempo modificada',
      onTimeline: (count) =>
        plural('es', count, {
          one: '# nota adhesiva colocada en la línea de tiempo',
          other: '# notas adhesivas colocadas en la línea de tiempo',
        }),
      sortedIntoMatrix: (count) =>
        plural('es', count, {
          one: '# nota adhesiva ordenada en la matriz',
          other: '# notas adhesivas ordenadas en la matriz',
        }),
      drawingMoved: 'Dibujo movido',
      looked: 'Tablero revisado',
      drawingLabelled: (count) =>
        plural('es', count, {
          one: '# rótulo añadido al dibujo',
          other: '# rótulos añadidos al dibujo',
        }),
      drew: (count) =>
        plural('es', count, {
          one: '# trazo dibujado con el lápiz',
          other: '# trazos dibujados con el lápiz',
        }),
      todo: 'Lista de tareas modificada',
      locked: (count) =>
        plural('es', count, {
          one: '# elemento bloqueado',
          other: '# elementos bloqueados',
        }),
      unlocked: (count) =>
        plural('es', count, {
          one: '# elemento desbloqueado',
          other: '# elementos desbloqueados',
        }),
      read: 'Tablero consultado',
      search: 'Búsqueda en el tablero',
      created: (count) =>
        plural('es', count, {
          one: '# elemento creado',
          other: '# elementos creados',
        }),
      changed: (count) =>
        plural('es', count, {
          one: '# elemento cambiado',
          other: '# elementos cambiados',
        }),
      deleted: (count) =>
        plural('es', count, {
          one: '# elemento eliminado',
          other: '# elementos eliminados',
        }),
      grouped: (count) =>
        plural('es', count, {
          one: '# elemento agrupado',
          other: '# elementos agrupados',
        }),
      ungrouped: 'Elementos desagrupados',
      arranged: (count) =>
        plural('es', count, {
          one: '# elemento colocado',
          other: '# elementos colocados',
        }),
      tidied: (count) =>
        plural('es', count, {
          one: '# elemento ordenado',
          other: '# elementos ordenados',
        }),
      other: 'Trabajo en el tablero',
      failed: 'Un paso no ha funcionado',
    },
    confirm: (count) =>
      plural('es', count, {
        one: 'El asistente quiere eliminar # elemento. ¿Eliminarlo?',
        other: 'El asistente quiere eliminar # elementos. ¿Eliminarlos?',
      }),
    confirmDelete: 'Eliminar',
    confirmKeep: 'Conservar',
    question: {
      recommended: 'Recomendado',
      own: 'Tu propia respuesta',
      send: 'Enviar',
      choose: 'Enviar mi elección',
      answered: (answer) => `Tu respuesta: ${answer}`,
      skipped: 'Omitida: preguntaste otra cosa.',
    },
    deleted: (count) =>
      plural('es', count, {
        one: 'Se ha eliminado # elemento.',
        other: 'Se han eliminado # elementos.',
      }),
    kept: 'No se ha eliminado nada.',
    key: {
      provider: 'Proveedor',
      providers: {
        anthropic: 'Anthropic (Claude)',
        gemini: 'Google Gemini',
        openai: 'OpenAI',
        mistral: 'Mistral',
        openrouter: 'OpenRouter',
        custom: 'Servidor propio (compatible con OpenAI)',
      },
      address: 'Dirección del servidor',
      addressHint:
        'Donde el servidor ofrece la API de OpenAI, por ejemplo Ollama. El contenido de los tableros se queda entonces en tus propios sistemas.',
      key: 'Clave de API',
      keyHint:
        'Se guarda cifrada y no se vuelve a mostrar. Las peticiones se facturan a esta clave.',
      keyOptional: 'Solo si tu servidor pide una.',
      model: 'Modelo de IA',
      noModels:
        'El servidor no indica ningún modelo. Escribe el nombre del modelo.',
      check: 'Comprobar la clave',
      store: 'Guardar la clave',
      replace: 'Sustituir la clave',
      remove: 'Quitar la clave',
      stored: (provider, lastFour) =>
        lastFour === ''
          ? `Hay una clave guardada para ${provider}.`
          : `Hay una clave guardada para ${provider}. Termina en ${lastFour}.`,
      noEncryption:
        'Este servidor todavía no puede guardar claves de API. Su administrador tiene que definir antes BOARDCRAFT_ENCRYPTION_KEY.',
    },
    settings: {
      title: 'Asistente de IA',
      explained:
        'Quien está en este tablero describe lo que quiere, y el asistente lee y cambia el tablero por esa persona. Nunca tiene más permisos que quien pregunta.',
      enabled: 'Asistente en este tablero',
      on: 'El asistente está activado en este tablero.',
      off: 'El asistente está desactivado en este tablero.',
      usesServerKey:
        'Este tablero usa la clave de API del servidor. Con una clave propia, el tablero tiene sus propios límites.',
      noKey:
        'Todavía no hay ninguna clave de API guardada, así que el asistente no se puede usar.',
      ownKey: 'Este tablero usa una clave de API propia.',
      boardKeysOff:
        'El administrador de este servidor no deja que los tableros guarden claves propias.',
      personLimit: 'Peticiones por persona y día',
      boardLimit: 'Peticiones en este tablero por día',
      limitHint:
        'Los dos límites protegen los costes de tu clave. Con 0 nadie puede preguntar.',
      usedToday: (count) =>
        plural('es', count, {
          one: '# petición hoy en este tablero.',
          other: '# peticiones hoy en este tablero.',
        }),
    },
    admin: {
      title: 'Asistente de IA en los tableros',
      description:
        'Un panel en cada tablero donde la gente describe lo que quiere. Necesita una clave de API de un proveedor de IA: una para todo el servidor o una por tablero.',
      enabled: 'Ofrecer el asistente',
      enabledHint: 'Desactivado, ningún tablero muestra el asistente.',
      boardKeys: 'Los tableros pueden guardar su propia clave',
      boardKeysHint:
        'Los propietarios guardan una clave en los ajustes del tablero y pagan ellos sus peticiones.',
      forAllBoards: 'Usar la clave del servidor en todos los tableros',
      forAllBoardsHint:
        'Los tableros sin clave propia usan la clave de abajo. Desactivado, solo los tableros con clave propia tienen el asistente.',
      speech: 'Servicio de voz',
      speechHint:
        'Transcribe las peticiones habladas en los tableros cuyo proveedor no admite voz, como Claude. Los tableros con Gemini, OpenAI o Mistral usan su propia clave.',
      speechModelHint:
        'El modelo que transcribe la voz, por ejemplo gpt-4o-mini-transcribe, voxtral-mini-latest, whisper-1 o un modelo de Gemini.',
      speechStore: 'Guardar el servicio de voz',
      speechRemove: 'Quitar el servicio de voz',
      speechStored: (provider, model) =>
        `La voz la transcribe ${provider} con el modelo ${model}.`,
      serverKey: 'Clave del servidor',
      keepConversations: 'Guardar las conversaciones con el asistente',
      keepConversationsHint:
        'Se guardan cifradas durante 30 días y solo las ve la propia persona. Desactivado, una conversación termina con la pestaña del navegador.',
      keepConversationsOff:
        'Al desactivarlo se eliminan todas las conversaciones guardadas.',
      keepConversationsOffYes: 'Desactivar y eliminar',
      readsImages: 'El modelo lee imágenes',
      readsImagesHint:
        'Para un servidor propio: se pueden adjuntar imágenes y el asistente mira las imágenes de un tablero. Actívalo solo si el modelo puede ver.',
      dailyLimit: 'Peticiones por persona y día',
      dailyLimitHint:
        'Con la clave del servidor, contadas entre todos los tableros.',
      month: (requests, input, output) =>
        `Este mes con la clave del servidor: ${requests} peticiones, ${input} tokens leídos, ${output} tokens escritos.`,
    },
  },
  chat: {
    button: 'Chat',
    close: 'Cerrar el chat',
    title: 'Chat',
    none: 'Aún no hay mensajes. ¡Saluda!',
    you: 'Tú',
    write: 'Escribir un mensaje',
    placeholder: 'Escribe un mensaje…',
    send: 'Enviar',
    hint: 'Intro envía, Mayús+Intro crea una línea nueva.',
    delete: 'Eliminar mensaje',
    deleteBy: (name) => `Eliminar mensaje de ${name}`,
    newMessages: 'Mensajes nuevos',
    older: 'Cargando mensajes anteriores…',
    log: 'Mensajes del chat',
    unread: (count) =>
      plural('es', count, {
        one: 'Chat, # mensaje nuevo',
        other: 'Chat, # mensajes nuevos',
      }),
    arrived: (name) => `Nuevo mensaje de ${name} en el chat`,
    offline: 'El chat volverá a funcionar cuando vuelva la conexión.',
    failed: 'No se pudo enviar el mensaje.',
    refusals: {
      chat_too_fast: 'Escribes rápido. Espera un momento y vuelve a enviar.',
      forbidden:
        'Solo quien lo escribió y el propietario del tablero pueden eliminar un mensaje.',
      invalid_chat: 'Un mensaje tiene de 1 a 1000 caracteres.',
    },
  },
  live: {
    button: 'Enviar una reacción',
    row: 'Reacciones para todos en el tablero',
    you: 'Tú',
    names: [
      'Pulgar arriba',
      'Corazón',
      'Aplausos',
      'Risa',
      'Sorpresa',
      'Celebrar',
    ],
  },
  boardView: {
    showEverything: 'Mostrar todo',
  },
  miroImport: {
    button: 'Importar desde Miro',
    title: 'Importar un tablero desde Miro',
    intro:
      'Pega el enlace de un tablero de Miro. Boardcraft crea con él un tablero nuevo tuyo; el tablero de Miro queda como está.',
    link: 'Enlace del tablero de Miro',
    linkPlaceholder: 'https://miro.com/app/board/…',
    access: 'Acceso a Miro',
    connect: 'Conectar Miro',
    connectHint:
      'Miro te pide que permitas a Boardcraft leer tus tableros. El acceso solo se usa para esta importación.',
    connected: 'Miro está conectado.',
    connectFailed:
      'No se pudo conectar Miro. Inténtalo de nuevo o usa un token.',
    connectUnavailable:
      'La conexión con Miro no está configurada en esta instancia. Usa un token.',
    orToken: 'Usar un token de Miro en su lugar',
    token: 'Token de acceso de Miro',
    tokenHint:
      'En Miro, abre los ajustes de tu perfil y luego «Your apps». Crea una app con el permiso boards:read, instálala en tu equipo y copia su token de acceso. Solo se usa para esta importación y no se guarda.',
    start: 'Importar',
    reading: (done, total) =>
      total > 0
        ? `Leyendo el tablero… ${done} de ${total} elementos`
        : 'Leyendo el tablero…',
    pictures: (done, total) => `Copiando imágenes… ${done} de ${total}`,
    saving: 'Creando el tablero…',
    background:
      'Puedes cerrar esta ventana. El tablero nuevo aparecerá en tu resumen cuando esté listo.',
    done: (name, count) =>
      plural('es', count, {
        one: `«${name}» se importó con # elemento.`,
        other: `«${name}» se importó con # elementos.`,
      }),
    skipped: 'Omitidos:',
    kinds: {
      document: 'documentos',
      embed: 'contenido incrustado',
      image: 'imágenes que no se pudieron copiar',
      connector: 'flechas sin sus dos extremos',
      preview: 'vistas previas de enlaces',
      mindmap_node: 'temas de mapas mentales',
      doc_format: 'docs',
      data_table_format: 'tablas',
      invalid: 'elementos que no cumplían las reglas',
      other: 'otros elementos',
    },
    frames: 'Los marcos se convirtieron en rectángulos con su título encima.',
    open: 'Abrir el tablero',
    again: 'Importar otro tablero',
    errors: {
      miro_link_invalid: 'Esto no es el enlace de un tablero de Miro.',
      miro_not_connected: 'Conecta Miro o pega un token de Miro primero.',
      miro_access_denied:
        'Miro no aceptó el acceso. Revisa el token o vuelve a conectar Miro.',
      miro_board_not_found:
        'Miro no permitió el acceso a este tablero. Revisa el enlace y si puedes abrir el tablero en Miro.',
      miro_unavailable: 'No se puede acceder a Miro. Inténtalo más tarde.',
      miro_board_too_large:
        'El tablero de Miro tiene más de 5000 elementos, más de los que cabe en un tablero aquí.',
      miro_import_running:
        'Ya hay una importación desde Miro en curso. Espera a que termine.',
      miro_import_disabled:
        'La importación desde Miro está desactivada en esta instancia.',
      miro_import_failed:
        'La importación no funcionó. No se creó nada. Inténtalo de nuevo.',
      images_unavailable:
        'Esta instancia no tiene almacenamiento para imágenes.',
    },
    admin: {
      title: 'Importar desde Miro',
      description:
        'Cualquiera puede convertir sus tableros de Miro en tableros de Boardcraft.',
      allow: 'Permitir importar desde Miro',
      hint: 'Se pega un token de Miro, o se conecta Miro con un clic cuando hay una app de Miro configurada.',
      oauthOn: 'Hay una app de Miro configurada: se puede conectar Miro.',
      oauthOff:
        'No hay ninguna app de Miro configurada. Define BOARDCRAFT_MIRO_CLIENT_ID y BOARDCRAFT_MIRO_CLIENT_SECRET para poder conectar Miro.',
    },
    log: (on) =>
      on ? 'Importación de Miro activada' : 'Importación de Miro desactivada',
  },
  textFormat: {
    title: 'Formato del texto',
    style: 'Estilo',
    bold: 'Negrita',
    italic: 'Cursiva',
    underline: 'Subrayado',
    strike: 'Tachado',
    align: 'Alineación horizontal',
    left: 'Alinear a la izquierda',
    center: 'Centrar',
    right: 'Alinear a la derecha',
    valign: 'Alineación vertical',
    top: 'Arriba',
    middle: 'En medio',
    bottom: 'Abajo',
    font: 'Fuente',
    fonts: {
      sans: 'Sin serifa',
      serif: 'Con serifa',
      mono: 'Monoespaciada',
      hand: 'Manuscrita',
    },
    size: 'Tamaño',
    sizes: {
      s: 'Pequeño',
      m: 'Mediano',
      l: 'Grande',
      xl: 'Muy grande',
    },
  },
  floatingPanel: {
    move: 'Mover el panel',
    resize: 'Cambiar el tamaño del panel',
    reset: 'Volver al borde',
  },
}
