/* BolWijzer: aanmeldblok voor de gratis Productcheck (Brevo, dubbele bevestiging).
   Plaats <div data-bw-signup></div> (groot) of <div data-bw-signup="compact"></div>. */
(function () {
  var T0 = Date.now();
  var FORMS = {
    nee: 'https://a5130788.sibforms.com/serve/MUIFAEmH1f6j4dkxN-vTR5295i6tcvfgV0aPTmalWZ5llZIcwP7Gtkr9RVeZgvEapM0_tSp5Skr15vDuRKqJVh5-iHomZz_D7UCg8zrxl2mbrozhtnC6oNAv00V3BM7PmjulBoSNa5-MaUrsUuv04QZSkUQJwMAWrWHH8UcHXfls_IG86ycI2QUKSoiHtCHUhd3f2hcJ7S_rx2n4cA==',
    ja: 'https://a5130788.sibforms.com/serve/MUIFAF-T5HeRnAnerBiCQvcGEoBMahxkY1scAn2c7oerGjQunL6gBE_3MQ3NITrd4tOzbVFkGzJwZeWLUSBWxqOuqIeh-oEG-92fC_V1_RlfZHDokWwnD5Qj-FKguVA2gqSV25_i1vhtcA0SQN5q8CGklz4QjsN8_7g64_hI31xXhQndDwK3Fmc4NBeSpP3ZLD2rZvONzFTcs5DgmQ=='
  };
  var n = 0;

  function done() { try { return localStorage.getItem('bw_signed_up') === '1'; } catch (e) { return false; } }

  function render(el) {
    var compact = el.getAttribute('data-bw-signup') === 'compact';
    var id = 'bws' + (++n);
    if (done()) {
      el.innerHTML = compact ? '' : '<div class="bws-thanks"><strong>Je bent aangemeld.</strong> De Productcheck staat in je inbox. Niets ontvangen? Kijk even in je spam of reclamemap.</div>';
      if (compact) el.style.display = 'none';
      return;
    }
    el.classList.add('bws', compact ? 'bws-compact' : 'bws-full');
    el.innerHTML =
      '<div class="bws-badge">Gratis download</div>' +
      '<h2 class="bws-title">' + (compact ? 'Reken al je producten in één keer door' : (el.closest('#productcheck') ? 'Stuur mij de Productcheck' : 'Gratis: de Productcheck-spreadsheet')) + '</h2>' +
      (el.closest('#productcheck') ? '<p class="bws-sub">Je ontvangt hem direct na het bevestigen van je e-mailadres. Gratis, geen account nodig.</p>' : '<p class="bws-sub">Zie per product je winst, je minimumprijs en hoeveel je hooguit mag inkopen, <strong>voordat</strong> je voorraad koopt. Werkt in Excel en Google Sheets.</p>') +
      (compact || el.closest('#productcheck') ? '' : '<ul class="bws-list"><li>Winst en marge per product na btw, commissie, verzending en retouren</li><li>Minimumprijs en maximale inkoopprijs voor jouw doelmarge</li><li>Advertentieruimte en voorraadcheck</li></ul>') +
      '<form class="bws-form" novalidate>' +
        '<fieldset class="bws-q"><legend>Verkoop je al op bol?</legend>' +
          '<label><input type="radio" name="' + id + '-v" value="ja"> Ja, ik verkoop al</label>' +
          '<label><input type="radio" name="' + id + '-v" value="nee"> Nee, ik wil starten</label>' +
        '</fieldset>' +
        '<div class="bws-row"><input type="email" name="email" required autocomplete="email" placeholder="jouw@email.nl" aria-label="E-mailadres">' +
        '<button type="submit">Stuur mij de Productcheck</button></div>' +
        '<input type="text" name="email_address_check" value="" tabindex="-1" autocomplete="off" class="bws-hp" aria-hidden="true">' +
        '<p class="bws-msg" role="status" aria-live="polite"></p>' +
        '<p class="bws-note">Starters krijgen er een gratis e-mailcursus van 5 dagen bij, verkopers de Bol-update bij wijzigingen. Afmelden kan altijd. Lees onze <a href="/privacy">privacyverklaring</a>.</p>' +
      '</form>';
    var form = el.querySelector('form');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = form.querySelector('.bws-msg');
      var email = form.email.value.trim();
      var v = form.querySelector('input[type=radio]:checked');
      msg.className = 'bws-msg';
      if (!v) { msg.textContent = 'Kies eerst of je al verkoopt op bol.'; msg.classList.add('err'); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = 'Vul een geldig e-mailadres in.'; msg.classList.add('err'); return; }
      /* Botfilter: binnen 3 seconden na laden verstuurd = bot. Lijkt gelukt, maar er gaat niets naar Brevo. */
      if (Date.now() - T0 < 3000) { form.innerHTML = '<div class="bws-ok"><strong>Bijna klaar! Check je inbox.</strong></div>'; return; }
      var btn = form.querySelector('button'); btn.disabled = true; btn.textContent = 'Even geduld...';
      var fd = new FormData();
      fd.append('EMAIL', email);
      fd.append('VERKOOPT_AL', v.value);
      fd.append('email_address_check', form.email_address_check.value);
      var el = Date.now() - T0;
      fd.append('el', String(el));
      fd.append('jse', 'ok-' + (el % 9973));
      function verwerk(j) {
        if (j && j.success) {
          try { localStorage.setItem('bw_signed_up', '1'); } catch (e) {}
          form.innerHTML = '<div class="bws-ok"><strong>Bijna klaar! Check je inbox.</strong><br>We hebben je een bevestigingsmail gestuurd. Klik op de knop in die mail, dan krijg je de Productcheck direct toegestuurd. Niets ontvangen? Kijk in je spam of reclamemap.</div>';
        } else {
          msg.textContent = (j && j.message) ? j.message : ((j && j.errors && j.errors.EMAIL) ? 'Dit e-mailadres lijkt niet te kloppen. Controleer het even.' : 'Aanmelden lukte niet. Probeer het later nog eens.');
          msg.classList.add('err'); btn.disabled = false; btn.textContent = 'Stuur mij de Productcheck';
        }
      }
      /* Reserve: het Brevo-formulier, als onze eigen aanmeldfunctie (nog) niet beschikbaar is */
      function viaBrevo() {
        var bf = new FormData();
        bf.append('EMAIL', email);
        bf.append('VERKOOPT_AL', v.value);
        bf.append('email_address_check', form.email_address_check.value);
        bf.append('locale', 'nl');
        return fetch(FORMS[v.value] + '?isAjax=1', { method: 'POST', body: bf })
          .then(function (r) { return r.json().catch(function () { return { success: r.ok }; }); });
      }
      fetch('/api/productcheck', { method: 'POST', body: fd })
        .then(function (r) {
          if (r.status === 503 || r.status === 404 || r.status === 405) return viaBrevo();
          return r.json().catch(function () { return { success: false }; });
        })
        .then(verwerk)
        .catch(function () {
          msg.textContent = 'Aanmelden lukte niet. Controleer je verbinding en probeer het opnieuw.';
          msg.classList.add('err'); btn.disabled = false; btn.textContent = 'Stuur mij de Productcheck';
        });
    });
  }

  function init() { [].forEach.call(document.querySelectorAll('[data-bw-signup]'), render); }

  // Knoppen met data-pick="ja|nee": scroll naar het eerste formulier en kies het antwoord alvast
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-pick]');
    if (!b) return;
    var box = document.querySelector('#productcheck [data-bw-signup]') || document.querySelector('[data-bw-signup]');
    if (!box) return;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    var r = box.querySelector('input[type=radio][value="' + b.getAttribute('data-pick') + '"]');
    if (r) r.checked = true;
    var e = box.querySelector('input[type=email]');
    if (e) setTimeout(function () { try { e.focus({ preventScroll: true }); } catch (x) { e.focus(); } }, 500);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Inhoudsopgave: markeer het kopje waar je nu leest */
(function () {
  function init() {
    var toc = document.querySelector('.page-aside .aside-card');
    if (!toc || !('IntersectionObserver' in window)) return;
    var links = [].slice.call(toc.querySelectorAll('a.aside-link[href^="#"]'));
    var items = links.map(function (a) { return { a: a, el: document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))) }; }).filter(function (x) { return x.el; });
    if (!items.length) return;
    function update() {
      var y = 140, cur = items[0];
      items.forEach(function (x) { if (x.el.getBoundingClientRect().top <= y) cur = x; });
      items.forEach(function (x) { x.a.classList.toggle('active', x === cur); });
    }
    var t; window.addEventListener('scroll', function () { if (t) return; t = requestAnimationFrame(function () { t = null; update(); }); }, { passive: true });
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
