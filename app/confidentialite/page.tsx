import type { Metadata } from "next"
import { LegalPage } from "@/components/legal-page"
import { EDITOR, LEGAL_UPDATED } from "@/lib/legal"

export const metadata: Metadata = { title: "Politique de confidentialité", alternates: { canonical: "/confidentialite" } }

export default function Confidentialite() {
  const mail = <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>
  return (
    <LegalPage title="Confidentialité" updated={LEGAL_UPDATED}>
      <section>
        <p>
          StudySeal sert à t&apos;aider à réviser. On ne collecte que ce qui est nécessaire pour ça, on ne vend rien
          et il n&apos;y a pas de publicité. Voici le détail, sans jargon.
        </p>
      </section>
      <section>
        <h2>Qui est responsable de tes données</h2>
        <p>{EDITOR.name}, joignable à {mail}.</p>
      </section>
      <section>
        <h2>Ce qu&apos;on enregistre</h2>
        <ul>
          <li><b>Ton compte</b> : adresse e-mail, pseudo, photo de profil (si tu te connectes avec Google). Ton mot de passe est chiffré : personne ne peut le lire, pas même nous.</li>
          <li><b>Tes révisions</b> : sessions de focus (durée, matière, heure), tâches, planning, habitudes, objectifs, journal et humeur, matières, dates d&apos;examen, XP, niveau et série de jours.</li>
          <li><b>Ton jardin</b> : les éléments achetés, leur place sur la carte et tes pièces.</li>
          <li><b>Pendant une session</b> : StudySeal note seulement si tu as quitté l&apos;onglet plus d&apos;une minute (oui ou non), pour calculer tes pièces. On ne sait pas ce que tu fais ailleurs.</li>
          <li><b>Tes réglages</b> : minuteur, jours de repos, heure de fin de journée, fuseau horaire, visibilité dans le classement.</li>
          <li><b>Les rappels</b>, seulement si tu les actives : l&apos;heure choisie et une adresse technique fournie par ton navigateur pour t&apos;envoyer la notification.</li>
          <li><b>Les salles d&apos;étude</b> : les salles que tu crées ou rejoins, et ta présence pendant que tu y es.</li>
        </ul>
      </section>
      <section>
        <h2>Pourquoi, et sur quelle base</h2>
        <p>
          Ces données servent uniquement à faire fonctionner StudySeal : sauvegarder ta progression, calculer tes
          statistiques, ton jardin et le classement. C&apos;est nécessaire pour te fournir le service que tu demandes
          en créant ton compte. Les rappels par notification reposent sur ton accord : tu peux les couper à tout
          moment dans Paramètres.
        </p>
      </section>
      <section>
        <h2>Qui peut voir quoi</h2>
        <ul>
          <li>Ton journal, tes tâches, tes habitudes, tes objectifs et ton e-mail ne sont visibles que par toi.</li>
          <li>Dans le classement : ton pseudo, ta photo, ton niveau, ton XP, ta série et tes heures de focus. Tu peux retirer ta photo ou te masquer complètement dans Paramètres.</li>
          <li>Les autres élèves peuvent visiter ton jardin, sauf si tu t&apos;es masqué du classement.</li>
          <li>Dans une salle d&apos;étude, les membres voient ton pseudo et ta session en cours.</li>
        </ul>
      </section>
      <section>
        <h2>Où sont tes données</h2>
        <p>
          La base de données est hébergée par Supabase, dans un centre de données à Paris. Le site est servi par
          Vercel, qui mesure aussi l&apos;audience de façon anonyme (nombre de visites, pages vues), sans cookie
          publicitaire. Vercel est une société américaine : ces transferts sont encadrés par les clauses
          contractuelles types de la Commission européenne.
        </p>
      </section>
      <section>
        <h2>Cookies et stockage</h2>
        <p>
          StudySeal utilise uniquement ce qui est nécessaire au fonctionnement : un cookie de connexion pour rester
          connecté, et le stockage de ton navigateur pour tes réglages et ton minuteur. Aucun cookie publicitaire ni
          de pistage : c&apos;est pour ça qu&apos;on ne te demande pas ton accord par une bannière.
        </p>
      </section>
      <section>
        <h2>Combien de temps</h2>
        <p>
          Tant que ton compte existe. Quand tu le supprimes (Paramètres → Zone de danger → Supprimer mon compte),
          ton compte et toutes tes données sont effacés immédiatement et définitivement.
        </p>
      </section>
      <section>
        <h2>Si tu as moins de 15 ans</h2>
        <p>Parles-en à un parent avant de créer ton compte, et montre-lui cette page.</p>
      </section>
      <section>
        <h2>Tes droits</h2>
        <p>
          Tu peux à tout moment accéder à tes données, les corriger, les récupérer, t&apos;opposer à leur utilisation
          ou les faire supprimer. Pour ça, écris à {mail}. Tu peux aussi saisir la CNIL (cnil.fr).
        </p>
      </section>
    </LegalPage>
  )
}
