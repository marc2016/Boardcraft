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
    save: 'Guardar',
    saved: 'Guardado',
    yes: 'Sim',
    no: 'Não',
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
    chooseFirstPassword: 'Escolhe a tua palavra-passe',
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
    folder: {
      invites: (owner: string) => `${owner} convida-te para a pasta`,
      open: 'Abrir a pasta',
      upgrade: (
        current: 'owner' | 'editor' | 'viewer',
        offered: 'editor' | 'viewer',
      ) => {
        const role = {
          owner: 'proprietário',
          editor: 'editor',
          viewer: 'leitor',
        }
        return `És ${role[current]} desta pasta. Esta ligação torna-te ${role[offered]}.`
      },
      asRole: {
        editor: 'Como editor podes editar todos os quadros da pasta.',
        viewer: 'Como leitor podes ver todos os quadros da pasta.',
      },
      join: 'Juntar-me à pasta',
    },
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
  templates: {
    intro: 'Quadros que as pessoas desta instância partilham para começar.',
    order: 'Ordem',
    orders: { best: 'Mais bem avaliados', newest: 'Mais recentes' },
    search: 'Pesquisar modelos',
    loading: 'A carregar modelos…',
    none: 'Ainda não há modelos',
    noneExplained:
      'Transforma um quadro teu num modelo com «Publicar como modelo» no menu dele. Assim qualquer pessoa nesta instância pode começar um quadro a partir dele.',
    noMatch: (query) => `Nenhum modelo corresponde a «${query}».`,
    startTitle: 'Começar um quadro a partir deste modelo',
    createBoard: 'Criar quadro',
    editTitle: 'Editar modelo',
    removeTitle: (name) => `Remover «${name}»?`,
    removeConfirm: 'Remover modelo',
    removeExplained:
      'O modelo desaparece para todos, juntamente com as avaliações. Os quadros começados a partir dele ficam como estão.',
    by: (author) => `De ${author}`,
    authorUnknown: 'Autor desconhecido',
    use: 'Usar modelo',
    yourRating: (name) => `A tua avaliação de ${name}`,
    stars: (count) =>
      plural('pt', count, { one: '1 estrela', other: '# estrelas' }),
    removeRating: 'Remover avaliação',
    descriptionOptional: 'Descrição (opcional)',
    show: (name) => `Ver ${name}`,
    yours: 'O teu modelo',
    menu: (name) => `Menu de ${name}`,
    editDetails: 'Editar detalhes',
    noRatings: 'Ainda sem avaliações',
    ratings: (count) =>
      plural('pt', count, { one: '# avaliação', other: '# avaliações' }),
  },
  admin: {
    registration: {
      title: 'Registo',
      description: 'Quem pode criar uma conta nesta instância.',
      open: 'Registo aberto',
      hint: 'Qualquer pessoa que chegue a esta instância se pode registar. Enquanto está desligado, as contas novas só surgem do primeiro início de sessão num serviço de início de sessão configurado.',
    },
    notes: {
      title: 'Notas adesivas',
      description:
        'O tamanho das notas adesivas novas em todos os quadros desta instância.',
      size: 'Tamanho das notas adesivas novas',
      hint: (min, max, step) =>
        `O lado de uma nota nova em unidades do quadro, de ${min} a ${max} em passos de ${step}, a grelha do quadro. Aplica-se às notas novas na próxima vez que um quadro é aberto; as notas que já lá estão mantêm o tamanho. Quem redimensionou uma nota recebe antes esse tamanho para as notas novas no seu dispositivo.`,
    },
    videos: {
      title: 'Vídeos',
      description: 'Vídeos do YouTube e do Vimeo nos quadros.',
      allow: 'Permitir vídeos',
      hint: 'Os editores podem pôr vídeos do YouTube e do Vimeo nos quadros. Nada é carregado de lá até alguém reproduzir um vídeo. Enquanto está desligado, os vídeos só mostram a imagem de pré-visualização.',
    },
    history: {
      title: 'Histórico dos quadros',
      description: 'A máquina do tempo de cada quadro.',
      keep: 'Guardar o histórico dos quadros',
      hint: 'Os quadros guardam cada alteração durante 90 dias, para que os membros as possam reproduzir e restaurar um estado anterior. Desligar para a gravação e esconde o histórico; nada é apagado.',
    },
    assistants: {
      title: 'Assistentes (MCP)',
      description:
        'Assistentes de IA como o Claude, que trabalham nos quadros para as pessoas que os ligam.',
      allow: 'Permitir assistentes',
      hint: 'Cada pessoa pode ligar um assistente à sua conta, que passa a ler e editar os seus quadros com as suas permissões. Desligar para todos os assistentes de uma vez; as ligações e os tokens mantêm-se.',
    },
    accounts: {
      title: 'Contas',
      description: 'Todas as pessoas que têm conta nesta instância.',
      find: 'Encontrar contas',
      search: 'Pesquisar',
      searchPlaceholder: 'Nome ou endereço de email',
      show: 'Mostrar',
      sortBy: 'Ordenar por',
      count: (count) =>
        plural('pt', count, { one: '1 conta', other: '# contas' }),
      countOf: (shown, all) => `${shown} de ${all} contas`,
      administrator: 'Administrador',
      disabled: 'Desativada',
      none: 'Nenhum',
      never: 'Nunca',
      signIn: 'Início de sessão',
      emailConfirmed: 'Email confirmado',
      boards: 'Quadros',
      created: 'Criada',
      lastSignIn: 'Último início de sessão',
      sessions: 'Sessões',
      actions: 'Ações',
      moreActions: (name) => `Mais ações para ${name}`,
      removeAdmin: 'Retirar o papel de administrador',
      makeAdmin: 'Tornar administrador',
      enable: 'Ativar conta',
      disable: 'Desativar conta',
      signOut: 'Terminar sessão em todo o lado',
      edit: 'Editar conta…',
      passkeys: (count) =>
        plural('pt', count, {
          one: '1 chave de acesso',
          other: '# chaves de acesso',
        }),
      provider: 'Serviço de início de sessão',
      pages: 'Páginas de contas',
      range: (from: number, to: number, total: number) =>
        `${from}–${to} de ${total}`,
      previous: 'Anterior',
      next: 'Seguinte',
    },
    filters: {
      all: 'Todas as contas',
      admins: 'Administradores',
      disabled: 'Desativadas',
      unconfirmed: 'Email não confirmado',
      'never-signed-in': 'Nunca iniciaram sessão',
      'signed-in-now': 'Com sessão iniciada agora',
      password: 'Início de sessão com palavra-passe',
      passkey: 'Início de sessão com chave de acesso',
      oidc: 'Início de sessão único',
    },
    orders: {
      name: 'Nome',
      'last-sign-in': 'Último início de sessão, mais recentes primeiro',
      created: 'Criação, mais recentes primeiro',
      boards: 'Quadros, mais primeiro',
    },
    delete: {
      title: (name) => `Apagar a conta de ${name}?`,
      explained: (name, email) =>
        `${name} (${email}) deixa de poder iniciar sessão e é removido de todos os quadros. Isto não pode ser desfeito.`,
      owns: (count) =>
        plural('pt', count, {
          one: 'Esta conta é proprietária de 1 quadro. O que lhe acontece?',
          other: 'Esta conta é proprietária de # quadros. O que lhes acontece?',
        }),
      takeOver: 'Ficar com os quadros',
      takeOverHint:
        'Passas a ser o proprietário. Os outros membros continuam a trabalhar neles.',
      deleteBoards: 'Apagar os quadros',
      deleteBoardsHint: 'São apagados para sempre, para todos os membros.',
    },
    reset: {
      title: 'Ligação para repor a palavra-passe',
      titleFor: (name) => `Ligação para repor a palavra-passe de ${name}`,
      button: 'Ligação de reposição',
      explained:
        'Quem abrir a ligação pode definir uma palavra-passe nova para esta conta. Funciona uma vez e durante 24 horas. A palavra-passe atual continua válida até lá.',
      generate: 'Gerar ligação',
      passOn: (name, until) =>
        `Passa esta ligação a ${name}. É válida até ${until} e não volta a ser mostrada.`,
    },
    edit: {
      title: (name) => `Editar a conta de ${name}`,
      description:
        'As alterações aplicam-se de imediato. A pessoa não recebe nenhum email.',
      confirmed: 'Endereço de email confirmado',
      confirmedHint:
        'Liga isto só se souberes que o endereço pertence à pessoa.',
      ways: 'Formas de iniciar sessão',
      hasPassword: 'Tem palavra-passe.',
      hasNoPassword: 'Não tem palavra-passe.',
      lastWay:
        'A última forma de iniciar sessão não pode ser removida; envia primeiro uma ligação para repor a palavra-passe.',
      loadingPasskeys: 'A carregar chaves de acesso…',
      noPasskeys: 'Nenhuma chave de acesso.',
      removePasskey: (name) => `Remover a chave de acesso ${name}`,
      oidc: 'Inicia sessão com início de sessão único.',
    },
    log: {
      title: 'Registo de atividade',
      description:
        'O que os administradores fizeram nesta instância, mais recentes primeiro.',
      empty: 'Ainda nada.',
      entries: 'Entradas do registo',
      refresh: 'Atualizar',
      older: 'Mostrar anteriores',
      anAccount: 'uma conta',
      disabled: (target) => `desativou ${target}`,
      enabled: (target) => `ativou ${target}`,
      madeAdmin: (target) => `tornou ${target} administrador`,
      removedAdmin: (target) => `retirou o papel de administrador a ${target}`,
      signedOut: (target) => `terminou a sessão de ${target} em todo o lado`,
      renamed: (target, name) => `mudou o nome de ${target} para ${name}`,
      changedEmail: (target, email) =>
        `mudou o email de ${target} para ${email}`,
      confirmedEmail: (target) => `confirmou o email de ${target}`,
      edited: (target) => `editou ${target}`,
      passkeyRemoved: (target, passkey) =>
        `removeu a chave de acesso «${passkey}» de ${target}`,
      aPasskeyRemoved: (target) => `removeu uma chave de acesso de ${target}`,
      oidcDisconnected: (target) =>
        `desligou o início de sessão único de ${target}`,
      resetLink: (target) =>
        `criou uma ligação para repor a palavra-passe de ${target}`,
      deleted: (target) => `apagou ${target}`,
      deletedTookOver: (target, boards) =>
        `apagou ${target} e ficou com ${plural('pt', boards, { one: '1 quadro', other: '# quadros' })}`,
      deletedWithBoards: (target, boards) =>
        `apagou ${target} e ${plural('pt', boards, { one: '1 quadro', other: '# quadros' })}`,
      registration: (open) => (open ? 'abriu o registo' : 'fechou o registo'),
      videos: (on) => (on ? 'permitiu vídeos' : 'desligou os vídeos'),
      history: (on) =>
        on
          ? 'ligou o histórico dos quadros'
          : 'desligou o histórico dos quadros',
      assistants: (on) =>
        on ? 'ligou os assistentes' : 'desligou os assistentes',
      noteSize: (size) =>
        `definiu o tamanho das notas adesivas novas para ${size}`,
      changed: (key) => `alterou ${key}`,
      created: (target: string) => `criou ${target}`,
      invited: (target: string) => `criou ${target} e enviou um convite`,
    },
    account: {
      data: 'Conta',
      boards: 'Quadros próprios',
      boardsExplained:
        'Só nomes e números. Os administradores não veem o que está num quadro.',
      noBoards: 'Esta conta não tem quadros próprios.',
      inBin: 'No lixo',
      boardCounts: (elements: number, members: number, changed: string) =>
        `${plural('pt', elements, { one: '1 elemento', other: '# elementos' })} · ` +
        `${plural('pt', members, { one: '1 membro', other: '# membros' })} · alterado a ${changed}`,
      signIns: 'Inícios de sessão recentes',
      signInsExplained:
        'Os últimos 20, o mais recente primeiro, registados desde esta versão. Não são guardados endereços IP.',
      noSignIns: 'Ainda não há inícios de sessão registados.',
      methods: {
        password: 'Palavra-passe',
        passkey: 'Chave de acesso',
        oidc: 'Início de sessão único',
        registration: 'Registo',
      },
    },
    bulk: {
      toolbar: 'Contas selecionadas',
      select: (name: string) => `Selecionar ${name}`,
      selectPage: 'Selecionar todas nesta página',
      selected: (count: number) =>
        plural('pt', count, { one: '1 selecionada', other: '# selecionadas' }),
      disable: 'Desativar',
      enable: 'Ativar',
      delete: 'Eliminar…',
      clear: 'Limpar seleção',
      failed: (failed: number, of: number) =>
        `Não foi possível alterar ${failed} de ${of}:`,
      deleteTitle: (count: number) => `Eliminar ${count} contas?`,
      deleteExplained: (names: string) =>
        `${names} deixam de poder iniciar sessão e são removidos de todos os quadros. Isto não pode ser desfeito.`,
      owns: (count: number) =>
        plural('pt', count, {
          one: 'Estas contas têm 1 quadro. O que lhe acontece?',
          other: 'Estas contas têm # quadros. O que lhes acontece?',
        }),
      deleteButton: (count: number) => `Eliminar ${count} contas`,
    },
    create: {
      button: 'Adicionar conta…',
      title: 'Adicionar uma conta',
      explained:
        'Funciona também com o registo fechado. A pessoa escolhe uma palavra-passe através de um link válido durante 7 dias: enviado por e-mail se esta instância puder enviar e-mails, caso contrário mostrado aqui para o passares.',
      language: 'Idioma do convite',
      submit: 'Criar conta',
      emailed: (name: string, email: string) =>
        `${name} recebe um e-mail em ${email} com um link para escolher uma palavra-passe.`,
      passOn: (name: string, until: string) =>
        `Passa este link a ${name}. Funciona uma vez, até ${until}, e não volta a ser mostrado.`,
      link: 'Link para escolher uma palavra-passe',
    },
  },
  trash: {
    intro:
      'Os quadros que apagaste ficam aqui 30 dias e depois são apagados para sempre.',
    empty: 'O lixo está vazio.',
    list: 'Quadros apagados',
    dates: (deleted, purge) =>
      `Apagado ${deleted} · será apagado para sempre a ${purge}`,
    restoreNamed: (name) => `Restaurar ${name}`,
    restore: 'Restaurar',
    deleteNamed: (name) => `Apagar ${name} para sempre`,
    delete: 'Apagar para sempre',
    deleteTitle: (name) => `Apagar «${name}» para sempre?`,
    deleteExplained:
      'O quadro e tudo o que tem desaparecem para todos os membros. Isto não pode ser desfeito.',
  },
  boards: {
    menu: {
      rename: 'Mudar o nome',
      duplicate: 'Duplicar',
      move: 'Mover para pasta',
      settings: 'Definições',
      publish: 'Publicar como modelo',
      updateTemplate: 'Atualizar modelo',
      delete: 'Apagar',
      leave: 'Sair do quadro',
    },
    folder: {
      contents: (folders, boards) =>
        (folders > 0
          ? plural('pt', folders, { one: '1 pasta, ', other: '# pastas, ' })
          : '') + plural('pt', boards, { one: '1 quadro', other: '# quadros' }),
      sharedBy: (name) => `Partilhada por ${name}`,
      sharedWith: (count) =>
        plural('pt', count, {
          one: 'Partilhada com 1 pessoa',
          other: 'Partilhada com # pessoas',
        }),
      menu: (name) => `Menu da pasta ${name}`,
      leave: 'Sair da pasta',
      share: 'Partilhar…',
    },
    settings: {
      title: 'Definições do quadro',
      people: 'Pessoas com acesso',
      you: '(tu)',
      throughFolder: (role, folder) => `${role}, através da pasta ${folder}`,
      makeOwner: 'Tornar proprietário',
      makeOwnerNamed: (name) => `Tornar ${name} proprietário`,
      transferQuestion: (name) => `Tornar ${name} proprietário?`,
      transferExplained: (name, board) =>
        `Tornar ${name} proprietário de «${board}»? ${name} poderá fazer tudo, incluindo apagar o quadro. Passas a ser editor e deixas de poder gerir quem tem acesso.`,
      roleOf: (name) => `Papel de ${name}`,
      removeNamed: (name) => `Remover ${name}`,
      addPerson: 'Adicionar uma pessoa',
      addPlaceholder: (letters) =>
        `Endereço de email, ou ${letters}+ letras de um nome`,
      matching: 'Pessoas correspondentes',
      alreadyMember: 'Já é membro',
      newRole: 'Papel do novo membro',
      add: 'Adicionar',
      invites: {
        title: 'Ligações de convite',
        explained:
          'Quem abre uma ligação inicia sessão e pode juntar-se ao quadro com o papel da ligação. Revogar uma ligação impede novas entradas; quem já entrou fica até o removeres.',
        linkFor: (role) =>
          role === 'editor' ? 'Ligação para editores' : 'Ligação para leitores',
        created: (date) => `Criada ${date}`,
        inviteLinkFor: (role) =>
          role === 'editor'
            ? 'Ligação de convite para editores'
            : 'Ligação de convite para leitores',
        revoke: (role) =>
          role === 'editor'
            ? 'Revogar a ligação para editores'
            : 'Revogar a ligação para leitores',
        create: (role) =>
          role === 'editor'
            ? 'Criar ligação para editores'
            : 'Criar ligação para leitores',
      },
      history: {
        title: 'Histórico',
        on: 'Este quadro guarda um histórico das alterações durante 90 dias.',
        off: 'O proprietário desligou o histórico deste quadro.',
        keep: 'Guardar histórico',
        hint: 'Os membros podem reproduzir as alterações dos últimos 90 dias e restaurar um estado anterior. Desligado, nada é gravado e o histórico fica escondido, mas não apagado.',
      },
      details: {
        title: 'Detalhes',
        created: 'Criado',
        lastWorked: 'Última edição',
        lastOpened: 'Última abertura',
        notOpened: 'Ainda não foi aberto',
        atBy: (at, name) => `${at} por ${name}`,
      },
      deleteExplained:
        'O quadro vai para o teu lixo e desaparece para todos os membros. Podes restaurá-lo de lá durante 30 dias.',
      leaveExplained:
        'O quadro desaparece da tua vista geral. Precisas de um novo convite para voltar.',
      toTrash: 'Mover para o lixo',
      leave: 'Sair',
      deleteBoard: 'Apagar quadro',
    },
    share: {
      title: (name) => `Partilhar «${name}»`,
      explained:
        'As pessoas que adicionas aqui passam a ser membros de todos os teus quadros nesta pasta e nas pastas dentro dela, também dos quadros que lá puseres mais tarde. Os quadros que tirares da pasta deixam de ser partilhados com elas.',
      invitesExplained:
        'Quem abre uma ligação inicia sessão e pode juntar-se à pasta com o papel da ligação, e assim a cada quadro teu que lá esteja. Revogar uma ligação impede novas entradas; quem já entrou fica até o removeres.',
    },
    edited: (date) => `Editado ${date}`,
    name: 'Nome',
    move: {
      title: (name) => `Mover «${name}»`,
      description:
        'As pastas são a tua própria organização. Os outros membros não veem onde guardas um quadro.',
      folder: 'Pasta',
      noFolder: 'Sem pasta',
      shared:
        'É movido para todas as pessoas com quem a pasta está partilhada.',
      noFolders:
        'Ainda não tens pastas. Cria uma com «Nova pasta» na vista geral.',
      submit: 'Mover',
    },
  },
  overview: {
    titles: {
      all: 'Todos os quadros',
      recent: 'Recentes',
      shared: 'Partilhados comigo',
    },
    empty: {
      all: 'Ainda não há quadros aqui.',
      folder: 'Esta pasta está vazia.',
      recent: 'Ainda não abriste nenhum quadro.',
      shared: 'Ainda ninguém partilhou um quadro contigo.',
    },
    folderNotFound: 'Pasta não encontrada',
    backToAll: 'Voltar a todos os quadros',
    path: 'Caminho',
    search: 'Pesquisar quadros',
    importBoard: 'Importar quadro',
    newFolder: 'Nova pasta',
    newBoard: 'Novo quadro',
    loading: 'A carregar quadros…',
    imported: (name, skipped) =>
      `«${name}» foi importado. ${plural('pt', skipped, {
        one: '1 elemento ficou',
        other: '# elementos ficaram',
      })} de fora porque esta versão do Boardcraft não os conhece.`,
    openBoard: 'Abrir o quadro',
    folders: 'Pastas',
    boards: 'Quadros',
    noMatch: (query) => `Nenhum quadro corresponde a «${query}».`,
    noneTitle: 'Ainda não há quadros',
    noneExplained:
      'Um quadro é uma tela partilhada para notas, formas e setas. Cria o teu primeiro ou pede a alguém uma ligação de convite.',
    createBoard: 'Criar um quadro',
    untitled: 'Quadro sem título',
    fromTemplate: 'Começar a partir de um modelo',
    createFolder: 'Criar pasta',
    renameBoard: 'Mudar o nome do quadro',
    publishExplained:
      'Qualquer pessoa nesta instância pode começar um quadro a partir do modelo. Mostra o quadro tal como está agora; as alterações posteriores só lá chegam quando o atualizares.',
    publish: 'Publicar',
    updateTitle: (name) => `Atualizar o modelo de «${name}»?`,
    updateExplained:
      'O modelo passa a mostrar o quadro tal como está agora. O nome, a descrição e as avaliações ficam. Os quadros já começados a partir dele não mudam.',
    deleteTitle: (name) => `Apagar «${name}»?`,
    leaveTitle: (name) => `Sair de «${name}»?`,
    renameFolder: 'Mudar o nome da pasta',
    leaveFolderTitle: (name) => `Sair da pasta «${name}»?`,
    leaveFolderExplained:
      'A pasta e os quadros que tens através dela desaparecem da tua vista geral. Os quadros a que foste adicionado diretamente ficam.',
    deleteFolderTitle: (name) => `Apagar a pasta «${name}»?`,
    deleteFolder: 'Apagar pasta',
    deleteFolderExplained: (target) =>
      `Os quadros e as pastas lá dentro são mantidos e passam para «${target}».`,
  },
  board: {
    toolbar: {
      twoRows: 'Duas filas',
      twoColumns: 'Duas colunas',
    },
  },
  live: {
    button: 'Enviar uma reação',
    row: 'Reações para todos no quadro',
    you: 'Tu',
    names: [
      'Polegar para cima',
      'Coração',
      'Aplausos',
      'A rir',
      'Surpreendido',
      'Festejar',
    ],
  },
  boardView: {
    showEverything: 'Mostrar tudo',
  },
  miroImport: {
    button: 'Importar do Miro',
    title: 'Importar um quadro do Miro',
    intro:
      'Cola o link de um quadro do Miro. O Boardcraft faz dele um quadro novo teu; o quadro do Miro fica como está.',
    link: 'Link do quadro do Miro',
    linkPlaceholder: 'https://miro.com/app/board/…',
    access: 'Acesso ao Miro',
    connect: 'Ligar o Miro',
    connectHint:
      'O Miro pede-te que permitas ao Boardcraft ler os teus quadros. O acesso só é usado nesta importação.',
    connected: 'O Miro está ligado.',
    connectFailed:
      'Não foi possível ligar o Miro. Tenta outra vez ou usa um token.',
    connectUnavailable:
      'A ligação ao Miro não está configurada nesta instância. Usa um token.',
    orToken: 'Usar antes um token do Miro',
    token: 'Token de acesso do Miro',
    tokenHint:
      'No Miro, abre as definições do teu perfil e depois «Your apps». Cria uma app com a permissão boards:read, instala-a na tua equipa e copia o token de acesso. Só é usado nesta importação e não é guardado.',
    start: 'Importar',
    reading: (done, total) =>
      total > 0
        ? `A ler o quadro… ${done} de ${total} elementos`
        : 'A ler o quadro…',
    pictures: (done, total) => `A copiar imagens… ${done} de ${total}`,
    saving: 'A criar o quadro…',
    background:
      'Podes fechar esta janela. O quadro novo aparece na tua vista geral quando estiver pronto.',
    done: (name, count) =>
      plural('pt', count, {
        one: `«${name}» foi importado com # elemento.`,
        other: `«${name}» foi importado com # elementos.`,
      }),
    skipped: 'Deixados de fora:',
    kinds: {
      document: 'documentos',
      embed: 'conteúdo incorporado',
      image: 'imagens que não foi possível copiar',
      connector: 'setas sem as duas pontas',
      preview: 'pré-visualizações de links',
      mindmap_node: 'tópicos de mapas mentais',
      doc_format: 'docs',
      data_table_format: 'tabelas',
      invalid: 'elementos que não cumpriam as regras',
      other: 'outros elementos',
    },
    frames: 'As molduras passaram a retângulos com o título por cima.',
    open: 'Abrir o quadro',
    again: 'Importar outro quadro',
    errors: {
      miro_link_invalid: 'Isto não é o link de um quadro do Miro.',
      miro_not_connected: 'Liga primeiro o Miro ou cola um token do Miro.',
      miro_access_denied:
        'O Miro não aceitou o acesso. Verifica o token ou liga o Miro outra vez.',
      miro_board_not_found:
        'O Miro não permitiu o acesso a este quadro. Verifica o link e se consegues abrir o quadro no Miro.',
      miro_unavailable: 'Não foi possível contactar o Miro. Tenta mais tarde.',
      miro_board_too_large:
        'O quadro do Miro tem mais de 5000 elementos, mais do que cabe num quadro aqui.',
      miro_import_running:
        'Já está a decorrer uma importação do Miro. Espera que termine.',
      miro_import_disabled:
        'A importação do Miro está desativada nesta instância.',
      miro_import_failed:
        'A importação não funcionou. Nada foi criado. Tenta outra vez.',
      images_unavailable: 'Esta instância não tem espaço para imagens.',
    },
    admin: {
      title: 'Importação do Miro',
      description:
        'Qualquer pessoa pode transformar os seus quadros do Miro em quadros do Boardcraft.',
      allow: 'Permitir importar do Miro',
      hint: 'Cola-se um token do Miro, ou liga-se o Miro com um clique quando há uma app do Miro configurada.',
      oauthOn: 'Há uma app do Miro configurada: é possível ligar o Miro.',
      oauthOff:
        'Não há nenhuma app do Miro configurada. Define BOARDCRAFT_MIRO_CLIENT_ID e BOARDCRAFT_MIRO_CLIENT_SECRET para ser possível ligar o Miro.',
    },
    log: (on) =>
      on ? 'Importação do Miro ativada' : 'Importação do Miro desativada',
  },
}
