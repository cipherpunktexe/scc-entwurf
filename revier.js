(() => {
  const bar = document.getElementById('revier');
  bar.innerHTML = `
    <dl id="revier-messwerte">
      <div>
        <dt><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0Z M12 9v9"/></svg><span id="condition">Wetter</span></dt>
        <dd id="temperature">–</dd>
      </div>
      <div class="wind">
        <dt><svg class="compass" viewBox="0 0 54 54" aria-hidden="true">
          <circle cx="27" cy="27" r="26" fill="none" stroke="#fffdf86b"/>
          <path visibility="hidden" d="M27 8 17 37l10-6 10 6Z"/>
        </svg><span id="direction">Wind</span></dt>
        <dd id="speed">–</dd>
        <dd class="gust" id="gust">Böen –</dd>
      </div>
      <div>
        <dt><svg class="tide-icon" visibility="hidden" viewBox="0 0 24 24" aria-hidden="true"><path d="m19 15-1.41-1.41L13 18.17V2h-2v16.17l-4.59-4.59L5 15l7 7z"/></svg><span id="tide">Gezeiten</span></dt>
        <dd id="tide-time">–</dd>
      </div>
    </dl>`;

  const clock = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit'
  });
  const directions = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
  const set = (id, value) => { document.getElementById(id).textContent = value; };
  const rounded = (value, unit) => Number.isFinite(value) ? Math.round(value) + ' ' + unit : '–';

  function condition(code) {
    if ([0, 1, 2, 3].includes(code)) return ['Klar', 'Heiter', 'Wolkig', 'Bedeckt'][code];
    if ([45, 48].includes(code)) return 'Nebel';
    if ([51, 53, 55].includes(code)) return 'Nieselregen';
    if ([56, 57, 66, 67].includes(code)) return 'Eisregen';
    if ([61, 63, 65].includes(code)) return 'Regen';
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Schnee';
    if ([80, 81, 82].includes(code)) return 'Schauer';
    if ([95, 96, 99].includes(code)) return 'Gewitter';
    return 'Wetter';
  }

  async function load(url) {
    const response = await fetch(url, {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error(response.status);
    return response.json();
  }

  async function weather() {
    const data = await load('https://api.open-meteo.com/v1/forecast?latitude=54.76&longitude=8.29&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kn&timeformat=unixtime').catch(() => null);
    const current = data?.current ?? {};
    set('condition', condition(current.weather_code));
    set('temperature', rounded(current.temperature_2m, '°C'));
    set('speed', rounded(current.wind_speed_10m, 'kn'));
    set('gust', 'Böen ' + rounded(current.wind_gusts_10m, 'kn'));
    const degrees = current.wind_direction_10m;
    const valid = Number.isFinite(degrees) && degrees >= 0 && degrees <= 360;
    set('direction', valid ? 'Wind aus ' + directions[Math.round(degrees / 45) % 8] : 'Wind');
    const arrow = bar.querySelector('.compass path');
    arrow.setAttribute('visibility', valid ? 'visible' : 'hidden');
    if (valid) arrow.setAttribute('transform', `rotate(${degrees + 180} 27 27)`);
    const stand = document.getElementById('stand');
    if (stand) stand.textContent = current.time ? '· Stand ' + clock.format(current.time * 1000) + ' Uhr' : '· derzeit nicht verfügbar';
  }

  let tides = [];
  function showTide() {
    const next = tides.find(tide => tide.time > Date.now());
    const high = next?.event === 'HW';
    set('tide', next ? (high ? 'Hochwasser' : 'Niedrigwasser') : 'Gezeiten');
    set('tide-time', next ? clock.format(next.time) + ' Uhr' : '–');
    const icon = bar.querySelector('.tide-icon');
    icon.setAttribute('visibility', next ? 'visible' : 'hidden');
    icon.style.transform = high ? 'rotate(180deg)' : '';
  }

  async function updateTides() {
    const data = await load('https://gdi.bsh.de/ldproxy/rest/services/WaterLevelForecast/collections/waterlevelforecastdata/items/hoernum_hafen?lang=de&f=json').catch(() => null);
    const events = data?.properties?.high_water_low_water;
    if (Array.isArray(events)) {
      tides = events.filter(item => ['HW', 'NW'].includes(item?.event))
        .map(item => ({event: item.event, time: Date.parse(item.event_timestamp?.replace(' ', 'T'))}))
        .filter(item => Number.isFinite(item.time))
        .sort((a, b) => a.time - b.time);
    }
    showTide();
  }

  function refresh() {
    weather();
    updateTides();
  }
  refresh();
  setInterval(refresh, 15 * 60 * 1000);
  setInterval(showTide, 60000);
})();
