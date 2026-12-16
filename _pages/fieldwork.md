---
seo_title: "Fieldwork Photos - Shimon Sakai (阪井士紋)"
description: "Fieldwork photos by Shimon Sakai (阪井士紋), Ph.D. student at Ritsumeikan University: research visits to Mongolia, Australia, Okinawa, Vienna, Prague and more."
layout: single
title: "From the Field"
permalink: /fieldwork/
author_profile: true
---

{% include base_path %}

Photos from places I have visited for fieldwork and research. Click a photo to enlarge it.

<style>
.fw-group { margin-bottom: 1.2em; }
.fw-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 6px; }
.fw-n1 { grid-template-columns: minmax(0, 560px); }
.fw-n2 { grid-template-columns: repeat(2, 1fr); }
.fw-grid a { display: block; aspect-ratio: 3 / 2; overflow: hidden; background: #eee; }
.fw-grid img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .2s; }
.fw-grid a:hover img { transform: scale(1.04); }
.fw-cap { font-size: 0.85em; font-style: italic; margin: 0.4em 0 0; }
#fw-lb { display: none; position: fixed; inset: 0; z-index: 9999; background: rgba(0,0,0,.92); color: #fff; flex-direction: column; align-items: center; justify-content: center; }
#fw-lb.open { display: flex; }
#fw-lb img { max-width: 94vw; max-height: 82vh; object-fit: contain; }
#fw-lb .fw-lbcap { margin-top: .8em; max-width: 90vw; text-align: center; font-size: .95em; }
#fw-lb button { position: absolute; background: none; border: 0; color: #fff; font-size: 2.4rem; cursor: pointer; padding: .2em .4em; line-height: 1; }
#fw-lb .fw-x { top: 8px; right: 12px; }
#fw-lb .fw-prev { left: 8px; top: 50%; }
#fw-lb .fw-next { right: 8px; top: 50%; }
</style>

{% for section in site.data.fieldwork %}
## {{ section.place }}

{% for group in section.groups %}
<div class="fw-group">
  <div class="fw-grid fw-n{{ group.photos.size }}">
  {% for p in group.photos %}
    <a href="{{ base_path }}/images/fieldwork/{{ p.file }}" data-caption="{{ section.place }}: {{ group.caption | escape }}"><img src="{{ base_path }}/images/fieldwork/{{ p.file }}" alt="{{ p.alt | escape }}" loading="lazy"></a>
  {% endfor %}
  </div>
  <p class="fw-cap">{{ group.caption }}</p>
</div>
{% endfor %}
{% endfor %}

<div id="fw-lb" role="dialog" aria-modal="true" aria-label="Photo viewer">
  <button class="fw-x" aria-label="Close">&times;</button>
  <button class="fw-prev" aria-label="Previous">&#8249;</button>
  <img alt="">
  <div class="fw-lbcap"></div>
  <button class="fw-next" aria-label="Next">&#8250;</button>
</div>

<script>
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.fw-grid a'));
  var lb = document.getElementById('fw-lb'), img = lb.querySelector('img'), cap = lb.querySelector('.fw-lbcap'), cur = 0;
  function show(i) {
    cur = (i + links.length) % links.length;
    img.src = links[cur].href;
    img.alt = links[cur].querySelector('img').alt;
    cap.textContent = links[cur].getAttribute('data-caption') + '  (' + (cur + 1) + ' / ' + links.length + ')';
  }
  function close() { lb.classList.remove('open'); img.src = ''; }
  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) { e.preventDefault(); show(i); lb.classList.add('open'); });
  });
  lb.querySelector('.fw-x').onclick = close;
  lb.querySelector('.fw-prev').onclick = function (e) { e.stopPropagation(); show(cur - 1); };
  lb.querySelector('.fw-next').onclick = function (e) { e.stopPropagation(); show(cur + 1); };
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(cur - 1);
    else if (e.key === 'ArrowRight') show(cur + 1);
  });
})();
</script>
