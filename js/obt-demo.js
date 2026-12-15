/* Données de démonstration du panneau de réservation OBT pour le Gîte Les Méandres.
 * Le panneau est le vrai script (obt-gestion.com/blocks/obt-booking.js), jamais modifié. Ce fichier répond à sa place
 * dans le navigateur, pour une adresse factice : rien n'est lu ni écrit dans l'application, la demande ne part nulle part.
 * Tarifs publics relevés le 15/12/2026 (office de tourisme), à confirmer avec le gîte. Les séjours déjà pris sont inventés. */
(function () {
  "use strict";
  var DEMO_API = "https://demo-les-meandres.obt.invalid", DEMO_ENVOI = DEMO_API + "/envoi", JOUR = 86400000;
  // parPersonne : prix par personne et par nuit, en centimes
  var LOGEMENTS = [
    { id: "partagee", name: "Chambres partagées", kind: "gite", capacity: 28, parPersonne: 3300, image: "images/chambre-lits.jpg",
      note: "De 2 à 8 personnes par chambre, murs en bois." },
    { id: "chambre-2", name: "Chambre pour 2", kind: "chambre", capacity: 2, parPersonne: 4500, image: "images/chambre-double.jpg",
      note: "Sur demande, supplément compris." },
  ];
  var OPTIONS = [
    { id: "diner", name: "Dîner", priceCents: 2400, unit: "personne_nuit" },
    { id: "petit-dejeuner", name: "Petit-déjeuner", priceCents: 1100, unit: "personne_nuit" },
  ].map(function (o) {
    return { id: o.id, name: o.name, priceCents: o.priceCents, unit: o.unit, logementIds: [], appliesTo: "all", minGuests: null, minNights: null,
      included: false, mandatory: false, maxGuests: null, maxNights: null, periodStart: null, periodEnd: null, includedGuests: null, adultsOnly: false };
  });
  var CONDITIONS = [
    { id: "horaires", title: "Arrivée et départ", body: "Arrivée jusqu’à 21 h 30, départ avant 9 h 30. Le dîner est servi à 19 h 30." },
    { id: "enfants", title: "Enfants", body: "Gratuit pour les moins de 2 ans." },
    { id: "taxe", title: "Taxe de séjour", body: "La taxe de séjour s’ajoute au prix." },
    { id: "demo", title: "Démonstration", body: "Les disponibilités de cette maquette sont des exemples." },
  ];
  var QUESTIONS = [
    { id: "arrivee", label: "À quelle heure pensez-vous arriver ?" },
    { id: "tmb", label: "Faites-vous le Tour du Mont-Blanc ?" },
  ];

  var iso = function (d) { return d.toISOString().slice(0, 10); };
  var date = function (s) { return new Date(s + "T00:00:00Z"); };
  var m = new Date(), auj = new Date(Date.UTC(m.getFullYear(), m.getMonth(), m.getDate()));
  var plus = function (n) { return iso(new Date(auj.getTime() + n * JOUR)); };
  var pris = function (l) { return l.map(function (p) { return { start: plus(p[0]), end: plus(p[1]) }; }); };
  var PRIS = { "partagee": pris([[12, 14], [33, 35]]), "chambre-2": pris([[4, 7], [12, 16], [26, 29], [47, 52]]) };
  var nuits = function (a, b) { return Math.round((date(b) - date(a)) / JOUR); };
  var libre = function (l, a, b) { return !PRIS[l.id].some(function (r) { return a < r.end && r.start < b; }); };
  var fiche = function (l) { return { id: l.id, name: l.name, kind: l.kind, capacity: l.capacity, note: l.note, image: new URL(l.image, location.href).href, minNights: 1 }; };

  function planning() {
    return { hidden: false, today: iso(auj), privacyUrl: null, questions: QUESTIONS, conditions: CONDITIONS, options: OPTIONS,
      logements: LOGEMENTS.map(function (l) { var f = fiche(l); f.minStays = []; f.contains = []; f.occupied = PRIS[l.id]; return f; }) };
  }
  function disponibilites(p) {
    var a = p.get("start"), b = p.get("end"), g = +p.get("guests") || 1, n = nuits(a, b);
    return { hidden: false, nights: n, guests: g, logements: LOGEMENTS.map(function (l) {
      var f = fiche(l), ok = libre(l, a, b) && n >= 1;
      f.fits = g <= l.capacity; f.available = ok;
      f.reason = !ok ? "occupe" : g > l.capacity ? "places" : null;
      f.accommodationCents = ok ? l.parPersonne * Math.min(g, l.capacity) * n : null;
      return f;
    }) };
  }
  function devis(p) {
    var ids = (p.get("logement") || "").split(","), a = p.get("start"), b = p.get("end");
    var g = +p.get("guests") || 1, enfants = +p.get("children") || 0, n = nuits(a, b), reste = g;
    var choisis = LOGEMENTS.filter(function (l) { return ids.indexOf(l.id) >= 0; }).sort(function (x, y) { return x.capacity - y.capacity; });
    var places = choisis.reduce(function (s, l) { return s + l.capacity; }, 0);
    var lignes = choisis.map(function (l) {
      var ici = Math.min(reste, l.capacity); reste -= ici;
      return { id: l.id, name: l.name, accommodationCents: l.parPersonne * ici * n };
    });
    var hebergement = lignes.reduce(function (s, l) { return s + l.accommodationCents; }, 0);
    var parNuit = [];
    for (var i = 0; i < n; i++) parNuit.push({ date: iso(new Date(date(a).getTime() + i * JOUR)), priceCents: hebergement / n });
    var voulues = (p.get("options") || "").split(",").map(function (t) { return t.split(":")[0]; });
    var extras = OPTIONS.filter(function (o) { return voulues.indexOf(o.id) >= 0; }).map(function (o) {
      return { id: o.id, name: o.name, unit: o.unit, quantity: g * n, unitPriceCents: o.priceCents, totalCents: o.priceCents * g * n };
    });
    return { hidden: false, available: choisis.length > 0 && g <= places && choisis.every(function (l) { return libre(l, a, b); }),
      nights: n, guests: g, children: enfants, minNights: 1, capacity: places, nightly: parNuit, lines: lignes, accommodationCents: hebergement,
      extras: extras, totalCents: hebergement + extras.reduce(function (s, e) { return s + e.totalCents; }, 0) };
  }
  var repondre = function (corps) {
    return Promise.resolve(new Response(JSON.stringify(corps), { status: 200, headers: { "Content-Type": "application/json" } }));
  };
  var vraiFetch = window.fetch.bind(window);
  window.fetch = function (entree, init) {
    var url = typeof entree === "string" ? entree : entree && entree.url;
    if (!url || url.indexOf(DEMO_API) !== 0) return vraiFetch(entree, init);
    var u = new URL(url);
    if (url.indexOf(DEMO_ENVOI) === 0 || /\/requests$/.test(u.pathname)) return repondre({ success: true, demo: true });
    if (/\/planning$/.test(u.pathname)) return repondre(planning());
    if (/\/availability$/.test(u.pathname)) return repondre(disponibilites(u.searchParams));
    if (/\/quote$/.test(u.pathname)) return repondre(devis(u.searchParams));
    return Promise.resolve(new Response("{}", { status: 404 }));
  };
})();
