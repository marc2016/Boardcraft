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
      disposable_email:
        'Não podes usar endereços de serviços de e-mail descartável. Escreve um endereço de e-mail normal.',
      invalid_email_domain:
        'Escreve um domínio por linha, como example.com, e no máximo 1000.',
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
      last_owner:
        'Um quadro precisa de um proprietário. Primeiro torna outra pessoa proprietária.',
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
      not_a_link:
        'Só podem ser adicionados endereços web que comecem por http:// ou https://.',
      video_too_large: 'O vídeo é maior do que esta instância permite.',
      unsupported_video: 'Só é possível pôr vídeos MP4 e WebM num quadro.',
      video_uploads_off: 'Esta instância não aceita ficheiros de vídeo.',
      video_not_stored: 'Não foi possível guardar o vídeo. Tenta mais tarde.',
      video_not_received: 'O vídeo não chegou completo. Tenta de novo.',
      invalid_board_file:
        'O ficheiro não é um ficheiro de quadro do Boardcraft válido.',
      board_file_too_large: 'O ficheiro é demasiado grande para ser importado.',
      board_file_too_new:
        'O ficheiro vem de uma versão mais recente do Boardcraft. Atualiza esta instância para o importares.',
      board_file_not_read:
        'Não foi possível ler o ficheiro. Tenta novamente mais tarde.',
      miro_backup_file:
        'O Miro encripta os seus ficheiros de cópia de segurança (.rtb), por isso não podem ser importados. Importa antes o quadro pela sua ligação com «Importar do Miro».',
      board_file_video_too_large:
        'Um vídeo do ficheiro é maior do que esta instância permite.',
      invalid_video_limit:
        'O maior ficheiro de vídeo tem de ter entre 0 e 2000 MB.',
      too_many_videos: 'Podem colar-se no máximo 20 vídeos de cada vez.',
      invalid_language: 'Este idioma não está disponível.',
      guest_link_invalid: 'Este link de convidado já não é válido.',
      too_many_joins:
        'Entraram demasiados convidados a partir daqui. Espera um momento e tenta de novo.',
      invalid_guest_name: 'Escreve um nome de 1 a 40 caracteres.',
      guest_links_off:
        'Os links de convidado estão desligados nesta instância.',
      guest_not_joined: 'Entra primeiro no quadro com um nome.',
      no_encryption_key:
        'Este servidor ainda não consegue guardar chaves de API. O administrador tem de definir primeiro BOARDCRAFT_ENCRYPTION_KEY.',
      invalid_provider: 'Escolhe um fornecedor.',
      invalid_key: 'Introduz a chave de API.',
      invalid_address:
        'Introduz o endereço da API da OpenAI do servidor, por exemplo http://ollama:11434/v1.',
      invalid_model: 'Escolhe um modelo.',
      invalid_limit: 'Um limite é um número de 0 a 100 000.',
      board_keys_off:
        'Neste servidor os quadros não podem guardar chaves próprias.',
      key_refused:
        'O fornecedor recusa a chave de API. Verifica a chave nas definições.',
      model_refused:
        'O fornecedor não oferece o modelo escolhido para esta chave. Escolhe outro modelo nas definições.',
      provider_busy:
        'O fornecedor de IA está sobrecarregado ou inacessível. Tenta de novo daqui a pouco.',
      limit_reached: 'Já gastaste os teus pedidos ao assistente por hoje.',
      board_limit_reached:
        'Este quadro já gastou os seus pedidos ao assistente por hoje.',
      too_long:
        'O quadro e a conversa são demasiado longos para o modelo. Começa uma nova conversa ou seleciona menos elementos.',
      declined: 'O modelo recusou este pedido.',
      timeout:
        'O pedido demorou demasiado e foi parado. O que estava feito até aí fica.',
      failed: 'O assistente não conseguiu concluir o pedido. Tenta de novo.',
      no_key:
        'Não está guardada nenhuma chave de API para o assistente deste quadro.',
      bad_audio:
        'Não foi possível usar a gravação. Grava de novo, no máximo dois minutos.',
      no_voice: 'Os pedidos falados não estão configurados para este quadro.',
      voice_limit_reached:
        'Demasiadas gravações em pouco tempo. Tenta de novo daqui a uns minutos.',
      voice_refused:
        'O serviço de voz recusa a chave ou o modelo. Um administrador tem de verificar as definições.',
      voice_failed:
        'Não foi possível transcrever a gravação. Tenta de novo daqui a pouco.',
      no_images:
        'Este modelo não consegue ler imagens. Pergunta sem elas ou escolhe outro modelo.',
      bad_image:
        'Não foi possível ler uma imagem. Anexa imagens PNG, JPEG, WebP ou GIF até 5 MB.',
      assistant_busy: 'Ainda há um pedido teu a decorrer neste quadro.',
      invalid_confirmation: 'Esta confirmação já não é válida. Pede de novo.',
      delete_refused: 'Não foi possível eliminar os elementos.',
      invalid_text: 'Um pedido tem de 1 a 4000 caracteres.',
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
      glassStrength: 'Intensidade',
      glassStrengthHint:
        'Quanto do que está por baixo transparece através das superfícies.',
    },
    toolbar: {
      title: 'Barra de ferramentas',
      description:
        'Que ferramentas a barra de ferramentas de um quadro mostra, e por que ordem. As outras ficam no menu «Mais ferramentas» e mantêm as suas teclas. Guardado com a tua conta.',
    },
    assistants: {
      title: 'Assistentes e API',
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
      apiOff: 'A administração desligou a API pública.',
      apiAddress: 'Endereço da API pública',
      apiHowTo:
        'Scripts e outras ferramentas chamam-na com um token criado abaixo, enviado como',
      docs: 'Documentação da API (Swagger)',
      allBoards: 'todos os quadros',
      onBoard: (name) => `só «${name}»`,
      boardTokensHint:
        'Um token só para um quadro cria-se nas definições desse quadro.',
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
    sections: {
      label: 'Secções da administração',
      overview: 'Visão geral',
      accounts: 'Contas',
      settings: 'Definições',
      features: 'Funcionalidades',
      log: 'Registo de atividade',
      backToAccounts: 'Voltar às contas',
    },
    cockpit: {
      title: 'Servidor',
      description:
        'Como estão agora as instâncias do servidor. Só números: ninguém é nomeado.',
      people: 'Pessoas online',
      boards: 'Quadros abertos',
      connections: 'Ligações',
      accounts: 'Contas registadas',
      guests: (count) =>
        plural('pt', count, {
          one: 'das quais 1 convidado',
          other: 'das quais # convidados',
        }),
      tabs: 'Separadores abertos em quadros',
      lastHour: 'Pessoas online na última hora',
      noHistory: 'O histórico enche-se uma vez por minuto.',
      chart: (now, max) =>
        `Pessoas online na última hora: ${now} agora, no máximo ${max}`,
      chartAt: (time, people) => `${time}: ${people} online`,
      instances: 'Instâncias',
      running: 'A funcionar',
      unreachable: 'Inacessível',
      answered: 'Respondeu a esta página',
      version: 'Versão',
      since: 'A funcionar desde',
      lastReport: 'Último sinal',
      memory: 'Memória',
      database: 'Ligações à base de dados',
      of: (used, max) => `${used} de ${max}`,
      noLimit: 'sem limite',
      updated: (time) => `Atualizado às ${time}`,
      loading: 'A carregar os números…',
    },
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
    disposableEmails: {
      title: 'Endereços de e-mail descartáveis',
      description:
        'Caixas de correio descartáveis não podem ser usadas em contas novas.',
      listed: (count: number) =>
        plural('pt', count, {
          one: 'A lista de domínios descartáveis conhecidos tem # domínio e é atualizada diariamente.',
          other:
            'A lista de domínios descartáveis conhecidos tem # domínios e é atualizada diariamente.',
        }),
      blocked: 'Bloquear também estes domínios',
      blockedHint:
        'Um domínio por linha. Os subdomínios também são bloqueados. As contas existentes mantêm o endereço.',
      allowed: 'Permitir estes domínios',
      allowedHint:
        'Um domínio por linha, para domínios que estão na lista por engano. Têm prioridade sobre a lista.',
    },
    videos: {
      title: 'Vídeos',
      description: 'Vídeos do YouTube e do Vimeo nos quadros.',
      allow: 'Permitir vídeos',
      hint: 'Os editores podem pôr vídeos do YouTube e do Vimeo nos quadros. Nada é carregado de lá até alguém reproduzir um vídeo. Enquanto está desligado, os vídeos só mostram a imagem de pré-visualização.',
      uploadLimit: 'Maior ficheiro de vídeo (MB)',
      uploadHint: (max: number) =>
        `Quem edita pode carregar os seus próprios vídeos MP4 e WebM até este tamanho, de 0 a ${max} MB. 0 desliga os carregamentos; as ligações para o YouTube e o Vimeo continuam a funcionar.`,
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
    publicApi: {
      title: 'API pública',
      description:
        'Scripts e outras ferramentas que leem e preenchem quadros com um token, em /api/v1.',
      allow: 'Permitir a API pública',
      hint: 'Cada pessoa pode criar tokens para a sua conta ou para um quadro e usá-los com a API REST, descrita com OpenAPI e Swagger. Desligar responde logo com 404 a cada chamada; os tokens mantêm-se.',
    },
    guestLinks: {
      title: 'Links de convidado',
      description:
        'Pessoas sem conta num quadro, através de um link do proprietário.',
      allow: 'Permitir links de convidado',
      hint: 'Os proprietários podem deixar entrar num quadro pessoas sem conta através de um link que expira. Desligar retira todos os convidados de imediato; os links ainda válidos voltam a funcionar quando voltares a ligar.',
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
      publicApi: (on) =>
        on ? 'ligou a API pública' : 'desligou a API pública',
      noteSize: (size) =>
        `definiu o tamanho das notas adesivas novas para ${size}`,
      blockedEmailDomains: 'alterou os domínios de e-mail bloqueados',
      allowedEmailDomains: 'alterou os domínios de e-mail permitidos',
      videoUploadMb: (megabytes: string) =>
        `definiu o maior ficheiro de vídeo como ${megabytes} MB`,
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
    moved: (name, folder) =>
      folder === null
        ? `«${name}» movido para Todos os quadros.`
        : `«${name}» movido para «${folder}».`,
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
        `Tornar ${name} também proprietário de «${board}»? ${name} poderá fazer tudo o que tu podes: gerir quem tem acesso, remover pessoas, incluindo-te a ti, e apagar o quadro. Continuas a ser proprietário.`,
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
      tokens: {
        title: 'Tokens de API',
        explained:
          'Tokens para scripts, assistentes e outras ferramentas que só chegam a este quadro, pela API pública e pelo servidor MCP. Nunca permitem mais do que o papel de quem os criou.',
        ownerExplained:
          'Como proprietário, vês os tokens de todas as pessoas deste quadro e podes revogá-los.',
        none: 'Não há tokens para este quadro.',
        by: (name) => `de ${name}`,
        off: 'A administração desligou a API pública e os assistentes.',
        readOnlyRole: 'Como leitor, podes criar tokens que só leem.',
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
    showMore: 'Mostrar mais quadros',
    shown: (shown: number, total: number) => `${shown} de ${total} quadros`,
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
  guests: {
    linksTitle: 'Links de convidado',
    linksExplained:
      'Quem abre um link de convidado entra no quadro sem conta, com o nome que escolher, até o link terminar. Os convidados nunca passam a membros e não podem reagir, comentar, carregar ficheiros nem ver quem tem acesso.',
    linkFor: (role) =>
      role === 'editor'
        ? 'Os convidados podem editar'
        : 'Os convidados podem ver',
    copyLabel: (role) =>
      role === 'editor'
        ? 'Link de convidado para editar'
        : 'Link de convidado para ver',
    endsOn: (date) => `Válido até ${date}`,
    untilRevoked: 'Válido até o revogares',
    lifetime: 'Durante quanto tempo o link é válido',
    lifetimes: {
      day: '1 dia',
      week: '7 dias',
      month: '30 dias',
      none: 'Até revogar',
    },
    create: (role) =>
      role === 'editor'
        ? 'Criar link de convidado para editar'
        : 'Criar link de convidado para ver',
    revoke: (role) =>
      role === 'editor'
        ? 'Revogar link de convidado para editar'
        : 'Revogar link de convidado para ver',
    guestsTitle: 'Convidados deste link',
    noGuests: 'Ainda ninguém entrou.',
    lastSeen: (date) => `visto pela última vez ${date}`,
    remove: (name) => `Remover ${name}`,
    tag: 'Convidado',
    pageTitle: 'Entrar como convidado',
    invitedTo: (board) => `Foste convidado para «${board}» como convidado.`,
    chooseTitle: 'Entrar no quadro',
    invitedToBoard: (board) => `Foste convidado para «${board}».`,
    withAccount: 'Entrar com a minha conta',
    withAccountHint: (name) =>
      `Como ${name}. Passas a ser membro e encontras o quadro entre os teus quadros.`,
    alreadyMember: 'Já estás neste quadro. Abre com a tua conta.',
    asGuest: 'Entrar como convidado',
    asGuestHint: 'Com um nome à tua escolha, sem a tua conta.',
    canEdit: 'Podes ver e alterar o quadro.',
    canView: 'Podes ver o quadro.',
    yourName: 'O teu nome',
    nameHint: 'Visível para os outros no quadro.',
    join: 'Entrar',
    joining: 'A entrar…',
    nameMissing: 'Escreve um nome.',
    invalid: 'Este link de convidado já não é válido.',
    invalidHint: 'Pede um novo a quem to enviou.',
    boardFull:
      'Este quadro tem demasiados convidados neste momento. Tenta mais tarde.',
    ended: 'O teu acesso a este quadro terminou.',
    endedHint: 'O link foi revogado, expirou, ou o proprietário removeu-te.',
  },
  board: {
    colors: {
      yellow: 'Amarelo',
      orange: 'Laranja',
      pink: 'Cor-de-rosa',
      purple: 'Roxo',
      blue: 'Azul',
      green: 'Verde',
      ink: 'Preto',
      grey: 'Cinzento',
      red: 'Vermelho',
      white: 'Branco',
      brown: 'Castanho',
      lime: 'Lima',
      teal: 'Azul-petróleo',
      cyan: 'Ciano',
      magenta: 'Magenta',
    },
    shapes: { rectangle: 'Retângulo', ellipse: 'Elipse', diamond: 'Losango' },
    timerModes: { countdown: 'Contagem decrescente', stopwatch: 'Cronómetro' },
    routes: { straight: 'Reta', elbow: 'Em ângulo', curved: 'Curva' },
    heads: {
      arrow: 'Seta',
      open: 'Seta aberta',
      circle: 'Círculo',
      diamond: 'Losango',
      bar: 'Barra',
      crowfoot: 'Pé de galinha',
    },
    dashes: { solid: 'Contínua', dashed: 'Tracejada', dotted: 'Pontilhada' },
    lineWidths: { thin: 'Fina', medium: 'Média', thick: 'Grossa' },
    penWidths: {
      fine: 'Fino',
      medium: 'Médio',
      bold: 'Grosso',
      highlighter: 'Marcador',
    },
    reactions: {
      'thumbs-up': 'Polegar para cima',
      'thumbs-down': 'Polegar para baixo',
      heart: 'Coração',
      party: 'Festa',
      laugh: 'Riso',
      thinking: 'A pensar',
    },
    parkingLabel: 'Feito',
    inboxLabel: 'Adiciona as tuas notas',
    breakout: {
      room: 'Sala',
      roomNumber: (n) => `Sala ${n}`,
      menu: 'Salas de grupos',
      title: 'Salas de grupos',
      intro:
        'Divide as pessoas do quadro em grupos. Cada grupo trabalha numa sala do quadro.',
      noRooms: 'Ainda não há salas no quadro.',
      createRooms: 'Criar salas',
      count: 'Número de salas',
      copySelection: 'Copiar a seleção para cada sala',
      create: 'Criar',
      created: (count) =>
        plural('pt', count, { one: '1 sala criada', other: '# salas criadas' }),
      unassigned: 'Em nenhuma sala',
      nobody: 'Ainda ninguém',
      away: 'ausente',
      moveTo: (name) => `Sala de ${name}`,
      noRoom: 'Nenhuma sala',
      shuffle: 'Baralhar',
      shuffleHint: 'Distribuir todos por igual pelas salas',
      duration: 'Duração',
      minutes: (minutes) => `${minutes} min`,
      noTimer: 'Sem temporizador',
      start: 'Começar os grupos',
      needsPeople: 'Primeiro põe pessoas nas salas.',
      running: 'Grupos a decorrer',
      bringBack: 'Trazer todos de volta',
      manage: 'Gerir salas',
      goTo: 'Ir para uma sala',
      inRoom: (name) => `Estás em ${name}`,
      backToRoom: 'Voltar à minha sala',
      timesUp: 'O tempo acabou',
      notInRoom: 'Não estás em nenhuma sala',
      sentTo: (name) => `Agora estás em ${name}`,
      ended: 'Os grupos terminaram',
      bar: 'Grupos',
      refused: {
        breakout_running: 'Já há grupos a decorrer.',
        breakout_empty: 'Primeiro põe pessoas nas salas.',
        failed: 'Não foi possível alterar os grupos.',
        offline: 'Sem ligação: agora não podes alterar os grupos.',
      },
    },
    tools: {
      select: 'Selecionar',
      hand: 'Mover a vista',
      note: 'Nota adesiva',
      shape: 'Forma',
      text: 'Texto',
      pen: 'Caneta',
      eraser: 'Borracha',
      arrow: 'Seta',
      icon: 'Emoji e ícones',
      timer: 'Temporizador',
      todo: 'Lista de tarefas',
      parking: 'Parque',
      inbox: 'Caixa de notas',
      pad: 'Bloco de notas',
      dotpool: 'Reserva de pontos',
      mood: 'Barómetro de humor',
      ranking: 'Classificação',
      wheel: 'Roda da sorte',
      poll: 'Sondagem',
      table: 'Tabela',
      timeline: 'Linha temporal',
      matrix: 'Matriz 2×2',
      mindmap: 'Mapa mental',
      room: 'Sala',
      anonymous: 'Área anónima',
      image: 'Imagem',
      video: 'Vídeo',
      link: 'Ligação',
    },
    table: {
      column: (n) => `Coluna ${n}`,
      row: (n) => `Linha ${n}`,
      unnamed: 'sem nome',
      name: (columns, columnNames, rows, rowNames) =>
        `Tabela com ${plural('pt', columns, { one: '1 coluna', other: '# colunas' })}: ${columnNames}` +
        (rows === 0
          ? ''
          : `; ${plural('pt', rows, { one: '1 linha', other: '# linhas' })}: ${rowNames}`),
      sorted: (count, where) =>
        `${plural('pt', count, { one: 'Uma nota colocada', other: '# notas colocadas' })} em ${where}`,
      aColumn: 'uma coluna',
      aRow: 'uma linha',
      theColumn: 'a coluna',
      theRow: 'a linha',
      added: (name) => `Adicionado: ${name}`,
      removed: (name) => `Removido: ${name}`,
    },
    timeline: {
      milestone: 'Marco',
      phase: 'Fase',
      today: 'Hoje',
      week: (n) => `S${n}`,
      quarter: (n) => `T${n}`,
      scales: {
        day: 'Dias',
        week: 'Semanas',
        month: 'Meses',
        quarter: 'Trimestres',
      },
      name: (start, end, milestones, phases) =>
        `Linha temporal de ${start} a ${end}, ${plural('pt', milestones, { one: '1 marco', other: '# marcos' })}, ${plural('pt', phases, { one: '1 fase', other: '# fases' })}`,
      dated: (count, date) =>
        `${plural('pt', count, { one: 'Uma nota posta', other: '# notas postas' })} em ${date}`,
      settings: 'Definições da linha temporal',
      start: 'Início',
      end: 'Fim',
      scale: 'Escala',
      milestones: 'Marcos',
      phases: 'Fases',
      addMilestone: 'Adicionar marco',
      addPhase: 'Adicionar fase',
      noMilestones: 'Ainda não há marcos.',
      noPhases: 'Ainda não há fases.',
      title: 'Título',
      date: 'Data',
      from: 'De',
      to: 'Até',
      lane: 'Faixa',
      laneNumber: (n) => `Faixa ${n}`,
      remove: (name) => `Remover ${name}`,
    },
    matrix: {
      templates: {
        effort: {
          name: 'Esforço / valor',
          x: 'Esforço',
          y: 'Valor',
          quadrants: [
            'Ganhos rápidos',
            'Grandes apostas',
            'Tapa-buracos',
            'Sorvedouros de tempo',
          ],
        },
        urgent: {
          name: 'Urgente / importante',
          x: 'Urgência',
          y: 'Importância',
          quadrants: ['Planear', 'Fazer já', 'Descartar', 'Delegar'],
        },
        risk: {
          name: 'Probabilidade / impacto',
          x: 'Probabilidade',
          y: 'Impacto',
          quadrants: ['Vigiar', 'Agir já', 'Aceitar', 'Reduzir'],
        },
        blank: {
          name: 'Em branco',
          x: 'Eixo 1',
          y: 'Eixo 2',
        },
      },
      where: [
        'em cima à esquerda',
        'em cima à direita',
        'em baixo à esquerda',
        'em baixo à direita',
      ],
      untitled: 'sem título',
      quadrant: (where, title, count) =>
        `${where}: ${title}, ${plural('pt', count, { one: '1 nota adesiva', other: '# notas adesivas' })}`,
      name: (x, y, quadrants) =>
        `Matriz 2×2, ${x} para a direita, ${y} para cima; ${quadrants}`,
    },
    comments: {
      refusals: {
        too_many_comments:
          'Este elemento já tem tantos comentários quantos pode ter.',
        forbidden:
          'Só quem o escreveu e o proprietário do quadro podem apagar um comentário.',
      },
    },
    announce: {
      wheelPicked: (text) => `A roda escolheu ${text}.`,
      pasted: (count) =>
        plural('pt', count, {
          one: '1 elemento colado.',
          other: '# elementos colados.',
        }),
      copied: (count) =>
        plural('pt', count, {
          one: '1 elemento copiado.',
          other: '# elementos copiados.',
        }),
      imagesNotPasted: 'Não foi possível colar as imagens neste quadro.',
      pastedWithoutImages:
        'Colado sem as imagens, que não foi possível copiar para este quadro.',
      connected: (count) =>
        plural('pt', count, {
          one: 'Ligado com uma seta.',
          other: 'Ligados com # setas.',
        }),
      locked: 'Bloqueado',
      unlocked: 'Desbloqueado',
      deleted: (count) =>
        plural('pt', count, { one: 'Apagado', other: '# elementos apagados' }),
      focus: (description, at, of, selected) =>
        `${description}, ${at} de ${of}${selected ? ', selecionado' : ''}`,
      selected: (count) =>
        plural('pt', count, {
          one: 'Selecionado',
          other: 'Selecionado, # elementos ao todo',
        }),
      notSelected: (count) =>
        count === 0
          ? 'Não selecionado'
          : plural('pt', count, {
              one: 'Não selecionado, 1 elemento continua selecionado',
              other: 'Não selecionado, # elementos continuam selecionados',
            }),
      aligned: {
        left: 'Alinhados à esquerda',
        centerX: 'Alinhados pelos centros horizontais',
        right: 'Alinhados à direita',
        top: 'Alinhados em cima',
        centerY: 'Alinhados pelos centros verticais',
        bottom: 'Alinhados em baixo',
      },
      distributedX: 'Distribuídos na horizontal',
      distributedY: 'Distribuídos na vertical',
      imagesPlaced: (count) =>
        plural('pt', count, {
          one: 'Imagem colocada',
          other: '# imagens colocadas',
        }),
      pastedImage: 'Imagem colada',
      stacked: (count) =>
        plural('pt', count, {
          one: 'Uma nota empilhada',
          other: '# notas empilhadas',
        }),
      spread: (count) =>
        plural('pt', count, {
          one: '1 nota espalhada',
          other: '# notas espalhadas',
        }),
      tookTop: 'Nota de cima tirada da pilha',
      grouped: (count) => `${count} elementos agrupados`,
      ungrouped: 'Desagrupado',
      inboxOffline:
        'A caixa pode voltar a ser aberta quando o quadro estiver ligado.',
      commentsOffline:
        'Os comentários podem ser escritos e apagados quando o quadro estiver ligado.',
      commentFailed: 'Não foi possível guardar o comentário.',
      inboxFailed: 'Não foi possível abrir ou fechar a caixa.',
      timesUp: (label) =>
        label === '' ? 'O tempo acabou' : `O tempo acabou: ${label}`,
      stoppedFollowing: (name) => `Deixaste de seguir ${name}.`,
      followsYou: (name) => `${name} segue a tua vista.`,
      tooManyReactions: (count) =>
        `Esta nota já tem ${count} reações diferentes, tantas quantas pode mostrar.`,
      todoToggled: (text, done) =>
        `${text || 'Entrada'} ${done ? 'feita' : 'por fazer'}`,
      chooseFirst: 'Escolhe primeiro um emoji ou um ícone',
      linkPlaced: 'Cartão de ligação colocado',
      linkChanged: 'Ligação alterada',
      videoPlaced: 'Vídeo colocado',
      listFull: (count) => `Uma lista tem no máximo ${count} entradas`,
      chosen: (name) => `${name} escolhido. Clica no quadro para o colocar.`,
      linkCopied: 'Ligação copiada',
      timerRefusals: {
        timer_exists: 'Já há um temporizador a correr.',
        forbidden: 'Só os editores podem controlar o temporizador.',
      },
      timerOffline:
        'O temporizador pode voltar a ser controlado quando o quadro estiver ligado.',
      timersOffline:
        'Os temporizadores podem voltar a ser controlados quando o quadro estiver ligado.',
      videosOffline:
        'Os vídeos podem voltar a ser controlados quando o quadro estiver ligado.',
      timerFailed: 'Não foi possível alterar o temporizador.',
      videoFailed: 'Não foi possível controlar o vídeo.',
    },
    you: 'Tu',
    reading: {
      locked: (described) => `${described}, bloqueado`,
      noteWithDrawing: (color) =>
        `Nota adesiva (${color.toLowerCase()}) com desenho`,
      note: (color) => `Nota adesiva (${color.toLowerCase()})`,
      shape: (color, shape) => `${shape} (${color.toLowerCase()})`,
      text: 'Texto',
      drawing: (color) => `Desenho (${color.toLowerCase()})`,
      arrow: 'Seta',
      line: 'Linha',
      icon: (color, icon) => `Ícone «${icon}» (${color.toLowerCase()})`,
      emoji: (emoji) => `Emoji ${emoji}`,
      image: 'Imagem',
      link: (site) => `Ligação para ${site}`,
      video: (provider) => `Vídeo do ${provider}`,
      timer: (color, mode) => `${mode} (${color.toLowerCase()})`,
      centre: 'Centro do mapa mental',
      inName: (mode) => mode.toLowerCase(),
      topic: 'Tópico',
      parking: (color) => `Parque (${color.toLowerCase()})`,
      inbox: (color) => `Caixa de notas (${color.toLowerCase()})`,
      pad: (color) => `Bloco de notas (${color.toLowerCase()})`,
      mood: (count, average, named) =>
        `Barómetro de humor, ${named ? 'com nomes' : 'anónimo'}, ${plural('pt', count, { one: '1 resposta', other: '# respostas' })}${average === null ? '' : `, média ${average} de 100`}`,
      ranking: (color, title, count, first) =>
        `Classificação (${color.toLowerCase()})${title === '' ? '' : ` «${title}»`}, ${plural('pt', count, { one: '1 entrada', other: '# entradas' })}${first === '' ? '' : `, primeira: ${first}`}`,
      poll: (question, count, leading, named, closed) =>
        `Sondagem «${question}», ${named ? 'com nomes' : 'anónima'}, ${plural('pt', count, { one: '1 voto', other: '# votos' })}${leading === null ? '' : `, à frente: ${leading}`}${closed ? ', fechada' : ''}`,
      dotPool: (colors, named) =>
        `Reserva de pontos (${colors.toLowerCase()}), ${named ? 'com nomes' : 'anónima'}`,
      wheel: (count, pick) =>
        `Roda da sorte, ${plural('pt', count, { one: '1 entrada', other: '# entradas' })}${pick === undefined ? '' : `, última escolha: ${pick}`}`,
      dot: (color, name) =>
        `Ponto (${color.toLowerCase()})${name === undefined ? '' : ` de ${name}`}`,
      room: (color, name) => `Sala (${color.toLowerCase()}) «${name}»`,
      anonymousArea: (color, name) =>
        `Área anónima (${color.toLowerCase()}) «${name}»`,
      todo: (color, progress) =>
        `Lista de tarefas (${color.toLowerCase()})${progress === '' ? '' : `, ${progress} feitas`}`,
      level: (depth) => `nível ${depth}`,
      children: (count) =>
        count === 0
          ? 'sem subtópicos'
          : plural('pt', count, { one: '1 subtópico', other: '# subtópicos' }),
      folded: (hidden) => `recolhido, ${hidden} ocultos`,
      quoted: (kind, text) => `${kind} «${text}»`,
      between: (kind, start, end) => `${kind} entre ${start} e ${end}`,
      fromTo: (kind, start, end) =>
        [kind, start && `de ${start}`, end && `para ${end}`]
          .filter(Boolean)
          .join(' '),
      nothingSelected: 'Nada selecionado',
      oneSelected: (described) => `${described}, selecionado`,
      manySelected: (count) => `${count} elementos selecionados`,
    },
    timer: {
      notStarted: 'não iniciado',
      setTo: (time) => `definido para ${time}`,
      timesUp: 'o tempo acabou',
      left: (time, paused) => `faltam ${time}${paused ? ', em pausa' : ''}`,
      counted: (time, paused) => `${time}${paused ? ', em pausa' : ''}`,
    },
    ranking: {
      mine: 'A minha',
      result: 'Resultado',
      ownHint: 'Arrasta para ordenar a tua própria ordem',
      sortedCount: (count) =>
        count === 0
          ? 'Ainda ninguém ordenou'
          : plural('pt', count, {
              one: '1 pessoa ordenou',
              other: '# pessoas ordenaram',
            }),
      sortedBy: (names) => `Ordenado por ${names}`,
      label: (title) =>
        title === '' ? 'Classificação' : `Classificação ${title}`,
      editing: (ranking) => `A editar ${ranking}`,
      titleField: 'Título da classificação',
      entry: (place) => `Lugar ${place}`,
      emptyEntry: 'Entrada vazia',
      moveHint: 'Arrasta para mover, ou Alt + setas',
      move: (entry) => `Mover ${entry === '' ? 'a entrada' : entry}`,
      frozen: 'Congelada',
      settings: 'Definições da classificação',
      own: 'Cada pessoa ordena por si',
      ownOn:
        'Cada pessoa ordena a sua própria ordem; a classificação mostra o resultado.',
      ownOff: 'Todos ordenam uma lista comum.',
      names: 'Mostrar nomes',
      namesOn: 'O resultado indica quem ordenou.',
      namesOff: 'Ninguém vê quem ordenou como.',
      top: 'Lugares em destaque',
      fewer: 'Destacar menos lugares',
      more: 'Destacar mais lugares',
      freeze: 'Congelar a ordem',
      thaw: 'Descongelar a ordem',
      showMine: 'Mostrar a minha ordem',
      showResult: 'Mostrar o resultado',
      unrank: 'Retirar a minha ordem',
      clear: 'Retirar todas as ordens',
      addEntry: 'Adicionar entrada',
      full: (max) => `Uma classificação tem no máximo ${max} entradas.`,
      moved: (entry, place) =>
        `${entry === '' ? 'Entrada' : entry} movida para o lugar ${place}`,
      added: (entry) =>
        `${entry === '' ? 'Nota' : entry} adicionada à classificação`,
      average: (average) => `lugar médio ${average}`,
    },
    todo: {
      progress: (done, total, hidden) =>
        total === 0
          ? ''
          : `${done} de ${total}` + (hidden > 0 ? ` · ${hidden} ocultas` : ''),
    },
    poll: {
      newQuestion: 'Pergunta?',
      yes: 'Sim',
      no: 'Não',
      votes: (count) =>
        plural('pt', count, { one: '1 voto', other: '# votos' }),
      result: (count, percent) =>
        `${plural('pt', count, { one: '1 voto', other: '# votos' })}, ${percent}`,
      closed: 'Fechada',
      votedBy: (names) => `Escolhida por ${names}`,
      yourChoice: 'A tua escolha',
      settings: 'Definições da sondagem',
      question: 'Pergunta',
      answers: 'Respostas',
      answer: (n) => `Resposta ${n}`,
      addAnswer: 'Adicionar uma resposta',
      removeAnswer: (n) => `Remover a resposta ${n}`,
      multi: 'Várias respostas por pessoa',
      names: 'Mostrar quem votou',
      namesOn: 'Cada resposta mostra quem a escolheu.',
      namesOff: 'Ninguém vê quem votou em quê.',
      hide: 'Ocultar o resultado',
      hideOn: 'Só se vê o número de votos até mostrares o resultado.',
      hideOff: 'Todos veem o resultado enquanto se vota.',
      close: 'Fechar a sondagem',
      open: 'Reabrir a sondagem',
      restart: 'Recomeçar',
      yourVote: 'O teu voto',
      closedHint: 'A sondagem está fechada: ninguém pode votar.',
    },
    menu: {
      board: 'Quadro',
      selection: 'Seleção',
      selectAll: 'Selecionar tudo',
      selectSeveral: 'Selecionar vários',
      editLabel: 'Editar o título',
      unparkAll: 'Tirar todos do parque',
      duplicate: 'Duplicar',
      toFront: 'Trazer para a frente',
      toBack: 'Enviar para trás',
      connect: 'Ligar com setas',
      rotate: 'Rodar 90°',
      straighten: 'Endireitar',
      tearOff: 'Destacar uma nota',
      takeDot: 'Tirar um ponto',
      stack: 'Empilhar',
      takeTop: 'Tirar a nota de cima',
      spreadRow: 'Espalhar numa fila',
      spreadGrid: 'Espalhar numa grelha',
      group: 'Agrupar',
      ungroup: 'Desagrupar',
      lock: 'Bloquear',
      unlock: 'Desbloquear',
      delete: 'Apagar',
      align: {
        left: 'Alinhar à esquerda',
        centerX: 'Alinhar centros horizontais',
        right: 'Alinhar à direita',
        top: 'Alinhar em cima',
        centerY: 'Alinhar centros verticais',
        bottom: 'Alinhar em baixo',
      },
      distribute: {
        x: 'Distribuir na horizontal',
        y: 'Distribuir na vertical',
      },
    },
    bar: {
      colour: 'Cor',
      shapeColour: 'Cor da forma',
      timerColour: 'Cor do temporizador',
      iconColour: 'Cor do ícone',
      comments: (count) =>
        count === 0 ? 'Comentários' : `Comentários (${count})`,
      editLink: 'Editar ligação',
      playTogether: 'Reproduzir para todos',
      dotPool: 'Definições da reserva',
      dotColours: 'Cores dos pontos',
      dotColoursHint: 'Até seis.',
      dotNames: 'Mostrar nomes nos pontos',
      dotNamesOn: 'Cada ponto mostra quem o colocou.',
      dotNamesOff: 'Ninguém vê quem colocou cada ponto.',
      moodSettings: 'Definições do barómetro de humor',
      moodMine: 'O teu cursor',
      moodNotYet: 'Ainda não colocado',
      moodOf: 'de 100',
      moodUnset: 'Retirar o meu cursor',
      moodClear: 'Retirar todos os cursores',
      moodNames: 'Mostrar nomes nos cursores',
      moodNamesOn: 'Cada cursor mostra de quem é.',
      moodNamesOff: 'Ninguém vê de quem é cada cursor.',
      moodHint: 'Carrega na escala para colocar o teu cursor',
      wheelSettings: 'Definições da roda',
      wheelEntries: 'Entradas',
      wheelEntriesHint: 'Uma por linha, até 100.',
      wheelPeople: 'Adicionar as pessoas do quadro',
      wheelNotes: (count) =>
        plural('pt', count, {
          one: 'Adicionar a nota adesiva selecionada',
          other: 'Adicionar as # notas adesivas selecionadas',
        }),
      wheelOnce: 'Cada um só uma vez',
      wheelOnceOn: 'O que sai é retirado até recomeçares.',
      wheelOnceOff: 'Cada entrada pode voltar a sair.',
      wheelSpin: 'Girar',
      wheelReset: 'Recomeçar',
      wheelLeft: (left, all) => `Restam ${left} de ${all}`,
      wheelTap: 'Carrega no centro para girar',
      wheelEmpty: 'Adiciona entradas para girar',
      wheelAllPicked: 'Já saiu tudo',
      matrixSettings: 'Definições da matriz',
      matrixTemplate: 'Modelo',
      matrixTemplateHint:
        'Define os eixos, os títulos e as cores. As notas adesivas ficam onde estão.',
      matrixCounts: 'Mostrar contagem',
      matrixCountsHint: 'Cada quadrante mostra quantas notas adesivas contém.',
      textSize: 'Tamanho do texto',
      showDone: 'Mostrar feitas',
      hideDone: 'Ocultar feitas',
      defaultSize: 'Tamanho predefinido',
      spreadOut: 'Espalhar',
      react: 'Reagir',
      reactions: 'Reações',
      moreEmoji: 'Mais emoji…',
      reactWith: 'Reagir com um emoji',
      editText: 'Editar o texto',
      mark: 'Marca',
      marks: 'Marcas',
      moreMarks: 'Mais emoji e ícones…',
      removeMark: 'Remover marca',
      markWith: 'Marcar com um emoji ou um ícone',
      markNames: {
        plus: 'Mais',
        minus: 'Menos',
        thumbsUp: 'Polegar para cima',
        thumbsDown: 'Polegar para baixo',
        check: 'Visto',
        cross: 'Cruz',
        question: 'Ponto de interrogação',
        star: 'Estrela',
        warning: 'Aviso',
        idea: 'Ideia',
      },
    },
    island: {
      boardMenu: ', menu do quadro',
      background: 'Fundo',
      grid: 'Grelha',
      plain: 'Liso',
      timer: 'Temporizador',
      exportImage: 'Exportar como imagem',
      exportPdf: 'Exportar como PDF…',
      resultsPdf: 'Documento de resultados (PDF)…',
      exportFile: 'Exportar como ficheiro Boardcraft',
      snapping: 'Encaixe',
      snapGrid: 'Encaixar na grelha',
      noGrid: 'Este quadro não mostra grelha.',
      snapElements: 'Encaixar nos elementos',
      snapsBoth: 'Encaixa na grelha e nos elementos',
      snapsGrid: 'Encaixa só na grelha',
      snapsElements: 'Encaixa só nos elementos',
      snapsOff: 'Desligado',
    },
    history: {
      of: (name) => `Histórico de ${name}`,
      back: 'Voltar ao quadro',
      loading: 'A carregar o histórico…',
      empty:
        'Este quadro ainda não tem histórico. Começa com a próxima alteração.',
      gap: 'Enquanto o histórico estava desligado',
      guest: 'Um convidado ou uma conta apagada',
      somebody: 'Alguém',
      title: 'Máquina do tempo',
      stepBack: 'Passo atrás',
      stepForward: 'Passo à frente',
      pause: 'Pausa',
      play: 'Reproduzir',
      step: 'Passo',
      stepOf: (position, total) => `Passo ${position} de ${total}`,
      start: 'Início',
      speed: 'Velocidade',
      restore: 'Restaurar este estado',
      restoreTitle: 'Restaurar este estado?',
      restoreExplained: 'O quadro ficará como estava neste passo, para todos.',
    },
    editor: {
      label: 'Título',
      columnName: 'Nome da coluna',
      rowName: 'Nome da linha',
      quadrantTitle: 'Título do quadrante',
      axisName: 'Nome do eixo',
      list: (title) =>
        title === '' ? 'Lista de tarefas' : `Lista de tarefas ${title}`,
      editing: (list) => `A editar: ${list}`,
      emptyEntry: 'Entrada vazia',
      listTitle: 'Título da lista',
      title: 'Título',
      move: (entry) => `Mover ${entry === '' ? 'a entrada' : entry}`,
      dragHint: 'Arrasta para mover, ou Alt + setas',
      entry: (n) => `Entrada ${n}`,
    },
    inbox: {
      underAMinute: 'falta menos de um minuto',
      left: (hours, minutes) =>
        hours === 0
          ? `faltam ${minutes} min`
          : minutes === 0
            ? `faltam ${hours} h`
            : `faltam ${hours} h ${minutes} min`,
      minutes: (n) => `${n} min`,
      hours: (n) => `${n} h`,
      day: '1 dia',
      fallbackName: 'caixa de notas',
      closed: 'Fechada a convidados',
      scan: (left) => `Lê o código para enviar uma nota · ${left}`,
      howLong: 'Durante quanto tempo',
      openFor: (name, duration) =>
        `Abrir ${name} a convidados durante ${duration}`,
      open: 'Abrir a convidados',
      copyLink: 'Copiar ligação',
      qr: (name) => `Código QR para enviar notas para ${name}`,
      qrClosed: 'Fechada',
      close: (name) => `Fechar ${name}`,
    },
    commentsPanel: {
      title: 'Comentários',
      close: 'Fechar os comentários',
      none: 'Ainda não há comentários.',
      deleteBy: (name) => `Apagar o comentário de ${name}`,
      delete: 'Apagar o comentário',
      write: 'Escrever um comentário',
      placeholder: 'Escreve um comentário…',
      send: 'Comentar',
    },
    parking: {
      lot: 'parque',
      parkedIn: (lot) => `Estacionado em ${lot}`,
      nobody: 'Ainda ninguém estacionou',
      count: (done, total) => `Concluído: ${done} de ${total}`,
      parkMe: 'Estacionar-me',
      unparkMe: 'Tirar-me do parque',
      youUnpark: 'Tu, estacionado: sair',
      away: '(ausente)',
    },
    timerUi: {
      board: 'Temporizador do quadro',
      paused: 'Em pausa',
      startedBy: (name) => `Iniciado por ${name}`,
      startedByPrefix: 'Iniciado por ',
      resume: 'Retomar',
      stop: 'Parar',
      endSound: 'Som final',
      dialogDescription:
        'Uma contagem decrescente que todos veem neste quadro.',
      presets: 'Predefinições',
      ownTime: 'Tempo próprio',
      minutes: 'Minutos',
      seconds: 'Segundos',
      start: 'Iniciar',
      range: 'Escolhe um tempo de 5 segundos a 3 horas.',
      settings: 'Definições do temporizador',
      labelExample: 'Grupo A',
      mode: 'Modo',
      time: 'Tempo',
      resets: 'Um novo modo ou tempo repõe o temporizador.',
      sound: 'Som do temporizador',
      fallbackName: 'temporizador',
      reset: 'Repor',
      addMinute: '+1 min',
      command: (action, label) => `${action}: ${label}`,
    },
    people: {
      reconnecting: 'A ligar de novo…',
      list: 'Pessoas neste quadro',
      you: (name) => `${name} (tu)`,
      follow: (name) => `Seguir ${name}`,
      stopFollowing: (name) => `Deixar de seguir ${name}`,
      following: (name) => `A seguir ${name}`,
      share: 'Partilhar',
    },
    video: {
      name: (title, provider) =>
        title === '' ? `Vídeo do ${provider}` : `${title} (${provider})`,
      play: (name) => `Reproduzir ${name}`,
      playTogether: (name) => `Reproduzir ${name} para todos`,
      pauseTogether: (name) => `Pausar ${name} para todos`,
      close: (name) => `Fechar ${name}`,
      together: (name) => `${name}, reproduzido para todos`,
      position: (name) => `Posição em ${name}`,
      soundOn: 'Ligar o som',
      unmute: (name) => `Ligar o som de ${name}`,
      mute: (name) => `Silenciar ${name}`,
      onlyProviders: 'Só podem ser mostrados vídeos do YouTube e do Vimeo.',
      dialogDescription:
        'Cola uma ligação para um vídeo no YouTube ou no Vimeo. Nada é carregado de lá até alguém o reproduzir.',
      link: 'Ligação',
      add: 'Adicionar vídeo',
      fileSource: 'ficheiro de vídeo',
      dialogDescriptionWithFiles:
        'Cola uma ligação para um vídeo no YouTube ou no Vimeo, ou carrega o teu próprio ficheiro MP4 ou WebM.',
      orFile: 'Ou carrega um ficheiro de vídeo',
      chooseFile: 'Ficheiro de vídeo',
      fileHint: (megabytes: number) =>
        `MP4 ou WebM, no máximo ${megabytes} MB. Uma imagem do vídeo passa a ser a sua pré-visualização.`,
      upload: 'Carregar vídeo',
      uploading: (percent: number) => `A carregar … ${percent} %`,
      uploadProgress: 'Progresso do carregamento',
      tooLarge: (megabytes: number) =>
        `O vídeo é maior do que ${megabytes} MB.`,
      notPlayable:
        'Este navegador não consegue reproduzir o ficheiro. Só são aceites vídeos MP4 e WebM.',
      cannotPlayHere: 'Este vídeo não pode ser reproduzido aqui.',
      dropHint: 'Larga um ficheiro de vídeo para o carregar',
    },
    link: {
      open: (name) => `Abrir ${name} num novo separador`,
      openShort: 'Abrir ligação',
      onlyWeb:
        'Só podem ser adicionados endereços web que comecem por http:// ou https://.',
      dialogDescription:
        'Cola o endereço de uma página web. O Boardcraft lê uma vez o título, a descrição e a imagem de pré-visualização; o teu navegador não carrega a página.',
      address: 'Endereço',
      add: 'Adicionar ligação',
      editTitle: 'Editar ligação',
      reading: 'A ler a página …',
    },
    pdf: {
      title: 'Exportar como PDF',
      paper: 'Papel',
      papers: {
        fit: 'O quadro inteiro numa página',
        a4: 'A4',
        a3: 'A3',
        letter: 'Carta',
      },
      orientation: 'Orientação',
      landscape: 'Horizontal',
      portrait: 'Vertical',
      split:
        'O quadro é impresso no seu próprio tamanho e dividido por tantas páginas quantas precisar, no máximo 64.',
      print: 'Abrir a janela de impressão',
      failed: 'Não foi possível criar o PDF.',
    },
    picker: {
      emoji: 'Emoji',
      searchEmoji: 'Procurar emoji',
      loadingEmoji: 'A carregar emoji…',
      emojiFailed: 'Não foi possível carregar os emoji.',
      noEmoji: 'Nenhum emoji encontrado',
      allEmoji: 'Todos os emoji',
      icons: 'Ícones',
      searchIcons: 'Procurar ícones',
      loadingIcons: 'A carregar ícones…',
      iconsFailed: 'Não foi possível carregar os ícones.',
      noIcon: 'Nenhum ícone encontrado',
      allIcons: 'Todos os ícones',
      results: 'Resultados',
      recent: 'Recentes',
      reactHint: 'Escolhe um emoji para reagir.',
      markHint: 'Escolhe um emoji ou um ícone para o tópico.',
      emojiHint: 'Escolhe um emoji e clica no quadro.',
      iconHint: 'Escolhe um ícone e clica no quadro.',
      place: (emoji) => `Clica no quadro para colocar ${emoji}.`,
      placeQuoted: (icon) => `Clica no quadro para colocar «${icon}».`,
      kind: 'Tipo',
      category: 'Categoria',
      allCategories: 'Todas as categorias',
      opacity: 'Opacidade',
      noFill: 'Sem preenchimento',
      head: (end) => (end === 'start' ? 'Ponta no início' : 'Ponta no fim'),
      none: 'Nenhuma',
      style: 'Estilo',
      width: 'Espessura',
      form: 'Forma',
      skinTone: 'Tom de pele',
      skinTones: {
        0: 'Sem tom de pele',
        1: 'Tom de pele claro',
        2: 'Tom de pele médio-claro',
        3: 'Tom de pele médio',
        4: 'Tom de pele médio-escuro',
        5: 'Tom de pele escuro',
      },
    },
    tableControls: {
      'add-column': 'Adicionar uma coluna',
      'add-row': 'Adicionar uma linha',
      'remove-column': 'Remover esta coluna',
      'remove-row': 'Remover esta linha',
    },
    mindmap: {
      addChild: 'Adicionar um subtópico (Tab)',
      addBelow: 'Adicionar um tópico abaixo (Enter)',
    },
    minimap: {
      name: 'Minimapa',
      description:
        'Uma vista geral do quadro inteiro. Premir nele leva a vista para lá.',
    },
    words: {
      content: 'Conteúdo do quadro',
      empty: 'Ainda não há nada neste quadro.',
    },
    canvas: {
      description:
        'O quadro. Os elementos são criados, movidos e redimensionados com um ponteiro. Tab e Shift+Tab passam de elemento em elemento pela ordem de leitura, e Espaço junta o elemento à seleção ou retira-o. Control ou Command com A seleciona tudo o que não está bloqueado. As setas movem a seleção, Enter edita o seu texto, Delete apaga-a, Control ou Command com Shift e L bloqueia-a ou desbloqueia-a, e Shift+F10 ou a tecla do menu de contexto abre o seu menu, que a duplica, ordena, alinha e distribui. Com vários elementos selecionados, o menu liga-os com setas pela ordem em que foram selecionados, e Alt+Shift com uma seta adiciona uma cópia ligada ao lado do único elemento selecionado. Dois pontos seguidos do nome de um emoji, e Enter, colocam esse emoji. Segue-se uma lista de tudo o que está no quadro.',
    },
    screen: {
      loading: 'A carregar o quadro…',
      dismiss: 'Fechar',
      imageFailed: 'Não foi possível criar a imagem.',
      notFound: 'Quadro não encontrado',
      notFoundExplained: 'Este quadro não existe, ou não és membro dele.',
    },
    toolbar: {
      twoRows: 'Duas filas',
      twoColumns: 'Duas colunas',
      noRoomForOneRow:
        'Uma só fila não cabe na janela, por isso a barra de ferramentas fica em duas filas',
      noRoomForOneColumn:
        'Uma só coluna não cabe na janela, por isso a barra de ferramentas fica em duas colunas',
      tools: 'Ferramentas',
      move: 'Mover a barra de ferramentas',
      moveHint:
        'Arrasta para onde quiseres, duplo clique para repor; as setas encostam-na a uma margem',
      more: 'Mais ferramentas',
      customize: 'Personalizar a barra de ferramentas…',
      noteColour: 'Cor da nota adesiva',
      penColour: 'Cor da caneta',
      penWidth: 'Espessura da caneta',
      stylusOnly: 'Só a caneta digital desenha',
    },
    zoom: {
      island: 'Histórico e zoom',
      undo: 'Anular',
      redo: 'Refazer',
      out: 'Diminuir zoom',
      in: 'Aumentar zoom',
      reset: 'Voltar a 100 %',
      level: (percent) => `Zoom ${percent} %, voltar a 100 %`,
    },
    customizer: {
      title: 'Personalizar a barra de ferramentas',
      description:
        'Escolhe que ferramentas ficam na barra e por que ordem. As outras ficam no menu «Mais ferramentas» e mantêm as suas teclas. A escolha é guardada na tua conta.',
      buttons: 'Botões da barra de ferramentas',
      reset: 'Repor predefinição',
      saveFailed: 'Não foi possível guardar a barra de ferramentas.',
      resetFailed: 'Não foi possível repor a barra de ferramentas.',
      isReset: 'A barra de ferramentas voltou à predefinição.',
      shown: (name) => `${name} aparece na barra de ferramentas.`,
      hidden: (name) => `${name} está no menu «Mais ferramentas».`,
      show: (name) => `Mostrar ${name} na barra de ferramentas`,
      up: (name) => `Mover ${name} para cima`,
      down: (name) => `Mover ${name} para baixo`,
    },
  },
  guest: {
    closed: 'Esta caixa está fechada',
    closedHint:
      'Pede às pessoas no quadro que a abram de novo e lê o novo código.',
    offline: 'Sem ligação',
    offlineHint: 'Verifica a ligação do teu telemóvel e recarrega a página.',
    sendingAs: (name) =>
      name === '' ? 'Envias sem nome.' : `Envias como ${name}.`,
    change: 'Alterar',
    note: 'A tua nota',
    placeholder: 'Escreve uma nota…',
    sending: 'A enviar…',
    send: 'Enviar',
    sent: (count) =>
      count === 0
        ? ''
        : plural('pt', count, {
            one: '1 nota enviada',
            other: '# notas enviadas',
          }),
    done: 'Feito',
    name: 'O teu nome, mostrado nas tuas notas (opcional)',
    continue: 'Continuar',
    skip: 'Saltar',
    problems: {
      failed: 'Não foi possível enviar a nota. Tenta de novo.',
      closed: 'Esta caixa está fechada. A tua nota não foi enviada.',
      tooFast: (seconds) =>
        `Não tão depressa: espera ${seconds} segundos e envia de novo.`,
      inboxFull: 'Esta caixa já não aceita notas.',
      boardFull: 'O quadro está cheio e já não aceita notas.',
      unreachable: 'Sem ligação. A tua nota continua aqui; envia-a de novo.',
    },
  },
  timer: {
    units: {
      hours: (n) => plural('pt', n, { one: '1 hora', other: '# horas' }),
      minutes: (n) => plural('pt', n, { one: '1 minuto', other: '# minutos' }),
      seconds: (n) =>
        plural('pt', n, { one: '1 segundo', other: '# segundos' }),
    },
  },
  highlight: {
    menu: 'Mostrar a todos',
    sent: 'Mostrado a todos no quadro',
    title: (name) => `${name} quer mostrar-te uma coisa`,
    count: (count) =>
      plural('pt', count, { one: '1 elemento', other: '# elementos' }),
    jump: 'Ir para lá',
    dismiss: 'Ignorar',
    you: 'Tu',
  },
  bring: {
    actions: (name) => `Ações para ${name}`,
    one: (name) => `Trazer ${name} até mim`,
    everyone: 'Trazer todos até mim',
    broughtOne: (name) => `Trouxeste ${name} até à tua vista.`,
    broughtMany: (count) =>
      plural('pt', count, {
        one: 'Trouxeste 1 pessoa até à tua vista.',
        other: 'Trouxeste # pessoas até à tua vista.',
      }),
    title: (name) => `${name} trouxe-te até à sua vista`,
    hint: 'Segues a vista dela até te moveres.',
    back: 'Voltar',
    ok: 'OK',
  },
  assistant: {
    today: 'Hoje',
    yesterday: 'Ontem',
    button: 'Assistente de IA',
    close: 'Fechar o assistente',
    title: 'Assistente de IA',
    clear: 'Nova conversa',
    name: 'Assistente',
    you: 'Tu',
    log: 'Conversa com o assistente',
    write: 'Descreve o que queres',
    placeholder: 'Descreve o que queres no quadro…',
    send: 'Enviar',
    stop: 'Parar',
    working: 'A trabalhar…',
    stopped: 'Parado.',
    undoHint: 'Anular desfaz um pedido inteiro.',
    setUp:
      'O assistente precisa de uma chave de API. Guarda uma para este quadro nas definições dele.',
    setUpAction: 'Abrir as definições do quadro',
    gone: 'O assistente já não está disponível neste quadro.',
    privacy: (provider) =>
      `Os teus pedidos, as imagens que anexas e o conteúdo deste quadro, com o chat, os comentários e os nomes das pessoas nele, são enviados para ${provider}, que lhes responde.`,
    privacyOwn: (address) =>
      `Os teus pedidos, as imagens que anexas e o conteúdo deste quadro, com o chat, os comentários e os nomes das pessoas nele, são enviados para o servidor de IA em ${address}.`,
    privacyKept:
      'A tua conversa fica guardada para ti durante 30 dias. Só tu a podes ver; podes apagá-la a qualquer momento.',
    speak: 'Dizer o teu pedido',
    stopSpeaking: 'Terminar a gravação',
    cancelSpeaking: 'Descartar a gravação',
    recording: (time) => `A gravar ${time}`,
    transcribing: 'A transcrever o que disseste…',
    nothingHeard:
      'Não se percebeu nada. Tenta de novo, mais perto do microfone.',
    noMicrophone:
      'O navegador não deixa o Boardcraft usar o microfone. Permite-o para esta página nas definições do navegador.',
    sendRightAway: 'Enviar logo',
    privacyVoice:
      'O que dizes é enviado como gravação ao fornecedor que o transcreve. A gravação não fica guardada em lado nenhum neste servidor.',
    clearQuestion: 'Eliminar esta conversa de vez?',
    clearYes: 'Eliminar',
    confirmExpired:
      'Esta pergunta expirou. Pede de novo se ainda quiseres eliminar.',
    showOnBoard: 'Mostrar no quadro',
    buttonBack: 'Voltar à resposta do assistente',
    starters: {
      greeting: 'Olá! O que fazemos neste quadro?',
      greetingReadOnly:
        'Pergunta algo sobre este quadro, por exemplo «Resume as notas adesivas». Aqui só podes ler, por isso o assistente não altera nada.',
      show: 'Mostrar sugestões',
      hide: 'Voltar à conversa',
      items: {
        abilities: {
          title: 'O que sabes fazer?',
          line: 'Uma visão geral com exemplos',
          ask: 'O que sabes fazer?',
        },
        retro: {
          title: 'Criar uma retrospetiva',
          line: 'Três colunas com títulos',
          ask: 'Cria uma retrospetiva com as colunas «Correu bem», «A melhorar» e «Ações».',
        },
        brainstorm: {
          title: 'Reunir ideias',
          line: 'Notas adesivas sobre um tema teu',
          ask: 'Reúne dez ideias como notas adesivas sobre o tema: ',
        },
        mindMap: {
          title: 'Criar um mapa mental',
          line: 'Tópicos e ramos sobre um tema',
          ask: 'Cria um mapa mental sobre: ',
        },
        tidy: {
          title: 'Arrumar o quadro',
          line: 'Agrupar o que pertence junto',
          ask: 'Arruma o quadro e agrupa o que pertence junto.',
        },
        summaryNote: {
          title: 'Resumir numa nota adesiva',
          line: 'Os resultados em poucos pontos',
          ask: 'Resume o conteúdo deste quadro em poucos pontos numa nota adesiva ao lado.',
        },
        selectionSort: {
          title: 'Ordenar a seleção',
          line: 'Agrupar as notas selecionadas por tema',
          ask: 'Ordena por tema as notas adesivas selecionadas.',
        },
        selectionMindMap: {
          title: 'Mapa mental da seleção',
          line: 'As notas selecionadas como tópicos',
          ask: 'Cria um mapa mental a partir das notas adesivas selecionadas.',
        },
      },
    },
    abilities: {
      title: 'O que o assistente sabe fazer',
      intro: 'Toca num exemplo para o pôr no campo e ajustar.',
      back: 'Voltar',
      parts: {
        create: {
          title: 'Criar',
          text: 'Notas adesivas, formas, textos, tabelas, mapas mentais, molduras e modelos inteiros.',
          example: 'Cria uma retro com três colunas.',
        },
        format: {
          title: 'Alterar e formatar',
          text: 'Cores, tamanhos, texto, camadas, bloqueios e cópias de elementos.',
          example: 'Pinta de vermelho todas as notas sobre custos.',
        },
        tidy: {
          title: 'Arrumar',
          text: 'Alinhar elementos em filas e grelhas, ou ordenar um quadro inteiro por tema ou cor.',
          example: 'Arruma o quadro por cores.',
        },
        summarise: {
          title: 'Resumir',
          text: 'Resultados, pontos em aberto, temas, votos e próximos passos, aqui ou no quadro.',
          example: 'Resume os resultados numa nota adesiva.',
        },
        questions: {
          title: 'Responder a perguntas',
          text: 'Sobre tudo o que está no quadro, com ligações para os elementos em causa.',
          example: 'Que ideias receberam mais pontos?',
        },
        draw: {
          title: 'Desenhar',
          text: 'Desenhos de linhas com a caneta: esboços, rabiscos e marcas à mão.',
          example: 'Desenha um leão.',
        },
        workshop: {
          title: 'Conduzir workshops',
          text: 'Temporizadores, votação com pontos, salas de grupo e barómetros de humor.',
          example: 'Inicia um temporizador de cinco minutos.',
        },
      },
    },
    suggestions: 'Sugestões',
    suggest: {
      summary: {
        label: 'Resumir os resultados',
        ask: 'Resume os resultados deste quadro.',
      },
      open: {
        label: 'O que ainda está em aberto?',
        ask: 'O que ainda está em aberto neste quadro?',
      },
      selection: {
        label: 'Resumir a seleção',
        ask: 'Resume os elementos selecionados.',
      },
      themes: {
        label: 'Encontrar os temas',
        ask: 'Encontra os temas deste quadro.',
      },
      votes: {
        label: 'O que dizem os votos?',
        ask: 'O que dizem os votos neste quadro?',
      },
      next_steps: {
        label: 'Derivar os próximos passos',
        ask: 'Deriva os próximos passos deste quadro.',
      },
      document: {
        label: 'Documento de resultados (PDF)',
        ask: 'Escreve um documento de resultados deste quadro.',
      },
    },
    results: {
      save: 'Guardar como PDF',
      withBoard: 'Com uma imagem do quadro',
      boardHeading: 'O quadro',
      meta: (board: string, date: string) => `${board} · ${date}`,
      fallbackTitle: (board: string) => `Resultados de ${board}`,
      failed: 'Não foi possível criar o PDF. Tenta de novo.',
    },
    follow: {
      next_steps: {
        label: 'Criar como lista de tarefas',
        ask: 'Cria uma lista de tarefas com estes próximos passos.',
      },
      themes: {
        label: 'Ordenar as notas por tema',
        ask: 'Ordena as notas por estes temas.',
      },
      votes: {
        label: 'Marcar os vencedores',
        ask: 'Marca os vencedores no quadro.',
      },
    },
    copy: 'Copiar',
    copiedAnswer: 'Resposta copiada',
    putOnBoard: 'Pôr no quadro',
    putDone: 'A resposta está no quadro.',
    putCut:
      'A resposta está no quadro, encurtada para o comprimento que um texto pode ter.',
    grantRead: (name, where) =>
      `Permitir que o assistente leia «${name}»? O conteúdo é enviado para ${where}.`,
    grantWrite: (name, where) =>
      `Permitir que o assistente leia «${name}» e lhe acrescente cópias? O conteúdo é enviado para ${where}.`,
    grantAllow: 'Permitir',
    grantNotNow: 'Agora não',
    grantDeclined: (name) => `«${name}» não foi tocado.`,
    grantExpired: (name) => `A pergunta sobre «${name}» expirou. Pede de novo.`,
    openBoard: (name) => `Abrir o quadro «${name}»`,
    otherBoardNote: 'Anular aqui não retira as cópias de outro quadro.',
    privacyBoards:
      'Os nomes dos teus outros quadros também são enviados, o conteúdo só depois de o permitires para um quadro.',
    privacyOk: 'Entendido',
    attach: 'Anexar imagens',
    removePicture: (number) => `Remover a imagem ${number}`,
    pictureAlt: (number) => `Imagem ${number}`,
    tooManyPictures: 'No máximo quatro imagens por pedido.',
    pictureUnreadable:
      'Não é possível ler esta imagem. Experimenta PNG ou JPEG.',
    pictures: (count) =>
      plural('pt', count, {
        one: '# imagem',
        other: '# imagens',
      }),
    steps: {
      timerStarted: (time) =>
        time === ''
          ? 'Temporizador iniciado'
          : `Temporizador iniciado: ${time}`,
      timerPaused: 'Temporizador em pausa',
      timerResumed: 'Temporizador retomado',
      timerLonger: 'Temporizador: mais um minuto',
      timerStopped: 'Temporizador parado',
      timerReset: 'Temporizador reposto',
      breakoutAssigned: 'Pessoa atribuída a uma sala',
      breakoutStarted: (minutes) =>
        minutes === 0
          ? 'Salas de grupo iniciadas'
          : `Salas de grupo iniciadas: ${minutes} min`,
      breakoutEnded: 'Salas de grupo terminadas, todos de volta',
      inboxOpened: 'Caixa de entrada aberta',
      inboxClosed: 'Caixa de entrada fechada',
      wheelSpun: 'Roda da sorte girada',
      wheelReset: 'Roda da sorte recomeçada',
      highlighted: (count) =>
        plural('pt', count, {
          one: '# elemento destacado para todos',
          other: '# elementos destacados para todos',
        }),
      chatSent: 'Mensagem de chat enviada',
      commented: 'Comentário adicionado',
      breakoutShuffled: (count) =>
        plural('pt', count, {
          one: '# pessoa distribuída pelas salas',
          other: '# pessoas distribuídas pelas salas',
        }),
      dotsPlaced: (count) =>
        plural('pt', count, {
          one: '# ponto colocado',
          other: '# pontos colocados',
        }),
      peopleBrought: (count) =>
        plural('pt', count, {
          one: '# pessoa trazida até ti',
          other: '# pessoas trazidas até ti',
        }),
      broughtToFront: (count) =>
        plural('pt', count, {
          one: '# elemento trazido para a frente',
          other: '# elementos trazidos para a frente',
        }),
      copiedHere: (count) =>
        plural('pt', count, {
          one: '1 elemento copiado para aqui de outro quadro',
          other: '# elementos copiados para aqui de outro quadro',
        }),
      copiedThere: (count) =>
        plural('pt', count, {
          one: '1 elemento copiado para outro quadro',
          other: '# elementos copiados para outro quadro',
        }),
      boardCreated: 'Quadro criado',
      sentToBack: (count) =>
        plural('pt', count, {
          one: '# elemento enviado para trás',
          other: '# elementos enviados para trás',
        }),
      copied: (count) =>
        plural('pt', count, {
          one: '# elemento copiado',
          other: '# elementos copiados',
        }),
      mindMap: (count) =>
        plural('pt', count, {
          one: 'Mapa mental criado com # tópico',
          other: 'Mapa mental criado com # tópicos',
        }),
      topics: (count) =>
        plural('pt', count, {
          one: '# tópico adicionado',
          other: '# tópicos adicionados',
        }),
      sorted: (count) =>
        plural('pt', count, {
          one: '# nota adesiva ordenada na tabela',
          other: '# notas adesivas ordenadas na tabela',
        }),
      table: 'Tabela criada',
      tableChanged: 'Tabela alterada',
      timeline: 'Linha temporal criada',
      timelineChanged: 'Linha temporal alterada',
      onTimeline: (count) =>
        plural('pt', count, {
          one: '# nota adesiva colocada na linha temporal',
          other: '# notas adesivas colocadas na linha temporal',
        }),
      sortedIntoMatrix: (count) =>
        plural('pt', count, {
          one: '# nota adesiva ordenada na matriz',
          other: '# notas adesivas ordenadas na matriz',
        }),
      drawingMoved: 'Desenho movido',
      looked: 'Quadro verificado',
      drawingLabelled: (count) =>
        plural('pt', count, {
          one: '# legenda adicionada ao desenho',
          other: '# legendas adicionadas ao desenho',
        }),
      drew: (count) =>
        plural('pt', count, {
          one: '# traço desenhado com a caneta',
          other: '# traços desenhados com a caneta',
        }),
      todo: 'Lista de tarefas alterada',
      locked: (count) =>
        plural('pt', count, {
          one: '# elemento bloqueado',
          other: '# elementos bloqueados',
        }),
      unlocked: (count) =>
        plural('pt', count, {
          one: '# elemento desbloqueado',
          other: '# elementos desbloqueados',
        }),
      read: 'Quadro consultado',
      search: 'Pesquisa no quadro',
      created: (count) =>
        plural('pt', count, {
          one: '# elemento criado',
          other: '# elementos criados',
        }),
      changed: (count) =>
        plural('pt', count, {
          one: '# elemento alterado',
          other: '# elementos alterados',
        }),
      deleted: (count) =>
        plural('pt', count, {
          one: '# elemento eliminado',
          other: '# elementos eliminados',
        }),
      grouped: (count) =>
        plural('pt', count, {
          one: '# elemento agrupado',
          other: '# elementos agrupados',
        }),
      ungrouped: 'Elementos desagrupados',
      arranged: (count) =>
        plural('pt', count, {
          one: '# elemento disposto',
          other: '# elementos dispostos',
        }),
      tidied: (count) =>
        plural('pt', count, {
          one: '# elemento arrumado',
          other: '# elementos arrumados',
        }),
      other: 'Trabalho no quadro',
      failed: 'Um passo não funcionou',
    },
    confirm: (count) =>
      plural('pt', count, {
        one: 'O assistente quer eliminar # elemento. Eliminar?',
        other: 'O assistente quer eliminar # elementos. Eliminar?',
      }),
    confirmDelete: 'Eliminar',
    confirmKeep: 'Manter',
    question: {
      recommended: 'Recomendado',
      own: 'A tua própria resposta',
      send: 'Enviar',
      choose: 'Enviar a minha escolha',
      answered: (answer) => `A tua resposta: ${answer}`,
      skipped: 'Ignorada: perguntaste outra coisa.',
    },
    deleted: (count) =>
      plural('pt', count, {
        one: 'Foi eliminado # elemento.',
        other: 'Foram eliminados # elementos.',
      }),
    kept: 'Nada foi eliminado.',
    key: {
      provider: 'Fornecedor',
      providers: {
        anthropic: 'Anthropic (Claude)',
        gemini: 'Google Gemini',
        openai: 'OpenAI',
        mistral: 'Mistral',
        openrouter: 'OpenRouter',
        custom: 'Servidor próprio (compatível com OpenAI)',
      },
      address: 'Endereço do servidor',
      addressHint:
        'Onde o servidor oferece a API da OpenAI, por exemplo Ollama. O conteúdo dos quadros fica assim nos teus próprios sistemas.',
      key: 'Chave de API',
      keyHint:
        'É guardada cifrada e nunca mais é mostrada. Os pedidos são faturados a esta chave.',
      keyOptional: 'Só se o teu servidor pedir uma.',
      model: 'Modelo de IA',
      noModels:
        'O servidor não indica nenhum modelo. Escreve o nome do modelo.',
      check: 'Verificar a chave',
      store: 'Guardar a chave',
      replace: 'Substituir a chave',
      remove: 'Remover a chave',
      stored: (provider, lastFour) =>
        lastFour === ''
          ? `Está guardada uma chave para ${provider}.`
          : `Está guardada uma chave para ${provider}. Termina em ${lastFour}.`,
      noEncryption:
        'Este servidor ainda não consegue guardar chaves de API. O administrador tem de definir primeiro BOARDCRAFT_ENCRYPTION_KEY.',
    },
    settings: {
      title: 'Assistente de IA',
      explained:
        'Quem está neste quadro descreve o que quer, e o assistente lê e altera o quadro por essa pessoa. Nunca tem mais permissões do que quem pede.',
      enabled: 'Assistente neste quadro',
      on: 'O assistente está ligado neste quadro.',
      off: 'O assistente está desligado neste quadro.',
      usesServerKey:
        'Este quadro usa a chave de API do servidor. Com uma chave própria, o quadro tem os seus próprios limites.',
      noKey:
        'Ainda não está guardada nenhuma chave de API, por isso o assistente não pode ser usado.',
      ownKey: 'Este quadro usa uma chave de API própria.',
      boardKeysOff:
        'O administrador deste servidor não deixa os quadros guardarem chaves próprias.',
      personLimit: 'Pedidos por pessoa e por dia',
      boardLimit: 'Pedidos neste quadro por dia',
      limitHint:
        'Os dois limites protegem os custos da tua chave. Com 0 ninguém pode pedir.',
      usedToday: (count) =>
        plural('pt', count, {
          one: '# pedido hoje neste quadro.',
          other: '# pedidos hoje neste quadro.',
        }),
    },
    admin: {
      title: 'Assistente de IA nos quadros',
      description:
        'Um painel em cada quadro onde as pessoas descrevem o que querem. Precisa de uma chave de API de um fornecedor de IA: uma para todo o servidor ou uma por quadro.',
      enabled: 'Oferecer o assistente',
      enabledHint: 'Desligado, nenhum quadro mostra o assistente.',
      boardKeys: 'Os quadros podem guardar a sua própria chave',
      boardKeysHint:
        'Os proprietários guardam uma chave nas definições do quadro e pagam eles os pedidos.',
      forAllBoards: 'Usar a chave do servidor em todos os quadros',
      forAllBoardsHint:
        'Os quadros sem chave própria usam a chave abaixo. Desligado, só os quadros com chave própria têm o assistente.',
      speech: 'Serviço de voz',
      speechHint:
        'Transcreve os pedidos falados nos quadros cujo fornecedor não aceita voz, como o Claude. Os quadros com Gemini, OpenAI ou Mistral usam a sua própria chave.',
      speechModelHint:
        'O modelo que transcreve a voz, por exemplo gpt-4o-mini-transcribe, voxtral-mini-latest, whisper-1 ou um modelo Gemini.',
      speechStore: 'Guardar o serviço de voz',
      speechRemove: 'Remover o serviço de voz',
      speechStored: (provider, model) =>
        `A voz é transcrita por ${provider} com o modelo ${model}.`,
      serverKey: 'Chave do servidor',
      keepConversations: 'Guardar as conversas com o assistente',
      keepConversationsHint:
        'Guardadas cifradas durante 30 dias, visíveis apenas para a própria pessoa. Desligado, uma conversa termina com o separador do navegador.',
      keepConversationsOff:
        'Ao desligar, todas as conversas guardadas são eliminadas.',
      keepConversationsOffYes: 'Desligar e eliminar',
      readsImages: 'O modelo lê imagens',
      readsImagesHint:
        'Para um servidor próprio: é possível anexar imagens e o assistente vê as imagens de um quadro. Liga só se o modelo conseguir ver.',
      dailyLimit: 'Pedidos por pessoa e por dia',
      dailyLimitHint: 'Com a chave do servidor, contados em todos os quadros.',
      month: (requests, input, output) =>
        `Este mês com a chave do servidor: ${requests} pedidos, ${input} tokens lidos, ${output} tokens escritos.`,
    },
  },
  chat: {
    button: 'Chat',
    close: 'Fechar o chat',
    title: 'Chat',
    none: 'Ainda não há mensagens. Diz olá!',
    you: 'Tu',
    write: 'Escrever uma mensagem',
    placeholder: 'Escreve uma mensagem…',
    send: 'Enviar',
    hint: 'Enter envia, Shift+Enter cria uma linha nova.',
    delete: 'Apagar mensagem',
    deleteBy: (name) => `Apagar a mensagem de ${name}`,
    newMessages: 'Mensagens novas',
    older: 'A carregar mensagens anteriores…',
    log: 'Mensagens do chat',
    unread: (count) =>
      plural('pt', count, {
        one: 'Chat, # mensagem nova',
        other: 'Chat, # mensagens novas',
      }),
    arrived: (name) => `Nova mensagem de ${name} no chat`,
    offline: 'O chat volta a funcionar quando a ligação voltar.',
    failed: 'Não foi possível enviar a mensagem.',
    refusals: {
      chat_too_fast:
        'Estás a escrever depressa. Espera um momento e envia de novo.',
      forbidden:
        'Só quem a escreveu e o proprietário do quadro podem apagar uma mensagem.',
      invalid_chat: 'Uma mensagem tem de 1 a 1000 caracteres.',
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
  textFormat: {
    title: 'Formatação do texto',
    style: 'Estilo',
    bold: 'Negrito',
    italic: 'Itálico',
    underline: 'Sublinhado',
    strike: 'Rasurado',
    align: 'Alinhamento horizontal',
    left: 'Alinhar à esquerda',
    center: 'Centrar',
    right: 'Alinhar à direita',
    valign: 'Alinhamento vertical',
    top: 'Em cima',
    middle: 'Ao meio',
    bottom: 'Em baixo',
    font: 'Tipo de letra',
    fonts: {
      sans: 'Sem serifa',
      serif: 'Com serifa',
      mono: 'Monoespaçado',
      hand: 'Manuscrito',
    },
    size: 'Tamanho',
    sizes: {
      s: 'Pequeno',
      m: 'Médio',
      l: 'Grande',
      xl: 'Muito grande',
    },
  },
  floatingPanel: {
    move: 'Mover o painel',
    resize: 'Redimensionar o painel',
    reset: 'Voltar à margem',
  },
}
