# Moteur financier commun v1 — contrats et limites

ARCH-REF-002, 31/12/2026. Le moteur pur `src/core/finance-engine.js` est indépendant du DOM et des données persistantes. L'entrée historique `finance.js` réexporte le même code. L'écran actif BA `app.js → finance-ui.js → finance.js` et la boîte à outils historique `toolbox.js → finance.js` utilisent ce socle. Aucun module de calcul ne dépend de Maestro, Regula ni d'un navigateur. Pas de service distant, de données personnelles, de transaction financière ou de certification réglementaire.

## API proposée aux projets futurs
- `payment(capital,rate,months)`, `taeg({capital,rate,months,fees,insurance})`, `amortize({capital,rate,months,defer,insurance})` : contrats publics historiques conservés. Capital et frais en unités monétaires, taux nominaux annuels en pourcentage, échéances mensuelles. Simulation de flux constants, déblocage unique net des frais et assurance fixe ; différé partiel pour amortissement seulement. Aucun calcul de conformité réglementaire.
- `simulateCredit` : compose la cotation indicative et l'échéancier du même moteur. Solde final nul ; frais initiaux inclus dans le coût de la cotation, pas répartis dans les lignes. Les lignes sont calculées sans arrondi intermédiaire et l'affichage/CSV arrondit à deux décimales. Le moteur n'est pas un grand livre comptable.
- `simpleAnnualInterest({principal,annualRate,days,dayBasis})` : choix obligatoire de la base 360 ou 365 ; intérêt simple.
- `factoring({receivables,advance,reserve,revenue,average,rate,days})` : modèle d'encours préexistant, avance/réserve sur encours déclaré, intérêt sur avance, base 365, DSO moyen, financement net borné à zéro. Chiffre d'affaires nul : DSO non calculable (null).
- `simulateInvoiceFinancing({invoiceAmount,advance,commission,rate,days,dayBasis})` : modèle de facture de BA, commission sur facture, intérêt sur avance brute, net après frais non borné (peut être négatif). L'écran BA conserve la base 360. Le choix de base n'implique pas que cette convention soit applicable à un contrat particulier.
- Le moteur refuse les valeurs non finies, les résultats hors plage, durée totale de crédit >1200 mois, taux non encadrable ou quotité invalide. Les règles de frais/assurance autorisés et les autres règles de conformité sont hors de ce périmètre.

## Exemple d'import côté projet
```js
import { simulateCredit, simulateInvoiceFinancing } from './finance.js';
const credit = simulateCredit({capital:200000,rate:3.5,months:240,fees:1000,insurance:30});
const facture = simulateInvoiceFinancing({invoiceAmount:10000,advance:90,commission:1,rate:5,days:60,dayBasis:360});
```
Les résultats restent des simulations indicatives. Credit Expert et Factor Optimizer sont des consommateurs cibles, non des intégrations déployées. Bank Fees Control / Cash Control pourraient réutiliser des calculs simples, sans assimilation de leurs règles métier. Regula devra fournir ultérieurement un référentiel validé, séparable des formules. Ne pas mutualiser aveuglément le calcul Frottement : il utilise des centimes entiers et un autre modèle de liquidation.

## Stratégie de publication
L'entrée historique reste stable; les deux interfaces importent effectivement le même moteur. L'application active conserve ses champs et les colonnes du CSV. Le service worker de recette précache les trois nouveaux chemins/imports; contrat vérifié par mock Node, pas de qualification navigateur ou production. Rapport de recette : `docs/qa/architecte-refactor-02-finance.md`.
