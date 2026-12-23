import type { Messages } from './en'
import { plural } from './plural'

/*
 * Français, en tutoyant.
 * Termes : board → tableau, sticky note → note adhésive, element → élément,
 * folder → dossier, template → modèle, member → membre, guest → invité,
 * toolbar → barre d’outils, owner/editor/viewer → propriétaire/éditeur/lecteur,
 * passkey → clé d’accès, sign in → se connecter.
 */
export const messages: Messages = {
  nav: {
    allBoards: 'Tous les tableaux',
    recent: 'Récents',
    shared: 'Partagés avec moi',
    trash: 'Corbeille',
    templates: 'Modèles',
    settings: 'Paramètres',
    admin: 'Administration',
  },
  shell: {
    accountMenu: (name) => `${name}, compte`,
    signOut: 'Se déconnecter',
    mainNavigation: 'Navigation principale',
    navigation: 'Navigation',
    openNavigation: 'Ouvrir la navigation',
    closeNavigation: 'Fermer la navigation',
  },
  versions: {
    webApp: 'Application web',
    server: 'Serveur',
    differ: 'les versions diffèrent',
    version: 'Version',
  },
  common: {
    save: 'Enregistrer',
    saved: 'Enregistré',
    yes: 'Oui',
    no: 'Non',
    cancel: 'Annuler',
    close: 'Fermer',
    remove: 'Retirer',
    loading: 'Chargement…',
    tryAgain: 'Réessayer',
    copy: 'Copier',
    copied: 'Copié',
    copyFailed: 'La copie n’a pas fonctionné. Sélectionne le lien et copie-le.',
  },
  auth: {
    signIn: 'Se connecter',
    register: 'S’inscrire',
    email: 'Adresse e-mail',
    password: 'Mot de passe',
    name: 'Nom',
    nameHint: 'Visible par les personnes avec qui tu travailles.',
    passwordHint: 'Au moins 10 caractères.',
    accountDeleted: 'Ton compte a été supprimé.',
    confirmationSentAgain:
      'Si cette adresse attend sa confirmation, nous avons envoyé un nouveau lien.',
    sendLinkAgain: 'Renvoyer le lien',
    forgotPasswordLink: 'Mot de passe oublié ?',
    or: 'ou',
    signInWithPasskey: 'Se connecter avec une clé d’accès',
    signInWith: (provider) => `Se connecter avec ${provider}`,
    noAccountYet: 'Pas encore de compte ?',
    haveAccount: 'Tu as déjà un compte ?',
    backToSignIn: 'Retour à la connexion',
    confirmYourEmail: 'Confirme ton adresse e-mail',
    linkSentTo: [
      'Nous avons envoyé un lien à ',
      '. Ouvre-le pour terminer ton inscription.',
    ],
    passkeyCancelled:
      'Aucun compte n’a été créé. Réessaie, ou utilise plutôt un mot de passe.',
    createAccount: 'Créer un compte',
    createAccountWithPasskey: 'Créer un compte avec une clé d’accès',
    usePasskeyInstead: 'Utiliser plutôt une clé d’accès',
    usePasswordInstead: 'Utiliser plutôt un mot de passe',
    passkeyExplained:
      'Tu te connectes avec ton empreinte, ton visage ou le code PIN de ton appareil. Pas besoin de mot de passe.',
    forgotPassword: 'Mot de passe oublié',
    noEmailDelivery:
      'Cette instance n’envoie pas d’e-mails. Demande à un administrateur de cette instance un lien pour choisir un nouveau mot de passe.',
    resetLinkSent:
      'Si un compte existe avec cette adresse, nous avons envoyé un lien pour choisir un nouveau mot de passe. Il est valable une heure.',
    forgotPasswordExplained:
      'Saisis l’adresse e-mail de ton compte. Nous t’envoyons un lien pour choisir un nouveau mot de passe.',
    sendLink: 'Envoyer le lien',
    setNewPassword: 'Choisir un nouveau mot de passe',
    askForNewLink: 'Demander un nouveau lien',
    passwordChanged:
      'Ton mot de passe a été modifié. Connecte-toi avec le nouveau.',
    newPassword: 'Nouveau mot de passe',
    setPassword: 'Définir le mot de passe',
    confirmation: 'Confirmation de l’adresse e-mail',
    confirming: 'Confirmation…',
    confirmed: 'Ton adresse e-mail est confirmée.',
    goToBoardcraft: 'Aller sur Boardcraft',
    signInFaster: 'Connecte-toi plus vite la prochaine fois',
    signInFasterExplained:
      'Avec une clé d’accès, tu te connectes avec ton empreinte, ton visage ou le code PIN de ton appareil au lieu du mot de passe. Tu peux aussi le faire plus tard dans les paramètres.',
    setUpPasskey: 'Configurer une clé d’accès',
    notNow: 'Pas maintenant',
    chooseFirstPassword: 'Choisis ton mot de passe',
  },
  passkeyName: {
    iPhone: 'iPhone ou iPad',
    android: 'appareil Android',
    windows: 'PC Windows',
    linux: 'PC Linux',
    on: (system) => `Clé d’accès sur ${system}`,
    passkey: 'Clé d’accès',
  },
  notFound: {
    title: 'Page introuvable',
    text: 'Il n’y a encore rien à cette adresse.',
    back: 'Retour à tous les tableaux',
  },
  update: {
    available: 'Une nouvelle version de Boardcraft est disponible.',
    availableOffline:
      'Une nouvelle version de Boardcraft est disponible. Tes modifications ne sont pas encore enregistrées ; la page se recharge dès que la connexion revient.',
    reload: {
      idle: 'Recharger maintenant',
      saving: 'Enregistrement…',
      offline: 'En attente de la connexion…',
    },
    close: 'Fermer l’avis de mise à jour',
  },
  errors: {
    unreachable: 'Serveur injoignable. Réessaie dans un instant.',
    serverNotReachable: 'Serveur injoignable',
    fallback: 'Quelque chose s’est mal passé. Réessaie.',
    tooManyAttempts: (minutes) =>
      plural('fr', minutes, {
        one: 'Trop de tentatives. Réessaie dans # minute.',
        other: 'Trop de tentatives. Réessaie dans # minutes.',
      }),
    invalidLinkLong:
      'Ce lien n’est plus valable. Un lien fonctionne une seule fois et pendant un temps limité.',
    codes: {
      invalid_credentials: 'L’adresse e-mail ou le mot de passe est incorrect.',
      email_in_use: 'Un compte existe déjà avec cette adresse e-mail.',
      invalid_email: 'Saisis une adresse e-mail valide.',
      disposable_email:
        "Les adresses de services d'e-mail jetables ne sont pas acceptées. Saisis une adresse e-mail habituelle.",
      invalid_email_domain:
        'Saisis un domaine par ligne, comme example.com, et 1 000 au plus.',
      password_too_short:
        'Le mot de passe doit comporter au moins 10 caractères.',
      registration_closed: 'Les inscriptions sont fermées sur cette instance.',
      email_unconfirmed:
        'Confirme d’abord ton adresse e-mail : ouvre le lien que nous t’avons envoyé.',
      invalid_link: 'Ce lien n’est plus valable.',
      wrong_password: 'Le mot de passe actuel est incorrect.',
      last_sign_in_method:
        'C’est le seul moyen de te connecter à ton compte. Ajoutes-en d’abord un autre.',
      oidc_unavailable:
        'Le service de connexion est injoignable pour le moment.',
      oidc_failed:
        'La connexion via le fournisseur n’a pas fonctionné. Réessaie.',
      oidc_no_email:
        'Le fournisseur n’a pas communiqué d’adresse e-mail, dont Boardcraft a besoin.',
      oidc_account_exists:
        'Un compte existe déjà avec cette adresse e-mail. Connecte-toi à ce compte et relie le fournisseur dans les paramètres.',
      no_such_account:
        'Aucun compte n’existe avec cette adresse e-mail. Envoie plutôt un lien d’invitation.',
      already_member: 'Cette personne est déjà membre du tableau.',
      invitation_invalid: 'Ce lien d’invitation n’est plus valable.',
      forbidden: 'Ton rôle ne le permet pas.',
      account_disabled:
        'Ce compte est désactivé. Adresse-toi à un administrateur de cette instance.',
      own_account: 'Impossible de faire cela à ton propre compte.',
      confirmation_mismatch:
        'Saisis l’adresse e-mail de ton compte pour confirmer.',
      last_administrator:
        'Tu es le dernier administrateur. Nomme d’abord quelqu’un d’autre administrateur.',
      last_owner:
        'Un tableau a besoin d’un propriétaire. Nomme d’abord quelqu’un d’autre propriétaire.',
      no_such_member: 'Cette personne n’est plus membre du tableau.',
      invalid_description: 'Une description compte au plus 500 caractères.',
      template_exists:
        'Ce tableau est déjà un modèle. Mets plutôt le modèle à jour.',
      source_gone:
        'Le tableau d’origine de ce modèle n’existe plus ou ne t’appartient plus.',
      own_template: 'Tu ne peux pas noter ton propre modèle.',
      template_gone: 'Ce modèle n’existe plus.',
      oidc_connected_elsewhere:
        'Ce compte du fournisseur est déjà relié à un autre compte Boardcraft.',
      image_too_large: 'L’image dépasse 10 Mo.',
      unsupported_image:
        'Seules les images PNG, JPEG, GIF, WebP et SVG peuvent aller sur un tableau.',
      images_unavailable: 'Cette instance n’a pas de stockage pour les images.',
      image_not_stored:
        'L’image n’a pas pu être enregistrée. Réessaie plus tard.',
      not_a_video: 'Seules les vidéos YouTube et Vimeo peuvent être affichées.',
      video_unavailable: 'Cette vidéo n’est pas publique.',
      videos_off: 'Les vidéos sont désactivées sur cette instance.',
      not_a_link:
        'Seules les adresses web commençant par http:// ou https:// peuvent être ajoutées.',
      video_too_large:
        'La vidéo dépasse la taille autorisée par cette instance.',
      unsupported_video:
        'Seules les vidéos MP4 et WebM peuvent être placées sur un tableau.',
      video_uploads_off: 'Cette instance n’accepte pas de fichiers vidéo.',
      video_not_stored:
        'La vidéo n’a pas pu être enregistrée. Réessaie plus tard.',
      video_not_received: 'La vidéo n’est pas arrivée en entier. Réessaie.',
      invalid_board_file:
        'Ce fichier n’est pas un fichier de tableau Boardcraft valide.',
      board_file_too_large: 'Le fichier est trop volumineux pour être importé.',
      board_file_too_new:
        'Le fichier provient d’une version plus récente de Boardcraft. Mets à jour cette instance pour l’importer.',
      board_file_not_read: 'Le fichier n’a pas pu être lu. Réessaie plus tard.',
      miro_backup_file:
        'Miro chiffre ses fichiers de sauvegarde (.rtb), ils ne peuvent donc pas être importés. Importe plutôt le tableau par son lien avec « Importer depuis Miro ».',
      board_file_video_too_large:
        'Une vidéo du fichier dépasse la taille autorisée par cette instance.',
      invalid_video_limit:
        'Le plus grand fichier vidéo doit être compris entre 0 et 2000 Mo.',
      too_many_videos: 'Au plus 20 vidéos peuvent être collées à la fois.',
      invalid_language: 'Cette langue n’est pas proposée.',
      guest_link_invalid: 'Ce lien invité n’est plus valable.',
      too_many_joins:
        'Trop d’invités ont rejoint depuis ici. Attends un moment et réessaie.',
      invalid_guest_name: 'Donne un nom de 1 à 40 caractères.',
      guest_links_off: 'Les liens invités sont désactivés sur cette instance.',
      guest_not_joined: 'Rejoins d’abord le tableau avec un nom.',
      no_encryption_key:
        'Ce serveur ne peut pas encore enregistrer de clés d’API. Son administrateur doit d’abord définir BOARDCRAFT_ENCRYPTION_KEY.',
      invalid_provider: 'Choisis un fournisseur.',
      invalid_key: 'Saisis la clé d’API.',
      invalid_address:
        'Saisis l’adresse de l’API OpenAI du serveur, par exemple http://ollama:11434/v1.',
      invalid_model: 'Choisis un modèle.',
      invalid_limit: 'Une limite est un nombre de 0 à 100 000.',
      board_keys_off:
        'Sur ce serveur, les tableaux ne peuvent pas enregistrer leur propre clé.',
      key_refused:
        'Le fournisseur refuse la clé d’API. Vérifie la clé dans les paramètres.',
      model_refused:
        'Le fournisseur ne propose pas le modèle choisi pour cette clé. Choisis un autre modèle dans les paramètres.',
      provider_busy:
        'Le fournisseur d’IA est surchargé ou injoignable. Réessaie dans un instant.',
      limit_reached:
        'Tu as utilisé toutes tes demandes à l’assistant pour aujourd’hui.',
      board_limit_reached:
        'Ce tableau a utilisé toutes ses demandes à l’assistant pour aujourd’hui.',
      too_long:
        'Le tableau et la conversation sont trop longs pour le modèle. Commence une nouvelle conversation ou sélectionne moins d’éléments.',
      declined: 'Le modèle a refusé cette demande.',
      timeout:
        'La demande a pris trop de temps et a été arrêtée. Ce qui était fait jusque-là reste.',
      failed: 'L’assistant n’a pas pu terminer la demande. Réessaie.',
      no_key:
        'Aucune clé d’API n’est enregistrée pour l’assistant de ce tableau.',
      bad_audio:
        'L’enregistrement n’a pas pu être utilisé. Enregistre à nouveau, deux minutes au plus.',
      no_voice: 'Les demandes vocales ne sont pas configurées pour ce tableau.',
      voice_limit_reached:
        'Trop d’enregistrements en peu de temps. Réessaie dans quelques minutes.',
      voice_refused:
        'Le service vocal refuse la clé ou le modèle. Un administrateur doit vérifier les réglages.',
      voice_failed:
        'L’enregistrement n’a pas pu être transcrit. Réessaie dans un instant.',
      no_images:
        'Ce modèle ne sait pas lire les images. Demande sans images ou choisis un autre modèle.',
      bad_image:
        'Une image n’a pas pu être lue. Joins des images PNG, JPEG, WebP ou GIF de 5 Mo au plus.',
      assistant_busy: 'Une de tes demandes est encore en cours sur ce tableau.',
      invalid_confirmation:
        'Cette confirmation n’est plus valable. Demande à nouveau.',
      delete_refused: 'Les éléments n’ont pas pu être supprimés.',
      invalid_text: 'Une demande compte de 1 à 4000 caractères.',
    },
  },
  roles: {
    owner: 'Propriétaire',
    editor: 'Éditeur',
    viewer: 'Lecteur',
  },
  join: {
    loading: 'Chargement de l’invitation…',
    invalid: 'Ce lien d’invitation n’est plus valable',
    invalidExplained:
      'Il a été révoqué, ou le tableau n’existe plus. Demande un nouveau lien à la personne propriétaire du tableau.',
    goToBoards: 'Aller à tes tableaux',
    alreadyMember: 'Tu es déjà membre de',
    openBoard: 'Ouvrir le tableau',
    invites: (owner) => `${owner} t’invite sur le tableau`,
    upgrade: (current, offered) => {
      const role = {
        owner: 'propriétaire',
        editor: 'éditeur',
        viewer: 'lecteur',
      }
      return `Tu es ${role[current]} de ce tableau. Ce lien fait de toi un ${role[offered]}.`
    },
    asRole: {
      editor: 'En tant qu’éditeur, tu peux modifier le tableau.',
      viewer: 'En tant que lecteur, tu peux consulter le tableau.',
    },
    join: 'Rejoindre le tableau',
    folder: {
      invites: (owner: string) => `${owner} t’invite dans le dossier`,
      open: 'Ouvrir le dossier',
      upgrade: (
        current: 'owner' | 'editor' | 'viewer',
        offered: 'editor' | 'viewer',
      ) => {
        const role = {
          owner: 'propriétaire',
          editor: 'éditeur',
          viewer: 'lecteur',
        }
        return `Tu es ${role[current]} de ce dossier. Ce lien fait de toi un ${role[offered]}.`
      },
      asRole: {
        editor:
          'En tant qu’éditeur, tu peux modifier tous les tableaux du dossier.',
        viewer:
          'En tant que lecteur, tu peux consulter tous les tableaux du dossier.',
      },
      join: 'Rejoindre le dossier',
    },
  },
  connect: {
    expired: 'Cette demande a expiré',
    expiredText: 'Relance la connexion dans l’application qui t’a envoyé ici.',
    kicker: 'Connecter un assistant',
    wants: (name: string) => `${name} veut utiliser tes tableaux`,
    checked: (host: string) => `Le nom est confirmé par ${host}.`,
    unchecked:
      'L’application s’est donné ce nom elle-même ; Boardcraft ne peut pas le confirmer.',
    returnsTo: 'Si tu acceptes, tu reviens sur',
    mayAs: (name: string) => `En tant que ${name}, elle peut :`,
    read: 'Voir les tableaux que tu peux ouvrir et tout ce qu’ils contiennent',
    write:
      'Créer, modifier, déplacer et supprimer des éléments sur les tableaux que tu peux modifier',
    offline: 'Rester connectée jusqu’à ce que tu la déconnectes',
    limits:
      'Elle n’a jamais plus de droits que toi sur un tableau. Tu peux la déconnecter à tout moment dans les paramètres.',
    allow: 'Autoriser',
    deny: 'Refuser',
  },
  settings: {
    language: {
      title: 'Langue',
      description:
        'La langue de Boardcraft et des e-mails qu’il t’envoie. Enregistrée avec ton compte.',
      browser: 'Comme le navigateur',
    },
    profile: {
      title: 'Profil',
      description:
        'Ta photo et ton nom tels que les autres les voient, et l’adresse avec laquelle tu te connectes.',
      changePicture: 'Changer la photo',
      choosePicture: 'Choisir une photo',
      removePicture: 'Retirer la photo',
      pictureHint:
        'Affichée à la place de tes initiales, par exemple sur les tableaux où tu es.',
      nameSaved: 'Ton nom a été enregistré.',
      saveName: 'Enregistrer le nom',
      emailChanged: 'Ton adresse e-mail a été modifiée.',
      emailLinkSent: [
        'Nous avons envoyé un lien à ',
        '. Ton adresse change quand tu l’ouvres.',
      ],
      passwordNeeded: 'Nécessaire pour changer l’adresse e-mail.',
      changeEmail: 'Changer l’adresse e-mail',
    },
    picture: {
      title: 'Photo de profil',
      explained:
        'Fais glisser la photo ou utilise les flèches pour choisir ce qui est montré ; zoome avec le curseur, la molette ou + et −. Les autres la voient dans un cercle.',
      notAnImage:
        'Ce fichier ne peut pas être affiché comme image. Choisis une image PNG, JPEG, GIF ou WebP.',
      section: 'Partie de la photo',
      zoom: 'Zoom',
      save: 'Enregistrer la photo',
      cannotCrop: 'Ce navigateur ne peut pas recadrer la photo.',
      notSaved: 'La photo n’a pas pu être enregistrée. Réessaie.',
    },
    password: {
      title: 'Mot de passe',
      descriptionWith:
        'Changer le mot de passe te déconnecte sur tes autres appareils.',
      descriptionWithout:
        'Ton compte n’a pas encore de mot de passe. Avec un mot de passe, tu peux aussi te connecter sans les autres moyens.',
      changed: 'Ton mot de passe a été modifié.',
      removed: 'Ton mot de passe a été supprimé.',
      current: 'Mot de passe actuel',
      change: 'Changer le mot de passe',
      removeHint:
        'Avec une clé d’accès ou le service de connexion, tu n’as pas besoin de mot de passe.',
      remove: 'Supprimer le mot de passe',
      removeTitle: 'Supprimer ton mot de passe ?',
      removeExplained:
        'Tu te connectes alors uniquement avec une clé d’accès ou le service de connexion, et tu es déconnecté sur tes autres appareils. Tu peux redéfinir un mot de passe à tout moment.',
    },
    passkeys: {
      title: 'Clés d’accès',
      description:
        'Connecte-toi avec ton empreinte, ton visage ou le code PIN de ton appareil au lieu du mot de passe.',
      none: 'Tu n’as pas encore de clé d’accès.',
      list: 'Tes clés d’accès',
      added: (when) => `Ajoutée le ${when}`,
      lastUsed: (when) => `dernière utilisation ${when}`,
      removeNamed: (name) => `Retirer ${name}`,
      unsupported: 'Ce navigateur ne prend pas en charge les clés d’accès.',
      newName: 'Nom de la nouvelle clé d’accès',
      newNameHint:
        'T’aide à distinguer tes clés d’accès, par exemple par l’appareil.',
      add: 'Ajouter une clé d’accès',
      removeTitle: 'Retirer cette clé d’accès ?',
      removeExplained: (name) =>
        `« ${name} » ne permet plus de se connecter. La clé reste sur ton appareil jusqu’à ce que tu l’y supprimes.`,
      removeConfirm: 'Retirer la clé d’accès',
    },
    oidc: {
      description: (provider) => `Se connecter à Boardcraft via ${provider}.`,
      disconnected: (provider) => `${provider} n’est plus relié.`,
      connected: (provider) => `${provider} est maintenant relié.`,
      isConnected: 'Relié à ton compte.',
      isNotConnected: 'Non relié à ton compte.',
      disconnect: 'Délier',
      connect: 'Relier',
    },
    appearance: {
      title: 'Apparence',
      description: 'L’apparence de Boardcraft dans ce navigateur.',
      scheme: 'Thème de couleurs',
      schemes: {
        light: 'Clair',
        dark: 'Sombre',
        system: 'Comme le système',
      },
      schemeHint:
        'Les tableaux restent du papier clair dans les deux cas, pour que ce qui y est dessiné soit pareil pour tout le monde.',
      glass: 'Effet verre',
      glassHint:
        'Les surfaces sont translucides et laissent transparaître la planche à dessin.',
      glassOverride:
        'Ton système demande moins de transparence, l’effet verre reste donc désactivé.',
      glassStrength: 'Intensité',
      glassStrengthHint:
        'Ce qui se trouve dessous transparaît plus ou moins à travers les surfaces.',
    },
    toolbar: {
      title: 'Barre d’outils',
      description:
        'Les outils affichés dans la barre d’outils d’un tableau, et dans quel ordre. Les autres restent dans le menu « Plus d’outils » et gardent leurs touches. Enregistré avec ton compte.',
    },
    assistants: {
      title: 'Assistants et API',
      description:
        'Laisse des assistants IA comme Claude lire et modifier tes tableaux, avec tes droits.',
      off: 'L’administration a désactivé les assistants.',
      address: 'Adresse du serveur MCP',
      howTo:
        'Ajoute cette adresse comme connecteur personnalisé dans Claude, ou comme serveur MCP distant dans un autre assistant. Tu te connectes ici et tu choisis ce qu’il peut faire. Pour les assistants qui ne peuvent pas se connecter, crée un jeton ci-dessous et envoie-le comme',
      warning:
        'Le texte d’un tableau peut tenter de diriger un assistant. Ne connecte que des assistants de confiance et préfère « Lecture seule » quand cela suffit.',
      apps: 'Applications connectées',
      noApps: 'Aucune application n’est connectée.',
      appLine: (access: string, connected: string, lastUsed: string) =>
        `${access} · connectée le ${connected} · dernière utilisation ${lastUsed}`,
      disconnectNamed: (name: string) => `Déconnecter ${name}`,
      disconnect: 'Déconnecter',
      tokens: 'Jetons d’accès',
      noTokens: 'Tu n’as aucun jeton d’accès.',
      expires: (date: string) => `expire le ${date}`,
      expired: (date: string) => `expiré le ${date}`,
      neverExpires: 'n’expire pas',
      lastUsed: (date: string) => `dernière utilisation ${date}`,
      neverUsed: 'jamais utilisé',
      revokeNamed: (name: string) => `Révoquer ${name}`,
      revoke: 'Révoquer',
      readOnly: 'Lecture seule',
      readWrite: 'Lecture et modification',
      newToken: 'Nouveau jeton d’accès',
      name: 'Nom du nouveau jeton',
      nameHint:
        'Où tu l’utilises, par exemple « Claude Code sur mon portable ».',
      access: 'Ce qu’il peut faire',
      expiry: 'Expire après',
      days30: '30 jours',
      days90: '90 jours',
      year: 'Un an',
      never: 'Jamais',
      create: 'Créer le jeton',
      createdTitle: 'Copie ton nouveau jeton',
      createdText:
        'Il n’est affiché que cette fois. Garde-le comme un mot de passe : qui l’a peut travailler sur tes tableaux.',
      done: 'Terminé',
      revokeTitle: 'Révoquer ce jeton ?',
      disconnectTitle: (name: string) => `Déconnecter ${name} ?`,
      endText: (name: string) =>
        `« ${name} » n’a plus accès à tes tableaux, dès maintenant.`,
      revokeToken: 'Révoquer le jeton',
      apiOff: 'L’administration a désactivé l’API publique.',
      apiAddress: 'Adresse de l’API publique',
      apiHowTo:
        'Les scripts et autres outils l’appellent avec un jeton créé ci-dessous, envoyé ainsi :',
      docs: 'Documentation de l’API (Swagger)',
      allBoards: 'tous les tableaux',
      onBoard: (name) => `seulement « ${name} »`,
      boardTokensHint:
        'Un jeton pour un seul tableau se crée dans les paramètres de ce tableau.',
    },
    about: {
      title: 'À propos',
      product: 'Produit',
      productName: 'Boardcraft, un tableau blanc collaboratif en temps réel',
      differ: 'L’application web et le serveur ont des versions différentes.',
      commit: 'Commit',
    },
    deleteAccount: {
      title: 'Supprimer le compte',
      description: 'Supprime ton compte et quitte cette instance pour de bon.',
      open: 'Supprimer le compte…',
      confirmTitle: 'Supprimer ton compte ?',
      explained:
        'Tu ne pourras plus te connecter et tu seras retiré de chaque tableau. Ce que tu as mis sur les tableaux des autres y reste. Cette action est irréversible.',
      looking: 'Examen de tes tableaux…',
      lastAdministrator:
        'Tu es le dernier administrateur de cette instance. Nomme d’abord quelqu’un d’autre administrateur, pour que l’instance en garde un.',
      handedOver: (count) =>
        plural('fr', count, {
          one: '1 tableau que tu partages avec d’autres passe à l’un de ses membres : un éditeur s’il y en a un, sinon un lecteur.',
          other:
            '# tableaux que tu partages avec d’autres passent à l’un de leurs membres : un éditeur s’il y en a un, sinon un lecteur.',
        }),
      deleted: (count) =>
        plural('fr', count, {
          one: '1 tableau que toi seul utilises ou qui est dans ta corbeille est supprimé définitivement.',
          other:
            '# tableaux que toi seul utilises ou qui sont dans ta corbeille sont supprimés définitivement.',
        }),
      noBoards: 'Tu ne possèdes aucun tableau.',
      typeToConfirm: (email) => `Saisis ${email} pour confirmer`,
      confirm: 'Supprimer mon compte',
    },
  },
  templates: {
    intro:
      'Des tableaux que les personnes de cette instance partagent comme point de départ.',
    order: 'Ordre',
    orders: { best: 'Les mieux notés', newest: 'Les plus récents' },
    search: 'Rechercher des modèles',
    loading: 'Chargement des modèles…',
    none: 'Pas encore de modèles',
    noneExplained:
      'Transforme un tableau qui t’appartient en modèle avec « Publier comme modèle » dans son menu. Tout le monde sur cette instance pourra alors commencer un tableau à partir de lui.',
    noMatch: (query) => `Aucun modèle ne correspond à « ${query} ».`,
    startTitle: 'Commencer un tableau à partir de ce modèle',
    createBoard: 'Créer le tableau',
    editTitle: 'Modifier le modèle',
    removeTitle: (name) => `Retirer « ${name} » ?`,
    removeConfirm: 'Retirer le modèle',
    removeExplained:
      'Le modèle disparaît pour tout le monde, avec ses notes. Les tableaux commencés à partir de lui restent tels quels.',
    by: (author) => `Par ${author}`,
    authorUnknown: 'Auteur inconnu',
    use: 'Utiliser le modèle',
    yourRating: (name) => `Ta note pour ${name}`,
    stars: (count) =>
      plural('fr', count, { one: '# étoile', other: '# étoiles' }),
    removeRating: 'Retirer la note',
    descriptionOptional: 'Description (facultative)',
    show: (name) => `Afficher ${name}`,
    yours: 'Ton modèle',
    menu: (name) => `Menu de ${name}`,
    editDetails: 'Modifier les détails',
    noRatings: 'Pas encore de notes',
    ratings: (count) =>
      plural('fr', count, { one: '# note', other: '# notes' }),
  },
  admin: {
    sections: {
      label: 'Sections de l’administration',
      overview: 'Vue d’ensemble',
      accounts: 'Comptes',
      settings: 'Paramètres',
      features: 'Fonctionnalités',
      log: 'Journal',
      backToAccounts: 'Retour aux comptes',
    },
    cockpit: {
      title: 'Serveur',
      description:
        'L’état actuel des instances du serveur. Des chiffres seulement : personne n’est nommé.',
      people: 'Personnes en ligne',
      boards: 'Boards ouverts',
      connections: 'Connexions',
      accounts: 'Comptes inscrits',
      guests: (count) =>
        plural('fr', count, { one: 'dont # invité', other: 'dont # invités' }),
      tabs: 'Onglets ouverts sur des boards',
      lastHour: 'Personnes en ligne la dernière heure',
      noHistory: 'L’historique se remplit une fois par minute.',
      chart: (now, max) =>
        `Personnes en ligne la dernière heure : ${now} maintenant, ${max} au plus`,
      chartAt: (time, people) => `${time} : ${people} en ligne`,
      instances: 'Instances',
      running: 'En marche',
      unreachable: 'Injoignable',
      answered: 'A répondu à cette page',
      version: 'Version',
      since: 'En marche depuis',
      lastReport: 'Dernier signal',
      memory: 'Mémoire',
      database: 'Connexions à la base de données',
      of: (used, max) => `${used} sur ${max}`,
      noLimit: 'sans limite',
      updated: (time) => `Mis à jour à ${time}`,
      loading: 'Chargement des chiffres…',
    },
    registration: {
      title: 'Inscription',
      description: 'Qui peut créer un compte sur cette instance.',
      open: 'Inscription ouverte',
      hint: 'Toute personne qui accède à cette instance peut s’inscrire. Quand elle est fermée, les nouveaux comptes viennent seulement de la première connexion via un service de connexion configuré.',
    },
    notes: {
      title: 'Notes adhésives',
      description:
        'La taille des nouvelles notes adhésives sur tous les tableaux de cette instance.',
      size: 'Taille des nouvelles notes adhésives',
      hint: (min, max, step) =>
        `Le côté d’une nouvelle note en unités du tableau, de ${min} à ${max} par pas de ${step}, la grille du tableau. Elle s’applique aux nouvelles notes à la prochaine ouverture d’un tableau ; les notes déjà présentes gardent leur taille. Une personne qui a redimensionné une note obtient plutôt cette taille pour les nouvelles notes sur son appareil.`,
    },
    disposableEmails: {
      title: 'Adresses e-mail jetables',
      description:
        'Les boîtes mail jetables ne peuvent pas servir à créer un compte.',
      listed: (count: number) =>
        plural('fr', count, {
          one: 'La liste des domaines jetables connus compte # domaine et est mise à jour chaque jour.',
          other:
            'La liste des domaines jetables connus compte # domaines et est mise à jour chaque jour.',
        }),
      blocked: 'Bloquer aussi ces domaines',
      blockedHint:
        'Un domaine par ligne. Leurs sous-domaines sont aussi bloqués. Les comptes existants gardent leur adresse.',
      allowed: 'Autoriser ces domaines',
      allowedHint:
        "Un domaine par ligne, pour les domaines qui figurent à tort sur la liste. Ils l'emportent sur la liste.",
    },
    videos: {
      title: 'Vidéos',
      description: 'Des vidéos de YouTube et Vimeo sur les tableaux.',
      allow: 'Autoriser les vidéos',
      hint: 'Les éditeurs peuvent placer des vidéos de YouTube et Vimeo sur les tableaux. Rien n’est chargé depuis ces sites avant que quelqu’un lance une vidéo. Quand c’est désactivé, les vidéos n’affichent que leur image d’aperçu.',
      uploadLimit: 'Plus grand fichier vidéo (Mo)',
      uploadHint: (max: number) =>
        `Les éditeurs peuvent importer leurs propres vidéos MP4 et WebM jusqu’à cette taille, de 0 à ${max} Mo. 0 désactive l’import ; les liens vers YouTube et Vimeo continuent de fonctionner.`,
    },
    history: {
      title: 'Historique des tableaux',
      description: 'La machine à remonter le temps de chaque tableau.',
      keep: 'Conserver l’historique des tableaux',
      hint: 'Les tableaux gardent chaque modification pendant 90 jours, pour que les membres puissent les rejouer et restaurer un état antérieur. Le désactiver arrête l’enregistrement et masque l’historique ; rien n’est supprimé.',
    },
    assistants: {
      title: 'Assistants (MCP)',
      description:
        'Des assistants IA comme Claude, qui travaillent sur les tableaux pour les personnes qui les connectent.',
      allow: 'Autoriser les assistants',
      hint: 'Chacun peut connecter un assistant à son compte, qui lit et modifie alors ses tableaux avec ses droits. Le désactiver arrête tous les assistants d’un coup ; les connexions et les jetons sont conservés.',
    },
    publicApi: {
      title: 'API publique',
      description:
        'Les scripts et autres outils qui lisent et remplissent les tableaux avec un jeton, sous /api/v1.',
      allow: 'Autoriser l’API publique',
      hint: 'Chacun peut créer des jetons pour son compte ou pour un tableau et les utiliser avec l’API REST, décrite avec OpenAPI et Swagger. La désactiver répond aussitôt 404 à chaque appel ; les jetons sont conservés.',
    },
    guestLinks: {
      title: 'Liens invités',
      description:
        'Des personnes sans compte sur un tableau, grâce à un lien de son propriétaire.',
      allow: 'Autoriser les liens invités',
      hint: 'Les propriétaires peuvent laisser des personnes sans compte accéder à un tableau par un lien qui expire. Désactiver retire immédiatement tous les invités ; les liens encore valables refonctionnent quand tu réactives.',
    },
    accounts: {
      title: 'Comptes',
      description: 'Toutes les personnes qui ont un compte sur cette instance.',
      find: 'Trouver des comptes',
      search: 'Rechercher',
      searchPlaceholder: 'Nom ou adresse e-mail',
      show: 'Afficher',
      sortBy: 'Trier par',
      count: (count) =>
        plural('fr', count, { one: '# compte', other: '# comptes' }),
      countOf: (shown, all) => `${shown} comptes sur ${all}`,
      administrator: 'Administrateur',
      disabled: 'Désactivé',
      none: 'Aucune',
      never: 'Jamais',
      signIn: 'Connexion',
      emailConfirmed: 'E-mail confirmé',
      boards: 'Tableaux',
      created: 'Créé',
      lastSignIn: 'Dernière connexion',
      sessions: 'Sessions',
      actions: 'Actions',
      moreActions: (name) => `Plus d’actions pour ${name}`,
      removeAdmin: 'Retirer le rôle d’administrateur',
      makeAdmin: 'Nommer administrateur',
      enable: 'Activer le compte',
      disable: 'Désactiver le compte',
      signOut: 'Déconnecter partout',
      edit: 'Modifier le compte…',
      passkeys: (count) =>
        plural('fr', count, { one: '# clé d’accès', other: '# clés d’accès' }),
      provider: 'Service de connexion',
      pages: 'Pages des comptes',
      range: (from: number, to: number, total: number) =>
        `${from}–${to} sur ${total}`,
      previous: 'Précédent',
      next: 'Suivant',
    },
    filters: {
      all: 'Tous les comptes',
      admins: 'Administrateurs',
      disabled: 'Désactivés',
      unconfirmed: 'E-mail non confirmé',
      'never-signed-in': 'Jamais connectés',
      'signed-in-now': 'Connectés en ce moment',
      password: 'Connexion par mot de passe',
      passkey: 'Connexion par clé d’accès',
      oidc: 'Connexion par authentification unique',
    },
    orders: {
      name: 'Nom',
      'last-sign-in': 'Dernière connexion, plus récente d’abord',
      created: 'Création, plus récente d’abord',
      boards: 'Tableaux, le plus d’abord',
    },
    delete: {
      title: (name) => `Supprimer le compte de ${name} ?`,
      explained: (name, email) =>
        `${name} (${email}) ne pourra plus se connecter et sera retiré de tous les tableaux. C’est irréversible.`,
      owns: (count) =>
        plural('fr', count, {
          one: 'Ce compte possède # tableau. Qu’en faire ?',
          other: 'Ce compte possède # tableaux. Qu’en faire ?',
        }),
      takeOver: 'Reprendre les tableaux',
      takeOverHint:
        'Tu en deviens propriétaire. Les autres membres continuent d’y travailler.',
      deleteBoards: 'Supprimer les tableaux',
      deleteBoardsHint:
        'Ils sont supprimés définitivement, pour tous leurs membres.',
    },
    reset: {
      title: 'Lien de réinitialisation du mot de passe',
      titleFor: (name) =>
        `Lien de réinitialisation du mot de passe pour ${name}`,
      button: 'Lien de réinitialisation',
      explained:
        'Quiconque ouvre le lien peut définir un nouveau mot de passe pour ce compte. Il fonctionne une fois et pendant 24 heures. Le mot de passe actuel reste valable jusque-là.',
      generate: 'Générer le lien',
      passOn: (name, until) =>
        `Transmets ce lien à ${name}. Il est valable jusqu’au ${until} et ne sera plus affiché.`,
    },
    edit: {
      title: (name) => `Modifier le compte de ${name}`,
      description:
        'Les changements s’appliquent tout de suite. La personne n’est pas prévenue par e-mail.',
      confirmed: 'Adresse e-mail confirmée',
      confirmedHint:
        'N’active ceci que si tu sais que l’adresse appartient à la personne.',
      ways: 'Moyens de connexion',
      hasPassword: 'A un mot de passe.',
      hasNoPassword: 'N’a pas de mot de passe.',
      lastWay:
        'Le dernier moyen de connexion ne peut pas être retiré ; envoie d’abord un lien de réinitialisation du mot de passe.',
      loadingPasskeys: 'Chargement des clés d’accès…',
      noPasskeys: 'Aucune clé d’accès.',
      removePasskey: (name) => `Retirer la clé d’accès ${name}`,
      oidc: 'Se connecte par authentification unique.',
    },
    log: {
      title: 'Journal',
      description:
        'Ce que les administrateurs ont fait sur cette instance, le plus récent d’abord.',
      empty: 'Rien pour l’instant.',
      entries: 'Entrées du journal',
      refresh: 'Actualiser',
      older: 'Afficher les plus anciennes',
      anAccount: 'un compte',
      disabled: (target) => `a désactivé ${target}`,
      enabled: (target) => `a activé ${target}`,
      madeAdmin: (target) => `a nommé ${target} administrateur`,
      removedAdmin: (target) => `a retiré le rôle d’administrateur à ${target}`,
      signedOut: (target) => `a déconnecté ${target} partout`,
      renamed: (target, name) => `a renommé ${target} en ${name}`,
      changedEmail: (target, email) =>
        `a changé l’adresse e-mail de ${target} en ${email}`,
      confirmedEmail: (target) => `a confirmé l’adresse e-mail de ${target}`,
      edited: (target) => `a modifié ${target}`,
      passkeyRemoved: (target, passkey) =>
        `a retiré la clé d’accès « ${passkey} » de ${target}`,
      aPasskeyRemoved: (target) => `a retiré une clé d’accès de ${target}`,
      oidcDisconnected: (target) =>
        `a déconnecté l’authentification unique de ${target}`,
      resetLink: (target) =>
        `a créé un lien de réinitialisation du mot de passe pour ${target}`,
      deleted: (target) => `a supprimé ${target}`,
      deletedTookOver: (target, boards) =>
        `a supprimé ${target} et repris ${plural('fr', boards, { one: '# tableau', other: '# tableaux' })}`,
      deletedWithBoards: (target, boards) =>
        `a supprimé ${target} et ${plural('fr', boards, { one: '# tableau', other: '# tableaux' })}`,
      registration: (open) =>
        open ? 'a ouvert l’inscription' : 'a fermé l’inscription',
      videos: (on) => (on ? 'a autorisé les vidéos' : 'a désactivé les vidéos'),
      history: (on) =>
        on
          ? 'a activé l’historique des tableaux'
          : 'a désactivé l’historique des tableaux',
      assistants: (on) =>
        on ? 'a activé les assistants' : 'a désactivé les assistants',
      publicApi: (on) =>
        on ? 'a activé l’API publique' : 'a désactivé l’API publique',
      noteSize: (size) =>
        `a fixé la taille des nouvelles notes adhésives à ${size}`,
      blockedEmailDomains: 'a modifié les domaines e-mail bloqués',
      allowedEmailDomains: 'a modifié les domaines e-mail autorisés',
      videoUploadMb: (megabytes: string) =>
        `a fixé le plus grand fichier vidéo à ${megabytes} Mo`,
      changed: (key) => `a modifié ${key}`,
      created: (target: string) => `a créé ${target}`,
      invited: (target: string) => `a créé ${target} et envoyé une invitation`,
    },
    account: {
      data: 'Compte',
      boards: 'Tableaux possédés',
      boardsExplained:
        'Noms et nombres seulement. Les administrateurs ne voient pas le contenu d’un tableau.',
      noBoards: 'Ce compte ne possède aucun tableau.',
      inBin: 'Dans la corbeille',
      boardCounts: (elements: number, members: number, changed: string) =>
        `${plural('fr', elements, { one: '1 élément', other: '# éléments' })} · ` +
        `${plural('fr', members, { one: '1 membre', other: '# membres' })} · modifié le ${changed}`,
      signIns: 'Connexions récentes',
      signInsExplained:
        'Les 20 dernières, la plus récente d’abord, enregistrées depuis cette version. Aucune adresse IP n’est conservée.',
      noSignIns: 'Aucune connexion enregistrée pour l’instant.',
      methods: {
        password: 'Mot de passe',
        passkey: 'Clé d’accès',
        oidc: 'Authentification unique',
        registration: 'Inscription',
      },
    },
    bulk: {
      toolbar: 'Comptes sélectionnés',
      select: (name: string) => `Sélectionner ${name}`,
      selectPage: 'Tout sélectionner sur cette page',
      selected: (count: number) =>
        plural('fr', count, { one: '1 sélectionné', other: '# sélectionnés' }),
      disable: 'Désactiver',
      enable: 'Activer',
      delete: 'Supprimer…',
      clear: 'Effacer la sélection',
      failed: (failed: number, of: number) =>
        `${failed} sur ${of} n’ont pas pu être modifiés :`,
      deleteTitle: (count: number) => `Supprimer ${count} comptes ?`,
      deleteExplained: (names: string) =>
        `${names} ne peuvent plus se connecter et sont retirés de tous les tableaux. C’est irréversible.`,
      owns: (count: number) =>
        plural('fr', count, {
          one: 'Ces comptes possèdent 1 tableau. Que doit-il devenir ?',
          other: 'Ces comptes possèdent # tableaux. Que doivent-ils devenir ?',
        }),
      deleteButton: (count: number) => `Supprimer ${count} comptes`,
    },
    create: {
      button: 'Ajouter un compte…',
      title: 'Ajouter un compte',
      explained:
        'Fonctionne aussi quand l’inscription est fermée. La personne choisit un mot de passe via un lien valable 7 jours : envoyé par e-mail si cette instance peut en envoyer, sinon affiché ici pour que tu le transmettes.',
      language: 'Langue de l’invitation',
      submit: 'Créer le compte',
      emailed: (name: string, email: string) =>
        `${name} reçoit un e-mail à ${email} avec un lien pour choisir un mot de passe.`,
      passOn: (name: string, until: string) =>
        `Transmets ce lien à ${name}. Il fonctionne une fois, jusqu’au ${until}, et ne sera plus affiché.`,
      link: 'Lien pour choisir un mot de passe',
    },
  },
  trash: {
    intro:
      'Les tableaux que tu as supprimés restent ici 30 jours, puis sont supprimés définitivement.',
    empty: 'La corbeille est vide.',
    list: 'Tableaux supprimés',
    dates: (deleted, purge) =>
      `Supprimé ${deleted} · sera supprimé définitivement le ${purge}`,
    restoreNamed: (name) => `Restaurer ${name}`,
    restore: 'Restaurer',
    deleteNamed: (name) => `Supprimer ${name} définitivement`,
    delete: 'Supprimer définitivement',
    deleteTitle: (name) => `Supprimer « ${name} » définitivement ?`,
    deleteExplained:
      'Le tableau et tout ce qu’il contient disparaissent pour tous ses membres. C’est irréversible.',
  },
  boards: {
    moved: (name, folder) =>
      folder === null
        ? `« ${name} » déplacé dans Tous les tableaux.`
        : `« ${name} » déplacé dans « ${folder} ».`,
    menu: {
      rename: 'Renommer',
      duplicate: 'Dupliquer',
      move: 'Déplacer dans un dossier',
      settings: 'Paramètres',
      publish: 'Publier comme modèle',
      updateTemplate: 'Mettre à jour le modèle',
      delete: 'Supprimer',
      leave: 'Quitter le tableau',
    },
    folder: {
      contents: (folders, boards) =>
        (folders > 0
          ? plural('fr', folders, { one: '# dossier, ', other: '# dossiers, ' })
          : '') +
        plural('fr', boards, { one: '# tableau', other: '# tableaux' }),
      sharedBy: (name) => `Partagé par ${name}`,
      sharedWith: (count) =>
        plural('fr', count, {
          one: 'Partagé avec # personne',
          other: 'Partagé avec # personnes',
        }),
      menu: (name) => `Menu du dossier ${name}`,
      leave: 'Quitter le dossier',
      share: 'Partager…',
    },
    settings: {
      title: 'Paramètres du tableau',
      people: 'Personnes ayant accès',
      you: '(toi)',
      throughFolder: (role, folder) => `${role}, via le dossier ${folder}`,
      makeOwner: 'Nommer propriétaire',
      makeOwnerNamed: (name) => `Nommer ${name} propriétaire`,
      transferQuestion: (name) => `Nommer ${name} propriétaire ?`,
      transferExplained: (name, board) =>
        `Nommer ${name} propriétaire de « ${board} » aussi ? ${name} pourra tout faire comme toi : gérer qui a accès, retirer des personnes, toi compris, et supprimer le tableau. Tu restes propriétaire.`,
      roleOf: (name) => `Rôle de ${name}`,
      removeNamed: (name) => `Retirer ${name}`,
      addPerson: 'Ajouter une personne',
      addPlaceholder: (letters) =>
        `Adresse e-mail, ou ${letters}+ lettres d’un nom`,
      matching: 'Personnes correspondantes',
      alreadyMember: 'Déjà membre',
      newRole: 'Rôle du nouveau membre',
      add: 'Ajouter',
      invites: {
        title: 'Liens d’invitation',
        explained:
          'Quiconque ouvre un lien se connecte et peut rejoindre le tableau avec le rôle du lien. Révoquer un lien empêche d’autres de rejoindre ; les personnes déjà là restent jusqu’à ce que tu les retires.',
        linkFor: (role) =>
          role === 'editor'
            ? 'Lien pour les éditeurs'
            : 'Lien pour les lecteurs',
        created: (date) => `Créé ${date}`,
        inviteLinkFor: (role) =>
          role === 'editor'
            ? 'Lien d’invitation pour les éditeurs'
            : 'Lien d’invitation pour les lecteurs',
        revoke: (role) =>
          role === 'editor'
            ? 'Révoquer le lien pour les éditeurs'
            : 'Révoquer le lien pour les lecteurs',
        create: (role) =>
          role === 'editor'
            ? 'Créer un lien pour les éditeurs'
            : 'Créer un lien pour les lecteurs',
      },
      tokens: {
        title: 'Jetons d’API',
        explained:
          'Des jetons pour les scripts, assistants et autres outils qui n’atteignent que ce tableau, par l’API publique et le serveur MCP. Ils ne permettent jamais plus que le rôle de la personne qui les a créés.',
        ownerExplained:
          'En tant que propriétaire, tu vois les jetons de tout le monde sur ce tableau et tu peux les révoquer.',
        none: 'Il n’y a aucun jeton pour ce tableau.',
        by: (name) => `de ${name}`,
        off: 'L’administration a désactivé l’API publique et les assistants.',
        readOnlyRole:
          'En tant que lecteur, tu peux créer des jetons qui ne font que lire.',
      },
      history: {
        title: 'Historique',
        on: 'Ce tableau garde un historique de ses modifications pendant 90 jours.',
        off: 'Le propriétaire a désactivé l’historique de ce tableau.',
        keep: 'Conserver l’historique',
        hint: 'Les membres peuvent rejouer les modifications des 90 derniers jours et restaurer un état antérieur. Désactivé, rien n’est enregistré et l’historique est masqué, mais pas supprimé.',
      },
      details: {
        title: 'Détails',
        created: 'Créé',
        lastWorked: 'Dernière modification',
        lastOpened: 'Dernière ouverture',
        notOpened: 'Pas encore ouvert',
        atBy: (at, name) => `${at} par ${name}`,
      },
      deleteExplained:
        'Le tableau va dans ta corbeille et disparaît pour tous ses membres. Tu peux le restaurer depuis là pendant 30 jours.',
      leaveExplained:
        'Le tableau disparaît de ta vue d’ensemble. Il te faudra une nouvelle invitation pour revenir.',
      toTrash: 'Mettre à la corbeille',
      leave: 'Quitter',
      deleteBoard: 'Supprimer le tableau',
    },
    share: {
      title: (name) => `Partager « ${name} »`,
      explained:
        'Les personnes que tu ajoutes ici deviennent membres de chaque tableau qui t’appartient dans ce dossier et dans ses sous-dossiers, y compris ceux que tu y mettras plus tard. Les tableaux que tu sors du dossier ne sont plus partagés avec elles.',
      invitesExplained:
        'Quiconque ouvre un lien se connecte et peut rejoindre le dossier avec le rôle du lien, et donc chacun de tes tableaux qui s’y trouvent. Révoquer un lien empêche de nouvelles arrivées ; les personnes déjà là restent jusqu’à ce que tu les retires.',
    },
    edited: (date) => `Modifié ${date}`,
    name: 'Nom',
    move: {
      title: (name) => `Déplacer « ${name} »`,
      description:
        'Les dossiers sont ton propre rangement. Les autres membres ne voient pas où tu ranges un tableau.',
      folder: 'Dossier',
      noFolder: 'Aucun dossier',
      shared:
        'Il est déplacé pour toutes les personnes avec qui le dossier est partagé.',
      noFolders:
        'Tu n’as pas encore de dossier. Crées-en un avec « Nouveau dossier » dans la vue d’ensemble.',
      submit: 'Déplacer',
    },
  },
  overview: {
    titles: {
      all: 'Tous les tableaux',
      recent: 'Récents',
      shared: 'Partagés avec moi',
    },
    empty: {
      all: 'Il n’y a pas encore de tableaux ici.',
      folder: 'Ce dossier est vide.',
      recent: 'Tu n’as encore ouvert aucun tableau.',
      shared: 'Personne n’a encore partagé de tableau avec toi.',
    },
    folderNotFound: 'Dossier introuvable',
    backToAll: 'Retour à tous les tableaux',
    path: 'Chemin',
    search: 'Rechercher des tableaux',
    importBoard: 'Importer un tableau',
    newFolder: 'Nouveau dossier',
    newBoard: 'Nouveau tableau',
    loading: 'Chargement des tableaux…',
    showMore: 'Afficher plus de tableaux',
    shown: (shown: number, total: number) => `${shown} sur ${total} tableaux`,
    imported: (name, skipped) =>
      `« ${name} » a été importé. ${plural('fr', skipped, {
        one: '# élément a été laissé',
        other: '# éléments ont été laissés',
      })} de côté, car cette version de Boardcraft ne les connaît pas.`,
    openBoard: 'Ouvrir le tableau',
    folders: 'Dossiers',
    boards: 'Tableaux',
    noMatch: (query) => `Aucun tableau ne correspond à « ${query} ».`,
    noneTitle: 'Pas encore de tableaux',
    noneExplained:
      'Un tableau est une surface partagée pour des notes, des formes et des flèches. Crée ton premier tableau, ou demande un lien d’invitation à quelqu’un.',
    createBoard: 'Créer un tableau',
    untitled: 'Tableau sans titre',
    fromTemplate: 'Partir d’un modèle',
    createFolder: 'Créer le dossier',
    renameBoard: 'Renommer le tableau',
    publishExplained:
      'Tout le monde sur cette instance peut commencer un tableau à partir du modèle. Il montre le tableau tel qu’il est maintenant ; les changements ultérieurs n’y arrivent que si tu le mets à jour.',
    publish: 'Publier',
    updateTitle: (name) => `Mettre à jour le modèle de « ${name} » ?`,
    updateExplained:
      'Le modèle montre alors le tableau tel qu’il est maintenant. Son nom, sa description et ses notes restent. Les tableaux déjà commencés à partir de lui ne changent pas.',
    deleteTitle: (name) => `Supprimer « ${name} » ?`,
    leaveTitle: (name) => `Quitter « ${name} » ?`,
    renameFolder: 'Renommer le dossier',
    leaveFolderTitle: (name) => `Quitter le dossier « ${name} » ?`,
    leaveFolderExplained:
      'Le dossier et les tableaux que tu as par lui disparaissent de ta vue d’ensemble. Les tableaux auxquels tu as été ajouté directement restent.',
    deleteFolderTitle: (name) => `Supprimer le dossier « ${name} » ?`,
    deleteFolder: 'Supprimer le dossier',
    deleteFolderExplained: (target) =>
      `Les tableaux et dossiers qu’il contient sont conservés et vont dans « ${target} ».`,
  },
  guests: {
    linksTitle: 'Liens invités',
    linksExplained:
      'Qui ouvre un lien invité rejoint le tableau sans compte, sous le nom de son choix, jusqu’à la fin du lien. Les invités ne deviennent jamais membres et ne peuvent ni réagir, ni commenter, ni téléverser, ni voir qui a accès.',
    linkFor: (role) =>
      role === 'editor'
        ? 'Les invités peuvent modifier'
        : 'Les invités peuvent consulter',
    copyLabel: (role) =>
      role === 'editor'
        ? 'Lien invité pour modifier'
        : 'Lien invité pour consulter',
    endsOn: (date) => `Valable jusqu’au ${date}`,
    untilRevoked: 'Valable jusqu’à ce que tu le révoques',
    lifetime: 'Durée de validité du lien',
    lifetimes: {
      day: '1 jour',
      week: '7 jours',
      month: '30 jours',
      none: 'Jusqu’à révocation',
    },
    create: (role) =>
      role === 'editor'
        ? 'Créer un lien invité pour modifier'
        : 'Créer un lien invité pour consulter',
    revoke: (role) =>
      role === 'editor'
        ? 'Révoquer le lien invité pour modifier'
        : 'Révoquer le lien invité pour consulter',
    guestsTitle: 'Invités de ce lien',
    noGuests: 'Personne n’a encore rejoint.',
    lastSeen: (date) => `vu pour la dernière fois ${date}`,
    remove: (name) => `Retirer ${name}`,
    tag: 'Invité',
    pageTitle: 'Rejoindre en tant qu’invité',
    invitedTo: (board) => `Tu es invité sur « ${board} ».`,
    chooseTitle: 'Rejoindre le tableau',
    invitedToBoard: (board) => `Tu es invité sur « ${board} ».`,
    withAccount: 'Rejoindre avec mon compte',
    withAccountHint: (name) =>
      `En tant que ${name}. Tu deviens membre et retrouves le tableau parmi tes tableaux.`,
    alreadyMember: 'Tu es déjà sur ce tableau. Il s’ouvre avec ton compte.',
    asGuest: 'Rejoindre en tant qu’invité',
    asGuestHint: 'Sous le nom de ton choix, sans ton compte.',
    canEdit: 'Tu peux consulter et modifier le tableau.',
    canView: 'Tu peux consulter le tableau.',
    yourName: 'Ton nom',
    nameHint: 'Affiché aux autres sur le tableau.',
    join: 'Rejoindre',
    joining: 'Connexion…',
    nameMissing: 'Saisis un nom.',
    invalid: 'Ce lien invité n’est plus valable.',
    invalidHint: 'Demande-en un nouveau à la personne qui te l’a envoyé.',
    boardFull: 'Ce tableau a trop d’invités en ce moment. Réessaie plus tard.',
    ended: 'Ton accès à ce tableau a pris fin.',
    endedHint:
      'Le lien a été révoqué, a expiré, ou le propriétaire t’a retiré.',
  },
  board: {
    colors: {
      yellow: 'Jaune',
      orange: 'Orange',
      pink: 'Rose',
      purple: 'Violet',
      blue: 'Bleu',
      green: 'Vert',
      ink: 'Noir',
      grey: 'Gris',
      red: 'Rouge',
      white: 'Blanc',
      brown: 'Marron',
      lime: 'Vert citron',
      teal: 'Bleu canard',
      cyan: 'Cyan',
      magenta: 'Magenta',
    },
    shapes: { rectangle: 'Rectangle', ellipse: 'Ellipse', diamond: 'Losange' },
    timerModes: { countdown: 'Compte à rebours', stopwatch: 'Chronomètre' },
    routes: { straight: 'Droite', elbow: 'Coudée', curved: 'Courbe' },
    heads: {
      arrow: 'Flèche',
      open: 'Flèche ouverte',
      circle: 'Cercle',
      diamond: 'Losange',
      bar: 'Barre',
      crowfoot: 'Patte de corbeau',
    },
    dashes: { solid: 'Continue', dashed: 'Tirets', dotted: 'Pointillés' },
    lineWidths: { thin: 'Fine', medium: 'Moyenne', thick: 'Épaisse' },
    penWidths: {
      fine: 'Fin',
      medium: 'Moyen',
      bold: 'Épais',
      highlighter: 'Surligneur',
    },
    reactions: {
      'thumbs-up': 'Pouce levé',
      'thumbs-down': 'Pouce baissé',
      heart: 'Cœur',
      party: 'Fête',
      laugh: 'Rire',
      thinking: 'Réflexion',
    },
    parkingLabel: 'Terminé',
    inboxLabel: 'Ajoute tes notes',
    breakout: {
      room: 'Salle',
      roomNumber: (n) => `Salle ${n}`,
      menu: 'Salles de sous-groupes',
      title: 'Salles de sous-groupes',
      intro:
        'Répartis les personnes du tableau en groupes. Chaque groupe travaille dans une salle du tableau.',
      noRooms: 'Il n’y a pas encore de salle sur le tableau.',
      createRooms: 'Créer des salles',
      count: 'Nombre de salles',
      copySelection: 'Copier la sélection dans chaque salle',
      create: 'Créer',
      created: (count) =>
        plural('fr', count, { one: '1 salle créée', other: '# salles créées' }),
      unassigned: 'Dans aucune salle',
      nobody: 'Personne pour l’instant',
      away: 'absent',
      moveTo: (name) => `Salle de ${name}`,
      noRoom: 'Aucune salle',
      shuffle: 'Mélanger',
      shuffleHint: 'Répartir tout le monde également dans les salles',
      duration: 'Durée',
      minutes: (minutes) => `${minutes} min`,
      noTimer: 'Sans minuteur',
      start: 'Lancer les sous-groupes',
      needsPeople: 'Place d’abord des personnes dans les salles.',
      running: 'Sous-groupes en cours',
      bringBack: 'Ramener tout le monde',
      manage: 'Gérer les salles',
      goTo: 'Aller dans une salle',
      inRoom: (name) => `Tu es dans ${name}`,
      backToRoom: 'Retour dans ma salle',
      timesUp: 'Temps écoulé',
      notInRoom: 'Tu n’es dans aucune salle',
      sentTo: (name) => `Tu es maintenant dans ${name}`,
      ended: 'Les sous-groupes sont terminés',
      bar: 'Sous-groupes',
      refused: {
        breakout_running: 'Des sous-groupes sont déjà en cours.',
        breakout_empty: 'Place d’abord des personnes dans les salles.',
        failed: 'Impossible de modifier les sous-groupes.',
        offline:
          'Pas de connexion : les sous-groupes ne peuvent pas être modifiés maintenant.',
      },
    },
    tools: {
      select: 'Sélectionner',
      hand: 'Déplacer la vue',
      note: 'Note adhésive',
      shape: 'Forme',
      text: 'Texte',
      pen: 'Stylo',
      eraser: 'Gomme',
      arrow: 'Flèche',
      icon: 'Emoji et icônes',
      timer: 'Minuteur',
      todo: 'Liste de tâches',
      parking: 'Parking',
      inbox: 'Boîte à notes',
      pad: 'Bloc-notes',
      dotpool: 'Réserve de gommettes',
      mood: 'Baromètre d’humeur',
      ranking: 'Classement',
      wheel: 'Roue de la fortune',
      poll: 'Sondage',
      table: 'Tableau à colonnes',
      timeline: 'Frise chronologique',
      matrix: 'Matrice 2×2',
      mindmap: 'Carte mentale',
      room: 'Salle',
      anonymous: 'Zone anonyme',
      image: 'Image',
      video: 'Vidéo',
      link: 'Lien',
    },
    table: {
      column: (n) => `Colonne ${n}`,
      row: (n) => `Ligne ${n}`,
      unnamed: 'sans nom',
      name: (columns, columnNames, rows, rowNames) =>
        `Tableau à ${plural('fr', columns, { one: '1 colonne', other: '# colonnes' })} : ${columnNames}` +
        (rows === 0
          ? ''
          : ` ; ${plural('fr', rows, { one: '1 ligne', other: '# lignes' })} : ${rowNames}`),
      sorted: (count, where) =>
        `${plural('fr', count, { one: 'Une note rangée', other: '# notes rangées' })} dans ${where}`,
      aColumn: 'une colonne',
      aRow: 'une ligne',
      theColumn: 'la colonne',
      theRow: 'la ligne',
      added: (name) => `Ajouté : ${name}`,
      removed: (name) => `Supprimé : ${name}`,
    },
    timeline: {
      milestone: 'Jalon',
      phase: 'Phase',
      today: 'Aujourd’hui',
      week: (n) => `S${n}`,
      quarter: (n) => `T${n}`,
      scales: {
        day: 'Jours',
        week: 'Semaines',
        month: 'Mois',
        quarter: 'Trimestres',
      },
      name: (start, end, milestones, phases) =>
        `Frise chronologique du ${start} au ${end}, ${plural('fr', milestones, { one: '1 jalon', other: '# jalons' })}, ${plural('fr', phases, { one: '1 phase', other: '# phases' })}`,
      dated: (count, date) =>
        `${plural('fr', count, { one: 'Une note placée', other: '# notes placées' })} au ${date}`,
      settings: 'Réglages de la frise',
      start: 'Début',
      end: 'Fin',
      scale: 'Échelle',
      milestones: 'Jalons',
      phases: 'Phases',
      addMilestone: 'Ajouter un jalon',
      addPhase: 'Ajouter une phase',
      noMilestones: 'Pas encore de jalon.',
      noPhases: 'Pas encore de phase.',
      title: 'Titre',
      date: 'Date',
      from: 'Du',
      to: 'Au',
      lane: 'Ligne',
      laneNumber: (n) => `Ligne ${n}`,
      remove: (name) => `Retirer ${name}`,
    },
    matrix: {
      templates: {
        effort: {
          name: 'Effort / valeur',
          x: 'Effort',
          y: 'Valeur',
          quadrants: [
            'Gains rapides',
            'Grands projets',
            'Bouche-trous',
            'Gouffres à temps',
          ],
        },
        urgent: {
          name: 'Urgent / important',
          x: 'Urgence',
          y: 'Importance',
          quadrants: [
            'Planifier',
            'Faire tout de suite',
            'Abandonner',
            'Déléguer',
          ],
        },
        risk: {
          name: 'Probabilité / impact',
          x: 'Probabilité',
          y: 'Impact',
          quadrants: ['Surveiller', 'Agir maintenant', 'Accepter', 'Réduire'],
        },
        blank: {
          name: 'Vide',
          x: 'Axe 1',
          y: 'Axe 2',
        },
      },
      where: [
        'en haut à gauche',
        'en haut à droite',
        'en bas à gauche',
        'en bas à droite',
      ],
      untitled: 'sans titre',
      quadrant: (where, title, count) =>
        `${where} : ${title}, ${plural('fr', count, { one: '1 note adhésive', other: '# notes adhésives' })}`,
      name: (x, y, quadrants) =>
        `Matrice 2×2, ${x} vers la droite, ${y} vers le haut ; ${quadrants}`,
    },
    comments: {
      refusals: {
        too_many_comments:
          'Cet élément a déjà autant de commentaires qu’il peut en avoir.',
        forbidden:
          'Seuls son auteur et le propriétaire du tableau peuvent supprimer un commentaire.',
      },
    },
    announce: {
      wheelPicked: (text) => `La roue a tiré ${text}.`,
      pasted: (count) =>
        plural('fr', count, {
          one: '1 élément collé.',
          other: '# éléments collés.',
        }),
      copied: (count) =>
        plural('fr', count, {
          one: '1 élément copié.',
          other: '# éléments copiés.',
        }),
      imagesNotPasted: 'Les images n’ont pas pu être collées sur ce tableau.',
      pastedWithoutImages:
        'Collé sans les images, qui n’ont pas pu être copiées sur ce tableau.',
      connected: (count) =>
        plural('fr', count, {
          one: 'Relié par une flèche.',
          other: 'Reliés par # flèches.',
        }),
      locked: 'Verrouillé',
      unlocked: 'Déverrouillé',
      deleted: (count) =>
        plural('fr', count, { one: 'Supprimé', other: '# éléments supprimés' }),
      focus: (description, at, of, selected) =>
        `${description}, ${at} sur ${of}${selected ? ', sélectionné' : ''}`,
      selected: (count) =>
        plural('fr', count, {
          one: 'Sélectionné',
          other: 'Sélectionné, # éléments en tout',
        }),
      notSelected: (count) =>
        count === 0
          ? 'Non sélectionné'
          : plural('fr', count, {
              one: 'Non sélectionné, 1 élément reste sélectionné',
              other: 'Non sélectionné, # éléments restent sélectionnés',
            }),
      aligned: {
        left: 'Alignés à gauche',
        centerX: 'Alignés sur leurs centres horizontaux',
        right: 'Alignés à droite',
        top: 'Alignés en haut',
        centerY: 'Alignés sur leurs centres verticaux',
        bottom: 'Alignés en bas',
      },
      distributedX: 'Répartis horizontalement',
      distributedY: 'Répartis verticalement',
      imagesPlaced: (count) =>
        plural('fr', count, { one: 'Image placée', other: '# images placées' }),
      pastedImage: 'Image collée',
      stacked: (count) =>
        plural('fr', count, {
          one: 'Une note empilée',
          other: '# notes empilées',
        }),
      spread: (count) =>
        plural('fr', count, {
          one: '1 note étalée',
          other: '# notes étalées',
        }),
      tookTop: 'Note du dessus retirée de la pile',
      grouped: (count) => `${count} éléments groupés`,
      ungrouped: 'Dégroupé',
      inboxOffline:
        'La boîte pourra être rouverte quand le tableau sera connecté.',
      commentsOffline:
        'Les commentaires pourront être écrits et supprimés quand le tableau sera connecté.',
      commentFailed: 'Le commentaire n’a pas pu être enregistré.',
      inboxFailed: 'La boîte n’a pas pu être ouverte ou fermée.',
      timesUp: (label) =>
        label === '' ? 'Temps écoulé' : `Temps écoulé : ${label}`,
      stoppedFollowing: (name) => `Tu ne suis plus ${name}.`,
      followsYou: (name) => `${name} suit ta vue.`,
      tooManyReactions: (count) =>
        `Cette note a déjà ${count} réactions différentes, autant qu’elle peut en afficher.`,
      todoToggled: (text, done) =>
        `${text || 'Entrée'} ${done ? 'faite' : 'pas faite'}`,
      chooseFirst: 'Choisis d’abord un emoji ou une icône',
      linkPlaced: 'Carte de lien placée',
      linkChanged: 'Lien modifié',
      videoPlaced: 'Vidéo placée',
      listFull: (count) => `Une liste contient au plus ${count} entrées`,
      chosen: (name) => `${name} choisi. Clique sur le tableau pour le placer.`,
      linkCopied: 'Lien copié',
      timerRefusals: {
        timer_exists: 'Un minuteur tourne déjà.',
        forbidden: 'Seuls les éditeurs peuvent commander le minuteur.',
      },
      timerOffline:
        'Le minuteur pourra être commandé quand le tableau sera connecté.',
      timersOffline:
        'Les minuteurs pourront être commandés quand le tableau sera connecté.',
      videosOffline:
        'Les vidéos pourront être commandées quand le tableau sera connecté.',
      timerFailed: 'Le minuteur n’a pas pu être modifié.',
      videoFailed: 'La vidéo n’a pas pu être commandée.',
    },
    you: 'Toi',
    reading: {
      locked: (described) => `${described}, verrouillé`,
      noteWithDrawing: (color) =>
        `Note adhésive (${color.toLowerCase()}) avec dessin`,
      note: (color) => `Note adhésive (${color.toLowerCase()})`,
      shape: (color, shape) => `${shape} (${color.toLowerCase()})`,
      text: 'Texte',
      drawing: (color) => `Dessin (${color.toLowerCase()})`,
      arrow: 'Flèche',
      line: 'Ligne',
      icon: (color, icon) => `Icône « ${icon} » (${color.toLowerCase()})`,
      emoji: (emoji) => `Emoji ${emoji}`,
      image: 'Image',
      link: (site) => `Lien vers ${site}`,
      video: (provider) => `Vidéo ${provider}`,
      timer: (color, mode) => `${mode} (${color.toLowerCase()})`,
      centre: 'Centre de la carte mentale',
      inName: (mode) => mode.toLowerCase(),
      topic: 'Sujet',
      parking: (color) => `Parking (${color.toLowerCase()})`,
      inbox: (color) => `Boîte à notes (${color.toLowerCase()})`,
      pad: (color) => `Bloc-notes (${color.toLowerCase()})`,
      mood: (count, average, named) =>
        `Baromètre d’humeur, ${named ? 'avec noms' : 'anonyme'}, ${plural('fr', count, { one: '1 réponse', other: '# réponses' })}${average === null ? '' : `, moyenne ${average} sur 100`}`,
      ranking: (color, title, count, first) =>
        `Classement (${color.toLowerCase()})${title === '' ? '' : ` « ${title} »`}, ${plural('fr', count, { one: '1 entrée', other: '# entrées' })}${first === '' ? '' : `, en tête : ${first}`}`,
      poll: (question, count, leading, named, closed) =>
        `Sondage « ${question} », ${named ? 'avec noms' : 'anonyme'}, ${plural('fr', count, { one: '1 vote', other: '# votes' })}${leading === null ? '' : `, en tête : ${leading}`}${closed ? ', fermé' : ''}`,
      dotPool: (colors, named) =>
        `Réserve de gommettes (${colors.toLowerCase()}), ${named ? 'avec noms' : 'anonyme'}`,
      wheel: (count, pick) =>
        `Roue de la fortune, ${plural('fr', count, { one: '1 entrée', other: '# entrées' })}${pick === undefined ? '' : `, dernier tirage : ${pick}`}`,
      dot: (color, name) =>
        `Gommette (${color.toLowerCase()})${name === undefined ? '' : ` de ${name}`}`,
      room: (color, name) => `Salle (${color.toLowerCase()}) « ${name} »`,
      anonymousArea: (color, name) =>
        `Zone anonyme (${color.toLowerCase()}) « ${name} »`,
      todo: (color, progress) =>
        `Liste de tâches (${color.toLowerCase()})${progress === '' ? '' : `, ${progress} faites`}`,
      level: (depth) => `niveau ${depth}`,
      children: (count) =>
        count === 0
          ? 'aucun sous-sujet'
          : plural('fr', count, {
              one: '1 sous-sujet',
              other: '# sous-sujets',
            }),
      folded: (hidden) => `replié, ${hidden} masqués`,
      quoted: (kind, text) => `${kind} « ${text} »`,
      between: (kind, start, end) => `${kind} entre ${start} et ${end}`,
      fromTo: (kind, start, end) =>
        [kind, start && `de ${start}`, end && `vers ${end}`]
          .filter(Boolean)
          .join(' '),
      nothingSelected: 'Rien de sélectionné',
      oneSelected: (described) => `${described}, sélectionné`,
      manySelected: (count) => `${count} éléments sélectionnés`,
    },
    timer: {
      notStarted: 'pas démarré',
      setTo: (time) => `réglé sur ${time}`,
      timesUp: 'temps écoulé',
      left: (time, paused) => `encore ${time}${paused ? ', en pause' : ''}`,
      counted: (time, paused) => `${time}${paused ? ', en pause' : ''}`,
    },
    ranking: {
      mine: 'Le mien',
      result: 'Résultat',
      ownHint: 'Fais glisser pour trier ton propre ordre',
      sortedCount: (count) =>
        count === 0
          ? 'Personne n’a encore trié'
          : plural('fr', count, {
              one: '1 personne a trié',
              other: '# personnes ont trié',
            }),
      sortedBy: (names) => `Trié par ${names}`,
      label: (title) => (title === '' ? 'Classement' : `Classement ${title}`),
      editing: (ranking) => `Modification : ${ranking}`,
      titleField: 'Titre du classement',
      entry: (place) => `Place ${place}`,
      emptyEntry: 'Entrée vide',
      moveHint: 'Fais glisser pour déplacer, ou Alt + flèches',
      move: (entry) => `Déplacer ${entry === '' ? 'l’entrée' : entry}`,
      frozen: 'Figé',
      settings: 'Réglages du classement',
      own: 'Chacun trie de son côté',
      ownOn:
        'Chaque personne trie son propre ordre ; le classement montre le résultat.',
      ownOff: 'Tout le monde trie une liste commune.',
      names: 'Afficher les noms',
      namesOn: 'Le résultat indique qui a trié.',
      namesOff: 'Personne ne voit qui a trié comment.',
      top: 'Places mises en avant',
      fewer: 'Mettre moins de places en avant',
      more: 'Mettre plus de places en avant',
      freeze: 'Figer l’ordre',
      thaw: 'Défiger l’ordre',
      showMine: 'Afficher mon ordre',
      showResult: 'Afficher le résultat',
      unrank: 'Retirer mon ordre',
      clear: 'Retirer tous les ordres',
      addEntry: 'Ajouter une entrée',
      full: (max) => `Un classement contient au plus ${max} entrées.`,
      moved: (entry, place) =>
        `${entry === '' ? 'Entrée' : entry} déplacée à la place ${place}`,
      added: (entry) =>
        `${entry === '' ? 'Note' : entry} ajoutée au classement`,
      average: (average) => `place moyenne ${average}`,
    },
    todo: {
      progress: (done, total, hidden) =>
        total === 0
          ? ''
          : `${done} sur ${total}` +
            (hidden > 0 ? ` · ${hidden} masquées` : ''),
    },
    poll: {
      newQuestion: 'Question ?',
      yes: 'Oui',
      no: 'Non',
      votes: (count) =>
        plural('fr', count, { one: '1 vote', other: '# votes' }),
      result: (count, percent) =>
        `${plural('fr', count, { one: '1 vote', other: '# votes' })}, ${percent}`,
      closed: 'Fermé',
      votedBy: (names) => `Choisi par ${names}`,
      yourChoice: 'Ton choix',
      settings: 'Réglages du sondage',
      question: 'Question',
      answers: 'Réponses',
      answer: (n) => `Réponse ${n}`,
      addAnswer: 'Ajouter une réponse',
      removeAnswer: (n) => `Retirer la réponse ${n}`,
      multi: 'Plusieurs réponses par personne',
      names: 'Montrer qui a voté',
      namesOn: 'Chaque réponse montre qui l’a choisie.',
      namesOff: 'Personne ne voit qui a voté pour quoi.',
      hide: 'Masquer le résultat',
      hideOn:
        'Seul le nombre de votes s’affiche jusqu’à ce que tu montres le résultat.',
      hideOff: 'Tout le monde voit le résultat pendant le vote.',
      close: 'Fermer le sondage',
      open: 'Rouvrir le sondage',
      restart: 'Recommencer',
      yourVote: 'Ton vote',
      closedHint: 'Le sondage est fermé : personne ne peut voter.',
    },
    menu: {
      board: 'Tableau',
      selection: 'Sélection',
      selectAll: 'Tout sélectionner',
      selectSeveral: 'Sélectionner plusieurs',
      editLabel: 'Modifier le titre',
      unparkAll: 'Tout sortir du parking',
      duplicate: 'Dupliquer',
      toFront: 'Mettre au premier plan',
      toBack: 'Mettre à l’arrière-plan',
      connect: 'Relier par des flèches',
      rotate: 'Pivoter de 90°',
      straighten: 'Redresser',
      tearOff: 'Détacher une note',
      takeDot: 'Prendre une gommette',
      stack: 'Empiler',
      takeTop: 'Prendre la note du dessus',
      spreadRow: 'Étaler en ligne',
      spreadGrid: 'Étaler en grille',
      group: 'Grouper',
      ungroup: 'Dégrouper',
      lock: 'Verrouiller',
      unlock: 'Déverrouiller',
      delete: 'Supprimer',
      align: {
        left: 'Aligner à gauche',
        centerX: 'Aligner les centres horizontaux',
        right: 'Aligner à droite',
        top: 'Aligner en haut',
        centerY: 'Aligner les centres verticaux',
        bottom: 'Aligner en bas',
      },
      distribute: {
        x: 'Répartir horizontalement',
        y: 'Répartir verticalement',
      },
    },
    bar: {
      colour: 'Couleur',
      shapeColour: 'Couleur de la forme',
      timerColour: 'Couleur du minuteur',
      iconColour: 'Couleur de l’icône',
      comments: (count) =>
        count === 0 ? 'Commentaires' : `Commentaires (${count})`,
      editLink: 'Modifier le lien',
      playTogether: 'Lire pour tout le monde',
      dotPool: 'Réglages de la réserve',
      dotColours: 'Couleurs des gommettes',
      dotColoursHint: 'Jusqu’à six.',
      dotNames: 'Afficher les noms sur les gommettes',
      dotNamesOn: 'Chaque gommette montre qui l’a posée.',
      dotNamesOff: 'Personne ne voit qui a posé quelle gommette.',
      moodSettings: 'Réglages du baromètre d’humeur',
      moodMine: 'Ton curseur',
      moodNotYet: 'Pas encore placé',
      moodOf: 'sur 100',
      moodUnset: 'Retirer mon curseur',
      moodClear: 'Retirer tous les curseurs',
      moodNames: 'Afficher les noms sur les curseurs',
      moodNamesOn: 'Chaque curseur montre à qui il appartient.',
      moodNamesOff: 'Personne ne voit à qui est chaque curseur.',
      moodHint: 'Appuie sur l’échelle pour placer ton curseur',
      wheelSettings: 'Réglages de la roue',
      wheelEntries: 'Entrées',
      wheelEntriesHint: 'Une par ligne, jusqu’à 100.',
      wheelPeople: 'Ajouter les personnes du tableau',
      wheelNotes: (count) =>
        plural('fr', count, {
          one: 'Ajouter la note adhésive sélectionnée',
          other: 'Ajouter les # notes adhésives sélectionnées',
        }),
      wheelOnce: 'Chacun une seule fois',
      wheelOnceOn: 'Ce qui est tiré sort jusqu’à ce que tu recommences.',
      wheelOnceOff: 'Chaque entrée peut ressortir.',
      wheelSpin: 'Tourner',
      wheelReset: 'Recommencer',
      wheelLeft: (left, all) => `${left} sur ${all} restantes`,
      wheelTap: 'Appuie au centre pour tourner',
      wheelEmpty: 'Ajoute des entrées pour tourner',
      wheelAllPicked: 'Tout a été tiré',
      matrixSettings: 'Réglages de la matrice',
      matrixTemplate: 'Modèle',
      matrixTemplateHint:
        'Définit les axes, les titres et les couleurs. Les notes adhésives restent où elles sont.',
      matrixCounts: 'Afficher le nombre',
      matrixCountsHint:
        'Chaque quadrant montre combien de notes adhésives il contient.',
      textSize: 'Taille du texte',
      showDone: 'Afficher les tâches faites',
      hideDone: 'Masquer les tâches faites',
      defaultSize: 'Taille par défaut',
      spreadOut: 'Étaler',
      react: 'Réagir',
      reactions: 'Réactions',
      moreEmoji: 'Plus d’emoji…',
      reactWith: 'Réagir avec un emoji',
      editText: 'Modifier le texte',
      mark: 'Marque',
      marks: 'Marques',
      moreMarks: 'Plus d’emoji et d’icônes…',
      removeMark: 'Retirer la marque',
      markWith: 'Marquer avec un emoji ou une icône',
      markNames: {
        plus: 'Plus',
        minus: 'Moins',
        thumbsUp: 'Pouce levé',
        thumbsDown: 'Pouce baissé',
        check: 'Coche',
        cross: 'Croix',
        question: 'Point d’interrogation',
        star: 'Étoile',
        warning: 'Attention',
        idea: 'Idée',
      },
    },
    island: {
      boardMenu: ', menu du tableau',
      background: 'Fond',
      grid: 'Grille',
      plain: 'Uni',
      timer: 'Minuteur',
      exportImage: 'Exporter en image',
      exportPdf: 'Exporter en PDF…',
      resultsPdf: 'Document de résultats (PDF)…',
      exportFile: 'Exporter en fichier Boardcraft',
      snapping: 'Magnétisme',
      snapGrid: 'Aimanter à la grille',
      noGrid: 'Ce tableau n’affiche pas de grille.',
      snapElements: 'Aimanter aux éléments',
      snapsBoth: 'S’aimante à la grille et aux éléments',
      snapsGrid: 'S’aimante à la grille seulement',
      snapsElements: 'S’aimante aux éléments seulement',
      snapsOff: 'Désactivé',
    },
    history: {
      of: (name) => `Historique de ${name}`,
      back: 'Retour au tableau',
      loading: 'Chargement de l’historique…',
      empty:
        'Ce tableau n’a pas encore d’historique. Il commence avec la prochaine modification.',
      gap: 'Pendant que l’historique était désactivé',
      guest: 'Un invité ou un compte supprimé',
      somebody: 'Quelqu’un',
      title: 'Machine à remonter le temps',
      stepBack: 'Étape précédente',
      stepForward: 'Étape suivante',
      pause: 'Pause',
      play: 'Lecture',
      step: 'Étape',
      stepOf: (position, total) => `Étape ${position} sur ${total}`,
      start: 'Début',
      speed: 'Vitesse',
      restore: 'Restaurer cet état',
      restoreTitle: 'Restaurer cet état ?',
      restoreExplained:
        'Le tableau redeviendra tel qu’il était à cette étape, pour tout le monde.',
    },
    editor: {
      label: 'Titre',
      columnName: 'Nom de la colonne',
      rowName: 'Nom de la ligne',
      quadrantTitle: 'Titre du quadrant',
      axisName: 'Nom de l’axe',
      list: (title) =>
        title === '' ? 'Liste de tâches' : `Liste de tâches ${title}`,
      editing: (list) => `Modification de : ${list}`,
      emptyEntry: 'Entrée vide',
      listTitle: 'Titre de la liste',
      title: 'Titre',
      move: (entry) => `Déplacer ${entry === '' ? 'l’entrée' : entry}`,
      dragHint: 'Fais glisser pour déplacer, ou Alt + flèches',
      entry: (n) => `Entrée ${n}`,
    },
    inbox: {
      underAMinute: 'moins d’une minute restante',
      left: (hours, minutes) =>
        hours === 0
          ? `encore ${minutes} min`
          : minutes === 0
            ? `encore ${hours} h`
            : `encore ${hours} h ${minutes} min`,
      minutes: (n) => `${n} min`,
      hours: (n) => `${n} h`,
      day: '1 jour',
      fallbackName: 'boîte à notes',
      closed: 'Fermée aux invités',
      scan: (left) => `Scanne pour envoyer une note · ${left}`,
      howLong: 'Durée',
      openFor: (name, duration) =>
        `Ouvrir ${name} aux invités pendant ${duration}`,
      open: 'Ouvrir aux invités',
      copyLink: 'Copier le lien',
      qr: (name) => `Code QR pour envoyer des notes à ${name}`,
      qrClosed: 'Fermée',
      close: (name) => `Fermer ${name}`,
    },
    commentsPanel: {
      title: 'Commentaires',
      close: 'Fermer les commentaires',
      none: 'Pas encore de commentaires.',
      deleteBy: (name) => `Supprimer le commentaire de ${name}`,
      delete: 'Supprimer le commentaire',
      write: 'Écrire un commentaire',
      placeholder: 'Écris un commentaire…',
      send: 'Commenter',
    },
    parking: {
      lot: 'parking',
      parkedIn: (lot) => `Garé dans ${lot}`,
      nobody: 'Personne n’est encore garé',
      count: (done, total) =>
        plural('fr', done, {
          one: `# sur ${total} a terminé`,
          other: `# sur ${total} ont terminé`,
        }),
      parkMe: 'Me garer',
      unparkMe: 'Me sortir du parking',
      youUnpark: 'Toi, garé : sortir',
      away: '(absent)',
    },
    timerUi: {
      board: 'Minuteur du tableau',
      paused: 'En pause',
      startedBy: (name) => `Lancé par ${name}`,
      startedByPrefix: 'Lancé par ',
      resume: 'Reprendre',
      stop: 'Arrêter',
      endSound: 'Son de fin',
      dialogDescription:
        'Un compte à rebours que tout le monde voit sur ce tableau.',
      presets: 'Préréglages',
      ownTime: 'Durée libre',
      minutes: 'Minutes',
      seconds: 'Secondes',
      start: 'Démarrer',
      range: 'Choisis une durée de 5 secondes à 3 heures.',
      settings: 'Réglages du minuteur',
      labelExample: 'Groupe A',
      mode: 'Mode',
      time: 'Durée',
      resets: 'Un nouveau mode ou une nouvelle durée remet le minuteur à zéro.',
      sound: 'Son du minuteur',
      fallbackName: 'minuteur',
      reset: 'Réinitialiser',
      addMinute: '+1 min',
      command: (action, label) => `${action} : ${label}`,
    },
    people: {
      reconnecting: 'Reconnexion…',
      list: 'Personnes sur ce tableau',
      you: (name) => `${name} (toi)`,
      follow: (name) => `Suivre ${name}`,
      stopFollowing: (name) => `Ne plus suivre ${name}`,
      following: (name) => `Tu suis ${name}`,
      share: 'Partager',
    },
    video: {
      name: (title, provider) =>
        title === '' ? `Vidéo ${provider}` : `${title} (${provider})`,
      play: (name) => `Lire ${name}`,
      playTogether: (name) => `Lire ${name} pour tout le monde`,
      pauseTogether: (name) => `Mettre ${name} en pause pour tout le monde`,
      close: (name) => `Fermer ${name}`,
      together: (name) => `${name}, lu pour tout le monde`,
      position: (name) => `Position dans ${name}`,
      soundOn: 'Activer le son',
      unmute: (name) => `Activer le son de ${name}`,
      mute: (name) => `Couper le son de ${name}`,
      onlyProviders:
        'Seules les vidéos de YouTube et Vimeo peuvent être affichées.',
      dialogDescription:
        'Colle un lien vers une vidéo sur YouTube ou Vimeo. Rien n’est chargé depuis là-bas tant que personne ne la lit.',
      link: 'Lien',
      add: 'Ajouter la vidéo',
      fileSource: 'fichier vidéo',
      dialogDescriptionWithFiles:
        'Colle un lien vers une vidéo YouTube ou Vimeo, ou importe ton propre fichier MP4 ou WebM.',
      orFile: 'Ou importe un fichier vidéo',
      chooseFile: 'Fichier vidéo',
      fileHint: (megabytes: number) =>
        `MP4 ou WebM, ${megabytes} Mo au plus. Une image fixe de la vidéo devient son aperçu.`,
      upload: 'Importer la vidéo',
      uploading: (percent: number) => `Import en cours … ${percent} %`,
      uploadProgress: 'Progression de l’import',
      tooLarge: (megabytes: number) => `La vidéo dépasse ${megabytes} Mo.`,
      notPlayable:
        'Ce navigateur ne peut pas lire ce fichier. Seules les vidéos MP4 et WebM sont acceptées.',
      cannotPlayHere: 'Cette vidéo ne peut pas être lue ici.',
      dropHint: 'Dépose un fichier vidéo pour l’importer',
    },
    link: {
      open: (name) => `Ouvrir ${name} dans un nouvel onglet`,
      openShort: 'Ouvrir le lien',
      onlyWeb:
        'Seules les adresses web commençant par http:// ou https:// peuvent être ajoutées.',
      dialogDescription:
        'Colle l’adresse d’une page web. Boardcraft lit une fois son titre, sa description et son image d’aperçu ; ton navigateur ne charge pas la page.',
      address: 'Adresse',
      add: 'Ajouter le lien',
      editTitle: 'Modifier le lien',
      reading: 'Lecture de la page …',
    },
    pdf: {
      title: 'Exporter en PDF',
      paper: 'Papier',
      papers: {
        fit: 'Tout le tableau sur une page',
        a4: 'A4',
        a3: 'A3',
        letter: 'Lettre US',
      },
      orientation: 'Orientation',
      landscape: 'Paysage',
      portrait: 'Portrait',
      split:
        'Le tableau est imprimé à sa propre taille et réparti sur autant de pages qu’il faut, 64 au plus.',
      print: 'Ouvrir la fenêtre d’impression',
      failed: 'Le PDF n’a pas pu être créé.',
    },
    picker: {
      emoji: 'Emoji',
      searchEmoji: 'Chercher un emoji',
      loadingEmoji: 'Chargement des emoji…',
      emojiFailed: 'Les emoji n’ont pas pu être chargés.',
      noEmoji: 'Aucun emoji trouvé',
      allEmoji: 'Tous les emoji',
      icons: 'Icônes',
      searchIcons: 'Chercher une icône',
      loadingIcons: 'Chargement des icônes…',
      iconsFailed: 'Les icônes n’ont pas pu être chargées.',
      noIcon: 'Aucune icône trouvée',
      allIcons: 'Toutes les icônes',
      results: 'Résultats',
      recent: 'Récents',
      reactHint: 'Choisis un emoji pour réagir.',
      markHint: 'Choisis un emoji ou une icône pour le sujet.',
      emojiHint: 'Choisis un emoji, puis clique sur le tableau.',
      iconHint: 'Choisis une icône, puis clique sur le tableau.',
      place: (emoji) => `Clique sur le tableau pour placer ${emoji}.`,
      placeQuoted: (icon) => `Clique sur le tableau pour placer « ${icon} ».`,
      kind: 'Type',
      category: 'Catégorie',
      allCategories: 'Toutes les catégories',
      opacity: 'Opacité',
      noFill: 'Sans remplissage',
      head: (end) => (end === 'start' ? 'Pointe au début' : 'Pointe à la fin'),
      none: 'Aucune',
      style: 'Style',
      width: 'Épaisseur',
      form: 'Forme',
      skinTone: 'Teint',
      skinTones: {
        0: 'Sans teint',
        1: 'Peau claire',
        2: 'Peau moyennement claire',
        3: 'Peau moyenne',
        4: 'Peau moyennement foncée',
        5: 'Peau foncée',
      },
    },
    tableControls: {
      'add-column': 'Ajouter une colonne',
      'add-row': 'Ajouter une ligne',
      'remove-column': 'Supprimer cette colonne',
      'remove-row': 'Supprimer cette ligne',
    },
    mindmap: {
      addChild: 'Ajouter un sous-sujet (Tab)',
      addBelow: 'Ajouter un sujet en dessous (Entrée)',
    },
    minimap: {
      name: 'Mini-carte',
      description:
        'Une vue d’ensemble de tout le tableau. Appuyer dessus y déplace la vue.',
    },
    words: {
      content: 'Contenu du tableau',
      empty: 'Il n’y a encore rien sur ce tableau.',
    },
    canvas: {
      description:
        'Le tableau. Les éléments se créent, se déplacent et se redimensionnent avec un pointeur. Tab et Maj+Tab passent d’un élément à l’autre dans l’ordre de lecture, et Espace ajoute l’élément à la sélection ou l’en retire. Ctrl ou Cmd avec A sélectionne tout ce qui n’est pas verrouillé. Les flèches déplacent la sélection, Entrée modifie son texte, Suppr la supprime, Ctrl ou Cmd avec Maj et L la verrouille ou la déverrouille, et Maj+F10 ou la touche de menu contextuel ouvre son menu, qui la duplique, l’ordonne, l’aligne et la répartit. Avec plusieurs éléments sélectionnés, le menu les relie par des flèches dans l’ordre de sélection, et Alt+Maj avec une flèche ajoute une copie reliée à côté du seul élément sélectionné. Deux-points suivis du nom d’un emoji, puis Entrée, placent cet emoji. Suit une liste de tout ce qui est sur le tableau.',
    },
    screen: {
      loading: 'Chargement du tableau…',
      dismiss: 'Fermer',
      imageFailed: 'L’image n’a pas pu être créée.',
      notFound: 'Tableau introuvable',
      notFoundExplained: 'Ce tableau n’existe pas, ou tu n’en es pas membre.',
    },
    toolbar: {
      twoRows: 'Deux rangées',
      twoColumns: 'Deux colonnes',
      noRoomForOneRow:
        'Une seule rangée ne tient pas dans la fenêtre, la barre d’outils reste donc sur deux rangées',
      noRoomForOneColumn:
        'Une seule colonne ne tient pas dans la fenêtre, la barre d’outils reste donc sur deux colonnes',
      tools: 'Outils',
      move: 'Déplacer la barre d’outils',
      moveHint:
        'Fais-la glisser où tu veux, double-clic pour revenir ; les flèches la posent sur un bord',
      more: 'Plus d’outils',
      customize: 'Personnaliser la barre d’outils…',
      noteColour: 'Couleur de la note adhésive',
      penColour: 'Couleur du stylo',
      penWidth: 'Épaisseur du stylo',
      stylusOnly: 'Seul le stylet dessine',
    },
    zoom: {
      island: 'Historique et zoom',
      undo: 'Annuler',
      redo: 'Rétablir',
      out: 'Dézoomer',
      in: 'Zoomer',
      reset: 'Revenir à 100 %',
      level: (percent) => `Zoom ${percent} %, revenir à 100 %`,
    },
    customizer: {
      title: 'Personnaliser la barre d’outils',
      description:
        'Choisis quels outils sont dans la barre d’outils et dans quel ordre. Les autres restent dans le menu « Plus d’outils » et gardent leurs touches. Ton choix est enregistré avec ton compte.',
      buttons: 'Boutons de la barre d’outils',
      reset: 'Rétablir par défaut',
      saveFailed: 'La barre d’outils n’a pas pu être enregistrée.',
      resetFailed: 'La barre d’outils n’a pas pu être rétablie.',
      isReset: 'La barre d’outils est revenue à son état par défaut.',
      shown: (name) => `${name} est affiché dans la barre d’outils.`,
      hidden: (name) => `${name} est dans le menu « Plus d’outils ».`,
      show: (name) => `Afficher ${name} dans la barre d’outils`,
      up: (name) => `Monter ${name}`,
      down: (name) => `Descendre ${name}`,
    },
  },
  guest: {
    closed: 'Cette boîte est fermée',
    closedHint:
      'Demande aux personnes au tableau de la rouvrir et scanne le nouveau code.',
    offline: 'Pas de connexion',
    offlineHint: 'Vérifie la connexion de ton téléphone et recharge la page.',
    sendingAs: (name) =>
      name === '' ? 'Envoi sans nom.' : `Envoi en tant que ${name}.`,
    change: 'Modifier',
    note: 'Ta note',
    placeholder: 'Écris une note…',
    sending: 'Envoi…',
    send: 'Envoyer',
    sent: (count) =>
      count === 0
        ? ''
        : plural('fr', count, {
            one: '1 note envoyée',
            other: '# notes envoyées',
          }),
    done: 'Terminé',
    name: 'Ton nom, affiché sur tes notes (facultatif)',
    continue: 'Continuer',
    skip: 'Passer',
    problems: {
      failed: 'La note n’a pas pu être envoyée. Réessaie.',
      closed: 'Cette boîte est fermée. Ta note n’a pas été envoyée.',
      tooFast: (seconds) =>
        `Pas si vite : attends ${seconds} secondes et renvoie-la.`,
      inboxFull: 'Cette boîte n’accepte plus de notes.',
      boardFull: 'Le tableau est plein et n’accepte plus de notes.',
      unreachable: 'Pas de connexion. Ta note est toujours là ; renvoie-la.',
    },
  },
  timer: {
    units: {
      hours: (n) => plural('fr', n, { one: '1 heure', other: '# heures' }),
      minutes: (n) => plural('fr', n, { one: '1 minute', other: '# minutes' }),
      seconds: (n) =>
        plural('fr', n, { one: '1 seconde', other: '# secondes' }),
    },
  },
  highlight: {
    menu: 'Montrer à tout le monde',
    sent: 'Montré à tout le monde sur le tableau',
    title: (name) => `${name} veut te montrer quelque chose`,
    count: (count) =>
      plural('fr', count, { one: '# élément', other: '# éléments' }),
    jump: 'Y aller',
    dismiss: 'Ignorer',
    you: 'Toi',
  },
  bring: {
    actions: (name) => `Actions pour ${name}`,
    one: (name) => `Amener ${name} vers moi`,
    everyone: 'Amener tout le monde vers moi',
    broughtOne: (name) => `${name} a été amené·e vers ta vue.`,
    broughtMany: (count) =>
      plural('fr', count, {
        one: '1 personne amenée vers ta vue.',
        other: '# personnes amenées vers ta vue.',
      }),
    title: (name) => `${name} t’a amené·e vers sa vue`,
    hint: 'Tu suis sa vue jusqu’à ce que tu bouges.',
    back: 'Revenir',
    ok: 'OK',
  },
  assistant: {
    today: 'Aujourd’hui',
    yesterday: 'Hier',
    button: 'Assistant IA',
    close: 'Fermer l’assistant',
    title: 'Assistant IA',
    clear: 'Nouvelle conversation',
    name: 'Assistant',
    you: 'Toi',
    log: 'Conversation avec l’assistant',
    write: 'Décris ce que tu veux',
    placeholder: 'Décris ce que tu veux sur le tableau…',
    send: 'Envoyer',
    stop: 'Arrêter',
    working: 'Au travail…',
    stopped: 'Arrêté.',
    undoHint: 'Annuler l’action défait toute une demande.',
    setUp:
      'L’assistant a besoin d’une clé d’API. Enregistres-en une pour ce tableau dans ses paramètres.',
    setUpAction: 'Ouvrir les paramètres du tableau',
    gone: 'L’assistant n’est plus disponible sur ce tableau.',
    privacy: (provider) =>
      `Tes demandes, les images que tu joins et le contenu de ce tableau, avec son chat, ses commentaires et les noms des personnes présentes, sont envoyés à ${provider}, qui y répond.`,
    privacyOwn: (address) =>
      `Tes demandes, les images que tu joins et le contenu de ce tableau, avec son chat, ses commentaires et les noms des personnes présentes, sont envoyés au serveur d’IA à l’adresse ${address}.`,
    privacyKept:
      'Ta conversation est conservée pour toi pendant 30 jours. Toi seul peux la voir ; tu peux l’effacer à tout moment.',
    speak: 'Dicter ta demande',
    stopSpeaking: 'Terminer l’enregistrement',
    cancelSpeaking: 'Abandonner l’enregistrement',
    recording: (time) => `Enregistrement ${time}`,
    transcribing: 'Transcription de ce que tu as dit…',
    nothingHeard: 'Rien n’a été compris. Réessaie, plus près du micro.',
    noMicrophone:
      'Le navigateur ne laisse pas Boardcraft utiliser le micro. Autorise-le pour cette page dans les réglages du navigateur.',
    sendRightAway: 'Envoyer tout de suite',
    privacyVoice:
      'Ce que tu dis est envoyé sous forme d’enregistrement au fournisseur qui le transcrit. L’enregistrement n’est conservé nulle part sur ce serveur.',
    clearQuestion: 'Supprimer définitivement cette conversation ?',
    clearYes: 'Supprimer',
    confirmExpired:
      'Cette question a expiré. Redemande si tu veux toujours supprimer.',
    showOnBoard: 'Montrer sur le tableau',
    buttonBack: 'Retour à la réponse de l’assistant',
    starters: {
      greeting: 'Salut ! Que faisons-nous sur ce tableau ?',
      greetingReadOnly:
        'Pose une question sur ce tableau, par exemple « Résume les notes adhésives ». Tu ne peux que lire ici, l’assistant ne modifie donc rien.',
      show: 'Afficher les suggestions',
      hide: 'Retour à la conversation',
      items: {
        abilities: {
          title: 'Que sais-tu faire ?',
          line: 'Un aperçu avec des exemples',
          ask: 'Que sais-tu faire ?',
        },
        retro: {
          title: 'Créer une rétrospective',
          line: 'Trois colonnes avec des titres',
          ask: 'Crée une rétrospective avec les colonnes « Bien passé », « À améliorer » et « Actions ».',
        },
        brainstorm: {
          title: 'Trouver des idées',
          line: 'Des notes adhésives sur ton sujet',
          ask: 'Trouve dix idées sous forme de notes adhésives sur le sujet : ',
        },
        mindMap: {
          title: 'Créer une carte mentale',
          line: 'Thèmes et branches sur un sujet',
          ask: 'Crée une carte mentale sur : ',
        },
        tidy: {
          title: 'Ranger le tableau',
          line: 'Regrouper ce qui va ensemble',
          ask: 'Range le tableau et regroupe ce qui va ensemble.',
        },
        summaryNote: {
          title: 'Résumer sur une note adhésive',
          line: 'Les résultats en quelques points',
          ask: 'Résume le contenu de ce tableau en quelques points sur une note adhésive à côté.',
        },
        selectionSort: {
          title: 'Trier la sélection',
          line: 'Regrouper les notes sélectionnées par thème',
          ask: 'Trie les notes adhésives sélectionnées par thème.',
        },
        selectionMindMap: {
          title: 'Carte mentale de la sélection',
          line: 'Les notes sélectionnées comme thèmes',
          ask: 'Crée une carte mentale à partir des notes adhésives sélectionnées.',
        },
      },
    },
    abilities: {
      title: 'Ce que sait faire l’assistant',
      intro: 'Touche un exemple pour le mettre dans le champ et l’adapter.',
      back: 'Retour',
      parts: {
        create: {
          title: 'Créer',
          text: 'Notes adhésives, formes, textes, tableaux, cartes mentales, cadres et modèles entiers.',
          example: 'Crée une rétro avec trois colonnes.',
        },
        format: {
          title: 'Modifier et mettre en forme',
          text: 'Couleurs, tailles, texte, plans, verrous et copies d’éléments.',
          example: 'Colore en rouge toutes les notes sur les coûts.',
        },
        tidy: {
          title: 'Ranger',
          text: 'Aligner des éléments en lignes et en grilles, ou trier tout un tableau par thème ou par couleur.',
          example: 'Range le tableau par couleur.',
        },
        summarise: {
          title: 'Résumer',
          text: 'Résultats, points ouverts, thèmes, votes et prochaines étapes, ici ou sur le tableau.',
          example: 'Résume les résultats sur une note adhésive.',
        },
        questions: {
          title: 'Répondre aux questions',
          text: 'Sur tout ce qui est sur le tableau, avec des liens vers les éléments concernés.',
          example: 'Quelles idées ont reçu le plus de points ?',
        },
        draw: {
          title: 'Dessiner',
          text: 'Des dessins au trait avec le stylo : croquis, gribouillis et marques à la main.',
          example: 'Dessine un lion.',
        },
        workshop: {
          title: 'Animer un atelier',
          text: 'Minuteurs, vote par points, salles de sous-groupes et baromètres d’humeur.',
          example: 'Lance un minuteur de cinq minutes.',
        },
      },
    },
    suggestions: 'Suggestions',
    suggest: {
      summary: {
        label: 'Résumer les résultats',
        ask: 'Résume les résultats de ce tableau.',
      },
      open: {
        label: 'Qu’est-ce qui reste ouvert ?',
        ask: 'Qu’est-ce qui reste ouvert sur ce tableau ?',
      },
      selection: {
        label: 'Résumer la sélection',
        ask: 'Résume les éléments sélectionnés.',
      },
      themes: {
        label: 'Trouver les thèmes',
        ask: 'Trouve les thèmes de ce tableau.',
      },
      votes: {
        label: 'Que disent les votes ?',
        ask: 'Que disent les votes sur ce tableau ?',
      },
      next_steps: {
        label: 'Déduire les prochaines étapes',
        ask: 'Déduis les prochaines étapes de ce tableau.',
      },
      document: {
        label: 'Document de résultats (PDF)',
        ask: 'Rédige un document de résultats de ce tableau.',
      },
    },
    results: {
      save: 'Enregistrer en PDF',
      withBoard: 'Avec une image du tableau',
      boardHeading: 'Le tableau',
      meta: (board: string, date: string) => `${board} · ${date}`,
      fallbackTitle: (board: string) => `Résultats de ${board}`,
      failed: 'Le PDF n’a pas pu être créé. Réessaie.',
    },
    follow: {
      next_steps: {
        label: 'Créer une liste de tâches',
        ask: 'Crée une liste de tâches à partir de ces prochaines étapes.',
      },
      themes: {
        label: 'Trier les notes par thème',
        ask: 'Trie les notes selon ces thèmes.',
      },
      votes: {
        label: 'Marquer les gagnants',
        ask: 'Marque les gagnants sur le tableau.',
      },
    },
    copy: 'Copier',
    copiedAnswer: 'Réponse copiée',
    putOnBoard: 'Mettre sur le tableau',
    putDone: 'La réponse est sur le tableau.',
    putCut:
      'La réponse est sur le tableau, raccourcie à la longueur qu’un texte peut avoir.',
    grantRead: (name, where) =>
      `Autoriser l’assistant à lire « ${name} » ? Son contenu est envoyé à ${where}.`,
    grantWrite: (name, where) =>
      `Autoriser l’assistant à lire « ${name} » et à y ajouter des copies ? Son contenu est envoyé à ${where}.`,
    grantAllow: 'Autoriser',
    grantNotNow: 'Pas maintenant',
    grantDeclined: (name) => `« ${name} » n’a pas été touché.`,
    grantExpired: (name) => `La question sur « ${name} » a expiré. Redemande.`,
    openBoard: (name) => `Ouvrir le tableau « ${name} »`,
    otherBoardNote:
      'Annuler ici ne retire pas les copies sur un autre tableau.',
    privacyBoards:
      'Les noms de tes autres tableaux sont envoyés aussi, leur contenu seulement après ton accord pour un tableau.',
    privacyOk: 'Compris',
    attach: 'Joindre des images',
    removePicture: (number) => `Retirer l’image ${number}`,
    pictureAlt: (number) => `Image ${number}`,
    tooManyPictures: 'Quatre images au plus par demande.',
    pictureUnreadable:
      'Cette image ne peut pas être lue. Essaie un PNG ou un JPEG.',
    pictures: (count) =>
      plural('fr', count, {
        one: '# image',
        other: '# images',
      }),
    steps: {
      timerStarted: (time) =>
        time === '' ? 'Minuteur lancé' : `Minuteur lancé : ${time}`,
      timerPaused: 'Minuteur en pause',
      timerResumed: 'Minuteur relancé',
      timerLonger: 'Minuteur : une minute de plus',
      timerStopped: 'Minuteur arrêté',
      timerReset: 'Minuteur réinitialisé',
      breakoutAssigned: 'Personne placée dans une salle',
      breakoutStarted: (minutes) =>
        minutes === 0
          ? 'Sous-groupes lancés'
          : `Sous-groupes lancés : ${minutes} min`,
      breakoutEnded: 'Sous-groupes terminés, tout le monde est revenu',
      inboxOpened: 'Boîte de réception ouverte',
      inboxClosed: 'Boîte de réception fermée',
      wheelSpun: 'Roue de la fortune lancée',
      wheelReset: 'Roue de la fortune remise à zéro',
      highlighted: (count) =>
        plural('fr', count, {
          one: '# élément mis en évidence pour tous',
          other: '# éléments mis en évidence pour tous',
        }),
      chatSent: 'Message envoyé dans le chat',
      commented: 'Commentaire ajouté',
      breakoutShuffled: (count) =>
        plural('fr', count, {
          one: '# personne répartie dans les salles',
          other: '# personnes réparties dans les salles',
        }),
      dotsPlaced: (count) =>
        plural('fr', count, {
          one: '# point placé',
          other: '# points placés',
        }),
      peopleBrought: (count) =>
        plural('fr', count, {
          one: '# personne amenée à toi',
          other: '# personnes amenées à toi',
        }),
      broughtToFront: (count) =>
        plural('fr', count, {
          one: '# élément mis au premier plan',
          other: '# éléments mis au premier plan',
        }),
      copiedHere: (count) =>
        plural('fr', count, {
          one: '1 élément copié ici depuis un autre tableau',
          other: '# éléments copiés ici depuis un autre tableau',
        }),
      copiedThere: (count) =>
        plural('fr', count, {
          one: '1 élément copié vers un autre tableau',
          other: '# éléments copiés vers un autre tableau',
        }),
      boardCreated: 'Tableau créé',
      sentToBack: (count) =>
        plural('fr', count, {
          one: '# élément mis à l’arrière-plan',
          other: '# éléments mis à l’arrière-plan',
        }),
      copied: (count) =>
        plural('fr', count, {
          one: '# élément copié',
          other: '# éléments copiés',
        }),
      mindMap: (count) =>
        plural('fr', count, {
          one: 'Carte mentale créée avec # sujet',
          other: 'Carte mentale créée avec # sujets',
        }),
      topics: (count) =>
        plural('fr', count, {
          one: '# sujet ajouté',
          other: '# sujets ajoutés',
        }),
      sorted: (count) =>
        plural('fr', count, {
          one: '# note adhésive rangée dans le tableau',
          other: '# notes adhésives rangées dans le tableau',
        }),
      table: 'Tableau créé',
      tableChanged: 'Tableau modifié',
      timeline: 'Frise chronologique créée',
      timelineChanged: 'Frise chronologique modifiée',
      onTimeline: (count) =>
        plural('fr', count, {
          one: '# note adhésive placée sur la frise',
          other: '# notes adhésives placées sur la frise',
        }),
      sortedIntoMatrix: (count) =>
        plural('fr', count, {
          one: '# note adhésive rangée dans la matrice',
          other: '# notes adhésives rangées dans la matrice',
        }),
      drawingMoved: 'Dessin déplacé',
      looked: 'Tableau regardé',
      drawingLabelled: (count) =>
        plural('fr', count, {
          one: '# légende ajoutée au dessin',
          other: '# légendes ajoutées au dessin',
        }),
      drew: (count) =>
        plural('fr', count, {
          one: '# trait dessiné au stylo',
          other: '# traits dessinés au stylo',
        }),
      todo: 'Liste de tâches modifiée',
      locked: (count) =>
        plural('fr', count, {
          one: '# élément verrouillé',
          other: '# éléments verrouillés',
        }),
      unlocked: (count) =>
        plural('fr', count, {
          one: '# élément déverrouillé',
          other: '# éléments déverrouillés',
        }),
      read: 'Tableau consulté',
      search: 'Recherche dans le tableau',
      created: (count) =>
        plural('fr', count, {
          one: '# élément créé',
          other: '# éléments créés',
        }),
      changed: (count) =>
        plural('fr', count, {
          one: '# élément modifié',
          other: '# éléments modifiés',
        }),
      deleted: (count) =>
        plural('fr', count, {
          one: '# élément supprimé',
          other: '# éléments supprimés',
        }),
      grouped: (count) =>
        plural('fr', count, {
          one: '# élément groupé',
          other: '# éléments groupés',
        }),
      ungrouped: 'Éléments dégroupés',
      arranged: (count) =>
        plural('fr', count, {
          one: '# élément disposé',
          other: '# éléments disposés',
        }),
      tidied: (count) =>
        plural('fr', count, {
          one: '# élément rangé',
          other: '# éléments rangés',
        }),
      other: 'Travail sur le tableau',
      failed: 'Une étape n’a pas fonctionné',
    },
    confirm: (count) =>
      plural('fr', count, {
        one: 'L’assistant veut supprimer # élément. Le supprimer ?',
        other: 'L’assistant veut supprimer # éléments. Les supprimer ?',
      }),
    confirmDelete: 'Supprimer',
    confirmKeep: 'Garder',
    question: {
      recommended: 'Recommandé',
      own: 'Ta propre réponse',
      send: 'Envoyer',
      choose: 'Envoyer mon choix',
      answered: (answer) => `Ta réponse: ${answer}`,
      skipped: 'Ignorée : tu as demandé autre chose.',
    },
    deleted: (count) =>
      plural('fr', count, {
        one: '# élément a été supprimé.',
        other: '# éléments ont été supprimés.',
      }),
    kept: 'Rien n’a été supprimé.',
    key: {
      provider: 'Fournisseur',
      providers: {
        anthropic: 'Anthropic (Claude)',
        gemini: 'Google Gemini',
        openai: 'OpenAI',
        mistral: 'Mistral',
        openrouter: 'OpenRouter',
        custom: 'Serveur à toi (compatible OpenAI)',
      },
      address: 'Adresse du serveur',
      addressHint:
        'Là où le serveur propose l’API OpenAI, par exemple Ollama. Le contenu des tableaux reste alors sur tes propres systèmes.',
      key: 'Clé d’API',
      keyHint:
        'Enregistrée chiffrée et plus jamais affichée. Les demandes sont facturées sur cette clé.',
      keyOptional: 'Seulement si ton serveur en demande une.',
      model: 'Modèle d’IA',
      noModels: 'Le serveur n’indique aucun modèle. Saisis le nom du modèle.',
      check: 'Vérifier la clé',
      store: 'Enregistrer la clé',
      replace: 'Remplacer la clé',
      remove: 'Retirer la clé',
      stored: (provider, lastFour) =>
        lastFour === ''
          ? `Une clé pour ${provider} est enregistrée.`
          : `Une clé pour ${provider} est enregistrée. Elle se termine par ${lastFour}.`,
      noEncryption:
        'Ce serveur ne peut pas encore enregistrer de clés d’API. Son administrateur doit d’abord définir BOARDCRAFT_ENCRYPTION_KEY.',
    },
    settings: {
      title: 'Assistant IA',
      explained:
        'Les personnes sur ce tableau décrivent ce qu’elles veulent, et l’assistant lit et modifie le tableau pour elles. Il n’a jamais plus de droits que la personne qui demande.',
      enabled: 'Assistant sur ce tableau',
      on: 'L’assistant est activé pour ce tableau.',
      off: 'L’assistant est désactivé pour ce tableau.',
      usesServerKey:
        'Ce tableau utilise la clé d’API du serveur. Avec sa propre clé, le tableau a ses propres limites.',
      noKey:
        'Aucune clé d’API n’est encore enregistrée, l’assistant ne peut donc pas être utilisé.',
      ownKey: 'Ce tableau utilise sa propre clé d’API.',
      boardKeysOff:
        'L’administrateur de ce serveur ne permet pas aux tableaux d’enregistrer leur propre clé.',
      personLimit: 'Demandes par personne et par jour',
      boardLimit: 'Demandes sur ce tableau par jour',
      limitHint:
        'Les deux limites protègent les coûts de ta clé. Avec 0, personne ne peut demander.',
      usedToday: (count) =>
        plural('fr', count, {
          one: '# demande sur ce tableau aujourd’hui.',
          other: '# demandes sur ce tableau aujourd’hui.',
        }),
    },
    admin: {
      title: 'Assistant IA sur les tableaux',
      description:
        'Un panneau sur chaque tableau où les gens décrivent ce qu’ils veulent. Il lui faut une clé d’API d’un fournisseur d’IA : une pour tout le serveur, ou une par tableau.',
      enabled: 'Proposer l’assistant',
      enabledHint: 'Désactivé, aucun tableau ne montre l’assistant.',
      boardKeys: 'Les tableaux peuvent enregistrer leur propre clé',
      boardKeysHint:
        'Les propriétaires enregistrent une clé dans les paramètres du tableau et paient eux-mêmes ses demandes.',
      forAllBoards: 'Utiliser la clé du serveur sur tous les tableaux',
      forAllBoardsHint:
        'Les tableaux sans clé propre utilisent la clé ci-dessous. Désactivé, seuls les tableaux avec leur propre clé ont l’assistant.',
      speech: 'Service vocal',
      speechHint:
        'Transcrit les demandes vocales sur les tableaux dont le fournisseur n’accepte pas la voix, comme Claude. Les tableaux avec Gemini, OpenAI ou Mistral utilisent leur propre clé.',
      speechModelHint:
        'Le modèle qui transcrit la voix, par exemple gpt-4o-mini-transcribe, voxtral-mini-latest, whisper-1 ou un modèle Gemini.',
      speechStore: 'Enregistrer le service vocal',
      speechRemove: 'Retirer le service vocal',
      speechStored: (provider, model) =>
        `La voix est transcrite par ${provider} avec le modèle ${model}.`,
      serverKey: 'Clé du serveur',
      keepConversations: 'Conserver les conversations avec l’assistant',
      keepConversationsHint:
        'Conservées chiffrées pendant 30 jours, visibles uniquement par la personne. Désactivé, une conversation se termine avec l’onglet du navigateur.',
      keepConversationsOff:
        'La désactivation supprime toutes les conversations conservées.',
      keepConversationsOffYes: 'Désactiver et supprimer',
      readsImages: 'Le modèle lit les images',
      readsImagesHint:
        'Pour ton propre serveur : on peut joindre des images et l’assistant regarde les images d’un tableau. À activer seulement si le modèle sait voir.',
      dailyLimit: 'Demandes par personne et par jour',
      dailyLimitHint: 'Avec la clé du serveur, comptées sur tous les tableaux.',
      month: (requests, input, output) =>
        `Ce mois-ci avec la clé du serveur : ${requests} demandes, ${input} tokens lus, ${output} tokens écrits.`,
    },
  },
  chat: {
    button: 'Chat',
    close: 'Fermer le chat',
    title: 'Chat',
    none: 'Pas encore de messages. Dis bonjour !',
    you: 'Toi',
    write: 'Écrire un message',
    placeholder: 'Écris un message…',
    send: 'Envoyer',
    hint: 'Entrée envoie, Maj+Entrée crée une nouvelle ligne.',
    delete: 'Supprimer le message',
    deleteBy: (name) => `Supprimer le message de ${name}`,
    newMessages: 'Nouveaux messages',
    older: 'Chargement des messages plus anciens…',
    log: 'Messages du chat',
    unread: (count) =>
      plural('fr', count, {
        one: 'Chat, # nouveau message',
        other: 'Chat, # nouveaux messages',
      }),
    arrived: (name) => `Nouveau message de ${name} dans le chat`,
    offline:
      'Le chat fonctionnera à nouveau dès que la connexion sera rétablie.',
    failed: "Le message n'a pas pu être envoyé.",
    refusals: {
      chat_too_fast: 'Tu écris vite. Attends un instant, puis renvoie.',
      forbidden:
        'Seuls son auteur et le propriétaire du tableau peuvent supprimer un message.',
      invalid_chat: 'Un message contient de 1 à 1000 caractères.',
    },
  },
  live: {
    button: 'Envoyer une réaction',
    row: 'Réactions pour tout le monde sur le tableau',
    you: 'Toi',
    names: [
      'Pouce levé',
      'Cœur',
      'Applaudissements',
      'Rire',
      'Surpris',
      'Fête',
    ],
  },
  boardView: {
    showEverything: 'Tout afficher',
  },
  miroImport: {
    button: 'Importer depuis Miro',
    title: 'Importer un tableau depuis Miro',
    intro:
      'Colle le lien d’un tableau Miro. Boardcraft en fait un nouveau tableau à toi ; le tableau Miro reste tel quel.',
    link: 'Lien du tableau Miro',
    linkPlaceholder: 'https://miro.com/app/board/…',
    access: 'Accès à Miro',
    connect: 'Connecter Miro',
    connectHint:
      'Miro te demande d’autoriser Boardcraft à lire tes tableaux. L’accès ne sert qu’à cet import.',
    connected: 'Miro est connecté.',
    connectFailed:
      'La connexion à Miro n’a pas fonctionné. Réessaie ou utilise un jeton.',
    connectUnavailable:
      'La connexion à Miro n’est pas configurée sur cette instance. Utilise un jeton.',
    orToken: 'Utiliser plutôt un jeton Miro',
    token: 'Jeton d’accès Miro',
    tokenHint:
      'Dans Miro, ouvre les paramètres de ton profil, puis « Your apps ». Crée une application avec l’autorisation boards:read, installe-la dans ton équipe et copie son jeton d’accès. Il ne sert qu’à cet import et n’est pas enregistré.',
    start: 'Importer',
    reading: (done, total) =>
      total > 0
        ? `Lecture du tableau… ${done} sur ${total} éléments`
        : 'Lecture du tableau…',
    pictures: (done, total) => `Copie des images… ${done} sur ${total}`,
    saving: 'Création du tableau…',
    background:
      'Tu peux fermer cette fenêtre. Le nouveau tableau apparaîtra dans ta vue d’ensemble quand il sera prêt.',
    done: (name, count) =>
      plural('fr', count, {
        one: `« ${name} » a été importé avec # élément.`,
        other: `« ${name} » a été importé avec # éléments.`,
      }),
    skipped: 'Laissés de côté :',
    kinds: {
      document: 'documents',
      embed: 'contenus intégrés',
      image: 'images qui n’ont pas pu être copiées',
      connector: 'flèches sans leurs deux extrémités',
      preview: 'aperçus de liens',
      mindmap_node: 'sujets de carte mentale',
      doc_format: 'docs',
      data_table_format: 'tableaux de données',
      invalid: 'éléments qui ne respectaient pas les règles',
      other: 'autres éléments',
    },
    frames: 'Les cadres sont devenus des rectangles avec leur titre au-dessus.',
    open: 'Ouvrir le tableau',
    again: 'Importer un autre tableau',
    errors: {
      miro_link_invalid: 'Ce n’est pas le lien d’un tableau Miro.',
      miro_not_connected: 'Connecte d’abord Miro ou colle un jeton Miro.',
      miro_access_denied:
        'Miro n’a pas accepté l’accès. Vérifie le jeton ou connecte Miro à nouveau.',
      miro_board_not_found:
        'Miro n’a pas autorisé l’accès à ce tableau. Vérifie le lien et que tu peux ouvrir le tableau dans Miro.',
      miro_unavailable: 'Miro est injoignable. Réessaie plus tard.',
      miro_board_too_large:
        'Le tableau Miro contient plus de 5 000 éléments, plus qu’un tableau ici ne peut en contenir.',
      miro_import_running:
        'Un import depuis Miro est déjà en cours. Attends qu’il soit terminé.',
      miro_import_disabled:
        'L’import depuis Miro est désactivé sur cette instance.',
      miro_import_failed:
        'L’import n’a pas fonctionné. Rien n’a été créé. Réessaie.',
      images_unavailable: 'Cette instance n’a pas d’espace pour les images.',
    },
    admin: {
      title: 'Import depuis Miro',
      description:
        'Chacun peut transformer ses tableaux Miro en tableaux Boardcraft.',
      allow: 'Autoriser l’import depuis Miro',
      hint: 'On colle un jeton Miro, ou on connecte Miro en un clic quand une application Miro est configurée.',
      oauthOn: 'Une application Miro est configurée : on peut connecter Miro.',
      oauthOff:
        'Aucune application Miro n’est configurée. Définis BOARDCRAFT_MIRO_CLIENT_ID et BOARDCRAFT_MIRO_CLIENT_SECRET pour permettre de connecter Miro.',
    },
    log: (on) => (on ? 'Import Miro activé' : 'Import Miro désactivé'),
  },
  textFormat: {
    title: 'Mise en forme du texte',
    style: 'Style',
    bold: 'Gras',
    italic: 'Italique',
    underline: 'Souligné',
    strike: 'Barré',
    align: 'Alignement horizontal',
    left: 'Aligner à gauche',
    center: 'Centrer',
    right: 'Aligner à droite',
    valign: 'Alignement vertical',
    top: 'En haut',
    middle: 'Au milieu',
    bottom: 'En bas',
    font: 'Police',
    fonts: {
      sans: 'Sans empattement',
      serif: 'Avec empattement',
      mono: 'Chasse fixe',
      hand: 'Manuscrite',
    },
    size: 'Taille',
    sizes: {
      s: 'Petite',
      m: 'Moyenne',
      l: 'Grande',
      xl: 'Très grande',
    },
  },
  floatingPanel: {
    move: 'Déplacer le panneau',
    resize: 'Redimensionner le panneau',
    reset: 'Remettre au bord',
  },
}
