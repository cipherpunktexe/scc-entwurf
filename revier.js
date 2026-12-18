(() => {
  const bar = document.getElementById('revier');
  bar.innerHTML = `
    <dl id="revier-messwerte">
      <div>
        <dt><svg id="weather-icon" viewBox="0 0 32 32" aria-hidden="true" visibility="hidden"></svg><span id="condition"><span class="full-label">Wetter</span><span class="short-label" aria-hidden="true">Wetter</span></span></dt>
        <dd id="temperature">–</dd>
      </div>
      <div class="wind">
        <dt><svg class="compass" viewBox="0 0 54 54" aria-hidden="true">
          <circle cx="27" cy="27" r="26" fill="none" stroke="#fffdf86b"/>
          <path visibility="hidden" d="M27 8 17 37l10-6 10 6Z"/>
        </svg><span id="direction"><span class="full-label">Wind</span><span class="short-label" aria-hidden="true">Wind</span></span></dt>
        <dd id="speed">–</dd>
        <dd class="gust" id="gust">Böen –</dd>
      </div>
      <div>
        <dt><svg class="tide-icon" visibility="hidden" viewBox="0 0 24 24" aria-hidden="true"><path d="m19 15-1.41-1.41L13 18.17V2h-2v16.17l-4.59-4.59L5 15l7 7z"/></svg><span id="tide"><span class="full-label">Gezeiten</span><span class="short-label" aria-hidden="true">Gezeiten</span></span></dt>
        <dd id="tide-time"><span class="full-label">–</span><span class="short-label" aria-hidden="true">–</span></dd>
      </div>
    </dl>`;

  const clock = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit'
  });
  const directions = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
  const directionAbbreviations = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  function setLabel(id, full, short = full) {
    const element = document.getElementById(id);
    element.querySelector('.full-label').textContent = full;
    element.querySelector('.short-label').textContent = short;
  }
  const set = (id, value) => { document.getElementById(id).textContent = value; };
  const rounded = (value, unit) => Number.isFinite(value) ? Math.round(value) + ' ' + unit : '–';

  const sun = '<circle cx="16" cy="16" r="6"/><path d="M16 3v3m0 20v3M3 16h3m20 0h3M7 7l2 2m14 14 2 2M7 25l2-2M23 9l2-2"/>';
  const moon = '<path d="M17 3a13 13 0 1 0 12 17A12 12 0 0 1 17 3Z"/>';
  const cloud = '<path fill="var(--strandweiss)" stroke="none" d="M8 23a6 6 0 0 1-1-12 9 9 0 0 1 17 2 5 5 0 1 1 1 10Z"/>';
  const smallCloud = '<path fill="var(--strandweiss)" stroke="none" d="M9 27a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 1 1 3 9Z"/>';
  const rain = '<path d="m9 26-2 3m9-3-2 3m9-3-2 3"/>';
  const snow = '<path d="M7 27h4m-2-2v4m7-2h4m-2-2v4m7-2h4m-2-2v4"/>';

  function condition(code, isDay) {
    const sky = isDay === 0 ? moon : sun;
    if (code === 0) return ['Klar', sky];
    if (code === 1 || code === 2) {
      return [code === 1 ? 'Heiter' : 'Wolkig', '<g transform="translate(-2 -2) scale(.8)">' + sky + '</g>' + smallCloud];
    }
    if (code === 3) return ['Bedeckt', cloud];
    if ([45, 48].includes(code)) return ['Nebel', '<path d="M5 8h22M3 14h26M5 20h22M8 26h16"/>'];
    if ([51, 53, 55].includes(code)) return ['Nieselregen', cloud + '<path d="M9 27v1m7-1v1m7-1v1"/>'];
    if ([56, 57, 66, 67].includes(code)) return ['Eisregen', cloud + '<path d="m9 26-2 3m8-3h4m-2-2v4m6-2-2 3"/>'];
    if ([61, 63, 65].includes(code)) return ['Regen', cloud + rain];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ['Schnee', cloud + snow];
    if ([80, 81, 82].includes(code)) return ['Schauer', cloud + rain];
    if ([95, 96, 97, 99].includes(code)) return ['Gewitter', cloud + '<path fill="currentColor" stroke="none" d="m16 18-6 10h6l-2 4 10-10h-7l3-4Z"/>'];
    return ['Wetter', ''];
  }

  async function load(url) {
    const response = await fetch(url, {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error(response.status);
    return response.json();
  }

  const day = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin', weekday: 'short', day: '2-digit', month: '2-digit'
  });

  function renderTable(id, rows, emptyMessage) {
    const table = document.getElementById(id + '-table');
    if (!table) return;
    const body = table.tBodies[0];
    body.replaceChildren();
    for (const values of rows) {
      const row = body.insertRow();
      for (const value of values) row.insertCell().textContent = value;
    }
    const status = document.getElementById(id + '-status');
    table.hidden = rows.length === 0;
    status.hidden = rows.length > 0;
    status.textContent = emptyMessage;
  }

  function windForecast(hourly) {
    const rows = [];
    if (Array.isArray(hourly?.time)) {
      let index = hourly.time.findIndex(time => time * 1000 >= Date.now());
      for (let count = 0; index >= 0 && index < hourly.time.length && count < 8; index += 3, count++) {
        const time = hourly.time[index] * 1000;
        const degrees = hourly.wind_direction_10m?.[index];
        rows.push([
          day.format(time) + ' · ' + clock.format(time),
          Number.isFinite(degrees) ? directionAbbreviations[Math.round(degrees / 45) % 8] : '–',
          rounded(hourly.wind_speed_10m?.[index], 'kn'),
          rounded(hourly.wind_gusts_10m?.[index], 'kn')
        ]);
      }
    }
    renderTable('wind', rows, 'Die Windvorhersage ist derzeit nicht verfügbar.');
  }

  async function weather() {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=54.76&longitude=8.29&current=temperature_2m,weather_code,is_day,wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kn&timeformat=unixtime';
    const details = document.getElementById('wind-table')
      ? '&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&forecast_days=2'
      : '';
    const data = await load(url + details).catch(() => null);
    if (details) windForecast(data?.hourly);
    const current = data?.current ?? {};
    const [label, symbol] = condition(current.weather_code, current.is_day);
    setLabel('condition', label, label === 'Nieselregen' ? 'Niesel' : label);
    const icon = document.getElementById('weather-icon');
    icon.innerHTML = symbol;
    icon.setAttribute('visibility', symbol ? 'visible' : 'hidden');
    set('temperature', rounded(current.temperature_2m, '°C'));
    set('speed', rounded(current.wind_speed_10m, 'kn'));
    set('gust', 'Böen ' + rounded(current.wind_gusts_10m, 'kn'));
    const degrees = current.wind_direction_10m;
    const valid = Number.isFinite(degrees) && degrees >= 0 && degrees <= 360;
    const sector = Math.round(degrees / 45) % 8;
    setLabel('direction', valid ? 'Wind aus ' + directions[sector] : 'Wind',
      valid ? 'Wind ' + directionAbbreviations[sector] : 'Wind');
    const arrow = bar.querySelector('.compass path');
    arrow.setAttribute('visibility', valid ? 'visible' : 'hidden');
    if (valid) arrow.setAttribute('transform', `rotate(${degrees + 180} 27 27)`);
    const stand = document.getElementById('stand');
    if (stand) stand.textContent = current.time ? 'Stand ' + clock.format(current.time * 1000) + ' Uhr (Ortszeit)' : 'Wetter derzeit nicht verfügbar';
  }

  let tides = [];
  function showTide() {
    const upcoming = tides.filter(tide => tide.time > Date.now());
    const next = upcoming[0];
    if (document.getElementById('tide-table')) {
      renderTable('tide', upcoming.slice(0, 8).map(tide => [
        day.format(tide.time), clock.format(tide.time), tide.event === 'HW' ? 'Hochwasser' : 'Niedrigwasser'
      ]), 'Die Gezeiten sind derzeit nicht verfügbar. Bitte beim BSH nachsehen.');
    }
    const high = next?.event === 'HW';
    const time = next ? clock.format(next.time) : '–';
    setLabel('tide', next ? (high ? 'Hochwasser' : 'Niedrigwasser') : 'Gezeiten',
      next ? (high ? 'HW' : 'NW') : 'Tide');
    setLabel('tide-time', next ? time + ' Uhr' : time, time);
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
    } else {
      tides = [];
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
