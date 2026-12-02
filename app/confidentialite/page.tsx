import type { Metadata } from "next"
import { LegalPage } from "@/components/legal-page"

export const metadata: Metadata = { title: "Politique de confidentialité" }

// TODO : remplacer les champs [À COMPLÉTER] par tes informations réelles.
export default function Confidentialite() {
  return (
    <LegalPage title="Confidentialité" updated="2 décembre 2026">
      <section>
        <h2>Responsable du traitement</h2>
        <p>[À COMPLÉTER — ton nom], joignable à [À COMPLÉTER — adresse e-mail de contact].</p>
      </section>
      <section>
        <h2>Données collectées</h2>
        <ul>
          <li>Compte : adresse e-mail, nom ou pseudo, photo de profil (si tu te connectes avec Google).</li>
          <li>Utilisation : sessions de focus, tâches, planning, habitudes, objectifs, entrées de journal, XP et niveau.</li>
          <li>Mesure d&apos;audience : statistiques anonymes de visite via Vercel Analytics, sans cookie publicitaire.</li>
        </ul>
      </section>
      <section>
        <h2>Pourquoi</h2>
        <p>
          Ces données servent uniquement à faire fonctionner FocusFlow : sauvegarder ta progression, calculer tes
          statistiques et afficher le classement. Elles ne sont ni vendues ni utilisées pour de la publicité.
        </p>
      </section>
      <section>
        <h2>Qui peut les voir</h2>
        <p>
          Ton journal, tes tâches et tes habitudes ne sont visibles que par toi. Ton pseudo, ton niveau et ton XP
          apparaissent dans le classement visible par les autres utilisateurs.
        </p>
      </section>
      <section>
        <h2>Hébergement et durée de conservation</h2>
        <p>
          Les données sont hébergées par Supabase et Vercel. Elles sont conservées tant que ton compte existe et
          supprimées lorsque tu le supprimes.
        </p>
      </section>
      <section>
        <h2>Tes droits</h2>
        <p>
          Conformément au RGPD, tu peux accéder à tes données, les corriger, les exporter ou demander leur suppression
          en écrivant à [À COMPLÉTER — adresse e-mail de contact]. Tu peux aussi saisir la CNIL (cnil.fr).
        </p>
      </section>
    </LegalPage>
  )
}
