(() => {
  const gallery = document.querySelector('#galerie');
  const source = gallery.dataset.albumsUrl;
  const status = gallery.querySelector('#galerie-status');
  const path = gallery.querySelector('#album-pfad');
  const albums = gallery.querySelector('.alben');
  const photos = gallery.querySelector('.fotos');
  const viewer = gallery.querySelector('dialog');
  const image = viewer.querySelector('img');
  const [close, previous, next] = viewer.querySelectorAll('button');
  let current = 0;
  let pictures = [];

  const sample = (file, title) => ({ url: 'assets/' + file, title });
  const examples = [
    { name: 'Regatten', photos: [
      sample('catfestival-2022.webp', 'Katamarane beim Cat Festival 2022'),
      sample('regatta.webp', 'Am Start der Regatta')
    ], children: [
      { name: 'Cat Festival 2024', children: [], photos: [
        sample('catfestival-2024.webp', 'Cat Festival 2024')
      ] }
    ] },
    { name: 'Segeln vor Sylt', children: [], photos: [
      sample('mitmachen-schnuppern.jpg', 'Segelgruppe am Strand'),
      sample('mitmachen-segelkurs.jpg', 'Katamarane auf dem Wasser')
    ] },
    { name: 'Am Hörnumer Strand', children: [], photos: [
      sample('jugend.webp', 'Katamarane vor den Dünen'),
      sample('vereinsleben.webp', 'Die Segelgemeinschaft vor dem Vereinsheim')
    ] }
  ];

  // Only consume a server-filtered public export. Never query the members' API.
  function publicAlbums(items, base) {
    return items.filter(album => album?.website_public === true && typeof album.name === 'string' && album.name.trim())
      .map(album => {
        const children = publicAlbums(album.children ?? [], base);
        const photos = [];
        for (const photo of album.photos ?? []) {
          if (photo?.website_public !== true || typeof photo.web_url !== 'string' || !photo.web_url.trim()) continue;
          const url = new URL(photo.web_url, base);
          if (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.origin === location.origin)) continue;
          photos.push({ url: url.href, title: photo.title || album.name });
        }
        const cover = album.cover_url && new URL(album.cover_url, base).href;
        return { name: album.name, children, photos, cover: photos.find(photo => photo.url === cover) };
      }).filter(album => album.photos.length || album.children.length);
  }

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function thumbnail(photo) {
    const img = element('img');
    img.loading = 'lazy';
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => { img.alt = 'Foto nicht verfügbar'; };
    img.src = photo.url;
    return img;
  }

  function coverOf(album) {
    return album.cover || album.photos[0] || coverOf(album.children[0]);
  }

  function render(album, parents = []) {
    path.replaceChildren();
    albums.replaceChildren();
    photos.replaceChildren();
    pictures = album.photos;
    if (parents.length) {
      const parent = parents.at(-1);
      const back = element('button', '← ' + (parent.name || 'Alle Alben'));
      back.onclick = () => {
        render(parent, parents.slice(0, -1));
        albums.children[parent.children.indexOf(album)].focus();
      };
      path.append(back, element('h3', album.name));
    }
    for (const child of album.children) {
      const card = element('button');
      const count = child.photos.length;
      const nested = child.children.length;
      const details = [];
      if (count) details.push(count === 1 ? '1 Foto' : count + ' Fotos');
      if (nested) details.push(nested === 1 ? '1 Unteralbum' : nested + ' Unteralben');
      card.append(thumbnail(coverOf(child)), element('strong', child.name), element('small', details.join(' · ')));
      card.onclick = () => {
        render(child, [...parents, album]);
        path.firstChild.focus({ preventScroll: true });
        gallery.scrollIntoView();
      };
      albums.append(card);
    }
    pictures.forEach((photo, index) => {
      const button = element('button');
      button.setAttribute('aria-label', 'Foto ' + (index + 1) + ' öffnen – ' + photo.title);
      button.append(thumbnail(photo));
      button.onclick = () => show(index);
      photos.append(button);
    });
  }

  function show(index) {
    current = (index + pictures.length) % pictures.length;
    const photo = pictures[current];
    image.alt = photo.title;
    image.referrerPolicy = 'no-referrer';
    image.src = photo.url;
    viewer.querySelector('#bildnummer').textContent = (current + 1) + ' / ' + pictures.length;
    viewer.querySelector('#bildtitel').textContent = photo.title;
    previous.hidden = next.hidden = pictures.length === 1;
    if (!viewer.open) viewer.showModal();
  }

  image.onerror = () => { viewer.querySelector('#bildtitel').textContent = 'Foto nicht verfügbar'; };
  close.onclick = () => viewer.close();
  previous.onclick = () => show(current - 1);
  next.onclick = () => show(current + 1);
  viewer.onkeydown = event => {
    if (event.key === 'ArrowLeft') previous.click();
    if (event.key === 'ArrowRight') next.click();
  };
  viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
  let startX;
  image.ontouchstart = event => { startX = event.touches[0].clientX; };
  image.ontouchend = event => {
    const delta = event.changedTouches[0].clientX - startX;
    if (Math.abs(delta) > 50) show(current - Math.sign(delta));
  };

  async function load() {
    if (!source) return render({ children: examples, photos: [] });
    gallery.querySelector('#galerie-quelle').textContent = 'ClubHaus';
    status.textContent = 'Alben werden geladen …';
    try {
      const response = await fetch(source, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      const children = publicAlbums((await response.json()).albums, response.url);
      status.textContent = children.length ? '' : 'Keine öffentlichen Alben vorhanden.';
      render({ children, photos: [] });
    } catch {
      status.textContent = 'Die ClubHaus-Alben konnten nicht geladen werden. ';
      const retry = element('button', 'Erneut versuchen');
      retry.onclick = load;
      status.append(retry);
    }
  }
  load();
})();
