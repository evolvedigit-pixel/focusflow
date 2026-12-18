import type { Metadata } from "next"
import { LegalPage } from "@/components/legal-page"
import { EDITOR, LEGAL_UPDATED } from "@/lib/legal"

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } }

export default function MentionsLegales() {
  return (
    <LegalPage title="Mentions légales" updated={LEGAL_UPDATED}>
      <section>
        <h2>Éditeur du site</h2>
        <ul>
          <li>Nom : {EDITOR.name}</li>
          {EDITOR.status && <li>Statut : {EDITOR.status}</li>}
          <li>Contact : <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a></li>
          <li>Directeur de la publication : {EDITOR.director || EDITOR.name}</li>
        </ul>
      </section>
      <section>
        <h2>Hébergement</h2>
        <p>
          Site hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (vercel.com).
          Base de données hébergée par Supabase Inc., 970 Toa Payoh North #07-04, Singapour 318992 (supabase.com),
          dans un centre de données situé à Paris.
        </p>
      </section>
      <section>
        <h2>Propriété intellectuelle</h2>
        <p>
          Les contenus, les illustrations, le nom StudySeal et l&apos;interface du site sont protégés. Toute reproduction
          sans autorisation préalable est interdite. Les contenus que tu crées (tâches, journal, objectifs) restent les tiens.
        </p>
      </section>
      <section>
        <h2>Données personnelles</h2>
        <p>
          Pour savoir quelles données sont collectées et comment exercer tes droits, consulte la{" "}
          <a href="/confidentialite">politique de confidentialité</a>. Les règles d&apos;utilisation sont dans les{" "}
          <a href="/conditions">conditions d&apos;utilisation</a>.
        </p>
      </section>
    </LegalPage>
  )
}
