import type { Metadata } from "next"
import { LegalPage } from "@/components/legal-page"

export const metadata: Metadata = { title: "Mentions légales" }

// TODO : remplacer les champs [À COMPLÉTER] par tes informations réelles.
export default function MentionsLegales() {
  return (
    <LegalPage title="Mentions légales" updated="2 décembre 2026">
      <section>
        <h2>Éditeur du site</h2>
        <ul>
          <li>Nom : [À COMPLÉTER — ton nom ou celui de ta structure]</li>
          <li>Statut : [À COMPLÉTER — particulier, micro-entreprise…]</li>
          <li>Contact : [À COMPLÉTER — adresse e-mail de contact]</li>
          <li>Directeur de la publication : [À COMPLÉTER]</li>
        </ul>
      </section>
      <section>
        <h2>Hébergement</h2>
        <p>
          Site hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — vercel.com.
          Données des comptes hébergées par Supabase Inc. — supabase.com.
        </p>
      </section>
      <section>
        <h2>Propriété intellectuelle</h2>
        <p>
          Les contenus, le nom FocusFlow et l&apos;interface du site sont protégés. Toute reproduction sans autorisation
          préalable est interdite. Les contenus que tu crées (tâches, journal, objectifs) restent les tiens.
        </p>
      </section>
      <section>
        <h2>Données personnelles</h2>
        <p>
          Pour savoir quelles données sont collectées et comment exercer tes droits, consulte notre{" "}
          <a href="/confidentialite">politique de confidentialité</a>.
        </p>
      </section>
    </LegalPage>
  )
}
