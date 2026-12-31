const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// filters: [grayscale, sepia, brightness]
const F = { 'Vintage Film': [0, .45, 1.03], 'Sepia': [0, .9, 1], 'Noir': [1, 0, .95], 'Faded': [.4, .15, 1.12] };
let current = 'Vintage Film';
function pick(name) {
  current = name; const [g, s, b] = F[name], css = `grayscale(${g}) sepia(${s}) brightness(${b})`;
  $('after').style.filter = css; $('video').style.filter = css; all('.strip .shot').forEach(i => i.style.filter = css);
  all('.seg button').forEach(x => x.classList.toggle('on', x.textContent === name));
}
all('.seg').forEach(box => Object.keys(F).forEach(n => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = n; b.onclick = () => pick(n); box.append(b) }));
pick(current);
$('cut').oninput = e => $('after').style.setProperty('--cut', e.target.value + '%');
all('[data-fx]').forEach(c => c.onchange = () => $(c.dataset.fx).hidden = !c.checked);
$('file').onchange = e => { const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f); all('.shot').forEach(i => i.src = u) };

const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add(e.target.id === 'strip' ? 'go' : 'in') }), { threshold: .2 });
all('.reveal,#strip').forEach(el => seen.observe(el));

let flashed = false;

function onScroll() {
    const y = window.scrollY;
    const h = window.innerHeight;
    const end = $('intro').offsetHeight - h;

    const p = Math.max(0, Math.min(1, y / Math.max(1, end)));

    if (!calm) {

        // Smooth camera zoom during the introduction
        $('frame').style.transform =
            `scale(${0.85 + p * 0.2}) rotate(${Math.sin(p * 6.28) * 2}deg)`;

        // Gentle floating Polaroids
        all('[data-speed]').forEach(el => {
            el.style.translate =
                `0 ${$('home').getBoundingClientRect().top * el.dataset.speed * 0.2}px`;
        });



/* 3D page-turn animation - corrected */
all('.page').forEach(section => {

    const rect = section.getBoundingClientRect();

    // Only animate sections entering the viewport
    const progress = Math.max(
        0,
        Math.min(1, 1 - rect.top / h)
    );

    // Page starts tilted and gradually becomes flat
    const angle = (1 - progress) * -25;

    section.firstElementChild.style.transform =
        `rotateY(${angle}deg)`;
});


        // Camera flash near the end of introduction
        if (p > 0.7 && !flashed) {
            flashed = true;

            $('flash').animate(
                [
                    { opacity: 0 },
                    { opacity: 0.95, offset: 0.15 },
                    { opacity: 0 }
                ],
                800
            );
        }
    }

    if (p < 0.2) flashed = false;

    // Show navigation after the intro
    $('nav').classList.toggle('show', y > end + h * 0.3);

    // Highlight the currently visible section
    let active = 'home';

    all('.page').forEach(section => {
        const rect = section.getBoundingClientRect();

        if (rect.top <= h * 0.45) {
            active = section.id;
        }
    });

    all('nav a').forEach(a => {
        a.classList.toggle('on', a.hash === '#' + active);
    });
}

addEventListener(
    'scroll',
    () => requestAnimationFrame(onScroll),
    { passive: true }
);

onScroll();
addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true }); onScroll();

// ease-in-out navigation

all('a[href^="#"]').forEach(a => {

    a.onclick = e => {
        const target = document.querySelector(a.hash);

        if (!target) return;

        e.preventDefault();

        const navHeight = $('nav').offsetHeight;
        const destination =
            target.getBoundingClientRect().top +
            window.scrollY -
            navHeight - 15;

        if (calm) {
            window.scrollTo(0, destination);
            return;
        }

        const start = window.scrollY;
        const distance = destination - start;
        const duration = 800;
        const startTime = performance.now();

        function animate(now) {
            const progress = Math.min(
                1,
                (now - startTime) / duration
            );

            const ease = progress < 0.5
                ? 4 * progress ** 3
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;

            window.scrollTo(
                0,
                start + distance * ease
            );

            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        }

        requestAnimationFrame(animate);
    };
});

const wait = ms => new Promise(r => setTimeout(r, ms));
let stream = null, busy = false;
function stop() { stream && stream.getTracks().forEach(t => t.stop()); stream = null }
new IntersectionObserver(([e]) => { if (!e.isIntersecting && !busy) stop() }).observe($('booth'));
$('snap').onclick = async () => {
  const v = $('video'), btn = $('snap'), count = $('count'), thumbs = all('.thumbs i');
  busy = true; btn.disabled = true;
  try {
    if (!stream) { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } }, audio: false }); v.srcObject = stream }
    await v.play(); await wait(800);
    thumbs.forEach(t => { t.style.backgroundImage = ''; t.classList.remove('got') });
    const shots = [];
    for (let n = 0; n < 3; n++) {
      $('msg').textContent = `Photo ${n + 1} of 3`;
      for (let k = 3; k; k--) { count.textContent = k; count.classList.remove('tick'); void count.offsetWidth; count.classList.add('tick'); await wait(900) }
      count.textContent = '';
      const c = document.createElement('canvas'); c.width = 720; c.height = 540; const x = c.getContext('2d');
      const w = v.videoWidth, h = v.videoHeight, cw = Math.min(w, h * 4 / 3), ch = cw * 3 / 4;
      x.translate(720, 0); x.scale(-1, 1); x.drawImage(v, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, 720, 540);
      const url = c.toDataURL('image/jpeg', .92); shots.push(url);
      thumbs[n].style.backgroundImage = `url(${url})`; thumbs[n].classList.add('got');
      if (!calm) $('flash').animate([{ opacity: 0 }, { opacity: .95, offset: .15 }, { opacity: 0 }], 500);
      await wait(1100);
    }
    all('.strip .shot').forEach((img, i) => img.src = shots[i]);
    $('before').src = $('after').src = shots[0];
    $('msg').textContent = 'Your strip is ready!'; btn.textContent = 'Retake'; stop();
    document.querySelector('a[href="#reveal"]').click();
    $('strip').classList.remove('go'); setTimeout(() => $('strip').classList.add('go'), 1000);
  } catch (e) {
    stop(); $('backup').hidden = false;
    $('msg').textContent = !isSecureContext ? 'Live camera needs https or localhost. You can use the button below on a phone.'
      : e.name === 'NotAllowedError' ? 'Camera access is blocked. Allow it in your browser settings, then try again.'
        : e.name === 'NotFoundError' ? 'No camera was found on this device.' : 'The live camera could not start. Try the button below.';
  }
  busy = false; btn.disabled = false;
};

// Backup: the phone's own camera, one photo per tap
let slot = 0;
$('native').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const url = URL.createObjectURL(f), t = all('.thumbs i')[slot];
  all('.strip .shot')[slot].src = url; t.style.backgroundImage = `url(${url})`; t.classList.add('got');
  if (slot === 0) $('before').src = $('after').src = url;
  slot = (slot + 1) % 3; e.target.value = '';
  $('msg').textContent = slot ? `Tap again for photo ${slot + 1} of 3` : 'Your strip is ready! Open the Strip tab.';
};

$('save').onclick = async () => {
  const imgs = all('.strip .shot'); await Promise.all(imgs.map(i => i.decode()));
  const c = document.createElement('canvas'); c.width = 600; c.height = 1390; const x = c.getContext('2d');
  x.fillStyle = '#faf5ea'; x.fillRect(0, 0, 600, 1390);
  const [g, s, b] = F[current];
  imgs.forEach((img, n) => {
    const w = img.naturalWidth, h = img.naturalHeight, cw = Math.min(w, h * 4 / 3), ch = cw * 3 / 4, top = 30 + n * 420;
    x.drawImage(img, (w - cw) / 2, (h - ch) / 2, cw, ch, 30, top, 540, 405);
    const d = x.getImageData(30, top, 540, 405), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      let r = a[i], gr = a[i + 1], bl = a[i + 2]; const l = .21 * r + .72 * gr + .07 * bl;
      r += (l - r) * g; gr += (l - gr) * g; bl += (l - bl) * g;
      const sr = .39 * r + .77 * gr + .19 * bl, sg = .35 * r + .69 * gr + .17 * bl, sb = .27 * r + .53 * gr + .13 * bl;
      a[i] = (r + (sr - r) * s) * b; a[i + 1] = (gr + (sg - gr) * s) * b; a[i + 2] = (bl + (sb - bl) * s) * b;
    }
    x.putImageData(d, 30, top);
  });
  const type = '22px "Special Elite","American Typewriter","Courier New",monospace';
  await document.fonts.load(type).catch(() => { });
  x.fillStyle = '#000'; x.textAlign = 'right'; x.font = type;
  x.fillText('Dylandra’s Booth', 582, 1376);
  $('strip').classList.add('dl'); setTimeout(() => $('strip').classList.remove('dl'), 1000);
  c.toBlob(async blob => {
    const file = new File([blob], 'dylandras-booth.png', { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return } catch (e) { if (e.name === 'AbortError') return }
    }
    const link = document.createElement('a'); link.download = file.name; link.href = URL.createObjectURL(blob); document.body.append(link); link.click(); link.remove();
  });
};


