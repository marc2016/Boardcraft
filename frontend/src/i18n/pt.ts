import type { Messages } from './en'
import { plural } from './plural'

/*
 * Português (de Portugal), tratando por tu.
 * Termos: board → quadro, sticky note → nota adesiva, element → elemento,
 * folder → pasta, template → modelo, member → membro, guest → convidado,
 * toolbar → barra de ferramentas, owner/editor/viewer → proprietário/editor/leitor,
 * passkey → chave de acesso, sign in → iniciar sessão.
 */
export const messages: Messages = {
  nav: {
    allBoards: 'Todos os quadros',
    recent: 'Recentes',
    shared: 'Partilhados comigo',
    trash: 'Lixo',
    templates: 'Modelos',
    settings: 'Definições',
    admin: 'Administração',
  },
  shell: {
    accountMenu: (name) => `${name}, conta`,
    signOut: 'Terminar sessão',
    mainNavigation: 'Navegação principal',
    navigation: 'Navegação',
    openNavigation: 'Abrir a navegação',
    closeNavigation: 'Fechar a navegação',
  },
  versions: {
    webApp: 'Aplicação web',
    server: 'Servidor',
    differ: 'as versões são diferentes',
    version: 'Versão',
  },
  common: {
    cancel: 'Cancelar',
    close: 'Fechar',
    remove: 'Remover',
    loading: 'A carregar…',
    tryAgain: 'Tentar de novo',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed: 'Não foi possível copiar. Seleciona a ligação e copia-a.',
  },
  auth: {
    signIn: 'Iniciar sessão',
    register: 'Registar',
    email: 'Endereço de e-mail',
    password: 'Palavra-passe',
    name: 'Nome',
    nameHint: 'Visível para as pessoas com quem trabalhas.',
    passwordHint: 'Pelo menos 10 caracteres.',
    accountDeleted: 'A tua conta foi eliminada.',
    confirmationSentAgain:
      'Se este endereço estiver à espera de confirmação, enviámos uma nova ligação.',
    sendLinkAgain: 'Enviar a ligação de novo',
    forgotPasswordLink: 'Esqueceste a palavra-passe?',
    or: 'ou',
    signInWithPasskey: 'Iniciar sessão com uma chave de acesso',
    signInWith: (provider) => `Iniciar sessão com ${provider}`,
    noAccountYet: 'Ainda não tens conta?',
    haveAccount: 'Já tens conta?',
    backToSignIn: 'Voltar a iniciar sessão',
    confirmYourEmail: 'Confirma o teu endereço de e-mail',
    linkSentTo: [
      'Enviámos uma ligação para ',
      '. Abre-a para concluíres o registo.',
    ],
    passkeyCancelled:
      'Não foi criada nenhuma conta. Tenta de novo ou usa antes uma palavra-passe.',
    createAccount: 'Criar conta',
    createAccountWithPasskey: 'Criar conta com uma chave de acesso',
    usePasskeyInstead: 'Usar antes uma chave de acesso',
    usePasswordInstead: 'Usar antes uma palavra-passe',
    passkeyExplained:
      'Inicias sessão com a impressão digital, o rosto ou o PIN do teu dispositivo. Sem palavra-passe.',
    forgotPassword: 'Palavra-passe esquecida',
    noEmailDelivery:
      'Esta instância não envia e-mails. Pede a um administrador desta instância uma ligação para definires uma nova palavra-passe.',
    resetLinkSent:
      'Se existir uma conta com este endereço, enviámos uma ligação para definires uma nova palavra-passe. É válida durante uma hora.',
    forgotPasswordExplained:
      'Escreve o endereço de e-mail da tua conta. Enviamos-te uma ligação para definires uma nova palavra-passe.',
    sendLink: 'Enviar ligação',
    setNewPassword: 'Definir uma nova palavra-passe',
    askForNewLink: 'Pedir uma nova ligação',
    passwordChanged:
      'A tua palavra-passe foi alterada. Inicia sessão com a nova.',
    newPassword: 'Nova palavra-passe',
    setPassword: 'Definir palavra-passe',
    confirmation: 'Confirmação do endereço de e-mail',
    confirming: 'A confirmar…',
    confirmed: 'O teu endereço de e-mail está confirmado.',
    goToBoardcraft: 'Ir para o Boardcraft',
    signInFaster: 'Inicia sessão mais depressa da próxima vez',
    signInFasterExplained:
      'Com uma chave de acesso inicias sessão com a impressão digital, o rosto ou o PIN do teu dispositivo em vez da palavra-passe. Também podes fazê-lo mais tarde nas definições.',
    setUpPasskey: 'Configurar uma chave de acesso',
    notNow: 'Agora não',
  },
  passkeyName: {
    iPhone: 'iPhone ou iPad',
    android: 'dispositivo Android',
    windows: 'PC Windows',
    linux: 'PC Linux',
    on: (system) => `Chave de acesso em ${system}`,
    passkey: 'Chave de acesso',
  },
  notFound: {
    title: 'Página não encontrada',
    text: 'Ainda não há nada neste endereço.',
    back: 'Voltar a todos os quadros',
  },
  update: {
    available: 'Há uma nova versão do Boardcraft.',
    availableOffline:
      'Há uma nova versão do Boardcraft. As tuas alterações ainda não estão guardadas; a página recarrega quando a ligação voltar.',
    reload: {
      idle: 'Recarregar agora',
      saving: 'A guardar…',
      offline: 'À espera da ligação…',
    },
    close: 'Fechar o aviso de atualização',
  },
  errors: {
    unreachable: 'Servidor inacessível. Tenta de novo daqui a pouco.',
    serverNotReachable: 'Servidor inacessível',
    fallback: 'Algo correu mal. Tenta de novo.',
    tooManyAttempts: (minutes) =>
      plural('pt', minutes, {
        one: 'Demasiadas tentativas. Tenta de novo daqui a # minuto.',
        other: 'Demasiadas tentativas. Tenta de novo daqui a # minutos.',
      }),
    invalidLinkLong:
      'Esta ligação já não é válida. Uma ligação funciona uma vez e durante um tempo limitado.',
    codes: {
      invalid_credentials:
        'O endereço de e-mail ou a palavra-passe estão errados.',
      email_in_use: 'Já existe uma conta com este endereço de e-mail.',
      invalid_email: 'Escreve um endereço de e-mail válido.',
      password_too_short:
        'A palavra-passe precisa de pelo menos 10 caracteres.',
      registration_closed: 'O registo está fechado nesta instância.',
      email_unconfirmed:
        'Confirma primeiro o teu endereço de e-mail: abre a ligação que te enviámos.',
      invalid_link: 'Esta ligação já não é válida.',
      wrong_password: 'A palavra-passe atual está errada.',
      last_sign_in_method:
        'É a única forma de iniciares sessão na tua conta. Adiciona outra primeiro.',
      oidc_unavailable:
        'O serviço de início de sessão está inacessível de momento.',
      oidc_failed:
        'Não foi possível iniciar sessão através do fornecedor. Tenta de novo.',
      oidc_no_email:
        'O fornecedor não indicou um endereço de e-mail, de que o Boardcraft precisa.',
      oidc_account_exists:
        'Já existe uma conta com este endereço de e-mail. Inicia sessão nela e liga o fornecedor nas definições.',
      no_such_account:
        'Não há nenhuma conta com este endereço de e-mail. Envia antes uma ligação de convite.',
      already_member: 'Esta pessoa já é membro do quadro.',
      invitation_invalid: 'Esta ligação de convite já não é válida.',
      forbidden: 'A tua função não o permite.',
      account_disabled:
        'Esta conta está desativada. Fala com um administrador desta instância.',
      own_account: 'Não é possível fazer isto à tua própria conta.',
      confirmation_mismatch:
        'Escreve o endereço de e-mail da tua conta para confirmar.',
      last_administrator:
        'És o último administrador. Torna primeiro outra pessoa administrador.',
      no_such_member: 'Esta pessoa já não é membro do quadro.',
      invalid_description: 'Uma descrição tem no máximo 500 caracteres.',
      template_exists: 'Este quadro já é um modelo. Atualiza antes o modelo.',
      source_gone:
        'O quadro de onde veio este modelo já não existe ou já não é teu.',
      own_template: 'Não podes avaliar o teu próprio modelo.',
      template_gone: 'Este modelo já não existe.',
      oidc_connected_elsewhere:
        'Esta conta do fornecedor já está ligada a outra conta Boardcraft.',
      image_too_large: 'A imagem tem mais de 10 MB.',
      unsupported_image:
        'Só se podem pôr num quadro imagens PNG, JPEG, GIF, WebP e SVG.',
      images_unavailable: 'Esta instância não tem armazenamento para imagens.',
      image_not_stored: 'Não foi possível guardar a imagem. Tenta mais tarde.',
      not_a_video: 'Só se podem mostrar vídeos do YouTube e do Vimeo.',
      video_unavailable: 'Este vídeo não é público.',
      videos_off: 'Os vídeos estão desativados nesta instância.',
      invalid_language: 'Este idioma não está disponível.',
    },
  },
  roles: {
    owner: 'Proprietário',
    editor: 'Editor',
    viewer: 'Leitor',
  },
  join: {
    loading: 'A carregar o convite…',
    invalid: 'Esta ligação de convite já não é válida',
    invalidExplained:
      'Foi revogada, ou o quadro já não existe. Pede uma nova ligação a quem é proprietário do quadro.',
    goToBoards: 'Ir para os teus quadros',
    alreadyMember: 'Já és membro de',
    openBoard: 'Abrir quadro',
    invites: (owner) => `${owner} convida-te para o quadro`,
    upgrade: (current, offered) => {
      const role = { owner: 'proprietário', editor: 'editor', viewer: 'leitor' }
      return `És ${role[current]} deste quadro. Esta ligação torna-te ${role[offered]}.`
    },
    asRole: {
      editor: 'Como editor podes editar o quadro.',
      viewer: 'Como leitor podes ver o quadro.',
    },
    join: 'Juntar-me ao quadro',
  },
  connect: {
    expired: 'Este pedido expirou',
    expiredText:
      'Volta a iniciar a ligação na aplicação que te enviou para aqui.',
    kicker: 'Ligar um assistente',
    wants: (name: string) => `${name} quer usar os teus quadros`,
    checked: (host: string) => `O nome é confirmado por ${host}.`,
    unchecked:
      'A aplicação deu este nome a si própria; o Boardcraft não o pode confirmar.',
    returnsTo: 'Se aceitares, voltas a',
    mayAs: (name: string) => `Como ${name}, pode:`,
    read: 'Ver os quadros que podes abrir e tudo o que contêm',
    write:
      'Criar, alterar, mover e eliminar elementos nos quadros que podes editar',
    offline: 'Manter-se ligada até a desligares',
    limits:
      'Nunca tem mais permissões do que tu num quadro. Podes desligá-la a qualquer momento nas definições.',
    allow: 'Permitir',
    deny: 'Recusar',
  },
  settings: {
    language: {
      title: 'Idioma',
      description:
        'O idioma do Boardcraft e dos e-mails que te envia. Guardado com a tua conta.',
      browser: 'Como o navegador',
    },
    profile: {
      title: 'Perfil',
      description:
        'A tua fotografia e o teu nome como os outros os veem, e o endereço com que inicias sessão.',
      changePicture: 'Mudar fotografia',
      choosePicture: 'Escolher fotografia',
      removePicture: 'Remover fotografia',
      pictureHint:
        'Mostrada em vez das tuas iniciais, por exemplo nos quadros onde estás.',
      nameSaved: 'O teu nome foi guardado.',
      saveName: 'Guardar nome',
      emailChanged: 'O teu endereço de e-mail foi alterado.',
      emailLinkSent: [
        'Enviámos uma ligação para ',
        '. O teu endereço muda quando a abrires.',
      ],
      passwordNeeded: 'Necessária para mudar o endereço de e-mail.',
      changeEmail: 'Mudar endereço de e-mail',
    },
    picture: {
      title: 'Fotografia de perfil',
      explained:
        'Arrasta a fotografia ou usa as setas para escolher o que se vê; amplia com o controlo deslizante, a roda ou + e −. Os outros veem-na num círculo.',
      notAnImage:
        'Este ficheiro não pode ser mostrado como imagem. Escolhe uma imagem PNG, JPEG, GIF ou WebP.',
      section: 'Parte da fotografia',
      zoom: 'Zoom',
      save: 'Guardar fotografia',
      cannotCrop: 'Este navegador não consegue recortar a fotografia.',
      notSaved: 'Não foi possível guardar a fotografia. Tenta de novo.',
    },
    password: {
      title: 'Palavra-passe',
      descriptionWith:
        'Mudar a palavra-passe termina a tua sessão nos outros dispositivos.',
      descriptionWithout:
        'A tua conta ainda não tem palavra-passe. Com uma também podes iniciar sessão sem as outras formas.',
      changed: 'A tua palavra-passe foi alterada.',
      removed: 'A tua palavra-passe foi removida.',
      current: 'Palavra-passe atual',
      change: 'Mudar palavra-passe',
      removeHint:
        'Com uma chave de acesso ou o serviço de início de sessão não precisas de palavra-passe.',
      remove: 'Remover palavra-passe',
      removeTitle: 'Remover a tua palavra-passe?',
      removeExplained:
        'Passas a iniciar sessão só com uma chave de acesso ou o serviço de início de sessão, e a tua sessão termina nos outros dispositivos. Podes voltar a definir uma palavra-passe a qualquer momento.',
    },
    passkeys: {
      title: 'Chaves de acesso',
      description:
        'Inicia sessão com a impressão digital, o rosto ou o PIN do teu dispositivo em vez da palavra-passe.',
      none: 'Ainda não tens chaves de acesso.',
      list: 'As tuas chaves de acesso',
      added: (when) => `Adicionada ${when}`,
      lastUsed: (when) => `última utilização ${when}`,
      removeNamed: (name) => `Remover ${name}`,
      unsupported: 'Este navegador não suporta chaves de acesso.',
      newName: 'Nome da nova chave de acesso',
      newNameHint:
        'Ajuda-te a distinguir as tuas chaves de acesso, por exemplo pelo dispositivo.',
      add: 'Adicionar uma chave de acesso',
      removeTitle: 'Remover esta chave de acesso?',
      removeExplained: (name) =>
        `«${name}» deixa de servir para iniciar sessão. A chave fica no teu dispositivo até a apagares lá.`,
      removeConfirm: 'Remover chave de acesso',
    },
    oidc: {
      description: (provider) =>
        `Iniciar sessão no Boardcraft através de ${provider}.`,
      disconnected: (provider) => `${provider} já não está ligado.`,
      connected: (provider) => `${provider} está agora ligado.`,
      isConnected: 'Ligado à tua conta.',
      isNotConnected: 'Não ligado à tua conta.',
      disconnect: 'Desligar',
      connect: 'Ligar',
    },
    appearance: {
      title: 'Aspeto',
      description: 'O aspeto do Boardcraft neste navegador.',
      scheme: 'Esquema de cores',
      schemes: {
        light: 'Claro',
        dark: 'Escuro',
        system: 'Como o sistema',
      },
      schemeHint:
        'Os quadros continuam papel claro em ambos, para que o que se desenha neles pareça igual para todos.',
      glass: 'Efeito vidro',
      glassHint:
        'As superfícies são translúcidas e deixam ver a prancheta de desenho.',
      glassOverride:
        'O teu sistema pede menos transparência, por isso o efeito vidro fica desligado.',
    },
    toolbar: {
      title: 'Barra de ferramentas',
      description:
        'Que ferramentas a barra de ferramentas de um quadro mostra, e por que ordem. As outras ficam no menu «Mais ferramentas» e mantêm as suas teclas. Guardado com a tua conta.',
    },
    assistants: {
      title: 'Assistentes',
      description:
        'Deixa assistentes de IA como o Claude ler e editar os teus quadros, com as tuas permissões.',
      off: 'A administração desativou os assistentes.',
      address: 'Endereço do servidor MCP',
      howTo:
        'Adiciona este endereço como conector personalizado no Claude, ou como servidor MCP remoto noutro assistente. Inicias sessão aqui e escolhes o que pode fazer. Para assistentes que não conseguem iniciar sessão, cria um token abaixo e envia-o como',
      warning:
        'O texto num quadro pode tentar conduzir um assistente. Liga apenas assistentes em que confias e prefere «Só leitura» quando basta.',
      apps: 'Aplicações ligadas',
      noApps: 'Nenhuma aplicação está ligada.',
      appLine: (access: string, connected: string, lastUsed: string) =>
        `${access} · ligada a ${connected} · última utilização ${lastUsed}`,
      disconnectNamed: (name: string) => `Desligar ${name}`,
      disconnect: 'Desligar',
      tokens: 'Tokens de acesso',
      noTokens: 'Não tens tokens de acesso.',
      expires: (date: string) => `expira a ${date}`,
      expired: (date: string) => `expirou a ${date}`,
      neverExpires: 'não expira',
      lastUsed: (date: string) => `última utilização ${date}`,
      neverUsed: 'nunca usado',
      revokeNamed: (name: string) => `Revogar ${name}`,
      revoke: 'Revogar',
      readOnly: 'Só leitura',
      readWrite: 'Leitura e edição',
      newToken: 'Novo token de acesso',
      name: 'Nome do novo token',
      nameHint: 'Onde o usas, por exemplo «Claude Code no meu portátil».',
      access: 'O que pode fazer',
      expiry: 'Expira após',
      days30: '30 dias',
      days90: '90 dias',
      year: 'Um ano',
      never: 'Nunca',
      create: 'Criar token',
      createdTitle: 'Copia o teu novo token',
      createdText:
        'Só é mostrado esta vez. Guarda-o como uma palavra-passe: quem o tiver pode trabalhar nos teus quadros.',
      done: 'Concluído',
      revokeTitle: 'Revogar este token?',
      disconnectTitle: (name: string) => `Desligar ${name}?`,
      endText: (name: string) =>
        `«${name}» deixa de ter acesso aos teus quadros, a partir de agora.`,
      revokeToken: 'Revogar token',
    },
    about: {
      title: 'Acerca de',
      product: 'Produto',
      productName: 'Boardcraft, um quadro branco colaborativo em tempo real',
      differ: 'A aplicação web e o servidor têm versões diferentes.',
      commit: 'Commit',
    },
    deleteAccount: {
      title: 'Eliminar conta',
      description: 'Elimina a tua conta e deixa esta instância de vez.',
      open: 'Eliminar conta…',
      confirmTitle: 'Eliminar a tua conta?',
      explained:
        'Deixas de poder iniciar sessão e és removido de todos os quadros. O que puseste nos quadros de outras pessoas fica lá. Não é possível anular.',
      looking: 'A ver os teus quadros…',
      lastAdministrator:
        'És o último administrador desta instância. Torna primeiro outra pessoa administrador, para que a instância mantenha um.',
      handedOver: (count) =>
        plural('pt', count, {
          one: '1 quadro que partilhas com outras pessoas passa para um dos seus membros: um editor se houver, senão um leitor.',
          other:
            '# quadros que partilhas com outras pessoas passam para um dos seus membros: um editor se houver, senão um leitor.',
        }),
      deleted: (count) =>
        plural('pt', count, {
          one: '1 quadro que só tu usas ou que está no lixo é eliminado de vez.',
          other:
            '# quadros que só tu usas ou que estão no lixo são eliminados de vez.',
        }),
      noBoards: 'Não tens quadros teus.',
      typeToConfirm: (email) => `Escreve ${email} para confirmar`,
      confirm: 'Eliminar a minha conta',
    },
  },
}
