# E-mails StudySeal (Supabase Auth)

Modèles d'e-mails en français, aux couleurs de StudySeal. Supabase ne permet pas de les
installer depuis le code : il faut les coller dans le tableau de bord.

**Supabase → ton projet → Authentication → Emails → Templates**

| Modèle Supabase      | Fichier              | Objet à mettre                         |
|----------------------|----------------------|----------------------------------------|
| Confirm signup       | `confirmation.html`  | Confirme ton adresse · StudySeal          |
| Reset password       | `recovery.html`      | Ton nouveau mot de passe StudySeal        |
| Magic link           | `magic_link.html`    | Ton lien de connexion à StudySeal         |
| Change email address | `email_change.html`  | Confirme ta nouvelle adresse · StudySeal  |
| Invite user          | `invite.html`        | Tu es invité·e sur StudySeal              |

Pour chaque modèle : remplace l'objet (*Subject*), colle le contenu du fichier dans
*Message body*, puis **Save**.

Pense aussi à vérifier **Authentication → URL Configuration → Site URL** : elle doit
pointer vers ton vrai site (aujourd'hui `https://focusflow-omega-roan.vercel.app`,
plus tard ton nom de domaine), sinon les liens des e-mails mènent au mauvais endroit.
