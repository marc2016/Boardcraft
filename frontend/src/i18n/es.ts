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
      invalid_language: 'Este idioma no está disponible.',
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
    },
    toolbar: {
      title: 'Barra de herramientas',
      description:
        'Qué herramientas muestra la barra de herramientas de un tablero y en qué orden. Las demás quedan en el menú «Más herramientas» y conservan sus teclas. Se guarda con tu cuenta.',
    },
    assistants: {
      title: 'Asistentes',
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
}
