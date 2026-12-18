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
          StudySeal est une application pour organiser et suivre tes révisions : plan de révision calculé chaque jour,
          carte de ta mémoire, minuteur de focus, tâches, planning, habitudes, journal, classement, salles d&apos;étude
          et jardin. En créant un compte, tu acceptes ces conditions.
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
      <section id="prix">
        <h2>Prix, paiement et rétractation</h2>
        <ul>
          <li>Tu peux utiliser StudySeal gratuitement pendant 7 jours après ton inscription, sans donner de carte bancaire.</li>
          <li>
            Ensuite, l&apos;accès complet coûte 5 € TTC, payés une seule fois. Ce n&apos;est pas un abonnement : rien ne
            sera prélevé à nouveau. L&apos;accès dure aussi longtemps que StudySeal est en service, mises à jour comprises.
          </li>
          <li>Le paiement est traité par Stripe. StudySeal ne voit ni ne conserve tes données de carte.</li>
          <li>Sans paiement, ton compte et tes données ne sont pas effacés : tu gardes l&apos;accès à ton profil et à tes paramètres.</li>
          <li>
            StudySeal est un contenu numérique fourni tout de suite après le paiement. Avant de payer, tu demandes
            expressément cet accès immédiat et tu reconnais perdre ton droit de rétractation de 14 jours
            (article L221-28 du Code de la consommation).
          </li>
          <li>Un souci avec ton paiement ? Écris-nous à <a href={`mailto:${EDITOR.email}`}>{EDITOR.email}</a>.</li>
        </ul>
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
          On fait de notre mieux pour que StudySeal fonctionne sans interruption et sans perte de données, mais on ne
          peut pas le garantir à 100 %. StudySeal est un outil d&apos;aide : il ne remplace pas ton travail ni les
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
