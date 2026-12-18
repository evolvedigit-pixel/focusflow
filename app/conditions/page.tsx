import type { Metadata } from "next"
import { LegalPage } from "@/components/legal-page"
import { EDITOR, LEGAL_UPDATED } from "@/lib/legal"

export const metadata: Metadata = { title: "Conditions d'utilisation", alternates: { canonical: "/conditions" } }

export default function Conditions() {
  return (
    <LegalPage title="Conditions d'utilisation" updated={LEGAL_UPDATED}>
      <section>
        <h2>Le service</h2>
        <p>
          Kanzen est une application gratuite pour organiser et suivre tes révisions : minuteur de focus, tâches,
          planning, habitudes, journal, classement, salles d&apos;étude et jardin. En créant un compte, tu acceptes
          ces conditions.
        </p>
      </section>
      <section>
        <h2>Ton compte</h2>
        <ul>
          <li>Tu es responsable de ton mot de passe et de ce qui se passe sur ton compte.</li>
          <li>Si tu as moins de 15 ans, demande l&apos;accord d&apos;un parent avant de t&apos;inscrire.</li>
          <li>Tu peux supprimer ton compte à tout moment dans Paramètres.</li>
        </ul>
      </section>
      <section>
        <h2>Les règles entre élèves</h2>
        <p>Ton pseudo, ta photo et le nom de tes salles d&apos;étude sont visibles par d&apos;autres élèves. Ils doivent rester respectueux :</p>
        <ul>
          <li>pas d&apos;insulte, de harcèlement, de contenu choquant ou discriminatoire ;</li>
          <li>pas d&apos;usurpation de l&apos;identité de quelqu&apos;un d&apos;autre ;</li>
          <li>pas de triche pour gonfler l&apos;XP, la série ou les pièces (scripts, faux comptes…).</li>
        </ul>
        <p>Un compte qui ne respecte pas ces règles peut être modifié, retiré du classement ou supprimé.</p>
      </section>
      <section>
        <h2>XP, pièces et jardin</h2>
        <p>
          L&apos;XP, les niveaux, les pièces et les éléments du jardin n&apos;ont aucune valeur en argent : ils ne
          s&apos;achètent pas, ne se vendent pas et ne s&apos;échangent pas. Leurs règles peuvent évoluer pour garder le
          jeu équilibré.
        </p>
      </section>
      <section>
        <h2>Disponibilité</h2>
        <p>
          On fait de notre mieux pour que Kanzen fonctionne sans interruption et sans perte de données, mais on ne
          peut pas le garantir à 100 %. Kanzen est un outil d&apos;aide : il ne remplace pas ton travail ni les
          consignes de tes professeurs.
        </p>
      </section>
      <section>
        <h2>Changements et contact</h2>
        <p>
          Ces conditions peuvent être mises à jour ; la date en haut de la page indique la dernière version. Pour
          toute question : <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>. Ces conditions sont soumises au droit français.
        </p>
      </section>
    </LegalPage>
  )
}
