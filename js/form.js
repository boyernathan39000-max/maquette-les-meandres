/* Formulaire de questions de la maquette du Gîte Les Méandres.
   Vérifie les champs (nom, prénom, adresse e-mail, question) sans jamais ouvrir
   de logiciel de messagerie. Sur la maquette, rien ne part : un message le dit.
   Sur le site définitif, l'envoi se branchera sur le service de formulaire choisi. */
(function () {
  'use strict';
  var form = document.getElementById('form-contact');
  if (!form) return;
  var zone = document.getElementById('form-message');
  var champs = Array.prototype.slice.call(form.querySelectorAll('input, textarea')).filter(function (c) { return c.name !== '_appat'; });
  var NOMS = { 'f-nom': 'votre nom', 'f-prenom': 'votre prénom', 'f-email': 'votre adresse e-mail', 'f-message': 'votre question' };

  function erreur(c, t) {
    var e = document.getElementById(c.id + '-erreur');
    if (e) e.textContent = t;
    if (t) c.setAttribute('aria-invalid', 'true'); else c.removeAttribute('aria-invalid');
  }
  function valider(c) {
    var v = (c.value || '').trim();
    if (c.required && !v) { erreur(c, 'Merci d’indiquer ' + (NOMS[c.id] || 'ce champ') + '.'); return false; }
    if (c.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { erreur(c, 'Cette adresse e-mail ne semble pas valide.'); return false; }
    erreur(c, ''); return true;
  }
  champs.forEach(function (c) {
    c.addEventListener('blur', function () { valider(c); });
    c.addEventListener('input', function () { if (c.getAttribute('aria-invalid') === 'true') valider(c); });
  });
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var appat = form.querySelector('[name="_appat"]');
    if (appat && appat.value) return;
    var ok = champs.map(valider).every(Boolean);
    if (!ok) { zone.textContent = 'Le formulaire est incomplet : corrigez les champs signalés.'; return; }
    zone.textContent = 'Merci. Sur cette maquette, votre question n’est pas envoyée : sur le site définitif, elle arrivera directement au gîte.';
    form.reset();
  });
})();
