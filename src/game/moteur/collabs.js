import { fmt } from "../format.js";
import { CONFIG } from "../donnees/config.js";
import { random } from "../hasard.js";

export function genererCollabs(s) {
  if (!s) return;
  s.collabs_offertes = [];
  if (random() > CONFIG.PROBA_COLLAB) return;
  const n = 1 + (random() < 0.4 ? 1 : 0);
  const pool = CONFIG.COLLABS.slice();
  for (let i = 0; i < n && pool.length; i++) {
    const idx = Math.floor(random() * pool.length);
    s.collabs_offertes.push(pool.splice(idx, 1)[0]);
  }
}

export function accepterCollab(s, id) {
  const c = s.collabs_offertes.find(x => x.id === id);
  if (!c) return { ok: false, raison: "introuvable" };
  if (s.tresorerie < c.cout) return { ok: false, raison: "Trésorerie insuffisante." };
  s.tresorerie -= c.cout;
  s.collabs_resultats = s.collabs_resultats || [];
  let message = "";
  if (c.mesure === "notoriete") {
    const gain = Math.round(c.gain_min + random() * (c.gain_max - c.gain_min));
    if (gain >= 0) s.notoriete += gain;
    else s.notoriete = Math.max(0, s.notoriete + gain); // flop = malus
    s.collabs_resultats.push({ nom: c.nom, cout: c.cout, resultat: `${gain >= 0 ? "+" : ""}${fmt(gain)} notoriété`, gain });
    message = `${c.nom} : ${gain >= 0 ? "+" : ""}${fmt(gain)} notoriété`;
  } else if (c.mesure === "demande") {
    s.mod_persistent = s.mod_persistent || {};
    const bonus = c.demande_min + random() * (c.demande_max - c.demande_min);
    s.mod_persistent["collab_" + c.id] = { duree: c.duree || 3, demande_bonus: bonus };
    s.collabs_resultats.push({ nom: c.nom, cout: c.cout, resultat: `Demande ×${bonus.toFixed(2)} pendant ${c.duree||3} trim.` });
    message = `${c.nom} activé`;
  } else if (c.mesure === "qualite") {
    s.qualite += c.qualite_bonus;
    s.collabs_resultats.push({ nom: c.nom, cout: c.cout, resultat: `+${c.qualite_bonus} qualité` });
    message = `+${c.qualite_bonus} qualité`;
  }
  s.collabs_offertes = s.collabs_offertes.filter(x => x.id !== id);
  return { ok: true, message };
}
