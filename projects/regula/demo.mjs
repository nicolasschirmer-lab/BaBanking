import {fixture} from './fixtures.mjs';
const {r,evaluate}=fixture();
console.log(JSON.stringify({avertissement:'Démonstration fictive — aucune décision réglementaire réelle.',resultat:evaluate(),impact:r.impact('E1')},null,2));
