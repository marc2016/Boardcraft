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
      invalid_language: 'Cette langue n’est pas proposée.',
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
    },
    toolbar: {
      title: 'Barre d’outils',
      description:
        'Les outils affichés dans la barre d’outils d’un tableau, et dans quel ordre. Les autres restent dans le menu « Plus d’outils » et gardent leurs touches. Enregistré avec ton compte.',
    },
    assistants: {
      title: 'Assistants',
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
}
