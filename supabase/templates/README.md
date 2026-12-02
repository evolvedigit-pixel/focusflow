# E-mails Kanzen (Supabase Auth)

Modèles d'e-mails en français, aux couleurs de Kanzen. Supabase ne permet pas de les
installer depuis le code : il faut les coller dans le tableau de bord.

**Supabase → ton projet → Authentication → Emails → Templates**

| Modèle Supabase      | Fichier              | Objet à mettre                         |
|----------------------|----------------------|----------------------------------------|
| Confirm signup       | `confirmation.html`  | Confirme ton adresse · Kanzen          |
| Reset password       | `recovery.html`      | Ton nouveau mot de passe Kanzen        |
| Magic link           | `magic_link.html`    | Ton lien de connexion à Kanzen         |
| Change email address | `email_change.html`  | Confirme ta nouvelle adresse · Kanzen  |
| Invite user          | `invite.html`        | Tu es invité·e sur Kanzen              |

Pour chaque modèle : remplace l'objet (*Subject*), colle le contenu du fichier dans
*Message body*, puis **Save**.

Pense aussi à vérifier **Authentication → URL Configuration → Site URL** : elle doit
pointer vers ton vrai site (aujourd'hui `https://focusflow-omega-roan.vercel.app`,
plus tard ton nom de domaine), sinon les liens des e-mails mènent au mauvais endroit.
